// Puts all houses, trees and hedges on the land as instanced meshes, square by square.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { DISTRICTS } from './district-list.js';
import { HOUSE_SHAPES, houseFromAfar } from './house-shapes.js';
import { houseTrims } from './house-trims.js';
import { standOnAPlinth } from './stand-on-a-plinth.js';
import { TREE_SHAPES } from './tree-shapes.js';

const SQUARE = 160;
const CLOSE_TREES = 190;
/** On the other side of the tube a tree is a few points wide: twenty faces are enough. */
const ACROSS = 340;
const TRIMS_SEEN = 165;
const HOUSES_CLOSE = 230;
/** Neighbours do not paint alike: as the district paints, warm, pale, weathered, ochre and cool. */
const WASHES = [[1, 1, 1], [1.02, 0.8, 0.7], [1.12, 1.1, 1.04], [0.76, 0.74, 0.76], [1.04, 0.98, 0.68], [0.84, 0.92, 0.98]];
const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const turn = new THREE.Quaternion();
const size = new THREE.Vector3();
const upright = new THREE.Vector3(0, 1, 0);
const tint = new THREE.Color();
const other = new THREE.Color();

function bySquare(things, name) {
  const squares = new Map();
  for (const thing of things) {
    const square = `${Math.floor(thing.around / SQUARE)},${Math.floor(thing.along / SQUARE)},${name(thing)}`;
    if (!squares.has(square)) squares.set(square, []);
    squares.get(square).push(thing);
  }
  return squares;
}

function fillInstances(mesh, things, color) {
  things.forEach((thing, n) => {
    turn.setFromAxisAngle(upright, thing.turn);
    const s = thing.scale;
    matrix.compose(place.set(thing.around, thing.height, -thing.along), turn, size.set(s, s * (thing.tall ?? 1), s));
    mesh.setMatrixAt(n, matrix);
    mesh.setColorAt(n, color(thing));
    (thing.meshes ??= []).push({ mesh, slot: n });
  });
}

/** Houses of eight kinds. */
export function buildHouses(pieces, houses) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', printed: true, grainy: true });
  const shapes = DISTRICTS.map((district) => standOnAPlinth(HOUSE_SHAPES[district.id]()));
  const fromAfar = DISTRICTS.map((district) => standOnAPlinth(houseFromAfar(district.id)));
  const trims = DISTRICTS.map((district) => houseTrims(district.id));
  for (const [name, list] of bySquare(houses, (house) => house.kind)) {
    const [i, j, kind] = name.split(',').map(Number);
    const mesh = new THREE.InstancedMesh(shapes[kind], paint, list.length);
    const wash = (house) => {
      const [r, g, b] = WASHES[Math.floor(((house.tint * 17) % 1) * WASHES.length)];
      const worn = 0.93 + house.tint * 0.12;
      return tint.setRGB(r * worn, g * worn, b * worn);
    };
    fillInstances(mesh, list, wash);
    const high = list.reduce((most, house) => Math.max(most, house.height), 0);
    const plain = new THREE.InstancedMesh(fromAfar[kind], paint, list.length);
    fillInstances(plain, list, wash);
    pieces.add(mesh, (i + 0.5) * SQUARE, (j + 0.5) * SQUARE, 124 + high * 0.6, { height: high * 0.6, far: HOUSES_CLOSE });
    pieces.add(plain, (i + 0.5) * SQUARE, (j + 0.5) * SQUARE, 124 + high * 0.6, { height: high * 0.6, close: HOUSES_CLOSE });
    // shutters, tiles and flowers are for people in the street, not for people overhead
    const trimmed = new THREE.InstancedMesh(trims[kind], paint, list.length);
    fillInstances(trimmed, list, wash);
    pieces.add(trimmed, (i + 0.5) * SQUARE, (j + 0.5) * SQUARE, 124 + high * 0.6, { height: high * 0.6, far: TRIMS_SEEN });
  }
}

/** Trees and hedges: a full shape near by and a plain one beyond. Returns the pieces of each wood, by its name. */
export function buildTrees(pieces, plants) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', printed: true, defines: { SOFT: 1, SWAY: 1, DUCKS: 1, LEAFY: 1 } });
  const far = landPaint({ vertexColors: true, bend: 'rigid', printed: true, defines: { SOFT: 1 } });
  const shapes = Object.fromEntries(Object.entries(TREE_SHAPES).map(([kind, { close, far: plain, least }]) => [kind, { close: close(), far: plain(), least: least?.() }]));
  const greens = DISTRICTS.map((district) => district.tree.map((hex) => new THREE.Color(hex)));
  const color = (plant) => {
    const [a, b] = greens[plant.district];
    tint.copy(a).lerp(other.copy(b), plant.shade).multiplyScalar(1.25);
    if (plant.kind === 'hedge') tint.multiplyScalar(0.86);
    if (plant.wood) tint.multiplyScalar(0.74);
    return tint;
  };
  const woods = {};
  for (const [name, list] of bySquare(plants, (plant) => `${plant.kind},${plant.wood ?? ''}`)) {
    const [i, j, kind, wood] = name.split(',');
    const middle = [(Number(i) + 0.5) * SQUARE, (Number(j) + 0.5) * SQUARE];
    const near = new THREE.InstancedMesh(shapes[kind].close, paint, list.length);
    const plain = new THREE.InstancedMesh(shapes[kind].far, far, list.length);
    fillInstances(plain, list, color);
    fillInstances(near, list, color);
    const limit = { hedge: 150, fruit: 130, tall: 130 }[kind] ?? CLOSE_TREES;
    const least = shapes[kind].least && new THREE.InstancedMesh(shapes[kind].least, far, list.length);
    const levels = [pieces.add(near, ...middle, 122, { height: 12, far: limit, square: SQUARE / 2 }), pieces.add(plain, ...middle, 122, { height: 12, close: limit, far: least ? ACROSS : Infinity })];
    if (least) {
      fillInstances(least, list, color);
      levels.push(pieces.add(least, ...middle, 122, { height: 12, close: ACROSS }));
    }
    if (wood) (woods[wood] ??= []).push(...levels);
  }
  return woods;
}
