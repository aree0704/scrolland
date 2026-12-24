// On foot: walk, run, jump, and climb the ladders of the landmarks, which is how height is earned.
import { weightAtHeight } from './weight-fades-with-height.js';

/** One step on foot. The body turns the way it walks; look is where the camera faces. */
export function walkOnFoot(rider, controls, look, seconds) {
  const wants = Math.hypot(controls.push, controls.turn) > 0.1;
  const top = controls.hard ? 7.6 : 4.4;
  const way = look + Math.atan2(controls.turn, controls.push);
  const goal = wants ? top : 0;
  if (wants) {
    const gap = Math.atan2(Math.sin(way - rider.heading), Math.cos(way - rider.heading));
    rider.heading += gap * Math.min(1, seconds * 9);
  }
  const grip = 9 * (0.2 + 0.8 * weightAtHeight(rider.height));
  rider.speedAround += (Math.sin(rider.heading) * goal - rider.speedAround) * Math.min(1, seconds * grip);
  rider.speedAlong += (Math.cos(rider.heading) * goal - rider.speedAlong) * Math.min(1, seconds * grip);
  rider.speed = Math.hypot(rider.speedAround, rider.speedAlong);
  rider.stride += rider.speed * seconds * 2.3;
  rider.lean *= Math.exp(-seconds * 6);
  rider.pedalling = 0;
  return rider;
}

/** A small jump; the same push carries you further where you weigh less. */
export function jump(rider, strength = 4.8) {
  rider.speedUp = strength;
  rider.mode = rider.mode === 'bike' ? 'air' : 'hop';
}

/** Climbs a ladder: { around, along, from, to, end }. Returns true when the top or the ground is reached. */
export function climbTheLadder(rider, ladder, controls, seconds) {
  const speed = controls.hard ? 13 : 8.5;
  rider.height += (controls.push || 0) * speed * seconds;
  rider.speedUp = 0;
  rider.speed = 0;
  rider.stride += Math.abs(controls.push || 0) * speed * seconds * 1.4;
  if (rider.height >= ladder.to) {
    rider.height = ladder.to;
    [rider.around, rider.along] = ladder.end;
    rider.mode = 'walk';
    return true;
  }
  if (rider.height <= ladder.from) {
    rider.height = ladder.from;
    rider.mode = 'walk';
    return true;
  }
  return false;
}
