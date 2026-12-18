# THORNBOUND — a duelist's card rite

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/golden-tapir-28/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/golden-tapir-28/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

A complete, original card-duel game that plays offline in a desktop browser
from its own static files. You are a duelist with a 14-card deck facing the
three wardens of a thorn garden — the Bramble Imp, the Gilded Warden, and
the Thornmother. Each warden telegraphs its next move, so every hand is a
decision: block the crushing blow, stun the worst turn, stack poison, or
race it down.

## How to play

- Open `game/index.html` in a desktop browser (or serve `game/` with any
  static file server). No network, no build step, no assets.
- Each turn you have 3 Energy and draw 5 cards. A card's cost is the big
  gem in its corner; its suit — Ember, Thorn, Aegis, Bloom — is told apart
  by colour and shape.
- Poison ticks every turn, Block absorbs damage then fades, Strength adds
  to every hit, Weak halves damage, Stun skips a move, and Thorn Veil
  reflects poison back at attackers.
- Between wardens you heal 12 HP and draft 1 of 3 new cards into your deck.
  Beat all three for a graded victory (S/A/B/C); fall and the thorns claim
  you.
- Keys: `1`–`5` select, `Enter` play, `Space` end turn, `H` help, `M`
  mute. Mouse: hover to lift a card, click to play it. Sound is synthesized
  with WebAudio — there are no audio files.

## Layout

- `game/index.html` + `game/src/` — the game, split by job: `cards.js`
  (card pool and wardens), `state.js` (pure rules engine), `render.js`
  (Canvas drawing of every screen), `input.js` (hit-testing), `audio.js`
  (synthesized sound), `rng.js` (seeded randomness), `main.js` (wiring and
  the deterministic `?shot=` screenshot scenes).
- `main.ts` — the Node 22 hand-in program: copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored make.fun library.
- `screenshots/` — real renders of the game's own code: the duel table,
  title, card draft, and victory grade.
- `shots.json` — the screenshot scenes and where each file came from.
