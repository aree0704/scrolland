// Lays coloured shapes on the ground, following every rise: a chalk hare, a field of flowers, gilded stone.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { isInside } from '../discovery/overhead-figures.js';
import { groundHeight } from '../world/ground.js';

/**
 * Covers the inside of some outlines with small squares that lie on the ground. grain: size of a square in metres.
 * colorAt(around, along) may give each square its own colour. Returns a piece that is hidden at first.
 */
export function layAShape(pieces, outlines, { color = '#ffffff', grain = 1.2, colorAt = null, up = 0.12, holes = [], glow = 0, gloss = 0 } = {}) {
  let [a0, a1, l0, l1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const outline of outlines) for (const [a, l] of outline) {
    a0 = Math.min(a0, a);
    a1 = Math.max(a1, a);
    l0 = Math.min(l0, l);
    l1 = Math.max(l1, l);
  }
  const position = [];
  const colors = [];
  const index = [];
  const tint = new THREE.Color(color);
  const height = (a, l) => groundHeight(((a % AROUND) + AROUND) % AROUND, l) + up;
  for (let a = a0; a < a1; a += grain) {
    for (let l = l0; l < l1; l += grain) {
      const [x, y] = [a + grain / 2, l + grain / 2];
      if (!outlines.some((o) => isInside(o, x, y)) || holes.some((o) => isInside(o, x, y))) continue;
      if (colorAt) tint.set(colorAt(x, y));
      const n = position.length / 3;
      for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const [u, v] = [a + p * grain, l + q * grain];
        position.push(u, height(u, v), -v);
        colors.push(tint.r, tint.g, tint.b, 1);
      }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const middle = [(a0 + a1) / 2, (l0 + l1) / 2];
  const mesh = new THREE.Mesh(geometry, landPaint({ vertexColors: true, printed: true, lift: 3, glow, gloss }));
  const piece = pieces.add(mesh, ((middle[0] % AROUND) + AROUND) % AROUND, middle[1], Math.hypot(a1 - a0, l1 - l0) / 2 + 12, { shadow: false, height: groundHeight(((middle[0] % AROUND) + AROUND) % AROUND, middle[1]) });
  mesh.userData.baseX = -Math.floor(middle[0] / AROUND) * AROUND;
  piece.on = false;
  return piece;
}
