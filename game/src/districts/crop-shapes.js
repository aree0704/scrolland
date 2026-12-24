// The plants that stand in the fields close by: corn, kale, vines, flax, pumpkins and sheaves, a few faces each.
import { shape } from '../models/shape-kit.js';

const round = (n, r) => [Math.cos(n * 2.4) * r, Math.sin(n * 2.4) * r];

/** One narrow blade from the ground to a leaning tip. */
function blade(kit, x, z, lean, high, wide, turn, paint, top) {
  const [s, c] = [Math.sin(turn) * wide, Math.cos(turn) * wide];
  kit.slabFace([[x - c, 0, z - s], [x + c, 0, z + s], [x + Math.cos(turn * 3) * lean, high, z + Math.sin(turn * 3) * lean]], [-s, 0.4, c], { paint, top });
}

/** Five painted leaves in a rosette, bent outwards. */
function rosette(kit, count, reach, high, wide, paint, top) {
  for (let n = 0; n < count; n++) {
    const [x, z] = round(n, 1);
    const at = (out, up, side) => [x * out - z * side, up, z * out + x * side];
    kit.slabFace([at(0.05, 0.04, 0), at(reach * 0.6, high, wide), at(reach * 0.6, high, -wide)], [-x * 0.4, 1, -z * 0.4], { paint, top });
    kit.slabFace([at(reach, high * 0.72, 0), at(reach * 0.6, high, wide), at(reach * 0.6, high, -wide)], [x * 0.4, 1, z * 0.4], { paint: top, top });
  }
}

export const CROP_SHAPES = {
  corn: () => shape((kit) => {
    for (let n = 0; n < 7; n++) {
      const [x, z] = round(n, 0.1 + n * 0.045);
      const high = 0.74 + (n % 4) * 0.08;
      blade(kit, x, z, 0.12, high, 0.035, n * 1.9, '#86804a', '#e8dcb0');
      kit.pillar(0.025, 0.07, 0.15, { at: [x * 1.3, high - 0.14, z * 1.3], turn: [z * 0.8, 0, -x * 0.8], paint: '#f6e8bc', top: '#ffffff', sides: 4, open: true });
      kit.pillar(0.07, 0.004, 0.2, { at: [x * 1.36, high + 0.01, z * 1.36], turn: [z * 0.8, 0, -x * 0.8], paint: '#fff6d8', top: '#ffffff', sides: 4, open: true });
    }
  }),
  kale: () => shape((kit) => {
    rosette(kit, 9, 0.62, 0.3, 0.2, '#7d9a74', '#e4f2d2');
    kit.ball(0.24, { at: [0, 0.2, 0], scale: [1, 0.9, 1], paint: '#a9c498', top: '#ffffff', sides: 8, rows: 6 });
  }),
  vine: () => shape((kit) => {
    kit.pillar(0.05, 0.045, 1.65, { paint: '#8a6a4a', top: '#c0a07a', sides: 5 });
    for (const [x, y, r] of [[0, 1.22, 0.42], [0.38, 0.95, 0.34], [-0.4, 1.0, 0.33], [0.05, 0.72, 0.34]]) kit.ball(r, { at: [x, y, 0], scale: [1.15, 0.85, 0.75], paint: '#8f9c72', top: '#ffffff', sides: 10, rows: 7 });
    for (const [x, y, z] of [[0.24, 0.68, 0.27], [-0.3, 0.74, 0.25], [0.3, 0.7, -0.26], [-0.12, 0.62, -0.28]]) kit.turned([[0, 0], [0.09, 0.14], [0.08, 0.24], [0, 0.28]], { at: [x, y - 0.1, z], paint: '#5a3a52', top: '#8a5266', sides: 6 });
  }),
  flax: () => shape((kit) => {
    for (let n = 0; n < 8; n++) {
      const [x, z] = round(n, 0.08 + n * 0.045);
      const high = 0.5 + (n % 3) * 0.1;
      blade(kit, x, z, 0.03, high, 0.03, n * 1.7, '#3f6b3a', '#6b9a52');
      kit.pillar(0.02, 0.1, 0.08, { at: [x, high - 0.02, z], paint: '#9fc4f0', top: '#ffffff', sides: 5, open: true });
    }
  }),
  pumpkin: () => shape((kit) => {
    rosette(kit, 6, 0.75, 0.34, 0.26, '#4f7a34', '#8fb85a');
    for (const [x, z, r] of [[0.42, 0.2, 0.3], [-0.36, -0.22, 0.24]]) {
      for (let n = 0; n < 6; n++) kit.ball(r * 0.62, { at: [x + Math.cos(n * 1.047) * r * 0.45, r * 0.62, z + Math.sin(n * 1.047) * r * 0.45], scale: [1, 1.05, 1], paint: '#d9791f', top: '#ffb54a', sides: 6, rows: 5 });
      kit.pillar(0.05, 0.03, 0.16, { at: [x, r * 1.15, z], paint: '#5d7a34', sides: 5 });
    }
  }),
  sheaf: () => shape((kit) => {
    for (const [x, z, lean] of [[-0.42, 0, -0.2], [0.42, 0, 0.2], [0, 0.4, 0]]) {
      kit.turned([[0.4, 0], [0.24, 0.5], [0.17, 0.72], [0.36, 1.12], [0.2, 1.3], [0, 1.26]], { at: [x, 0, z], turn: [z ? 0.2 : 0, 0, lean], paint: '#b07a2a', top: '#e3b85e', sides: 9, flat: true });
      kit.turned([[0.2, 0.66], [0.215, 0.72], [0.2, 0.78]], { at: [x, 0, z], turn: [z ? 0.2 : 0, 0, lean], paint: '#8a5a2c', sides: 9 });
    }
  }),
};
