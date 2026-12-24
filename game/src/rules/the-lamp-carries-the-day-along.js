// Day is a place, not an hour: a sun-lamp rides a wire down the middle of the tube, and the dark comes along behind it.

const FIRST = 150;
// it turns back just before the Meeting Viaduct, whose keystone closes the middle of the tube
const LAST = 1146;
export const LAMP_SPEED = 2.4;

/** Moves the lamp to and fro along its wire. */
export function moveTheLamp(lamp, seconds) {
  lamp.along += lamp.way * LAMP_SPEED * seconds;
  if (lamp.along > LAST) lamp.way = -1;
  if (lamp.along < FIRST) lamp.way = 1;
  return lamp.along;
}

/** Sit on the step of a shut door and the hours go by: the lamp slides over the land while you watch. */
export function sitUntilTheLampHasGoneBy(waiting, lamp, isDisturbed, seconds) {
  if (isDisturbed) return null;
  // it gathers way slowly, so that you see it is the lamp that moves
  const hurry = Math.min(44, waiting.hurry + seconds * 22);
  moveTheLamp(lamp, seconds * hurry);
  return { ...waiting, hurry };
}

const ease = (from, to, value) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Towards the far end of its wire the lamp burns low. evening: 0 to 1, how golden its light has become;
 * reach: how much of its full reach is left. At the very end most of the world lies in the night, and lanterns are lit.
 */
export function theLampBurnsLow(lampAlong) {
  return { evening: ease(700, 940, lampAlong), reach: 1 - 0.52 * ease(900, 1130, lampAlong) };
}

/** How bright it is at a place along the land: 1 in full day, 0 in the dark. */
export function daylightAt(lampAlong, along) {
  const away = Math.abs(along - lampAlong) / theLampBurnsLow(lampAlong).reach;
  return 1 - Math.max(0, Math.min(1, (away - 470) / 380));
}

/** Some doors keep lamp hours: 'light' opens by day, 'dark' only after the lamp has gone by. */
export function isDoorOpen(hours, lampAlong, along) {
  if (!hours) return true;
  const light = daylightAt(lampAlong, along);
  return hours === 'light' ? light > 0.4 : light < 0.6;
}

/** Seconds until the light at a place changes sides, for the note on a shut door. */
export function secondsUntilOpen(hours, lamp, along) {
  const copy = { ...lamp };
  for (let t = 0; t < 1200; t += 5) {
    if (isDoorOpen(hours, copy.along, along)) return t;
    moveTheLamp(copy, 5);
  }
  return 1200;
}
