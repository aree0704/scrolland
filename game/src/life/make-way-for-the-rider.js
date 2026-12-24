// Whoever is on the road makes way: walkers skip on to the verge and carts pull over when the bicycle comes near.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';

/** From how far they notice you, at rest and for every metre a second you come nearer. */
const NOTICES = 5;
const AT_SPEED = 0.75;

/** How far somebody has gone out of the way, 0 to 1. The bell is heard from farther off. */
export function makesWay(place, rider, hearsBell = false) {
  if (!rider || rider.height > 30) return 0;
  const away = Math.hypot(wayRound(rider.around, place.around), place.along - rider.along);
  const from = NOTICES + Math.min(16, Math.abs(rider.speed)) * AT_SPEED + (hearsBell ? 8 : 0);
  const near = Math.max(0, Math.min(1, (from - away) / (from * 0.45)));
  return near * near * (3 - 2 * near);
}
