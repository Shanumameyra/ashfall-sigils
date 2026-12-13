// Run state and the mountain map. A run is 15 floors of branching rooms
// capped by the boss; the player picks one reachable room per floor.

import { makeRng } from './rng.js';
import { STARTER_DECK } from './cards.js';

export const FLOORS = 15;
export const COLS = 4;

export const NODE_INFO = {
  battle:   { icon: '⚔', label: 'Battle',   color: '#c9c2b8' },
  elite:    { icon: '☠', label: 'Elite',    color: '#f2c14e' },
  rest:     { icon: '🔥', label: 'Rest site', color: '#ff8c42' },
  shop:     { icon: '◉', label: 'Shop',     color: '#6fc3df' },
  event:    { icon: '✦', label: 'Event',    color: '#b48ce0' },
  treasure: { icon: '▣', label: 'Treasure', color: '#ffd94d' },
  boss:     { icon: '♥', label: 'The Cinderheart', color: '#ff5e4d' },
};

function nodeType(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) return 'rest'; // breathe before the boss
  if (floor === 7) return rng.chance(0.6) ? 'treasure' : 'event';
  return rng.weighted([
    ['battle', 46],
    ['elite', floor >= 4 ? 12 : 0],
    ['rest', 12],
    ['shop', 10],
    ['event', 20],
  ]);
}

// Build the map as layered nodes with edges upward. Three wandering
// paths are carved first so the mountain is always climbable, then
// extra rooms and cross-links are sprinkled in.
export function generateMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      row.push({ id: `${f}-${c}`, floor: f, col: c, type: nodeType(rng, f), next: [], present: false });
    }
    rows.push(row);
  }
  const link = (a, b) => { if (!a.next.includes(b.id)) a.next.push(b.id); };

  for (let p = 0; p < 3; p++) {
    let col = rng.int(0, COLS - 1);
    for (let f = 0; f < FLOORS; f++) {
      const node = rows[f][col];
      node.present = true;
      if (f < FLOORS - 1) {
        const nextCol = Math.max(0, Math.min(COLS - 1, col + rng.int(-1, 1)));
        rows[f + 1][nextCol].present = true;
        link(node, rows[f + 1][nextCol]);
        col = nextCol;
      }
    }
  }
  // Extra rooms + cross-links for real choices.
  for (let f = 0; f < FLOORS; f++) {
    for (let c = 0; c < COLS; c++) {
      const node = rows[f][c];
      if (!node.present && rng.chance(0.35)) node.present = true;
      if (!node.present || f === FLOORS - 1) continue;
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= COLS) continue;
        const up = rows[f + 1][nc];
        if (up.present && rng.chance(0.45)) link(node, up);
      }
      if (node.next.length === 0) {
        const up = rows[f + 1][Math.max(0, Math.min(COLS - 1, c + rng.int(-1, 1)))];
        up.present = true;
        link(node, up);
      }
    }
  }
  // Every present room above floor 0 needs a way in.
  for (let f = 1; f < FLOORS; f++) {
    for (const node of rows[f]) {
      if (!node.present) continue;
      const hasIn = rows[f - 1].some((n) => n.present && n.next.includes(node.id));
      if (!hasIn) {
        const below = rows[f - 1].filter((n) => n.present && Math.abs(n.col - node.col) <= 1);
        if (below.length) link(rng.pick(below), node);
        else node.present = false;
      }
    }
  }
  const boss = { id: 'boss', floor: FLOORS, col: 1.5, type: 'boss', next: [], present: true };
  for (const node of rows[FLOORS - 1]) if (node.present) link(node, boss);
  return { rows, boss };
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: 'title',
    player: {
      hp: 72, maxHp: 72, gold: 99,
      deck: STARTER_DECK.map((id) => ({ id, up: false })),
      relics: [],
    },
    map: generateMap(rng),
    atNode: null,          // node id the player stands on (null = trailhead)
    visited: new Set(),
    combat: null,
    reward: null,
    shop: null,
    event: null,
    pickCard: null,        // { purpose: 'upgrade'|'remove', returnTo }
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, floorsClimbed: 0, elitesSlain: 0 },
    log: [],
    shake: 0,
    flash: 0,
  };
}

export function nodeById(G, id) {
  if (id === 'boss') return G.map.boss;
  const [f, c] = id.split('-').map(Number);
  return G.map.rows[f][c];
}

// Rooms the player may enter next: floor 0 from the trailhead, else the
// current node's outgoing edges.
export function reachable(G) {
  if (!G.atNode) return G.map.rows[0].filter((n) => n.present);
  return nodeById(G, G.atNode).next.map((id) => nodeById(G, id));
}

export function gainGold(G, n) {
  const bonus = G.player.relics.includes('goldTooth') ? Math.round(n * 1.3) : n;
  G.player.gold += bonus;
  G.stats.goldEarned += bonus;
  return bonus;
}

export function heal(G, n) {
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + n);
}
