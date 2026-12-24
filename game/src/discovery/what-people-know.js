// Who can be asked, and what there is to tell: the woods that are pictures from the far side, the parcels that were lost and the balloons that got away.
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from '../districts/district-list.js';
import { STALLS } from '../districts/where-the-markets-stand.js';
import { DOORS } from '../letters/where-the-doors-face.js';
import { FINDS } from './find-list.js';
import { FIGURES } from './overhead-figures.js';

/** Everyone who stands still long enough to be asked. */
export const PEOPLE = [
  ...DOORS.map(({ id, people, around, along }) => ({ id: `door-${id}`, kind: people, knows: 'wood', around, along })),
  ...STALLS.map(({ around, along, district }, n) => ({ id: `stall-${n}`, kind: DISTRICTS[district].people, knows: 'parcel', around, along })),
];

/** The district a place belongs to, for saying where to look. */
export const districtOf = (place) => DISTRICTS.reduce((best, one) => (gap(one, place) < gap(best, place) ? one : best));
const gap = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** Everything that can be told, with the name of the district it lies in. */
export const THINGS_TO_TELL = [
  ...FIGURES.map(({ id, around, along }) => ({ id, kind: 'wood', around, along })),
  ...FINDS.filter((find) => !find.figure).map(({ id, around, along, afloat }) => ({ id, kind: afloat ? 'balloon' : 'parcel', around, along })),
].map((thing) => ({ ...thing, where: districtOf(thing).name }));

/** A wood can be read only from well across the tube; of a parcel anybody may have heard. */
export function canSee(person, thing) {
  if (thing.kind !== 'wood') return true;
  if (thing.where === districtOf(person).name) return false;
  const turn = wayRound(person.around, thing.around) / RADIUS;
  const metres = Math.hypot(2 * RADIUS * Math.sin(Math.abs(turn) / 2), person.along - thing.along);
  return metres > 210 && metres < 640;
}
