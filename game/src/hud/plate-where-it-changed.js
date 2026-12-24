// A second plate, for a short while: it hangs where the last delivery is changing the land.
import { straightAcross } from '../rules/the-map-is-the-world-unrolled.js';
import { metres, part, show, write } from './printed-parts.js';

export class PlateWhereItChanged {
  constructor(page) {
    this.plate = part(page, 'plate address changed');
    this.what = part(this.plate, 'who');
    this.far = part(this.plate, 'far slab');
    show(this.plate, false);
  }

  /** place: { title, around, along, height, reach }, or null when nothing is new. Returns whether it hangs in the picture. */
  update(place, game, camera, isMapOpen) {
    const seen = place && !isMapOpen && camera.view(place, 4);
    const [w, h] = [window.innerWidth, window.innerHeight];
    const isSeen = Boolean(seen) && seen.shown && seen.y > h * 0.3 && seen.y < h * 0.8 && seen.x > w * 0.12 && seen.x < w * 0.88;
    show(this.plate, isSeen);
    if (!isSeen) return false;
    write(this.what, place.title);
    write(this.far, metres(straightAcross({ ...game.rider }, place)));
    this.plate.style.left = `${seen.x.toFixed(1)}px`;
    // over a picture on the ground it hangs at the upper edge, not on the picture
    const clear = ((place.reach ?? 0) * h) / (2 * Math.tan((camera.frame.fov * Math.PI) / 360) * seen.metres);
    this.plate.style.top = `${Math.max(h * 0.24, seen.y - clear - h * 0.032).toFixed(1)}px`;
    return true;
  }
}
