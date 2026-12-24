// The two end-papers that close the roll: a wind rose where the map begins, a bright quiet sky where it ends.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from '../districts/district-list.js';

const SIZE = 2048;
const HALF = SIZE / 2;
const FACE = '"Alfa Slab One", serif';

/** Writes words along a circle, letter by letter, feet outwards: upright to whoever stands on the ground below them. */
function writeRound(pen, words, turn, radius, size, spread = 1.06) {
  pen.font = `400 ${size}px ${FACE}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  const wide = [...words].map((letter) => (pen.measureText(letter).width * spread) / radius);
  let at = turn - wide.reduce((sum, w) => sum + w, 0) / 2;
  [...words].forEach((letter, n) => {
    pen.save();
    pen.rotate(-(at + wide[n] / 2));
    pen.fillText(letter, 0, radius);
    pen.restore();
    at += wide[n];
  });
}

function ringLine(pen, radius, width, color, alpha = 1) {
  pen.globalAlpha = alpha;
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  pen.arc(0, 0, radius, 0, Math.PI * 2);
  pen.stroke();
  pen.globalAlpha = 1;
}

/** A pointed ray, one half light and one half dark, as engravers draw them. */
function ray(pen, turn, inner, outer, half, light, dark) {
  pen.save();
  pen.rotate(turn);
  for (const side of [-1, 1]) {
    pen.fillStyle = side < 0 ? light : dark;
    pen.beginPath();
    pen.moveTo(0, outer);
    pen.lineTo(side * half, inner);
    pen.lineTo(0, inner * 0.5);
    pen.fill();
  }
  pen.restore();
}

/** Coloured fields round the edge, one over the ground of each district near this end, with its name. */
function districtsRound(pen) {
  const row = DISTRICTS.filter((district) => district.along < 700);
  row.forEach((district, n) => {
    // whoever looks at this end has turned round: their right is the other way
    const turnOf = (around) => -(around / AROUND) * Math.PI * 2;
    const next = row[(n + 1) % row.length];
    const last = row[(n + row.length - 1) % row.length];
    const half = (a, b) => (((b - a) % AROUND) + AROUND) % AROUND / 2;
    const from = turnOf(district.around - half(last.around, district.around));
    const to = turnOf(district.around + half(district.around, next.around));
    pen.fillStyle = district.ground[0];
    pen.globalAlpha = 0.85;
    pen.beginPath();
    // canvas angles run clockwise from the right, ours run the other way from the bottom
    pen.arc(0, 0, 1000, Math.PI / 2 - from, Math.PI / 2 - to, false);
    pen.arc(0, 0, 820, Math.PI / 2 - to, Math.PI / 2 - from, true);
    pen.fill();
    pen.globalAlpha = 0.95;
    pen.fillStyle = district.ink;
    writeRound(pen, district.name, turnOf(district.around), 955, 118);
    pen.globalAlpha = 1;
  });
}

/** The far end of the tube, which is all the sky there is: a bright, quiet disc with a low sun in it and the faintest of wind roses. */
function printTheBrightEnd(pen) {
  const wash = pen.createRadialGradient(0, HALF * 0.1, 30, 0, 0, HALF);
  ['#ffffff', '#fffdf3', '#fbfbf3', '#eff6f8', '#dcecf4'].forEach((color, n) => wash.addColorStop(n / 4, color));
  pen.fillStyle = wash;
  pen.fillRect(-HALF, -HALF, SIZE, SIZE);
  pen.globalAlpha = 0.2;
  for (let n = 0; n < 16; n++) ray(pen, (n / 16) * Math.PI * 2, 150, n % 2 ? 420 : n % 4 ? 560 : 760, n % 2 ? 26 : 48, '#ffffff', '#b9d6e2');
  pen.globalAlpha = 1;
  ringLine(pen, 860, 5, '#a9c9d6', 0.45);
}

/** The printed picture. bright: the far end, lit from behind like a window. */
export function printTheEndPaper(bright) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  pen.translate(HALF, HALF);
  if (bright) printTheBrightEnd(pen);
  else printTheNearEnd(pen);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The end behind the post office: the title of the map, its wind rose, and each district named above its ground. */
function printTheNearEnd(pen) {
  const ink = '#4a4030';
  const wash = pen.createRadialGradient(0, 0, 40, 0, 0, HALF);
  const stops = ['#f6eed8', '#efe4c6', '#e4d7b2', '#d2c298'];
  stops.forEach((color, n) => wash.addColorStop(n / 3, color));
  pen.fillStyle = wash;
  pen.fillRect(-HALF, -HALF, SIZE, SIZE);
  districtsRound(pen);
  for (const [r, width, alpha] of [[1006, 30, 0.9], [820, 10, 0.75], [800, 4, 0.7], [560, 8, 0.45], [545, 3, 0.45]]) ringLine(pen, r, width, ink, alpha);
  // the degrees
  for (let n = 0; n < 128; n++) {
    pen.save();
    pen.rotate((n / 128) * Math.PI * 2);
    pen.fillStyle = ink;
    pen.globalAlpha = 0.6;
    pen.fillRect(-(n % 8 ? 2 : 5), n % 8 ? 780 : 752, n % 8 ? 4 : 10, n % 8 ? 20 : 48);
    pen.restore();
  }
  pen.globalAlpha = 0.9;
  for (let n = 0; n < 16; n++) if (n % 2) ray(pen, (n / 16) * Math.PI * 2, 215, 530, 40, '#fbf5e4', '#c8933f');
  for (let n = 0; n < 8; n++) if (n % 2) ray(pen, (n / 8) * Math.PI * 2, 200, 640, 62, '#f8f1dc', '#2f7f88');
  for (let n = 0; n < 4; n++) ray(pen, (n / 4) * Math.PI * 2, 185, 740, 84, '#f8f1dc', '#22405f');
  pen.globalAlpha = 1;
  pen.fillStyle = '#f8f1dc';
  pen.beginPath();
  pen.arc(0, 0, 178, 0, Math.PI * 2);
  pen.fill();
  for (const [r, width] of [[178, 9], [160, 3]]) ringLine(pen, r, width, ink, 0.8);
  pen.fillStyle = ink;
  pen.globalAlpha = 0.8;
  for (const turn of [0, 0.5, 1, 1.5]) writeRound(pen, 'SCROLLAND', (turn + 0.25) * Math.PI, 700, 92);
  pen.globalAlpha = 1;
}
