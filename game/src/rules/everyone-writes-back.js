// When the whole map is finished everyone writes back: the round never ends, and by now every way across is yours to choose.

const AT_ONCE = 3;
// the list is walked in strides that share no divisor with its length, so every door gets its turn, far ones after near ones
const STRIDE = 7;

/** Fills the satchel up to three answers once every letter has arrived. Returns the ids of the new ones. */
export function everyoneWritesBack(post, letterIds) {
  if (!letterIds.every((id) => post.delivered.includes(id))) return [];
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

/** How many answers have been carried after the round of first letters was done. */
export const answersCarried = (post, letterCount) => Math.max(0, post.delivered.length - letterCount);
