// What you only see from the street: courses of tiles, shutters, window boxes, doorsteps, lamps and ivy, one set per district.
import { shape } from '../models/shape-kit.js';

/** Courses across both slopes of a gable: w wide, h high, d long, sitting at y. across: the ridge runs from side to side. */
function courses(kit, { w, h, d, y, x = 0, z = 0, across = false, rows = 6, paint }) {
  kit.group({ at: [x, y, z], turn: [0, across ? Math.PI / 2 : 0, 0] }, () => {
    const slope = Math.atan2(h, w / 2);
    for (let n = 0; n < rows; n++) {
      const t = (n + 0.35) / rows;
      for (const side of [-1, 1]) kit.box(0.34, 0.09, d + 0.12, { at: [side * (w / 2) * (1 - t), h * t + 0.02, 0], turn: [0, 0, -side * slope], paint: n % 2 ? paint[0] : paint[1], centred: true });
    }
  });
}

/** Rings of tiles round a turned roof, given as [radius, height]. */
function rings(kit, list, paint) {
  list.forEach(([r, y], n) => kit.ring(r, 0.075, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], paint: paint[n % 2], sides: 24, tubeSides: 5 }));
}

function shutters(kit, spots, paint, h = 1.3, gap = 0.88) {
  for (const [x, y, z] of spots) for (const side of [-1, 1]) {
    kit.box(0.46, h, 0.09, { at: [x + side * gap, y, z + 0.02], paint, centred: true });
    for (const up of [-0.28, 0.28]) kit.box(0.3, 0.07, 0.13, { at: [x + side * gap, y + up * h, z + 0.02], paint: '#fbf5e6', centred: true });
  }
}

/** A box of flowers under a window. */
function flowers(kit, spots, colors, w = 1.3) {
  for (const [x, y, z] of spots) {
    kit.box(w, 0.26, 0.36, { at: [x, y - 0.98, z + 0.24], paint: '#8a5a34' });
    for (let n = 0; n < 4; n++) {
      const at = [x - w * 0.38 + n * w * 0.25, y - 0.64 + (n % 2) * 0.07, z + 0.27];
      kit.ball(0.2, { at, paint: '#5d8a3a', sides: 5, rows: 3 });
      kit.ball(0.14, { at: [at[0], at[1] + 0.14, at[2] + 0.06], paint: colors[n % colors.length], sides: 5, rows: 3 });
    }
  }
}

function step(kit, x, z, w = 2) {
  kit.box(w, 0.22, 1.1, { at: [x, -0.02, z + 0.5], paint: '#d9cfb4' });
  kit.box(w * 0.75, 0.2, 0.6, { at: [x, 0.2, z + 0.3], paint: '#e6ddc4' });
}

/** A lamp by the door and a brass letter slot in it. */
function lamp(kit, x, y, z) {
  kit.bar([x, y + 0.35, z], [x, y + 0.35, z + 0.42], 0.035, { paint: '#2b2a33', sides: 5 });
  kit.pillar(0.1, 0.15, 0.32, { at: [x, y - 0.05, z + 0.42], paint: '#ffdf8e', glow: 1, sides: 6 });
  kit.pillar(0.2, 0.03, 0.16, { at: [x, y + 0.27, z + 0.42], paint: '#2b2a33', sides: 6 });
}
const slot = (kit, x, y, z) => kit.box(0.5, 0.12, 0.06, { at: [x, y, z], paint: '#d9a441', centred: true });

/** Ivy that climbs a corner. */
function ivy(kit, x, z, high, seed) {
  for (let n = 0; n < 11; n++) {
    const up = (n / 11) * high;
    const wide = 0.75 * (1 - n / 15);
    kit.ball(0.36 + ((n * seed) % 3) * 0.07, { at: [x + Math.sin(n * seed) * wide, up + 0.2, z], scale: [1, 1, 0.42], paint: '#4c7a3a', top: '#7fa852', sides: 7, rows: 5 });
  }
}

