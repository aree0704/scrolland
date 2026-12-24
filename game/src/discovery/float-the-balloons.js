// Hangs the lost parcels on their balloons in the weightless middle, where they turn slowly and can be seen from everywhere.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { whereItFloats } from '../rules/what-falls-up-floats-in-the-middle.js';
import { AFLOAT } from './find-list.js';

const CLOTHS = [['#1f7f8c', '#fff3d6'], ['#f0a51e', '#fff3d6'], ['#2f5f9c', '#fff3d6'], ['#4f8a4a', '#fff3d6']];
/** Larger than life, so that they are found from the ground, two hundred metres below. */
const LARGE = 1.9;

/** A striped paper balloon with a parcel below it, about eight metres from top to bottom before it is made larger. */
const balloon = ([dark, pale]) => shape((kit) => {
  // eight gores, each a slice of a turned pear shape
  const pear = [[0.0001, 2.9], [1.1, 2.7], [2, 1.9], [2.35, 0.7], [2, -0.6], [1.1, -1.8], [0.45, -2.5]];
  for (let n = 0; n < pear.length - 1; n++) {
    const [[r1, y1], [r0, y0]] = [pear[n], pear[n + 1]];
    kit.pillar(r0, r1, y1 - y0, { at: [0, y0, 0], paint: n % 2 ? dark : pale, sides: 12, open: true });
  }
  kit.pillar(0.5, 0.45, 0.3, { at: [0, -2.8, 0], paint: '#c8933f', sides: 12 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.bar([x * 0.3, -2.7, z * 0.3], [x * 0.5, -4, z * 0.4], 0.05, { paint: '#6d472a' });
  kit.box(1.5, 1, 1.2, { at: [0, -5, 0], paint: '#c99a5e', top: '#e0b67c' });
  kit.box(1.56, 1.04, 0.2, { at: [0, -5.02, 0], paint: '#fffaf0' });
  kit.box(0.2, 1.04, 1.26, { at: [0, -5.02, 0], paint: '#fffaf0' });
});

/** Adds every balloon. Returns { show(discovery, time) }: the ones caught are gone, and none hangs over the open map. */
export function floatTheBalloons(stage) {
  const paint = landPaint({ vertexColors: true, bend: 'rigid', glow: 0.16 });
  const shapes = CLOTHS.map(balloon);
  const placed = AFLOAT.map((thing, n) => {
    const mesh = new THREE.Mesh(shapes[n % shapes.length], paint);
    mesh.position.set(thing.around, thing.height, -thing.along);
    mesh.scale.setScalar(LARGE);
    mesh.userData.noShadow = true;
    return { thing, mesh, piece: stage.pieces.add(mesh, thing.around, thing.along, 16, { height: thing.height, shadow: false }) };
  });
  return {
    show(discovery, time) {
      placed.forEach(({ thing, mesh, piece }, n) => {
        piece.on = stage.roll > 0.9995 && !discovery.found.includes(thing.id);
        const place = whereItFloats(thing, time);
        mesh.position.y = place.height;
        mesh.position.z = -place.along;
        mesh.rotation.set(Math.sin(time * 0.17 + n) * 0.22, time * 0.2 + n, Math.cos(time * 0.13 + n) * 0.22);
      });
    },
  };
}
