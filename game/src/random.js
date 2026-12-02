// BLOOMHOLLOW — a small seeded RNG so staged screenshots are identical
// every run, while live play seeds from the clock. Mulberry32.

// Build a random function from an integer seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max) from a random function.
export function pickInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min));
}

// Shuffle a copy of an array in place, using the given random function.
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
