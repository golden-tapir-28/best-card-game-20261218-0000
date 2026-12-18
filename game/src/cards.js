// THORNBOUND card pool and the three wardens of the thorn garden.
// Four suits, each with its own colour and shape so costs and kinds read at
// a glance: Ember (attack), Thorn (poison), Aegis (block), Bloom (heal/buff).

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a3c', dark: '#8a2f10', glyph: 'flame' },
  thorn: { name: 'Thorn', color: '#7ee06a', dark: '#2c5c1e', glyph: 'leaf' },
  aegis: { name: 'Aegis', color: '#4fc3e8', dark: '#1c4d66', glyph: 'shield' },
  bloom: { name: 'Bloom', color: '#ff8fc7', dark: '#7a2c54', glyph: 'flower' },
};

// kind drives the card-art icon; effects are read by state.js:
//   dmg/hits   direct damage (hits = separate strikes, strength adds to each)
//   poison     poison stacks on the warden (ticks at the start of its turn)
//   block      block for the player (absorbs damage, clears each round)
//   heal       restore player HP        energy  gain energy this turn
//   draw       draw cards               strength  +damage on every hit
//   stun       warden skips its intent  weak    warden deals half damage
//   leech      heal for damage dealt    reflect poison back when hit
export const CARDS = {
  ember_strike: { name: 'Ember Strike', suit: 'ember', cost: 1, rarity: 'common', kind: 'sword', text: 'Deal 7 damage.', fx: { dmg: 7 } },
  double_fang: { name: 'Double Fang', suit: 'ember', cost: 1, rarity: 'common', kind: 'fangs', text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 } },
  heavy_maul: { name: 'Heavy Maul', suit: 'ember', cost: 2, rarity: 'common', kind: 'maul', text: 'Deal 14 damage.', fx: { dmg: 14 } },
  cinder_rain: { name: 'Cinder Rain', suit: 'ember', cost: 2, rarity: 'rare', kind: 'rain', text: 'Deal 3 damage 4 times.', fx: { dmg: 3, hits: 4 } },
  venom_dart: { name: 'Venom Dart', suit: 'thorn', cost: 1, rarity: 'common', kind: 'dart', text: 'Deal 3. Poison 4.', fx: { dmg: 3, poison: 4 } },
  thorn_veil: { name: 'Thorn Veil', suit: 'thorn', cost: 1, rarity: 'rare', kind: 'veil', text: 'Block 7. Reflect 3 Poison.', fx: { block: 7, reflect: 3 } },
  bramble_trap: { name: 'Bramble Trap', suit: 'thorn', cost: 2, rarity: 'rare', kind: 'trap', text: 'Poison 9. Warden Weak.', fx: { poison: 9, weak: 2 } },
  aegis_wall: { name: 'Aegis Wall', suit: 'aegis', cost: 1, rarity: 'common', kind: 'wall', text: 'Gain 10 Block.', fx: { block: 10 } },
  iron_bloom_guard: { name: 'Iron Guard', suit: 'aegis', cost: 2, rarity: 'common', kind: 'shield', text: 'Block 16. Draw 1.', fx: { block: 16, draw: 1 } },
  stun_bell: { name: 'Stun Bell', suit: 'aegis', cost: 2, rarity: 'epic', kind: 'bell', text: 'Deal 5. Stun: skips its move.', fx: { dmg: 5, stun: 1 } },
  mend: { name: 'Mend', suit: 'bloom', cost: 1, rarity: 'common', kind: 'flower', text: 'Heal 9 HP.', fx: { heal: 9 } },
  leech_bloom: { name: 'Leech Bloom', suit: 'bloom', cost: 1, rarity: 'rare', kind: 'leech', text: 'Deal 6. Heal the damage.', fx: { dmg: 6, leech: true } },
  surge: { name: 'Surge', suit: 'bloom', cost: 0, rarity: 'rare', kind: 'surge', text: 'Gain 2 Energy. Draw 1.', fx: { energy: 2, draw: 1 } },
  focus: { name: 'Thorn Focus', suit: 'bloom', cost: 1, rarity: 'rare', kind: 'focus', text: 'Strength +2. Draw 1.', fx: { strength: 2, draw: 1 } },
  petal_storm: { name: 'Petal Storm', suit: 'bloom', cost: 3, rarity: 'epic', kind: 'storm', text: 'Deal 9. Heal 6. Draw 2.', fx: { dmg: 9, heal: 6, draw: 2 } },
  kings_thorn: { name: "King's Thorn", suit: 'thorn', cost: 3, rarity: 'epic', kind: 'crown', text: 'Deal 18. Apply 6 Poison.', fx: { dmg: 18, poison: 6 } },
};

