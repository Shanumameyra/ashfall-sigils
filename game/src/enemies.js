// The things that live on the ash mountain. Each enemy cycles a move
// pattern; the next move is always shown as its intent, so every hit
// the player takes was announced a turn ahead.
// Move kinds: attack n hits | defend n | buff {strength,thorns} |
//             debuff {weak,vuln} | heal n | summon id

export const ENEMIES = {
  mite:     { name: 'Ash Mite', hp: 15, kind: 'mite', scale: 0.8, tint: '#8a6f5c', eye: '#ffb347',
              moves: [{ kind: 'attack', n: 5 }, { kind: 'attack', n: 6 }, { kind: 'defend', n: 5 }] },
  bat:      { name: 'Cinder Bat', hp: 17, kind: 'bat', scale: 0.85, tint: '#6e4a5e', eye: '#ff5e4d',
              moves: [{ kind: 'attack', n: 3, hits: 2 }, { kind: 'attack', n: 7 }] },
  imp:      { name: 'Cinder Imp', hp: 21, kind: 'imp', scale: 0.9, tint: '#a03d2a', eye: '#ffd94d',
              moves: [{ kind: 'attack', n: 6 }, { kind: 'debuff', weak: 1 }, { kind: 'attack', n: 8 }] },
  hound:    { name: 'Slag Hound', hp: 27, kind: 'hound', scale: 1.0, tint: '#5c4a3d', eye: '#ff8c42',
              moves: [{ kind: 'attack', n: 8 }, { kind: 'attack', n: 8 }, { kind: 'buff', strength: 2 }] },
  wraith:   { name: 'Smoke Wraith', hp: 25, kind: 'wraith', scale: 1.0, tint: '#4a5568', eye: '#aee6ff',
              moves: [{ kind: 'attack', n: 7 }, { kind: 'debuff', vuln: 1 }, { kind: 'attack', n: 10 }] },
  cultist:  { name: 'Ember Cultist', hp: 29, kind: 'cultist', scale: 1.0, tint: '#7a2e35', eye: '#ffb347',
              moves: [{ kind: 'buff', strength: 2 }, { kind: 'attack', n: 8 }, { kind: 'attack', n: 10 }] },
  serpent:  { name: 'Magma Serpent', hp: 34, kind: 'serpent', scale: 1.05, tint: '#8e3b1f', eye: '#ffe08a',
              moves: [{ kind: 'defend', n: 9 }, { kind: 'attack', n: 11 }, { kind: 'attack', n: 6, hits: 2 }] },
  golem:    { name: 'Obsidian Golem', hp: 42, kind: 'golem', scale: 1.15, tint: '#3d3a45', eye: '#ff6b4a',
              moves: [{ kind: 'attack', n: 12 }, { kind: 'defend', n: 12 }, { kind: 'attack', n: 14 }] },
  knight:   { name: 'Ash Knight', hp: 44, kind: 'knight', scale: 1.1, tint: '#565064', eye: '#ffd94d',
              moves: [{ kind: 'attack', n: 13 }, { kind: 'defend', n: 13 }, { kind: 'attack', n: 10, weak: 1 }] },
  brute:    { name: 'Furnace Brute', hp: 52, kind: 'brute', scale: 1.25, tint: '#6e3226', eye: '#ffb347',
              moves: [{ kind: 'attack', n: 16 }, { kind: 'buff', strength: 3 }, { kind: 'attack', n: 18 }] },

  kilnkeeper: { name: 'The Kilnkeeper', hp: 82, kind: 'brute', scale: 1.45, tint: '#7d4030', eye: '#ffe08a', elite: true,
              moves: [{ kind: 'attack', n: 14 }, { kind: 'buff', strength: 2 },
                      { kind: 'attack', n: 8, hits: 2 }, { kind: 'defend', n: 15 }] },
  warden:   { name: 'Obsidian Warden', hp: 92, kind: 'golem', scale: 1.5, tint: '#2e2b38', eye: '#ff5e4d', elite: true,
              startThorns: 3,
              moves: [{ kind: 'attack', n: 13 }, { kind: 'defend', n: 18 },
                      { kind: 'attack', n: 20 }, { kind: 'debuff', vuln: 1 }] },

  cinderheart: { name: 'The Cinderheart', hp: 148, kind: 'heart', scale: 1.8, tint: '#8e2f22', eye: '#fff3b0', boss: true,
              moves: [{ kind: 'attack', n: 13 }, { kind: 'summon', id: 'imp' },
                      { kind: 'attack', n: 7, hits: 3 }, { kind: 'defend', n: 16 },
                      { kind: 'buff', strength: 2 }, { kind: 'attack', n: 18 }] },
};

// Encounter tables by altitude. The mountain gets meaner as you climb.
const EASY = [['mite', 'mite'], ['imp'], ['bat', 'bat'], ['mite', 'imp'], ['hound']];
const MID = [['hound', 'bat'], ['wraith'], ['cultist', 'mite'], ['serpent'], ['golem'], ['imp', 'imp', 'bat']];
const HARD = [['knight'], ['brute'], ['serpent', 'wraith'], ['cultist', 'hound'], ['golem', 'imp'], ['knight', 'bat']];

export function encounterFor(rng, floor, nodeType) {
  if (nodeType === 'boss') return ['cinderheart'];
  if (nodeType === 'elite') return [rng.pick(['kilnkeeper', 'warden'])];
  const table = floor <= 4 ? EASY : floor <= 9 ? MID : HARD;
  return [...rng.pick(table)];
}

// Human-readable intent, shown above the enemy before it acts.
export function intentText(move, enemy) {
  const str = enemy.strength || 0;
  switch (move.kind) {
    case 'attack': {
      const per = Math.max(0, move.n + str);
      const weak = move.weak ? ' +Weak' : '';
      return move.hits ? `${per}×${move.hits}${weak}` : `${per}${weak}`;
    }
    case 'defend': return `Block ${move.n}`;
    case 'buff': return move.strength ? `+${move.strength} Str` : `+${move.thorns} Thorns`;
    case 'debuff': return move.weak ? 'Weak' : 'Vulnerable';
    case 'heal': return `Heal ${move.n}`;
    case 'summon': return 'Summon';
    default: return '?';
  }
}

export function intentIcon(move) {
  return { attack: '⚔', defend: '🛡', buff: '▲', debuff: '▼', heal: '✚', summon: '✦' }[move.kind] || '?';
}
