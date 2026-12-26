// Lays the cream roads on the land as real strips with ruts and kerbs, and builds arches where they cross water.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { ShapeKit } from '../models/shape-kit.js';
import { DRY_ROADS, GREEN_LANE } from '../routes/roads-that-can-be-lost.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';
import { TURNINGS } from '../world/slipways-into-the-bed.js';
import { DECKS } from './bridge-decks.js';
import { ROAD_LINES, sideOf } from './road-curves.js';

// Across the road, from the middle outwards: share of the half width, colour, height above the bed.
const PROFILE = [
  [-1.13, '#7c6a4a', -0.12], [-1.0, '#a8946c', 0.05], [-0.93, '#f6ecd2', 0.09], [-0.62, '#f3e6c4', 0.1], [-0.5, '#d9c597', 0.07], [-0.34, '#efe0ba', 0.1],
  [0, '#f7eed6', 0.12], [0.34, '#efe0ba', 0.1], [0.5, '#d9c597', 0.07], [0.62, '#f3e6c4', 0.1], [0.93, '#f6ecd2', 0.09], [1.0, '#a8946c', 0.05], [1.13, '#7c6a4a', -0.12],
];

/** What is left of a road that a letter has taken: earth where the stones were, and grass coming in from both sides. */
export const GROWN_OVER = [
  [-1.2, '#8d9a52', 0.04], [-0.95, '#a3a860', 0.1], [-0.6, '#b39a68', 0.09], [-0.42, '#8a6f48', 0.07], [-0.25, '#9ba25a', 0.11],
  [0, '#a9ad62', 0.13], [0.25, '#9ba25a', 0.11], [0.42, '#8a6f48', 0.07], [0.6, '#b39a68', 0.09], [0.95, '#a3a860', 0.1], [1.2, '#8d9a52', 0.04],
];

export function strip(road, from, to, profile = PROFILE) {
  const position = [];
  const color = [];
  const index = [];
  const across = [];
  const tint = new THREE.Color();
  for (let n = from; n <= to; n++) {
    const [a, l] = road.line[n];
    const [sx, sy] = sideOf(road.line, n);
    for (const [share, paint, up] of profile) {
      const w = (share * road.width) / 2;
      const x = a + sx * w;
      const y = l + sy * w;
      position.push(x, Math.max(road.heights[n], road.lift ? -9 : groundHeight(x, y) - 0.02) + up, -y);
      tint.set(paint);
      color.push(tint.r, tint.g, tint.b, 1);
      across.push(share, n);
    }
  }
  const wide = profile.length;
  for (let n = 0; n < to - from; n++) {
    for (let k = 0; k < wide - 1; k++) {
      const a = n * wide + k;
      index.push(a, a + 1, a + wide + 1, a, a + wide + 1, a + wide);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 4));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(across, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Stone sides, a parapet and arches for one raised stretch. */
function arches(deck) {
  const { road, from, to } = deck;
  const kit = new ShapeKit();
  const stone = '#d8cba9';
  for (let n = from; n < to; n++) {
    const [a0, l0] = road.line[n];
    const [a1, l1] = road.line[n + 1];
    const long = Math.hypot(a1 - a0, l1 - l0) + 0.25;
    const turn = Math.atan2(a1 - a0, l1 - l0);
    const middle = [(a0 + a1) / 2, (l0 + l1) / 2];
    const high = (road.heights[n] + road.heights[n + 1]) / 2;
    const lean = Math.atan2(road.heights[n + 1] - road.heights[n], long);
    kit.group({ at: [middle[0], high, -middle[1]], turn: [lean, -turn, 0] }, () => {
      kit.box(road.width + 1, 0.7, long, { at: [0, -0.72, 0], paint: stone });
      // the parapet is open where a track turns off into the bed of the canal
      if (TURNINGS.some((turning) => turning.road === road.id && n <= turning.at && n >= turning.at - 2)) return;
      for (const side of [-1, 1]) {
        kit.box(0.45, 1.1, long, { at: [(side * (road.width + 0.7)) / 2, -0.1, 0], paint: '#e6dabb', foot: 0.2 });
        kit.box(0.62, 0.16, long, { at: [(side * (road.width + 0.7)) / 2, 1.0, 0], paint: '#b9a67d' });
      }
    });
    const ground = groundHeight(...middle);
    // no pier stands in the middle of the canal, where the punts pass
    if ((n - from) % 3 === 1 && high - ground > 1.6 && Math.abs(middle[1] - canalAlong(middle[0])) > 5) {
      const tall = high - ground + 1;
      kit.group({ at: [middle[0], ground - 1, -middle[1]], turn: [0, -turn, 0] }, () => {
        kit.box(road.width + 1.2, tall - 0.4, 2, { paint: '#cbbd98', top: '#ddd0ad', foot: 0.35 });
        kit.box(road.width + 2, 0.5, 2.8, { at: [0, tall - 0.95, 0], paint: '#b9a67d' });
      });
    }
  }
  return kit.build();
}

/** Builds every road; closed ones stay hidden until their letter opens them. Returns { roadId: pieces }. */
export function buildRoads(pieces) {
  const paint = landPaint({ vertexColors: true, printed: true, grainy: true, lift: 2, defines: { ROAD: 1 } });
  const stonePaint = landPaint({ vertexColors: true, grainy: true });
  const built = {};
  for (const road of [...ROAD_LINES, ...DRY_ROADS, GREEN_LANE]) {
    built[road.id] ??= [];
    if (road.id === 'bridge-street') continue;
    const add = (mesh, n, reach, shadow) => {
      const [a, l] = road.line[n];
      const piece = pieces.add(mesh, ((a % AROUND) + AROUND) % AROUND, l, reach, { shadow, height: road.heights[n] });
      mesh.userData.baseX = -Math.floor(a / AROUND) * AROUND;
      // the bed of the canal is ridden from the first day, but it has no stones yet
      piece.on = !road.needs && !road.isDry;
      built[road.id].push(piece);
    };
    const chunk = 26;
    for (let from = 0; from < road.line.length - 1; from += chunk) {
      const to = Math.min(road.line.length - 1, from + chunk);
      add(new THREE.Mesh(strip(road, from, to), paint), Math.round((from + to) / 2), 60, false);
    }
    for (const deck of DECKS) if (deck.road === road) add(new THREE.Mesh(arches(deck), stonePaint), Math.round((deck.from + deck.to) / 2), 30 + (deck.to - deck.from) * 2, true);
  }
  return built;
}
