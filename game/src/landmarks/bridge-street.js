// Bridge Street in Longspan: a street of houses standing on a bridge, with two towers and a drawbridge between them.
import { roadById } from '../roads/road-curves.js';
import { shape } from '../models/shape-kit.js';

const STONE = '#e2d7b8';
const TEAL = '#2f7f88';
const MIDDLE = 958;

/** The height of the street at some metres to the right of the middle. */
export function streetHeight(x) {
  const road = roadById['bridge-street'];
  const n = Math.max(0, Math.min(road.line.length - 1.001, ((MIDDLE + x - road.line[0][0]) / (road.line.at(-1)[0] - road.line[0][0])) * (road.line.length - 1)));
  const i = Math.floor(n);
  return road.heights[i] + (road.heights[i + 1] - road.heights[i]) * (n - i);
}
/** The part of the street that is the drawbridge: metres either side of the middle. */
export const LEAF = 15;

function streetSide(side) {
  return shape((kit) => {
    const tints = ['#f6e7c8', '#a9d3c8', '#f3d69a', '#e9b99a', '#cfe0d8', '#f0ead6'];
    for (let x = LEAF; x < 92; x += 4) {
      const y = streetHeight(side * (x + 2));
      const slope = Math.atan2(streetHeight(side * (x + 4)) - streetHeight(side * x), 4 * side);
      // the last few metres are only as wide as the street, for the shore roads turn off beside them
      kit.box(4.2, 1.6, x < 86 ? 21 : 8.8, { at: [side * (x + 2), y - 1.75, 0], turn: [0, 0, side > 0 ? slope : slope + Math.PI], paint: STONE });
      kit.box(4.3, 0.25, 8.6, { at: [side * (x + 2), y - 0.16, 0], turn: [0, 0, side > 0 ? slope : slope + Math.PI], paint: '#f4e9cb' });
    }
    for (const x of [18, 38, 58, 76]) {
      const y = streetHeight(side * x);
      kit.box(5, y + 6, 22.4, { at: [side * x, -7.4, 0], paint: '#cfc29d', top: STONE, foot: 0.4 });
      kit.group({ at: [side * x, -7.4, 0] }, () => { for (const z of [-12.6, 12.6]) kit.pillar(2.6, 2.6, y + 3, { at: [0, 0, z], paint: '#cfc29d', top: STONE, foot: 0.4, sides: 10 }); });
      if (x > 70) continue;
      const arc = [[-7.6, 0]];
      for (let n = 0; n <= 10; n++) arc.push([Math.cos(Math.PI - (n / 10) * Math.PI) * 7.6, Math.sin((n / 10) * Math.PI) * 7.6]);
      arc.push([7.6, 0], [10, 0], [10, 10.4], [-10, 10.4], [-10, 0]);
      // the arch keeps under the street at its lower end too, where the ramp begins
      const under = Math.min(streetHeight(side * (x + 10)) - 12, streetHeight(side * (x + 20)) - 11.1);
      kit.slab(arc, 20.6, { at: [side * (x + 10), under, 0], paint: '#d6c9a5' });
    }
    let n = 0;
    for (let x = 28; x < 78; x += 7.2) {
      for (const z of [-7.6, 7.6]) {
        n++;
        const y = streetHeight(side * x) - 0.3;
        const h = 7 + ((n * 37) % 5);
        const front = z > 0 ? Math.PI : 0;
        kit.group({ at: [side * x, y, z], turn: [0, front, 0] }, () => {
          // on the ramps the street falls away under one end of a house: a stone footing goes down to it
          kit.box(6.9, 1.6, 5.8, { at: [0, -1.5, 0], paint: STONE });
          kit.box(6.6, h, 5.6, { paint: tints[(n * 5 + (side > 0 ? 2 : 0)) % tints.length], foot: 0.2 });
          kit.gable(7.2, 3.6 + (n % 3), 6.4, { at: [0, h, 0], paint: TEAL, top: '#5fb0b0' });
          for (const wx of [-1.7, 1.7]) for (const wy of [2.9, 5.4]) for (const wz of [2.85, -2.85]) kit.box(1.1, 1.4, 0.2, { at: [wx, wy, wz], paint: '#41525c', glow: 1 });
          kit.box(1.3, 2.3, 0.2, { at: [0, 0.1, 2.85], paint: '#26646b' });
          // an awning of five strips, with its edge hanging down, that leaves the street free
          for (let strip = -2; strip <= 2; strip++) {
            const paint = strip % 2 ? '#fffaf0' : n % 2 ? '#efc65a' : TEAL;
            kit.box(0.82, 0.1, 1.15, { at: [strip * 0.82, 2.75, 3.3], turn: [0.5, 0, 0], paint });
            kit.box(0.82, 0.3, 0.06, { at: [strip * 0.82, 2.26, 3.8], paint });
          }
          kit.box(1, 2.6, 1, { at: [2, h + 1.6, 0], paint: '#c98a6a' });
        });
      }
    }
  });
}

/** The opening in a gate tower: half its width, where the arch springs from, and the height of the street in it. */
const GATE = { half: 4.25, spring: 19.7, street: 14.3 };

