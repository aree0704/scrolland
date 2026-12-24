// Air mail: a letter let go in flight falls to whichever side it is on, so whoever flies over a door need not land there.
import { wayRound } from './the-map-is-the-world-unrolled.js';
import { driftThroughTheMiddle, pullDown, weightAtHeight } from './weight-fades-with-height.js';

/** Paper on a little parachute: how fast the air takes its speed away, as a share in each second. */
const FLUTTER = 0.55;
/** Metres from the door at which somebody still runs out and picks it up. */
export const PICKED_UP = 24;
/** The word is given a little earlier than that, so that a slow finger is in time. */
const SURE = 17;
/** What a letter pays more when it comes out of the sky. */
const AIR_MAIL = 4;
const LONGEST = 45;

/** The second letter of one flight pays twice as much more, the third three times: plan the flight over several doors. */
export const airMailPays = (nth) => AIR_MAIL * nth;

/** Of the letters in the satchel the one whose door is below, the one in your hand first; or null. */
export function letterForTheDoorBelow(post, letters, isBelow) {
  const inOrder = [post.inHand, ...post.satchel.filter((id) => id !== post.inHand)];
  return inOrder.map((id) => letters[id]).find((letter) => letter && isBelow(letter)) ?? null;
}

/** Lets go of a letter: it keeps your speed and is on its own from here. */
export function letTheLetterGo(letterId, rider) {
  const { around, along, height, speedAround, speedAlong, speedUp } = rider;
  return { id: letterId, around, along, height, speedAround, speedAlong, speedUp: Math.min(2, speedUp), seconds: 0 };
}

/** One step of its fall. Weight pulls it to its own side, and the air slows it. True once it lies on the land. */
export function fallToItsSide(letter, groundAt, seconds) {
  pullDown(letter, seconds);
  // where nothing weighs anything it would hang for good: the parachute always finds a breath towards the land
  if (weightAtHeight(letter.height) < 0.1) letter.speedUp -= 1.2 * seconds;
  const kept = Math.exp(-FLUTTER * seconds);
  letter.speedAround *= kept;
  letter.speedAlong *= kept;
  letter.speedUp *= kept;
  driftThroughTheMiddle(letter, seconds);
  letter.seconds += seconds;
  return letter.height <= groundAt(letter.around, letter.along) || letter.seconds > LONGEST;
}

/** Would a letter let go here come down at the door? The same fall, reckoned ahead. */
export function wouldReachTheDoor(rider, door, groundAt) {
  const letter = letTheLetterGo(door.id, rider);
  while (!fallToItsSide(letter, groundAt, 0.1));
  return letter.seconds < LONGEST && metresFrom(letter, door) < SURE;
}

/** Metres over the land between a letter and a door. */
export const metresFrom = (letter, door) => Math.hypot(wayRound(letter.around, door.around), letter.along - door.along);
