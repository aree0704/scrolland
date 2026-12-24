// Weight is full on the ground and fades to nothing at the middle of the tube; beyond it, down is the other side.
import { AROUND, RADIUS } from './the-map-is-the-world-unrolled.js';

export const FULL_WEIGHT = 9.81;

/** The share of your weight left at a height: 1 on the ground, 0 in the middle. */
export function weightAtHeight(height) {
  return Math.max(0, Math.min(1, 1 - height / RADIUS));
}

/**
 * One step through the air. A body in the air flies straight; it is the ground that curves. The step goes through the
 * round cross-section of the tube, so passing the middle needs no special case: the opposite land becomes "down".
 */
export function driftThroughTheMiddle(body, seconds) {
  const turn = body.around / RADIUS;
  const out = RADIUS - body.height;
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  let x = sin * out;
  let y = -cos * out;
  const vx = body.speedAround * cos - body.speedUp * sin;
  const vy = body.speedAround * sin + body.speedUp * cos;
  x += vx * seconds;
  y += vy * seconds;
  const distance = Math.hypot(x, y);
  const newTurn = Math.atan2(x, -y);
  const before = body.around;
  body.around = ((newTurn * RADIUS) % AROUND + AROUND) % AROUND;
  body.height = RADIUS - distance;
  body.along += body.speedAlong * seconds;
  const s = Math.sin(newTurn);
  const c = Math.cos(newTurn);
  body.speedAround = vx * c + vy * s;
  body.speedUp = -vx * s + vy * c;
  let turned = (body.around - before) / RADIUS;
  if (turned > Math.PI) turned -= Math.PI * 2;
  if (turned < -Math.PI) turned += Math.PI * 2;
  body.turnedOver = (body.turnedOver ?? 0) + turned;
  return turned;
}

/** The pull of the land on a body: always outward, weaker the higher it is. */
export function pullDown(body, seconds) {
  body.speedUp -= FULL_WEIGHT * weightAtHeight(body.height) * seconds;
}

/** A breath of wind in the middle, along the way you look, so that nobody hangs there for good. */
export function breathOfTheMiddle(body, seconds) {
  const weight = weightAtHeight(body.height);
  if (weight > 0.12 || Math.hypot(body.speedAround, body.speedAlong, body.speedUp) > 3) return;
  body.speedAround += Math.cos(body.heading) * 1.4 * seconds;
  body.speedAlong += Math.sin(body.heading) * 0.4 * seconds;
}

/** The height you must leave from to reach the middle with a given upward speed. */
export function heightNeededToCross(upwardSpeed) {
  const share = upwardSpeed / Math.sqrt(FULL_WEIGHT * RADIUS);
  return Math.max(0, RADIUS * (1 - share));
}