/** The foot of a gate tower with the street running through it under a round arch. */
function gateway(kit) {
  const arch = (r, turns = 12) => Array.from({ length: turns + 1 }, (_, n) => [-Math.cos((n / turns) * Math.PI) * r, GATE.spring + Math.sin((n / turns) * Math.PI) * r]);
  const across = { turn: [0, Math.PI / 2, 0] };
  kit.slab([[-GATE.half, -6], ...arch(GATE.half), [GATE.half, -6], [12, -6], [12, 28], [-12, 28], [-12, -6]], 15, { ...across, paint: '#eadfc2' });
  // under the street the tower is solid
  kit.box(14.6, GATE.street + 4, GATE.half * 2 + 0.4, { at: [0, -6, 0], paint: '#cfc29d' });
  for (const x of [-7.6, 7.6]) {
    const ring = [[-GATE.half - 1.2, GATE.street - 0.4], ...arch(GATE.half + 1.2), [GATE.half + 1.2, GATE.street - 0.4], [GATE.half, GATE.street - 0.4], ...arch(GATE.half).reverse(), [-GATE.half, GATE.street - 0.4]];
    kit.slab(ring, 0.7, { ...across, at: [x, 0, 0], paint: '#c9b98e' });
    kit.box(0.9, 2.3, 1.5, { at: [x, GATE.spring + GATE.half - 0.5, 0], paint: '#fbf4e2' });
  }
  // the grating is drawn up into the arch, only its points hang out
  for (let z = -3.6; z <= 3.7; z += 1.2) {
    const low = GATE.spring + Math.sqrt(GATE.half ** 2 - z * z) - 1.5;
    kit.box(0.24, 2, 0.24, { at: [3.4, low, z], paint: '#41525c' });
    kit.turned([[0.02, -0.5], [0.2, 0]], { at: [3.4, low, z], paint: '#41525c', sides: 4 });
  }
  // a lantern on either side lights the way through
  for (const x of [-3.2, 3.2]) for (const side of [-1, 1]) {
    kit.box(0.5, 0.9, 0.5, { at: [x, 17.6, side * (GATE.half - 0.45)], paint: '#ffd98a', glow: 1 });
    kit.box(0.7, 0.16, 0.8, { at: [x, 18.5, side * (GATE.half - 0.35)], paint: '#41525c' });
  }
}

const gateTower = () => shape((kit) => {
  gateway(kit);
  kit.box(15, 28, 24, { paint: '#eadfc2', top: '#fbf4e2', at: [0, 28, 0] });
  for (const y of [28, 42, 54]) kit.box(16.4, 1.1, 25.4, { at: [0, y, 0], paint: '#c9b98e' });
  for (const y of [31, 45]) for (const z of [-7, 0, 7]) for (const x of [-7.6, 7.6]) kit.box(0.4, 7, 3, { at: [x, y, z], paint: '#41525c', glow: 1 });
  for (const y of [31, 45]) for (const x of [-3.6, 3.6]) for (const z of [-12.1, 12.1]) kit.box(2.8, 7, 0.4, { at: [x, y, z], paint: '#41525c', glow: 1 });
  kit.pillar(4.2, 4.2, 0.8, { at: [0, 50.5, 12.1], turn: [Math.PI / 2, 0, 0], paint: '#fffaf0', centred: true, sides: 24 });
  for (const x of [-7, 7]) for (const z of [-11.6, 11.6]) kit.turned([[1.7, 0], [1.7, 8], [2.2, 8.4], [0.1, 15]], { at: [x, 56, z], paint: '#cfe0d8', top: TEAL, sides: 10 });
  kit.turned([[10.4, 0], [8.8, 2], [3, 16], [0.1, 25]], { at: [0, 56, 0], turn: [0, Math.PI / 4, 0], scale: [0.95, 1, 1.42], paint: TEAL, top: '#66b7b6', sides: 4, flat: true });
  kit.turned([[0.3, 0], [0.9, 1.2], [0.05, 6]], { at: [0, 80, 0], paint: '#d9a441', sides: 8 });
});

const highWalk = () => shape((kit) => {
  for (let x = -20; x < 20; x += 4) {
    kit.box(4.05, 1, 7, { at: [x + 2, 62.6, 0], paint: STONE });
    for (const z of [-3.4, 3.4]) kit.box(4.05, 1.2, 0.3, { at: [x + 2, 63.6, z], paint: TEAL });
    for (const z of [-3.4, 3.4]) kit.bar([x, 62.6, z], [x + 4, 56, z], 0.2, { paint: '#c8933f', square: true });
  }
});

/** One half of the drawbridge, hinged at x 0 and reaching towards the middle. */
const leaf = (side) => shape((kit) => {
  kit.box(LEAF, 0.8, 9, { at: [(-side * LEAF) / 2, -0.7, 0], paint: '#a8713f' });
  for (let n = 0; n < 7; n++) kit.box(1.8, 0.14, 8.7, { at: [-side * (1.2 + n * 2.1), 0.08, 0], paint: n % 2 ? '#c48a52' : '#b87f49' });
  for (const z of [-4.6, 4.6]) kit.box(LEAF, 1.1, 0.35, { at: [(-side * LEAF) / 2, 0, z], paint: '#fffaf0' });
});

/** The street bends with the land; towers and leaves stay straight. */
export function buildBridgeStreet() {
  const tower = gateTower();
  return [
    { geometry: streetSide(1), at: [0, 0, 0], reach: 110, bend: 'land' },
    { geometry: streetSide(-1), at: [0, 0, 0], reach: 110, bend: 'land' },
    { geometry: tower, at: [22, 0, 0], reach: 50 },
    { geometry: tower, at: [-22, 0, 0], reach: 50 },
    { geometry: highWalk(), at: [0, 0, 0], reach: 40, bend: 'land' },
    { geometry: leaf(1), at: [LEAF, streetHeight(LEAF), 0], reach: 22, leaf: 1 },
    { geometry: leaf(-1), at: [-LEAF, streetHeight(-LEAF), 0], reach: 22, leaf: -1 },
  ];
}
