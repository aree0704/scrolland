// The Meeting Viaduct: arches stacked on arches from both sides of the world until they meet, upside down to each other, in the middle.
import * as THREE from 'three';
import { RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { shape } from '../models/shape-kit.js';

const TIERS = 5;

/** One storey: a wall pierced by tall arches. */
function storey(kit, y, high, wide, deep, arches, paint, top) {
  const face = new THREE.Shape();
  face.moveTo(-wide / 2, 0);
  face.lineTo(wide / 2, 0);
  face.lineTo(wide / 2, high);
  face.lineTo(-wide / 2, high);
  face.closePath();
  const step = wide / arches;
  for (let n = 0; n < arches; n++) {
    const x = -wide / 2 + step * (n + 0.5);
    const half = step * 0.34;
    const hole = new THREE.Path();
    hole.moveTo(x - half, 1.4);
    hole.lineTo(x - half, high - half - 4);
    hole.absarc(x, high - half - 4, half, Math.PI, 0, true);
    hole.lineTo(x + half, 1.4);
    hole.closePath();
    face.holes.push(hole);
  }
  const solid = new THREE.ExtrudeGeometry(face, { depth: deep, bevelEnabled: false, curveSegments: 10 });
  solid.translate(0, 0, -deep / 2);
  kit.add(solid, { at: [0, y, 0], paint, top, flat: true });
  kit.box(wide + 2.4, 1.8, deep + 2.4, { at: [0, y + high - 1.8, 0], paint: '#e8d9c8' });
}

/** One half, from the ground to the middle of the tube, given the height of the ground it stands on. */
export function buildViaductHalf(footHeight) {
  const reach = RADIUS - footHeight;
  const high = reach / TIERS;
  const geometry = shape((kit) => {
    kit.box(66, 3, 24, { at: [0, -1.4, 0], paint: '#b9a18e' });
    for (let n = 0; n < TIERS; n++) {
      const wide = 58 - n * 7;
      const deep = 15 - n * 1.7;
      storey(kit, n * high, high, wide, deep, [4, 4, 3, 3, 2][n], n % 2 ? '#b98877' : '#a87565', n % 2 ? '#cda18e' : '#bf8d7b');
      for (const side of [-1, 1]) kit.box(3, high - 2, deep + 3, { at: [side * (wide / 2 - 0.5), n * high, 0], paint: '#8f5b50', top: '#b07a6b' });
    }
    kit.box(21, 1.2, 12.4, { at: [0, 119, 0], paint: '#e8d9c8' });
    // a stair that zigzags up the face
    for (let n = 0; n < 24; n++) {
      const y = (n / 24) * 118;
      const from = n % 2 ? 7 : -7;
      kit.bar([from, y, 9.2 - (y / reach) * 5], [-from, y + 118 / 24, 9.2 - ((y + 5) / reach) * 5], 0.42, { paint: '#f1e4d4', square: true });
    }
  });
  return { geometry, at: [0, 0, 0], reach: 118 };
}
