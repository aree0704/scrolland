// Small flags name the landmarks in the picture: the two that stand out while you ride, every one of them while you look up.
import { landmarksInView } from '../rules/a-landmark-in-every-view.js';
import { AROUND, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { metres, part, show, write } from './printed-parts.js';

/** How steeply you must look up before all the names come out, and how many are out before that. */
const LOOKING_UP = 0.45;
const WHILE_RIDING = 2;
/** With two addresses to choose between their own two plates are names enough. */
const WHILE_CHOOSING = 0;
/** How far apart those two stand, in heights of the picture, and from what share of the way round a landmark hangs. */
const APART = 0.34;
const HANGING = 0.27;

export class NamesOfTheLandmarks {
  constructor(page) {
    this.flags = new Map(LANDMARKS.map((mark) => {
      const flag = part(page, 'landmark');
      const lines = { flag, name: part(flag, '', 'b'), far: part(flag, '', 'span') };
      show(flag, false);
      return [mark.id, lines];
    }));
  }

  /** plates are those of the addresses: no flag may lie on them. alsoBound: the place of the other letter of a choice. */
  update(game, camera, lookUp, isMapOpen, plates = [], alsoBound = '') {
    const { rider } = game;
    const isLooking = lookUp > LOOKING_UP;
    const seen = isMapOpen ? [] : landmarksInView(LANDMARKS, (mark) => camera.view({ around: mark.around, along: mark.along, height: mark.foot + mark.top[2] }), (mark) => straightAcross(rider, { ...mark, height: mark.foot }));
    const bound = game.flag ? null : LETTERS[game.post.inHand]?.place ?? '';
    const shown = new Set();
    const taken = [];
    const [w, h] = [window.innerWidth, window.innerHeight];
    const you = camera.view({ around: rider.around, along: rider.along, height: rider.height }, 1.6);
    // while you ride: two that stand well apart, the outermost first, so that the middle stays open
    if (!isLooking) seen.sort((a, b) => Math.abs(b.x - w / 2) - Math.abs(a.x - w / 2));
    const kept = plates.map((plate) => plate.getBoundingClientRect()).filter(({ width }) => width);
    for (const { mark, metres: away, x, y } of seen) {
      // the red plate already names the one you are bound for
      if (bound?.startsWith(mark.name) || alsoBound.startsWith(mark.name)) continue;
      if (!isLooking && (shown.size >= (alsoBound ? WHILE_CHOOSING : WHILE_RIDING) || taken.some((other) => Math.abs(other.x - x) < h * APART))) continue;
      // what hangs overhead points down, and its flag hangs from the tip
      const hangs = Math.abs(wayRound(rider.around, mark.around)) > AROUND * HANGING;
      const [top, bottom] = hangs ? [y + h * 0.02, y + h * 0.08] : [y - h * 0.08, y - h * 0.02];
      if (kept.some((plate) => x + h * 0.15 > plate.left && x - h * 0.15 < plate.right && bottom > plate.top && top < plate.bottom)) continue;
      if (Math.abs(x - you.x) < h * 0.17 && y > you.y - h * 0.22) continue;
      // nothing over the panels at the edges, and no flag over another
      const isBesideAPlate = (x < w * 0.25 || x > w * 0.74) && (y < h * 0.36 || y > h * 0.72);
      if (away < 60 || x < w * 0.07 || x > w * 0.93 || isBesideAPlate || y < h * 0.14 || y > h * 0.74) continue;
      if (taken.some((other) => Math.abs(other.x - x) < h * 0.2 && Math.abs(other.y - y) < h * 0.07)) continue;
      taken.push({ x, y });
      shown.add(mark.id);
      const { flag, name, far } = this.flags.get(mark.id);
      flag.classList.toggle('hangs', hangs);
      write(name, mark.name.toUpperCase());
      write(far, `${metres(away)}${game.discovery.climbed.includes(mark.id) ? ' · climbed' : ''}`);
      flag.style.left = `${x.toFixed(1)}px`;
      flag.style.top = `${y.toFixed(1)}px`;
    }
    for (const [id, { flag }] of this.flags) show(flag, shown.has(id));
  }
}
