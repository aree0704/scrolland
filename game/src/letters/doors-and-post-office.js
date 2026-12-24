// The post office where the day begins, and a red letterbox with a painted sign beside every door that has a letter coming.
import * as THREE from 'three';
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { groundHeight } from '../world/ground.js';
import { DOORS } from './where-the-doors-face.js';

const office = () => shape((kit) => {
  kit.box(13, 6.4, 8.6, { paint: '#fbf1d8', foot: 0.2 });
  kit.box(13.4, 0.7, 9, { paint: '#b9ab8c' });
  kit.box(13.5, 0.4, 9.1, { at: [0, 6.2, 0], paint: '#d9281e' });
  kit.gable(9.6, 3.6, 14, { at: [0, 6.5, 0], turn: [0, Math.PI / 2, 0], paint: '#3c5a6a', top: '#5d7f8e' });
  // the front looks along the land, down the start lane
  for (const x of [-4.4, 4.4]) {
    kit.box(2, 2.3, 0.2, { at: [x, 2, -4.35], paint: '#ffffff' });
    kit.box(1.7, 2, 0.24, { at: [x, 2.15, -4.38], paint: '#41525c', glow: 1 });
    kit.box(2.4, 0.4, 0.6, { at: [x, 1.6, -4.5], paint: '#d9281e' });
  }
  kit.box(2.6, 3.6, 0.3, { at: [0, 0, -4.4], paint: '#d9281e' });
  kit.box(1.1, 3.1, 0.34, { at: [-0.58, 0.1, -4.42], paint: '#8f1f17' });
  kit.box(1.1, 3.1, 0.34, { at: [0.58, 0.1, -4.42], paint: '#8f1f17' });
  // an awning, and a giant letter over the door
  for (let n = 0; n < 7; n++) kit.box(0.72, 0.12, 2, { at: [-2.16 + n * 0.72, 3.9, -5.2], turn: [-0.32, 0, 0], paint: n % 2 ? '#fffaf0' : '#d9281e' });
  kit.box(3.8, 2.5, 0.35, { at: [0, 6.9, -4.7], paint: '#fffaf0' });
  kit.bar([-1.85, 9.3, -4.92], [0, 8.05, -4.92], 0.08, { paint: '#b98a55', square: true });
  kit.bar([1.85, 9.3, -4.92], [0, 8.05, -4.92], 0.08, { paint: '#b98a55', square: true });
  kit.ball(0.32, { at: [0, 8, -4.94], scale: [1, 1, 0.4], paint: '#d9281e' });
  // a small tower with a clock and a flag
  kit.box(3, 4.6, 3, { at: [4, 8, 1.4], paint: '#fbf1d8' });
  kit.pillar(1.1, 1.1, 0.2, { at: [4, 10.9, -0.14], turn: [Math.PI / 2, 0, 0], paint: '#ffffff', centred: true, sides: 24 });
  kit.box(0.12, 0.8, 0.1, { at: [4, 10.9, -0.28], paint: '#2b2a33' });
  kit.box(0.55, 0.12, 0.1, { at: [4.2, 10.88, -0.28], paint: '#2b2a33' });
  kit.pillar(2.3, 0.05, 3, { at: [4, 12.6, 1.4], paint: '#d9281e', top: '#f0483a', sides: 4, turn: [0, Math.PI / 4, 0] });
});
const letterbox = () => shape((kit) => {
  kit.pillar(0.42, 0.42, 0.25, { paint: '#2b2a33', sides: 18 });
  kit.pillar(0.36, 0.36, 1.35, { at: [0, 0.2, 0], paint: '#d9281e', top: '#ee3b2e', sides: 20 });
  kit.turned([[0.42, 0], [0.42, 0.1], [0.3, 0.24], [0.02, 0.32]], { at: [0, 1.52, 0], paint: '#d9281e', top: '#f0483a', sides: 20 });
  kit.box(0.42, 0.09, 0.1, { at: [0, 1.22, -0.33], paint: '#1b1a22' });
  kit.box(0.3, 0.3, 0.05, { at: [0, 0.72, -0.35], paint: '#fffaf0' });
  // the sign: an envelope on a post
  kit.pillar(0.06, 0.06, 3.1, { at: [0.95, 0, 0], paint: '#6d472a', sides: 6 });
  kit.box(1.25, 0.82, 0.1, { at: [0.95, 2.6, 0], paint: '#fffaf0' });
  for (const z of [-0.07, 0.07]) for (const x of [-0.6, 0.6]) kit.bar([0.95 + x, 3.4, z], [0.95, 2.95, z], 0.035, { paint: '#b98a55', square: true });
  kit.ball(0.1, { at: [0.95, 2.95, -0.08], paint: '#d9281e', sides: 8, rows: 6 });
});
const wanted = () => shape((kit) => {
  kit.pillar(0.12, 0.09, 13, { paint: '#fffaf0', sides: 8 });
  kit.ball(0.34, { at: [0, 13.1, 0], paint: '#efc65a' });
  kit.slab([[0, 0], [6.4, -1.9], [0, -3.8]], 0.14, { at: [0.1, 12.8, 0], paint: '#e0261c' });
  kit.box(1.7, 1.15, 0.24, { at: [1.6, 10.3, 0], paint: '#fffaf0' });
});
/** Your own flag: a swallowtail with a cream band, so that nobody takes it for a door. */
const ownFlag = () => shape((kit) => {
  kit.pillar(0.14, 0.1, 13, { paint: '#fffaf0', sides: 8 });
  kit.ball(0.4, { at: [0, 13.1, 0], paint: '#efc65a' });
  kit.slab([[0, 0], [7.2, 0], [5.4, -2.2], [7.2, -4.4], [0, -4.4]], 0.14, { at: [0.1, 12.8, 0], paint: '#e0261c' });
  kit.box(5.9, 1.1, 0.2, { at: [3, 10.05, 0], paint: '#fffaf0' });
});

