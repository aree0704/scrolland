// What is printed beside and on the land when it lies open: every letter, the finds, the read figures, and you.
import { DISTRICTS } from '../districts/district-list.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { FINDS } from '../discovery/find-list.js';
import { THINGS_TO_TELL } from '../discovery/what-people-know.js';
import { answersCarried, roundNow } from '../rules/everyone-writes-back.js';
import { openedAndClosed } from '../rules/every-letter-opens-and-closes.js';
import { nameOfTheLand } from '../rules/letters-that-exclude-each-other.js';
import { changeById } from '../letters/what-each-delivery-changes.js';
import { GEAR } from '../rules/stamps-buy-better-gear.js';
import { LETTERS } from '../letters/letter-list.js';
import { sizeOfThePiece } from '../people/stand-on-the-open-map.js';
import { COUNTERS } from '../travel/things-to-use.js';
import { part, show, write } from './printed-parts.js';

/** From here on the sheet lies still enough to be read: names and lists come out. */
const FLAT = 0.9;

export class LegendOfTheOpenMap {
  constructor(page) {
    this.left = part(page, 'plate mapside left');
    part(this.left, '', 'h2', 'LETTERS');
    this.letters = part(this.left, '', 'ul');
    this.lettersNote = part(this.left, '', 'p');
    this.right = part(page, 'plate mapside right');
    part(this.right, '', 'h2', 'NOTICED');
    this.figures = part(this.right, '', 'ul');
    this.findsNote = part(this.right, '', 'p');
    part(this.right, '', 'h2', 'AT THE MARKETS');
    this.gear = part(this.right, 'gear', 'ul');
    // while the land still unrolls there is only one large figure on each side of it
    this.figuresOf = Object.fromEntries([['opened', this.left, 'WAYS OPENED'], ['closed', this.right, 'CLOSED FOR GOOD']].map(([id, side, words]) => {
      const row = part(side, `figure ${id}`);
      const many = part(row, 'slab', 'b');
      part(row, '', 'span', words);
      return [id, many];
    }));
    this.marks = part(page, '');
    this.you = part(this.marks, 'mapmark you', 'div', 'YOU');
    this.pins = new Map();
    this.all = [this.left, this.right, this.marks];
    this.all.forEach((one) => show(one, false));
  }

  pin(id, kind, text) {
    if (!this.pins.has(id)) this.pins.set(id, part(this.marks, `mapmark ${kind}`, 'div', text));
    const element = this.pins.get(id);
    if (element.kind !== kind) {
      element.kind = kind;
      element.className = `mapmark ${kind}`;
    }
    write(element, text);
    return element;
  }

