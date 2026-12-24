// The bicycle has weight: it gathers speed slowly, runs away downhill, leans into bends and skids when you ask too much.
import { FULL_WEIGHT, weightAtHeight } from './weight-fades-with-height.js';

const ROLLING = { road: 0.32, deck: 0.32, field: 1.25, grass: 0.95, sand: 1.7, stone: 0.4 };
/** Metres a second in the lowest gear, and the pull of the steepest hill it climbs. */
const LOWEST_GEAR = 2.8;
const STEEPEST = 6.4;

/**
 * One step on two wheels. controls: push (-1 brake to 1 pedal), turn (-1 left to 1 right), hard (stand on the pedals).
 * ground: slope to the right and ahead, and what it is made of. drag: how much the satchel slows you (1 = empty).
 */
export function rideTheBicycle(rider, controls, ground, seconds, drag = 1) {
  const sin = Math.sin(rider.heading);
  const cos = Math.cos(rider.heading);
  const weight = weightAtHeight(rider.height);
  const grade = ground.around * sin + ground.along * cos;
  const down = FULL_WEIGHT * weight * (grade / Math.hypot(1, grade));
  let speed = rider.speedAround * sin + rider.speedAlong * cos;
  let slip = rider.speedAround * cos - rider.speedAlong * sin;

  const braking = controls.push < 0 && speed > 0.4;
  const effort = Math.max(0, controls.push) * (controls.hard ? 1.65 : 1);
  const pedal = effort * Math.min(3.8, 27 / (Math.abs(speed) + 1)) / drag;
  const rolling = ROLLING[ground.surface] ?? 1;
  let change = pedal - down - Math.sign(speed) * (rolling + 0.0145 * speed * speed) * (0.3 + 0.7 * weight);
  if (braking) change -= 7.5 * weight;
  if (controls.push < 0 && speed <= 0.4) change -= 1.6;
  // the lowest gear creeps up any road in the land: nobody is left standing on a hill for want of a button
  if (effort > 0 && down < STEEPEST && speed < LOWEST_GEAR) change = Math.max(change, 3 * effort);
  const next = speed + change * seconds;
  speed = effort === 0 && Math.abs(speed) < 0.35 && Math.abs(down) < rolling ? 0 : Math.max(-2.2, next);

  // steering: the faster you go, the wider the bend; the body leans with it
  const sharpest = Math.min(2.1, 8.2 / Math.max(3, Math.abs(speed)));
  rider.steer += (controls.turn - rider.steer) * Math.min(1, seconds * 6);
  const rate = rider.steer * sharpest * Math.min(1, Math.abs(speed) / 2.2) * (speed < 0 ? -1 : 1);
  rider.heading += rate * seconds;
  const wantedLean = Math.atan((rate * speed) / FULL_WEIGHT) * 0.95;
  rider.lean += (wantedLean - rider.lean) * Math.min(1, seconds * 7);

  // grip: brakes and hard bends let the back wheel slide out
  rider.skid = Math.max(0, Math.abs(rate * speed) - 7.2) * 0.4 + (braking && speed > 6 ? 0.7 : 0);
  const grip = (rider.skid > 0.3 ? 2.6 : 9) * (0.25 + 0.75 * weight);
  slip *= Math.exp(-grip * seconds);

  const s = Math.sin(rider.heading);
  const c = Math.cos(rider.heading);
  rider.speedAround = speed * s + slip * c;
  rider.speedAlong = speed * c - slip * s;
  rider.speed = speed;
  rider.grade = grade;
  rider.isStanding = effort > 1;
  rider.pedalling = effort > 0 ? 3 + Math.min(9, speed * 0.75) : 0;
  return rider;
}
