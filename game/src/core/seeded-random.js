// Seeded random numbers (mulberry32): the same seed gives the same race, so screenshots and tests repeat exactly.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number in [lo, hi]. */
export function randomInt(random, lo, hi) {
  return lo + Math.floor(random() * (hi - lo + 1));
}
