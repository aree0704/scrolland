// One way of building per district, so that a roof seen from across the tube tells you whose land it is.
import { shape } from '../models/shape-kit.js';
import { districtById } from './district-list.js';

const PANE = '#41525c';

/** While a shape for the other side of the tube is cut, windows have no frames and doors are left out. */
let isFromAfar = false;

function windows(kit, list, options = {}) {
  for (const [x, y, z, turn = 0, w = 0.9, h = 1.2] of list) {
    if (isFromAfar) {
      kit.group({ at: [x, y, z], turn: [0, turn, 0] }, () => kit.box(w, h, 0.2, { paint: PANE, glow: 1, centred: true }));
      continue;
    }
    kit.group({ at: [x, y, z], turn: [0, turn, 0] }, () => {
      kit.box(w + 0.3, h + 0.3, 0.12, { paint: options.frame ?? '#fbf5e6', centred: true });
      kit.box(w, h, 0.2, { paint: PANE, glow: 1, centred: true });
      kit.box(0.09, h, 0.24, { paint: options.frame ?? '#fbf5e6', centred: true });
    });
  }
}
function door(kit, x, z, paint, h = 2.2) {
  if (isFromAfar) return;
  kit.box(1.5, h + 0.25, 0.14, { at: [x, 0, z], paint: '#fbf5e6' });
  kit.box(1.15, h, 0.26, { at: [x, 0, z], paint });
}
function chimney(kit, x, y, z, h = 2.4, paint = '#b98a66') {
  kit.box(1, h, 1, { at: [x, y, z], paint, foot: 0.15 });
  kit.box(1.3, 0.3, 1.3, { at: [x, y + h, z], paint: '#8a6a50' });
}

const { helter, tierwick, windrow, longspan, inkwell, ringlet, quarters, midmeet } = districtById;

