// The fair that stands in the bed of the dry canal, on either side of the Ink bridge. Nobody moves it when the water comes:
// then only its roofs, its flags and the top of its signpost look out.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { CANAL, canalAlong } from '../world/land-features.js';
import { TURNINGS } from '../world/slipways-into-the-bed.js';

const PAPER = '#fff6e0';
/** Each tent: metres round the world from the bridge, its colour, its size. All stand on the south side, clear of the wheels. */
const TENTS = [
  [-52, '#d98a3a', 1], [-44, '#2f7f88', 1.12], [-35, '#c8693c', 0.95], [-27, '#5f8a4c', 1.05], [-19, '#d98a3a', 0.92],
  [22, '#2f7f88', 1], [31, '#c8693c', 1.15], [41, '#5f8a4c', 1], [52, '#d98a3a', 1.1], [63, '#2f7f88', 1], [75, '#c8693c', 0.96], [88, '#5f8a4c', 1.1],
];
const OFF = -4.9;

/** A round tent with a striped roof and a flag: walls as high as the water will be, and the roof above that. */
const tent = (color) => shape((kit) => {
  kit.pillar(1.5, 1.42, 2.3, { paint: PAPER, sides: 16, foot: 0.3 });
  kit.box(1, 1.7, 0.1, { at: [0, 0, 1.44], paint: '#6d472a' });
  for (let n = 0; n < 12; n++) {
    const [a, b] = [(n / 12) * Math.PI * 2, ((n + 1) / 12) * Math.PI * 2];
    const paint = n % 2 ? PAPER : color;
    const middle = (a + b) / 2;
    kit.slabFace([[Math.sin(a) * 1.85, 2.15, Math.cos(a) * 1.85], [Math.sin(b) * 1.85, 2.15, Math.cos(b) * 1.85], [0, 4.7, 0]], [Math.sin(middle), 0.7, Math.cos(middle)], { paint });
    kit.slabFace([[Math.sin(a) * 1.85, 2.15, Math.cos(a) * 1.85], [Math.sin(b) * 1.85, 2.15, Math.cos(b) * 1.85], [Math.sin(middle) * 1.85, 1.72, Math.cos(middle) * 1.85]], [Math.sin(middle), 0, Math.cos(middle)], { paint });
  }
  kit.pillar(0.07, 0.05, 1.7, { at: [0, 4.5, 0], paint: '#6d472a', sides: 6 });
  for (const z of [0.02, -0.02]) kit.slabFace([[0, 6.15, z], [1.15, 5.85, z], [0, 5.5, z]], [0, 0, z], { paint: color });
});

/** The finger post of the dry road: two arms on a tall pole. */
const signpost = () => shape((kit) => {
  kit.box(0.26, 5.4, 0.26, { paint: '#8a5a34' });
  for (const [y, side, turn] of [[4.5, 1, 0.06], [3.75, -1, -0.05]]) kit.group({ at: [side * 1.05, y, 0.16], turn: [0, 0, turn] }, () => {
    kit.box(2.3, 0.6, 0.12, { paint: PAPER, centred: true });
    kit.box(2.4, 0.08, 0.14, { at: [0, 0.32, 0], paint: '#6d472a', centred: true });
    kit.gable(0.6, 0.42, 0.12, { at: [side * 1.15, 0, 0], turn: [0, 0, -side * Math.PI / 2], paint: PAPER });
  });
});

/** Puts up the fair. Returns the places of its tents, for whoever lights a lantern there after dark. */
export function putUpTheFair(pieces) {
  const cloth = landPaint({ vertexColors: true, bend: 'rigid', grainy: true });
  const bridge = TURNINGS[0].around;
  const models = {};
  const spots = TENTS.map(([away, color, size]) => {
    const around = (((bridge + away) % AROUND) + AROUND) % AROUND;
    const along = canalAlong(around) + OFF;
    const mesh = new THREE.Mesh((models[color] ??= tent(color)), cloth);
    mesh.position.set(around, CANAL.bed + 0.1, -along);
    mesh.rotation.y = Math.PI + wayRound(0, away) * 0.02;
    mesh.scale.setScalar(size);
    pieces.add(mesh, around, along, 6, { height: 0 });
    return { around, along, height: CANAL.bed + 6 * size };
  });
  for (const away of [-14, 27]) {
    const around = (((bridge + away) % AROUND) + AROUND) % AROUND;
    const along = canalAlong(around) - 4.6;
    const mesh = new THREE.Mesh(signpost(), cloth);
    mesh.position.set(around, CANAL.bed, -along);
    mesh.rotation.y = Math.PI;
    pieces.add(mesh, around, along, 5, { height: 0 });
  }
  return spots;
}
