// The Great Mill of Windrow: a windmill as big as a cathedral, with canvas sails that never quite stop.
import { shape } from '../models/shape-kit.js';

const WINDOW = '#3f4f58';

const tower = () => shape((kit) => {
  kit.pillar(24, 21, 9, { paint: '#c9b083', top: '#dcc698', foot: 0.3, sides: 12, flat: true });
  kit.pillar(21.6, 21.6, 1.2, { at: [0, 9, 0], paint: '#8a5a34', sides: 12 });
  kit.pillar(17, 13.6, 31, { at: [0, 9, 0], paint: '#f7edd6', top: '#fff8e8', foot: 0.22, sides: 12, flat: true });
  kit.pillar(13.4, 10.4, 22, { at: [0, 41, 0], paint: '#f7edd6', top: '#fff8e8', sides: 12, flat: true });
  for (const [y, r] of [[18, 16.3], [30, 15], [50, 12.5], [60, 11.1]]) kit.pillar(r + 0.5, r + 0.3, 1.1, { at: [0, y, 0], paint: '#c8933f', sides: 12 });
  // the gallery you can stand on
  kit.pillar(16, 20, 2.6, { at: [0, 38, 0], paint: '#8a5a34', sides: 24 });
  kit.pillar(20.4, 20.4, 0.7, { at: [0, 40.5, 0], paint: '#b27a48', sides: 24 });
  for (let n = 0; n < 24; n++) {
    const turn = (n / 24) * Math.PI * 2;
    kit.pillar(0.22, 0.22, 2.2, { at: [Math.cos(turn) * 19.8, 41, Math.sin(turn) * 19.8], paint: '#f7edd6', sides: 5 });
  }
  kit.ring(19.8, 0.24, { at: [0, 43.2, 0], turn: [Math.PI / 2, 0, 0], paint: '#f7edd6', sides: 36 });
  for (let n = 0; n < 6; n++) {
    const turn = (n / 6) * Math.PI * 2 + Math.PI / 6;
    for (const [y, r, h] of [[14, 16.6, 4.6], [25, 15.5, 4], [47, 12.8, 3.4], [56, 11.6, 3]]) {
      kit.group({ at: [Math.sin(turn) * (r - 0.5), y, Math.cos(turn) * (r - 0.5)], turn: [0, turn, 0] }, () => {
        kit.box(2.8, h + 0.8, 1.4, { paint: '#c8933f' });
        kit.box(1.9, h, 1.7, { at: [0, 0.4, 0], paint: WINDOW, glow: 1 });
      });
    }
  }
  kit.box(6.4, 8.4, 3, { at: [0, 0, 22.4], paint: '#8a5a34' });
  kit.box(4.6, 7, 3.3, { at: [0, 0, 22.6], paint: '#4f3420' });
  // the cap, like an upturned boat
  kit.turned([[12.4, 0], [12.2, 2.4], [10.6, 7.4], [7.2, 12], [3.2, 14.8], [0.1, 15.6]], { at: [0, 63, 0], scale: [1, 1, 1.22], paint: '#1f4a7a', top: '#3b7ab4', sides: 20 });
  kit.pillar(12.9, 12.9, 1.4, { at: [0, 62, 0], scale: [1, 1, 1.2], paint: '#f7edd6', sides: 20 });
  kit.pillar(2.4, 1.9, 9, { at: [0, 69, 15], turn: [Math.PI / 2, 0, 0], paint: '#5d3f26', centred: true });
  kit.turned([[0.5, 0], [0.9, 1.4], [0.1, 6]], { at: [0, 78, 0], paint: '#d9a441', sides: 8 });
  // the tail wheel behind
  kit.ring(5, 0.4, { at: [0, 71, -17], turn: [0, Math.PI / 2, 0], paint: '#f7edd6' });
  for (let n = 0; n < 8; n++) kit.group({ at: [0, 71, -17], turn: [(n * Math.PI) / 4, 0, 0] }, () => kit.box(0.4, 4.8, 1.5, { paint: '#f0dcae' }));
});

/** Four sails round a hub, facing +z. Each is a lattice with canvas on one side. */
const sails = () => shape((kit) => {
  kit.ball(3, { paint: '#d9a441', scale: [1, 1, 0.8] });
  for (let n = 0; n < 4; n++) {
    kit.group({ turn: [0, 0, (n * Math.PI) / 2 + 0.4] }, () => {
      kit.box(1.3, 45, 1, { paint: '#6d472a' });
      for (let y = 8; y <= 44; y += 4) kit.box(9.6, 0.42, 0.42, { at: [4.3, y, 0], paint: '#6d472a' });
      for (const x of [4.6, 9]) kit.box(0.42, 37, 0.42, { at: [x, 7.6, 0], paint: '#6d472a' });
      kit.group({ at: [4.9, 7.8, 0.3], turn: [0, 0.16, 0] }, () => {
        for (let y = 0; y < 36; y += 9) kit.box(8.6, 9.1, 0.25, { at: [0, y, 0], paint: (y / 9) % 2 ? '#24578c' : '#fffdf6' });
        for (let y = 4.5; y < 36; y += 9) kit.box(8.7, 0.35, 0.4, { at: [0, y, 0], paint: '#c9a868' });
      });
      // the leading boards on the other side of the arm
      kit.box(2.6, 36.4, 0.3, { at: [-2.1, 7.8, 0.2], paint: '#fffdf6' });
    });
  }
});

/** Returns the parts of the mill; the sails turn about their hub. */
export function buildGreatMill() {
  return [
    { geometry: tower(), at: [0, 0, 0], reach: 80 },
    { geometry: sails(), at: [0, 69, 21], reach: 54, turns: { axis: 'z', speed: -0.32 } },
  ];
}