/** Helter: low stone cottages under a hill of turf. */
const helterCottage = () => shape((kit) => {
  kit.box(9, 3, 6.6, { paint: helter.wall, foot: 0.35 });
  kit.gable(6.6 + 1.6, 3.6, 10.4, { at: [0, 2.9, 0], turn: [0, Math.PI / 2, 0], paint: '#6b8a48', top: '#94b460' });
  kit.gable(3.4, 2, 3, { at: [1.8, 2.7, 2.6], paint: '#7d9a52' });
  windows(kit, [[-2.4, 1.7, 3.32], [1.8, 2.9, 4.05, 0, 0.9, 0.9], [4.52, 1.7, 0, Math.PI / 2], [-4.52, 1.7, 0.6, Math.PI / 2]]);
  door(kit, 0.2, 3.32, '#48693d');
  chimney(kit, -3.4, 3.4, 0, 3.4, '#cbbd9d');
});
/** Tierwick: tall, narrow and stepped, like books on a shelf. */
const tierwickHouse = () => shape((kit) => {
  kit.box(5.6, 8.2, 6, { paint: '#e9c9a0', top: '#f3dcb9', foot: 0.3 });
  for (let n = 0; n < 4; n++) for (const z of [-2.8, 2.8]) kit.box(5.9 - n * 1.45, 1.1, 0.7, { at: [0, 8 + n * 1.0, z], paint: '#d98d5f' });
  kit.gable(5.7, 3.7, 5.4, { at: [0, 8.1, 0], paint: tierwick.roof, top: '#d27a4e' });
  windows(kit, [-1.4, 1.4].flatMap((x) => [[x, 3.9, 3.02], [x, 6.5, 3.02], [x, 3.9, -3.02, Math.PI], [x, 6.5, -3.02, Math.PI]]).concat([[2.82, 5.4, 0, Math.PI / 2], [-2.82, 5.4, 0, Math.PI / 2]]));
  door(kit, 0, 3.02, '#8c3f28');
  kit.box(2.6, 0.2, 1.4, { at: [0, 2.6, 3.6], paint: '#d98d5f' });
});
/** Windrow: wide timber barns with deep thatch. */
const windrowBarn = () => shape((kit) => {
  kit.box(12, 4, 8, { paint: windrow.wall, foot: 0.3 });
  for (const x of [-6, -3, 0, 3, 6]) for (const z of [-4.05, 4.05]) kit.box(0.42, 4, 0.2, { at: [x, 0, z], paint: '#7b4f2c' });
  kit.box(12.2, 0.4, 8.3, { at: [0, 3.7, 0], paint: '#7b4f2c' });
  kit.gable(10.6, 5.8, 13.4, { at: [0, 3.7, 0], turn: [0, Math.PI / 2, 0], paint: '#b98a45', top: '#e0b765' });
  kit.box(13.5, 0.5, 0.8, { at: [0, 9.1, 0], paint: '#8a5a34' });
  kit.box(3.4, 3.2, 0.3, { at: [0, 0, 4.1], paint: '#8a5a34' });
  kit.bar([-1.5, 0.3, 4.3], [1.5, 3, 4.3], 0.12, { paint: '#f6ead0', square: true });
  windows(kit, [[-4.4, 2.2, 4.06], [4.4, 2.2, 4.06], [6.06, 2.4, 1.6, Math.PI / 2], [-6.06, 2.4, -1.6, Math.PI / 2]]);
});
/** Longspan: boathouses on posts with round-backed roofs. */
const longspanBoathouse = () => shape((kit) => {
  for (const x of [-2.9, 2.9]) for (const z of [-3.4, 0, 3.4]) kit.pillar(0.24, 0.24, 3.8, { at: [x, -2.4, z], paint: '#7d6a55', sides: 7 });
  kit.box(7, 3.6, 8.4, { at: [0, 1.2, 0], paint: longspan.wall, foot: 0.2 });
  kit.box(7.8, 0.25, 11, { at: [0, 1.05, 0.9], paint: '#a98d6b' });
  const arc = Array.from({ length: 11 }, (_, n) => [Math.cos((n / 10) * Math.PI) * 4.1, Math.sin((n / 10) * Math.PI) * 3]);
  kit.slab(arc, 9.4, { at: [0, 4.7, 0], paint: longspan.roof, top: '#5fa7a8' });
  windows(kit, [[-2, 3, 4.22], [2, 3, 4.22], [0, 6.1, 4.72, 0, 1.2, 1], [3.52, 3, 1.6, Math.PI / 2], [-3.52, 3, -1.6, Math.PI / 2], [3.52, 3, -1.8, Math.PI / 2]]);
  kit.group({ at: [0, 1.2, 0] }, () => door(kit, 0, 4.22, '#26646b'));
});
/** Inkwell: steep slate town houses with a bay over the door. */
const inkwellHouse = () => shape((kit) => {
  kit.box(6.4, 7.2, 7, { paint: '#cfd3cd', top: '#e6e5da', foot: 0.35 });
  kit.gable(7.4, 7.4, 7.8, { at: [0, 7.1, 0], paint: inkwell.roof, top: '#5b7690' });
  kit.box(2.8, 3, 1.4, { at: [0, 3.6, 3.9], paint: '#5b7690' });
  kit.turned([[2.1, 0], [0.1, 1.9]], { at: [0, 6.5, 3.7], paint: inkwell.roof, sides: 4 });
  windows(kit, [[0, 5.1, 4.62, 0, 1.5, 1.7], [-2.2, 2, 3.52], [2.2, 2, 3.52], [0, 9.2, 3.92, 0, 0.9, 1.4], [3.22, 5, 0.4, Math.PI / 2], [-3.22, 5, 0.4, Math.PI / 2], [3.22, 2, -1.6, Math.PI / 2], [-3.22, 2, -1.6, Math.PI / 2]]);
  door(kit, 0, 3.52, '#1f2f44');
  chimney(kit, 2.2, 9.5, -1.8, 4.6, '#8c9298');
});
/** Ringlet: round drying-houses with a leaning cap. */
const ringletKiln = () => shape((kit) => {
  kit.pillar(3.9, 3.7, 5.4, { paint: ringlet.wall, foot: 0.3, sides: 20 });
  kit.turned([[4.3, 0], [3.6, 1.6], [1.2, 6.2], [0.95, 6.8]], { at: [0, 5.2, 0], paint: ringlet.roof, top: '#e6ab62', sides: 20 });
  kit.group({ at: [0, 11.8, 0], turn: [0.2, 0.4, 0] }, () => kit.turned([[1.15, 0], [1.05, 1.5], [0.02, 2.8]], { paint: '#fbf5e6', sides: 12 }));
  kit.box(5.4, 3.4, 5, { at: [3.9, 0, -1.4], paint: ringlet.wall, foot: 0.3 });
  kit.gable(6, 2.7, 6, { at: [4.2, 3.3, -1.4], turn: [0, Math.PI / 2, 0], paint: ringlet.roof, top: '#e6ab62' });
  windows(kit, [[-1.9, 3, 3.4, -0.5], [1.7, 3.4, 3.45, 0.45], [6.62, 1.9, -1.4, Math.PI / 2], [4.4, 1.9, 1.12]]);
  door(kit, 0, 3.86, '#7a4b22');
});
/** Quarters: pale stone lodges under a dome. */
const quartersLodge = () => shape((kit) => {
  kit.box(8, 4.6, 8, { paint: quarters.wall, foot: 0.3 });
  kit.box(8.8, 0.6, 8.8, { at: [0, 4.5, 0], paint: '#c9bd9d' });
  kit.turned([[3.6, 0], [3.5, 1.1], [2.7, 2.6], [1.3, 3.5], [0.02, 3.8]], { at: [0, 5, 0], paint: '#a9a996', top: '#c9c9b4', sides: 20 });
  kit.turned([[0.35, 0], [0.12, 1.6], [0.02, 1.7]], { at: [0, 8.6, 0], paint: '#c79b45', sides: 8 });
  for (const x of [-3.2, -1.3, 1.3, 3.2]) kit.pillar(0.34, 0.3, 4.4, { at: [x, 0, 4.7], paint: '#fbf7ea', sides: 10 });
  kit.box(8.6, 0.7, 1.7, { at: [0, 4.3, 4.6], paint: '#d6cbaa' });
  windows(kit, [[-2.3, 2.3, 4.02], [2.3, 2.3, 4.02], [4.02, 2.3, 1.7, Math.PI / 2], [4.02, 2.3, -1.7, Math.PI / 2], [-4.02, 2.3, 0, Math.PI / 2]]);
  door(kit, 0, 4.02, '#5e6b6b');
});
/** Midmeet: brick sheds with saw-tooth roofs and round windows. */
const midmeetShed = () => shape((kit) => {
  kit.box(10, 4.4, 7.4, { paint: '#b78a7a', top: '#cda18e', foot: 0.3 });
  for (const x of [-3.4, 0, 3.4]) kit.slab([[-1.7, 0], [1.7, 0], [1.7, 0.4], [-1.7, 3]], 7.8, { at: [x, 4.3, 0], paint: midmeet.roof, top: '#9a645b' });
  for (const x of [-3.2, 0, 3.2]) kit.pillar(0.9, 0.9, 0.3, { at: [x, 2.6, 3.72], turn: [Math.PI / 2, 0, 0], paint: '#f1e4d4', sides: 16, centred: true });
  for (const x of [-3.2, 0, 3.2]) kit.pillar(0.68, 0.68, 0.4, { at: [x, 2.6, 3.72], turn: [Math.PI / 2, 0, 0], paint: PANE, glow: 1, sides: 16, centred: true });
  chimney(kit, 4, 4, -2.4, 6, '#8f5b50');
  door(kit, -1.6, 3.72, '#432d2c', 1.9);
});

export const HOUSE_SHAPES = {
  helter: helterCottage, tierwick: tierwickHouse, windrow: windrowBarn, longspan: longspanBoathouse,
  inkwell: inkwellHouse, ringlet: ringletKiln, quarters: quartersLodge, midmeet: midmeetShed,
};

/** The same house with half its faces, for whoever sees it from across the tube. */
export function houseFromAfar(id) {
  isFromAfar = true;
  const plain = HOUSE_SHAPES[id]();
  isFromAfar = false;
  return plain;
}
