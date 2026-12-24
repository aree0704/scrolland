// While you look up, every landmark in the picture gets a small flag with its name, how far it is and whether you have climbed it.
import { landmarksInView } from '../rules/a-landmark-in-every-view.js';
import { straightAcross } from '../rules/the-map-is-the-world-unrolled.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { metres, part, show, write } from './printed-parts.js';

/** How steeply you must look up before the names come out. */
const LOOKING_UP = 0.45;

export class NamesOfTheLandmarks {
  constructor(page) {
    this.flags = new Map(LANDMARKS.map((mark) => {
      const flag = part(page, 'landmark');
      const lines = { flag, name: part(flag, '', 'b'), far: part(flag, '', 'span') };
      show(flag, false);
      return [mark.id, lines];
    }));
  }

  update(game, camera, lookUp, isMapOpen) {
    const isUp = lookUp > LOOKING_UP && !isMapOpen;
    const { rider } = game;
    const seen = isUp ? landmarksInView(LANDMARKS, (mark) => camera.view({ around: mark.around, along: mark.along, height: mark.foot + mark.top[2] }), (mark) => straightAcross(rider, { ...mark, height: mark.foot })) : [];
    const shown = new Set();
    const taken = [];
    const [w, h] = [window.innerWidth, window.innerHeight];
    const you = camera.view({ around: rider.around, along: rider.along, height: rider.height }, 1.6);
    for (const { mark, metres: away, x, y } of seen) {
      if (Math.abs(x - you.x) < h * 0.17 && y > you.y - h * 0.22) continue;
      // nothing over the panels at the edges, and no flag over another
      if (away < 60 || x < w * 0.25 || x > w * 0.74 || y < h * 0.12 || y > h * 0.74) continue;
      if (taken.some((other) => Math.abs(other.x - x) < h * 0.2 && Math.abs(other.y - y) < h * 0.07)) continue;
      taken.push({ x, y });
      shown.add(mark.id);
      const { flag, name, far } = this.flags.get(mark.id);
      write(name, mark.name.toUpperCase());
      write(far, `${metres(away)}${game.discovery.climbed.includes(mark.id) ? ' · climbed' : ''}`);
      flag.style.left = `${x.toFixed(1)}px`;
      flag.style.top = `${y.toFixed(1)}px`;
    }
    for (const [id, { flag }] of this.flags) show(flag, shown.has(id));
  }
}
