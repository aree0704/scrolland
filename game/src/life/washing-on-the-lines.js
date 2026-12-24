// Washing hung out between the houses: shirts, sheets and stockings that stir in the air of every town.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { ShapeKit } from '../models/shape-kit.js';
import { seededRandom } from '../world/seeded-random.js';
import { whereTheWashingHangs } from './where-the-washing-hangs.js';

const COLORS = ['#fffaf0', '#f3d9a8', '#a9d3c8', '#e9a07a', '#b9cbe0', '#fffaf0', '#efc65a'];

function lineOfWashing(random) {
  const kit = new ShapeKit();
  for (const x of [-4.6, 4.6]) {
    kit.pillar(0.09, 0.07, 3.1, { at: [x, 0, 0], paint: '#6d472a', sides: 6 });
    kit.box(0.08, 0.08, 1.1, { at: [x, 2.9, 0], paint: '#6d472a' });
  }
  kit.tube([[-4.6, 2.95, 0], [0, 2.6, 0], [4.6, 2.95, 0]], 0.025, { paint: '#efe6cf', sides: 4, steps: 10 });
  let x = -4;
  while (x < 3.6) {
    const wide = 0.7 + random() * 1.1;
    const long = 0.9 + random() * 0.9;
    const top = 2.6 + (x * x) / 60;
    const paint = COLORS[Math.floor(random() * COLORS.length)];
    if (random() < 0.4) kit.slab([[0, 0], [0.12, 0], [0.12, -0.3], [wide - 0.12, -0.3], [wide - 0.12, 0], [wide, 0], [wide + 0.22, -0.5], [wide - 0.05, -0.55], [wide - 0.1, -long], [0.1, -long], [0.05, -0.55], [-0.22, -0.5]], 0.05, { at: [x, top, 0], paint });
    else kit.box(wide, long, 0.05, { at: [x, top - long, 0], paint, foot: 0.12 });
    x += wide + 0.45;
  }
  return kit.build();
}

/** Adds up to `most` lines beside houses that have room for one. */
export function hangTheWashing(pieces, houses, plants, most = 44) {
  const random = seededRandom(31);
  const paint = landPaint({ vertexColors: true, bend: 'rigid', defines: { SOFT: 1 } });
  const kinds = [0, 1, 2, 3].map(() => lineOfWashing(random));
  const places = whereTheWashingHangs(houses, plants, most);
  for (const { around, along, height, turn, kind } of places) {
    const mesh = new THREE.Mesh(kinds[kind], paint);
    mesh.position.set(around, height - 0.1, -along);
    mesh.rotation.y = turn;
    pieces.add(mesh, around, along, 7, { height: height + 2, far: 420 });
  }
  return places.length;
}
