// THORNBOUND entry point: wires the rules engine (state.js) to the canvas
// renderer, keyboard/mouse input, synthesized sound, and the deterministic
// screenshot scenes (?shot=title|battle|reward|win|lose&seed=N).

import { createRun, startRun, startBattle, playCard, endTurn, chooseReward, canPlay } from './state.js';
import { drawScene, drawCardFace, VIEW_W, VIEW_H } from './render.js';
import { hitTest, canvasPoint } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { CARDS, intentLabel } from './cards.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261218);

const view = {
  run: createRun(seed),
  hover: null,
  floaters: [],
  particles: [],
  shake: 0,
  wardenFlash: 0,
  time: 0,
  help: false,
  muted: false,
  message: '',
  flying: null,
};

function burst(x, y, color, n = 16, power = 3.2) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const v = power * (0.5 + Math.random());
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4,
      r: 2 + Math.random() * 3.4, color, age: 0, life: 620 + Math.random() * 380,
    });
  }
}

function floater(text, x, y, color, size = 30) {
  view.floaters.push({ text, x, y, color, size, age: 0, life: 1150 });
}

const WARDEN_POS = { x: 640, y: 150 };
const PLAYER_POS = { x: 150, y: 340 };

function consumeEvents() {
  const run = view.run;
  for (const ev of run.events) {
    if (ev.type === 'play') {
      sfx.playCard(ev.suit);
      view.flying = { id: ev.card, age: 0 };
      view.message = `You play ${CARDS[ev.card].name}.`;
    } else if (ev.type === 'damage') {
      const pos = ev.target === 'warden' ? WARDEN_POS : PLAYER_POS;
      if (ev.amount > 0) {
        floater(`-${ev.amount}`, pos.x + (Math.random() * 70 - 35), pos.y - 46, ev.target === 'warden' ? '#ffd166' : '#ff8a7a', ev.amount >= 12 ? 42 : 32);
        burst(pos.x, pos.y, ev.target === 'warden' ? '#ffb03c' : '#ff6a5a', ev.amount >= 12 ? 26 : 15);
        sfx.hit(ev.amount >= 12);
        if (ev.target === 'warden') view.wardenFlash = 0.8;
        else view.shake = Math.max(view.shake, ev.amount >= 12 ? 7 : 4);
      }
      if (ev.blocked > 0) {
        floater(`BLOCKED ${ev.blocked}`, pos.x, pos.y - 84, '#4fc3e8', 21);
        sfx.blocked();
      }
    } else if (ev.type === 'poisonTick') {
      const pos = ev.target === 'warden' ? WARDEN_POS : PLAYER_POS;
      floater(`POISON -${ev.amount}`, pos.x, pos.y - 70, '#7ee06a', 24);
      burst(pos.x, pos.y, '#7ee06a', 10, 2);
      sfx.poison();
    } else if (ev.type === 'heal') {
      const pos = ev.target === 'warden' ? WARDEN_POS : PLAYER_POS;
      floater(`+${ev.amount} HP`, pos.x, pos.y - 60, '#a5e88a', 27);
      burst(pos.x, pos.y, '#ff8fc7', 12, 2);
      sfx.heal();
    } else if (ev.type === 'block') {
      const pos = ev.target === 'warden' ? WARDEN_POS : PLAYER_POS;
      floater('BLOCK UP', pos.x, pos.y - 66, '#4fc3e8', 22);
      sfx.shield();
    } else if (ev.type === 'status') {
      const pos = ev.target === 'warden' ? WARDEN_POS : PLAYER_POS;
      floater(`${ev.status.toUpperCase()} ${ev.value}`, pos.x, pos.y - 96, '#e8dcc0', 20);
      if (ev.status === 'stun') sfx.bell();
    } else if (ev.type === 'intent') {
      view.message = `${view.run.warden.def.name}: ${intentLabel(ev.intent)}!`;
    } else if (ev.type === 'stunned') {
      view.message = 'The warden is stunned and skips its move!';
      floater('STUNNED!', WARDEN_POS.x, WARDEN_POS.y - 90, '#ffd166', 30);
    } else if (ev.type === 'draw') {
      sfx.draw();
    } else if (ev.type === 'endTurn') {
      sfx.endTurn();
    } else if (ev.type === 'reward') {
      sfx.reward();
      burst(640, 220, '#ffd166', 42, 4.4);
    } else if (ev.type === 'win') {
      sfx.win();
      burst(640, 200, '#ffd166', 60, 5);
      burst(400, 260, '#ff8fc7', 34, 4);
      burst(880, 260, '#7ee06a', 34, 4);
    } else if (ev.type === 'lose') {
      sfx.lose();
      view.shake = 9;
    } else if (ev.type === 'note') {
      view.message = ev.text;
    }
  }
  run.events = [];
}

