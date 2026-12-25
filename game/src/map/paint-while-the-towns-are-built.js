// Painting the map takes as long as all the rest of the land: it is done by a second pair of hands while the towns are built.
import { openMapCanvas } from './map-canvas.js';
import { PIXELS_PER_METRE } from './paint-the-map.js';

/** Longer than this nobody waits for the other desk: the map is then painted here. */
const PATIENCE = 20000;

/** Sends for the painter. Resolves to the finished sheet, or to null where a browser has no such helper. */
export function sendForThePainter() {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(null);
  return new Promise((done) => {
    let painter = null;
    const finish = (sheet) => {
      clearTimeout(late);
      painter?.terminate();
      done(sheet);
    };
    const late = setTimeout(() => finish(null), PATIENCE);
    try {
      painter = new Worker(new URL('./painter-at-the-next-desk.js', import.meta.url), { type: 'module' });
      painter.onerror = (event) => {
        event.preventDefault();
        finish(null);
      };
      painter.onmessage = ({ data }) => {
        const sheet = openMapCanvas(PIXELS_PER_METRE);
        sheet.pen.drawImage(data, 0, 0);
        data.close();
        finish(sheet);
      };
    } catch {
      finish(null);
    }
  });
}
