// Tears kept days in every way a browser or an older map could, opens each one and plays it on for a few seconds.
// Whole days must come back exactly as they were; torn ones must never stop the game from opening.
// node tools/torn-days.mjs [how many]
import { LETTERS } from '../game/src/letters/letter-list.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame, whatToSave } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { mendAKeptDay } from '../game/src/saving/mend-a-kept-day.js';
import { rivalOf } from '../game/src/rules/letters-that-exclude-each-other.js';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { oneLand } from './one-land.mjs';

const HOW_MANY = Number(process.argv[2] ?? 1500);
const STEP = 1 / 20;
const RUBBISH = [null, undefined, -1, 1e9, 'a letter nobody wrote', [], {}, true, [null, 7, {}], ''];
const letters = Object.keys(LETTERS);
const random = seededRandom(4711);
const pick = (list) => list[Math.floor(random() * list.length)];
const copy = (value) => JSON.parse(JSON.stringify(value));

/** A few honest days: the first minutes, the middle, and the round of answers after the last letter. */
function honestDays() {
  const days = [0, 9, letters.length].map((many) => {
    const game = newGame();
    const { post, land } = game;
    if (many) {
      const { arrived, tooLate } = oneLand(many === 9 ? [0, 0, 0] : [1, 0, 1]);
      const isWhole = many === letters.length;
      post.delivered = isWhole ? [...arrived, arrived[3]] : arrived.slice(0, many);
      post.satchel = isWhole ? [arrived[10], arrived[17], arrived[0]] : arrived.slice(many, many + 3);
      post.refused = tooLate.filter((id) => post.delivered.includes(rivalOf(id)));
      Object.assign(post, { inHand: post.satchel[1], stamps: 77, gear: ['spring', 'pole'], ...(isWhole ? { answersWritten: 4 } : {}) });
      for (const id of post.delivered) land.changes[LETTERS[id].change] = 1;
      Object.assign(game.discovery, { read: ['fox'], found: ['tip-fox'], climbed: ['mill'], heard: ['boat'], told: ['door-miller'] });
    }
    for (let t = 0; t < 4; t += STEP) stepTheGame(game, { ...idle(), push: 1 }, STEP);
    return copy(whatToSave(game));
  });
  return days;
}

/** Spoils one thing somewhere in the day. */
function tear(day) {
  let at = day;
  for (let deep = 0; deep < 3; deep++) {
    const names = Object.keys(at);
    if (!names.length) return;
    const name = pick(names);
    const isBranch = at[name] && typeof at[name] === 'object';
    if (isBranch && random() < 0.7) {
      at = at[name];
      continue;
    }
    if (random() < 0.3) delete at[name];
    else at[name] = copy({ it: pick(RUBBISH) }).it;
    return;
  }
}

const wrong = [];
const days = honestDays();
days.forEach((day, n) => {
  const back = copy(whatToSave(newGame({ saved: mendAKeptDay(copy(day)) })));
  for (const name of ['post', 'changes', 'lamp', 'counts', 'time', 'name']) {
    const [one, two] = [day[name], back[name]].map((value) => JSON.stringify(value, value && typeof value === 'object' && !Array.isArray(value) ? undefined : null));
    const same = Object.keys(day[name] ?? {}).every((key) => JSON.stringify(day[name][key]) === JSON.stringify(back[name][key]));
    if (typeof day[name] === 'object' ? !same : one !== two) wrong.push(`day ${n}: ${name} did not come back: ${one} became ${two}`);
  }
  for (const name of ['read', 'found', 'climbed', 'heard', 'told']) if (day.discovery[name].join() !== back.discovery[name].join()) wrong.push(`day ${n}: ${name} did not come back`);
});
console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${days.length} whole days come back as they were`);

let opened = 0;
let refused = 0;
for (let n = 0; n < HOW_MANY; n++) {
  const day = copy(pick(days));
  const tears = 1 + Math.floor(random() * 5);
  for (let k = 0; k < tears; k++) tear(day);
  const torn = JSON.stringify(day);
  try {
    const mended = mendAKeptDay(JSON.parse(torn));
    if (!mended) {
      refused++;
      continue;
    }
    const game = newGame({ saved: mended });
    for (let t = 0; t < 1.5; t += STEP) stepTheGame(game, { ...idle(), push: 1, nextLetter: t > 1 }, STEP);
    const { rider, post, lamp } = game;
    if (![rider.around, rider.along, rider.height, rider.heading, lamp.along, post.stamps, game.time, game.counts.metres].every(Number.isFinite)) throw new Error('something is no number');
    if (!post.satchel.length && !post.delivered.length) throw new Error('no letter and no way to one');
    JSON.stringify(whatToSave(game));
    opened++;
  } catch (error) {
    wrong.push(`${error.message} from ${torn.slice(0, 260)}`);
  }
}
for (const rubbish of [null, 5, 'x', [], {}, { post: null }, { post: 3 }]) if (mendAKeptDay(rubbish) !== null) wrong.push(`${JSON.stringify(rubbish)} was taken for a day`);
console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${HOW_MANY} torn days: ${opened} opened and played on, ${refused} had nothing left to read`);
for (const words of wrong.slice(0, 6)) console.log(`     ${words}`);
process.exit(wrong.length ? 1 : 0);
