// Eight ways to travel, and when you may change from one to another: walk, cycle, climb, glide, punt, trolley, rope, geese.

export const WAYS_TO_TRAVEL = ['walk', 'bicycle', 'ladder', 'wings', 'punt', 'trolley', 'rope', 'geese'];

/**
 * What the action button does here: the nearest thing you can use. spots: { kind, around, along, height, needs, ... }.
 * A punt waits only on a full canal, a trolley only on an open line, a rope only where one is strung.
 */
export function nearestThingToUse(rider, spots, wayRound, isOpen) {
  let best = null;
  for (const spot of spots) {
    if (spot.needs && !isOpen(spot.needs)) continue;
    if (Math.abs((spot.height ?? rider.height) - rider.height) > 4) continue;
    const away = Math.hypot(wayRound(spot.around, rider.around), spot.along - rider.along);
    if (away > (spot.reach ?? 5)) continue;
    // whoever has climbed up to a rope wants the rope, and whoever came by it the ladder down
    const rank = spot.kind === (rider.cameByRope ? 'ladder' : 'rope') ? away - 6 : away;
    if (!best || rank < best.rank) best = { spot, rank };
  }
  return best?.spot ?? null;
}

/** Water of the canal lies at this height on the red line; where the line rises from it, it goes ashore. */
export const WATER_LINE = 0.5;

/** In a punt or on the trolley: is this where the red line goes on by road? */
export function timeToStepOff({ rider, line }) {
  if (rider.mode === 'trolley') return rider.ride.way > 0 ? rider.ride.at > rider.ride.length - 12 : rider.ride.at < 12;
  if (rider.mode !== 'punt') return false;
  const next = line?.points?.slice(0, 5) ?? [];
  // some doors stand on the towpath itself: there the line simply ends
  return next.length > 0 && (next.length < 5 || next.some(([, , height]) => height !== WATER_LINE));
}

/** Gets on or off the bicycle; it folds on to your back, so it is always with you. */
export function mountOrDismount(rider) {
  if (rider.mode === 'bike') {
    rider.mode = 'walk';
    rider.speedAround *= 0.4;
    rider.speedAlong *= 0.4;
    return 'walk';
  }
  if (rider.mode === 'walk') {
    rider.mode = 'bike';
    return 'bike';
  }
  return rider.mode;
}