/** Adds the office, the boxes, and the tall red pennant that marks where you are bound. */
export function openTheDoors(stage) {
  const { pieces, scene } = stage;
  const paint = landPaint({ vertexColors: true, bend: 'rigid', gloss: 0.15 });
  const post = new THREE.Mesh(office(), landPaint({ vertexColors: true, bend: 'rigid', grainy: true }));
  post.position.set(10, groundHeight(10, 27) - 0.2, -27);
  pieces.add(post, 10, 27, 13, { height: groundHeight(10, 27) + 5 });
  const box = letterbox();
  for (const { box: { around: a, along: l } } of DOORS) {
    const mesh = new THREE.Mesh(box, paint);
    mesh.position.set(a, groundHeight(a, l), -l);
    pieces.add(mesh, a, l, 3, { height: groundHeight(a, l) + 1.5, far: 480 });
  }
  const cloth = landPaint({ vertexColors: true, bend: 'rigid', side: THREE.DoubleSide, glow: 0.22, clear: 0.45 });
  const [pennant, own] = [wanted(), ownFlag()].map((geometry) => {
    const mesh = new THREE.Mesh(geometry, cloth);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    scene.add(mesh);
    return mesh;
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 48).rotateX(Math.PI / 2), landPaint({ color: '#e0261c', bend: 'rigid', glow: 0.5, clear: 0.55 }));
  ring.frustumCulled = false;
  ring.userData.noShadow = true;
  scene.add(ring);
  return {
    /** Moves the pennant to the door, or your own flag to its place; it grows with distance so that it can be read across the tube. */
    mark(place, rider, time, centre) {
      const isOwn = place?.id === 'flag';
      const flag = isOwn ? own : pennant;
      pennant.visible = own.visible = false;
      flag.visible = ring.visible = Boolean(place);
      if (!place) return;
      const height = place.height ?? groundHeight(place.around, place.along);
      const away = Math.hypot(wayRound(place.around, rider.around) * 0.62, place.along - rider.along);
      const size = Math.min(2.6, 0.5 + away / 150);
      const x = stage.nearCopy(place.around, centre);
      flag.position.set(isOwn ? x : x - 1.6, height, -place.along - (isOwn ? 0 : 0.6));
      flag.rotation.y = Math.sin(time * 1.3) * 0.25;
      flag.scale.setScalar(size);
      ring.position.set(x, height + 0.4, -place.along);
      const beat = 1 + Math.sin(time * 3) * 0.06;
      ring.scale.set((3.4 + size * 4.4) * beat, size * 2, (3.4 + size * 4.4) * beat);
    },
  };
}
