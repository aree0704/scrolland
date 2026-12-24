// Puts the hidden things on the land: a tied parcel for each find, with a small ribbon of light once you know where to look.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { groundHeight } from '../world/ground.js';
import { ON_THE_GROUND } from './find-list.js';

const parcel = () => shape((kit) => {
  kit.box(1.1, 0.75, 0.9, { paint: '#c99a5e', top: '#e0b67c' });
  kit.box(1.14, 0.79, 0.14, { paint: '#d9281e' });
  kit.box(0.14, 0.79, 0.94, { paint: '#d9281e' });
  for (const x of [-0.2, 0.2]) kit.ring(0.17, 0.05, { at: [x, 0.92, 0], turn: [0.3, 0, x * 2], paint: '#ee3b2e', sides: 14 });
  kit.box(0.36, 0.02, 0.26, { at: [0.28, 0.76, -0.24], turn: [0, 0.2, 0], paint: '#fffaf0' });
});

/** Adds every parcel. Returns { show(discovery, time) }. */
export function hideTheFinds(stage) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', glow: 0.12 });
  const beam = landPaint({ color: '#ffd76a', bend: 'rigid', glow: 1.4, clear: 0.6, transparent: true, defines: { GLASSY: '0.4' } });
  const model = parcel();
  const shaft = new THREE.CylinderGeometry(0.5, 0.9, 46, 10, 1, true).translate(0, 23, 0);
  const placed = ON_THE_GROUND.map((find) => {
    const height = groundHeight(find.around, find.along);
    const mesh = new THREE.Mesh(model, paint);
    mesh.position.set(find.around, height, -find.along);
    const light = new THREE.Mesh(shaft, beam);
    light.position.set(find.around, height, -find.along);
    light.userData.noShadow = true;
    return { find, mesh, height, piece: stage.pieces.add(mesh, find.around, find.along, 4, { height: height + 2, far: 420 }), beam: stage.pieces.add(light, find.around, find.along, 40, { height: height + 20, shadow: false }) };
  });
  return {
    show(discovery, time) {
      placed.forEach(({ find, mesh, height, piece, beam: light }, n) => {
        const found = discovery.found.includes(find.id);
        piece.on = !found;
        light.on = !found && Boolean(find.figure) && discovery.read.includes(find.figure);
        mesh.rotation.y = time * 0.8 + n;
        mesh.position.y = height + 0.35 + Math.sin(time * 2 + n) * 0.15;
      });
    },
  };
}
