// THORNBOUND rules engine: pure state transitions with an event log the
// presentation layer turns into animation and sound. No DOM, no timers —
// the same module is unit-tested headlessly in Node.

import { CARDS, STARTER_DECK, REWARD_POOL, WARDENS } from './cards.js';
import { makeRng, shuffle } from './rng.js';

export const PLAYER_MAX_HP = 60;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;
export const REWARD_HEAL = 12;

export function createRun(seed) {
  return {
    seed,
    rng: makeRng(seed),
    screen: 'title', // title | battle | reward | win | lose
    wardenIndex: 0,
    player: freshFighter(PLAYER_MAX_HP),
    warden: null,
    intent: null,
    intentStep: 0,
    energy: ENERGY_PER_TURN,
    deck: [],
    hand: [],
    discard: [],
    exhaust: [],
    turn: 0,
    selected: 0,
    rewardChoices: [],
    stats: { turns: 0, damageDealt: 0, cardsPlayed: 0, poisonTicks: 0 },
    log: [],
    events: [],
  };
}

function freshFighter(maxHp) {
  return {
    hp: maxHp, maxHp, block: 0,
    poison: 0, strength: 0, weak: 0, stun: 0, reflect: 0,
  };
}

export function startRun(run) {
  run.player = freshFighter(PLAYER_MAX_HP);
  run.wardenIndex = 0;
  run.deck = STARTER_DECK.slice();
  run.stats = { turns: 0, damageDealt: 0, cardsPlayed: 0, poisonTicks: 0 };
  startBattle(run);
}

export function startBattle(run) {
  const def = WARDENS[run.wardenIndex];
  run.warden = { ...freshFighter(def.hp), def };
  run.player.block = 0;
  run.player.poison = 0;
  run.player.strength = 0;
  run.player.weak = 0;
  run.player.reflect = 0;
  run.discard = [];
  run.exhaust = [];
  run.hand = [];
  run.drawPile = shuffle(run.rng, run.deck);
  run.intentStep = 0;
  run.turn = 0;
  run.screen = 'battle';
  run.log = [def.intro];
  nextIntent(run);
  beginPlayerTurn(run, true);
}

function nextIntent(run) {
  const list = run.warden.def.intents;
  run.intent = list[run.intentStep % list.length];
  run.intentStep += 1;
}

export function beginPlayerTurn(run, first = false) {
  run.turn += 1;
  run.stats.turns += 1;
  run.player.block = 0;
  run.player.reflect = 0;
  run.energy = ENERGY_PER_TURN;
  if (run.player.stun > 0) {
    run.energy = Math.max(0, run.energy - 1);
    run.player.stun -= 1;
    pushEvent(run, { type: 'note', text: 'Stunned: -1 Energy' });
  }
  if (!first) tickPoison(run, run.player, 'you');
  drawCards(run, HAND_SIZE);
  run.selected = 0;
}

export function drawCards(run, n) {
  for (let i = 0; i < n; i++) {
    if (run.drawPile.length === 0) {
      if (run.discard.length === 0) return;
      run.drawPile = shuffle(run.rng, run.discard);
      run.discard = [];
      pushEvent(run, { type: 'shuffle' });
    }
    run.hand.push(run.drawPile.pop());
    pushEvent(run, { type: 'draw' });
  }
}

function pushEvent(run, ev) {
  run.events.push(ev);
}

function dealDamage(run, target, amount, source) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  pushEvent(run, {
    type: 'damage', target: source, amount: dealt, blocked,
    hpAfter: target.hp,
  });
  return dealt;
}

function tickPoison(run, fighter, who) {
  if (fighter.poison <= 0 || fighter.hp <= 0) return;
  const amount = fighter.poison;
  fighter.poison = Math.max(0, fighter.poison - 1);
  fighter.hp = Math.max(0, fighter.hp - amount);
  if (who === 'warden') run.stats.poisonTicks += amount;
  pushEvent(run, { type: 'poisonTick', target: who, amount, hpAfter: fighter.hp });
}

export function canPlay(run, handIndex) {
  if (run.screen !== 'battle') return false;
  const id = run.hand[handIndex];
  if (!id) return false;
  return CARDS[id].cost <= run.energy;
}

