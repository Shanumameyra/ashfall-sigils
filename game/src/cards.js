// The sigil card pool. Cards are data: combat.js interprets the fx ops.
//   dmg n hits | block n | draw n | energy n | burn n | vuln n | weak n
//   strength n | thorns n | heal n | loseHp n | detonate mult | power id
// target: 'enemy' (pick one), 'all' (every enemy), 'self' (no pick).
// Every card has an upgraded form (the `up` fields) earned at rest sites.

export const CARDS = {
  // ---- starter deck ----
  jab:    { name: 'Ember Jab', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
            text: 'Deal 6 damage.', fx: [{ op: 'dmg', n: 6 }],
            upText: 'Deal 9 damage.', upFx: [{ op: 'dmg', n: 9 }] },
  guard:  { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self',
            text: 'Gain 5 Block.', fx: [{ op: 'block', n: 5 }],
            upText: 'Gain 8 Block.', upFx: [{ op: 'block', n: 8 }] },
  flare:  { name: 'Flare Sigil', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
            text: 'Deal 4 damage. Apply 2 Burn.', fx: [{ op: 'dmg', n: 4 }, { op: 'burn', n: 2 }],
            upText: 'Deal 6 damage. Apply 3 Burn.', upFx: [{ op: 'dmg', n: 6 }, { op: 'burn', n: 3 }] },
  mend:   { name: 'Mend', cost: 1, type: 'skill', rarity: 'starter', target: 'self', exhaust: true,
            text: 'Heal 4 HP. Exhaust.', fx: [{ op: 'heal', n: 4 }],
            upText: 'Heal 7 HP. Exhaust.', upFx: [{ op: 'heal', n: 7 }] },

  // ---- common ----
  twin:   { name: 'Twin Cinders', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
            text: 'Deal 4 damage twice.', fx: [{ op: 'dmg', n: 4, hits: 2 }],
            upText: 'Deal 5 damage twice.', upFx: [{ op: 'dmg', n: 5, hits: 2 }] },
  sweep:  { name: 'Cinder Sweep', cost: 1, type: 'attack', rarity: 'common', target: 'all',
            text: 'Deal 5 damage to ALL enemies.', fx: [{ op: 'dmg', n: 5 }],
            upText: 'Deal 7 damage to ALL enemies.', upFx: [{ op: 'dmg', n: 7 }] },
  brace:  { name: 'Brace', cost: 1, type: 'skill', rarity: 'common', target: 'self',
            text: 'Gain 8 Block.', fx: [{ op: 'block', n: 8 }],
            upText: 'Gain 11 Block.', upFx: [{ op: 'block', n: 11 }] },
  smoke:  { name: 'Read the Smoke', cost: 1, type: 'skill', rarity: 'common', target: 'self',
            text: 'Draw 2 cards.', fx: [{ op: 'draw', n: 2 }],
            upText: 'Draw 3 cards.', upFx: [{ op: 'draw', n: 3 }] },
  poke:   { name: 'Kindled Poke', cost: 0, type: 'attack', rarity: 'common', target: 'enemy',
            text: 'Deal 3 damage.', fx: [{ op: 'dmg', n: 3 }],
            upText: 'Deal 5 damage.', upFx: [{ op: 'dmg', n: 5 }] },
  shell:  { name: 'Obsidian Shell', cost: 2, type: 'skill', rarity: 'common', target: 'self',
            text: 'Gain 13 Block.', fx: [{ op: 'block', n: 13 }],
            upText: 'Gain 16 Block.', upFx: [{ op: 'block', n: 16 }] },
  singe:  { name: 'Singe', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
            text: 'Deal 3 damage. Apply 3 Burn.', fx: [{ op: 'dmg', n: 3 }, { op: 'burn', n: 3 }],
            upText: 'Deal 5 damage. Apply 4 Burn.', upFx: [{ op: 'dmg', n: 5 }, { op: 'burn', n: 4 }] },
  trip:   { name: 'Ash Trip', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
            text: 'Deal 5 damage. Apply 1 Weak.', fx: [{ op: 'dmg', n: 5 }, { op: 'weak', n: 1 }],
            upText: 'Deal 7 damage. Apply 2 Weak.', upFx: [{ op: 'dmg', n: 7 }, { op: 'weak', n: 2 }] },
  crack:  { name: 'Crack the Shell', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
            text: 'Deal 7 damage. Apply 1 Vulnerable.', fx: [{ op: 'dmg', n: 7 }, { op: 'vuln', n: 1 }],
            upText: 'Deal 10 damage. Apply 1 Vulnerable.', upFx: [{ op: 'dmg', n: 10 }, { op: 'vuln', n: 1 }] },
  stoke:  { name: 'Stoke', cost: 1, type: 'skill', rarity: 'common', target: 'self',
            text: 'Gain 1 Strength.', fx: [{ op: 'strength', n: 1 }],
            upText: 'Gain 2 Strength.', upFx: [{ op: 'strength', n: 2 }] },

  // ---- uncommon ----
  detonate: { name: 'Detonate', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
            text: 'Deal 3 damage, plus 2 per Burn on the target. Remove its Burn.',
            fx: [{ op: 'detonate', base: 3, mult: 2 }],
            upText: 'Deal 3 damage, plus 3 per Burn on the target. Remove its Burn.',
            upFx: [{ op: 'detonate', base: 3, mult: 3 }] },
  wildfire: { name: 'Wildfire', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all',
            text: 'Deal 8 damage and apply 2 Burn to ALL enemies.',
            fx: [{ op: 'dmg', n: 8 }, { op: 'burn', n: 2 }],
            upText: 'Deal 11 damage and apply 3 Burn to ALL enemies.',
            upFx: [{ op: 'dmg', n: 11 }, { op: 'burn', n: 3 }] },
  forge:  { name: 'Forgeheart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
            text: 'Gain 1 Strength.', fx: [{ op: 'strength', n: 1 }],
            upText: 'Gain 1 Strength.', upFx: [{ op: 'strength', n: 1 }], upCost: 0 },
  thornward: { name: 'Thornward', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
            text: 'Gain 3 Thorns.', fx: [{ op: 'thorns', n: 3 }],
            upText: 'Gain 4 Thorns.', upFx: [{ op: 'thorns', n: 4 }] },
  veil:   { name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
            text: 'Gain 6 Block. Draw 1 card.', fx: [{ op: 'block', n: 6 }, { op: 'draw', n: 1 }],
            upText: 'Gain 9 Block. Draw 1 card.', upFx: [{ op: 'block', n: 9 }, { op: 'draw', n: 1 }] },
  drain:  { name: 'Ember Drain', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
            text: 'Deal 10 damage. Heal 4 HP.', fx: [{ op: 'dmg', n: 10 }, { op: 'heal', n: 4 }],
            upText: 'Deal 14 damage. Heal 6 HP.', upFx: [{ op: 'dmg', n: 14 }, { op: 'heal', n: 6 }] },
  flurry: { name: 'Flurry of Sparks', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
            text: 'Deal 2 damage 4 times.', fx: [{ op: 'dmg', n: 2, hits: 4 }],
            upText: 'Deal 3 damage 4 times.', upFx: [{ op: 'dmg', n: 3, hits: 4 }] },
  bank:   { name: 'Banked Heat', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', exhaust: true,
            text: 'Gain 2 Energy. Exhaust.', fx: [{ op: 'energy', n: 2 }],
            upText: 'Gain 2 Energy. Draw 1 card. Exhaust.', upFx: [{ op: 'energy', n: 2 }, { op: 'draw', n: 1 }] },
  blood:  { name: 'Blood for Smoke', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self',
            text: 'Lose 3 HP. Draw 2 cards.', fx: [{ op: 'loseHp', n: 3 }, { op: 'draw', n: 2 }],
            upText: 'Lose 3 HP. Draw 3 cards.', upFx: [{ op: 'loseHp', n: 3 }, { op: 'draw', n: 3 }] },
  anvil:  { name: 'Anvil Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
            text: 'Deal 16 damage.', fx: [{ op: 'dmg', n: 16 }],
            upText: 'Deal 22 damage.', upFx: [{ op: 'dmg', n: 22 }] },
  mantle: { name: 'Ash Mantle', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
            text: 'At the start of your turn, gain 3 Block.', fx: [{ op: 'power', id: 'mantle', n: 3 }],
            upText: 'At the start of your turn, gain 4 Block.', upFx: [{ op: 'power', id: 'mantle', n: 4 }] },
  cinderskin: { name: 'Cinderskin', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
            text: 'Gain 5 Block and 2 Thorns.', fx: [{ op: 'block', n: 5 }, { op: 'thorns', n: 2 }],
            upText: 'Gain 7 Block and 3 Thorns.', upFx: [{ op: 'block', n: 7 }, { op: 'thorns', n: 3 }] },

  // ---- rare ----
  emberheart: { name: 'Emberheart', cost: 2, type: 'power', rarity: 'rare', target: 'self',
            text: 'At the start of your turn, apply 2 Burn to ALL enemies.',
            fx: [{ op: 'power', id: 'emberheart', n: 2 }],
            upText: 'At the start of your turn, apply 3 Burn to ALL enemies.',
            upFx: [{ op: 'power', id: 'emberheart', n: 3 }] },
  nova:   { name: 'Cinder Nova', cost: 3, type: 'attack', rarity: 'rare', target: 'all',
            text: 'Deal 18 damage and apply 3 Burn to ALL enemies.',
            fx: [{ op: 'dmg', n: 18 }, { op: 'burn', n: 3 }],
            upText: 'Deal 24 damage and apply 4 Burn to ALL enemies.',
            upFx: [{ op: 'dmg', n: 24 }, { op: 'burn', n: 4 }] },
  phoenix: { name: 'Phoenix Sigil', cost: 2, type: 'skill', rarity: 'rare', target: 'self', exhaust: true,
            text: 'Heal 12 HP. Exhaust.', fx: [{ op: 'heal', n: 12 }],
            upText: 'Heal 18 HP. Exhaust.', upFx: [{ op: 'heal', n: 18 }] },
  execution: { name: 'Execution Sigil', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy',
            text: 'Deal 12 damage. Double if the target is Vulnerable.',
            fx: [{ op: 'execute', n: 12 }],
            upText: 'Deal 16 damage. Double if the target is Vulnerable.',
            upFx: [{ op: 'execute', n: 16 }] },
  storm:  { name: 'Storm of Sigils', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy',
            text: 'Deal 2 damage, plus 3 for each card played this turn.',
            fx: [{ op: 'storm', base: 2, per: 3 }],
            upText: 'Deal 4 damage, plus 3 for each card played this turn.',
            upFx: [{ op: 'storm', base: 4, per: 3 }] },
  eternal: { name: 'Eternal Flame', cost: 1, type: 'power', rarity: 'rare', target: 'self',
            text: 'Gain 1 Energy at the start of each turn.', fx: [{ op: 'power', id: 'eternal', n: 1 }],
            upText: 'Gain 1 Energy at the start of each turn.', upFx: [{ op: 'power', id: 'eternal', n: 1 }], upCost: 0 },
  colossus: { name: 'Colossus Blow', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy',
            text: 'Deal 28 damage.', fx: [{ op: 'dmg', n: 28 }],
            upText: 'Deal 36 damage.', upFx: [{ op: 'dmg', n: 36 }] },
  rebirth: { name: 'Rebirth', cost: 1, type: 'power', rarity: 'rare', target: 'self',
            text: 'The first time you would die, heal 15 HP instead.', fx: [{ op: 'power', id: 'rebirth', n: 15 }],
            upText: 'The first time you would die, heal 25 HP instead.', upFx: [{ op: 'power', id: 'rebirth', n: 25 }] },
};

