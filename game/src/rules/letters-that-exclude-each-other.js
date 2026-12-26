// Two people want opposite things of the same place: whoever gets their letter first has it, and the other is too late for good.

/** The quarrels of the land. sides: the two letters, and in a word what the land has become when each of them was first. */
export const PAIRS = [
  { id: 'the-canal', asks: 'WATER OR WHEELS?', sides: [['miller', 'water'], ['carter', 'wheels']] },
  { id: 'the-old-line', asks: 'RAILS OR GRASS?', sides: [['station-master', 'rails'], ['cowherd', 'grass']] },
  { id: 'the-orchard', asks: 'BEES OR CARTS?', sides: [['bee-keeper', 'bees'], ['fruit-carter', 'carts']] },
];

/** The eight lands that can come of it. */
const LANDS = {
  'water rails bees': 'THE HUMMING HARBOUR', 'water rails carts': 'THE BUSY WATERS', 'water grass bees': 'THE QUIET WATERS', 'water grass carts': 'THE MARKET GARDEN',
  'wheels rails bees': 'BLOSSOM JUNCTION', 'wheels rails carts': 'THE LAND OF WHEELS', 'wheels grass bees': 'THE LAND OF LANES', 'wheels grass carts': 'THE OPEN ROAD',
};

/** One run of the lamp from end to end: as long as that both letters may lie in your satchel. */
export const A_DAY = 415;

const pairOf = (letterId) => PAIRS.find(({ sides }) => sides.some(([id]) => id === letterId)) ?? null;

/** The letter that this one shuts out, or null. */
export const rivalOf = (letterId) => pairOf(letterId)?.sides.map(([id]) => id).find((id) => id !== letterId) ?? null;

/** Has this letter had its answer? It arrived, or it came too late, or the goose was first with it. */
export const isSettled = (post, letterId) => ['delivered', 'refused', 'byGoose'].some((list) => post[list]?.includes(letterId));

/** One of a pair has arrived: the other leaves the satchel and its addressee keeps things as they were. Returns the loser. */
export function theOtherIsTooLate(post, letterId) {
  const rival = rivalOf(letterId);
  if (!rival || isSettled(post, rival)) return null;
  post.refused.push(rival);
  post.satchel = post.satchel.filter((id) => id !== rival);
  if (post.inHand === rival) post.inHand = post.satchel[0] ?? null;
  return rival;
}

/** The undecided pair that a letter belongs to, if both its letters are with you: { asks, letters, left } or null. */
export function theChoiceInHand(post) {
  const pair = pairOf(post.inHand);
  if (!pair || !pair.sides.every(([id]) => post.satchel.includes(id))) return null;
  return { id: pair.id, asks: pair.asks, letters: pair.sides.map(([id]) => id), left: Math.max(0, A_DAY - (post.lying?.[pair.id] ?? 0)) };
}

/** A pair that lies in your satchel for a day is settled by the goose: she carries the one you do not hold. Returns it. */
export function theGooseIsFaster(post, seconds) {
  for (const { id, sides } of PAIRS) {
    const letters = sides.map(([letter]) => letter);
    if (!letters.every((letter) => post.satchel.includes(letter))) continue;
    post.lying[id] = (post.lying[id] ?? 0) + seconds;
    if (post.lying[id] < A_DAY) continue;
    const carried = letters[0] === post.inHand ? letters[1] : letters[0];
    post.satchel = post.satchel.filter((letter) => letter !== carried);
    post.byGoose.push(carried);
    return { carried, refused: theOtherIsTooLate(post, carried) };
  }
  return null;
}

/** What the land is called once all its quarrels are settled, or null. */
export function nameOfTheLand(post) {
  const words = PAIRS.map(({ sides }) => sides.find(([id]) => isSettled(post, id) && !post.refused?.includes(id))?.[1]);
  return LANDS[words.join(' ')] ?? null;
}
export const ENDINGS = Object.keys(LANDS).length;
