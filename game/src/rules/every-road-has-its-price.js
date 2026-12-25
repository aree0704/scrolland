// No way is simply better: each one says in a few words what you gain by it and what you let go.
import { extraFor } from './beat-the-road-and-be-paid-for-it.js';

/** What the first climb of a landmark is worth in stamps; the same view a second time is worth nothing. */
export const FIRST_CLIMB = 3;

/**
 * The gain or the loss of a way, true at this moment. secondsLeft: until the road's own time is up. climbed: the
 * landmarks you have stood on. Returns { words, isGain }: the extra stamps for being early, those for a first climb,
 * or that the clock will have run out.
 */
export function priceOfTheWay(option, { secondsLeft, climbed }) {
  if (!option.open || !option.seconds || secondsLeft === null) return null;
  const early = extraFor(secondsLeft - option.seconds);
  const isNew = option.kind === 'leap' && !option.high && option.climb && !climbed.includes(option.climb.id);
  const view = isNew ? FIRST_CLIMB : 0;
  if (early && view) return { words: `EARLY +${early}, FIRST CLIMB +${view}`, isGain: true };
  if (early) return { words: `EARLY: +${early} STAMPS`, isGain: true };
  if (view) return { words: `LATE, BUT FIRST CLIMB +${view}`, isGain: true };
  return { words: 'NO STAMPS FOR SPEED', isGain: false };
}