export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'guard', 'flare', 'mend'];

export const RARITY_COLORS = {
  starter: '#9a8f85', common: '#c9c2b8', uncommon: '#6fc3df', rare: '#f2c14e',
};
export const TYPE_COLORS = { attack: '#b8452e', skill: '#2e6f8e', power: '#7a4a9e' };

// A deck entry is { id, up } so upgrades travel with the card.
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.up) return { ...base, id: entry.id, up: false };
  return {
    ...base, id: entry.id, up: true,
    name: base.name + '+',
    cost: base.upCost ?? base.cost,
    text: base.upText,
    fx: base.upFx,
  };
}

// Roll a reward choice of 3 distinct cards. Elite and boss fights shift
// the rarity weights upward; `luck` comes from relics.
export function rollCardRewards(rng, tier = 0) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const weights = { common: 60 - tier * 18, uncommon: 32 + tier * 8, rare: 8 + tier * 10 };
  const chosen = [];
  let guard = 0;
  while (chosen.length < 3 && guard++ < 200) {
    const rarity = rng.weighted(Object.entries(weights));
    const options = pool.filter((id) => CARDS[id].rarity === rarity && !chosen.includes(id));
    if (options.length) chosen.push(rng.pick(options));
  }
  return chosen.map((id) => ({ id, up: false }));
}
