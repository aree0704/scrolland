// The Quill of Inkwell: a pen as tall as a steeple, standing in the bottle it was dipped in.
import { shape } from '../models/shape-kit.js';

const bottle = () => shape((kit) => {
  kit.turned([[19, 0], [20.5, 1.5], [21, 11], [19.5, 15], [12, 18.5], [10.4, 20], [10.4, 25], [12.2, 25.6], [12.2, 28], [9.6, 28.4], [9.4, 24]], { paint: '#22405f', top: '#3f6d92', sides: 28 });
  kit.pillar(9.6, 9.6, 0.5, { at: [0, 25.4, 0], paint: '#0f1c30', sides: 24 });
  // the label, with a drawn drop on it
  for (let n = -5; n <= 5; n++) kit.group({ turn: [0, n * 0.12, 0] }, () => kit.box(2.7, 8.6, 0.5, { at: [0, 3, 20.8], paint: '#f4ecd6' }));
  kit.group({ at: [0, 7, 21.3], turn: [0, 0, 0] }, () => kit.slab([[0, 3.2], [1.5, 0.2], [1.1, -1.5], [0, -2.1], [-1.1, -1.5], [-1.5, 0.2]], 0.5, { paint: '#22405f' }));
  kit.box(5, 7, 3, { at: [0, 0, -19.6], paint: '#f4ecd6' });
  kit.box(3, 5, 3.4, { at: [0, 0, -19.8], paint: '#122238' });
});

/** The feather leans a little; its vane is cut in ragged barbs on both sides of the shaft. */
const feather = () => shape((kit) => {
  kit.bar([0, 14, 0], [0, 102, 0], 1.5, { end: 0.4, paint: '#f7efd9', top: '#fffaf0', sides: 10 });
  kit.turned([[0.1, 0], [1.9, 6], [2.2, 9], [1.4, 12]], { at: [0, 8, 0], paint: '#c8933f', top: '#f0c566', sides: 10 });
  const barbs = 34;
  for (let n = 0; n < barbs; n++) {
    const t = n / (barbs - 1);
    const y = 38 + t * 58;
    for (const side of [-1, 1]) {
      const wide = (side < 0 ? 15 : 10) * Math.pow(Math.sin(Math.min(1, t * 1.02 + 0.08) * Math.PI * 0.94), 0.62) + 1.4;
      const ragged = 1 - ((n * (side > 0 ? 7 : 11)) % 5) * 0.045 - (n === 11 && side < 0 ? 0.4 : 0) - (n === 21 && side > 0 ? 0.35 : 0);
      const blue = t < 0.16 || t > 0.8;
      kit.slab([[0, -1.3], [side * wide * ragged, 2.7 + wide * 0.34], [side * wide * ragged * 0.92, 4.7 + wide * 0.36], [0, 1.6]], 0.7 + (1 - t) * 0.5, { at: [0, y, 0], paint: blue ? '#5f86a6' : '#eef2ee', top: blue ? '#89abc2' : '#ffffff' });
    }
  }
  // the crow's nest near the tip
  kit.pillar(2.4, 4.6, 2, { at: [0, 86, 0], paint: '#8a5a34', sides: 16 });
  kit.ring(4.6, 0.25, { at: [0, 89.6, 0], turn: [Math.PI / 2, 0, 0], paint: '#d9a441' });
  for (let n = 0; n < 10; n++) kit.pillar(0.13, 0.13, 1.6, { at: [Math.cos(n * 0.63) * 4.6, 88, Math.sin(n * 0.63) * 4.6], paint: '#d9a441', sides: 5 });
});

export function buildTheQuill() {
  return [
    { geometry: bottle(), at: [0, 0, 0], reach: 34 },
    { geometry: feather(), at: [0, 0, 0], reach: 66 },
  ];
}
