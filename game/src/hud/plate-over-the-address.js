// One plate that hangs at the next address, wherever it is on the land: how far through the air, and over whose head.
import { RADIUS, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { whereItHangs } from '../rules/the-next-address-is-overhead.js';
import { groundHeight } from '../world/ground.js';
import { LETTERS } from '../letters/letter-list.js';
import { metres, part, show, write } from './printed-parts.js';

export class PlateOverTheAddress {
  constructor(page) {
    this.plate = part(page, 'plate address');
    this.who = part(this.plate, 'who');
    this.far = part(this.plate, 'far slab');
  }

  update(game, camera, isMapOpen) {
    const letter = LETTERS[game.post.inHand];
    const { rider } = game;
    if (!letter || isMapOpen) return show(this.plate, false);
    const height = groundHeight(letter.around, letter.along);
    const away = straightAcross({ ...rider }, { around: letter.around, along: letter.along, height });
    if (away < 16) return show(this.plate, false);
    show(this.plate, true);
    const turn = (wayRound(rider.around, letter.around) / RADIUS) * (180 / Math.PI);
    const seen = camera.view({ around: letter.around, along: letter.along, height }, 4);
    const [w, h] = [window.innerWidth, window.innerHeight];
    write(this.far, `${metres(away)} ${whereItHangs(turn)}`);
    const isSeen = seen.shown && seen.y > h * 0.1 && seen.y < h * 0.84;
    write(this.who, isSeen ? `NEXT LETTER: ${letter.to}` : `NEXT LETTER: ${letter.to} · HOLD V TO LOOK UP`);
    this.plate.classList.toggle('away', !isSeen);
    // out of the picture the plate waits at the edge on the side where the address is
    const half = this.plate.offsetWidth / 2 || 120;
    const x = isSeen ? seen.x : w / 2 + Math.sign(turn) * (Math.abs(turn) > 150 ? 0 : w * 0.2);
    const tall = this.plate.offsetHeight || 60;
    const stem = h * 0.032;
    const y = isSeen ? seen.y - stem : h * 0.2;
    const below = isSeen && y - tall < h * 0.085;
    this.plate.classList.toggle('below', below);
    this.plate.style.left = `${Math.max(half + 8, Math.min(w - half - 8, x)).toFixed(1)}px`;
    this.plate.style.top = `${(below ? seen.y + stem : y).toFixed(1)}px`;
    return null;
  }
}
