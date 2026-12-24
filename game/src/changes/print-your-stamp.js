// A postage stamp eighty metres tall with the hare on it, printed on the fields for whoever has noticed everything.
import { layAShape } from './lay-a-shape-on-the-land.js';

export const STAMP_PLACE = { around: 354, along: 600, size: 40 };

const disc = (x, y, wide, high) => ([p, q]) => ((p - x) / wide) ** 2 + ((q - y) / high) ** 2 < 1;
const box = (x, y, wide, high) => ([p, q]) => Math.abs(p - x) < wide && Math.abs(q - y) < high;
/** From the top layer down: the first shape that holds a point gives its colour. x to the reader's right, y up. */
const LAYERS = [
  [disc(-0.15, -0.2, 0.055, 0.075), '#26252e'], [disc(0.15, -0.2, 0.055, 0.075), '#26252e'],
  [disc(0, -0.36, 0.06, 0.04), '#e0685c'], [box(0, -0.47, 0.012, 0.07), '#26252e'],
  [box(0, 0.02, 0.33, 0.035), '#d9281e'], [disc(0, 0.09, 0.4, 0.13), '#274b8f'], [disc(0, -0.02, 0.36, 0.05), '#1c2c52'],
  [disc(-0.2, 0.46, 0.05, 0.25), '#f0b8a8'], [disc(0.2, 0.46, 0.05, 0.25), '#f0b8a8'],
  [disc(-0.2, 0.44, 0.105, 0.36), '#fffaf0'], [disc(0.2, 0.44, 0.105, 0.36), '#fffaf0'],
  [disc(0, -0.26, 0.4, 0.34), '#fffaf0'], [disc(0, -0.86, 0.5, 0.3), '#274b8f'],
];
const inPicture = box(0, 0, 0.66, 0.84);

function colorOfTheStamp(x, y) {
  if (!inPicture([x, y])) return '#fffaf0';
  return LAYERS.find(([holds]) => holds([x, y]))?.[1] ?? '#d9281e';
}

/** Lays the stamp down, hidden until it is earned. */
export function printYourStamp(pieces) {
  const { around, along, size } = STAMP_PLACE;
  // turned half round, for readers who stand on the other side of the world
  const onTheLand = ([x, y]) => [around - x * size, along - y * size];
  const holes = [];
  const punch = (x, y) => holes.push(Array.from({ length: 8 }, (_, n) => onTheLand([x + Math.cos(n * 0.785) * 0.055, y + Math.sin(n * 0.785) * 0.055])));
  for (let n = -4; n <= 4; n++) for (const y of [-1, 1]) punch(n * 0.182, y);
  for (let n = -5; n <= 5; n++) for (const x of [-0.82, 0.82]) punch(x, n * 0.182);
  return layAShape(pieces, [[[-0.82, -1], [0.82, -1], [0.82, 1], [-0.82, 1]].map(onTheLand)], {
    grain: 1, up: 0.2, holes, colorAt: (a, l) => colorOfTheStamp((around - a) / size, (along - l) / size),
  });
}
