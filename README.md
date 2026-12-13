# Ashfall Sigils

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Shanumameyra/ashfall-sigils/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Shanumameyra/ashfall-sigils/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder about climbing an ash mountain to snuff its heart.
Built for the [make.fun bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
"Make the best roguelike deckbuilder game".

![Combat: hand, energy, enemy intents](screenshots/1-combat.jpg)

## The game

You are the Sigilbearer, last keeper of the burning sigils. Fifteen floors of
branching rooms — battles, elites, rest sites, a shop, strange events and
treasure — lead to **The Cinderheart**, which cracks open at half health and
summons imps to defend itself.

- **34 sigil cards** in three rarities, every one upgradeable at rest sites.
  Build around Burn + Detonate, Strength scaling, Thorns, Block engines or
  Storm of Sigils combos.
- **Enemies announce their intent** a turn ahead (attack, block, buff,
  debuff, summon), so every hit you take was a decision you made.
- **10 relics**, gold, a shop with card removal, and five story events.
- **Seeded runs**: the same seed always builds the same mountain.
- Procedural canvas art and synthesized WebAudio sound — no assets, no
  network, plays offline in any desktop browser.

## Controls

- Click a card to play it; attack cards ask for a target. Keys **1–9** play
  cards, **E** / **Enter** ends the turn, **Esc** cancels, **M** mutes.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static file server. The entry program
hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/cards.js` — the card pool as data
- `game/src/enemies.js` — creatures, move patterns, intents
- `game/src/combat.js` — pure combat engine (no DOM)
- `game/src/state.js` — run state and map generation
- `game/src/items.js` — relics and events
- `game/src/render.js` — canvas stage, sprites, cards, HUD
- `game/src/screens.js` — title, map, reward, rest, shop, event, end
- `game/src/audio.js` — synthesized SFX and ambient score
- `game/src/main.js` — input and the screen state machine
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`

MIT licensed. All names, art, sounds and music are original.
