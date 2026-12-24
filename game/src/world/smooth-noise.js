// Smooth bumps for hills and borders, joined without a seam where the land closes on itself.
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { hashPair } from './seeded-random.js';

const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Value noise from -1 to 1 with `waves` bumps on the way round; the same at around 0 and around 1280. */
export function wrappedNoise(around, along, waves, salt) {
  const size = AROUND / waves;
  const x = around / size;
  const y = along / size;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = ease(x - i);
  const v = ease(y - j);
  const at = (p, q) => hashPair(((p % waves) + waves) % waves, q, salt) * 2 - 1;
  const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
  const low = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
  return top * (1 - v) + low * v;
}

/** Several layers of noise, each twice as fine and about half as strong. */
export function layeredNoise(around, along, waves, layers, salt) {
  let sum = 0;
  let strength = 1;
  let total = 0;
  for (let n = 0; n < layers; n++) {
    sum += wrappedNoise(around, along, waves << n, salt + n * 17) * strength;
    total += strength;
    strength *= 0.48;
  }
  return sum / total;
}

/** 0 below the first edge, 1 above the second, smooth between them. */
export function smoothBetween(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}
