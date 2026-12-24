// The letter in hand, top left: who it is for, where they live, what it pays and what else is in the satchel.
import { deliveryPay, MOST_LETTERS } from '../rules/a-full-satchel-is-heavier.js';
import { newWaysOpened } from '../rules/a-delivery-changes-the-map-for-good.js';
import { LETTERS } from '../letters/letter-list.js';
import { CHANGES } from '../letters/what-each-delivery-changes.js';
import { part, show, write } from './printed-parts.js';

export class LetterInHand {
  constructor(page) {
    this.plate = part(page, 'plate letter');
    this.stamp = part(this.plate, 'stamp');
    this.pay = part(this.stamp, '', 'span');
    this.stamp.append('STAMPS');
    part(this.plate, 'label', 'div', 'LETTER IN HAND');
    this.to = part(this.plate, 'to slab');
    this.where = part(this.plate, 'where');
    this.satchel = part(this.plate, 'satchel');
    this.slots = Array.from({ length: MOST_LETTERS }, () => part(this.satchel, 'empty', 'i'));
    this.small = part(this.plate, 'small');
  }

  update(game) {
    const { post } = game;
    const letter = LETTERS[post.inHand];
    show(this.stamp, Boolean(letter));
    write(this.to, letter ? letter.to : 'NO LETTER');
    write(this.where, letter ? letter.place : 'Collect more at the post office');
    write(this.pay, letter ? String(deliveryPay(letter.stamps, post.satchel.length - 1)) : '');
    const at = post.satchel.indexOf(post.inHand);
    const hours = letter?.hours ? ` · door opens ${letter.hours === 'dark' ? 'after dark' : 'by daylight'}` : '';
    const ways = newWaysOpened(game.land, CHANGES);
    write(this.small, `${post.delivered.length} delivered · ${post.stamps} stamps${ways ? ` · ${ways} new way${ways > 1 ? 's' : ''}` : ''}${hours}`);
    this.slots.forEach((slot, n) => {
      const kind = n === at ? 'inhand' : n < post.satchel.length ? '' : 'empty';
      if (slot.className !== kind) slot.className = kind;
    });
  }
}
