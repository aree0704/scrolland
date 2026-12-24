// Skeins of wild geese that fly the length of the land through the weightless middle, some with their feet to you.
import * as THREE from 'three';
import { ALONG, AROUND, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';

const SKEINS = [
  { around: 210, height: 96, count: 9, pace: 9, start: 420, way: 1 },
  { around: 860, height: 112, count: 7, pace: 8, start: 900, way: -1 },
  { around: 1130, height: 88, count: 7, pace: 8.5, start: 150, way: 1 },
];

const body = () => shape((kit) => {
  kit.ball(0.42, { scale: [0.8, 0.75, 1.9], paint: '#cfc6b8', top: '#fffaf0', sides: 12, rows: 9 });
  kit.tube([[0, 0.08, -0.6], [0, 0.2, -1.1], [0, 0.22, -1.65]], 0.13, { paint: '#3a3f4a', sides: 8 });
  kit.ball(0.17, { at: [0, 0.25, -1.76], scale: [0.9, 0.9, 1.3], paint: '#3a3f4a', sides: 8, rows: 6 });
  kit.pillar(0.08, 0.01, 0.34, { at: [0, 0.22, -1.94], turn: [-Math.PI / 2, 0, 0], paint: '#ef8a24', sides: 6 });
  kit.slab([[-0.3, 0], [0.3, 0], [0.16, 0.62], [-0.16, 0.62]], 0.07, { at: [0, 0.05, 0.6], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0' });
});
const wing = () => shape((kit) => {
  kit.slab([[0, -0.42], [0.9, -0.55], [2.1, -0.2], [2.5, 0.12], [1.5, 0.3], [0, 0.46]], 0.07, { turn: [Math.PI / 2, 0, 0], paint: '#e6dccb', top: '#fffaf0' });
  kit.slab([[1.5, -0.37], [2.1, -0.2], [2.5, 0.12], [1.5, 0.3]], 0.085, { turn: [Math.PI / 2, 0, 0], paint: '#5d5f66' });
});

/** Adds the geese. Returns { fly(time, centre) }. */
export function letTheGeeseFly(stage) {
  const birds = SKEINS.flatMap((skein) => Array.from({ length: skein.count }, (_, n) => {
    const row = Math.ceil(n / 2);
    return { skein, side: (n % 2 ? 1 : -1) * row * 3.6, behind: row * 3.4, phase: n * 0.6 };
  }));
  const paint = landPaint({ vertexColors: true, bend: 'rigid', clear: 0.2 });
  const bodies = new THREE.InstancedMesh(body(), paint, birds.length);
  const wings = new THREE.InstancedMesh(wing(), landPaint({ vertexColors: true, bend: 'rigid', clear: 0.2, side: THREE.DoubleSide }), birds.length * 2);
  for (const mesh of [bodies, wings]) {
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    stage.scene.add(mesh);
  }
  const matrix = new THREE.Matrix4();
  const part = new THREE.Matrix4();
  const flip = new THREE.Matrix4();
  return {
    fly(time, centre) {
      birds.forEach((bird, n) => {
        const { skein } = bird;
        const long = ALONG - 60;
        const run = (skein.start + time * skein.pace) % (long * 2);
        const back = run > long;
        const along = 30 + (back ? long * 2 - run : run) - bird.behind * (back ? -1 : 1);
        const reach = RADIUS - skein.height;
        const drift = Math.sin(time * 0.05 + skein.start) * 40;
        const around = (((skein.around + drift + (bird.side * RADIUS) / reach) % AROUND) + AROUND) % AROUND;
        const beat = Math.sin(time * 6.5 - bird.phase);
        matrix.makeRotationY(back ? Math.PI : 0).setPosition(stage.nearCopy(around, centre), skein.height + beat * -0.12, -along);
        const own = part.makeScale(1.25, 1.25, 1.25);
        matrix.multiply(own);
        bodies.setMatrixAt(n, matrix);
        for (const side of [0, 1]) {
          part.makeRotationZ((side ? 1 : -1) * (beat * 0.55 + 0.1)).setPosition(side ? 0.22 : -0.22, 0.12, -0.1);
          if (!side) part.multiply(flip.makeScale(-1, 1, 1));
          wings.setMatrixAt(n * 2 + side, part.premultiply(matrix));
        }
      });
      bodies.instanceMatrix.needsUpdate = true;
      wings.instanceMatrix.needsUpdate = true;
    },
  };
}
