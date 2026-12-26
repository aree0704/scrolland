// Where a letter has closed a way a dark plate says so, for good: over a drowned road, a barred lane, a cold field.
import { straightAcross } from '../rules/the-map-is-the-world-unrolled.js';
import { openedAndClosed } from '../rules/every-letter-opens-and-closes.js';
import { theChoiceInHand } from '../rules/letters-that-exclude-each-other.js';
import { groundHeight } from '../world/ground.js';
import { part, show, write } from './printed-parts.js';

/** From how near the plate of a lost way is hung out, and how high above the ground its foot stands. */
const NEAR = 170;
const HIGH = 4;

export class PlateWhereAWayWasLost {
  constructor(page) {
    this.plate = part(page, 'plate lost');
    this.what = part(this.plate, 'what slab');
    part(this.plate, 'ever', 'div', 'CLOSED FOR GOOD');
    show(this.plate, false);
  }

  /** The nearest lost way in the picture, if it is near enough and no other plate hangs there. */
  update({ land, rider, post }, camera, isMapOpen, others = []) {
    const [w, h] = [window.innerWidth, window.innerHeight];
    let best = null;
    // while two letters are to choose between, their cards say it, and the land stays free of plates
    if (!isMapOpen && !theChoiceInHand(post)) for (const { closes, was: [around, along] } of openedAndClosed(land)) {
      const place = { around, along, height: Math.max(0, groundHeight(around, along)) };
      const away = straightAcross(rider, place);
      if (away > NEAR || away < 12 || (best && best.away < away)) continue;
      const seen = camera.view(place, HIGH);
      if (seen.shown && seen.y > h * 0.22 && seen.y < h * 0.8 && seen.x > w * 0.1 && seen.x < w * 0.9) best = { away, seen, closes };
    }
    show(this.plate, Boolean(best));
    if (!best) return;
    write(this.what, best.closes.split(',')[0]);
    this.plate.style.left = `${best.seen.x.toFixed(1)}px`;
    this.plate.style.top = `${best.seen.y.toFixed(1)}px`;
    const mine = this.plate.getBoundingClientRect();
    const isInTheWay = others.some((plate) => {
      const { left, right, top, bottom, width } = plate.getBoundingClientRect();
      return width && mine.left < right && mine.right > left && mine.top < bottom && mine.bottom > top;
    });
    if (isInTheWay) show(this.plate, false);
  }
}
