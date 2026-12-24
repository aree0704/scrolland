// The ways to the next address, bottom right: each with its metres and its price; the chosen one is the red line on the land.
import { aheadOfTheRoad } from '../rules/beat-the-road-and-be-paid-for-it.js';
import { metres, part, show, write } from './printed-parts.js';

const MOST = 4;

export class TheWaysAndTheirCost {
  constructor(page) {
    this.plate = part(page, 'plate ways');
    this.head = part(this.plate, 'head', 'div', 'PICK YOUR ROAD');
    this.clock = part(this.head, 'clock', 'span');
    this.rows = Array.from({ length: MOST }, () => {
      const row = part(this.plate, 'way');
      return { row, n: part(row, 'n'), name: part(row, 'name slab'), metres: part(row, 'metres slab'), cost: part(row, 'cost') };
    });
  }

  update(game) {
    // the open ways in the order of their number keys, then at most one that a letter has yet to open
    const open = game.options.filter((option) => option.open);
    const shut = game.options.filter((option) => !option.open).slice(0, 1);
    const list = [...open, ...shut].slice(0, open.length > 2 ? Math.min(MOST, open.length) : 3);
    show(this.plate, list.length > 0);
    // nobody times a ride to your own flag
    const left = game.flag ? null : aheadOfTheRoad(game.post);
    show(this.clock, left !== null && left > 0);
    if (left > 0) write(this.clock, `BEAT IT: ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`);
    this.rows.forEach(({ row, n, name, metres: far, cost }, i) => {
      const option = list[i];
      show(row, Boolean(option));
      if (!option) return;
      const chosen = option.open && option.kind === (game.route?.kind ?? game.choice);
      row.classList.toggle('chosen', chosen);
      // a way that a letter is opening right now counts up before your eyes
      const coming = !option.open && option.grown > 0;
      row.classList.toggle('shut', !option.open && !coming);
      row.classList.toggle('coming', coming);
      write(n, option.open ? String(i + 1) : coming ? '+' : '×');
      write(name, option.label);
      write(far, option.metres ? metres(option.metres) : coming ? `${Math.round(game.tools.howFar(option.kind) * 100)}%` : 'SHUT');
      write(cost, this.priceOf(option));
    });
  }

  priceOf(option) {
    if (option.kind === 'leap' && !option.high && option.climb) return `NEED ${option.need}\u00a0m UP: ${option.climb.name.toUpperCase().replace(/^THE /, '')}`;
    return option.cost.replace(/(\d) (m|s|min)\b/g, '$1\u00a0$2');
  }
}
