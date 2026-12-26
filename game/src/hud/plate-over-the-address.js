// One plate that hangs at the next address, wherever it is on the land: how far through the air, and over whose head.
import { RADIUS, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { whereYouAreBound } from '../rules/plant-your-own-flag.js';
import { whereItHangs } from '../rules/the-next-address-is-overhead.js';
import { groundHeight } from '../world/ground.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { metres, part, show, write } from './printed-parts.js';

export class PlateOverTheAddress {
  /** kind: '' for the letter in hand, 'other' for the one that excludes it. */
  constructor(page, kind = '') {
    this.isOther = kind === 'other';
    this.plate = part(page, `plate address ${kind}`.trim());
    this.who = part(this.plate, 'who');
    this.far = part(this.plate, 'far slab');
  }

  /** beside: how wide the plate of the letter is, which it must leave room for. rival: the other letter. first: the plate already hung. */
  update(game, camera, isMapOpen, beside = 0, rival = null, first = null) {
    const bound = this.isOther ? rival : whereYouAreBound(game, LETTERS);
    const { rider } = game;
    if (!bound || isMapOpen) return show(this.plate, false);
    const { around, along } = bound;
    const height = bound.height ?? groundHeight(around, along);
    const away = straightAcross({ ...rider }, { around, along, height });
    if (away < 16) return show(this.plate, false);
    show(this.plate, true);
    const turn = (wayRound(rider.around, around) / RADIUS) * (180 / Math.PI);
    const seen = camera.view({ around, along, height }, 4);
    // an address in a landmark goes by the landmark's name: that is the shape to ride towards
    const mark = LANDMARKS.find(({ name }) => bound.place?.startsWith(name));
    const isAChoice = this.isOther || Boolean(game.rival);
    const who = game.flag ? bound.to : `${isAChoice ? bound.to : 'NEXT LETTER'}: ${mark ? mark.name.toUpperCase() : bound.to}`;
    const [w, h] = [window.innerWidth, window.innerHeight];
    write(this.far, `${metres(away)} ${whereItHangs(turn, rider.height)}`);
    const isSeen = seen.shown && seen.y > h * 0.1 && seen.y < h * 0.84;
    // one address out of the picture is enough to wait at the edge
    if (this.isOther && !isSeen) return show(this.plate, false);
    write(this.who, isSeen || Math.abs(turn) < 70 || rider.height > 60 ? who : onYourKeys(`${who} · HOLD V TO LOOK UP`));
    this.plate.classList.toggle('away', !isSeen);
    // out of the picture the plate waits at the edge on the side where the address is
    const half = this.plate.offsetWidth / 2 || 120;
    let x = isSeen ? seen.x : w / 2 + Math.sign(turn) * (Math.abs(turn) > 150 ? 0 : w * 0.2);
    const tall = this.plate.offsetHeight || 60;
    // what hangs overhead stands on the land above it in the picture: a longer pole leaves that ground in sight
    const isOverhead = isSeen && Math.abs(turn) > 110;
    const stem = isOverhead ? Math.max(h * 0.032, Math.min(h * 0.1, seen.y - tall - h * 0.09)) : h * 0.032;
    this.plate.style.setProperty('--stem', `${stem.toFixed(1)}px`);
    let y = isSeen ? seen.y - stem : h * 0.2;
    // of two plates the second one hangs below its place, if that is not overhead, so that they keep out of each other's way
    const below = isSeen && (y - tall < h * 0.085 || (this.isOther && !isOverhead && seen.y < h * 0.5));
    // the plate never covers the rider: it steps aside, then has no stem
    const you = camera.view({ around: rider.around, along: rider.along, height: rider.height }, 1.3);
    const wide = h * 0.13;
    let aside = false;
    if (isSeen && !below && Math.abs(you.x - x) < half + wide && y > you.y - h * 0.24 && y - tall < you.y + h * 0.16) {
      aside = true;
      x = you.x + (seen.x <= you.x ? -1 : 1) * (half + wide * 1.5);
      y = Math.min(y, you.y - h * 0.02);
    }
    // it hangs beside its pole, on the side that the red line does not come from
    const last = isSeen && !aside ? this.whereTheLineComesFrom(game, camera) : null;
    const lean = last === null ? 0 : this.isOther && below ? Math.sign(seen.x - w / 2) || 1 : seen.x < last ? -1 : 1;
    x += lean * half * 0.86;
    this.plate.style.setProperty('--pole', `${50 - lean * 43}%`);
    this.plate.classList.toggle('aside', aside);
    this.plate.classList.toggle('below', below);
    // high up it keeps clear of the letter on the left and the small map on the right
    const rem = Math.min(w * 0.0125, h * 0.02);
    const leftEdge = y < rem * 20 ? Math.max(rem * 17.4, beside + rem * 1.8) : 8;
    const rightEdge = (below ? seen.y + stem : y - tall) < rem * 22.4 ? rem * 15.8 : 8;
    const left = Math.max(half + leftEdge, Math.min(w - half - rightEdge, x));
    const top = below ? seen.y + stem : y;
    this.plate.style.left = `${left.toFixed(1)}px`;
    this.plate.style.top = `${top.toFixed(1)}px`;
    // two plates never lie on each other: the second one gives way
    const red = first?.getBoundingClientRect();
    if (red?.width && left - half < red.right + 8 && left + half > red.left - 8 && (below ? top : top - tall) < red.bottom + 8 && (below ? top + tall : top) > red.top - 8) show(this.plate, false);
    return null;
  }

  /** How far to the right in the picture the red line lies some way before it arrives; null when that cannot be seen. */
  whereTheLineComesFrom({ line, flag, rival }, camera) {
    const points = (this.isOther ? rival : line)?.points ?? [];
    if (flag || points.length < 8) return null;
    const [around, along, height] = points[Math.max(0, points.length - 1 - Math.ceil(points.length * 0.12))];
    const seen = camera.view({ around, along, height });
    return seen.ahead ? seen.x : null;
  }
}
