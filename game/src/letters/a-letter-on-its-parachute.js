// The letter that was let go in the air: an envelope under a small striped parachute, swinging as it falls to its side.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';

/** Metres are too small for paper two hundred metres off: it grows with distance, as the pennants do. */
const LARGE = 1.5;

const envelope = (color) => shape((kit) => {
  const dome = [[0.0001, 1.5], [0.8, 1.32], [1.45, 0.85], [1.8, 0]];
  for (let n = 0; n < dome.length - 1; n++) {
    const [[r1, y1], [r0, y0]] = [dome[n], dome[n + 1]];
    kit.pillar(r0, r1, y1 - y0, { at: [0, 2.5 + y0, 0], paint: n % 2 ? '#fffaf0' : color, sides: 12, open: true });
  }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.bar([x * 1.25, 2.5, z * 1.25], [x * 0.7, 0.5, 0], 0.035, { paint: '#6d472a' });
  kit.box(1.7, 1.1, 0.16, { at: [0, -0.5, 0], paint: '#fffaf0' });
  for (const z of [-0.1, 0.1]) {
    for (const x of [-0.82, 0.82]) kit.bar([x, 0.56, z], [0, -0.05, z], 0.04, { paint: '#b98a55', square: true });
    kit.ball(0.15, { at: [0, -0.05, z], paint: color, sides: 8, rows: 6 });
  }
});

/** Adds it, out of sight: red for yours, another color for the goose's. Returns { show(letter, rider, time, isShown) }. */
export function foldTheParachute(stage, color = '#e0261c') {
  const mesh = new THREE.Mesh(envelope(color),landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, glow: 0.2, clear: 0.35 }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.noShadow = true;
  stage.scene.add(mesh);
  return {
    show(letter, rider, time, isShown) {
      mesh.visible = Boolean(letter) && isShown;
      if (!mesh.visible) return;
      mesh.position.set(stage.nearCopy(letter.around, rider.around), letter.height, -letter.along);
      mesh.rotation.set(Math.sin(time * 2.3) * 0.22, time * 0.8, Math.cos(time * 1.9) * 0.22);
      mesh.scale.setScalar(LARGE * Math.min(2, 1 + Math.abs(rider.height - letter.height) / 120));
    },
  };
}
