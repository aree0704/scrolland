// Nothing weighs anything in the middle of the tube: a parcel lost there on a balloon floats for good, until you leap and catch it.
import { RADIUS, straightAcross, wayRound } from './the-map-is-the-world-unrolled.js';

/** How near you must fly, in metres. */
export const CATCHING = 11;

/** Where a thing afloat is at a time: it breathes up and down and wanders a little along the tube. */
export function whereItFloats(thing, time) {
  const own = thing.along * 0.37;
  return { around: thing.around, along: thing.along + Math.sin(time * 0.11 + own) * 7, height: thing.height + Math.sin(time * 0.23 + own) * 3 };
}

/** The nearest thing afloat that nobody has caught yet, within so many metres through the air: { thing, metres } or null. */
export function nearestAfloat(discovery, afloat, rider, time, reach) {
  let best = null;
  for (const thing of afloat) {
    if (discovery.found.includes(thing.id)) continue;
    const metres = straightAcross(rider, whereItFloats(thing, time));
    if (metres < (best?.metres ?? reach)) best = { thing, metres };
  }
  return best;
}

/** Is there one before your nose, near enough to steer for? */
export function isOneAhead(discovery, afloat, rider, time) {
  const near = nearestAfloat(discovery, afloat, rider, time, 120);
  if (!near) return false;
  const place = whereItFloats(near.thing, time);
  const aside = Math.sin(wayRound(rider.around, place.around) / RADIUS) * (RADIUS - place.height);
  return aside * Math.sin(rider.heading) + (place.along - rider.along) * Math.cos(rider.heading) > 4;
}

/** Catches what you fly through, on open wings or along a rope. Returns the thing caught. */
export function catchWhatFloats(discovery, afloat, rider, time) {
  if (rider.mode !== 'air' && rider.mode !== 'rope') return null;
  const near = nearestAfloat(discovery, afloat, rider, time, CATCHING);
  if (!near) return null;
  discovery.found.push(near.thing.id);
  return near.thing;
}