const TRIMS = {
  helter(kit) {
    courses(kit, { w: 8.2, h: 3.6, d: 10.4, y: 2.9, across: true, paint: ['#68873f', '#94b362'] });
    shutters(kit, [[-2.4, 1.7, 3.36]], '#48693d');
    flowers(kit, [[-2.4, 1.7, 3.34]], ['#f3f0e2', '#f2c14e']);
    step(kit, 0.2, 3.3);
    lamp(kit, 1.35, 2, 3.36);
    slot(kit, 0.2, 1.1, 3.47);
    ivy(kit, 3.9, 3.4, 2.7, 5);
    for (let n = 0; n < 7; n++) kit.box(0.7, 0.34, 0.1, { at: [-4.1 + n * 1.35, 0.5 + (n % 3) * 0.75, 3.36], paint: n % 2 ? '#cdbf9f' : '#b9ab8b', centred: true });
  },
  tierwick(kit) {
    courses(kit, { w: 5.7, h: 3.7, d: 4.7, y: 8.1, paint: ['#a34e2f', '#e08a5c'] });
    shutters(kit, [[-1.4, 3.9, 3.04], [1.4, 3.9, 3.04]], '#8c3f28', 1.3, 0.72);
    flowers(kit, [[-1.4, 6.5, 3.02], [1.4, 6.5, 3.02]], ['#fff6dc', '#f2a93b']);
    step(kit, 0, 3);
    lamp(kit, 1.15, 2, 3.06);
    slot(kit, 0, 1.1, 3.17);
    for (let n = 0; n < 8; n++) for (const x of [-2.72, 2.72]) kit.box(n % 2 ? 0.5 : 0.8, 0.5, 0.12, { at: [x - Math.sign(x) * (n % 2 ? 0 : 0.13), 0.5 + n, 3.03], paint: '#d98d5f', centred: true });
  },
  windrow(kit) {
    courses(kit, { w: 10.6, h: 5.8, d: 13.4, y: 3.7, across: true, rows: 7, paint: ['#b08343', '#dab36c'] });
    shutters(kit, [[-4.4, 2.2, 4.1], [4.4, 2.2, 4.1]], '#2d6196');
    flowers(kit, [[-4.4, 2.2, 4.08], [4.4, 2.2, 4.08]], ['#fff6dc', '#5a8fd0']);
    lamp(kit, 2.2, 2.7, 4.1);
    slot(kit, 0.9, 1.2, 4.27);
    // sacks and a rake left by the door
    for (const [x, s] of [[-2.5, 1], [-3.2, 0.8]]) kit.ball(0.55 * s, { at: [x, 0.5 * s, 4.7], scale: [1, 1.15, 0.8], paint: '#c9b083', top: '#efe0b8', sides: 9, rows: 7 });
    kit.bar([2.6, 0, 4.8], [2.9, 2.4, 4.2], 0.05, { paint: '#8a5a34', sides: 5 });
  },
  longspan(kit) {
    for (let n = 0; n < 7; n++) {
      const turn = ((n + 0.5) / 7) * Math.PI;
      kit.box(0.4, 0.1, 9.5, { at: [Math.cos(turn) * 4.12, 4.7 + Math.sin(turn) * 3.02, 0], turn: [0, 0, turn - Math.PI / 2], paint: n % 2 ? '#256f78' : '#74bcbb', centred: true });
    }
    shutters(kit, [[-2, 3, 4.24], [2, 3, 4.24]], '#f3d69a', 1.3, 0.72);
    lamp(kit, 0.95, 3.3, 4.26);
    slot(kit, 0, 2.3, 4.37);
    for (let n = 0; n < 6; n++) kit.pillar(0.07, 0.07, 1, { at: [-3.7 + n * 1.48, 1.3, 6.2], paint: '#fbf5e6', sides: 5 });
    kit.box(7.6, 0.12, 0.14, { at: [0, 2.2, 6.2], paint: '#fbf5e6' });
    // a life ring and a net of floats
    kit.ring(0.5, 0.15, { at: [-3.75, 3, 2.6], turn: [0, Math.PI / 2, 0], paint: '#fbf5e6', sides: 14 });
    for (let n = 0; n < 5; n++) kit.ball(0.2, { at: [3.75, 2.2 + (n % 3) * 0.36, 2 + n * 0.3], paint: n % 2 ? '#f2a93b' : '#fbf5e6', sides: 7, rows: 5 });
  },
  inkwell(kit) {
    courses(kit, { w: 7.4, h: 7.4, d: 7.8, y: 7.1, rows: 9, paint: ['#33475c', '#6f8aa3'] });
    shutters(kit, [[-2.2, 2, 3.54], [2.2, 2, 3.54]], '#2f4d6d', 1.4, 0.7);
    flowers(kit, [[-2.2, 2, 3.52], [2.2, 2, 3.52]], ['#eef2ee', '#89abc2'], 1.1);
    step(kit, 0, 3.5);
    lamp(kit, 0.98, 2, 3.56);
    slot(kit, 0, 1.1, 3.67);
    for (const y of [3.5, 7]) kit.box(6.9, 0.22, 7.4, { at: [0, y, 0], paint: '#8c9298' });
    ivy(kit, -2.9, 3.6, 4.6, 7);
  },
  ringlet(kit) {
    rings(kit, [[4.2, 5.7], [3.85, 6.4], [3.4, 7.3], [2.85, 8.3], [2.3, 9.3], [1.75, 10.3]], ['#b9672f', '#f0bd78']);
    courses(kit, { w: 6, h: 2.7, d: 6, y: 3.3, x: 4.2, z: -1.4, across: true, rows: 4, paint: ['#b9672f', '#f0bd78'] });
    flowers(kit, [[4.4, 1.9, 1.12]], ['#fff6dc', '#f2c14e']);
    step(kit, 0, 3.8);
    lamp(kit, 1.05, 2, 3.75);
    slot(kit, 0, 1.1, 4.02);
    kit.ring(3.95, 0.1, { at: [0, 4.2, 0], turn: [Math.PI / 2, 0, 0], paint: '#c98a4a', sides: 24, tubeSides: 5 });
    // crates of pears waiting for the press
    for (const [x, y, z] of [[2.5, 0, 3.4], [3.5, 0, 3.1], [2.9, 0.7, 3.25]]) {
      kit.box(0.9, 0.6, 0.7, { at: [x, y, z], paint: '#a9793f' });
      for (let n = 0; n < 4; n++) kit.ball(0.17, { at: [x - 0.27 + n * 0.18, y + 0.64, z + (n % 2) * 0.2 - 0.1], paint: '#d8c24a', sides: 6, rows: 5 });
    }
  },
  quarters(kit) {
    rings(kit, [[3.56, 5.7], [3.2, 6.7], [2.45, 7.75], [1.45, 8.4]], ['#8d8d7a', '#e0dfc8']);
    shutters(kit, [[-2.3, 2.3, 4.04], [2.3, 2.3, 4.04]], '#5e6b6b', 1.3, 0.72);
    step(kit, 0, 4.9, 8.4);
    lamp(kit, 0.98, 2.1, 4.06);
    slot(kit, 0, 1.1, 4.17);
    // the compass rose over the porch
    kit.pillar(0.62, 0.62, 0.12, { at: [0, 4.98, 5.5], turn: [Math.PI / 2, 0, 0], paint: '#fbf7ea', centred: true, sides: 16 });
    for (let n = 0; n < 4; n++) kit.group({ at: [0, 4.98, 5.58], turn: [0, 0, (n * Math.PI) / 2] }, () => kit.slab([[-0.12, 0], [0.12, 0], [0, 0.52]], 0.06, { paint: n ? '#5e6b6b' : '#c79b45' }));
    for (const x of [-3.7, 3.7]) {
      kit.pillar(0.42, 0.55, 0.8, { at: [x, 0, 6], paint: '#d6cbaa', sides: 10 });
      kit.ball(0.62, { at: [x, 1.25, 6], paint: '#55803f', top: '#8fb26a', sides: 9, rows: 7 });
    }
  },
  midmeet(kit) {
    for (const y of [1, 1.9, 2.8, 3.7]) kit.box(10.06, 0.07, 7.46, { at: [0, y, 0], paint: '#d8b5a4' });
    kit.box(10.3, 0.3, 7.7, { at: [0, 4.2, 0], paint: '#f1e4d4' });
    step(kit, -1.6, 3.7);
    lamp(kit, -0.55, 2, 3.76);
    slot(kit, -1.6, 1, 3.87);
    for (const x of [-5.02, 5.02]) for (const z of [-1.8, 1.8]) kit.box(0.1, 1.5, 1.2, { at: [x, 2.4, z], paint: '#41525c', glow: 1, centred: true });
    // coils and a barrow for the rail
    kit.ring(0.55, 0.14, { at: [3.6, 0.6, 4.1], turn: [0.3, 0, 0], paint: '#c9a868', sides: 14 });
    kit.box(1.5, 0.6, 0.9, { at: [1.9, 0.5, 4.6], paint: '#8f5b50', foot: 0.2 });
    kit.pillar(0.34, 0.34, 0.1, { at: [1.1, 0.34, 4.6], turn: [Math.PI / 2, 0, 0], paint: '#432d2c', centred: true, sides: 12 });
  },
};

/** The trimmings of one district's house, fitted to the shape in house-shapes.js. */
export const houseTrims = (id) => shape((kit) => TRIMS[id](kit));
