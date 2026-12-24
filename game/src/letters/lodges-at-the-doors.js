// A small lodge behind every letterbox, in the colours of its district: a bright door, a lantern, a path and a bit of fence.
import * as THREE from 'three';
import { DISTRICTS } from '../districts/district-list.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { groundHeight } from '../world/ground.js';
import { DOORS } from './where-the-doors-face.js';

const DOOR_COLOURS = { ram: '#4f7a4a', badger: '#b04a2c', hare: '#2d6196', otter: '#2f7f88', magpie: '#d9a441', pig: '#7da05c', heron: '#c79b45', mole: '#8f5b50' };

/** The front looks towards minus z, which is along the land. */
const lodge = (district) => shape((kit) => {
  const { wall, roof, people } = district;
  const bright = DOOR_COLOURS[people];
  kit.box(3.6, 1.6, 3, { at: [0, -1.3, 0], paint: '#b9ab8c' });
  kit.box(3.2, 2.5, 2.6, { at: [0, 0.2, 0], paint: wall, foot: 0.25 });
  for (const x of [-1.55, 1.55]) for (const z of [-1.25, 1.25]) kit.box(0.24, 2.6, 0.24, { at: [x, 0.2, z], paint: '#8a5a34' });
  kit.gable(4.3, 2.2, 3.7, { at: [0, 2.6, 0], paint: roof, foot: 0.1 });
  for (let n = 0; n < 5; n++) for (const side of [-1, 1]) {
    const t = (n + 0.4) / 5;
    kit.box(0.3, 0.08, 3.8, { at: [side * 2.15 * (1 - t), 2.62 + 2.2 * t, 0], turn: [0, 0, -side * Math.atan2(2.2, 2.15)], paint: n % 2 ? '#fbf1d8' : roof, centred: true });
  }
  // the door, with a letter slot, under a round window
  kit.box(1.36, 2.1, 0.12, { at: [0, 0.2, -1.32], paint: '#fffaf0' });
  kit.box(1.08, 1.92, 0.2, { at: [0, 0.2, -1.34], paint: bright });
  kit.box(0.46, 0.12, 0.06, { at: [0, 1.05, -1.46], paint: '#d9a441' });
  kit.ball(0.07, { at: [0.38, 1.1, -1.48], paint: '#f0c566', sides: 8, rows: 6 });
  kit.pillar(0.46, 0.46, 0.14, { at: [0, 3.45, -1.86], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0', centred: true, sides: 16 });
  kit.pillar(0.33, 0.33, 0.18, { at: [0, 3.45, -1.87], turn: [Math.PI / 2, 0, 0], paint: '#41525c', glow: 1, centred: true, sides: 16 });
  // awning in the colour of the door
  for (let n = 0; n < 5; n++) kit.box(0.4, 0.08, 1.1, { at: [-0.8 + n * 0.4, 2.35, -1.8], turn: [-0.35, 0, 0], paint: n % 2 ? '#fffaf0' : bright });
  // lantern and chimney
  kit.bar([-1.05, 2.2, -1.3], [-1.05, 2.2, -1.75], 0.04, { paint: '#2b2a33', sides: 5 });
  kit.pillar(0.12, 0.17, 0.34, { at: [-1.05, 1.78, -1.75], paint: '#ffdf8e', glow: 1, sides: 6 });
  kit.pillar(0.22, 0.04, 0.16, { at: [-1.05, 2.12, -1.75], paint: '#2b2a33', sides: 6 });
  kit.box(0.6, 1.7, 0.6, { at: [0.95, 3.6, 0.5], paint: '#c98a6a', foot: 0.2 });
  kit.pillar(0.2, 0.16, 0.4, { at: [0.95, 5.3, 0.5], paint: '#8f5b50', sides: 8 });
  // the path to the letterbox, and a fence on either side of it
  for (let n = 0; n < 4; n++) kit.box(1.1 - (n % 2) * 0.16, 0.12, 0.62, { at: [(n % 2) * 0.12 - 0.06, 0.02, -1.9 - n * 0.78], turn: [0, (n % 3) * 0.12 - 0.1, 0], paint: n % 2 ? '#e6ddc4' : '#d9cfb4' });
  for (const side of [-1, 1]) {
    for (let n = 0; n < 5; n++) {
      const at = [side * (1.9 + n * 0.42), 0, -2 - n * 0.2];
      kit.box(0.16, 0.9, 0.07, { at, paint: '#fffaf0' });
      kit.pillar(0.11, 0.01, 0.16, { at: [at[0], 0.9, at[2]], paint: '#fffaf0', sides: 4 });
    }
    kit.bar([side * 1.8, 0.6, -1.95], [side * 3.7, 0.6, -2.86], 0.05, { paint: '#fffaf0', square: true });
    for (let n = 0; n < 4; n++) {
      const at = [side * (1.15 + n * 0.5), 0.2, -1.55 - (n % 2) * 0.24];
      kit.ball(0.27, { at, paint: '#5d8a3a', top: '#8fb85a', sides: 7, rows: 5 });
      kit.ball(0.12, { at: [at[0], 0.46, at[2] - 0.08], paint: n % 2 ? '#fffaf0' : '#f2c14e', sides: 6, rows: 4 });
    }
  }
});

/** Stands a lodge at each door that has room for one. Returns how many there are. */
export function standTheLodges(pieces) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', grainy: true });
  const shapes = Object.fromEntries(DISTRICTS.map((district) => [district.people, lodge(district)]));
  const standing = DOORS.filter((door) => door.lodge);
  for (const { people, lodge: { around, along, turn } } of standing) {
    const mesh = new THREE.Mesh(shapes[people], paint);
    const height = groundHeight(around, along);
    mesh.position.set(around, height, -along);
    mesh.rotation.y = -turn;
    pieces.add(mesh, around, along, 7, { height: height + 2.5, far: 420 });
  }
  return standing.length;
}