export const RARITY_COLORS = { common: '#c9d4e3', rare: '#4fc3e8', epic: '#c792ff' };

// The deck the duelist starts the rite with (14 cards).
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'double_fang', 'heavy_maul',
  'venom_dart', 'venom_dart', 'aegis_wall', 'aegis_wall', 'aegis_wall',
  'mend', 'surge', 'thorn_veil', 'leech_bloom',
];

// Cards offered as a 1-of-3 reward between wardens.
export const REWARD_POOL = [
  'cinder_rain', 'bramble_trap', 'iron_bloom_guard', 'stun_bell', 'focus',
  'petal_storm', 'kings_thorn', 'heavy_maul', 'double_fang', 'mend',
];

// Intent kinds the wardens telegraph: attack, multi (hits), poison, block,
// buff (strength), heal, stun (player loses energy), weak (player hits half).
export const WARDENS = [
  {
    id: 'imp', name: 'Bramble Imp', title: 'Warden I — the Hedge Trickster',
    hp: 50, hue: '#7ee06a', dark: '#1e4020', shape: 'imp',
    intro: 'It giggles from inside the hedge, thorns for teeth.',
    intents: [
      { kind: 'attack', value: 7 }, { kind: 'poison', value: 3 },
      { kind: 'attack', value: 10 }, { kind: 'block', value: 8 },
      { kind: 'multi', value: 4, hits: 2 }, { kind: 'attack', value: 12 },
    ],
  },
  {
    id: 'gilded', name: 'Gilded Warden', title: 'Warden II — Keeper of the Gate',
    hp: 70, hue: '#ffd166', dark: '#5c4310', shape: 'knight',
    intro: 'A knight grown from the gate itself, gold over bark.',
    intents: [
      { kind: 'attack', value: 11 }, { kind: 'block', value: 14 },
      { kind: 'buff', value: 2 }, { kind: 'multi', value: 5, hits: 3 },
      { kind: 'weak', value: 1 }, { kind: 'attack', value: 16 },
    ],
  },
  {
    id: 'mother', name: 'The Thornmother', title: 'Warden III — Heart of the Garden',
    hp: 94, hue: '#ff8fc7', dark: '#571f3d', shape: 'mother',
    intro: 'Every rose in the garden turns to watch you.',
    intents: [
      { kind: 'attack', value: 14 }, { kind: 'poison', value: 5 },
      { kind: 'multi', value: 6, hits: 3 }, { kind: 'heal', value: 12 },
      { kind: 'stun', value: 1 }, { kind: 'attack', value: 20 },
      { kind: 'buff', value: 3 }, { kind: 'multi', value: 7, hits: 3 },
    ],
  },
];

export function cardDef(id) {
  return CARDS[id];
}

export function intentLabel(intent) {
  switch (intent.kind) {
    case 'attack': return `Attack ${intent.value}`;
    case 'multi': return `Attack ${intent.value} x${intent.hits}`;
    case 'poison': return `Poison ${intent.value}`;
    case 'block': return `Block ${intent.value}`;
    case 'buff': return `Strength +${intent.value}`;
    case 'heal': return `Heal ${intent.value}`;
    case 'stun': return 'Stun you';
    case 'weak': return 'Weaken you';
    default: return intent.kind;
  }
}
