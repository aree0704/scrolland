// Street lamps for the dark town of Inkwell and for the margins at the far end; they stand unlit until a letter comes.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { sideOf } from '../roads/build-roads.js';
import { bankDistance, groundHeight } from '../world/ground.js';
import { layPoolsOfLight } from './pools-of-lamp-light.js';

const TOWNS = {
  inkwell: ({ around, along }) => around > 20 && around < 290 && along > 850 && along < 1080,
  margins: ({ along }) => along > 1232,
};
/** Would a post beside one road stand in the middle of another, where they meet? */
const standsOnAnother = (own, around, along) => ROAD_LINES.some((road) => road !== own && road.line.some(([a, l]) => Math.abs(l - along) < 6 && Math.hypot(wayRound(((a % AROUND) + AROUND) % AROUND, around), l - along) < road.width / 2 + 0.4));
const post = () => shape((kit) => {
  kit.pillar(0.22, 0.12, 5, { paint: '#2b3a4c', sides: 8 });
  kit.bar([0, 4.8, 0], [0, 5.3, -1], 0.07, { paint: '#2b3a4c' });
});
const bulb = () => shape((kit) => {
  kit.ball(0.42, { at: [0, 5, -1], paint: '#ffe9a8', sides: 12, rows: 8 });
  kit.turned([[0.5, 0], [0.1, 0.4]], { at: [0, 5.25, -1], paint: '#2b3a4c', sides: 10 });
});

/** Adds the lamps along the roads of both places. Returns { light(town, share) }. */
export function lightTheTowns(pieces) {
  const spots = { inkwell: [], margins: [] };
  for (const road of ROAD_LINES) {
    if (road.needs) continue;
    for (let n = 3; n < road.line.length - 2; n += 6) {
      const [a, l] = road.line[n];
      const [sx, sy] = sideOf(road.line, n);
      const side = n % 12 < 6 ? 1 : -1;
      const around = (a + sx * side * (road.width / 2 + 1.5) + AROUND) % AROUND;
      const along = l + sy * side * (road.width / 2 + 1.5);
      const town = Object.keys(TOWNS).find((name) => TOWNS[name]({ around, along }));
      if (town && bankDistance(around, along).best < -2 && !standsOnAnother(road, around, along)) spots[town].push({ around, along, turn: Math.atan2(sx * side, -sy * side) });
    }
  }
  const iron = landPaint({ vertexColors: true, bend: 'rigid' });
  const lights = {};
  const pools = {};
  const matrix = new THREE.Matrix4();
  for (const [town, list] of Object.entries(spots)) {
    const glow = landPaint({ vertexColors: true, bend: 'rigid', glow: 0, glowColor: '#ffd27a', clear: 0.6 });
    lights[town] = glow;
    const squares = new Map();
    for (const spot of list) {
      const square = `${Math.floor(spot.around / 160)},${Math.floor(spot.along / 160)}`;
      if (!squares.has(square)) squares.set(square, []);
      squares.get(square).push(spot);
    }
    pools[town] = layPoolsOfLight(pieces, [...squares].map(([square, group]) => ({ lamps: group, middle: square.split(',').map((n) => (Number(n) + 0.5) * 160) })));
    for (const [square, group] of squares) {
      const [i, j] = square.split(',').map(Number);
      for (const [geometry, paint, shadow] of [[post(), iron, true], [bulb(), glow, false]]) {
        const mesh = new THREE.InstancedMesh(geometry, paint, group.length);
        group.forEach((spot, n) => mesh.setMatrixAt(n, matrix.makeRotationY(spot.turn).setPosition(spot.around, groundHeight(spot.around, spot.along), -spot.along)));
        pieces.add(mesh, (i + 0.5) * 160, (j + 0.5) * 160, 124, { height: 8, shadow });
      }
    }
  }
  return {
    count: spots.inkwell.length + spots.margins.length,
    light(town, share) {
      lights[town].uniforms.uGlow.value = share * 4.5;
      pools[town].uniforms.uGlow.value = share * 1.5;
    },
  };
}
