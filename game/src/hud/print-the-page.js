// Puts all printed parts over the picture and keeps them up to date.
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { LETTERS } from '../letters/letter-list.js';
import { TheChoiceBetweenTwoLetters } from './the-choice-between-two-letters.js';
import { LegendOfTheOpenMap } from './legend-of-the-open-map.js';
import { LetterInHand } from './letter-in-hand.js';
import { NamesOfTheLandmarks } from './names-of-the-landmarks.js';
import { NewsAndPrompts } from './news-and-prompts.js';
import { PlateOverTheAddress } from './plate-over-the-address.js';
import { PlateWhereAWayWasLost } from './plate-where-a-way-was-lost.js';
import { PlateWhereItChanged } from './plate-where-it-changed.js';
import { part, show } from './printed-parts.js';
import { ReadingGlass } from './reading-glass.js';
import { SmallMap } from './small-map.js';
import { SpeedSpringAndWeight } from './speed-spring-and-weight.js';
import { Headline } from './the-headline.js';
import { TheWaysAndTheirCost } from './the-ways-and-their-cost.js';
import { printTheCounts } from './true-counts.js';

/** Seconds of standing still after which the plates tell everything they know; on the way they keep to a few large words. */
const AT_REST = 0.8;
/** Seconds in the weightless middle before the plate of the address comes back. */
const FRESH = 2;

export class PrintedPage {
  constructor(screen, world) {
    this.root = part(screen, '');
    this.headline = new Headline(this.root);
    this.hook = this.headline.line;
    this.still = 0;
    this.adrift = 0;
    this.glass = new ReadingGlass(this.root);
    this.landmarks = new NamesOfTheLandmarks(this.root);
    this.address = new PlateOverTheAddress(this.root);
    this.otherAddress = new PlateOverTheAddress(this.root, 'other');
    this.changed = new PlateWhereItChanged(this.root);
    this.lost = new PlateWhereAWayWasLost(this.root);
    this.letter = new LetterInHand(this.root);
    this.map = new SmallMap(this.root, world.sheet);
    this.feel = new SpeedSpringAndWeight(this.root);
    this.ways = new TheWaysAndTheirCost(this.root);
    this.choice = new TheChoiceBetweenTwoLetters(this.root);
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
    this.headline.update(game, isMapOpen, this.hookLeft > 0, seconds);
    this.root.classList.toggle('told', this.headline.isTold);
    this.keepItShort(game.rider, isMapOpen, seconds);
    for (const one of [this.letter, this.map, this.feel]) show(one.plate, !isMapOpen);
    // a map that lies flat is there to plan on: the ways come back and answer to their number keys
    const isPlanning = open > 0.97;
    if (isMapOpen) show(this.ways.plate, isPlanning);
    this.ways.plate.classList.toggle('planning', isPlanning);
    if (isPlanning) this.ways.update(game);
    // a choice between two letters takes the room of the letter in hand: its two cards say all that one says
    const isChoosing = this.choice.update(game, isMapOpen);
    this.root.classList.toggle('choosing', isChoosing);
    this.address.update(game, camera, isMapOpen, this.letter.plate.offsetWidth);
    const rival = isChoosing ? LETTERS[game.rival.letter] : null;
    this.otherAddress.update(game, camera, isMapOpen, 0, rival, this.address.plate);
    if (this.changed.update(game.changedPlace, game, camera, isMapOpen)) for (const { plate } of [this.address, this.otherAddress]) show(plate, false);
    this.lost.update(game, camera, isMapOpen, [this.address.plate, this.otherAddress.plate, this.changed.plate, this.map.plate, this.ways.plate, this.feel.plate]);
    this.landmarks.update(game, camera, lookUp, isMapOpen, [this.address.plate, this.otherAddress.plate, this.lost.plate], rival?.place);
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
    if (this.news.left > 0 && !isMapOpen) for (const { plate } of [this.address, this.otherAddress]) if (plate.getBoundingClientRect().top < window.innerHeight * 0.24) show(plate, false);
  }

  /** On the way the plates are short and large; whoever stops to choose sees every price. High up, height and weight are told. */
  keepItShort(rider, isMapOpen, seconds) {
    const isUnderWay = Math.abs(rider.speed) > 1.5 || ['air', 'rope', 'punt', 'trolley', 'climb'].includes(rider.mode);
    this.still = isUnderWay ? 0 : this.still + seconds;
    this.root.classList.toggle('short', !isMapOpen && this.still < AT_REST);
    this.root.classList.toggle('aloft', ['air', 'rope', 'climb'].includes(rider.mode) || rider.isOnTop === true);
    const isAdrift = !isMapOpen && rider.mode === 'air' && weightAtHeight(rider.height) < 0.45;
    this.adrift = isAdrift ? this.adrift + seconds : 0;
    this.root.classList.toggle('adrift', isAdrift);
    // for the first moments up there nothing is said but that the weight is gone
    this.root.classList.toggle('fresh', isAdrift && this.adrift < FRESH);
  }

  show(isShown) {
    show(this.root, isShown);
  }
}
