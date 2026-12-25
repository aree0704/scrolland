// The large line at the top says what is happening now: the rule of the world, the leap, the map, or what a letter has just changed.
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { CHANGES } from '../letters/what-each-delivery-changes.js';
import { part, show, write } from './printed-parts.js';

/** The rule of the world in one line; the last words are printed in gold. */
export const HOOK = ['THE WORLD IS A ROLLED-UP MAP. ', 'LOOK UP.'];
const ON_THE_MAP = ['THE WORLD UNROLLS. ', 'THIS IS YOUR MAP.'];
const IN_THE_MIDDLE = ['NO WEIGHT IN THE MIDDLE. ', 'FLY ACROSS.'];
/** So many letters fit at full size; a longer line is set a little smaller. */
const FULL_LINE = 39;
/** Whoever sets out on water or rails reads for a while which letter opened that way. */
const OPENED_BY = { punt: 'canal-fills', trolley: 'rail-open' };
const ABOARD = 14;

/** The two halves of the line for this moment, or null when there is nothing to say. */
export function whatIsHappening(game, isMapOpen, isFirstMorning, isJustAboard = false) {
  if (isMapOpen) return ON_THE_MAP;
  const { rider, changedPlace } = game;
  if (rider.mode === 'air' && weightAtHeight(rider.height) < 0.45) return IN_THE_MIDDLE;
  if (changedPlace?.was) return [`${changedPlace.was} `, changedPlace.now];
  const opened = isJustAboard && CHANGES.find(({ id }) => id === OPENED_BY[rider.mode]);
  if (opened) return [`${opened.was} `, opened.now];
  return isFirstMorning ? HOOK : null;
}

export class Headline {
  constructor(page) {
    this.line = part(page, 'hook slab');
    this.first = part(this.line, '', 'span');
    this.last = part(this.line, '', 'em');
  }

  update(game, isMapOpen, isFirstMorning, seconds) {
    const { mode } = game.rider;
    this.aboard = mode === this.mode ? this.aboard + seconds : 0;
    this.mode = mode;
    /** While the line tells which letter opened this water, and the pole is moving, the other plates step back. */
    this.isTold = !isMapOpen && this.aboard < ABOARD && Math.abs(game.rider.speed) > 1 && mode in OPENED_BY;
    const words = whatIsHappening(game, isMapOpen, isFirstMorning, this.aboard < ABOARD);
    show(this.line, Boolean(words));
    if (!words) return;
    write(this.first, words[0]);
    write(this.last, words[1]);
    this.line.style.setProperty('--fit', Math.min(1, FULL_LINE / (words[0].length + words[1].length)).toFixed(3));
  }
}
