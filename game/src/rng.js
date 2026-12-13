// Seeded randomness. One mulberry32 stream per run, so a seed always
// produces the same mountain: same map, same shuffles, same rewards.

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    // Weighted pick from [value, weight] pairs.
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [v, w] of pairs) {
        roll -= w;
        if (roll <= 0) return v;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

// A short readable seed word for the title screen, e.g. "EMBER-4821".
const SEED_WORDS = ['EMBER', 'CINDER', 'ASHFALL', 'SIGIL', 'PYRE', 'SMOKE', 'FLINT', 'MAGMA'];
export function seedName(seed) {
  return `${SEED_WORDS[seed % SEED_WORDS.length]}-${1000 + (seed % 9000)}`;
}
