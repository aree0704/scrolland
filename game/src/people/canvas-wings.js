// The canvas wings that unfold from the bicycle: five ribs a side with cloth between them, opened and shut like a fan.
import * as THREE from 'three';

const RIBS = 6;
const CHORD = 4;

/** One wing as a soft sheet whose corners are worked out again for every amount of opening. */
export class CanvasWing {
  constructor(side, paint, ribPaint, cloth = '#fbf1d8', edge = '#e0261c') {
    this.side = side;
    const count = RIBS * (CHORD + 1);
    this.position = new Float32Array(count * 3);
    const color = new Float32Array(count * 4);
    const light = new THREE.Color(cloth);
    const trim = new THREE.Color(edge);
    for (let r = 0; r < RIBS; r++) {
      for (let c = 0; c <= CHORD; c++) {
        const tone = c === CHORD || r === RIBS - 1 ? trim : light;
        // every other rib shows through the cloth, so that the sheet reads as stretched canvas
        const dark = (r % 2 ? 0.74 : 0.96) - c * 0.02;
        color.set([tone.r * dark, tone.g * dark, tone.b * dark, 1], (r * (CHORD + 1) + c) * 4);
      }
    }
    const index = [];
    for (let r = 0; r < RIBS - 1; r++) for (let c = 0; c < CHORD; c++) {
      const a = r * (CHORD + 1) + c;
      const b = a + CHORD + 1;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 4));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, paint);
    this.mesh.frustumCulled = false;
    this.ribs = Array.from({ length: RIBS }, () => {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 6), ribPaint);
      rib.frustumCulled = false;
      return rib;
    });
    this.group = new THREE.Group();
    this.group.add(this.mesh, ...this.ribs);
    this.a = new THREE.Vector3();
    this.b = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
  }

  /** open 0..1; lift raises the tips; billow fills the cloth; time gives it a flutter. */
  shape(open, lift, billow, time) {
    const { side, position } = this;
    for (let r = 0; r < RIBS; r++) {
      const t = r / (RIBS - 1);
      // folded, the ribs lie together in a short roll beside the rack
      const fan = open * (0.1 - t * 0.16);
      const reach = open * (0.25 + t * 3.9) + (1 - open) * (0.14 + t * 0.07);
      const long = (1.75 - t * 0.75) * open + 0.78 * (1 - open);
      const rise = open * (0.35 + t * t * (0.95 + lift)) - (1 - open) * (0.78 + t * 0.1);
      const back = open * t * 0.85;
      for (let c = 0; c <= CHORD; c++) {
        const u = c / CHORD;
        const belly = Math.sin(u * Math.PI) * (0.14 + 0.24 * billow) * open * (0.5 + t * 0.5);
        const flutter = Math.sin(time * 9 + r * 1.4 + u * 3) * 0.02 * open * u;
        const x = side * (0.18 + reach);
        const y = rise + belly + flutter + Math.sin(fan) * u * long * (open < 0.5 ? 1 : 0.3);
        const z = back - 0.62 * open + u * long * Math.cos(fan * 0.72);
        position.set([x, y, z], (r * (CHORD + 1) + c) * 3);
      }
      const first = r * (CHORD + 1) * 3;
      const last = (r * (CHORD + 1) + CHORD) * 3;
      this.a.fromArray(position, first);
      this.b.fromArray(position, last);
      const rib = this.ribs[r];
      rib.position.copy(this.a).add(this.b).multiplyScalar(0.5);
      rib.position.y -= 0.03;
      const long3 = this.b.sub(this.a).length();
      rib.quaternion.setFromUnitVectors(this.up, this.b.normalize());
      rib.scale.set(1, long3, 1);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
