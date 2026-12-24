// The ladder on every landmark: two rails and rungs that lean on its wall, and a painted board at the foot that says "up".
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { ladderAt } from '../rules/walk-jump-and-climb.js';
import { LADDERS } from '../travel/things-to-use.js';

const HALF = 0.42;

/** One straight length of ladder, from the origin upwards. */
function length(kit, tall) {
  for (const x of [-HALF, HALF]) kit.box(0.11, tall, 0.16, { at: [x, 0, 0], paint: '#fff6e0' });
  for (let y = 0.5; y < tall; y += 0.7) kit.box(HALF * 2, 0.09, 0.12, { at: [0, y, 0], paint: y % 7 < 0.7 ? '#2f7f88' : '#d7bd8a' });
}

/** The whole ladder, standing on its foot, climbed from the side of minus along (towards plus z). */
const ladderShape = (ladder) => shape((kit) => {
  const tall = ladder.to - ladder.from;
  const inward = (y) => ladder.along - ladderAt(ladder, ladder.from + y);
  const joints = ladder.way.length ? ladder.way.map(([height]) => height - ladder.from) : [0, tall];
  for (let n = 1; n < joints.length; n++) {
    const [low, high] = [joints[n - 1], joints[n] + (n === joints.length - 1 ? 1.2 : 0)];
    const lean = inward(high) - inward(low);
    kit.group({ at: [0, low, inward(low)], turn: [Math.atan2(lean, high - low), 0, 0] }, () => length(kit, Math.hypot(lean, high - low)));
  }
  // stays hold it to the wall behind it, or to the mast where there is no wall
  for (let y = 8; y < tall; y += 12) {
    const gap = ladder.axis - ladderAt(ladder, ladder.from + y);
    const deep = ladder.way.length && gap < 16 ? gap : 2.6;
    for (const x of [-HALF, HALF]) kit.bar([x, y, inward(y)], [x * 1.3, y - 0.4, inward(y) - deep], 0.08, { paint: '#8a6a3a', sides: 5 });
  }
  // the board: an arrow that points at the ceiling
  kit.pillar(0.07, 0.07, 2.6, { at: [1.75, 0, 0.5], paint: '#8a5a34', sides: 6 });
  kit.box(1.15, 1.35, 0.1, { at: [1.75, 1.7, 0.5], paint: '#2f7f88' });
  kit.slab([[-0.36, 0.55], [0.36, 0.55], [0, 1.12]], 0.06, { at: [1.75, 1.75, 0.58], paint: '#fff6e0' });
  kit.box(0.24, 0.48, 0.06, { at: [1.75, 1.84, 0.58], paint: '#fff6e0' });
});

/** Stands a ladder at the foot of each landmark. */
export function standTheLadders(pieces) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', clear: 0.3 });
  for (const ladder of LADDERS) {
    const tall = ladder.to - ladder.from;
    const mesh = new THREE.Mesh(ladderShape(ladder), paint);
    // a ladder on the side of a tower is one straight piece with it, so it is placed from the tower's middle
    if (ladder.wall) mesh.geometry.rotateY(-ladder.faces).translate(0.5 - ladder.wall[1], 0, 0);
    mesh.position.set(ladder.wall?.[0] ?? ladder.around, ladder.from, -(ladder.along + (ladder.wall ? 0 : 0.5)));
    pieces.add(mesh, ladder.around, ladder.along, tall / 2 + 16, { height: ladder.from + tall / 2, far: 330 });
  }
  return LADDERS.length;
}
