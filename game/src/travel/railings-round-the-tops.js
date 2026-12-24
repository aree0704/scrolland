// The railing round every landmark's top holds whoever walks or rides against it. Only a hop or a leap takes you over.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';

/** Room between the railing and the middle of the traveller. */
const ROOM = 0.35;
/** The high walk between the bridge towers is long and narrow: half its width. */
const HIGH_WALK = 4.4;

/** Keeps a rider who was on a top at `before` from passing its railing. Returns the landmark whose top it is, or null. */
export function holdAtTheRailing(rider, before) {
  rider.isAtRailing = false;
  const mark = LANDMARKS.find((one) => Math.abs(before.height - topHeight(one)) < 0.6 && Math.hypot(wayRound(one.top[0], before.around), before.along - one.top[1]) < one.top[3] * 1.4);
  if (!mark) return null;
  const [around, along, , reach] = mark.top;
  const now = [wayRound(around, rider.around), rider.along - along];
  const was = [wayRound(around, before.around), before.along - along];
  // whoever came down outside the railing may walk in, but not farther out
  const [x, z] = mark.id === 'bridge' ? insideAStrip(now, was, [reach, HIGH_WALK]) : insideARing(now, was, reach);
  if (x === now[0] && z === now[1]) return mark;
  rider.isAtRailing = true;
  const [offX, offZ] = [now[0] - x, now[1] - z];
  const off = Math.hypot(offX, offZ);
  rider.around += x - now[0];
  rider.along += z - now[1];
  const out = Math.max(0, (rider.speedAround * offX + rider.speedAlong * offZ) / off);
  rider.speedAround -= (offX / off) * out;
  rider.speedAlong -= (offZ / off) * out;
  return mark;
}

function insideARing([x, z], was, reach) {
  const is = Math.hypot(x, z);
  const most = Math.max(reach - ROOM, Math.hypot(...was));
  return is <= most ? [x, z] : [(x / is) * most, (z / is) * most];
}

function insideAStrip(now, was, half) {
  return now.map((value, n) => {
    const most = Math.max(half[n] - ROOM, Math.abs(was[n]));
    return Math.max(-most, Math.min(most, value));
  });
}
