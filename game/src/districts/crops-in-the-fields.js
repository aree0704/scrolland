// Real plants in the printed rows of every field near the rider: each district grows its own crop, stubble carries sheaves.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { lodgeNear } from '../letters/where-the-doors-face.js';
import { RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { bankDistance, groundHeight, plannedRoadDistance } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';
import { CROP_SHAPES } from './crop-shapes.js';
import { pullIn } from './lay-out-fields.js';
import { stallNear } from './where-the-markets-stand.js';

const REACH = 66;
const MOST = { corn: 1500, kale: 700, vine: 600, flax: 1300, pumpkin: 420, sheaf: 60 };
// district by district: what stands in the rows, its colour, metres between two plants
const GROWN = [
  ['kale', '#8fc47a', 1.5], ['vine', '#9aa04a', 1.7], ['corn', '#f0bf48', 0.85], ['corn', '#7cc9ac', 0.9],
  ['flax', '#6fa4e6', 0.9], ['pumpkin', '#ffffff', 2.2], ['corn', '#f3e2a4', 0.9], ['vine', '#8fae6c', 1.7],
];

/** Is a place inside a four-cornered field? */
export function insideField(corners, x, y) {
  let side = 0;
  for (let n = 0; n < corners.length; n++) {
    const [ax, ay] = corners[n];
    const [bx, by] = corners[(n + 1) % corners.length];
    const turn = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    if (side && turn && turn !== side) return false;
    side ||= turn;
  }
  return true;
}

/** Every plant of one field, standing exactly in the rows that are printed on the map. */
function plantField(field, houses, walls) {
  const sheaves = field.crop === 'stubble';
  if (!sheaves && field.crop !== 'rows') return [];
  const [kind, color, apart] = sheaves ? ['sheaf', '#ffffff', 9] : GROWN[field.district];
  const gap = sheaves ? 7.5 : 4.4;
  const corners = pullIn(field.corners, 4);
  const home = ((field.middle[0] % AROUND) + AROUND) % AROUND;
  const near = houses.filter((house) => Math.hypot(wayRound(home, house.around), house.along - field.middle[1]) < 90);
  const rails = RAIL_WAY.line.filter(([a, l]) => Math.hypot(a - field.middle[0], l - field.middle[1]) < 90);
  const [sin, cos] = [Math.sin(field.turn), Math.cos(field.turn)];
  const plants = [];
  for (let row = 0; row * gap < 180; row++) {
    for (const line of kind === 'corn' || kind === 'flax' ? [-0.42, 0.42] : [0]) {
      const v = -90 + (row + 0.21) * gap + line;
      for (let n = 0; n * apart < 160; n++) {
        const chance = hashPair(n, row * 3 + line, field.seed);
        const u = (n + chance * 0.5) * apart - 80;
        const x = field.middle[0] + u * cos + v * sin;
        const y = field.middle[1] + u * sin - v * cos;
        if (!insideField(corners, x, y)) continue;
        const flat = ((x % AROUND) + AROUND) % AROUND;
        if (plannedRoadDistance(flat, y) < 1.6 || rails.some(([a, l]) => Math.hypot(a - flat, l - y) < 4) || bankDistance(flat, y).best > -4 || lodgeNear(flat, y, 5) || stallNear(flat, y, 4)) continue;
        if (near.some((house) => Math.hypot(wayRound(house.around, flat), house.along - y) < 8 * house.scale)) continue;
        const height = groundHeight(flat, y);
        // nothing grows out of the stone steps of a landmark
        if (walls?.isInside(flat, y, height + 0.4, 0.7)) continue;
        plants.push({ kind, color, around: flat, along: y, height, size: 0.85 + chance * 0.4, turn: kind === 'vine' ? -field.turn : chance * 40 });
      }
    }
  }
  return plants;
}

export class CropsInTheFields {
  constructor(stage, fields, houses) {
    this.fields = fields;
    this.houses = houses;
    this.last = { around: -999, along: -999 };
    this.meshes = Object.fromEntries(Object.keys(CROP_SHAPES).map((kind) => {
      const leaves = kind === 'vine' ? { LEAFY: 1 } : { SWAY: 1 };
      const paint = landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, defines: { SOFT: 1, TINY: 1, ...leaves } });
      const mesh = new THREE.InstancedMesh(CROP_SHAPES[kind](), paint, MOST[kind]);
      mesh.setColorAt(0, new THREE.Color());
      mesh.frustumCulled = false;
      mesh.userData.noShadow = kind === 'corn' || kind === 'flax';
      stage.scene.add(mesh);
      return [kind, mesh];
    }));
  }

  /**
   * Stands the crops round a place; does nothing until the rider has moved on a few metres. pictures: what has been
   * painted on the fields, { at, reach }; nothing grows through those, nor through walls.
   */
  grow(centre, along, isShown, pictures = [], walls = null) {
    for (const mesh of Object.values(this.meshes)) mesh.visible = isShown && mesh.count > 0;
    if (!isShown || (Math.hypot(centre - this.last.around, along - this.last.along) < 6 && this.last.pictures === pictures.length)) return;
    this.last = { around: centre, along, pictures: pictures.length };
    const isPainted = (plant) => pictures.some(({ at, reach }) => Math.abs(plant.along - at[1]) < reach && Math.abs(wayRound(at[0], plant.around)) < reach * 0.84);
    const count = Object.fromEntries(Object.keys(this.meshes).map((kind) => [kind, 0]));
    const [matrix, turn, up, color] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Color()];
    const home = ((centre % AROUND) + AROUND) % AROUND;
    for (const field of this.fields) {
      if (Math.hypot(wayRound(home, field.middle[0]), along - field.middle[1]) > REACH + 60) continue;
      field.plants ??= plantField(field, this.houses, walls);
      for (const plant of field.plants) {
        const aside = wayRound(home, plant.around);
        const away = Math.hypot(aside, along - plant.along);
        if (away > REACH || count[plant.kind] >= MOST[plant.kind] || isPainted(plant)) continue;
        const slot = count[plant.kind]++;
        // towards the edge of what is planted they stand lower, so that none pops up
        const size = plant.size * Math.min(1, 0.15 + (REACH - away) / 14);
        matrix.compose(new THREE.Vector3(centre + aside, plant.height - 0.03, -plant.along), turn.setFromAxisAngle(up, plant.turn), new THREE.Vector3(size, size, size));
        this.meshes[plant.kind].setMatrixAt(slot, matrix);
        this.meshes[plant.kind].setColorAt(slot, color.set(plant.color));
      }
    }
    for (const [kind, mesh] of Object.entries(this.meshes)) {
      mesh.count = count[kind];
      mesh.visible = count[kind] > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
}
