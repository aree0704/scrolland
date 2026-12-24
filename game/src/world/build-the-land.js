// Builds the ground and the water as real meshes, in squares of 160 metres, all wearing the painted map.
import * as THREE from 'three';
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint, shared } from '../drawing/land-shader.js';
import { bankDistance, CELL, COLUMNS, heightGrid, ROWS } from './ground.js';

const SQUARE = 160;
const CELLS = SQUARE / CELL;

/** One square of ground with smooth normals taken from the whole grid, so that no edge shows between squares. */
function groundSquare(ci, cj) {
  const count = (CELLS + 1) * (CELLS + 1);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const high = (i, j) => heightGrid[Math.max(0, Math.min(ROWS - 1, j)) * COLUMNS + (((i % COLUMNS) + COLUMNS) % COLUMNS)];
  let at = 0;
  let top = 0;
  for (let j = 0; j <= CELLS; j++) {
    for (let i = 0; i <= CELLS; i++) {
      const gi = ci * CELLS + i;
      const gj = cj * CELLS + j;
      const h = high(gi, gj);
      top = Math.max(top, h);
      position.set([gi * CELL, h, -gj * CELL], at);
      const dx = (high(gi + 1, gj) - high(gi - 1, gj)) / (2 * CELL);
      const dy = (high(gi, gj + 1) - high(gi, gj - 1)) / (2 * CELL);
      const length = Math.hypot(dx, 1, dy);
      normal.set([-dx / length, 1 / length, dy / length], at);
      at += 3;
    }
  }
  const index = new Uint16Array(CELLS * CELLS * 6);
  let n = 0;
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const a = j * (CELLS + 1) + i;
      const b = a + CELLS + 1;
      index.set([a, a + 1, b + 1, a, b + 1, b], n);
      n += 6;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  // the same points with every second one left out, except along the edges, where squares must meet exactly
  const plain = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) plain.setAttribute(name, geometry.attributes[name]);
  plain.setIndex(coarseIndex());
  return { geometry, plain, top };
}

let coarse = null;
function coarseIndex() {
  if (coarse) return coarse;
  const index = [];
  const point = (i, j) => j * (CELLS + 1) + i;
  const cell = (i, j, step) => index.push(point(i, j), point(i + step, j), point(i + step, j + step), point(i, j), point(i + step, j + step), point(i, j + step));
  for (let j = 0; j < CELLS; j += 2) {
    for (let i = 0; i < CELLS; i += 2) {
      const isEdge = i === 0 || j === 0 || i === CELLS - 2 || j === CELLS - 2;
      if (isEdge) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cell(i + x, j + y, 1);
      else cell(i, j, 2);
    }
  }
  coarse = new THREE.BufferAttribute(new Uint16Array(index), 1);
  return coarse;
}

/** Still water: a flat sheet wherever the banks say so, with its depth kept in the colour. */
function waterSquare(ci, cj, kinds) {
  const position = [];
  const color = [];
  const index = [];
  const corner = new Map();
  const step = 4;
  const size = SQUARE / step;
  const vertex = (i, j) => {
    const name = i * 1000 + j;
    if (!corner.has(name)) {
      const around = ci * SQUARE + i * step;
      const along = cj * SQUARE + j * step;
      const { best } = bankDistance(around, along);
      corner.set(name, position.length / 3);
      position.push(around, 0, -along);
      // below 0 is dry land: the shader draws the shore where the value passes nought, as a smooth line
      color.push(Math.max(-1, Math.min(1, (best + 0.6) / 9)), 0, 0);
    }
    return corner.get(name);
  };
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const spots = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => bankDistance(ci * SQUARE + (i + p) * step, cj * SQUARE + (j + q) * step));
      if (!spots.some((s) => s.best > -4 && kinds.includes(s.kind))) continue;
      const [a, b, c, d] = [vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1)];
      index.push(a, b, c, a, c, d);
    }
  }
  if (!index.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((position.length / 3) * 2).fill(0), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Turns a drawn sheet into a picture the graphics card can wear. */
export function sheetTexture(sheet, isColor, sharpness = 8) {
  const texture = new THREE.CanvasTexture(sheet.canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = sharpness;
  return texture;
}

/** Adds all ground and still water to the list of fixed pieces. */
export function buildTheLand(pieces, landTexture) {
  const paint = landPaint({ printed: true, defines: { LAND: 1 }, uniforms: { uLandPaint: { value: landTexture } } });
  const water = landPaint({ vertexColors: true, defines: { WATER: 1 }, printed: true });
  for (let cj = 0; cj < ALONG / SQUARE; cj++) {
    for (let ci = 0; ci < AROUND / SQUARE; ci++) {
      const { geometry, plain, top } = groundSquare(ci, cj);
      const middle = [(ci + 0.5) * SQUARE, (cj + 0.5) * SQUARE];
      pieces.add(new THREE.Mesh(geometry, paint), ...middle, 118 + top * 0.6, { height: top / 2, far: 230 });
      pieces.add(new THREE.Mesh(plain, paint), ...middle, 118 + top * 0.6, { height: top / 2, close: 230 });
      const wet = waterSquare(ci, cj, ['estuary', 'pond']);
      if (wet) pieces.add(new THREE.Mesh(wet, water), ...middle, 118, { height: 0, shadow: false });
    }
  }
  return { paint, water, shared };
}
