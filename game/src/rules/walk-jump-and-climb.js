// On foot: walk, run, jump, and climb the ladders of the landmarks, which is how height is earned.
import { weightAtHeight } from './weight-fades-with-height.js';

/** One step on foot. The body turns the way it walks; look is where the camera faces. */
export function walkOnFoot(rider, controls, look, seconds) {
  // whoever has just come off a ladder looks about first, even with the button still held
  const wants = Math.hypot(controls.push, controls.turn) > 0.1 && !(rider.looksOut > 0);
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
  rider.looksOut = Math.max(0, (rider.looksOut ?? 0) - seconds);
  rider.pedalling = 0;
  return rider;
}

/** A small jump; the same push carries you further where you weigh less. */
export function jump(rider, strength = 4.8) {
  rider.speedUp = strength;
  rider.mode = rider.mode === 'bike' ? 'air' : 'hop';
}

/** A ladder leans on its landmark: how far along the land it is at this height. */
export function ladderAt(ladder, height) {
  const way = ladder.way ?? [];
  for (let n = 1; n < way.length; n++) {
    const [[low, from], [high, to]] = [way[n - 1], way[n]];
    if (height <= high) return from + (to - from) * Math.max(0, (height - low) / (high - low));
  }
  return way.length ? way[way.length - 1][1] : ladder.along;
}

/** A ladder on the side of a tower: the higher it goes, the more metres of map its few metres of wall cover. */
export function ladderRound(ladder, height, radius = 1280 / (Math.PI * 2)) {
  return ladder.wall ? ladder.wall[0] - (ladder.wall[1] * radius) / (radius - height) : ladder.around;
}

/** Metres of ladder that wind an empty spring: every rung clicks it on, so that whoever has climbed can also leap. */
const RUNGS_TO_WIND = 38;

/** Climbs a ladder: { around, along, from, to, way, end }. Returns true when the top or the ground is reached. */
export function climbTheLadder(rider, ladder, controls, seconds) {
  const speed = controls.hard ? 13 : 8.5;
  const up = (controls.push || 0) * speed * seconds;
  rider.height += up;
  rider.spring = Math.min(1, rider.spring + Math.max(0, up) / RUNGS_TO_WIND);
  rider.speedUp = 0;
  rider.speed = 0;
  rider.around = ladderRound(ladder, rider.height);
  rider.along = ladderAt(ladder, rider.height);
  rider.stride += Math.abs(controls.push || 0) * speed * seconds * 1.4;
  if (rider.height >= ladder.to) {
    rider.height = ladder.to;
    [rider.around, rider.along] = ladder.end;
    rider.mode = 'walk';
    // at the top you turn to the open side: the view is what you climbed for
    rider.heading = ladder.looksOut ?? rider.heading;
    rider.looksOut = 1.4;
    return true;
  }
  if (rider.height <= ladder.from) {
    rider.height = ladder.from;
    rider.mode = 'walk';
    return true;
  }
  return false;
}
