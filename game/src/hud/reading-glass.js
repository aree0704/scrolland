// The reading glass: while you look up, woods that hide a picture carry a question mark, and a ring fills as you read one.
import { READING_TIME, isReading } from '../rules/figures-only-seen-from-overhead.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { part, show, write } from './printed-parts.js';

const NEAREST = 170;
const FARTHEST = 760;

export class ReadingGlass {
  constructor(page) {
    this.rings = FIGURES.map((figure) => {
      const ring = part(page, 'glass');
      const mark = part(ring, 'mark slab', 'span', '?');
      show(ring, false);
      return { figure, ring, mark };
    });
  }

  update(game, camera, lookUp, isMapOpen) {
    const { discovery, rider } = game;
    const reads = !isMapOpen && isReading(rider, lookUp);
    const focal = window.innerHeight / (2 * Math.tan((camera.frame.fov * Math.PI) / 360));
    for (const { figure, ring, mark } of this.rings) {
      const seen = reads && !discovery.read.includes(figure.id) ? camera.view(figure) : null;
      const isThere = Boolean(seen?.shown) && seen.metres > NEAREST && seen.metres < FARTHEST;
      show(ring, isThere);
      if (!isThere) continue;
      const share = discovery.gazeAt === figure.id ? Math.min(1, discovery.gaze / READING_TIME) : 0;
      const across = Math.max(window.innerHeight * 0.09, (figure.size * 2.5 * focal) / seen.metres);
      ring.style.width = ring.style.height = `${across.toFixed(0)}px`;
      ring.style.left = `${seen.x.toFixed(1)}px`;
      ring.style.top = `${seen.y.toFixed(1)}px`;
      ring.style.setProperty('--read', share.toFixed(3));
      ring.classList.toggle('held', share > 0);
      write(mark, share > 0 ? 'HOLD STILL' : '?');
    }
  }
}
