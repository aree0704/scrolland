// Letters exclude each other, so no land has every change. This settles the quarrels one way, for tools that need a finished land.
import { LETTERS } from '../game/src/letters/letter-list.js';
import { PAIRS } from '../game/src/rules/letters-that-exclude-each-other.js';

/** choice: for each pair 0 or 1, the side whose letter came first. Returns { arrived, tooLate }, both lists of letter ids. */
export function oneLand(choice = [0, 0, 0]) {
  const tooLate = PAIRS.map(({ sides }, n) => sides[1 - choice[n]][0]);
  return { arrived: Object.keys(LETTERS).filter((id) => !tooLate.includes(id)), tooLate };
}

/** Lets every letter of that land have arrived: all their changes are done, and the others were too late. */
export function finishTheLand(game, choice) {
  const { arrived, tooLate } = oneLand(choice);
  for (const id of arrived) game.land.changes[LETTERS[id].change] = 1;
  if (game.post) game.post.refused = tooLate;
  return arrived;
}