function afterAction() {
  consumeEvents();
  const run = view.run;
  if (run.screen === 'battle' && run.hand.length > 0 && !canPlay(run, run.selected)) {
    const affordable = run.hand.findIndex((_, i) => canPlay(run, i));
    if (affordable >= 0) run.selected = affordable;
  }
}

function advance() {
  const run = view.run;
  if (run.screen === 'title' || run.screen === 'win' || run.screen === 'lose') {
    startRun(run);
    view.message = run.warden.def.intro;
    afterAction();
  }
}

function tryPlay(index) {
  const run = view.run;
  if (run.screen !== 'battle') return;
  if (!canPlay(run, index)) {
    view.message = 'Not enough Energy for that card.';
    return;
  }
  playCard(run, index);
  afterAction();
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(canvas, event);
  view.hover = hitTest(view.run, p.x, p.y);
  if (view.hover && view.hover.type === 'card') view.run.selected = view.hover.index;
  if (view.hover && view.hover.type === 'reward') view.run.selected = view.hover.index;
  canvas.style.cursor = view.hover ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  if (view.help) { view.help = false; return; }
  const p = canvasPoint(canvas, event);
  const hit = hitTest(view.run, p.x, p.y);
  if (!hit) return;
  if (hit.type === 'card') tryPlay(hit.index);
  else if (hit.type === 'endTurn') { endTurn(view.run); afterAction(); }
  else if (hit.type === 'reward') {
    chooseReward(view.run, hit.index);
    view.message = view.run.warden.def.intro;
    afterAction();
  } else if (hit.type === 'advance') advance();
});

window.addEventListener('keydown', (event) => {
  const run = view.run;
  const key = event.key.toLowerCase();
  if (key === 'h') { view.help = !view.help; return; }
  if (key === 'm') { view.muted = toggleMute(); return; }
  if (view.help) { view.help = false; return; }
  if (key >= '1' && key <= '5') {
    const index = Number(key) - 1;
    if (run.screen === 'battle' && index < run.hand.length) {
      run.selected = index;
      sfx.select();
    } else if (run.screen === 'reward' && index < run.rewardChoices.length) {
      run.selected = index;
      sfx.select();
    }
    return;
  }
  if (key === 'enter') {
    if (run.screen === 'battle') tryPlay(run.selected);
    else if (run.screen === 'reward') {
      chooseReward(run, run.selected);
      view.message = run.warden.def.intro;
      afterAction();
    } else advance();
  } else if (key === ' ' || key === 'spacebar') {
    event.preventDefault();
    if (run.screen === 'battle') { endTurn(run); afterAction(); }
  } else if (key === 'arrowleft' || key === 'arrowright') {
    const max = run.screen === 'reward' ? run.rewardChoices.length : run.hand.length;
    if (max > 0) {
      run.selected = (run.selected + (key === 'arrowright' ? 1 : -1) + max) % max;
      sfx.select();
    }
  }
});