  update(game, camera, open) {
    const isOpen = open > 0.02;
    this.all.forEach((one) => show(one, isOpen));
    if (!isOpen) return;
    const isFlat = open > FLAT;
    for (const one of [this.left, this.right]) {
      one.style.opacity = Math.min(1, open * 2.4).toFixed(2);
      one.classList.toggle('unrolling', !isFlat);
    }
    this.marks.className = isFlat ? '' : 'unrolling';
    this.list(game);
    const used = new Set();
    const rem = Math.min(window.innerWidth * 0.0125, window.innerHeight * 0.02);
    const taken = [];
    // nothing is printed across the piece that stands where you are
    const feet = camera.view(game.rider);
    const crown = camera.view(game.rider, sizeOfThePiece(open) * 2.6);
    const tallPiece = feet.y - crown.y;
    const isOnThePiece = ({ x, y }) => !isFlat && y < feet.y + 8 && y > crown.y && x > feet.x - tallPiece * 0.55 && x < feet.x + tallPiece * 0.34;
    // nor across the large figures at the edges
    const plates = isFlat ? [] : [this.left, this.right].map((one) => one.getBoundingClientRect());
    const isOnAPlate = ({ x, y }) => plates.some((box) => x > box.left - rem && x < box.right + rem && y > box.top - rem && y < box.bottom + rem);
    const put = (element, place, high = 3) => {
      const seen = camera.view(place, high);
      const isSeen = seen.shown && (element === this.you || !(isOnThePiece(seen) || (!element.classList.contains('you') && isOnAPlate(seen))));
      show(element, isSeen);
      if (!isSeen) return;
      if (element.classList.contains('dot')) {
        element.style.cssText = `left:${seen.x.toFixed(1)}px;top:${seen.y.toFixed(1)}px`;
        return;
      }
      // a name that would lie on another one stands on a longer stem
      const isYou = element.classList.contains('you');
      if (!isFlat && !isYou) {
        // on the moving sheet the other letters are only seals, without a name
        element.style.cssText = `left:${seen.x.toFixed(1)}px;top:${seen.y.toFixed(1)}px`;
        return;
      }
      const big = isYou ? (isFlat ? 1.5 : 3.3) : 1;
      const half = (element.textContent.length * 0.29 + 0.6) * rem * big;
      const tall = 1.75 * rem * big;
      let stem = 0.8 * rem;
      for (let n = 0; n < 5; n++) {
        const y = seen.y - stem;
        const other = taken.find((one) => Math.abs(one.x - seen.x) < one.half + half && y - tall < one.y && y > one.y - one.tall);
        if (!other) break;
        stem = seen.y - (other.y - other.tall) + 0.25 * rem;
      }
      // the piece stands on its own place: while it is large its plate lies at its feet
      if (!isFlat && element === this.you) {
        element.style.cssText = `left:${seen.x.toFixed(1)}px;top:${(seen.y + tall * 1.08).toFixed(1)}px;--stem:0px`;
        return;
      }
      taken.push({ x: seen.x, y: seen.y - stem, half, tall });
      element.style.cssText = `left:${seen.x.toFixed(1)}px;top:${(seen.y - stem).toFixed(1)}px;--stem:${stem.toFixed(1)}px`;
    };
    put(this.you, game.rider, 2);
    if (game.flag) {
      put(this.pin('flag', 'you', 'YOUR FLAG'), game.flag);
      used.add('flag');
    }
    const { inHand, satchel, delivered } = game.post;
    for (const id of new Set([...(inHand ? [inHand] : []), ...satchel, ...delivered])) {
      const letter = LETTERS[id];
      const isDone = delivered.includes(id) && !satchel.includes(id);
      put(this.pin(id, isDone ? 'done' : id === inHand && !game.flag ? 'you' : '', letter.to.replace(/^THE /, '')), letter);
      used.add(id);
    }
    // every letter has two marks: a green cross where its way opened, a red one where it closed another for good
    for (const { id, closes, was } of openedAndClosed(game.land)) {
      const [around, along] = changeById[id].at;
      put(this.pin(`opened-${id}`, 'dot opened', '+'), { around, along });
      const name = closes.split(',')[0].replace(/^THE /, '');
      put(this.pin(`closed-${id}`, isFlat ? 'closed' : 'dot closed', isFlat ? `× ${name}` : '×'), { around: was[0], along: was[1] });
      used.add(`opened-${id}`).add(`closed-${id}`);
    }
    for (const find of FINDS) {
      const known = game.discovery.found.includes(find.id) || (find.figure && game.discovery.read.includes(find.figure));
      if (!known) continue;
      put(this.pin(find.id, 'dot', ''), find);
      used.add(find.id);
    }
    for (const thing of THINGS_TO_TELL) {
      const { heard, read, found } = game.discovery;
      if (!heard.includes(thing.id) || read.includes(thing.id) || found.includes(thing.id)) continue;
      put(this.pin(`heard-${thing.id}`, 'dot ask', '?'), thing);
      used.add(`heard-${thing.id}`);
    }
    COUNTERS.forEach((counter, n) => {
      if (game.post.gear.includes(counter.piece.id)) return;
      put(this.pin(`market${n}`, 'dot stall', ''), counter);
      used.add(`market${n}`);
    });
    for (const [id, element] of this.pins) if (!used.has(id)) show(element, false);
  }

  list(game) {
    const { post, discovery } = game;
    const state = `${post.satchel.join()}|${post.delivered.join()}|${post.inHand}|${discovery.read.join()}|${discovery.found.length}|${discovery.climbed.length}|${post.gear.length}|${Object.keys(game.land.changes).length}`;
    if (state === this.state) return;
    this.state = state;
    const both = openedAndClosed(game.land).length;
    const figures = { opened: both, closed: both };
    for (const [id, many] of Object.entries(figures)) write(this.figuresOf[id], String(many));
    this.letters.replaceChildren();
    for (const id of post.satchel) part(this.letters, id === post.inHand ? 'hand' : '', 'li', LETTERS[id].place);
    for (const id of post.delivered.slice(-6).reverse()) part(this.letters, 'done', 'li', LETTERS[id].place);
    const written = Object.keys(LETTERS).length;
    const answers = answersCarried(post, written);
    const all = roundNow(post, written);
    const called = nameOfTheLand(post);
    write(this.lettersNote, `${post.delivered.length - answers} of ${all} delivered${answers ? `, ${answers} answer${answers > 1 ? 's' : ''} carried` : ''}. ${called ? `This land is ${called}.` : `${both} ways opened, ${both} closed for good.`}`);
    this.gear.replaceChildren();
    for (const { id, name, price, district } of GEAR) {
      const mine = post.gear.includes(id);
      const what = name.toLowerCase().replace(/^an? /, '');
      part(this.gear, mine ? 'done' : '', 'li', `${what[0].toUpperCase()}${what.slice(1)}: ${mine ? 'yours' : `${DISTRICTS[district].name[0]}${DISTRICTS[district].name.slice(1).toLowerCase()}, ${price}`}`);
    }
    this.figures.replaceChildren();
    for (const figure of FIGURES) if (discovery.read.includes(figure.id)) part(this.figures, 'done', 'li', `The wood is ${figure.reads.toLowerCase().replace(' i', ' i')}`);
    if (!discovery.read.length) part(this.figures, '', 'li', 'Woods hide pictures: look up');
    const noticed = `${discovery.read.length} of ${FIGURES.length} woods read, ${discovery.found.length} of ${FINDS.length} finds, ${discovery.climbed.length} of ${DISTRICTS.length} landmarks climbed.`;
    write(this.findsNote, `${noticed} ${discovery.isPrinted ? 'You are on the stamp.' : 'Notice it all, and the land prints you.'}`);
  }
}
