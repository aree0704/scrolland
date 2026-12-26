// The railway from Windrow to the orchard: sleepers, two rails, a trestle over the canal and the pump trolley.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { ShapeKit, shape } from '../models/shape-kit.js';
import { RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';

const trolleyShape = () => shape((kit) => {
  kit.box(1.9, 0.22, 2.7, { at: [0, 0.55, 0], paint: '#a8713f', top: '#c48a52' });
  for (const x of [-0.72, 0.72]) for (const z of [-0.85, 0.85]) kit.pillar(0.36, 0.36, 0.14, { at: [x, 0.36, z], turn: [0, 0, Math.PI / 2], paint: '#4a4a4e', centred: true, sides: 18 });
  for (const x of [-0.3, 0.3]) kit.bar([x, 0.7, 0.4], [0, 1.55, 0], 0.07, { paint: '#2f7f88', square: true });
  for (const x of [-0.3, 0.3]) kit.bar([x, 0.7, -0.4], [0, 1.55, 0], 0.07, { paint: '#2f7f88', square: true });
});
const handleShape = () => shape((kit) => {
  kit.box(0.09, 0.09, 2.2, { paint: '#efc65a', centred: true });
  for (const z of [-1.1, 1.1]) kit.bar([-0.42, 0, z], [0.42, 0, z], 0.045, { paint: '#efc65a' });
});

/** Adds line and trolley. Returns { trolley, handle, openTheLine(share) }. */
export function layTheRailway(pieces) {
  const paint = landPaint({ vertexColors: true, grainy: true });
  const { line, heights } = RAIL_WAY;
  const chunk = 28;
  const laid = [];
  for (let from = 0; from < line.length - 1; from += chunk) {
    const to = Math.min(line.length - 1, from + chunk);
    const kit = new ShapeKit();
    for (let n = from; n < to; n++) {
      const [a0, l0] = line[n];
      const [a1, l1] = line[n + 1];
      const long = Math.hypot(a1 - a0, l1 - l0);
      const turn = -Math.atan2(a1 - a0, l1 - l0);
      const lean = Math.atan2(heights[n + 1] - heights[n], long);
      const at = [(a0 + a1) / 2, (heights[n] + heights[n + 1]) / 2, -(l0 + l1) / 2];
      const drop = at[1] - groundHeight(at[0], -at[2]);
      kit.group({ at, turn: [lean, turn, 0] }, () => {
        if (drop < 1.2) kit.box(3.6, 0.3, long + 0.1, { at: [0, -0.22, 0], paint: '#b9ab8c' });
        else kit.box(2.6, 0.5, long + 0.1, { at: [0, -0.5, 0], paint: '#8a5a34' });
        for (const z of [-1.3, 0, 1.3]) kit.box(2.5, 0.16, 0.42, { at: [0, 0.06, z], paint: '#7b5232' });
        for (const x of [-0.72, 0.72]) kit.box(0.13, 0.17, long + 0.06, { at: [x, 0.2, 0], paint: '#8b8f94', top: '#dfe3e4' });
      });
      if (drop > 1.2 && n % 2 === 0 && Math.abs(-at[2] - canalAlong(at[0])) > 4) kit.group({ at: [at[0], at[1] - drop, at[2]], turn: [0, turn, 0] }, () => { for (const x of [-1.1, 1.1]) kit.bar([x * 1.6, 0, 0], [x, drop - 0.3, 0], 0.2, { paint: '#8a5a34', square: true }); });
    }
    const middle = line[Math.round((from + to) / 2)];
    laid.push(pieces.add(new THREE.Mesh(kit.build(), paint), middle[0], middle[1], 66, { height: heights[from] }));
  }
  const body = landPaint({ vertexColors: true, bend: 'rigid' });
  const trolley = new THREE.Mesh(trolleyShape(), body);
  const handle = new THREE.Mesh(handleShape(), body);
  handle.position.y = 1.6;
  trolley.add(handle);
  const buffers = shape((kit) => {
    kit.box(3.4, 0.4, 0.4, { at: [0, 0.9, 0], paint: '#efc65a' });
    for (const x of [-1.2, 1.2]) kit.box(0.3, 1.2, 0.3, { at: [x, 0, 0], paint: '#5d6a68' });
    kit.box(0.9, 0.9, 0.12, { at: [0, 1.5, 0], paint: '#fffaf0' });
  });
  for (const [n, away] of [[0, -2.1], [line.length - 1, 2.1]]) {
    const stop = new THREE.Mesh(buffers, body);
    stop.position.set(line[n][0], heights[n], -(line[n][1] + away));
    laid.push(pieces.add(stop, line[n][0], line[n][1] + away, 5));
  }
  const at = { around: line[0][0], along: line[0][1], height: heights[0] };
  const piece = pieces.add(trolley, at.around, at.along, 5, { height: at.height });
  return {
    /** Puts the trolley somewhere on the line; stroke moves its handle. */
    placeTrolley(around, height, along, turn, stroke, isOpen) {
      piece.on = isOpen;
      piece.around = around;
      piece.along = along;
      piece.height = height;
      trolley.userData.baseX = around;
      trolley.position.set(around, height, -along);
      trolley.rotation.y = -turn;
      handle.rotation.x = Math.sin(stroke * 1.6) * 0.32;
    },
    rest: at,
    /** The cowherd was first: rails, sleepers and buffers go, from the valley to the orchard. */
    takeUp(share) {
      laid.forEach((one, n) => { one.on = share <= (n + 0.5) / laid.length; });
    },
  };
}
