// The small map, top right: the painted land itself, opened flat about the rider. What lies ahead in the world lies ahead here.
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
const [RED, TEAL, PAPER, INK] = ['#e0241b', '#0b8594', '#fffaf0', '#26252e'];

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

  /** Takes a small copy of the painted sheet, in the colours the land has. Done again after repainting. */
  draw(sheet) {
    this.copy = document.createElement('canvas');
    this.copy.width = WIDE;
    this.copy.height = HIGH;
    const pen = this.copy.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.filter = 'saturate(1.12)';
    pen.drawImage(sheet.canvas, 0, 0, WIDE, HIGH);
    pen.filter = 'none';
  }

  /** Lines in paper first and then in ink, so that they stand out from every field. */
  trace(steps, [paper, wide], [color, thin]) {
    const { pen } = this;
    for (const [style, width] of [[paper, wide], [color, thin]]) {
      pen.strokeStyle = style;
      pen.lineWidth = width;
      pen.beginPath();
      steps(pen);
      pen.stroke();
    }
  }

  /** Your own flag: a red swallowtail on its pole. */
  drawYourFlag(x, y) {
    const { pen } = this;
    this.trace(() => { pen.moveTo(x, y); pen.lineTo(x, y - 34); }, [PAPER, 9], [INK, 4]);
    pen.fillStyle = RED;
    pen.strokeStyle = PAPER;
    pen.lineWidth = 3;
    pen.beginPath();
    for (const [dx, dy] of [[1, -34], [31, -34], [23, -25], [31, -16], [1, -16]]) pen.lineTo(x + dx, y + dy);
    pen.closePath();
    pen.fill();
    pen.stroke();
  }

  /** North is the bright end of the world: up on the small map, up on the large one, ahead when you leave the post office. */
  drawNorth() {
    const { pen } = this;
    const [x, y] = [30, 34];
    pen.fillStyle = PAPER;
    pen.beginPath();
    pen.arc(x, y + 2, 25, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = INK;
    pen.beginPath();
    for (const [dx, dy] of [[0, -21], [8, -7], [-8, -7]]) pen.lineTo(x + dx, y + dy);
    pen.fill();
    pen.font = '400 24px "Alfa Slab One", serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.fillText('N', x, y + 19);
  }

  /** You: a red arrowhead that points the way you face, with its name beside it. */
  drawYou(rider, y) {
    const { pen } = this;
    const x = WIDE / 2;
    pen.save();
    pen.translate(x, y);
    pen.rotate(rider.heading);
    pen.fillStyle = INK;
    pen.strokeStyle = PAPER;
    pen.lineWidth = 7;
    pen.beginPath();
    for (const [dx, dy] of [[0, -23], [16, 17], [0, 8], [-16, 17]]) pen.lineTo(dx, dy);
    pen.closePath();
    pen.stroke();
    pen.fill();
    pen.restore();
    pen.font = '400 30px "Alfa Slab One", serif';
    pen.textAlign = 'right';
    pen.textBaseline = 'middle';
    pen.strokeStyle = PAPER;
    pen.lineWidth = 8;
    const at = [x - 24, Math.max(20, Math.min(HIGH - 20, y + 4))];
    pen.strokeText('YOU', ...at);
    pen.fillText('YOU', ...at);
  }

  drawLetter([x, y], inHand, color = RED) {
    const { pen } = this;
    const [w, h] = inHand ? [44, 31] : [18, 13];
    pen.fillStyle = inHand ? color : PAPER;
    pen.strokeStyle = inHand ? PAPER : INK;
    pen.lineWidth = inHand ? 5 : 2.5;
    pen.fillRect(x - w / 2, y - h / 2, w, h);
    pen.strokeRect(x - w / 2, y - h / 2, w, h);
    pen.beginPath();
    pen.moveTo(x - w / 2, y - h / 2);
    pen.lineTo(x, y + 1);
    pen.lineTo(x + w / 2, y - h / 2);
    pen.stroke();
  }

  update(game, seconds) {
    this.wait -= seconds;
    if (this.wait > 0) return;
    this.wait = 0.12;
    const { pen } = this;
    const { rider, post, line } = game;
    const shift = WIDE / 2 - rider.around * SCALE;
    for (const x of [shift - WIDE, shift, shift + WIDE]) if (x < WIDE && x > -WIDE) pen.drawImage(this.copy, x, 0);
    const px = (around) => WIDE / 2 + wayRound(rider.around, ((around % AROUND) + AROUND) % AROUND) * SCALE;
    const py = (along) => HIGH - along * SCALE;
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
      pen.fillStyle = INK;
      pen.beginPath();
      for (const [dx, dy] of [[0, -11], [7, 5], [-7, 5]]) pen.lineTo(x + dx, y + dy);
      pen.fill();
    }
    const along = (points) => () => {
      let before = null;
      for (const [a, l] of points) {
        const x = px(a);
        if (before === null || Math.abs(x - before) > WIDE / 2) pen.moveTo(x, py(l));
        else pen.lineTo(x, py(l));
        before = x;
      }
    };
    const { rival } = game;
    if (rival) this.trace(along(rival.points), [PAPER, 15], [TEAL, 8]);
    if (line?.points.length > 1) this.trace(along(line.points), [PAPER, 17], [RED, 10]);
    const where = (id) => {
      // an address at the very edge of the sheet is drawn whole
      const [x, y] = [px(LETTERS[id].around), py(LETTERS[id].along)];
      return [Math.max(24, Math.min(WIDE - 24, x)), y];
    };
    for (const id of post.satchel) if (id !== post.inHand && id !== rival?.letter) this.drawLetter(where(id), false);
    if (rival) this.drawLetter(where(rival.letter), true, TEAL);
    if (game.flag) this.drawYourFlag(px(game.flag.around), py(game.flag.along));
    else if (LETTERS[post.inHand]) this.drawLetter(where(post.inHand), true);
    this.drawYou(rider, py(rider.along));
    this.drawNorth();
  }
}
