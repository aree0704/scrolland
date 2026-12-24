// A wheel that runs against the kerb of a bridge slides along it. Only a leap, or the gap of a raised bridge, takes you off.
import { deckUnder } from '../roads/bridge-decks.js';
import { groundHeight } from '../world/ground.js';

/** A deck this high over ground or water is worth a kerb. */
const HIGH_ENOUGH = 1.4;

/** Keeps a rider who stood on a bridge at `before` from rolling off its side. Returns how hard the kerb was met. */
export function slideAlongTheKerb(rider, before, seconds) {
  const deck = deckUnder(before.around, before.along);
  if (!deck || Math.abs(before.height - deck.height) > 1 || deck.height - groundHeight(before.around, before.along) < HIGH_ENOUGH) return 0;
  if (deckUnder(rider.around, rider.along)) return 0;
  const sin = Math.sin(deck.way);
  const cos = Math.cos(deck.way);
  const onward = rider.speedAround * sin + rider.speedAlong * cos;
  const around = before.around + sin * onward * seconds;
  const along = before.along + cos * onward * seconds;
  // the end of the deck is no side: ride on
  if (!deckUnder(around, along)) return 0;
  const met = Math.abs(rider.speedAround * cos - rider.speedAlong * sin);
  Object.assign(rider, { around, along, speedAround: sin * onward, speedAlong: cos * onward });
  if (rider.mode === 'bike') {
    // the front wheel is turned back along the bridge
    const way = onward < 0 ? deck.way + Math.PI : deck.way;
    const gap = Math.atan2(Math.sin(way - rider.heading), Math.cos(way - rider.heading));
    rider.heading += gap * Math.min(1, seconds * 7);
  }
  return met;
}
