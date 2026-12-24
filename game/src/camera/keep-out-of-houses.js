// Brings the eye nearer to the rider when a house or the foot of a landmark stands where it wants to be.

/** How near the eye may come, from its full distance inwards: with your back to a wall it looks over your shoulder. */
const TRIES = [1, 0.85, 0.7, 0.56, 0.43, 0.31, 0.2, 0.1, 0.02];
/** Nearer than this the eye would sit in the rider's hat, and the rider is not drawn. */
const IN_THE_HAT = 0.3;

/** How far below the middle of the picture the rider sits, as an angle: on the land, and in the air. */
const LOW_IN_FRAME = { land: 0.36, air: 0.2 };

/** How high over the rider's feet the eye sits at some distance behind: it sinks as it looks up, so that they keep their place. */
export function eyeOverFeet({ lift, pitch }, back, inAir) {
  return 1.25 + lift * (inAir ? 0.6 : 1) - back * Math.tan(Math.min(0.75, pitch - (inAir ? LOW_IN_FRAME.air : LOW_IN_FRAME.land)));
}

/**
 * How much of its distance the camera may keep, eased: in at once, out again slowly. frame: { back, aside, yaw, lift, pitch }.
 * The eye is worked out on the flat map, where the walls are.
 */
export function roomForTheEye(room, frame, rider, walls, seconds) {
  const sin = Math.sin(frame.yaw);
  const cos = Math.cos(frame.yaw);
  const aside = frame.aside ?? 0;
  let wanted = 1;
  // a ladder leans on its wall: that one is no reason to come nearer
  let leans = rider.mode === 'climb';
  // from the rider outwards: the eye stops in front of the first wall, or it would jump over a thin one
  for (let n = TRIES.length - 1; n >= 0; n--) {
    const back = frame.back * TRIES[n];
    const step = aside * TRIES[n];
    // near the rider half a metre from the wall is all there is; farther out the eye keeps more, and so is warned in time
    const clear = 0.3 + TRIES[n] * 0.8;
    // high up there are walls that begin or end between the rider and the eye
    const high = rider.mode === 'air' || rider.mode === 'climb' ? eyeOverFeet(frame, back, rider.mode === 'air') : 1.4;
    if (!walls.isInside(rider.around - sin * back + cos * step, rider.along - cos * back - sin * step, rider.height + high, clear)) {
      leans = false;
      continue;
    }
    if (leans) continue;
    wanted = TRIES[Math.min(n + 1, TRIES.length - 1)];
    break;
  }
  return room + (wanted - room) * (1 - Math.exp(-seconds * (wanted < room ? 18 : 2.2)));
}

/** Is the eye so near that the rider would fill the picture? */
export function isInTheHat(room) {
  return room < IN_THE_HAT;
}
