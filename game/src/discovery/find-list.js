// Things hidden on the land: one at the tip of every figure, and one on a spot of each district that only a look up gives away.
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from '../districts/district-list.js';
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
export const FINDS = [
  ...atTips,
  ...PARCELS.map(([district, around, along, what]) => ({ id: `parcel-${district}`, around, along, what, district })),
];
export const DISTRICT_COUNT = DISTRICTS.length;
