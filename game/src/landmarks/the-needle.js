// The Needle of Quarters: a compass needle on end in the middle of a stone compass, pointing at the land overhead.
import { shape } from '../models/shape-kit.js';

/** Half slate, half brass, with a ring balcony near the point. */
export function buildTheNeedle() {
  const geometry = shape((kit) => {
    kit.pillar(12, 11, 1.4, { paint: '#cdbf9f', sides: 32 });
    kit.pillar(8.6, 7.6, 1.6, { at: [0, 1.4, 0], paint: '#e9e1ca', sides: 32 });
    kit.ball(5, { at: [0, 5.4, 0], paint: '#b9853a', top: '#f0c566' });
    const blade = (x, z, tip, from, paint, top) => {
      const a = [x, 0, 0];
      const b = [0, 0, z];
      return kit.group({ at: [0, from, 0] }, () => {
        for (const [p, q] of [[a, b], [b, [-a[0], 0, 0]], [[-a[0], 0, 0], [0, 0, -b[2]]], [[0, 0, -b[2]], a]]) tri(kit, p, q, [0, tip, 0], paint, top);
      });
    };
    blade(6.4, 3.4, 60, 42, '#c8933f', '#f3cf78');
    kit.group({ at: [0, 42, 0], turn: [Math.PI, 0, 0] }, () => { for (const [p, q] of [[[6.4, 0, 0], [0, 0, 3.4]], [[0, 0, 3.4], [-6.4, 0, 0]], [[-6.4, 0, 0], [0, 0, -3.4]], [[0, 0, -3.4], [6.4, 0, 0]]]) tri(kit, p, q, [0, 38, 0], '#5f7687', '#33465c'); });
    kit.pillar(3.2, 3.2, 8.4, { at: [0, 42, 0], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0', centred: true, sides: 24 });
    kit.pillar(1.7, 1.7, 9, { at: [0, 42, 0], turn: [Math.PI / 2, 0, 0], paint: '#b9853a', centred: true, sides: 20 });
    kit.pillar(1.4, 5, 1.6, { at: [0, 90.4, 0], paint: '#e9e1ca', sides: 24 });
    kit.ring(4.9, 0.22, { at: [0, 93.4, 0], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0' });
    for (let n = 0; n < 12; n++) kit.pillar(0.14, 0.14, 1.5, { at: [Math.cos(n * 0.5236) * 4.9, 92, Math.sin(n * 0.5236) * 4.9], paint: '#fffaf0', sides: 5 });
    for (let n = 0; n < 4; n++) {
      // between the four winds, where no road comes in
      const turn = (n * Math.PI) / 2 + Math.PI / 4;
      kit.group({ at: [Math.sin(turn) * 71, 0, Math.cos(turn) * 71], turn: [0, turn, 0] }, () => {
        kit.box(5, 7, 5, { paint: '#e9e1ca', foot: 0.25 });
        kit.turned([[3.6, 0], [0.1, 6]], { at: [0, 7, 0], turn: [0, Math.PI / 4, 0], paint: n === 2 ? '#c8933f' : '#5f7687', sides: 4, flat: true });
      });
    }
  });
  return [{ geometry, at: [0, 0, 0], reach: 80 }];
}

function tri(kit, a, b, c, paint, top) {
  const inside = [(a[0] + b[0] + c[0]) / 3, 0, (a[2] + b[2] + c[2]) / 3];
  kit.slabFace([a, b, c], inside, { paint, top });
}
