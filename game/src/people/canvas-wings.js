// The canvas wings that unfold from the bicycle: six ribs a side with sewn panels between them, opened and shut like a fan.
import * as THREE from 'three';

const RIBS = 6;
const CHORD = 4;
const PANELS = RIBS - 1;

/** One wing: each panel is its own piece of cloth, so that its colour stops at the seam. */
export class CanvasWing {
  /** panels: the colours of the cloth from the shoulder to the tip. */
  constructor(side, paint, ribPaint, panels) {
    this.side = side;
    this.points = new Float32Array(RIBS * (CHORD + 1) * 3);
    const count = PANELS * 2 * (CHORD + 1);
    this.position = new Float32Array(count * 3);
    const color = new Float32Array(count * 4);
    const index = [];
    for (let p = 0; p < PANELS; p++) {
      const cloth = new THREE.Color(panels[p % panels.length]);
      for (let end = 0; end < 2; end++) for (let c = 0; c <= CHORD; c++) {
        // the rib shows through the cloth, and the cloth is darker towards its trailing edge
        const tone = (end ? 0.9 : 1) - c * 0.035;
        color.set([cloth.r * tone, cloth.g * tone, cloth.b * tone, 1], ((p * 2 + end) * (CHORD + 1) + c) * 4);
      }
      for (let c = 0; c < CHORD; c++) {
        const a = p * 2 * (CHORD + 1) + c;
        const b = a + CHORD + 1;
        index.push(a, b, b + 1, a, b + 1, a + 1);
      }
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
    const { side, points, position } = this;
    const row = (CHORD + 1) * 3;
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
        points.set([x, y, z], r * row + c * 3);
      }
      this.a.fromArray(points, r * row);
      this.b.fromArray(points, r * row + CHORD * 3);
      const rib = this.ribs[r];
      rib.position.copy(this.a).add(this.b).multiplyScalar(0.5);
      rib.position.y -= 0.03;
      const long3 = this.b.sub(this.a).length();
      rib.quaternion.setFromUnitVectors(this.up, this.b.normalize());
      rib.scale.set(1, long3, 1);
    }
    for (let p = 0; p < PANELS; p++) position.set(points.subarray(p * row, (p + 2) * row), p * 2 * row);
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
