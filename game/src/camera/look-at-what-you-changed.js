// After a delivery your eyes go to what you changed, wherever it is on the land: by themselves when you stand, on V when you ride.
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';

/** Seconds in which a change is news, and how long the eyes stay on it by themselves. */
const FRESH = 15;
const GLANCE = [0.7, 4.4];
const ON_THE_GROUND = ['bike', 'walk', 'punt', 'trolley'];

export const newGlance = () => ({ change: null, left: 0, share: 0, isOver: true, wasSeen: true });

/** A change has just begun: it is worth a look. */
export function somethingChanged(glance, change) {
  Object.assign(glance, { change, left: FRESH, isOver: false, wasSeen: false });
}

/** The way from the rider to a place on the bent land: yaw on the map, and how steeply up. */
export function wayToLook(rider, { around, along, height }) {
  const turn = wayRound(rider.around, around) / RADIUS;
  const across = Math.sin(turn) * (RADIUS - height);
  const up = RADIUS - rider.height - Math.cos(turn) * (RADIUS - height);
  const ahead = along - rider.along;
  return { yaw: Math.atan2(across, ahead), pitch: Math.atan2(up, Math.hypot(across, ahead)) };
}

/** Moves the glance on. Any key or turn of the mouse keeps the eyes on the road; asked: V is held. */
export function lookAtWhatYouChanged(glance, rider, controls, asked, seconds) {
  glance.left = Math.max(0, glance.left - seconds);
  const age = FRESH - glance.left;
  const isBusy = Boolean(controls.push || controls.turn || controls.leap || controls.use);
  if (isBusy && age > GLANCE[0]) glance.isOver = true;
  const byItself = !glance.isOver && age > GLANCE[0] && age < GLANCE[1] && Math.abs(rider.speed) < 2.5;
  // on foot you walk where you look, so there the eyes only leave the way when you stand
  const mayLook = glance.left > 0 && ON_THE_GROUND.includes(rider.mode) && !(rider.mode === 'walk' && isBusy);
  const wanted = mayLook && (asked || byItself) ? 1 : 0;
  glance.share += (wanted - glance.share) * (1 - Math.exp(-seconds * (wanted ? 3.4 : 3)));
  if (glance.share > 0.9) glance.wasSeen = true;
  if (glance.share < 0.004) glance.share = 0;
  return glance.share;
}

/** The player's own look, led towards the place by as much as the glance has grown. */
export function leadTheLook(look, share, rider, place, framePitch) {
  if (!share) return look;
  const way = wayToLook(rider, place);
  const turn = way.yaw - rider.heading - look.yaw;
  const yaw = look.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * share;
  // a little higher than the place itself, so that the headline does not cover it
  const pitch = Math.max(-0.5, Math.min(1.4, way.pitch + 0.1)) - framePitch;
  return { ...look, yaw, pitch: look.pitch + (pitch - look.pitch) * share, isLed: true };
}
