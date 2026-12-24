// The flock of Helter: grazing anyhow until the shepherd gets a letter, then every sheep walks to its place in a word.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { groundHeight } from '../world/ground.js';
import { PASTURE } from '../world/land-features.js';
import { seededRandom } from '../world/seeded-random.js';

const DOTS = {
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
const FIELD = { ...PASTURE, step: 3.5 };

/** The places of the word HELLO, turned for a reader on the far side. */
function wordPlaces() {
  const places = [];
  const letters = [...'HELLO'];
  const wide = letters.length * 6 - 1;
  letters.forEach((letter, n) => DOTS[letter].forEach((row, r) => [...row].forEach((dot, c) => {
    if (dot !== '#') return;
    const x = n * 6 + c - wide / 2;
    const y = 3 - r;
    places.push([FIELD.around - x * FIELD.step, FIELD.along - y * FIELD.step]);
  })));
  return places;
}

const sheepShape = () => shape((kit) => {
  kit.ball(0.72, { at: [0, 0.95, 0.1], scale: [0.95, 0.88, 1.3], paint: '#e9e2cf', top: '#fffdf4', sides: 10, rows: 8 });
  for (const [x, y, z] of [[0.35, 1.35, -0.2], [-0.35, 1.3, 0.35], [0.3, 1.2, 0.7], [-0.32, 1.35, -0.35]]) kit.ball(0.4, { at: [x, y, z], paint: '#f4eddc', top: '#ffffff', sides: 8, rows: 6 });
  kit.ball(0.28, { at: [0, 1.15, -1.02], scale: [0.85, 0.95, 1.3], paint: '#3a3230', sides: 10, rows: 8 });
  for (const x of [-0.26, 0.26]) kit.ball(0.12, { at: [x, 1.28, -0.86], scale: [1.6, 0.5, 0.7], paint: '#3a3230', sides: 6, rows: 5 });
  for (const x of [-0.3, 0.3]) for (const z of [-0.45, 0.6]) kit.pillar(0.09, 0.08, 0.6, { at: [x, 0, z], paint: '#3a3230', sides: 5 });
});

/** Adds the flock. Returns { walk(share, time) }: share 0 grazing, 1 every sheep in its place. */
export function spellWithSheep(pieces) {
  const places = wordPlaces();
  const random = seededRandom(9);
  const flock = places.map(([a, l]) => ({ to: [a, l], from: [FIELD.around + (random() - 0.5) * 130, FIELD.along + (random() - 0.5) * 84], turn: random() * 6.28, wait: random() * 0.4, size: 1.15 + random() * 0.3 }));
  const mesh = new THREE.InstancedMesh(sheepShape(), landPaint({ vertexColors: true, bend: 'rigid', defines: { SOFT: 1 } }), flock.length);
  pieces.add(mesh, FIELD.around, FIELD.along, 90, { height: 8 });
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  let last = -1;
  return {
    walk(share, time) {
      if (share === last && share > 0 && share < 1) return;
      if (share === last && Math.floor(time * 2) === this.beat) return;
      this.beat = Math.floor(time * 2);
      last = share;
      flock.forEach((sheep, n) => {
        const t = Math.max(0, Math.min(1, (share - sheep.wait) / 0.6));
        const a = sheep.from[0] + (sheep.to[0] - sheep.from[0]) * t;
        const l = sheep.from[1] + (sheep.to[1] - sheep.from[1]) * t;
        const walking = t > 0 && t < 1;
        const heading = walking ? Math.atan2(-(sheep.to[0] - sheep.from[0]), sheep.to[1] - sheep.from[1]) : t >= 1 ? Math.PI : sheep.turn;
        turn.setFromAxisAngle(up, heading);
        const hop = walking ? Math.abs(Math.sin(time * 9 + n)) * 0.2 : 0;
        matrix.compose(new THREE.Vector3(a, groundHeight(((a % AROUND) + AROUND) % AROUND, l) + hop, -l), turn, new THREE.Vector3(sheep.size, sheep.size, sheep.size));
        mesh.setMatrixAt(n, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
