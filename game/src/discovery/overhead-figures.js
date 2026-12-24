// The figures drawn on the land for the people overhead: outlines in metres, where each lies, and what it points at.

const turned = (points, size) => points.map(([x, y]) => [x * size, y * size]);

/** Outlines are drawn as a reader across the tube sees them: x to the right, y up, about 2 wide. */
const ARROW = [[-1, 0.22], [0.15, 0.22], [0.15, 0.62], [1, 0], [0.15, -0.62], [0.15, -0.22], [-1, -0.22]];
const FOX = [[-0.72, 0.95], [-0.3, 0.42], [0.3, 0.42], [0.72, 0.95], [0.8, 0.2], [0.5, -0.3], [0, -0.95], [-0.5, -0.3], [-0.8, 0.2]];
const FISH = [[-1, 0.5], [-0.62, 0.1], [-0.2, 0.42], [0.35, 0.48], [0.8, 0.22], [1, 0], [0.8, -0.22], [0.35, -0.48], [-0.2, -0.42], [-0.62, -0.1], [-1, -0.5], [-0.84, 0]];
const CROWN = [[-0.9, 0.7], [-0.48, 0.12], [0, 0.85], [0.48, 0.12], [0.9, 0.7], [0.72, -0.62], [-0.72, -0.62]];
const HEART = [[0, 0.42], [0.28, 0.76], [0.66, 0.8], [0.94, 0.5], [0.9, 0.08], [0.5, -0.4], [0, -0.92], [-0.5, -0.4], [-0.9, 0.08], [-0.94, 0.5], [-0.66, 0.8], [-0.28, 0.76]];
const BOAT = [[-1, -0.1], [-0.12, -0.1], [-0.12, 0.05], [-0.7, 0.05], [0, 1], [0.08, 1], [0.08, -0.1], [1, -0.1], [0.62, -0.62], [-0.62, -0.62]];
const KEY_BAR = [[-0.1, 0.12], [1, 0.12], [1, -0.46], [0.78, -0.46], [0.78, -0.12], [0.56, -0.12], [0.56, -0.36], [0.34, -0.36], [0.34, -0.12], [-0.1, -0.12]];
const ring = (x, y, r, sides = 16) => Array.from({ length: sides }, (_, n) => [x + Math.cos((n / sides) * Math.PI * 2) * r, y + Math.sin((n / sides) * Math.PI * 2) * r]);
const LETTER_I = [[-0.3, 0.3], [0.3, 0.3], [0.3, -1], [-0.3, -1]];

/**
 * around/along: the middle. size: half width in metres. inside: the outlines that are planted; holes: left bare.
 * The hidden thing lies at the tip of each figure.
 */
export const FIGURES = [
  { id: 'arrow', reads: 'AN ARROW', around: 1010, along: 760, size: 52, plant: 'tree', inside: [ARROW], holes: [], tip: [1.12, 0], hides: 'a gilt oil can' },
  { id: 'fox', reads: 'A FOX', around: 250, along: 520, size: 58, plant: 'tree', inside: [FOX], holes: [ring(-0.34, 0.12, 0.12, 8), ring(0.34, 0.12, 0.12, 8)], tip: [0, -1.12], hides: 'a bell with a fox on it' },
  { id: 'fish', reads: 'A FISH', around: 900, along: 1370, size: 56, plant: 'tree', inside: [FISH], holes: [ring(0.62, 0.12, 0.1, 8)], tip: [1.14, 0], hides: 'a tin of lamp oil' },
  { id: 'crown', reads: 'A CROWN', around: 610, along: 1190, size: 50, plant: 'tree', inside: [CROWN], holes: [], tip: [0, 1.02], hides: 'the old king\'s stamp' },
  { id: 'heart', reads: 'A HEART', around: 1240, along: 1090, size: 50, plant: 'tree', inside: [HEART], holes: [], tip: [0, -1.08], hides: 'a letter never sent' },
  { id: 'boat', reads: 'A BOAT', around: 648, along: 776, size: 50, plant: 'tree', inside: [BOAT], holes: [], tip: [0.04, 1.14], hides: 'a ship in a bottle' },
  { id: 'key', reads: 'A DOOR KEY', around: 900, along: 1160, size: 56, plant: 'tree', inside: [ring(-0.5, 0, 0.46), KEY_BAR], holes: [ring(-0.5, 0, 0.2, 10)], tip: [1.14, -0.2], hides: 'the lock it opens' },
  { id: 'letter-i', reads: 'THE LETTER i', around: 1200, along: 584, size: 40, plant: 'tree', inside: [LETTER_I], holes: [], tip: [0, -1.16], hides: 'a missing full stop', dot: [0, 0.9] },
];

/** A figure's outline points on the land: readers overhead are turned half round, so right is minus around. */
export function onTheLand(figure, [x, y]) {
  return [figure.around - x * figure.size, figure.along - y * figure.size];
}
export const figureOutlines = (figure) => figure.inside.map((outline) => turned(outline, 1).map((p) => onTheLand(figure, p)));
export const figureHoles = (figure) => figure.holes.map((outline) => outline.map((p) => onTheLand(figure, p)));

/** Is a point inside a closed outline? */
export function isInside(outline, x, y) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i];
    const [xj, yj] = outline[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
