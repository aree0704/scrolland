// The choice, bottom right: two letters that exclude each other, each in the colour of its line on the land,
// with what it opens in green and what it closes for good in red, and how long the goose will leave them to you.
import { OPENS_AND_CLOSES } from '../rules/every-letter-opens-and-closes.js';
import { theChoiceInHand } from '../rules/letters-that-exclude-each-other.js';
import { LETTERS } from '../letters/letter-list.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { metres, part, show, write } from './printed-parts.js';

/** So many letters of a name fit beside its metres. */
const AT_FULL_SIZE = 10;
/** So many seconds before the goose takes one of the two, the page begins to count them. */
const HURRY = 180;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export class TheChoiceBetweenTwoLetters {
  constructor(page) {
    this.plate = part(page, 'plate choice');
    const head = part(this.plate, 'head');
    part(head, 'slab', 'span', 'PICK YOUR ROAD');
    this.goose = part(head, 'goose', 'span');
    this.cards = ['mine', 'other'].map((kind) => {
      const card = part(this.plate, `card ${kind}`);
      const bar = part(card, 'bar');
      return {
        mark: part(bar, 'mark', 'kbd'), name: part(bar, 'name slab', 'span'), far: part(bar, 'far slab', 'span'),
        opens: part(part(card, 'opens', 'div', 'OPENS '), '', 'b'), closes: part(part(card, 'closes', 'div', 'CLOSES FOR GOOD '), '', 'b'),
      };
    });
    show(this.plate, false);
  }

  /** Returns whether there is a choice to make at this moment. */
  update(game, isMapOpen) {
    const choice = !game.flag && theChoiceInHand(game.post);
    const isShown = Boolean(choice && game.rival) && !isMapOpen;
    show(this.plate, isShown);
    if (!isShown) return false;
    // there is no hurry before the last minutes, and until then no clock
    show(this.goose, choice.left < HURRY);
    write(this.goose, `GOOSE TAKES ONE: ${clock(choice.left)}`);
    const { inHand, satchel } = game.post;
    const taken = game.options.find(({ kind }) => kind === game.route?.kind);
    // Q turns to the other one only if that lies next in the satchel
    const next = satchel[(satchel.indexOf(inHand) + 1) % satchel.length];
    const ways = [{ id: inHand, mark: '✓', way: taken }, { id: game.rival.letter, mark: next === game.rival.letter ? onYourKeys('Q') : '·', way: game.rival }];
    ways.forEach(({ id, mark, way }, n) => {
      const card = this.cards[n];
      const { opens, closes } = OPENS_AND_CLOSES[LETTERS[id].change];
      write(card.mark, mark);
      // a long name goes without its article, and a very long one is set smaller
      const { to } = LETTERS[id];
      const name = to.length > AT_FULL_SIZE ? to.replace(/^THE /, '') : to;
      write(card.name, name);
      card.name.style.setProperty('--fit', Math.min(1, AT_FULL_SIZE / name.length).toFixed(2));
      write(card.far, way?.metres ? metres(way.metres) : '');
      write(card.opens, opens);
      write(card.closes, closes);
    });
    return true;
  }
}
