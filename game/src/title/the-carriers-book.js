// The carrier's own book, beside the pause page: what this round has come to so far, every number out of the game itself.
import { FINDS } from '../discovery/find-list.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { part, show, write } from '../hud/printed-parts.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTER_COUNT } from '../letters/letter-list.js';
import { answersCarried, roundNow } from '../rules/everyone-writes-back.js';
import { openedAndClosed } from '../rules/every-letter-opens-and-closes.js';
import { nameOfTheLand } from '../rules/letters-that-exclude-each-other.js';
import { GEAR } from '../rules/stamps-buy-better-gear.js';

const MOST_LINES = 15;

/** The lines of the book for a game: [what, how much]. What has not happened yet is left out, but for the letters. */
export function linesOfTheBook({ post, discovery, counts, time, land }) {
  const opened = openedAndClosed(land).length;
  const answers = answersCarried(post, LETTER_COUNT);
  const saved = post.secondsSaved ?? 0;
  const lines = [
    ['Letters delivered', post.delivered.length - answers, ` of ${roundNow(post, LETTER_COUNT)}`],
    ['Ways opened', opened],
    ['Closed for good', opened],
    ['The goose was first', post.byGoose?.length ?? 0],
    ['Answers carried', answers],
    ['Let go in the air', counts.byAir],
    ['Most in one flight', counts.mostInOneFlight > 1 ? counts.mostInOneFlight : 0],
    ['Ahead of the road by', saved, null, clock(saved)],
    ['Times through the middle', counts.crossings],
    ['Kilometres', Math.round(counts.metres / 100) / 10],
    ['Time on the round', Math.floor(time), null, clock(time)],
    ['Landmarks climbed', discovery.climbed.length, ` of ${LANDMARKS.length}`],
    ['Woods read', discovery.read.length, ` of ${FIGURES.length}`],
    ['Things found', discovery.found.length, ` of ${FINDS.length}`],
    ['Gear', post.gear.length, ` of ${GEAR.length}`],
  ];
  return lines.filter(([, number], n) => n === 0 || number > 0).map(([what, number, of, words]) => [what, words ?? `${number}${of ?? ''}`]);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export class TheCarriersBook {
  constructor(page) {
    const sheet = part(page, 'plate book');
    part(sheet, '', 'h2', 'YOUR ROUND SO FAR');
    this.carrier = part(sheet, 'carrier slab');
    const list = part(sheet, 'lines');
    this.rows = Array.from({ length: MOST_LINES }, () => ({ what: part(list, '', 'span'), number: part(list, 'slab', 'b') }));
  }

  /** Writes the book up to this moment. */
  writeUp(game) {
    // once its three quarrels are settled the land has a name of its own
    const called = nameOfTheLand(game.post);
    write(this.carrier, `${game.name || 'HARE'}, CARRIER${called ? ` OF ${called}` : ''}`);
    const lines = linesOfTheBook(game);
    this.rows.forEach(({ what, number }, n) => {
      for (const element of [what, number]) show(element, n < lines.length);
      if (n >= lines.length) return;
      write(what, lines[n][0]);
      write(number, lines[n][1]);
    });
  }
}
