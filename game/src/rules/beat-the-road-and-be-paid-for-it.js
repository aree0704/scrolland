// The road always gets you there. Whoever finds a better way is paid for the seconds it saves: that is why you look up.

/** A little more than a hard rider makes on the road, hills and bends included (9.9 m/s, measured by tools/prove.mjs). */
export const ROAD_PACE = 10.4;
const SECONDS_A_STAMP = 6;
const MOST_EXTRA = 8;

/** The first time a letter comes to hand its clock is set to what the road would take from here. */
export function setTheClock(post, letterId, roadMetres) {
  post.clocks ??= {};
  post.clocks[letterId] ??= { par: Math.round(roadMetres / ROAD_PACE), spent: 0 };
  return post.clocks[letterId];
}

/** Only the letter in your hand is on its way: its clock runs, the others wait. */
export function runTheClock(post, seconds) {
  const clock = post.clocks?.[post.inHand];
  if (clock) clock.spent += seconds;
  return clock;
}

/** Seconds left in which you would still be quicker than the road; below nought the road would have won. */
export const aheadOfTheRoad = (post, letterId = post.inHand) => {
  const clock = post.clocks?.[letterId];
  return clock ? clock.par - clock.spent : null;
};

/** The extra stamps for so many seconds saved. */
export const extraFor = (seconds) => (Math.floor(seconds) > 0 ? Math.min(MOST_EXTRA, 1 + Math.floor(Math.floor(seconds) / SECONDS_A_STAMP)) : 0);

/** The extra stamps for a letter that came by a better way than the road. */
export function payForABetterWay(post, letterId) {
  const saved = Math.floor(aheadOfTheRoad(post, letterId) ?? 0);
  if (saved <= 0) return { saved: 0, extra: 0 };
  const extra = extraFor(saved);
  post.stamps += extra;
  post.secondsSaved = (post.secondsSaved ?? 0) + saved;
  return { saved, extra };
}
