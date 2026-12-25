// How the ride feels now, bottom left: speed, the wound spring, and a slice through the tube with your height and weight.
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { whereYouAreBound } from '../rules/plant-your-own-flag.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { LETTERS } from '../letters/letter-list.js';
import { part, write } from './printed-parts.js';

const SIZE = 256;

export class SpeedSpringAndWeight {
  constructor(page) {
    this.plate = part(page, 'plate feel');
    this.canvas = part(this.plate, '', 'canvas');
    this.canvas.width = this.canvas.height = SIZE;
    this.pen = this.canvas.getContext('2d');
    const speed = part(this.plate, 'speed slab');
    this.speed = part(speed, '', 'span');
    part(speed, '', 'small', 'km/h');
    this.spring = part(this.plate, 'spring');
    this.wound = part(this.spring);
    this.note = part(this.plate, 'row');
    this.note.style.top = '4.85rem';
    this.height = part(this.plate, 'row');
    this.height.style.top = '6.15rem';
    this.weight = part(this.plate, 'row');
    this.weight.style.top = '7.35rem';
    // in the weightless middle one figure counts, and it is printed large
    const alone = part(this.plate, 'alone slab');
    part(alone, '', 'small', 'WEIGHT');
    this.share = part(alone, '', 'span');
  }

  update(game) {
    const { rider } = game;
    const weight = weightAtHeight(rider.height);
    const speed = rider.mode === 'air' ? rider.airSpeed : Math.abs(rider.speed);
    write(this.speed, String(Math.round(speed * 3.6)));
    this.wound.style.width = `${Math.round(rider.spring * 100)}%`;
    this.spring.classList.toggle('full', rider.spring > 0.985);
    const state = rider.mode === 'air' ? (rider.wake ? 'GEESE CARRY YOU' : rider.stalling ? 'STALLING' : rider.warm > 1 ? 'WARM AIR LIFTS' : rider.wings > 0.5 ? 'WINGS OPEN' : 'FALLING FREE')
      : rider.freewheel ? `SPRING ${Math.round(rider.spring * 100)}% WINDING` : `SPRING ${Math.round(rider.spring * 100)}%`;
    write(this.note, state);
    write(this.height, `HEIGHT ${Math.max(0, Math.round(rider.height))}\u00a0m`);
    write(this.weight, `WEIGHT ${Math.round(weight * 100)}%`);
    write(this.share, `${Math.round(weight * 100)}%`);
    this.drawTheSlice(rider, weight, whereYouAreBound(game, LETTERS));
  }

  /** The tube cut across: you are always at the bottom of it, the address wherever it hangs. */
  drawTheSlice(rider, weight, letter) {
    const { pen } = this;
    const c = SIZE / 2;
    const r = c - 16;
    pen.clearRect(0, 0, SIZE, SIZE);
    const fill = pen.createRadialGradient(c, c, 4, c, c, r);
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(1, '#a9d0da');
    pen.fillStyle = fill;
    pen.beginPath();
    pen.arc(c, c, r, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = 'rgba(38,37,46,.28)';
    pen.lineWidth = 2;
    for (const share of [0.33, 0.66]) {
      pen.beginPath();
      pen.arc(c, c, r * share, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.strokeStyle = '#26252e';
    pen.lineWidth = 17;
    pen.beginPath();
    pen.arc(c, c, r, 0, Math.PI * 2);
    pen.stroke();
    pen.strokeStyle = '#8fb06a';
    pen.lineWidth = 10;
    pen.stroke();
    const y = c + r - 6 - (r - 6) * (rider.height / RADIUS);
    if (letter) {
      const turn = wayRound(rider.around, letter.around) / RADIUS;
      const at = [c + Math.sin(turn) * r, c + Math.cos(turn) * r];
      pen.strokeStyle = '#e0241b';
      pen.lineWidth = 8;
      pen.setLineDash([16, 10]);
      pen.beginPath();
      const way = Math.abs(turn) < 0.05 ? 0 : turn;
      pen.arc(c, c, r, Math.PI / 2, Math.PI / 2 - way, way > 0);
      pen.stroke();
      pen.setLineDash([]);
      pen.fillStyle = '#e0241b';
      pen.strokeStyle = '#fffaf0';
      pen.lineWidth = 5;
      pen.fillRect(at[0] - 17, at[1] - 12, 34, 24);
      pen.strokeRect(at[0] - 17, at[1] - 12, 34, 24);
    }
    // you: a figure that shrinks to a feather as the weight goes
    pen.strokeStyle = '#26252e';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(c, c + r - 8);
    pen.lineTo(c, y);
    pen.stroke();
    pen.fillStyle = '#e0241b';
    pen.strokeStyle = '#fffaf0';
    pen.lineWidth = 5;
    pen.beginPath();
    pen.arc(c, Math.min(y - 8, c + r - 20), 13, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#26252e';
    pen.fillRect(c - 7, c - 2, 14, 4);
    pen.fillRect(c - 2, c - 7, 4, 14);
  }
}
