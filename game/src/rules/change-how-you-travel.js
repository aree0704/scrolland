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
    if (away < (spot.reach ?? 5) && (!best || away < best.away)) best = { spot, away };
  }
  return best?.spot ?? null;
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