export function playCard(run, handIndex) {
  if (!canPlay(run, handIndex)) return false;
  const id = run.hand[handIndex];
  const card = CARDS[id];
  const fx = card.fx;
  run.hand.splice(handIndex, 1);
  run.energy -= card.cost;
  run.stats.cardsPlayed += 1;
  pushEvent(run, { type: 'play', card: id, suit: card.suit });

  let totalDealt = 0;
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      let amount = fx.dmg + run.player.strength;
      if (run.player.weak > 0) amount = Math.floor(amount / 2);
      totalDealt += dealDamage(run, run.warden, amount, 'warden');
      if (run.warden.hp <= 0) break;
    }
    run.stats.damageDealt += totalDealt;
  }
  if (fx.poison && run.warden.hp > 0) {
    run.warden.poison += fx.poison;
    pushEvent(run, { type: 'status', target: 'warden', status: 'poison', value: run.warden.poison });
  }
  if (fx.weak && run.warden.hp > 0) {
    run.warden.weak += fx.weak;
    pushEvent(run, { type: 'status', target: 'warden', status: 'weak', value: run.warden.weak });
  }
  if (fx.stun && run.warden.hp > 0) {
    run.warden.stun += fx.stun;
    pushEvent(run, { type: 'status', target: 'warden', status: 'stun', value: run.warden.stun });
  }
  if (fx.block) {
    run.player.block += fx.block;
    pushEvent(run, { type: 'block', target: 'player', value: run.player.block });
  }
  if (fx.reflect) run.player.reflect += fx.reflect;
  if (fx.strength) {
    run.player.strength += fx.strength;
    pushEvent(run, { type: 'status', target: 'player', status: 'strength', value: run.player.strength });
  }
  let heal = fx.heal || 0;
  if (fx.leech) heal += totalDealt;
  if (heal > 0) {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + heal);
    pushEvent(run, { type: 'heal', target: 'player', amount: heal, hpAfter: run.player.hp });
  }
  if (fx.energy) {
    run.energy += fx.energy;
    pushEvent(run, { type: 'energy', value: run.energy });
  }
  if (fx.draw) drawCards(run, fx.draw);

  run.discard.push(id);
  if (run.selected >= run.hand.length) run.selected = Math.max(0, run.hand.length - 1);
  checkBattleEnd(run);
  return true;
}

export function endTurn(run) {
  if (run.screen !== 'battle') return;
  pushEvent(run, { type: 'endTurn' });
  run.discard.push(...run.hand);
  run.hand = [];
  if (run.player.weak > 0) run.player.weak -= 1;
  wardenTurn(run);
  if (run.screen !== 'battle') return;
  beginPlayerTurn(run);
}

function wardenTurn(run) {
  const w = run.warden;
  tickPoison(run, w, 'warden');
  if (checkBattleEnd(run)) return;
  w.block = 0;
  if (w.stun > 0) {
    w.stun -= 1;
    pushEvent(run, { type: 'stunned', target: 'warden' });
    if (w.weak > 0) w.weak -= 1;
    nextIntent(run);
    return;
  }
  const intent = run.intent;
  pushEvent(run, { type: 'intent', intent });
  const weakMult = w.weak > 0 ? 0.5 : 1;
  if (intent.kind === 'attack' || intent.kind === 'multi') {
    const hits = intent.hits || 1;
    for (let h = 0; h < hits; h++) {
      const amount = Math.floor((intent.value + w.strength) * weakMult);
      const dealt = dealDamage(run, run.player, amount, 'player');
      if (dealt > 0 && run.player.reflect > 0 && w.hp > 0) {
        w.poison += run.player.reflect;
        pushEvent(run, { type: 'status', target: 'warden', status: 'poison', value: w.poison });
      }
      if (run.player.hp <= 0) break;
    }
  } else if (intent.kind === 'poison') {
    run.player.poison += intent.value;
    pushEvent(run, { type: 'status', target: 'player', status: 'poison', value: run.player.poison });
  } else if (intent.kind === 'block') {
    w.block += intent.value;
    pushEvent(run, { type: 'block', target: 'warden', value: w.block });
  } else if (intent.kind === 'buff') {
    w.strength += intent.value;
    pushEvent(run, { type: 'status', target: 'warden', status: 'strength', value: w.strength });
  } else if (intent.kind === 'heal') {
    w.hp = Math.min(w.maxHp, w.hp + intent.value);
    pushEvent(run, { type: 'heal', target: 'warden', amount: intent.value, hpAfter: w.hp });
  } else if (intent.kind === 'stun') {
    run.player.stun += 1;
    pushEvent(run, { type: 'status', target: 'player', status: 'stun', value: run.player.stun });
  } else if (intent.kind === 'weak') {
    run.player.weak += 1;
    pushEvent(run, { type: 'status', target: 'player', status: 'weak', value: run.player.weak });
  }
  if (w.weak > 0) w.weak -= 1;
  if (checkBattleEnd(run)) return;
  nextIntent(run);
}

function checkBattleEnd(run) {
  if (run.player.hp <= 0) {
    run.screen = 'lose';
    pushEvent(run, { type: 'lose' });
    return true;
  }
  if (run.warden && run.warden.hp <= 0) {
    if (run.wardenIndex >= WARDENS.length - 1) {
      run.screen = 'win';
      pushEvent(run, { type: 'win' });
    } else {
      run.screen = 'reward';
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + REWARD_HEAL);
      const pool = shuffle(run.rng, REWARD_POOL);
      run.rewardChoices = pool.slice(0, 3);
      pushEvent(run, { type: 'reward' });
    }
    return true;
  }
  return false;
}

export function chooseReward(run, choiceIndex) {
  if (run.screen !== 'reward') return false;
  const id = run.rewardChoices[choiceIndex];
  if (id) run.deck.push(id);
  run.wardenIndex += 1;
  startBattle(run);
  return true;
}

export function finalScore(run) {
  const hpBonus = run.player.hp * 10;
  const speedBonus = Math.max(0, 600 - run.stats.turns * 15);
  const score = run.stats.damageDealt * 2 + hpBonus + speedBonus + run.stats.cardsPlayed * 5;
  const grade = score >= 1500 ? 'S' : score >= 1200 ? 'A' : score >= 900 ? 'B' : 'C';
  return { score, grade, hpBonus, speedBonus };
}
