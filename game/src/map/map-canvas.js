// A drawing sheet the size of the land: metres in, pixels out, and everything near the seam is drawn on both sides of it.
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';

/** An empty canvas; a worker has no page to take one from. */
export function newCanvas(width, height) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}

/** Opens a sheet with so many pixels to the metre. */
export function openMapCanvas(perMetre) {
  const canvas = newCanvas(Math.round(AROUND * perMetre), Math.round(ALONG * perMetre));
  const pen = canvas.getContext('2d', { willReadFrequently: false });
  const px = (around) => around * perMetre;
  const py = (along) => (ALONG - along) * perMetre;

  /** Runs a drawing step once, or twice when its span of `around` crosses the seam. */
  const acrossSeam = (low, high, draw) => {
    for (const shift of [-AROUND, 0, AROUND]) {
      if (high + shift < -20 || low + shift > AROUND + 20) continue;
      pen.save();
      pen.translate(shift * perMetre, 0);
      draw();
      pen.restore();
    }
  };
  const trace = (points, close) => {
    pen.beginPath();
    points.forEach(([a, l], n) => (n ? pen.lineTo(px(a), py(l)) : pen.moveTo(px(a), py(l))));
    if (close) pen.closePath();
  };
  const span = (points) => {
    let low = Infinity;
    let high = -Infinity;
    for (const [a] of points) { low = Math.min(low, a); high = Math.max(high, a); }
    return [low, high];
  };
  return {
    canvas, pen, perMetre, px, py, acrossSeam,
    fill(points, color) {
      const [low, high] = span(points);
      acrossSeam(low, high, () => { trace(points, true); pen.fillStyle = color; pen.fill(); });
    },
    line(points, color, metres, { dash = null, close = false, cap = 'round', alpha = 1 } = {}) {
      const [low, high] = span(points);
      acrossSeam(low - metres, high + metres, () => {
        trace(points, close);
        pen.globalAlpha = alpha;
        pen.strokeStyle = color;
        pen.lineWidth = metres * perMetre;
        pen.lineCap = cap;
        pen.lineJoin = 'round';
        pen.setLineDash(dash ? dash.map((d) => d * perMetre) : []);
        pen.stroke();
      });
    },
    spot(around, along, radius, color, alpha = 1) {
      acrossSeam(around - radius, around + radius, () => {
        pen.globalAlpha = alpha;
        pen.fillStyle = color;
        pen.beginPath();
        pen.arc(px(around), py(along), radius * perMetre, 0, Math.PI * 2);
        pen.fill();
      });
    },
    softSpot(around, along, radius, color, alpha) {
      acrossSeam(around - radius, around + radius, () => {
        const glow = pen.createRadialGradient(px(around), py(along), 0, px(around), py(along), radius * perMetre);
        glow.addColorStop(0, `rgba(${color},${alpha})`);
        glow.addColorStop(0.55, `rgba(${color},${alpha * 0.55})`);
        glow.addColorStop(1, `rgba(${color},0)`);
        pen.fillStyle = glow;
        pen.fillRect(px(around - radius), py(along + radius), radius * 2 * perMetre, radius * 2 * perMetre);
      });
    },
  };
}