// Deterministic screenshot scenes: a fixed, rich mid-game tableau rendered
// by the game's own code, so the dossier shows the real table at its best.
function setupShot(name) {
  const run = view.run;
  view.time = 1400;
  if (name === 'title') {
    run.screen = 'title';
  } else if (name === 'battle') {
    startRun(run);
    run.wardenIndex = 1;
    run.deck.push('cinder_rain');
    startBattle(run);
    run.turn = 4;
    run.stats.turns = 6;
    run.warden.hp = 38;
    run.warden.poison = 6;
    run.warden.weak = 1;
    run.intent = { kind: 'attack', value: 16 };
    run.player.hp = 47;
    run.player.block = 7;
    run.player.poison = 2;
    run.player.strength = 2;
    run.energy = 3;
    run.hand = ['cinder_rain', 'stun_bell', 'thorn_veil', 'leech_bloom', 'kings_thorn'];
    run.drawPile = run.drawPile.slice(0, 6);
    run.discard = ['ember_strike', 'aegis_wall', 'venom_dart'];
    run.selected = 0;
    view.hover = { type: 'card', index: 0 };
    view.message = 'Gilded Warden winds up a crushing blow — block it, stun it, or race it down!';
    view.floaters = [
      { text: '-12', x: 736, y: 138, color: '#ffd166', size: 42, age: 120, life: 1150 },
      { text: 'POISON 6', x: 516, y: 150, color: '#7ee06a', size: 21, age: 120, life: 1150 },
    ];
    burst(WARDEN_POS.x, WARDEN_POS.y, '#ffb03c', 22, 3.6);
    view.particles.forEach((p) => { p.age = 90; });
  } else if (name === 'reward') {
    startRun(run);
    run.wardenIndex = 1;
    run.deck.push('cinder_rain', 'focus');
    run.player.hp = 41;
    run.screen = 'reward';
    run.rewardChoices = ['petal_storm', 'kings_thorn', 'stun_bell'];
    run.selected = 1;
    view.hover = { type: 'reward', index: 1 };
    burst(420, 116, '#ffd166', 20, 3.2);
    burst(860, 116, '#ff8fc7', 20, 3.2);
    view.particles.forEach((p) => { p.age = 120; });
  } else if (name === 'win') {
    startRun(run);
    run.wardenIndex = 2;
    run.player.hp = 48;
    run.stats = { turns: 16, damageDealt: 240, cardsPlayed: 42, poisonTicks: 31 };
    run.screen = 'win';
    burst(300, 150, '#ffd166', 30, 4);
    burst(980, 150, '#ff8fc7', 30, 4);
    burst(640, 120, '#7ee06a', 24, 3.4);
    view.particles.forEach((p) => { p.age = 110; });
  } else if (name === 'lose') {
    startRun(run);
    run.wardenIndex = 2;
    run.player.hp = 0;
    run.stats = { turns: 19, damageDealt: 168, cardsPlayed: 39, poisonTicks: 12 };
    run.screen = 'lose';
  }
  run.events = [];
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  view.time += dt;
  view.shake = Math.max(0, view.shake - dt * 0.02);
  view.wardenFlash = Math.max(0, view.wardenFlash - dt * 0.0022);
  for (const f of view.floaters) f.age += dt;
  view.floaters = view.floaters.filter((f) => f.age < f.life);
  for (const p of view.particles) p.age += dt;
  view.particles = view.particles.filter((p) => p.age < p.life);
  if (view.flying) {
    view.flying.age += dt;
    if (view.flying.age > 520) view.flying = null;
  }
  drawScene(ctx, view);
  if (view.flying) {
    // the played card flips face-up at the centre of the table
    const t = view.flying.age / 520;
    const flip = Math.abs(Math.cos(t * Math.PI));
    const w = 150 * (0.7 + t * 0.45) * Math.max(0.08, flip);
    const h = 208 * (0.7 + t * 0.45);
    ctx.save();
    ctx.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 1;
    drawCardFace(ctx, view.flying.id, 640 - w / 2, 128 - h / 2 + t * 30, w, h, {});
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

if (shot) {
  setupShot(shot);
  drawScene(ctx, view);
} else {
  requestAnimationFrame(frame);
}
