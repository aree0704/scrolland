// One head for each kind of folk: ram, badger, hare, otter, magpie, pig, heron and mole. All look towards minus z.

function eyes(kit, x, y, z, r, turn = 0.4) {
  for (const side of [-1, 1]) {
    kit.group({ at: [side * x, y, z], turn: [0, side * -turn, 0] }, () => {
      kit.ball(r, { scale: [0.7, 1.1, 0.9], paint: '#ffffff', sides: 10, rows: 8 });
      kit.ball(r * 0.62, { at: [side * r * 0.1, 0, -r * 0.5], scale: [0.8, 1.1, 0.7], paint: '#1b1a22', sides: 8, rows: 6 });
    });
  }
}

function ears(kit, x, y, z, r, paint, inner) {
  for (const side of [-1, 1]) {
    kit.ball(r, { at: [side * x, y, z], scale: [1, 1, 0.5], paint, sides: 10, rows: 8 });
    kit.ball(r * 0.6, { at: [side * x, y, z - r * 0.3], scale: [1, 1, 0.4], paint: inner, sides: 8, rows: 6 });
  }
}

export const FOLK_HEADS = {
  ram(kit) {
    kit.ball(0.34, { paint: '#e8dcc2', top: '#fff8e8', scale: [1, 0.95, 1] });
    kit.ball(0.2, { at: [0, -0.08, -0.3], scale: [0.9, 0.95, 1.3], paint: '#5b4a42', sides: 12 });
    kit.ball(0.2, { at: [0, 0.26, -0.06], paint: '#ffffff', scale: [1.3, 0.8, 1.1], sides: 10 });
    for (const side of [-1, 1]) {
      const curl = Array.from({ length: 9 }, (_, n) => [side * (0.3 + n * 0.022), 0.14 + Math.cos(n * 0.72) * 0.2, 0.06 - Math.sin(n * 0.72) * 0.2]);
      kit.tube(curl, 0.085, { paint: '#c79a52', top: '#e8c581', sides: 8, steps: 22 });
    }
    eyes(kit, 0.19, 0.08, -0.26, 0.085);
  },
  badger(kit) {
    kit.ball(0.34, { paint: '#f6f1e4', scale: [1.05, 0.95, 1.05] });
    for (const side of [-1, 1]) kit.ball(0.2, { at: [side * 0.17, 0.06, -0.13], scale: [0.62, 1.25, 1.35], paint: '#2b2a30', sides: 12 });
    kit.ball(0.17, { at: [0, -0.1, -0.33], scale: [0.9, 0.8, 1.35], paint: '#fffaf0', sides: 12 });
    kit.ball(0.065, { at: [0, -0.05, -0.56], paint: '#1b1a22', sides: 8, rows: 6 });
    ears(kit, 0.26, 0.29, 0.02, 0.1, '#2b2a30', '#f6f1e4');
    eyes(kit, 0.19, 0.08, -0.34, 0.07);
  },
  hare(kit) {
    kit.ball(0.33, { paint: '#d9b98c', top: '#ecd2a8' });
    kit.ball(0.18, { at: [0, -0.1, -0.28], paint: '#fff6e6', sides: 12 });
    kit.ball(0.05, { at: [0, -0.03, -0.45], paint: '#d9776a', sides: 8, rows: 6 });
    for (const side of [-1, 1]) {
      kit.pill(0.085, 0.5, { at: [side * 0.13, 0.58, 0.04], turn: [0.1, 0, side * -0.14], scale: [1, 1, 0.55], paint: '#d9b98c', top: '#8f6d4b' });
      kit.pill(0.05, 0.42, { at: [side * 0.13, 0.58, 0.0], turn: [0.1, 0, side * -0.14], scale: [1, 1, 0.5], paint: '#f2b2a0' });
    }
    eyes(kit, 0.24, 0.07, -0.18, 0.095, 0.6);
  },
  otter(kit) {
    kit.ball(0.33, { paint: '#7a5336', top: '#976a45', scale: [1.05, 0.88, 1.05] });
    kit.ball(0.2, { at: [0, -0.1, -0.25], scale: [1.25, 0.75, 1], paint: '#f0dfc0', sides: 12 });
    kit.ball(0.07, { at: [0, -0.01, -0.45], scale: [1.4, 0.9, 0.7], paint: '#2a2024', sides: 8, rows: 6 });
    ears(kit, 0.27, 0.2, 0.02, 0.085, '#7a5336', '#c79a6e');
    eyes(kit, 0.17, 0.1, -0.27, 0.075);
  },
  magpie(kit) {
    kit.ball(0.31, { paint: '#1f2836', top: '#2c3a50', scale: [0.95, 1, 1.05] });
    kit.turned([[0.12, 0], [0.1, 0.12], [0.05, 0.32], [0.002, 0.42]], { at: [0, -0.02, -0.26], turn: [-Math.PI / 2 - 0.1, 0, 0], paint: '#f0a42e', top: '#ffc658', sides: 12 });
    kit.ball(0.2, { at: [0, -0.24, -0.05], scale: [1.2, 0.7, 1.1], paint: '#ffffff', sides: 12 });
    eyes(kit, 0.2, 0.09, -0.21, 0.09, 0.55);
  },
  pig(kit) {
    kit.ball(0.35, { paint: '#eba99a', top: '#f8c6b6', scale: [1.05, 0.95, 1] });
    kit.pillar(0.15, 0.13, 0.16, { at: [0, -0.06, -0.38], turn: [Math.PI / 2, 0, 0], paint: '#e08f82', centred: true, sides: 14 });
    for (const x of [-0.05, 0.05]) kit.ball(0.028, { at: [x, -0.05, -0.465], paint: '#7a3a34', sides: 6, rows: 5 });
    for (const side of [-1, 1]) kit.slab([[-0.13, 0], [0.13, 0], [0.02, 0.26]], 0.05, { at: [side * 0.21, 0.24, -0.06], turn: [-0.5, 0, side * -0.3], paint: '#e59a8c' });
    eyes(kit, 0.17, 0.1, -0.29, 0.08);
  },
  heron(kit) {
    kit.tube([[0, -0.4, 0.04], [0, -0.1, 0.1], [0, 0.2, 0.02], [0, 0.42, -0.06]], 0.11, { paint: '#c9d3da', top: '#eef3f5', sides: 12, steps: 14 });
    kit.ball(0.2, { at: [0, 0.52, -0.12], scale: [0.85, 0.85, 1.25], paint: '#eef3f5', sides: 14 });
    kit.turned([[0.075, 0], [0.06, 0.2], [0.002, 0.62]], { at: [0, 0.5, -0.3], turn: [-Math.PI / 2 - 0.08, 0, 0], paint: '#e9a23a', top: '#f3c063', sides: 10 });
    kit.slab([[0, 0.05], [0.5, -0.1], [0, -0.06]], 0.05, { at: [0, 0.62, -0.02], turn: [0, -Math.PI / 2, 0], paint: '#33465c' });
    eyes(kit, 0.14, 0.57, -0.2, 0.065, 0.5);
  },
  mole(kit) {
    kit.ball(0.35, { paint: '#4a4048', top: '#645762', scale: [1.05, 0.95, 1.05] });
    kit.turned([[0.17, 0], [0.12, 0.14], [0.04, 0.24], [0.002, 0.26]], { at: [0, -0.06, -0.26], turn: [-Math.PI / 2, 0, 0], paint: '#6d5f68', sides: 12 });
    kit.ball(0.085, { at: [0, -0.04, -0.53], paint: '#f0a2a0', sides: 10, rows: 8 });
    for (const side of [-1, 1]) {
      kit.ring(0.105, 0.022, { at: [side * 0.14, 0.1, -0.33], turn: [0, side * -0.3, 0], paint: '#e2ae45', sides: 16, tubeSides: 5 });
      kit.ball(0.05, { at: [side * 0.14, 0.1, -0.33], paint: '#1b1a22', sides: 8, rows: 6 });
    }
  },
};
