// Chimneys and their smoke: it climbs to the middle of the tube, where nothing weighs anything, and spreads out there.
import * as THREE from 'three';
import { AROUND, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { CHIMNEYS } from '../travel/warm-air-places.js';
import { groundHeight } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';

const PUFFS = 30;
const TOP = 17;

const chimneyShape = () => shape((kit) => {
  kit.box(8.4, 4.4, 6.4, { at: [2.6, 0, 0], paint: '#d9a585', foot: 0.3 });
  kit.gable(7.6, 3, 9.2, { at: [2.6, 4.3, 0], turn: [0, Math.PI / 2, 0], paint: '#8f5b50', top: '#b0766a' });
  kit.box(1.4, 2.4, 0.2, { at: [3.4, 0, 3.24], paint: '#5b3a2a' });
  kit.box(1.4, 1.2, 0.2, { at: [5.4, 1.8, 3.24], paint: '#41525c', glow: 1 });
  kit.box(5, 2.6, 5, { at: [-3.4, 0, 0], paint: '#c98f72', foot: 0.3 });
  kit.pillar(2, 1.25, 15, { at: [-3.4, 2.4, 0], paint: '#c98f72', top: '#e2b195', sides: 14 });
  for (const y of [7, 12]) kit.pillar(1.9 - y * 0.03, 1.88 - y * 0.03, 0.7, { at: [-3.4, y, 0], paint: '#f3e2c4', sides: 14 });
  kit.pillar(1.45, 1.65, 1, { at: [-3.4, 16.6, 0], paint: '#8f5b50', sides: 14 });
});

/** Adds every chimney. Returns { smoke(time, isLit, isRolled) } to move the puffs. */
export function lightTheChimneys(pieces, scene) {
  const brick = landPaint({ vertexColors: true, bend: 'rigid', printed: true, grainy: true });
  const model = chimneyShape();
  for (const place of CHIMNEYS) {
    const height = groundHeight(place.around, place.along);
    const mesh = new THREE.Mesh(model, brick);
    mesh.position.set(place.around + 3.4, height - 0.3, -place.along);
    pieces.add(mesh, place.around + 3.4, place.along, 22, { height: height + 6 });
  }
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const cloud = new THREE.InstancedMesh(puff, landPaint({ color: '#fbf7ee', bend: 'rigid', clear: 0.35, glow: 0.18, defines: { SOFT: 1 } }), CHIMNEYS.length * PUFFS);
  cloud.frustumCulled = false;
  cloud.userData.noShadow = true;
  cloud.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(cloud);
  const matrix = new THREE.Matrix4();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    smoke(time, howLit, wrapTo) {
      CHIMNEYS.forEach((place, c) => {
        const lit = place.needs ? howLit(place.needs) : 1;
        const base = groundHeight(place.around, place.along) + TOP;
        for (let n = 0; n < PUFFS; n++) {
          const slot = c * PUFFS + n;
          const age = (n / PUFFS + time * 0.016 + hashPair(c, 1)) % 1;
          if (age > lit * 1.05 || lit === 0) {
            cloud.setMatrixAt(slot, none);
            continue;
          }
          const climb = 1 - Math.pow(1 - Math.min(1, age * 1.35), 1.7);
          const height = base + (RADIUS - 22 - base) * climb;
          const spread = Math.max(0, age - 0.6) * 2.5;
          const swing = Math.sin(age * 9 + c * 2 + n) * (2 + age * 7);
          const grow = 0.3 + age * 1.15;
          const size = (2.1 + age * 7.5) * Math.min(1, age * 14) * (1 - Math.max(0, age - 0.88) / 0.12) * (0.8 + hashPair(n, c) * 0.5);
          const x = wrapTo(place.around) + swing * grow + Math.sin(n * 2.4) * spread * 24;
          const z = -(place.along + Math.cos(n * 2.4) * spread * 42 + age * 9);
          matrix.makeScale(size, size * 0.86, size).setPosition(x, height, z);
          cloud.setMatrixAt(slot, matrix);
        }
      });
      cloud.instanceMatrix.needsUpdate = true;
    },
    width: AROUND,
  };
}
