// When the water comes, people hang paper lanterns along both banks: after dark the canal is a hoop of light round the world.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { sideOf } from '../roads/road-curves.js';
import { CANAL_RING } from '../routes/canal-rail-and-ropes.js';
import { groundHeight, roadDistance } from '../world/ground.js';
import { layPoolsOfLight } from './pools-of-lamp-light.js';

/** Every so many points of the ring stands a pair, so far from the middle of the water; the light hangs so high. */
const EVERY = 4;
const BANK = 9.4;
const HIGH = 2.75;
const wrap = (around) => ((around % AROUND) + AROUND) % AROUND;

export const post = () => shape((kit) => {
  kit.pillar(0.1, 0.07, 3.3, { paint: '#4a3a2c', sides: 6 });
  kit.bar([0, 3.2, 0], [0, 3.35, -1.1], 0.05, { paint: '#4a3a2c' });
});
/** A paper lantern on its arm; the punt carries one like those on the banks. */
export const paper = () => shape((kit) => {
  kit.turned([[0.18, -0.56], [0.46, -0.36], [0.58, 0], [0.46, 0.36], [0.18, 0.56]], { at: [0, HIGH - 0.1, -1.1], paint: '#ffc46a', sides: 14 });
  for (const y of [-0.62, 0.52]) kit.pillar(0.2, 0.2, 0.09, { at: [0, HIGH - 0.1 + y, -1.1], paint: '#b8402a', sides: 10 });
  for (const y of [-0.3, 0, 0.3]) kit.ring(0.59 - Math.abs(y) * 0.35, 0.014, { at: [0, HIGH - 0.1 + y, -1.1], turn: [Math.PI / 2, 0, 0], paint: '#c8702a', sides: 14, tubeSides: 4 });
});

/** Where the lanterns stand: { around, along, height, turn }. None in a road or on a bridge. */
export function lanternSpots() {
  const spots = [];
  for (let n = 0; n < CANAL_RING.length - 1; n += EVERY) {
    const [a, l] = CANAL_RING[n];
    const [sx, sy] = sideOf(CANAL_RING, n);
    for (const side of [-1, 1]) {
      const [around, along] = [wrap(a + sx * side * BANK), l + sy * side * BANK];
      if (roadDistance(around, along) < 1.5) continue;
      // the arm reaches out over the water
      spots.push({ around, along, height: groundHeight(around, along), turn: Math.atan2(sx * side, -sy * side) });
    }
  }
  return spots;
}

/** Adds them, hidden while the canal is dry. Returns { spots, light(share) }. */
export function hangLanternsAlongTheCanal(pieces) {
  const spots = lanternSpots();
  const wood = landPaint({ vertexColors: true, bend: 'rigid' });
  const glow = landPaint({ vertexColors: true, bend: 'rigid', glow: 0, glowColor: '#ffb45c', clear: 0.5 });
  const [stand, lantern] = [post(), paper()];
  const matrix = new THREE.Matrix4();
  const made = [];
  const stretches = new Map();
  for (const spot of spots) {
    const stretch = Math.floor(spot.around / 128);
    stretches.set(stretch, [...(stretches.get(stretch) ?? []), spot]);
  }
  for (const [stretch, group] of stretches) {
    for (const [geometry, paint] of [[stand, wood], [lantern, glow]]) {
      const mesh = new THREE.InstancedMesh(geometry, paint, group.length);
      group.forEach(({ around, along, height, turn }, n) => mesh.setMatrixAt(n, matrix.makeRotationY(turn).setPosition(around, height, -along)));
      made.push(pieces.add(mesh, (stretch + 0.5) * 128, 700, 84, { height: 2, shadow: false, far: 170 }));
    }
  }
  // their light lies on the water, a little in front of each
  const onTheWater = ({ around, along, turn }) => ({ around: around - Math.sin(turn) * 3.4, along: along + Math.cos(turn) * 3.4 });
  const shine = layPoolsOfLight(pieces, [...stretches].map(([stretch, group]) => ({ lamps: group.map(onTheWater), middle: [(stretch + 0.5) * 128, 700] })), { reach: 6.5, level: -0.42 });
  const light = (share) => {
    for (const piece of made) piece.on = share > 0;
    // they are lit as the water passes
    glow.uniforms.uGlow.value = share * 0.9;
    shine.uniforms.uGlow.value = share * 0.9;
  };
  // nobody hangs lanterns over a dry ditch
  light(0);
  return { spots, light };
}
