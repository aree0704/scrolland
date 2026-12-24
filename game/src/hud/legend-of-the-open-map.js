// What is printed beside and on the land when it lies open: every letter, the finds, the read figures, and you.
import { DISTRICTS } from '../districts/district-list.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { FINDS } from '../discovery/find-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { part, show, write } from './printed-parts.js';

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
    for (const one of [this.left, this.right]) one.style.opacity = Math.min(1, open * 2.2).toFixed(2);
    this.list(game);
    const used = new Set();
    const put = (element, place, high = 3) => {
      const seen = camera.view(place, high);
      show(element, seen.shown);
      if (seen.shown) element.style.cssText = `left:${seen.x.toFixed(1)}px;top:${(seen.y - (element.classList.contains('dot') ? 0 : window.innerHeight * 0.016)).toFixed(1)}px`;
    };
    put(this.you, game.rider, 2);
    for (const id of [...game.post.satchel, ...game.post.delivered]) {
      const letter = LETTERS[id];
      const isDone = game.post.delivered.includes(id);
      put(this.pin(id, isDone ? 'done' : id === game.post.inHand ? 'you' : '', letter.to.replace(/^THE /, '')), letter);
      used.add(id);
    }
    for (const find of FINDS) {
      const known = game.discovery.found.includes(find.id) || (find.figure && game.discovery.read.includes(find.figure));
      if (!known) continue;
      put(this.pin(find.id, 'dot', ''), find);
      used.add(find.id);
    }
    for (const [id, element] of this.pins) if (!used.has(id)) show(element, false);
  }

  list(game) {
    const { post, discovery } = game;
    const state = `${post.satchel.join()}|${post.delivered.join()}|${post.inHand}|${discovery.read.join()}|${discovery.found.length}|${discovery.climbed.length}`;
    if (state === this.state) return;
    this.state = state;
    this.letters.replaceChildren();
    for (const id of post.satchel) part(this.letters, id === post.inHand ? 'hand' : '', 'li', LETTERS[id].place);
    for (const id of post.delivered.slice(-6).reverse()) part(this.letters, 'done', 'li', LETTERS[id].place);
    write(this.lettersNote, `${post.delivered.length} of ${Object.keys(LETTERS).length} delivered. Red is in your hand, blue has arrived.`);
    this.figures.replaceChildren();
    for (const figure of FIGURES) if (discovery.read.includes(figure.id)) part(this.figures, 'done', 'li', `The wood is ${figure.reads.toLowerCase().replace(' i', ' i')}`);
    if (!discovery.read.length) part(this.figures, '', 'li', 'Woods hide pictures: look up');
    write(this.findsNote, `${discovery.read.length} of ${FIGURES.length} woods read, ${discovery.found.length} of ${FINDS.length} finds, ${discovery.climbed.length} of ${DISTRICTS.length} landmarks climbed.`);
  }
}
