// The last change: the printer sets the carrier's name in red on the first page, straight over the post office.
import { AROUND, overheadOf } from '../rules/the-map-is-the-world-unrolled.js';
import { layAShape } from './lay-a-shape-on-the-land.js';

/** Where the name lies: overhead of the place where the first morning began. */
export const NAME_PLACE = { around: overheadOf(12), along: 98, wide: 300, high: 64 };
const GRAIN = 1.15;

/** The outlines of printed letters as rows of small runs: each run is a thin box on the ground. */
function runsOfInk(name) {
  const canvas = document.createElement('canvas');
  const columns = Math.floor(NAME_PLACE.wide / GRAIN);
  const rows = Math.floor(NAME_PLACE.high / GRAIN);
  canvas.width = columns;
  canvas.height = rows;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.font = `${rows * 1.18}px "Alfa Slab One", serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const wide = pen.measureText(name).width;
  const squeeze = Math.min(1, (columns * 0.98) / wide);
  pen.translate(columns / 2, rows / 2 + rows * 0.04);
  pen.scale(squeeze, 1);
  pen.fillText(name, 0, 0);
  const { data } = pen.getImageData(0, 0, columns, rows);
  const inked = (c, r) => data[(r * columns + c) * 4 + 3] > 110;
  const runs = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      if (!inked(c, r)) continue;
      const first = c;
      while (c < columns && inked(c, r)) c++;
      // turned half round, for readers who stand on the other side of the world
      const a = NAME_PLACE.around - (first - columns / 2) * GRAIN;
      const b = NAME_PLACE.around - (c - columns / 2) * GRAIN;
      const l = NAME_PLACE.along + (r - rows / 2) * GRAIN;
      runs.push([[b, l], [a, l], [a, l + GRAIN], [b, l + GRAIN]]);
    }
  }
  return runs;
}

/** Prints the name once. Returns the piece that lies on the land. */
export function printYourName(pieces, name) {
  const clean = (name || 'HARE').toUpperCase().slice(0, 10);
  const piece = layAShape(pieces, runsOfInk(clean), { color: '#d9281e', grain: GRAIN, up: 0.3, glow: 0.35 });
  piece.around = NAME_PLACE.around % AROUND;
  piece.on = true;
  return piece;
}
