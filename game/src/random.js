// Emberfall Vale — a small seeded random generator so a screenshot scene and a
// fresh game can replay the exact same valley from the same seed.
export function makeRng(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from `rng`. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from `rng`. */
export function floatBetween(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element of `items` from `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
