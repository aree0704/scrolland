// Forty small sails that go round the world on the canal once the boat-builder has been written to, and the punts at the locks.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { makesWay } from '../life/make-way-for-the-rider.js';
import { shape } from '../models/shape-kit.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { CANAL_LENGTH, CANAL_RING, RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { CANAL, canalAlong } from '../world/land-features.js';

const BOATS = 40;
export const puntShape = () => shape((kit) => {
  kit.slab([[-1.1, 0], [1.1, 0], [1.35, 0.6], [-1.35, 0.6]], 5.4, { paint: '#8a5a34', top: '#b87f49' });
  for (const z of [-2.7, 2.7]) kit.box(2.3, 0.14, 1.2, { at: [0, 0.52, z], paint: '#c48a52' });
  kit.box(1.9, 0.12, 0.5, { at: [0, 0.4, 0.6], paint: '#efc65a' });
  kit.box(2.72, 0.1, 5.2, { at: [0, 0.58, 0], paint: '#2f7f88' });
  kit.box(2.2, 0.12, 4.7, { at: [0, 0.6, 0], paint: '#6d472a' });
});
const hullShape = () => shape((kit) => {
  kit.slab([[-0.9, 0], [0.9, 0], [1.2, 0.6], [-1.2, 0.6]], 4.6, { paint: '#fffaf0', top: '#efe0ba' });
});
/** Mast and sails, standing on the foot of the mast. */
const rigShape = () => shape((kit) => {
  kit.pillar(0.09, 0.06, 6, { paint: '#6d472a', sides: 6 });
  kit.slab([[0, 0], [2.7, 0.1], [0, 4.8]], 0.08, { at: [0, 0.6, 0.1], turn: [0, Math.PI / 2, 0], paint: '#ffffff' });
  kit.slab([[0, 0], [-1.6, 0.1], [0, 4]], 0.08, { at: [0, 0.6, 0], turn: [0, Math.PI / 2, 0], paint: '#f3dfae' });
});
/** What the boat-builder puts under them where the canal was paved. */
const wheelShape = () => shape((kit) => {
  for (const z of [-1.4, 1.5]) for (const x of [-1.15, 1.15]) kit.ring(0.42, 0.09, { at: [x, 0, z], turn: [0, Math.PI / 2, 0], paint: '#6d472a', sides: 14, tubeSides: 5 });
  for (const z of [-1.4, 1.5]) kit.bar([-1.15, 0, z], [1.15, 0, z], 0.07, { paint: '#4a3a2c' });
});
/** The wind lays mast and sails over: from overhead you look on the cloth, not on its edge. */
const LEAN = 0.62;

/** Where bridges cross the canal, in points of its ring. */
const BRIDGES = [...ROAD_LINES, RAIL_WAY].flatMap(({ line }) => {
  let nearest = { gap: 6 };
  line.forEach(([a, l]) => {
    const around = ((a % AROUND) + AROUND) % AROUND;
    const gap = Math.abs(l - canalAlong(around));
    if (gap < nearest.gap) nearest = { gap, around };
  });
  if (nearest.around === undefined) return [];
  return [CANAL_RING.reduce((best, [a], n) => (Math.abs(a - nearest.around) < Math.abs(CANAL_RING[best][0] - nearest.around) ? n : best), 0)];
});
/** How far the mast is laid down at this point of the ring: 0 under full sail, 1 below a bridge. */
export function mastDown(point) {
  const metres = CANAL_LENGTH / (CANAL_RING.length - 1);
  const away = Math.min(...BRIDGES.map((n) => {
    const gap = Math.abs(n - point);
    return Math.min(gap, CANAL_RING.length - 1 - gap);
  })) * metres;
  const t = Math.max(0, Math.min(1, (26 - away) / 13));
  return t * t * (3 - 2 * t);
}

/** Adds the boats. Returns { sail(time, share, wrapTo) }. */
export function sailTheRegatta(stage) {
  const { scene } = stage;
  const scale = new THREE.Vector3();
  const paint = landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, glow: 0.12, defines: { SOFT: 1, THIN: 1 } });
  const mesh = new THREE.InstancedMesh(hullShape(), paint, BOATS);
  const rigs = new THREE.InstancedMesh(rigShape(), paint, BOATS);
  const wheels = new THREE.InstancedMesh(wheelShape(), paint, BOATS);
  const tints = ['#ffffff', '#ffd98a', '#a9d3c8', '#f0b08a', '#b9cbe0'];
  const color = new THREE.Color();
  for (const one of [mesh, rigs, wheels]) {
    one.frustumCulled = false;
    one.visible = false;
    for (let n = 0; n < BOATS; n++) one.setColorAt(n, color.set(tints[n % tints.length]));
    scene.add(one);
  }
  const matrix = new THREE.Matrix4();
  const rig = new THREE.Matrix4();
  const lie = new THREE.Euler(0, 0, 0, 'XYZ');
  const foot = new THREE.Vector3(0, 0.4, 0);
  const furl = new THREE.Vector3(1, 1, 1);
  const tilt = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  return {
    sail(time, share, wrapTo, rider = null, isOnWheels = false) {
      mesh.visible = rigs.visible = share > 0;
      wheels.visible = mesh.visible && isOnWheels;
      if (!mesh.visible) return;
      mesh.count = rigs.count = wheels.count = Math.max(1, Math.floor(share * BOATS));
      for (let n = 0; n < mesh.count; n++) {
        // they gain on one another and fall back again, but there is no room on a canal for two sails side by side
        const gains = Math.sin(time * 0.09 + n * 2.4) * 8;
        const at = (((n / BOATS) * CANAL_LENGTH + time * 3.2 + gains + 8) % CANAL_LENGTH) / CANAL_LENGTH;
        const p = at * (CANAL_RING.length - 1.001);
        const i = Math.floor(p);
        const [a0, l0] = CANAL_RING[i];
        const [a1, l1] = CANAL_RING[i + 1];
        const a = a0 + (a1 - a0) * (p - i);
        const line = l0 + (l1 - l0) * (p - i);
        // they keep to one half of the water, and before a punt they go over to the bank their sails lean to
        const over = makesWay({ around: ((a % AROUND) + AROUND) % AROUND, along: line }, rider, true);
        // on the far side stand the roofs of the drowned fair, so they keep near the middle
        const l = line - Math.abs(Math.sin(n * 7)) * 1.4 * (1 - over) + 4.3 * over;
        turn.setFromAxisAngle(up, -Math.atan2(a1 - a0, l1 - l0));
        const float = isOnWheels ? CANAL.bed + 0.95 : -0.7;
        matrix.compose(new THREE.Vector3(wrapTo(a), float + Math.sin(time * 1.5 + n) * 0.06, -l), turn, scale.setScalar(stage.tooClose(((a % AROUND) + AROUND) % AROUND, 1, l, 4) ? 0.001 : 1.6));
        mesh.setMatrixAt(n, matrix);
        wheels.setMatrixAt(n, matrix);
        // before a bridge the sails are furled and the mast is laid down towards the stern; behind it they go up again
        const down = mastDown(p);
        furl.z = 1 - down * 0.92;
        rigs.setMatrixAt(n, matrix.multiply(rig.compose(foot, tilt.setFromEuler(lie.set(down * 1.36, 0, LEAN * (1 - down))), furl)));
      }
      mesh.instanceMatrix.needsUpdate = rigs.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
    },
  };
}
