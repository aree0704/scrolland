// Tells which district a place on the land belongs to; borders wander a little, like real ones.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { layeredNoise } from '../world/smooth-noise.js';
import { DISTRICTS } from './district-list.js';

/** The district index at a place, and how deep inside it that place is (0 on the border). */
export function districtAt(around, along) {
  const push = layeredNoise(around, along, 9, 2, 71) * 34;
  const pull = layeredNoise(around, along, 9, 2, 133) * 34;
  let best = 0;
  let first = Infinity;
  let second = Infinity;
  for (let i = 0; i < DISTRICTS.length; i++) {
    const district = DISTRICTS[i];
    const x = wayRound(district.around, around + push);
    const y = (along + pull - district.along) * 0.72;
    const distance = Math.hypot(x, y);
    if (distance < first) {
      second = first;
      first = distance;
      best = i;
    } else if (distance < second) second = distance;
  }
  return { index: best, inside: (second - first) / 2 };
}

/** The district a place belongs to, as its full entry in the list. */
export const districtOf = (around, along) => DISTRICTS[districtAt(around, along).index];
