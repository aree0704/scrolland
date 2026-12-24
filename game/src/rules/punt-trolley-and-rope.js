// Three more ways to cross the land once a letter has opened them: a punt, a hand-pumped trolley and a rope through the middle.
import { FULL_WEIGHT, weightAtHeight } from './weight-fades-with-height.js';

/** Punt: one long push of the pole at a time, then a glide. The line of the canal steers. */
export function puntAlongTheCanal(ride, controls, seconds, longer = 1) {
  ride.pole = (ride.pole ?? 0) + seconds;
  if (controls.push && ride.pole > 0.9) {
    ride.speed += 3.4 * longer * controls.push;
    ride.pole = 0;
  }
  ride.speed *= Math.exp(-seconds * 0.34);
  return moveAlong(ride, seconds);
}

/** Trolley: each stroke of the handle adds speed; hills in the rail take it or give it back. */
export function pumpTheTrolley(ride, controls, grade, seconds, oiled = 1) {
  ride.handle = (ride.handle ?? 0) + Math.abs(controls.push) * seconds * 5;
  ride.speed += (controls.push * 2.7 * oiled- FULL_WEIGHT * grade * 0.6) * seconds;
  ride.speed -= Math.sign(ride.speed) * (0.12 + 0.006 * ride.speed * ride.speed) * seconds;
  return moveAlong(ride, seconds);
}

/** Rope: hand over hand while you weigh something, flying where you do not. The rope runs straight, the land curves. */
export function crossByRope(ride, controls, height, seconds, roller = 1) {
  const weight = weightAtHeight(height);
  const target = (controls.hard ? 17 : 12) * roller * (1 - weight * 0.55) * (controls.push < 0 ? -1 : 1);
  ride.speed += (target - ride.speed) * Math.min(1, seconds * 1.4);
  return moveAlong(ride, seconds);
}

/** Moves a ride along its line; `at` is in metres. Returns 'start', 'end' or null when still under way. */
function moveAlong(ride, seconds) {
  ride.at += ride.speed * seconds;
  if (ride.at >= ride.length) {
    ride.at = ride.length;
    ride.speed = 0;
    return 'end';
  }
  if (ride.at <= 0) {
    ride.at = 0;
    ride.speed = Math.max(0, ride.speed);
    return 'start';
  }
  return null;
}
