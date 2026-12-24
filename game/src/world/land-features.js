// The big shapes pressed into the land: the spiral hill, the quarry, the estuary, the canal, ponds and level yards.
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';

export const HELTER_HILL = { around: 1185, along: 395, radius: 108, height: 88 };
export const QUARRY = { around: 330, along: 345, floor: 26, rim: 92, foot: 134, height: 60, steps: 6 };
export const ESTUARY = { around: 958, from: 96, to: 672, half: 64, bed: -7 };
export const PLAZA = { around: 800, along: 1000, radius: 82, height: 4 };
export const ORCHARD = { around: 480, along: 1000, radius: 104, rings: 7 };

/** The canal's middle line: it runs all the way round the land and meets itself. */
export function canalAlong(around) {
  const turn = (around / AROUND) * Math.PI * 2;
  return 700 + 20 * Math.sin(turn * 2 + 0.6) + 11 * Math.sin(turn * 5 + 2);
}
export const CANAL = { half: 6.5, bed: -3.2, water: 0, sluice: 958 };

/** Level yards for landmarks, towns and platforms: around, along, flat radius, blend radius, height. */
export const YARDS = [
  [10, 40, 30, 70, 5],
  [640, 414, 26, 62, 13],
  [150, 1010, 46, 84, 5],
  [480, 1000, 100, 134, 5],
  [800, 1000, 84, 116, 4],
  [1120, 1180, 34, 64, 6],
  [480, 1180, 30, 58, 6],
  [556, 336, 20, 40, 5],
  [560, 960, 14, 30, 5],
  [300, 1392, 20, 44, 5],
  [744, 356, 26, 50, 6],
  [866, 330, 16, 36, 4],
  [1050, 330, 16, 36, 4],
];

/** The pasture where the flock of Helter spells its word: the middle, and half the size of the word. */
export const PASTURE = { around: 1226, along: 150, half: [55, 14] };

/** The three fields that letters turn into pictures; nothing tall grows on them, so that they read from the far side. */
export const PICTURES = {
  hare: { around: 408, along: 470, size: 44 },
  star: { around: 720, along: 1186, size: 46 },
  sun: { around: 812, along: 236, size: 44 },
};

/** Small round waters: around, along, radius. Some of them are the dot of a letter seen from overhead. */
export const PONDS = [
  [96, 330, 15],
  [702, 470, 13],
  [262, 1130, 17],
  [660, 1120, 19],
  [980, 1080, 16],
  [1230, 760, 14],
  [1200, 546, 12],
];
