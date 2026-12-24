// Puts all printed parts over the picture and keeps them up to date.
import { LegendOfTheOpenMap } from './legend-of-the-open-map.js';
import { LetterInHand } from './letter-in-hand.js';
import { NamesOfTheLandmarks } from './names-of-the-landmarks.js';
import { NewsAndPrompts } from './news-and-prompts.js';
import { PlateOverTheAddress } from './plate-over-the-address.js';
import { PlateWhereItChanged } from './plate-where-it-changed.js';
import { part, show } from './printed-parts.js';
import { ReadingGlass } from './reading-glass.js';
import { SmallMap } from './small-map.js';
import { SpeedSpringAndWeight } from './speed-spring-and-weight.js';
import { TheWaysAndTheirCost } from './the-ways-and-their-cost.js';
import { printTheCounts } from './true-counts.js';

export const HOOK = ['THE WORLD IS A ROLLED-UP MAP. ', 'LOOK UP.'];

export class PrintedPage {
  constructor(screen, world) {
    this.root = part(screen, '');
    this.hook = part(this.root, 'hook slab');
    this.hook.append(HOOK[0]);
    part(this.hook, '', 'em', HOOK[1]);
    this.glass = new ReadingGlass(this.root);
    this.landmarks = new NamesOfTheLandmarks(this.root);
    this.address = new PlateOverTheAddress(this.root);
    this.changed = new PlateWhereItChanged(this.root);
    this.letter = new LetterInHand(this.root);
    this.map = new SmallMap(this.root, world.sheet);
    this.feel = new SpeedSpringAndWeight(this.root);
    this.ways = new TheWaysAndTheirCost(this.root);
    this.legend = new LegendOfTheOpenMap(this.root);
    this.news = new NewsAndPrompts(this.root);
    this.counts = printTheCounts(this.root);
    this.hookLeft = 40;
  }

  tell(event, game) {
    this.news.tell(event, game);
  }

  update(game, camera, open, seconds, lookUp = 0) {
    const isMapOpen = open > 0.02;
    this.hookLeft -= seconds;
    show(this.hook, this.hookLeft > 0 || isMapOpen);
    for (const one of [this.letter, this.map, this.feel]) show(one.plate, !isMapOpen);
    // a map that lies flat is there to plan on: the ways come back and answer to their number keys
    const isPlanning = open > 0.97;
    if (isMapOpen) show(this.ways.plate, isPlanning);
    this.ways.plate.classList.toggle('planning', isPlanning);
    if (isPlanning) this.ways.update(game);
    this.address.update(game, camera, isMapOpen);
    if (this.changed.update(game.changedPlace, game, camera, isMapOpen)) show(this.address.plate, false);
    this.landmarks.update(game, camera, lookUp, isMapOpen);
    this.glass.update(game, camera, lookUp, isMapOpen);
    if (!isMapOpen) {
      this.letter.update(game);
      this.map.update(game, seconds);
      this.feel.update(game);
      this.ways.update(game);
    }
    this.legend.update(game, camera, open);
    this.news.update(game, seconds, isMapOpen, isPlanning);
    // a headline and the address plate never lie on top of each other
    if (this.news.left > 0 && !isMapOpen && this.address.plate.getBoundingClientRect().top < window.innerHeight * 0.24) show(this.address.plate, false);
  }

  show(isShown) {
    show(this.root, isShown);
  }
}
