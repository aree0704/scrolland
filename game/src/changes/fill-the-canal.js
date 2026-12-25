// The water of the canal: it enters at the sluice and runs both ways round the world until the two ends meet.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { sideOf } from '../roads/road-curves.js';
import { CANAL_RING } from '../routes/canal-rail-and-ropes.js';
import { CANAL, canalAlong } from '../world/land-features.js';

const ACROSS = [[-1, 0], [-0.7, 0.35], [-0.3, 0.8], [0.3, 0.8], [0.7, 0.35], [1, 0]];

/** Adds the ribbon of water, hidden until it fills, and the sluice gate. Returns { fill(share) }. */
export function fillTheCanal(pieces) {
  const level = { value: 0 };
  const paint = landPaint({ vertexColors: true, defines: { WATER: 1, FILLING: 1 }, uniforms: { uFill: level }, clear: 0.55 });
  const made = [];
  const chunk = 32;
  for (let from = 0; from < CANAL_RING.length - 1; from += chunk) {
    const to = Math.min(CANAL_RING.length - 1, from + chunk);
    const position = [];
    const color = [];
    const uv = [];
    const index = [];
    for (let n = from; n <= to; n++) {
      const [a, l] = CANAL_RING[n];
      const [sx, sy] = sideOf(CANAL_RING, n);
      const share = wayRound(CANAL.sluice, a % AROUND) / (AROUND / 2);
      for (const [x, depth] of ACROSS) {
        position.push(a + sx * x * 7.4, -0.55, -(l + sy * x * 7.4));
        color.push(depth, 0, 0);
        // the second number counts the points of the ring: the lanterns stand at every fourth
        uv.push(Math.abs(share), n);
      }
    }
    const wide = ACROSS.length;
    for (let n = 0; n < to - from; n++) for (let k = 0; k < wide - 1; k++) {
      const p = n * wide + k;
      index.push(p, p + 1, p + wide + 1, p, p + wide + 1, p + wide);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    const middle = CANAL_RING[Math.round((from + to) / 2)];
    const piece = pieces.add(new THREE.Mesh(geometry, paint), middle[0], middle[1], 74, { height: 0, shadow: false });
    piece.on = false;
    made.push(piece);
  }

  const wood = landPaint({ vertexColors: true, bend: 'rigid', grainy: true });
  const dam = shape((kit) => {
    kit.box(34, 7, 3, { at: [-24, -4, 0], paint: '#d8cba9', foot: 0.4 });
    kit.box(34, 7, 3, { at: [24, -4, 0], paint: '#d8cba9', foot: 0.4 });
    for (const x of [-6.4, 6.4]) {
      kit.box(2.2, 13, 4, { at: [x, -4, 0], paint: '#e8dcba', foot: 0.3 });
      kit.gable(3.4, 1.6, 5, { at: [x, 9, 0], paint: '#2f7f88', top: '#5fb0b0' });
    }
    kit.box(14, 1, 2.4, { at: [0, 8, 0], paint: '#8a5a34' });
    kit.ring(1.5, 0.16, { at: [0, 10.4, 0], paint: '#c8933f' });
  });
  const gate = shape((kit) => {
    kit.box(10.8, 7, 0.7, { paint: '#a8713f', foot: 0.3 });
    for (const y of [1, 3.2, 5.4]) kit.box(11, 0.4, 0.95, { at: [0, y, 0], paint: '#5d6a68' });
  });
  const along = canalAlong(CANAL.sluice) - 13;
  const stand = new THREE.Mesh(dam, wood);
  const door = new THREE.Mesh(gate, wood);
  stand.position.set(CANAL.sluice, 0, -along);
  door.position.set(CANAL.sluice, -4, -along);
  pieces.add(stand, CANAL.sluice, along, 60);
  pieces.add(door, CANAL.sluice, along, 14);
  return {
    fill(share) {
      for (const piece of made) piece.on = share > 0;
      level.value = share;
      door.position.y = -4 + Math.min(1, share * 6) * 5.6;
    },
  };
}
