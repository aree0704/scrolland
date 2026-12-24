// Washing hung out between the houses: shirts, sheets and stockings that stir in the air of every town.
import * as THREE from 'three';
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { ShapeKit } from '../models/shape-kit.js';
import { bankDistance, groundHeight, plannedRoadDistance } from '../world/ground.js';
import { seededRandom } from '../world/seeded-random.js';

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
export function hangTheWashing(pieces, houses, most = 44) {
  const random = seededRandom(31);
  const paint = landPaint({ vertexColors: true, bend: 'rigid', defines: { SOFT: 1 } });
  const kinds = [0, 1, 2, 3].map(() => lineOfWashing(random));
  let hung = 0;
  const step = Math.max(1, Math.floor(houses.length / (most * 2.2)));
  for (let n = 3; n < houses.length && hung < most; n += step) {
    const house = houses[n];
    const turn = house.turn + Math.PI / 2;
    const around = house.around + Math.cos(turn) * 11;
    const along = house.along + Math.sin(turn) * 11;
    if (plannedRoadDistance(around, along) < 6 || bankDistance(around, along).best > -6) continue;
    if (houses.some((other) => other !== house && Math.hypot(wayRound(other.around, around), other.along - along) < 7)) continue;
    const level = [-4, 4].map((x) => groundHeight(around + x, along));
    if (Math.abs(level[0] - level[1]) > 1.6) continue;
    const mesh = new THREE.Mesh(kinds[n % 4], paint);
    mesh.position.set(around, Math.min(...level) - 0.1, -along);
    mesh.rotation.y = (n % 5) * 0.4;
    pieces.add(mesh, around, along, 7, { height: level[0] + 2, far: 420 });
    hung++;
  }
  return hung;
}
