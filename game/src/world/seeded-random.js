// Repeatable random numbers, so that the land is the same for every player and every run.

/** A generator of numbers from 0 up to 1 that always gives the same row for the same seed. */
export function seededRandom(seed) {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One repeatable number for a pair of whole numbers. */
export function hashPair(i, j, salt = 0) {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(salt | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Picks one entry of a list. */
export const pick = (list, random) => list[Math.floor(random() * list.length) % list.length];
