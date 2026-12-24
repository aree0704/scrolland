// The slide tower on top of Helter Hill: the end of the spiral road, with one more spiral round it.
import { shape } from '../models/shape-kit.js';

/** A striped tower with a slide wound round it and a pointed hat. */
export function buildHelterTower() {
  const geometry = shape((kit) => {
    for (let n = 0; n < 8; n++) kit.pillar(4.6 - n * 0.16, 4.45 - n * 0.16, 2.3, { at: [0, n * 2.3, 0], paint: n % 2 ? '#f6efd8' : '#4f7d46', sides: 20 });
    kit.pillar(4.9, 4.9, 0.7, { paint: '#d8cba9', sides: 20 });
    kit.pillar(3.4, 4.4, 1, { at: [0, 18.2, 0], paint: '#c8933f', sides: 20 });
    for (let n = 0; n < 10; n++) {
      const turn = (n / 10) * Math.PI * 2;
      kit.pillar(0.13, 0.13, 3.3, { at: [Math.cos(turn) * 3.9, 19.2, Math.sin(turn) * 3.9], paint: '#fffaf0', sides: 5 });
    }
    kit.ring(3.9, 0.14, { at: [0, 20.3, 0], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0' });
    kit.turned([[5, 0], [3.4, 1.6], [1.5, 4.4], [0.1, 6.8]], { at: [0, 22.4, 0], paint: '#4f7d46', top: '#83ab63', sides: 16 });
    kit.ball(0.6, { at: [0, 29.4, 0], paint: '#d9a441' });
    const count = 90;
    for (let n = 0; n < count; n++) {
      const t = n / count;
      const turn = t * Math.PI * 2 * 2.6 + 1;
      const y = 17.4 * (1 - t) + 0.5;
      const r = 5.1 + t * 0.7;
      kit.group({ at: [Math.cos(turn) * r, y, Math.sin(turn) * r], turn: [0, -turn, 0] }, () => {
        kit.box(1.8, 0.2, 1.15, { paint: '#efc65a' });
        kit.box(0.18, 0.75, 1.15, { at: [0.95, 0, 0], paint: '#fffaf0' });
      });
    }
    kit.box(1.4, 2.4, 0.4, { at: [0, 0, 4.6], paint: '#6d472a' });
  });
  return [{ geometry, at: [0, 0, 0], reach: 26 }];
}
