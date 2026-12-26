// Chimneys and their smoke: it climbs to the middle of the tube, where nothing weighs anything, and spreads out there.
import * as THREE from 'three';
import { RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { SoftPuffs } from '../drawing/soft-puffs.js';
import { shape } from '../models/shape-kit.js';
import { CHIMNEYS, KILNS } from '../travel/warm-air-places.js';
import { groundHeight } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';

const PUFFS = 26;
const TOP = 17;

const chimneyShape = () => shape((kit) => {
  // footings of stone below both halves, for the ones that stand on a slope
  kit.box(8.6, 2.6, 6.6, { at: [2.6, -2.55, 0], paint: '#a99a78', top: '#cbbd98' });
  kit.box(5.2, 2.6, 5.2, { at: [-3.4, -2.55, 0], paint: '#a99a78', top: '#cbbd98' });
  kit.box(8.4, 4.4, 6.4, { at: [2.6, 0, 0], paint: '#d9a585', foot: 0.3 });
  kit.gable(7.6, 3, 9.2, { at: [2.6, 4.3, 0], turn: [0, Math.PI / 2, 0], paint: '#8f5b50', top: '#b0766a' });
  kit.box(1.4, 2.4, 0.2, { at: [3.4, 0, 3.24], paint: '#5b3a2a' });
  kit.box(1.4, 1.2, 0.2, { at: [5.4, 1.8, 3.24], paint: '#41525c', glow: 1 });
  kit.box(5, 2.6, 5, { at: [-3.4, 0, 0], paint: '#c98f72', foot: 0.3 });
  kit.pillar(2, 1.25, 15, { at: [-3.4, 2.4, 0], paint: '#c98f72', top: '#e2b195', sides: 14 });
  for (const y of [7, 12]) kit.pillar(1.9 - y * 0.03, 1.88 - y * 0.03, 0.7, { at: [-3.4, y, 0], paint: '#f3e2c4', sides: 14 });
  kit.pillar(1.45, 1.65, 1, { at: [-3.4, 16.6, 0], paint: '#8f5b50', sides: 14 });
});

/** Adds every kiln, and the smoke of every chimney. Returns { smoke(time, howLit, wrapTo) } to move the puffs. */
export function lightTheChimneys(pieces, scene) {
  const brick = landPaint({ vertexColors: true, bend: 'rigid', printed: true, grainy: true });
  const model = chimneyShape();
  for (const place of KILNS) {
    const height = groundHeight(place.around, place.along);
    const mesh = new THREE.Mesh(model, brick);
    mesh.position.set(place.around + 3.4, height - 0.3, -place.along);
    pieces.add(mesh, place.around + 3.4, place.along, 22, { height: height + 6 });
  }
  const puffs = new SoftPuffs(scene, CHIMNEYS.length * PUFFS);
  return {
    smoke(time, howLit, wrapTo, isLost = () => false) {
      CHIMNEYS.forEach((place, c) => {
        const lit = isLost(place.id) ? 0 : place.needs ? howLit(place.needs) : 1;
        const base = groundHeight(place.around, place.along) + (place.mouth ?? TOP);
        for (let n = 0; n < PUFFS; n++) {
          const slot = c * PUFFS + n;
          const age = (n / PUFFS + time * 0.012 + hashPair(c, 1)) % 1;
          if (lit === 0 || age > lit * 1.05) {
            puffs.hide(slot);
            continue;
          }
          // it rises fast at first, slows as it loses its weight, and drifts out into a flat cloud in the middle
          const climb = 1 - Math.pow(1 - Math.min(1, age * 1.35), 1.7);
          const spread = Math.max(0, age - 0.55) * 2.2;
          const swing = Math.sin(age * 7 + c * 2) * (1 + age * 9) + (hashPair(n, 3) - 0.5) * age * 9;
          const around = wrapTo(place.around) + swing + Math.sin(n * 2.4) * spread * 20;
          const along = place.along + Math.cos(n * 2.4) * spread * 40 + age * 11 + (hashPair(n, 4) - 0.5) * age * 8;
          const radius = (1.5 + age * 7.5) * (0.62 + hashPair(n, c) * 0.5);
          puffs.set(slot, around, base + (RADIUS - 26 - base) * climb, along, radius, Math.min(1, age * 20) * (0.92 - age * 0.4) * Math.min(1, (1 - age) * 7));
        }
      });
      puffs.done();
    },
  };
}
