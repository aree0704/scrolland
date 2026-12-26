// The first page: the name, the rule, what there is to do, and two buttons.
import { part, show, write } from '../hud/printed-parts.js';
import { HOOK } from '../hud/the-headline.js';
import { countsInWords } from '../hud/true-counts.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { BUTTONS } from './pause-page.js';

export class TitlePage {
  constructor(screen) {
    this.page = part(screen, 'page');
    this.sheet = part(this.page, 'plate sheet');
    part(this.sheet, '', 'h1', 'SCROLLAND');
    part(this.sheet, '', 'h2', HOOK.join(''));
    part(this.sheet, '', 'p', 'The land is a map rolled into a tube, and everyone lives on the inside. Carry the letters, most of them to people over your head. Every way that a letter opens closes another one for good, and some letters exclude each other: whoever gets theirs first has the land their way.');
    this.tally = part(this.sheet, 'tally');
    this.working = part(this.sheet, 'working', 'div', 'Unpacking the paper');
    const label = part(this.sheet, 'signature', 'label', 'Letters carried by');
    this.signature = part(label, 'slab', 'input');
    Object.assign(this.signature, { type: 'text', maxLength: 10, value: 'HARE', spellcheck: false, autocomplete: 'off' });
    show(label, false);
    this.label = label;
    this.buttons = part(this.sheet, '');
    this.keys = part(this.sheet, 'keys');
    for (const [button, words] of BUTTONS.slice(0, 6)) {
      part(this.keys, '', 'b', onYourKeys(button));
      part(this.keys, '', 'span', words);
    }
  }

  tell(text) {
    write(this.working, `${text}…`);
  }

  /** Shows the counts and the buttons once the land is ready. */
  ready({ hasDay, name = 'HARE', onStart, onContinue }) {
    this.signature.value = name;
    const signed = () => this.signature.value.trim() || 'HARE';
    write(this.tally, `${countsInWords()}.`);
    show(this.working, false);
    show(this.label, true);
    const button = (words, isMain, work) => {
      const element = part(this.buttons, isMain ? 'main' : '', 'button', words);
      element.addEventListener('click', () => {
        this.close();
        work();
      });
      return element;
    };
    if (hasDay) button('CARRY ON', true, () => onContinue(signed())).focus();
    if (hasDay) this.askFirst(() => onStart(signed()));
    else button('TAKE THE LETTERS', true, () => onStart(signed())).focus();
  }

  /** A new map wipes the kept one, so its button wants to be pressed twice. */
  askFirst(work) {
    const element = part(this.buttons, '', 'button', 'NEW MAP');
    element.addEventListener('click', () => {
      if (element.asked) {
        this.close();
        return work();
      }
      element.asked = true;
      element.textContent = 'SURE? THE OLD MAP IS WIPED CLEAN';
      return null;
    });
  }

  close() {
    show(this.page, false);
  }
}
