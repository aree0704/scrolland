// When the whole map is finished everyone writes back: the round never ends, and by now every way across is yours to choose.
import { isSettled, PAIRS } from './letters-that-exclude-each-other.js';

const AT_ONCE = 3;
// the list is walked in strides that share no divisor with its length, so every door gets its turn, far ones after near ones
const STRIDE = 7;

/** Is the round done? Every letter has arrived, or came too late, or was carried by the goose. */
export const isTheRoundDone = (post, letterIds) => letterIds.every((id) => isSettled(post, id));

/** Fills the satchel up to three answers once the round is done. Returns the ids of the new ones. */
export function everyoneWritesBack(post, letterIds) {
  if (!isTheRoundDone(post, letterIds)) return [];
  const fresh = [];
  post.answersWritten ??= 0;
  while (post.satchel.length < AT_ONCE) {
    const id = letterIds[(3 + post.answersWritten++ * STRIDE) % letterIds.length];
    if (post.satchel.includes(id) || id === post.delivered.at(-1)) continue;
    post.satchel.push(id);
    fresh.push(id);
    if (post.clocks) delete post.clocks[id];
  }
  post.inHand ??= post.satchel[0];
  return fresh;
}

/** How many letters of the round were yours to carry: all but those that came too late and those the goose was first with. */
export const lettersOfTheRound = (post, letterCount) => letterCount - (post.refused?.length ?? 0) - (post.byGoose?.length ?? 0);

/** The same as far as it is known now: of every pair not yet decided one letter will be yours at most. */
export const roundNow = (post, letterCount) => lettersOfTheRound(post, letterCount) - PAIRS.filter(({ sides }) => !sides.some(([id]) => isSettled(post, id))).length;

/** How many answers have been carried after the round of first letters was done. */
export const answersCarried = (post, letterCount) => Math.max(0, post.delivered.length - lettersOfTheRound(post, letterCount));
