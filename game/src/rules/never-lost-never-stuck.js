// Falling in water, tumbling or standing wedged never ends a round: you are set back on the nearest road with your letters dry.

/** Watches for trouble. Returns 'water', 'stuck', 'outside' or null. */
export function noticeTrouble(rider, ground, trying, seconds) {
  if (!Number.isFinite(rider.around + rider.along + rider.height)) return 'outside';
  if (rider.mode !== 'air' && rider.mode !== 'punt' && ground.wet && rider.height < 0.2) return 'water';
  // only wheels and feet can be wedged: a punt, a trolley, a rope or a ladder holds its own traveller
  // and leaning on the railing of a landmark's top is no trouble at all
  const moved = Math.hypot(rider.speedAround, rider.speedAlong) > 0.4 || !['bike', 'walk'].includes(rider.mode) || rider.isOnTop;
  rider.wedged = trying && !moved ? (rider.wedged ?? 0) + seconds : 0;
  return rider.wedged > 4 ? 'stuck' : null;
}

/** Puts the rider back on a road at rest, facing along it. */
export function setBackOnTheRoad(rider, place) {
  Object.assign(rider, {
    around: place.around, along: place.along, height: place.height, heading: place.heading ?? rider.heading,
    speedAround: 0, speedAlong: 0, speedUp: 0, speed: 0, lean: 0, bank: 0, wings: 0, wedged: 0, tumble: 0, mode: 'bike',
  });
  return rider;
}
