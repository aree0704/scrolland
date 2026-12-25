// Small things underfoot: tufts, flowers and stones that stand only round the rider and are set again as you move on.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { bankDistance, groundHeight, groundSlope, roadDistance } from '../world/ground.js';
import { PLAZA } from '../world/land-features.js';
import { hashPair } from '../world/seeded-random.js';
import { districtAt } from './which-district.js';
import { DISTRICTS } from './district-list.js';

const CELL = 1.5;
const REACH = 46;
const MOST = { tuft: 1500, flower: 420, stone: 160 };

/** Blades are dark at the root and lit at the tip: fresh, dry and shaded ones in every tuft. */
const TIPS = ['#ffffff', '#fff2a6', '#b9d3a0'];

const SHAPES = {
  tuft: () => shape((kit) => {
    for (let n = 0; n < 7; n++) {
      const turn = n * 2.4;
      const lean = 0.18 + (n % 3) * 0.12;
      const high = 0.34 + (n % 4) * 0.09;
      kit.slabFace([[Math.cos(turn) * 0.1 - 0.05, 0, Math.sin(turn) * 0.1], [Math.cos(turn) * 0.1 + 0.05, 0, Math.sin(turn) * 0.1], [Math.cos(turn) * lean, high, Math.sin(turn) * lean]], [0, 0.3, 1], { paint: '#56683f', top: TIPS[n % TIPS.length] });
    }
  }),
  flower: () => shape((kit) => {
    for (const [x, z, h] of [[0, 0, 0.5], [0.2, 0.1, 0.38], [-0.14, 0.18, 0.42]]) {
      kit.pillar(0.018, 0.012, h, { at: [x, 0, z], paint: '#6d8a4a', sides: 4 });
      kit.ball(0.085, { at: [x, h, z], scale: [1, 0.55, 1], paint: '#ffffff', sides: 7, rows: 5 });
    }
  }),
  stone: () => shape((kit) => {
    kit.ball(0.22, { at: [0, 0.07, 0], scale: [1.2, 0.7, 0.9], paint: '#c9c0ae', top: '#f3ecda', sides: 7, rows: 5, flat: true });
    kit.ball(0.12, { at: [0.3, 0.03, 0.12], scale: [1, 0.7, 1.1], paint: '#c9c0ae', top: '#f3ecda', sides: 6, rows: 4, flat: true });
  }),
};
/** The great compass of Quarters is laid in stone. */
const isPaved = (around, along) => Math.hypot(wayRound(PLAZA.around, around), along - PLAZA.along) < PLAZA.radius + 2.5;
const PETALS = ['#ffffff', '#ffd24a', '#e8604a', '#f6b0a4', '#7fb4d6'];

export class GrassByTheRoad {
  constructor(stage) {
    this.stage = stage;
    this.last = { around: -999, along: -999 };
    this.meshes = Object.fromEntries(Object.keys(SHAPES).map((kind) => {
      const mesh = new THREE.InstancedMesh(SHAPES[kind](), landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, defines: { SOFT: 1, TINY: 1 } }), MOST[kind]);
      mesh.setColorAt(0, new THREE.Color());
      mesh.frustumCulled = false;
      mesh.userData.noShadow = kind !== 'stone';
      stage.scene.add(mesh);
      return [kind, mesh];
    }));
    this.greens = DISTRICTS.map((district) => district.tree.map((hex) => new THREE.Color(hex).multiplyScalar(1.7)));
  }

  /** Sets everything round a place, but not under a house; does nothing until the rider has moved on a few metres. */
  grow(centre, along, isShown, walls = null) {
    for (const mesh of Object.values(this.meshes)) mesh.visible = isShown;
    if (!isShown || Math.hypot(centre - this.last.around, along - this.last.along) < 5) return;
    this.last = { around: centre, along };
    const count = { tuft: 0, flower: 0, stone: 0 };
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const color = new THREE.Color();
    const slope = { around: 0, along: 0 };
    const [ci, cj] = [Math.round(centre / CELL), Math.round(along / CELL)];
    const span = Math.ceil(REACH / CELL);
    for (let j = cj - span; j <= cj + span; j++) {
      for (let i = ci - span; i <= ci + span; i++) {
        const wrapped = ((i % 853) + 853) % 853;
        const chance = hashPair(wrapped, j, 91);
        const away = Math.hypot(i - ci, j - cj) * CELL;
        if (away > REACH || chance < 0.2 + (away / REACH) * 0.5) continue;
        const x = (i + hashPair(wrapped, j, 92) - 0.5) * CELL;
        const y = (j + hashPair(wrapped, j, 93) - 0.5) * CELL;
        const flat = ((x % AROUND) + AROUND) % AROUND;
        const road = roadDistance(flat, y);
        if (road < 0.4 || y < 3 || bankDistance(flat, y).best > -1.5 || isPaved(flat, y)) continue;
        groundSlope(flat, y, slope);
        if (Math.hypot(slope.around, slope.along) > 1) continue;
        const height = groundHeight(flat, y);
        if (walls?.isInside(flat, y, height + 0.6, 0.1)) continue;
        const pick = hashPair(wrapped, j, 94);
        const kind = road < 1.6 && pick > 0.72 ? 'stone' : pick > 0.86 ? 'flower' : 'tuft';
        if (count[kind] >= MOST[kind]) continue;
        const slot = count[kind]++;
        const size = 0.8 + hashPair(wrapped, j, 95) * 0.9;
        turn.setFromAxisAngle(up, pick * 40);
        matrix.compose(new THREE.Vector3(x, height - 0.03, -y), turn, new THREE.Vector3(size, size, size));
        this.meshes[kind].setMatrixAt(slot, matrix);
        const [a, b] = this.greens[districtAt(flat, y).index];
        if (kind === 'tuft') color.copy(a).lerp(b, chance);
        else color.set(kind === 'stone' ? '#ffffff' : PETALS[Math.floor(hashPair(Math.floor(wrapped / 6), Math.floor(j / 6), 96) * PETALS.length)]);
        this.meshes[kind].setColorAt(slot, color);
      }
    }
    for (const [kind, mesh] of Object.entries(this.meshes)) {
      mesh.count = count[kind];
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
}
