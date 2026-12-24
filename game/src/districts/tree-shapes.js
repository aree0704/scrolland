// Trees and hedges as soft solid clumps, each with a full shape for close by and a plain one for across the tube.
import * as THREE from 'three';
import { shape } from '../models/shape-kit.js';
import { hashPair } from '../world/seeded-random.js';

/** A lumpy ball: every corner pushed in or out a little, light on top and dark below. */
function clump(kit, r, at, detail, squash, seed, low = '#8f9a80', high = '#ffffff') {
  const ball = new THREE.IcosahedronGeometry(r, detail);
  const p = ball.attributes.position;
  const n = ball.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const push = 0.88 + 0.24 * hashPair(Math.round(v.x * 7 / r), Math.round(v.y * 7 / r) * 31 + Math.round(v.z * 7 / r), seed);
    n.setXYZ(i, v.x / r, v.y / r, v.z / r);
    p.setXYZ(i, v.x * push, v.y * push * squash, v.z * push);
  }
  kit.add(ball, { at, paint: low, top: high });
}
const trunk = (kit, h, r = 0.34) => kit.pillar(r * 1.25, r * 0.8, h, { paint: '#6d5338', top: '#7d6244', sides: 6 });

/** close: near by; far: a few faces only. Colours multiply with the district's own green. */
export const TREE_SHAPES = {
  round: {
    close: () => shape((kit) => {
      trunk(kit, 3);
      clump(kit, 2.7, [0, 5, 0], 2, 0.92, 1);
      clump(kit, 1.9, [1.9, 4.2, 0.7], 1, 0.9, 2);
      clump(kit, 1.8, [-1.7, 4.4, -0.9], 1, 0.9, 3);
      clump(kit, 1.6, [0.3, 6.9, -0.5], 1, 0.9, 4);
    }),
    far: () => shape((kit) => clump(kit, 3.3, [0, 4.9, 0], 1, 1.05, 1)),
    least: () => shape((kit) => clump(kit, 3.6, [0, 4.9, 0], 0, 1.05, 1)),
  },
  tall: {
    close: () => shape((kit) => {
      trunk(kit, 2);
      clump(kit, 1.7, [0, 5.4, 0], 2, 2.5, 6);
      clump(kit, 1.3, [0.3, 3.4, 0.3], 1, 1.6, 7);
    }),
    far: () => shape((kit) => clump(kit, 1.8, [0, 5.3, 0], 1, 2.5, 6)),
    least: () => shape((kit) => clump(kit, 2, [0, 5.3, 0], 0, 2.5, 6)),
  },
  fruit: {
    close: () => shape((kit) => {
      trunk(kit, 1.8, 0.24);
      clump(kit, 1.75, [0, 3.1, 0], 2, 0.86, 9);
      for (let n = 0; n < 9; n++) kit.ball(0.2, { at: [Math.cos(n * 2.4) * 1.62, 2.7 + (n % 3) * 0.55, Math.sin(n * 2.4) * 1.62], paint: '#ffb24d', sides: 6, rows: 5 });
    }),
    far: () => shape((kit) => clump(kit, 1.9, [0, 2.9, 0], 1, 0.95, 9)),
    least: () => shape((kit) => clump(kit, 2.1, [0, 2.9, 0], 0, 0.95, 9)),
  },
  hedge: {
    close: () => shape((kit) => {
      for (const [x, r, s] of [[-1.7, 0.95, 21], [-0.6, 1.08, 22], [0.6, 1.0, 23], [1.7, 1.06, 24]]) clump(kit, r, [x, 0.72, (s % 2) * 0.16 - 0.08], 1, 1.02, s);
    }),
    far: () => shape((kit) => kit.gable(1.9, 1.7, 4.9, { turn: [0, Math.PI / 2, 0], paint: '#c3cbb4', top: '#ffffff' })),
  },
};
