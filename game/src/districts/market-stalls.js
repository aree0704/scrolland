// The stalls of the town markets: a striped awning in the colour of the district over fruit, pots or loaves, and flags between them.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { groundHeight } from '../world/ground.js';
import { DISTRICTS } from './district-list.js';
import { STALLS } from './where-the-markets-stand.js';

const AWNINGS = ['#5f8a4c', '#c8693c', '#2d6196', '#2f7f88', '#33567c', '#d98a3a', '#c79b45', '#8f5b50'];
const WOOD = '#9a6a3e';

function crate(kit, x, z, fill) {
  kit.group({ at: [x, 0.98, z], turn: [0.32, 0, 0] }, () => {
    kit.box(0.86, 0.2, 0.62, { paint: '#c08a52', foot: 0.2 });
    for (let n = 0; n < 12; n++) kit.ball(0.125, { at: [-0.3 + (n % 4) * 0.2, 0.22 + (n % 3) * 0.015, -0.2 + Math.floor(n / 4) * 0.2], paint: fill[n % fill.length], sides: 7, rows: 5 });
  });
}

const GOODS = [
  (kit) => {
    crate(kit, -1.2, -0.75, ['#e08a2a', '#eba03c']);
    crate(kit, -0.3, -0.75, ['#8fb84a', '#a9cc5c']);
    crate(kit, 0.6, -0.75, ['#e9c545', '#f2d568']);
    crate(kit, 1.45, -0.75, ['#7a4a5a', '#8f5a68']);
  },
  (kit) => {
    for (const [x, z, r, paint] of [[-1.4, -0.7, 0.26, '#b5653c'], [-0.8, -0.85, 0.2, '#e6d3a4'], [-0.3, -0.65, 0.3, '#3f7f96'], [0.4, -0.8, 0.23, '#d98a4a'], [0.95, -0.7, 0.28, '#e6d3a4'], [1.5, -0.8, 0.2, '#4f8a6a']]) {
      kit.turned([[r * 0.6, 0], [r, r * 0.9], [r * 0.9, r * 1.5], [r * 0.45, r * 2], [r * 0.6, r * 2.3], [0, r * 2.2]], { at: [x, 0.98, z], paint, top: '#fff4dc', sides: 14 });
    }
  },
  (kit) => {
    for (let n = 0; n < 7; n++) kit.ball(0.2, { at: [-1.45 + n * 0.32, 1.1 + (n % 2) * 0.02, -0.75 - (n % 2) * 0.14], scale: [0.8, 0.62, 1.5], turn: [0, (n % 3) * 0.3 - 0.3, 0], paint: '#b9722e', top: '#efc07a', sides: 9, rows: 7 });
    for (const [x, y] of [[1.1, 0.98], [1.1, 1.22], [1.62, 0.98]]) kit.pillar(0.25, 0.25, 0.22, { at: [x, y, -0.72], paint: '#eccb62', top: '#f7e29a', sides: 14 });
  },
];

/** One stall; the front looks towards minus z. */
const stall = (awning, goods) => shape((kit) => {
  for (const x of [-1.95, 1.95]) for (const [z, high] of [[-1.15, 2.35], [1.05, 2.95]]) kit.pillar(0.07, 0.06, high, { at: [x, 0, z], paint: WOOD, sides: 7 });
  kit.box(3.8, 0.1, 1.15, { at: [0, 0.9, -0.7], paint: '#d8b27a' });
  kit.box(3.7, 0.86, 0.07, { at: [0, 0.05, -1.2], paint: awning });
  for (let n = 0; n < 5; n++) kit.box(0.34, 0.86, 0.09, { at: [-1.48 + n * 0.74, 0.05, -1.21], paint: '#fff6e0' });
  // eight stripes of canvas with a scalloped edge
  for (let n = 0; n < 8; n++) {
    const x = -1.92 + (n + 0.5) * 0.48;
    const paint = n % 2 ? '#fff6e0' : awning;
    kit.box(0.48, 0.06, 2.75, { at: [x, 2.68, -0.2], turn: [0.25, 0, 0], paint, centred: true });
    kit.pillar(0.24, 0.24, 0.05, { at: [x, 2.3, -1.54], turn: [Math.PI / 2, 0, 0], paint, centred: true, sides: 12 });
  }
  GOODS[goods](kit);
  // what did not fit on the counter
  kit.pillar(0.34, 0.34, 0.8, { at: [2.45, 0, 0.1], paint: '#a4642f', top: '#c48748', sides: 12 });
  for (const y of [0.16, 0.62]) kit.pillar(0.355, 0.355, 0.07, { at: [2.45, y, 0.1], paint: '#4a4a52', sides: 12 });
  kit.turned([[0.3, 0], [0.38, 0.22], [0.3, 0.5], [0.14, 0.62], [0.2, 0.74], [0, 0.7]], { at: [-2.4, 0, -0.35], paint: '#cdb78c', top: '#efe0ba', sides: 10 });
  kit.box(0.7, 0.42, 0.5, { at: [-2.45, 0, 0.5], turn: [0, 0.3, 0], paint: '#c08a52', foot: 0.2 });
  // a string of small flags to the next stall
  for (let n = 0; n < 7; n++) {
    const x = -2.4 + n * 0.8;
    const sag = 0.34 * (1 - ((n - 3) / 3) ** 2);
    kit.slabFace([[x - 0.17, 3.2 - sag, -1.2], [x + 0.17, 3.2 - sag, -1.2], [x, 2.82 - sag, -1.2]], [0, 0, -1], { paint: ['#fff6e0', awning, '#f2c14e'][n % 3] });
    kit.slabFace([[x - 0.17, 3.2 - sag, -1.21], [x + 0.17, 3.2 - sag, -1.21], [x, 2.82 - sag, -1.21]], [0, 0, 1], { paint: ['#fff6e0', awning, '#f2c14e'][n % 3] });
  }
  for (const x of [-1.95, 1.95]) kit.pillar(0.045, 0.045, 1.1, { at: [x, 2.3, -1.15], paint: WOOD, sides: 6 });
});

/** Sets up every stall. Returns how many markets there are. */
export function setUpTheMarkets(pieces) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', grainy: true });
  const made = {};
  for (const { around, along, turn, district, goods } of STALLS) {
    const mesh = new THREE.Mesh((made[`${district},${goods}`] ??= stall(AWNINGS[district], goods)), paint);
    const height = groundHeight(around, along);
    mesh.position.set(around, height - 0.05, -along);
    mesh.rotation.y = -turn;
    pieces.add(mesh, around, along, 5, { height: height + 1.5, far: 330 });
  }
  return new Set(STALLS.map((one) => DISTRICTS[one.district].id)).size;
}
