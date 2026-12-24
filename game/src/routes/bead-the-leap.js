// Shows an offered leap as a string of red beads straight through the air, from the top you would jump from to the door.
import * as THREE from 'three';
import { RADIUS } from '../rules/the-map-is-the-world-unrolled.js';

const BEADS = 46;
const from = new THREE.Vector3();
const to = new THREE.Vector3();
const inTube = (out, place, height) => {
  const turn = place.around / RADIUS;
  return out.set(Math.sin(turn) * (RADIUS - height), RADIUS - Math.cos(turn) * (RADIUS - height), -place.along);
};

export class BeadsOfTheLeap {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#e0241b' }), BEADS);
    this.mesh.frustumCulled = false;
    this.mesh.userData.noShadow = true;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.matrix = new THREE.Matrix4();
  }

  /** start/end: places with a height. time makes the beads run towards the door. */
  string(start, end, time, isShown) {
    this.mesh.visible = isShown;
    if (!isShown) return;
    inTube(from, start, start.height);
    inTube(to, end, end.height);
    for (let n = 0; n < BEADS; n++) {
      const t = (n + ((time * 0.8) % 1)) / BEADS;
      const size = 0.55 + Math.sin(t * Math.PI) * 0.9;
      this.matrix.makeScale(size, size, size).setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, from.z + (to.z - from.z) * t);
      this.mesh.setMatrixAt(n, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
