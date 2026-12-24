// Four changes that are pictures on the ground: the chalk hare, the poppy star, the sunflower sun and the gilded compass.
import { groundSlope } from '../world/ground.js';
import { PLAZA } from '../world/land-features.js';
import { hashPair } from '../world/seeded-random.js';
import { layAShape } from './lay-a-shape-on-the-land.js';

// A running hare seen from overhead, about 2 wide; x to the reader's right, y up.
const HARE = [
  [-1, 0.1], [-0.86, 0.3], [-0.55, 0.42], [-0.1, 0.36], [0.3, 0.42], [0.42, 0.62], [0.2, 0.98], [0.28, 1.04], [0.5, 0.76], [0.56, 1.02], [0.66, 1.02], [0.66, 0.68],
  [0.86, 0.6], [1, 0.42], [0.9, 0.3], [0.66, 0.24], [0.56, 0.06], [0.86, -0.12], [1.12, -0.32], [1.04, -0.42], [0.7, -0.26], [0.34, -0.1], [0, -0.14], [-0.28, -0.2],
  [-0.5, -0.44], [-0.92, -0.56], [-0.98, -0.46], [-0.66, -0.3], [-0.6, -0.12], [-0.84, -0.02], [-1.06, -0.04],
];
const around = (a, l, size) => ([x, y]) => [a - x * size, l - y * size];
const rays = (count, inner, outer) => Array.from({ length: count * 2 }, (_, n) => {
  const turn = (n / (count * 2)) * Math.PI * 2 + Math.PI / 2;
  const r = n % 2 ? inner : outer;
  return [Math.cos(turn) * r, Math.sin(turn) * r];
});
const disc = (r) => Array.from({ length: 28 }, (_, n) => [Math.cos((n / 28) * Math.PI * 2) * r, Math.sin((n / 28) * Math.PI * 2) * r]);
const speck = (colors) => (a, l) => colors[Math.floor(hashPair(Math.round(a * 3), Math.round(l * 3), 5) * colors.length)];

/** Builds all four; each piece is shown when its letter arrives. */
export function paintTheFields(pieces) {
  const { around: pa, along: pl } = PLAZA;
  const points = [0, 1, 2, 3].flatMap((n) => {
    const turn = (n / 4) * Math.PI * 2;
    const at = (t, r) => [pa + Math.cos(turn + t) * r, pl + Math.sin(turn + t) * r];
    return [[at(0, 66), at(Math.PI / 4, 15), at(-Math.PI / 4, 15)]];
  });
  return {
    'chalk-hare': [layAShape(pieces, [HARE.map(around(430, 432, 44))], { color: '#fffdf4', grain: 1.1, holes: [disc(0.045).map(([x, y]) => [x + 0.76, y + 0.46]).map(around(430, 432, 44))] })],
    'flower-star': [layAShape(pieces, [rays(5, 0.42, 1).map(around(720, 1186, 46))], { grain: 1.3, colorAt: speck(['#e8452c', '#f0603a', '#d93a26', '#f28a5a', '#7da05c']) })],
    'sun-field': [
      layAShape(pieces, [rays(16, 0.72, 1).map(around(812, 236, 44))], { grain: 1.3, colorAt: speck(['#ffcf24', '#ffd94a', '#f7b816', '#a8b04a']) }),
      layAShape(pieces, [disc(0.42).map(around(812, 236, 44))], { grain: 1.3, up: 0.3, colorAt: speck(['#8a5224', '#a3652c', '#743f1a']) }),
    ],
    pennants: [layAShape(pieces, points, { color: '#e9b13c', grain: 1.1, gloss: 0.5, up: 0.16 })],
  };
}

/** Is a place level enough for a picture? Used by the checks. */
export const isLevel = (a, l) => {
  const slope = groundSlope(a, l);
  return Math.hypot(slope.around, slope.along) < 0.4;
};
