// With no hand on the bars the front wheel finds the rut of the road, so that a slow hand is not in the ditch at every bend.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';

/** How far beside the red line the rut is still felt, and the most it can turn the bars. */
const RUT = 5;
const GENTLE = 0.55;

/** The turn the road gives by itself: 0 as soon as the rider steers, brakes, leaves the road or has no line to follow. */
export function turnOfTheRut(rider, controls, points) {
  if (rider.mode !== 'bike' || controls.turn !== 0 || controls.push < 0 || rider.speed < 2 || !points || points.length < 3) return 0;
  if (Math.hypot(wayRound(points[0][0], rider.around), points[0][1] - rider.along) > RUT) return 0;
  const [around, along] = points[Math.min(points.length - 1, 2 + Math.round(rider.speed * 0.13))];
  const gap = Math.atan2(wayRound(rider.around, around), along - rider.along) - rider.heading;
  const turn = Math.atan2(Math.sin(gap), Math.cos(gap));
  // turned right round, the rider means to go the other way
  if (Math.abs(turn) > 1.2) return 0;
  return Math.max(-GENTLE, Math.min(GENTLE, turn * 1.5));
}
