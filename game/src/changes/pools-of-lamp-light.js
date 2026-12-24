// The round pool of light under each street lamp, laid over road and grass: this is what shows from the other side at night.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { groundHeight } from '../world/ground.js';

const REACH = 11;
const SIDES = 12;

/** Lays one pool per lamp into a single piece of geometry that follows the ground, or lies level on water. */
function poolShape(lamps, reach, level) {
  const position = [];
  const uv = [];
  const index = [];
  for (const { around, along } of lamps) {
    const first = position.length / 3;
    const lay = (x, y) => {
      const [a, l] = [around + x * reach, along + y * reach];
      position.push(a, level ?? groundHeight(((a % AROUND) + AROUND) % AROUND, l) + 0.3, -l);
      uv.push(x, y);
    };
    lay(0, 0);
    for (const share of [0.4, 0.75, 1]) for (let n = 0; n < SIDES; n++) lay(Math.sin((n / SIDES) * Math.PI * 2) * share, Math.cos((n / SIDES) * Math.PI * 2) * share);
    for (let n = 0; n < SIDES; n++) {
      const next = (n + 1) % SIDES;
      index.push(first, first + 1 + next, first + 1 + n);
      for (const ring of [0, 1]) {
        const [p, q] = [first + 1 + ring * SIDES, first + 1 + (ring + 1) * SIDES];
        index.push(p + n, p + next, q + n, p + next, q + next, q + n);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Adds the pools of one town, square by square. Returns the paint, whose glow is the strength of the lamps. */
export function layPoolsOfLight(pieces, squares, { reach = REACH, level = null } = {}) {
  const light = landPaint({ glow: 0, lift: 2, side: THREE.DoubleSide, transparent: true, defines: { POOL: 1 } });
  light.blending = THREE.AdditiveBlending;
  light.depthWrite = false;
  for (const { lamps, middle } of squares) {
    const mesh = new THREE.Mesh(poolShape(lamps, reach, level), light);
    mesh.renderOrder = 2;
    pieces.add(mesh, ...middle, 124, { height: 8, shadow: false });
  }
  return light;
}
