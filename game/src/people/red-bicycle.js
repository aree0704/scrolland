// The red post bicycle: frame, wheels, pedals and the letter bag on its rack. Ahead is minus z; the wheels stand on y 0.
import { shape } from '../models/shape-kit.js';

export const BIKE = { wheel: 0.45, back: 0.66, front: -0.68, crank: [0, 0.44, 0.06], seat: [0, 1.02, 0.36], bars: [0, 1.2, -0.42], crankLong: 0.19 };
const BRASS = '#e2ae45';

export const frame = (red = '#e0261c') => shape((kit) => {
  const { back, front, wheel, crank, seat, bars } = BIKE;
  const head = [0, 1.02, -0.44];
  const tube = (a, b, r = 0.042) => kit.bar(a, b, r, { paint: red, sides: 10 });
  tube(crank, [0, 0.94, 0.33]);
  tube(crank, [0, 0.82, -0.49], 0.048);
  tube([0, 0.86, 0.3], head, 0.04);
  for (const x of [-0.07, 0.07]) {
    tube([x, wheel, back], [x * 0.6, 0.44, 0.1], 0.024);
    tube([x, wheel, back], [x * 0.4, 0.88, 0.32], 0.022);
  }
  kit.bar([0, 0.94, 0.33], seat, 0.024, { paint: '#d8d4c8' });
  kit.ball(0.15, { at: [0, 1.05, 0.4], scale: [0.95, 0.4, 1.25], paint: '#7a4826', top: '#a5673a' });
  // mudguard and rack behind
  kit.ring(wheel + 0.055, 0.045, { at: [0, wheel, back], turn: [0, Math.PI / 2, 0], paint: red, arc: Math.PI * 0.92, tubeSides: 6, scale: [1, 1, 1.5] });
  kit.box(0.34, 0.035, 0.52, { at: [0, 0.99, 0.72], paint: BRASS });
  for (const x of [-0.15, 0.15]) kit.bar([x, wheel, back], [x, 0.99, 0.86], 0.014, { paint: BRASS });
  kit.box(0.14, 0.1, 0.05, { at: [0, 0.78, 1.17], paint: '#ffd84a' });
  kit.bar(head, bars, 0.03, { paint: '#d8d4c8' });
});

/** Fork, bars, bell, lamp and the front basket: everything that turns with the front wheel. Its origin is the head tube. */
export const steering = (red = '#e0261c') => shape((kit) => {
  const wheelAt = [0, BIKE.wheel - 1.02, BIKE.front + 0.44];
  for (const x of [-0.075, 0.075]) kit.bar([x, wheelAt[1], wheelAt[2]], [x * 0.7, -0.04, -0.06], 0.026, { paint: red });
  kit.box(0.2, 0.06, 0.1, { at: [0, -0.06, -0.06], paint: red });
  kit.tube([[-0.42, 0.13, 0.13], [-0.4, 0.17, -0.02], [-0.2, 0.18, -0.09], [0.2, 0.18, -0.09], [0.4, 0.17, -0.02], [0.42, 0.13, 0.13]], 0.022, { paint: '#ded9cc' });
  for (const x of [-0.42, 0.42]) kit.pill(0.036, 0.14, { at: [x, 0.13, 0.15], turn: [Math.PI / 2, 0, 0], paint: '#7a4826' });
  kit.ball(0.06, { at: [0.2, 0.24, -0.07], scale: [1, 0.7, 1], paint: BRASS });
  kit.pillar(0.07, 0.1, 0.14, { at: [0, 0.02, -0.18], turn: [-Math.PI / 2, 0, 0], paint: BRASS });
  kit.ball(0.088, { at: [0, 0.02, -0.31], scale: [1, 1, 0.5], paint: '#fff6cf', glow: 0.6 });
  kit.ring(BIKE.wheel + 0.055, 0.04, { at: wheelAt, turn: [0, Math.PI / 2, 0], paint: red, arc: Math.PI * 0.6, tubeSides: 6, scale: [1, 1, 1.5] });
});

export const wheel = () => shape((kit) => {
  kit.ring(BIKE.wheel - 0.05, 0.05, { turn: [0, Math.PI / 2, 0], paint: '#2c2a2e', sides: 36, tubeSides: 10 });
  kit.ring(BIKE.wheel - 0.1, 0.02, { turn: [0, Math.PI / 2, 0], paint: '#f1e6cc', sides: 36, tubeSides: 6 });
  kit.pillar(0.05, 0.05, 0.14, { turn: [0, 0, Math.PI / 2], paint: BRASS, centred: true });
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    kit.bar([0, 0, 0], [0, Math.cos(a) * (BIKE.wheel - 0.1), Math.sin(a) * (BIKE.wheel - 0.1)], 0.007, { paint: '#e9e2d0', sides: 4 });
  }
});

export const crank = () => shape((kit) => {
  kit.pillar(0.12, 0.12, 0.03, { at: [0.07, 0, 0], turn: [0, 0, Math.PI / 2], paint: BRASS, centred: true, sides: 20 });
  for (const side of [-1, 1]) {
    kit.bar([side * 0.09, 0, 0], [side * 0.11, side * BIKE.crankLong, 0], 0.018, { paint: '#d8d4c8', square: true });
    kit.box(0.12, 0.03, 0.1, { at: [side * 0.17, side * BIKE.crankLong, 0], paint: '#2c2a2e', centred: true });
  }
});

/** The big leather bag behind the saddle, too full to close. */
export const satchel = () => shape((kit) => {
  kit.group({ at: [0, 0.98, 0.84], scale: 0.74 }, () => {
    kit.box(0.66, 0.42, 0.46, { paint: '#8c5429', top: '#b87440', foot: 0.2 });
    kit.pillar(0.23, 0.23, 0.66, { at: [0, 0.42, 0], turn: [0, 0, Math.PI / 2], paint: '#b87440', centred: true, sides: 18 });
    kit.box(0.68, 0.3, 0.05, { at: [0, 0.2, 0.235], paint: '#a4642f' });
    for (const x of [-0.2, 0.2]) {
      kit.box(0.07, 0.44, 0.06, { at: [x, 0.05, 0.25], paint: '#5e3416' });
      kit.box(0.1, 0.08, 0.08, { at: [x, 0.18, 0.26], paint: BRASS });
    }
    kit.pillar(0.1, 0.1, 0.03, { at: [0, 0.31, 0.27], turn: [Math.PI / 2, 0, 0], paint: '#f7edd6', centred: true, sides: 18 });
    const letters = [[-0.24, 0.5, 0.02, 0.3, -0.2], [-0.08, 0.56, -0.05, -0.15, 0.12], [0.1, 0.54, 0.05, 0.2, 0.25], [0.24, 0.5, -0.04, -0.3, -0.1], [0.02, 0.52, 0.13, 0.05, -0.3], [-0.16, 0.5, 0.13, -0.2, 0.3]];
    letters.forEach(([x, y, z, turn, lean], n) => {
      kit.group({ at: [x, y, z], turn: [-0.2, turn, lean] }, () => {
        kit.box(0.3, 0.21, 0.014, { paint: n % 3 === 1 ? '#f2dcb0' : '#fffaf0' });
        kit.box(0.05, 0.05, 0.02, { at: [0.1, 0.13, 0], paint: ['#d9281e', '#2f7f88', '#efc65a'][n % 3] });
      });
    });
  });
});
