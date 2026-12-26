// Donkey carts that trundle round the ring roads with hay, barrels, bricks and parcels.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { roadById } from '../roads/road-curves.js';
import { DRY_ROADS } from '../routes/roads-that-can-be-lost.js';
import { isOpenNow } from '../rules/a-delivery-changes-the-map-for-good.js';
import { isGone } from '../rules/every-letter-opens-and-closes.js';
import { canalIsWet } from '../travel/what-is-underfoot.js';
import { FOLK_HEADS } from '../people/folk-heads.js';
import { makesWay } from './make-way-for-the-rider.js';
import { upAndDown } from './up-and-down-the-road.js';

/** How far from the middle of the road a cart keeps, in metres: walkers have the edge, and it goes past them. */
const KEEPS_ASIDE = 1.15;

const ROUNDS = ['ring-a1', 'ring-a3', 'ring-a5', 'ring-a7', 'ring-a9', 'start-lane', 'ring-b1', 'ring-b2', 'ring-b3', 'ring-b4', 'stone-road', 'pear-road', 'ink-road', 'cut-road', 'ring-c1', 'ring-c2', 'ring-c3', 'ring-c4'];

/** How many carts there are on each reach of the dry canal, and where on their round they begin. */
const IN_THE_BED = [[1, [0.02, 0.13, 0.27, 0.42, 0.55, 0.68, 0.79, 0.9]], [2, [0.12, 0.45, 0.8]], [3, [0.3]], [4, [0.1, 0.6]]];
/** One reach of the bed from bridge to bridge: down the ramp, along the bed and up again. */
function bedOf(n) {
  const [down, bed, up] = DRY_ROADS.filter(({ id }) => id === `dry-${n}`);
  const all = (name) => [...down[name], ...bed[name].slice(1), ...up[name].slice(1)];
  return { ...bed, line: all('line'), heights: all('heights') };
}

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
  const onRoads = ROUNDS.map((id, n) => ({ road: roadById[id], load: n % LOADS.length, at: (n * 0.37) % 1, pace: 0.42 + (n % 3) * 0.05 }));
  // the dry canal is the only level road there is: more carts than on any other, until the water comes
  const beds = Object.fromEntries(IN_THE_BED.map(([n]) => [n, bedOf(n)]));
  const inTheBed = IN_THE_BED.flatMap(([n, places]) => places.map((at, k) => ({ road: beds[n], load: (n + k) % LOADS.length, at, pace: 0.44 + (k % 2) * 0.02 })));
  const carts = [...onRoads, ...inTheBed];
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
    roll(time, centre, rider, land) {
      for (const { mesh, list } of meshes) {
        let n = 0;
        for (const one of list) {
          if (land && !one.road.isDry && isGone(land, one.road.id)) continue;
          if (land && one.road.needs && !isOpenNow(land, one.road.needs)) continue;
          const run = one.at * (one.road.line.length - 2) * 2 + Math.max(0, time) * one.pace;
          const { middle, height: road, across, side: hand, facing, lean } = upAndDown(one.road, run, KEEPS_ASIDE);
          const over = makesWay({ around: ((middle.around % AROUND) + AROUND) % AROUND, along: middle.along }, rider);
          const side = hand * (KEEPS_ASIDE + over * (one.road.width / 2 + 0.2 - KEEPS_ASIDE));
          const a = middle.around + across[0] * side;
          const l = middle.along + across[1] * side;
          turn.setFromEuler(tip.set(lean, -facing, Math.sin(time * 5 + n) * 0.012));
          const flat = ((a % AROUND) + AROUND) % AROUND;
          // in the bed they are gone when the head of the water reaches them
          if (land && one.road.isDry && canalIsWet(land, flat)) continue;
          const height = road + 0.1;
          const away = stage.fromEye(flat, height, l);
          if (away > 300) continue;
          matrix.compose(new THREE.Vector3(stage.nearCopy(flat, centre), height, -l), turn, new THREE.Vector3().setScalar(away < 5.5 ? 0.001 : 1.15));
          mesh.setMatrixAt(n, matrix);
          // one spot under the cart and one under the donkey
          if (away < 90 && away >= 5.5) for (const [ahead, wide, long] of [[-0.6, 3.1, 4.8], [2.9, 1.5, 2.8]]) {
            stage.spots?.under(stage.nearCopy(flat, centre) + Math.sin(facing) * ahead, l + Math.cos(facing) * ahead, road, { wide, long, facing, strength: 0.92 * Math.min(1, (90 - away) / 40) });
          }
          n++;
        }
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
