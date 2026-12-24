// Forty small sails that go round the world on the canal once the boat-builder has been written to, and the punts at the locks.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { makesWay } from '../life/make-way-for-the-rider.js';
import { shape } from '../models/shape-kit.js';
import { CANAL_LENGTH, CANAL_RING } from '../routes/canal-rail-and-ropes.js';

const BOATS = 40;
export const puntShape = () => shape((kit) => {
  kit.slab([[-1.1, 0], [1.1, 0], [1.35, 0.6], [-1.35, 0.6]], 5.4, { paint: '#8a5a34', top: '#b87f49' });
  for (const z of [-2.7, 2.7]) kit.box(2.3, 0.14, 1.2, { at: [0, 0.52, z], paint: '#c48a52' });
  kit.box(1.9, 0.12, 0.5, { at: [0, 0.4, 0.6], paint: '#efc65a' });
  kit.box(2.72, 0.1, 5.2, { at: [0, 0.58, 0], paint: '#2f7f88' });
  kit.box(2.2, 0.12, 4.7, { at: [0, 0.6, 0], paint: '#6d472a' });
});
const sailShape = () => shape((kit) => {
  kit.slab([[-0.9, 0], [0.9, 0], [1.2, 0.6], [-1.2, 0.6]], 4.6, { paint: '#fffaf0', top: '#efe0ba' });
  // the wind lays mast and sails over: from overhead you look on the cloth, not on its edge
  kit.group({ at: [0, 0.4, 0], turn: [0, 0, 0.62] }, () => {
    kit.pillar(0.09, 0.06, 6, { paint: '#6d472a', sides: 6 });
    kit.slab([[0, 0], [2.7, 0.1], [0, 4.8]], 0.08, { at: [0, 0.6, 0.1], turn: [0, Math.PI / 2, 0], paint: '#ffffff' });
    kit.slab([[0, 0], [-1.6, 0.1], [0, 4]], 0.08, { at: [0, 0.6, 0], turn: [0, Math.PI / 2, 0], paint: '#f3dfae' });
  });
});

/** Adds the boats. Returns { sail(time, share, wrapTo) }. */
export function sailTheRegatta(stage) {
  const { scene } = stage;
  const scale = new THREE.Vector3();
  const mesh = new THREE.InstancedMesh(sailShape(), landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, glow: 0.12, defines: { SOFT: 1, THIN: 1 } }), BOATS);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const tints = ['#ffffff', '#ffd98a', '#a9d3c8', '#f0b08a', '#b9cbe0'];
  const color = new THREE.Color();
  for (let n = 0; n < BOATS; n++) mesh.setColorAt(n, color.set(tints[n % tints.length]));
  scene.add(mesh);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  return {
    sail(time, share, wrapTo, rider = null) {
      mesh.visible = share > 0;
      if (!mesh.visible) return;
      mesh.count = Math.max(1, Math.floor(share * BOATS));
      for (let n = 0; n < mesh.count; n++) {
        const at = (((n / BOATS) * CANAL_LENGTH + time * (3 + (n % 5) * 0.12) + n * 3) % CANAL_LENGTH) / CANAL_LENGTH;
        const p = at * (CANAL_RING.length - 1.001);
        const i = Math.floor(p);
        const [a0, l0] = CANAL_RING[i];
        const [a1, l1] = CANAL_RING[i + 1];
        const a = a0 + (a1 - a0) * (p - i);
        const line = l0 + (l1 - l0) * (p - i);
        // they keep to one half of the water, and before a punt they go over to the bank their sails lean to
        const over = makesWay({ around: ((a % AROUND) + AROUND) % AROUND, along: line }, rider, true);
        const l = line - Math.abs(Math.sin(n * 7)) * 2.4 * (1 - over) + 4.3 * over;
        turn.setFromAxisAngle(up, -Math.atan2(a1 - a0, l1 - l0));
        matrix.compose(new THREE.Vector3(wrapTo(a), -0.7 + Math.sin(time * 1.5 + n) * 0.06, -l), turn, scale.setScalar(stage.tooClose(((a % AROUND) + AROUND) % AROUND, 1, l, 4) ? 0.001 : 1.6));
        mesh.setMatrixAt(n, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
