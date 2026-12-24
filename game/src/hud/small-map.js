// The small map, top right: the painted land itself, opened flat about the rider, with the same red line and the same doors.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { howFar } from '../rules/a-delivery-changes-the-map-for-good.js';
import { CANAL, canalAlong } from '../world/land-features.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { part } from './printed-parts.js';

const WIDE = 372;
const SCALE = WIDE / AROUND;
const HIGH = Math.round(ALONG * SCALE);

export class SmallMap {
  constructor(page, sheet) {
    this.plate = part(page, 'plate smallmap');
    this.canvas = part(this.plate, '', 'canvas');
    this.canvas.width = WIDE;
    this.canvas.height = HIGH;
    part(this.plate, 'key', 'div', `${onYourKeys('M')}  UNROLL THE WORLD`);
    this.pen = this.canvas.getContext('2d');
    this.wait = 0;
    this.draw(sheet);
  }

  /** Takes a small copy of the painted sheet, turned as the land is seen when you look up. Done again after repainting. */
  draw(sheet) {
    this.copy = document.createElement('canvas');
    this.copy.width = WIDE;
    this.copy.height = HIGH;
    const pen = this.copy.getContext('2d');
    pen.translate(WIDE, HIGH);
    pen.rotate(Math.PI);
    pen.imageSmoothingQuality = 'high';
    pen.filter = 'saturate(1.12)';
    pen.drawImage(sheet.canvas, 0, 0, WIDE, HIGH);
    pen.filter = 'none';
  }

  /** Your own flag: a red swallowtail on its pole. */
  drawYourFlag(x, y) {
    const { pen } = this;
    for (const [color, wide] of [['#fffaf0', 9], ['#26252e', 4]]) {
      pen.strokeStyle = color;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x, y - 34);
      pen.stroke();
    }
    pen.fillStyle = '#e0241b';
    pen.strokeStyle = '#fffaf0';
    pen.lineWidth = 3;
    pen.beginPath();
    for (const [dx, dy] of [[1, -34], [31, -34], [23, -25], [31, -16], [1, -16]]) pen.lineTo(x + dx, y + dy);
    pen.closePath();
    pen.fill();
    pen.stroke();
  }

  update(game, seconds) {
    this.wait -= seconds;
    if (this.wait > 0) return;
    this.wait = 0.12;
    const { pen } = this;
    const { rider, post, line } = game;
    const shift = WIDE / 2 - (WIDE - rider.around * SCALE);
    for (const x of [shift - WIDE, shift, shift + WIDE]) if (x < WIDE && x > -WIDE) pen.drawImage(this.copy, x, 0);
    const px = (around) => WIDE / 2 - wayRound(rider.around, ((around % AROUND) + AROUND) % AROUND) * SCALE;
    const py = (along) => along * SCALE;
    pen.lineJoin = pen.lineCap = 'round';
    const reached = howFar(game.land, 'canal-fills') * (AROUND / 2);
    if (reached > 0) {
      // the canal turns blue as far as the water has come
      pen.fillStyle = '#35a9bd';
      for (let away = 0; away < reached; away += 4) {
        for (const around of [CANAL.sluice - away, CANAL.sluice + away]) pen.fillRect(px(around) - 1, py(canalAlong(((around % AROUND) + AROUND) % AROUND)) - 3, 3, 6);
      }
    }
    for (const mark of LANDMARKS) {
      const [x, y] = [px(mark.around), py(mark.along)];
      pen.fillStyle = '#26252e';
      pen.beginPath();
      pen.moveTo(x, y - 12);
      pen.lineTo(x + 7, y + 5);
      pen.lineTo(x - 7, y + 5);
      pen.fill();
    }
    if (line?.points.length > 1) {
      for (const [color, wide] of [['#fffaf0', 10], ['#e0241b', 6]]) {
        pen.strokeStyle = color;
        pen.lineWidth = wide;
        pen.beginPath();
        let before = null;
        for (const [a, l] of line.points) {
          const x = px(a);
          if (before === null || Math.abs(x - before) > WIDE / 2) pen.moveTo(x, py(l));
          else pen.lineTo(x, py(l));
          before = x;
        }
        pen.stroke();
      }
    }
    for (const id of post.satchel) {
      const letter = LETTERS[id];
      const inHand = id === post.inHand;
      pen.fillStyle = inHand ? '#e0241b' : '#fffaf0';
      pen.strokeStyle = inHand ? '#fffaf0' : '#26252e';
      pen.lineWidth = 3;
      const [w, h] = inHand ? [30, 21] : [20, 14];
      const [x, y] = [px(letter.around), py(letter.along)];
      pen.fillRect(x - w / 2, y - h / 2, w, h);
      pen.strokeRect(x - w / 2, y - h / 2, w, h);
      pen.beginPath();
      pen.moveTo(x - w / 2, y - h / 2);
      pen.lineTo(x, y + 1);
      pen.lineTo(x + w / 2, y - h / 2);
      pen.stroke();
    }
    if (game.flag) this.drawYourFlag(px(game.flag.around), py(game.flag.along));
    // you: an arrowhead in the middle column
    pen.save();
    pen.translate(WIDE / 2, py(rider.along));
    pen.rotate(Math.PI + rider.heading);
    pen.fillStyle = '#26252e';
    pen.strokeStyle = '#fffaf0';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(0, -17);
    pen.lineTo(12, 13);
    pen.lineTo(0, 6);
    pen.lineTo(-12, 13);
    pen.closePath();
    pen.stroke();
    pen.fill();
    pen.restore();
  }
}
