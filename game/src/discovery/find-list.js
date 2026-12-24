// Things hidden on the land: one at the tip of every figure, one on a quiet spot of each district, and one afloat over each.
import { AROUND, RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { FIGURES, onTheLand } from './overhead-figures.js';

const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

const atTips = FIGURES.map((figure) => {
  const [around, along] = onTheLand(figure, figure.tip);
  return { id: `tip-${figure.id}`, around: tidy(around), along, what: figure.hides, figure: figure.id };
});

/** In every district one lost parcel, on high or quiet ground away from the roads. */
const PARCELS = [
  ['helter', 1262, 420, 'a lost parcel: wool, seven colours'],
  ['tierwick', 252, 403, 'a lost parcel: chalk, slightly used'],
  ['windrow', 598, 262, 'a lost parcel: a very long loaf'],
  ['longspan', 1010, 640, 'a lost parcel: one left boot'],
  ['inkwell', 222, 1072, 'a lost parcel: blotting paper'],
  ['ringlet', 560, 1068, 'a lost parcel: pear drops'],
  ['quarters', 716, 962, 'a lost parcel: a spare north'],
  ['midmeet', 1190, 1010, 'a lost parcel: spectacles for a mole'],
];

/** Parcels on balloons that got away and stopped where nothing falls: the district below, and metres from the very middle. */
const BALLOONS = [
  ['helter', 1226, 342, 30, 'air mail: a kite with nobody on it'],
  ['longspan', 960, 448, 28, 'air mail: a cloud in a jar'],
  ['tierwick', 330, 536, 30, 'air mail: a brick, very surprised'],
  ['windrow', 640, 640, 28, 'air mail: feathers, no longer needed'],
  ['ringlet', 480, 768, 28, 'air mail: a pie that rose too far'],
  ['inkwell', 150, 896, 30, 'air mail: a full stop looking for its line'],
  // this one hangs an arm's length from the rope between the Quill and the Needle
  ['quarters', 846, 1004, 40, 'air mail: a compass that only says up'],
  ['midmeet', 1118, 1098, 30, 'air mail: a ladder, no ends'],
];

export const FINDS = [
  ...atTips,
  ...BALLOONS.map(([district, around, along, off, what]) => ({ id: `afloat-${district}`, around, along, height: RADIUS - off, what, district, afloat: true })),
  ...PARCELS.map(([district, around, along, what]) => ({ id: `parcel-${district}`, around, along, what, district })),
];
export const ON_THE_GROUND = FINDS.filter((find) => !find.afloat);
export const AFLOAT = FINDS.filter((find) => find.afloat);
