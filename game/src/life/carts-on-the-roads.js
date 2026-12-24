// Donkey carts that trundle round the ring roads with hay, barrels, bricks and parcels.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { roadById } from '../roads/road-curves.js';
import { sideOf } from '../roads/build-roads.js';
import { FOLK_HEADS } from '../people/folk-heads.js';
import { makesWay } from './make-way-for-the-rider.js';

const ROUNDS = ['ring-a1', 'ring-a3', 'ring-a5', 'ring-a7', 'ring-a9', 'start-lane', 'ring-b1', 'ring-b2', 'ring-b3', 'ring-b4', 'stone-road', 'pear-road', 'ink-road', 'cut-road', 'ring-c1', 'ring-c2', 'ring-c3', 'ring-c4'];

const donkey = (kit) => {
  kit.ball(0.42, { at: [0, 1.05, -2.5], scale: [0.85, 0.9, 1.55], paint: '#9b8f84', top: '#b9ada0' });
  kit.bar([0, 1.2, -2.95], [0, 1.72, -3.35], 0.17, { end: 0.13, paint: '#a99d92' });
  kit.ball(0.2, { at: [0, 1.75, -3.5], scale: [0.85, 0.9, 1.6], paint: '#b9ada0' });
  kit.ball(0.13, { at: [0, 1.66, -3.76], paint: '#efe6d8', sides: 10 });
  for (const x of [-0.1, 0.1]) kit.pill(0.055, 0.24, { at: [x, 2.05, -3.34], turn: [0.2, 0, -x * 2], paint: '#8a7f75' });
  for (const x of [-0.12, 0.12]) kit.ball(0.04, { at: [x, 1.82, -3.6], paint: '#1b1a22', sides: 6, rows: 5 });
  for (const x of [-0.2, 0.2]) for (const z of [-2.95, -2.1]) kit.pillar(0.09, 0.1, 0.85, { at: [x, 0, z], paint: '#8a7f75', sides: 7 });
  kit.box(0.8, 0.1, 0.5, { at: [0, 1.38, -2.5], paint: '#2f7f88' });
};
const LOADS = [
  (kit) => { kit.ball(1.05, { at: [0, 1.7, 0.4], scale: [0.9, 0.8, 1.2], paint: '#d9b04c', top: '#f4d98a' }); },
  (kit) => { for (const z of [-0.2, 0.5, 1.2]) kit.pillar(0.36, 0.36, 1.5, { at: [0, 1.45, z], turn: [0, 0, Math.PI / 2], paint: '#a4642f', centred: true, sides: 14 }); },
  (kit) => { for (let n = 0; n < 9; n++) kit.box(0.42, 0.3, 0.6, { at: [-0.44 + (n % 3) * 0.44, 1.08 + Math.floor(n / 6) * 0.32, -0.1 + (Math.floor(n / 3) % 2) * 0.7], paint: n % 2 ? '#c06a48' : '#d98760' }); },
  (kit) => { [['#efc65a', -0.4, 0], ['#5fa0a8', 0.35, 0.1], ['#e9ddc4', -0.1, 0.9], ['#c98a4a', 0.4, 1]].forEach(([paint, x, z], n) => kit.box(0.62, 0.45 + n * 0.09, 0.6, { at: [x, 1.08, z], turn: [0, n * 0.3, 0], paint })); },
];
const cart = (load) => shape((kit) => {
  donkey(kit);
  kit.box(1.5, 0.16, 2.6, { at: [0, 0.92, 0.4], paint: '#8a5a34' });
  for (const x of [-0.76, 0.76]) {
    kit.box(0.1, 0.5, 2.7, { at: [x, 1.02, 0.4], paint: '#2f7f88' });
    kit.bar([x * 0.8, 1, -0.8], [x * 0.5, 1.1, -3], 0.05, { paint: '#6d472a' });
    kit.ring(0.62, 0.07, { at: [x * 1.16, 0.68, 0.6], turn: [0, Math.PI / 2, 0], paint: '#5e3416', sides: 22, tubeSides: 6 });
    for (let n = 0; n < 4; n++) kit.box(0.06, 1.2, 0.08, { at: [x * 1.16, 0.68, 0.6], turn: [(n * Math.PI) / 4, 0, 0], paint: '#c48a52', centred: true });
  }
  load(kit);
  // the driver on the front board
  kit.turned([[0.36, 0], [0.3, 0.3], [0.26, 0.6], [0.02, 0.8]], { at: [0, 1.1, -0.75], paint: '#d49a2e', sides: 14 });
  kit.group({ at: [0, 2.05, -0.78], scale: 0.95 }, () => FOLK_HEADS.hare(kit));
});

/** Adds the carts. Returns { roll(time, centre) }. */
export function sendOutTheCarts(stage) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', defines: { RIM: '0.25' } });
  const carts = ROUNDS.map((id, n) => ({ road: roadById[id], load: n % LOADS.length, at: (n * 0.37) % 1, pace: 0.42 + (n % 3) * 0.05 }));
  const meshes = LOADS.map((load, k) => {
    const list = carts.filter((one) => one.load === k);
    const mesh = new THREE.InstancedMesh(cart(load), paint, list.length);
    mesh.frustumCulled = false;
    stage.scene.add(mesh);
    return { mesh, list };
  });
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const tip = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    count: carts.length,
    roll(time, centre, rider) {
      for (const { mesh, list } of meshes) {
        let n = 0;
        for (const one of list) {
          const { line, heights } = one.road;
          const last = line.length - 2;
          const run = (one.at * last * 2 + Math.max(0, time) * one.pace) % (last * 2);
          const back = run > last;
          const p = back ? last * 2 - run : run;
          const i = Math.min(last - 1, Math.floor(p));
          const t = p - i;
          const [sx, sy] = sideOf(line, i);
          const middle = [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
          const over = makesWay({ around: ((middle[0] % AROUND) + AROUND) % AROUND, along: middle[1] }, rider);
          const side = (back ? -1 : 1) * (1.7 + over * (one.road.width / 2 - 1.5));
          const a = middle[0] + sx * side;
          const l = middle[1] + sy * side;
          const facing = Math.atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) + (back ? Math.PI : 0);
          const lean = Math.atan2(heights[i + 1] - heights[i], 4) * (back ? -1 : 1);
          turn.setFromEuler(tip.set(lean, -facing, Math.sin(time * 5 + n) * 0.012));
          const flat = ((a % AROUND) + AROUND) % AROUND;
          const height = heights[i] + (heights[i + 1] - heights[i]) * t + 0.1;
          const away = stage.fromEye(flat, height, l);
          if (away > 300) continue;
          matrix.compose(new THREE.Vector3(stage.nearCopy(flat, centre), height, -l), turn, new THREE.Vector3().setScalar(away < 5.5 ? 0.001 : 1.15));
          mesh.setMatrixAt(n, matrix);
          n++;
        }
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
