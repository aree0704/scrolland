// The great timber crane on the back rim of the quarry: it lifted every stone of Tierwick up from the floor.
import { shape } from '../models/shape-kit.js';

const BEAM = '#7a4c2b';

/** A braced tower, a long jib over the town, and a stone block hanging from it. */
export function buildTierwickCrane() {
  const frame = shape((kit) => {
    kit.box(15, 1.6, 15, { at: [0, -0.8, 0], paint: '#d9a878' });
    // the pier below it: the front of the slab stands over the end of Crane Street, ten metres down
    for (let n = 0; n < 4; n++) kit.box(14 + n * 0.2, 2.6, 14 + n * 0.1, { at: [0, -3.4 - n * 2.6, 0], paint: n % 2 ? '#c48f62' : '#d09c6e', top: '#e4bd92' });
    const leg = (x, z) => kit.bar([x * 6, 0, z * 6], [x * 2.6, 33, z * 2.6], 0.62, { paint: BEAM, square: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) leg(x, z);
    for (let n = 0; n < 5; n++) {
      const y = n * 6.4;
      const w = 6 - (3.4 * y) / 33;
      const v = 6 - (3.4 * (y + 6.4)) / 33;
      for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
        kit.bar([p[0] * w, y, p[1] * w], [q[0] * v, y + 6.4, q[1] * v], 0.3, { paint: '#a2693f', square: true });
        kit.bar([p[0] * v, y + 6.4, p[1] * v], [q[0] * v, y + 6.4, q[1] * v], 0.34, { paint: BEAM, square: true });
      }
    }
    kit.box(9.4, 0.8, 9.4, { at: [0, 30.4, 0], paint: '#c98a5a' });
    for (const x of [-4.5, 4.5]) kit.box(0.2, 1.1, 9.2, { at: [x, 31.2, 0], paint: '#ecd3b0' });
    kit.box(5, 5, 5, { at: [0, 34, 0], paint: '#e9c9a0', foot: 0.2 });
    kit.gable(6.4, 3.4, 6, { at: [0, 39, 0], paint: '#b65a38', top: '#d27a4e' });
    kit.box(2, 1.6, 0.3, { at: [0, 35.6, 2.6], paint: '#3f4f58', glow: 1 });
  });
  const jib = shape((kit) => {
    for (const x of [-1.1, 1.1]) {
      kit.bar([x, 0, 8], [x * 0.5, 12, -44], 0.42, { paint: BEAM, square: true });
      kit.bar([x, 4, 6], [x * 0.5, 13, -44], 0.3, { paint: '#a2693f', square: true });
    }
    for (let n = 0; n < 12; n++) {
      const t = n / 12;
      kit.bar([-1, t * 12, 8 - t * 52], [1, 4 + t * 9, 8 - (t + 0.06) * 52], 0.18, { paint: '#a2693f', square: true });
    }
    kit.pillar(2.6, 2.6, 0.7, { at: [0, 13, -43], turn: [0, 0, Math.PI / 2], paint: '#c8933f', centred: true });
    kit.bar([0, 12, -44], [0, -22, -44], 0.12, { paint: '#4a3a2c' });
    kit.box(5, 4, 5, { at: [0, -27, -44], paint: '#e4b98c', top: '#f0cfa6' });
    kit.box(7, 4, 6, { at: [0, -3, 11], paint: '#8f8a80', foot: 0.2 });
  });
  return [
    { geometry: frame, at: [0, 0, 0], reach: 44 },
    { geometry: jib, at: [0, 42, 0], reach: 56, turns: { axis: 'y', speed: 0.05, swing: 0.7, rest: Math.PI } },
  ];
}
