// A fuller satchel pays better, but you pedal slower, leap lower and need more height to cross the middle.
import { leapSpeed } from './freewheeling-winds-the-spring.js';
import { heightNeededToCross } from './weight-fades-with-height.js';

export const MOST_LETTERS = 6;

/** How much harder the pedals turn: 1 with an empty bag, about 1.3 with a full one. */
export const satchelDrag = (letters) => 1 + letters * 0.05;

/** What a delivery pays: the letter's own stamps, and a share more for every other letter you are carrying. */
export function deliveryPay(stamps, lettersLeft) {
  return Math.round(stamps * (1 + lettersLeft * 0.2));
}

/** The height you must stand on to leap across the middle with this many letters, and a spring wound so far (1 = full). */
export function heightNeededWithLetters(letters, stronger = 1, spring = 1) {
  return Math.ceil(heightNeededToCross(leapSpeed(spring, letters, stronger)) + 1);
}
