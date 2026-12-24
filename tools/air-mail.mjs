// Leaps from every top that offers a door and lets the letter fall when the page says so: does it arrive there by itself?
// node tools/air-mail.mjs
import { landmarkById, topHeight } from '../game/src/landmarks/landmark-list.js';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { flyTo, idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import pairs from '../game/src/routes/proven-leaps.json' with { type: 'json' };
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { houses, plants } from './the-whole-land.mjs';

const STEP = 1 / 30;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** One flight. late: how many seconds the finger needs after the word is given. */
function fly(top, letter, late) {
  const mark = landmarkById[top];
  const game = newGame({ houses, plants });
  const { rider, post } = game;
  Object.assign(post, { satchel: [letter.id], inHand: letter.id, gear: ['lantern'] });
  Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), mode: 'bike', spring: 1, speed: 0, heading: letter.along > mark.top[1] ? 0 : Math.PI });
  for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
  let word = null;
  let from = null;
  for (let t = 0; t < 140; t += STEP) {
    if (game.canLetGo) word ??= t;
    const use = word !== null && from === null && t - word >= late;
    stepTheGame(game, { ...(rider.mode === 'air' ? flyTo(rider, letter) : idle()), use }, STEP);
    for (const event of game.events.splice(0)) {
      if (event.kind === 'letter-let-go') from = { height: rider.height, metres: flat(rider, letter), at: t };
      if (event.kind === 'delivered' && event.byAir) return { ...from, seconds: t - from.at, whole: t, along: Math.abs(letter.along - mark.top[1]), isThere: true };
      if (event.kind === 'letter-came-back') return { ...from, isThere: false };
    }
    if (rider.mode !== 'air' && !game.falling) return { noWord: word === null };
  }
  return { hangs: true };
}

let wrong = 0;
for (const [who, late] of [['at once', 0], ['with slow fingers', 0.7]]) {
  const all = pairs.map(([top, door]) => ({ name: `${top} to ${door}`, ...fly(top, LETTERS[door], late) }));
  const sent = all.filter((one) => one.height);
  const missed = sent.filter((one) => !one.isThere);
  const average = (name) => Math.round(sent.reduce((sum, one) => sum + (one[name] ?? 0), 0) / sent.length);
  const isGood = sent.length > all.length * 0.6 && missed.length <= (late ? sent.length * 0.1 : 0) && !all.some((one) => one.hangs);
  if (!isGood) wrong++;
  console.log(`${isGood ? 'ok  ' : 'FAIL'} let go ${who}: ${sent.length} of ${all.length} flights are given the word, ${sent.length - missed.length} letters arrive; let go ${average('height')} m up and ${average('metres')} m off, ${average('seconds')} s in the air; ${average('whole')} s from the leap to the door ${average('along')} m along the land`);
  const [near, far] = [sent.filter((one) => one.along < 200), sent.filter((one) => one.along >= 200)].map((list) => Math.round(list.reduce((sum, one) => sum + (one.whole ?? 0), 0) / list.length));
  console.log(`  ${near} s to doors nearer than 200 m along, ${far} s to the others`);
  for (const one of missed.slice(0, 5)) console.log(`  missed: ${one.name}, let go ${one.height.toFixed(0)} m up`);
}
/** One flight over two doors: lets the first letter fall, turns to the second door and lets that one fall too. */
function flyOverTwo(top, first, second) {
  const mark = landmarkById[top];
  const game = newGame({ houses, plants });
  const { rider, post } = game;
  Object.assign(post, { satchel: [first.id, second.id], inHand: first.id, gear: ['lantern'], stamps: 0 });
  Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), mode: 'bike', spring: 1, speed: 0, heading: first.along > mark.top[1] ? 0 : Math.PI });
  for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
  const paid = [];
  let sent = 0;
  for (let t = 0; t < 140; t += STEP) {
    if (game.canLetGo) sent++;
    stepTheGame(game, { ...(rider.mode === 'air' ? flyTo(rider, sent ? second : first) : idle()), use: Boolean(game.canLetGo) }, STEP);
    for (const event of game.events.splice(0)) if (event.kind === 'delivered') paid.push(event.byAir ?? 0);
    if (paid.length > 1 || (rider.mode !== 'air' && !game.falling)) break;
  }
  return paid;
}

const doors = Object.values(LETTERS);
const both = new Set();
const landmarks = new Set();
let tried = 0;
for (const [top, door] of pairs) {
  const first = LETTERS[door];
  for (const second of doors.filter((one) => one.id !== door && flat(one, first) < 330)) {
    tried++;
    const paid = flyOverTwo(top, first, second);
    if (paid.length < 2 || paid[1] !== paid[0] * 2) continue;
    both.add([door, second.id].sort().join(' and '));
    landmarks.add(top);
  }
}
const isGood = both.size >= 8;
if (!isGood) wrong++;
console.log(`${isGood ? 'ok  ' : 'FAIL'} two letters in one flight: ${both.size} pairs of doors, from ${[...landmarks].join(', ')} (${tried} flights tried); the second pays double`);
process.exitCode = wrong ? 1 : 0;
