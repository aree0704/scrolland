// Draws the way to the next address as a thick red dashed line on the ground, wide enough to follow across the ceiling.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { sideOf } from '../roads/road-curves.js';

const DASH = 9;
const GAP = 4.5;

/** One line on the land that can be laid again whenever the way changes. */
export class RedLine {
  /** isPrintedOver: like a route on a map it is drawn over whatever stands before it. */
  constructor(scene, { color = '#e0241b', half = 0.85, widen = 1 / 62, glow = 0.42, isPrintedOver = false } = {}) {
    this.half = half;
    this.paint = landPaint({ color, glow, clear: 0.62, defines: { WIDEN: widen.toFixed(5) }, side: THREE.DoubleSide, lift: 6 });
    if (isPrintedOver) Object.assign(this.paint, { transparent: true, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.paint);
    this.mesh.frustumCulled = false;
    this.mesh.userData.noShadow = true;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** points: [[around, along, height]]. skip: metres left bare in front of the rider's wheel. */
  lay(points, skip = 0) {
    const position = [];
    const side = [];
    const index = [];
    let gone = 0;
    let row = 0;
    let drawing = false;
    const at = (n, t) => [0, 1, 2].map((k) => points[n][k] + (points[n + 1][k] - points[n][k]) * t);
    const put = (n, t) => {
      const [a, l, h] = at(n, t);
      const [sx, sy] = sideOf(points, t < 0.5 ? n : n + 1);
      for (const s of [-this.half, this.half]) {
        position.push(a + sx * s, h + 0.24, -(l + sy * s));
        side.push(sx * s, 0, -sy * s);
      }
      if (drawing) index.push(row - 2, row - 1, row + 1, row - 2, row + 1, row);
      row += 2;
      drawing = true;
    };
    for (let n = 0; n < points.length - 1; n++) {
      const long = Math.hypot(points[n + 1][0] - points[n][0], points[n + 1][1] - points[n][1]);
      const steps = Math.max(1, Math.ceil(long / 1.5));
      for (let k = 0; k < steps; k++) {
        const here = gone + (long * k) / steps;
        const inDash = here >= skip && (here - skip) % (DASH + GAP) < DASH;
        if (inDash) put(n, k / steps);
        else drawing = false;
      }
      gone += long;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
    geometry.setIndex(index);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.mesh.visible = index.length > 0;
  }

  hide() {
    this.mesh.visible = false;
  }
}
