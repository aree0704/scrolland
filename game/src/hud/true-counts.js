// The line at the foot of the page: how much there is on the land, counted from the game's own lists.
import { DISTRICTS } from '../districts/district-list.js';
import { FINDS } from '../discovery/find-list.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTER_COUNT } from '../letters/letter-list.js';
import { ROADS } from '../roads/road-network.js';
import { WAYS_TO_TRAVEL } from '../rules/change-how-you-travel.js';
import { OPENS_AND_CLOSES } from '../rules/every-letter-opens-and-closes.js';
import { ENDINGS } from '../rules/letters-that-exclude-each-other.js';
import { GEAR } from '../rules/stamps-buy-better-gear.js';
import { part } from './printed-parts.js';

const WAYS = Object.keys(OPENS_AND_CLOSES).length;
let provenLeaps = 0;

/** Reads how many leaps the proof tool has flown and landed. */
export async function countTheLeaps() {
  const answer = await fetch(new URL('../routes/proven-leaps.json', import.meta.url));
  provenLeaps = (await answer.json()).length;
  return provenLeaps;
}

/** Each count with its words. */
export const trueCounts = () => [
  [DISTRICTS.length, 'DISTRICTS'], [LANDMARKS.length, 'LANDMARKS'], [LETTER_COUNT, 'LETTERS THAT CHANGE THE MAP'], [WAYS, 'WAYS TO OPEN AND AS MANY TO LOSE'],
  [ENDINGS, 'LANDS TO END WITH'], [ROADS.length, 'ROADS'], [provenLeaps, 'PROVEN LEAPS'], [GEAR.length, 'UPGRADES TO BUY'], [FINDS.length, 'HIDDEN FINDS'], [WAYS_TO_TRAVEL.length, 'WAYS TO TRAVEL'],
];
export const countsInWords = () => trueCounts().map(([n, words]) => `${n} ${words.toLowerCase()}`).join(', ');
/** The same counts in the fewest words, for the name of the page. */
export const countsInShort = () => [[LETTER_COUNT, 'letters'], [ENDINGS, 'endings'], [LANDMARKS.length, 'landmarks'], [provenLeaps, 'leaps'], [WAYS_TO_TRAVEL.length, 'ways to travel']].map(([n, words]) => `${n} ${words}`).join(', ');

/** The six that matter while you ride, in the words that fit. */
const onTheFoot = () => [
  [LETTER_COUNT, 'LETTERS'], [WAYS, 'WAYS TO OPEN, 1 LOST FOR EACH'], [ENDINGS, 'ENDINGS'], [LANDMARKS.length, 'LANDMARKS'], [provenLeaps, 'PROVEN LEAPS'], [WAYS_TO_TRAVEL.length, 'WAYS TO TRAVEL'],
];

export function printTheCounts(page) {
  const line = part(page, 'counts');
  for (const [n, words] of onTheFoot()) {
    const item = part(line, '', 'span');
    part(item, '', 'b', String(n));
    item.append(words);
  }
  return line;
}
