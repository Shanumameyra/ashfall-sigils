// Relics (passive run-long bonuses) and the strange rooms between fights.
// Relic hooks are read by combat.js / state.js by id.

export const RELICS = {
  emberIdol:  { name: 'Ember Idol', icon: '◆', text: 'Start each combat with 1 Strength.' },
  ashCloak:   { name: 'Ash Cloak', icon: '▲', text: 'Start each combat with 8 Block.' },
  kindling:   { name: 'Kindling Charm', icon: '✦', text: 'Draw 1 extra card on turn 1.' },
  bloodVial:  { name: 'Blood Vial', icon: '●', text: 'Heal 2 HP after each combat.' },
  goldTooth:  { name: 'Gold Tooth', icon: '◉', text: 'Gain 30% more gold.' },
  thornRing:  { name: 'Thorn Ring', icon: '✳', text: 'Start each combat with 2 Thorns.' },
  deepPockets:{ name: 'Deep Pockets', icon: '▣', text: 'Card rewards offer 4 choices.' },
  ironHeart:  { name: 'Iron Heart', icon: '♥', text: '+12 max HP, heal 12.' },
  luckyFlint: { name: 'Lucky Flint', icon: '♦', text: 'Rare cards appear twice as often.' },
  warDrum:    { name: 'War Drum', icon: '◎', text: 'Your first Attack each combat deals +4.' },
};

export function rollRelic(rng, owned) {
  const options = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return options.length ? rng.pick(options) : null;
}

// Events: a short scene and 2-3 choices. Effects are applied in main.js
// by the `fx` tag so the text here stays pure flavour + numbers.
export const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of the First Flame',
    body: 'A stone bowl still burns after a thousand years. The flame leans toward you, curious.',
    choices: [
      { label: 'Offer 8 HP', sub: 'Gain a random relic', fx: 'shrineRelic' },
      { label: 'Warm your hands', sub: 'Heal 12 HP', fx: 'heal12' },
      { label: 'Leave it burning', sub: 'Nothing happens', fx: 'none' },
    ],
  },
  {
    id: 'forge', title: 'Abandoned Forge',
    body: 'The bellows wheeze on their own. Tools lie ready, as if the smith stepped out a moment ago.',
    choices: [
      { label: 'Reforge a card', sub: 'Upgrade a random card', fx: 'upgradeRandom' },
      { label: 'Melt down scrap', sub: 'Gain 60 gold', fx: 'gold60' },
      { label: 'Leave', sub: 'Nothing happens', fx: 'none' },
    ],
  },
  {
    id: 'gambler', title: 'The Ash Gambler',
    body: 'A hooded figure shuffles three black stones. "Double your coin, or feed the mountain."',
    choices: [
      { label: 'Bet 50 gold', sub: '50% to gain 110, else lose it', fx: 'gamble' },
      { label: 'Refuse the game', sub: 'Nothing happens', fx: 'none' },
    ],
  },
  {
    id: 'spring', title: 'Ember Spring',
    body: 'Water steams where it meets the rock. It smells of iron and, faintly, of rain.',
    choices: [
      { label: 'Drink deep', sub: 'Heal 18 HP', fx: 'heal18' },
      { label: 'Bottle it', sub: 'Gain 40 gold from a later buyer', fx: 'gold40' },
      { label: 'Move on', sub: 'Nothing happens', fx: 'none' },
    ],
  },
  {
    id: 'tome', title: 'Burned Library',
    body: 'One book survived, its pages edged in gold leaf that never tarnished.',
    choices: [
      { label: 'Read it', sub: 'Add a random rare card', fx: 'rareCard' },
      { label: 'Sell the gold leaf', sub: 'Gain 75 gold', fx: 'gold75' },
      { label: 'Leave the ashes', sub: 'Nothing happens', fx: 'none' },
    ],
  },
];
