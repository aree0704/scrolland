// The heads of the letter carriers: the hare you play and the goose you race, both in a round postal cap.
import { shape } from '../models/shape-kit.js';

/** A round cap with a band, a badge and a short peak. */
export function postalCap(kit, at, size, cloth, band) {
  kit.group({ at, scale: size, turn: [-0.08, 0, 0] }, () => {
    kit.pillar(0.98, 1.0, 0.34, { paint: cloth, sides: 28 });
    kit.pillar(1.03, 1.05, 0.2, { at: [0, 0.03, 0], paint: band, sides: 28 });
    kit.turned([[1.0, 0], [1.2, 0.12], [1.18, 0.26], [0.9, 0.4], [0.02, 0.46]], { at: [0, 0.32, 0], paint: cloth, top: cloth, sides: 28 });
    kit.ball(0.15, { at: [0, 0.2, -1.05], scale: [1, 1.2, 0.5], paint: '#f0c04a' });
    kit.ball(1, { at: [0, 0.05, -0.62], scale: [0.86, 0.07, 0.72], paint: '#1c2233' });
  });
}

function eye(kit, side, at, r, turn = 0.35, round = 0.55) {
  kit.group({ at: [side * at[0], at[1], at[2]], turn: [0, side * -turn, 0] }, () => {
    kit.ball(r, { scale: [round, 1.12, 1], paint: '#ffffff' });
    kit.ball(r * 0.68, { at: [side * r * 0.3, 0.02, -r * 0.2], scale: [0.5, 1.12, 1], paint: '#1b1a22' });
    kit.ball(r * 0.24, { at: [side * r * 0.62, r * 0.42, -r * 0.36], paint: '#ffffff', sides: 8, rows: 6 });
  });
}

/** The hare: white fur, big eyes at the sides, buck teeth and a soft muzzle. Looks towards minus z. */
export const hareHead = () => shape((kit) => {
  const fur = '#fbf3e2';
  kit.ball(0.36, { scale: [0.95, 1, 1.08], paint: '#efe2c8', top: fur, sides: 28, rows: 20 });
  kit.ball(0.2, { at: [0, -0.1, -0.3], scale: [1.05, 0.82, 1.05], paint: '#fffaf0', sides: 18 });
  for (const side of [-1, 1]) {
    kit.ball(0.17, { at: [side * 0.2, -0.1, -0.16], scale: [0.95, 0.95, 1.1], paint: '#fff6e6', sides: 16 });
    kit.ball(0.055, { at: [side * 0.3, -0.1, -0.22], scale: [0.4, 0.8, 1], paint: '#f0a894' });
    // round and set a little forward: an eye is seen from the front as well as from behind the shoulder
    eye(kit, side, [0.232, 0.022, -0.25], 0.138, -0.45, 0.72);
    kit.box(0.05, 0.028, 0.15, { at: [side * 0.31, 0.21, -0.18], turn: [0.25, side * -0.4, 0], paint: '#a98b68', centred: true });
    for (const y of [-0.08, -0.12, -0.16]) kit.bar([side * 0.13, y, -0.44], [side * 0.4, y + (y + 0.12) * 1.2, -0.42], 0.006, { paint: '#8a7558', sides: 4 });
  }
  kit.ball(0.055, { at: [0, -0.03, -0.505], scale: [1.25, 0.8, 0.7], paint: '#e07a6c' });
  // it smiles: the open mouth lies below the muzzle, behind the two teeth
  kit.ball(0.1, { at: [0, -0.215, -0.4], scale: [1.35, 0.72, 0.72], paint: '#8e3230', sides: 14 });
  kit.box(0.1, 0.085, 0.03, { at: [0, -0.212, -0.475], paint: '#ffffff', centred: true });
  kit.ball(0.12, { at: [0, -0.27, -0.2], scale: [1.4, 0.8, 1.2], paint: '#fffaf0' });
  postalCap(kit, [0, 0.2, 0.02], 0.31, '#24406e', '#d9281e');
});

/** One ear, standing on its root at the origin; it is bent and swung by the wind in play. */
export const hareEar = (part) => shape((kit) => {
  const outline = part === 'low'
    ? [[0.045, 0], [0.09, 0.12], [0.112, 0.34], [0.108, 0.42]]
    : [[0.108, 0], [0.1, 0.12], [0.07, 0.3], [0.002, 0.42]];
  kit.turned(outline, { scale: [1, 1, 0.5], paint: '#f4e7cc', top: part === 'low' ? '#f7ecd6' : '#8f6d4b', sides: 14 });
  kit.turned(outline.map(([r, y]) => [r * 0.66, y * 0.96 + 0.01]), { at: [0, 0, -0.026], scale: [1, 1, 0.42], paint: '#f2b2a0', top: part === 'low' ? '#f2b2a0' : '#d99684', sides: 12 });
});

/** The goose: long neck, orange bill, and the calm of someone who has done this for years. */
export const gooseHead = () => shape((kit) => {
  kit.tube([[0, -0.42, 0.1], [0, -0.1, 0.06], [0, 0.24, -0.02], [0, 0.55, -0.1]], 0.135, { paint: '#f4f0e6', top: '#ffffff', sides: 14, steps: 20 });
  kit.ball(0.21, { at: [0, 0.62, -0.17], scale: [0.9, 0.95, 1.2], paint: '#ffffff', sides: 20 });
  kit.turned([[0.12, 0], [0.13, 0.05], [0.085, 0.24], [0.05, 0.34], [0.002, 0.38]], { at: [0, 0.58, -0.36], turn: [-Math.PI / 2 - 0.06, 0, 0], scale: [1.1, 1, 0.72], paint: '#ef8a24', top: '#f6a63e', sides: 16 });
  for (const side of [-1, 1]) eye(kit, side, [0.16, 0.68, -0.25], 0.088, 0.4);
  postalCap(kit, [0, 0.79, -0.11], 0.2, '#f3c23c', '#1f6c69');
});
