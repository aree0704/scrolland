// The Pear of Ringlet: the cider house, built in the shape of what it presses, in the middle of its orchard rings.
import { shape } from '../models/shape-kit.js';

const OUTLINE = [[0.2, 6], [9, 6.4], [17, 10], [21.5, 18], [22, 27], [18.6, 37], [13.4, 46], [10.6, 54], [9.6, 61], [7.6, 66], [3.4, 68.4], [0.2, 68.8]];
const radiusAt = (y) => {
  for (let n = 1; n < OUTLINE.length; n++) {
    const [r0, y0] = OUTLINE[n - 1];
    const [r1, y1] = OUTLINE[n];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 1;
};

/** A great pear on brass feet, with rings of round windows, a stalk to climb out by and one leaf. */
export function buildThePear() {
  const geometry = shape((kit) => {
    kit.pillar(17, 15, 2, { paint: '#e9d9b4', foot: 0.3, sides: 28 });
    for (let n = 0; n < 8; n++) {
      const turn = (n / 8) * Math.PI * 2 + Math.PI / 8;
      kit.bar([Math.cos(turn) * 15, 1, Math.sin(turn) * 15], [Math.cos(turn) * 14, 11, Math.sin(turn) * 14], 1, { paint: '#b9853a', end: 1.6 });
    }
    kit.pillar(6, 6, 8, { at: [0, 1, 0], paint: '#f3e2c4', sides: 20, foot: 0.3 });
    kit.box(3.4, 5, 2, { at: [0, 1.6, 5.6], paint: '#7a4b22' });
    kit.turned(OUTLINE, { paint: '#a5bf45', top: '#f0d667', sides: 40 });
    // a blush on the sunny side
    kit.ball(9, { at: [-14.6, 26, 7], scale: [0.72, 1.3, 0.9], paint: '#dba24e', top: '#e8b95c' });
    for (const [y, count] of [[17, 14], [26, 14], [35, 12], [45, 9], [54, 7], [61, 6]]) {
      const r = radiusAt(y);
      for (let n = 0; n < count; n++) {
        const turn = (n / count) * Math.PI * 2 + y;
        const slope = Math.atan2(radiusAt(y + 1) - radiusAt(y - 1), 2);
        kit.group({ at: [Math.sin(turn) * r, y, Math.cos(turn) * r], turn: [slope, turn, 0] }, () => {
          kit.pillar(1.75, 1.75, 0.7, { turn: [Math.PI / 2, 0, 0], paint: '#fffaf0', centred: true, sides: 14 });
          kit.pillar(1.25, 1.25, 1, { turn: [Math.PI / 2, 0, 0], paint: '#41525c', glow: 1, centred: true, sides: 14 });
        });
      }
    }
    kit.ring(22.3, 0.55, { at: [0, 22, 0], turn: [Math.PI / 2, 0, 0], paint: '#c8933f', sides: 48 });
    kit.ring(11.6, 0.4, { at: [0, 51, 0], turn: [Math.PI / 2, 0, 0], paint: '#c8933f', sides: 36 });
    // the platform and stalk
    kit.pillar(4, 5.4, 1.4, { at: [0, 67.6, 0], paint: '#8a5a34', sides: 20 });
    kit.ring(5.3, 0.2, { at: [0, 70.4, 0], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0' });
    for (let n = 0; n < 12; n++) kit.pillar(0.13, 0.13, 1.5, { at: [Math.cos(n * 0.5236) * 5.3, 69, Math.sin(n * 0.5236) * 5.3], paint: '#fffaf0', sides: 5 });
    kit.tube([[0, 68, 0], [0.6, 74, 0], [2.4, 80, 0.4], [5.6, 84, 0.6]], 1.1, { paint: '#6d4a2b', top: '#8c6238' });
    const leaf = [];
    for (let n = 0; n <= 12; n++) leaf.push([n * 1.6, Math.sin((n / 12) * Math.PI) * 4.4]);
    for (let n = 11; n > 0; n--) leaf.push([n * 1.6, -Math.sin((n / 12) * Math.PI) * 3.4]);
    kit.group({ at: [1.6, 77, 0.4], turn: [0.3, 0.3, -0.2] }, () => {
      kit.slab(leaf, 0.5, { paint: '#5d8a3a', top: '#8fbb55' });
      kit.box(18, 0.3, 0.8, { at: [9, 0, 0], paint: '#cfe08e' });
    });
    // the still, whose chimney warms the air
    kit.pillar(3.4, 3, 9, { at: [27, 0, -9], paint: '#c98a4a', foot: 0.3, sides: 14 });
    kit.pillar(1.5, 1.1, 14, { at: [27, 9, -9], paint: '#b9853a', sides: 12 });
  });
  return [{ geometry, at: [0, 0, 0], reach: 58 }];
}
