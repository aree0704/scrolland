// What a letter closes: the stones of a lost road are gone, grass and young trees stand on it, and a hurdle bars either end.
import * as THREE from 'three';
import { TREE_SHAPES } from '../districts/tree-shapes.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { GROWN_OVER, strip } from '../roads/build-roads.js';
import { roadById, sideOf } from '../roads/road-curves.js';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { groundHeight } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';

const CHUNK = 20;
/** Points of the line between two saplings, and how far in from its ends the hurdles stand. */
const APART = 3;
const ENDS = 4;
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

const hurdle = () => shape((kit) => {
  for (const x of [-2.3, 2.3]) kit.box(0.24, 1.9, 0.24, { at: [x, 0, 0], paint: '#8a5a34' });
  for (const y of [0.55, 1.35]) kit.box(4.9, 0.24, 0.14, { at: [0, y, 0], paint: '#fffaf0' });
  for (const turn of [0.33, -0.33]) kit.box(4.7, 0.2, 0.12, { at: [0, 1.05, 0.1], turn: [0, 0, turn], paint: '#c8693c', centred: true });
});

/** Returns { close(roadId, open pieces) }: from then on the road is a scar in the grass. */
export function letLostRoadsGrowOver(pieces) {
  const earth = landPaint({ vertexColors: true, printed: true, grainy: true, lift: 3 });
  const leaves = landPaint({ vertexColors: true, bend: 'rigid', defines: { SOFT: 1 } });
  const wood = landPaint({ vertexColors: true, bend: 'rigid', grainy: true });
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  let sapling = null;
  let bar = null;
  // one unseen sod and leaf from the start, so that their paints are ground with all the others and not in the middle of a ride
  const speck = new THREE.PlaneGeometry(0.01, 0.01);
  speck.setAttribute('color', new THREE.Float32BufferAttribute(new Array(16).fill(1), 4));
  const leaf = new THREE.InstancedMesh(speck, leaves, 1);
  leaf.setColorAt(0, color.set('#8fae52'));
  for (const unseen of [new THREE.Mesh(speck, earth), leaf, new THREE.Mesh(speck, wood)]) {
    unseen.visible = false;
    pieces.scene.add(unseen);
  }
  return {
    close(id, laid) {
      for (const piece of laid) piece.on = false;
      const road = roadById[id];
      // a road that was never laid leaves no scar
      if (!road || road.needs) return;
      sapling ??= TREE_SHAPES.round.far();
      bar ??= hurdle();
      const last = road.line.length - 1;
      const isOnTheLand = (n) => road.heights[n] - groundHeight(tidy(road.line[n][0]), road.line[n][1]) < 0.55;
      for (let from = 0; from < last; from += CHUNK) {
        const to = Math.min(last, from + CHUNK);
        const middle = Math.round((from + to) / 2);
        const [a, l] = road.line[middle];
        const put = (mesh, reach) => {
          mesh.userData.baseX = -Math.floor(a / AROUND) * AROUND;
          pieces.add(mesh, tidy(a), l, reach, { shadow: false, height: road.heights[middle] }).on = true;
        };
        if (isOnTheLand(from) && isOnTheLand(to)) put(new THREE.Mesh(strip(road, from, to, GROWN_OVER), earth), 50);
        const spots = [];
        for (let n = Math.max(ENDS + 2, from); n < Math.min(last - ENDS - 1, to); n += APART) if (isOnTheLand(n)) spots.push(n);
        if (!spots.length) continue;
        const young = new THREE.InstancedMesh(sapling, leaves, spots.length);
        spots.forEach((n, k) => {
          const [sx, sy] = sideOf(road.line, n);
          const off = (hashPair(n, 5) - 0.5) * road.width * 0.7;
          const size = 0.3 + hashPair(n, 6) * 0.22;
          const [x, y] = [road.line[n][0] + sx * off, road.line[n][1] + sy * off];
          young.setMatrixAt(k, matrix.makeScale(size, size, size).setPosition(x, groundHeight(tidy(x), y) - 0.2, -y));
          young.setColorAt(k, color.set(['#8fae52', '#a7bb5c', '#7d9a4a'][n % 3]));
        });
        put(young, 50);
      }
      for (const [n, way] of [[ENDS, 1], [last - ENDS, -1]]) {
        const [a, l] = road.line[n];
        const [sx, sy] = sideOf(road.line, n);
        const mesh = new THREE.Mesh(bar, wood);
        mesh.position.set(tidy(a), groundHeight(tidy(a), l), -l);
        mesh.rotation.y = Math.atan2(sy, sx) + (way < 0 ? Math.PI : 0);
        pieces.add(mesh, tidy(a), l, 5).on = true;
      }
    },
  };
}
