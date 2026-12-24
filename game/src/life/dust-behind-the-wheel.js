// Draws what the wheels throw up, and the lines of wind that run past a fast rider in the air.
import * as THREE from 'three';
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { MOST_BITS, sizeNow } from '../rules/wheels-throw-dust-and-water.js';
import { landPaint } from '../drawing/land-shader.js';
import { SoftPuffs } from '../drawing/soft-puffs.js';
import { hashPair } from '../world/seeded-random.js';

const LINES = 26;
const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const turn = new THREE.Quaternion();
const straight = new THREE.Quaternion();
const tumbling = new THREE.Euler();
const size = new THREE.Vector3();
const way = new THREE.Vector3();
const forward = new THREE.Vector3(0, 0, 1);
const TINTS = { pebble: new THREE.Color('#8a6d45'), water: new THREE.Color('#e9fbff'), leaf: new THREE.Color('#5f8f35'), 'pale leaf': new THREE.Color('#9dbb4c') };

function fewShapes(scene, shape, most, paint) {
  const mesh = new THREE.InstancedMesh(shape, paint, most);
  mesh.setColorAt(0, TINTS.water);
  mesh.frustumCulled = false;
  mesh.userData.noShadow = true;
  scene.add(mesh);
  return mesh;
}

export class DustBehindTheWheel {
  constructor(scene) {
    this.dust = new SoftPuffs(scene, MOST_BITS, { light: [1.0, 0.88, 0.62], shade: [0.62, 0.45, 0.25], close: [0.9, 2.2] });
    this.drops = fewShapes(scene, new THREE.IcosahedronGeometry(1, 1), MOST_BITS, landPaint({ bend: 'rigid', glow: 0.12, glowColor: '#fff2d0', defines: { SOFT: 1, TINY: 1 } }));
    this.lines = fewShapes(scene, new THREE.CylinderGeometry(0.4, 1, 1, 5, 1).rotateX(Math.PI / 2), LINES, landPaint({ color: '#ffffff', bend: 'rigid', glow: 0.55, clear: 0.6, defines: { SOFT: 1, TINY: 1 } }));
  }

  /** Puts everything where it is now. */
  draw(dust, rider, time, isShown) {
    this.dust.cloud.visible = this.drops.visible = this.lines.visible = isShown;
    if (!isShown) return;
    let count = 0;
    dust.bits.forEach((bit, slot) => {
      const wide = sizeNow(bit);
      const around = rider.around + wayRound(rider.around, bit.around ?? 0);
      if (wide > 0.004 && bit.kind === 'dust') return this.dust.set(slot, around, bit.height + wide * 0.7, bit.along, wide, 0.85 * Math.min(1, (1 - bit.age / bit.life) * 2.5));
      this.dust.hide(slot);
      if (wide <= 0.004) return null;
      const isLeaf = bit.kind.endsWith('leaf');
      // leaves are flat and turn over as they fall
      if (isLeaf) turn.setFromEuler(tumbling.set(bit.age * 7 + slot, slot * 1.7, bit.age * 5));
      matrix.compose(place.set(around, bit.height + wide * 0.6, -bit.along), isLeaf ? turn : straight, size.set(wide, wide * (isLeaf ? 0.2 : 0.86), wide * (isLeaf ? 1.7 : 1)));
      this.drops.setMatrixAt(count, matrix);
      return this.drops.setColorAt(count++, TINTS[bit.kind]);
    });
    this.drops.count = count;
    this.drops.instanceMatrix.needsUpdate = true;
    this.drops.instanceColor.needsUpdate = true;
    this.dust.done();
    this.runTheLines(rider, time);
  }

  /** Lines of wind: they stand still in the air while the rider flies past them. */
  runTheLines(rider, time) {
    const speed = rider.mode === 'air' ? Math.hypot(rider.speedAround, rider.speedAlong, rider.speedUp) : 0;
    const strength = Math.min(1, Math.max(0, (speed - 11) / 10));
    this.lines.count = strength > 0 ? LINES : 0;
    if (!strength) return;
    way.set(rider.speedAround, rider.speedUp, -rider.speedAlong).normalize();
    turn.setFromUnitVectors(forward, way);
    const wide = RADIUS / Math.max(12, RADIUS - rider.height);
    for (let n = 0; n < LINES; n++) {
      const beat = time * (0.9 + hashPair(n, 5) * 0.5) + hashPair(n, 6);
      const t = beat % 1;
      const own = Math.floor(beat);
      const [angle, reach] = [hashPair(n, own, 7) * Math.PI * 2, 2.6 + hashPair(n, own, 8) * 6];
      place.set(Math.cos(angle) * reach, Math.sin(angle) * reach, (0.5 - t) * -26).applyQuaternion(turn);
      const thin = 0.03 * strength * Math.sin(t * Math.PI);
      matrix.compose(place.set(rider.around + place.x * wide, rider.height + 1 + place.y, -rider.along + place.z), turn, size.set(thin, thin, 1.2 + speed * 0.13));
      this.lines.setMatrixAt(n, matrix);
    }
    this.lines.instanceMatrix.needsUpdate = true;
  }
}
