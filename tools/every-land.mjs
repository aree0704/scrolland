// Every land that the letters can make: in each of them every door is reached by road, every round comes to its end, and
// nothing that was taken is ever used again.
// node tools/every-land.mjs plan 0 3  every state of the roads, asked of the route planner: part 0 of 3
// node tools/every-land.mjs orders    two thousand rounds in any order, some of them with a goose who is faster
// node tools/every-land.mjs ride 0 3  rides whole rounds by road; the eight lands are shared out: this is part 0 of 3
import { LANDMARKS } from '../game/src/landmarks/landmark-list.js';
import { LETTER_COUNT, LETTERS } from '../game/src/letters/letter-list.js';
import { goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { newGame, wayTools } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { changeTheMap } from '../game/src/rules/a-delivery-changes-the-map-for-good.js';
import { isGone, OPENS_AND_CLOSES } from '../game/src/rules/every-letter-opens-and-closes.js';
import { everyoneWritesBack, isTheRoundDone, lettersOfTheRound } from '../game/src/rules/everyone-writes-back.js';
import { A_DAY, ENDINGS, isSettled, nameOfTheLand, PAIRS, rivalOf, theGooseIsFaster, theOtherIsTooLate } from '../game/src/rules/letters-that-exclude-each-other.js';
import { MOST_LETTERS } from '../game/src/rules/a-full-satchel-is-heavier.js';
import { handOverTheLetter, takeWhatWaits } from '../game/src/rules/the-next-address-is-overhead.js';
import { isDoorOpen } from '../game/src/rules/the-lamp-carries-the-day-along.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { CROSSINGS } from '../game/src/roads/road-network.js';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { houses, plants } from './the-whole-land.mjs';

const [, , what = 'plan', part = 0, parts = 1] = process.argv;
const started = Date.now();
const flat = (a, b) => Math.hypot(wayRound(((a.around % 1280) + 1280) % 1280, b.around), a.along - b.along);
const wrong = [];
const fail = (words) => { if (wrong.length < 12) wrong.push(words); process.exitCode = 1; };

/** Every state the roads can be in: each pair undecided or settled either way, each lone letter delivered or not. */
function everyState() {
  const pairs = PAIRS.map(({ sides }) => [null, ...sides.map(([id]) => LETTERS[id].change)]);
  const alone = ['the-avenue', 'bridge-street', 'stone-causeway', 'west-bridge'].map((id) => [null, id]);
  return [...pairs, ...alone].reduce((states, choices) => states.flatMap((state) => choices.map((id) => (id ? [...state, id] : state))), [[]]);
}

function plan() {
  const doors = Object.values(LETTERS);
  const feet = LANDMARKS.map((mark) => ({ id: `ladder of ${mark.id}`, around: mark.ladder[0], along: mark.ladder[1] }));
  const starts = ['post', 'lastPage', 'quayE', 'quayW'].map((id) => ({ id, around: CROSSINGS[id][0], along: CROSSINGS[id][1] }));
  let asked = 0;
  let longest = 0;
  const states = everyState().filter((_, n) => n % Number(parts) === Number(part));
  for (const state of states) {
    const land = { changes: Object.fromEntries(state.map((id) => [id, 1])) };
    const tools = wayTools(land);
    if (state.length && !state.every((id) => !isGone(land, id))) fail(`${state}: two that exclude each other stand together`);
    for (const start of starts) for (const door of start.id === 'post' ? [...doors, ...feet] : doors) {
      asked++;
      const way = tools.findWay(start, door, ['road']);
      if (!way) { fail(`${state}: no road from ${start.id} to ${door.id}`); continue; }
      if (way.ids.some((id) => isGone(land, id))) fail(`${state}: the way to ${door.id} uses ${way.ids.filter((id) => isGone(land, id))}, which is gone`);
      const end = way.points.at(-1);
      // the ladder of Bridge Street stands on its deck, which can be ridden up to the raised leaves
      if (flat({ around: end[0], along: end[1] }, door) > (door.id === 'ladder of bridge' ? 70 : 45)) fail(`${state}: the road ends ${flat({ around: end[0], along: end[1] }, door).toFixed(0)} m before ${door.id}`);
      longest = Math.max(longest, way.length);
    }
  }
  console.log(`${states.length} lands, ${asked} ways asked for, the longest ${longest.toFixed(0)} m`);
}

/** A round on paper: letters are handed over in any order that the satchel allows. */
function orders() {
  const names = new Map();
  let geese = 0;
  for (let round = 0; round < 2000; round++) {
    const random = seededRandom(round + 1);
    const { post, land } = newGame();
    for (let n = 0; n < 200 && !isTheRoundDone(post, Object.keys(LETTERS)); n++) {
      if (random() < 0.12) {
        const first = theGooseIsFaster(post, A_DAY + 1);
        if (first) {
          geese++;
          if (!changeTheMap(land, LETTERS[first.carried].change)) fail(`round ${round}: the goose changed nothing with ${first.carried}`);
        }
      }
      if (isTheRoundDone(post, Object.keys(LETTERS))) break;
      if (!post.satchel.length) takeWhatWaits(post, LETTERS, MOST_LETTERS);
      const id = post.satchel[Math.floor(random() * post.satchel.length)];
      if (!id) { fail(`round ${round}: nothing left to carry after ${post.delivered}`); break; }
      const rival = rivalOf(id);
      if (rival && !post.satchel.includes(rival)) fail(`round ${round}: ${id} came without ${rival}`);
      handOverTheLetter(post, LETTERS, (letter) => letter.id === id, () => true, () => 1);
      if (!changeTheMap(land, LETTERS[id].change)) fail(`round ${round}: ${id} changed nothing`);
      theOtherIsTooLate(post, id);
      takeWhatWaits(post, LETTERS, MOST_LETTERS);
    }
    const name = nameOfTheLand(post);
    if (!isTheRoundDone(post, Object.keys(LETTERS)) || !name) fail(`round ${round}: never done, ${Object.keys(LETTERS).filter((id) => !isSettled(post, id))}`);
    if (post.refused.length !== PAIRS.length || post.delivered.length !== lettersOfTheRound(post, LETTER_COUNT)) fail(`round ${round}: ${post.delivered.length} carried, ${post.refused.length} too late`);
    if (!everyoneWritesBack(post, Object.keys(LETTERS)).length) fail(`round ${round}: nobody writes back`);
    for (const id of Object.keys(land.changes)) for (const thing of OPENS_AND_CLOSES[id]?.takes ?? []) if (land.changes[thing] !== undefined) fail(`round ${round}: ${id} and ${thing} both happened`);
    names.set(name, (names.get(name) ?? 0) + 1);
  }
  if (names.size !== ENDINGS) fail(`${names.size} of ${ENDINGS} endings seen`);
  console.log(`2000 rounds in any order, ${geese} pairs settled by the goose, ${names.size} lands: ${[...names].map(([name, many]) => `${name} ${many}`).join(', ')}`);
}

/** Rides one whole round by road with the real rules. sides: which letter of each pair goes first. */
function rideTheRound(sides) {
  const game = newGame({ houses, plants });
  const { rider } = game;
  const STEP = 1 / 30;
  const losers = PAIRS.map((pair, n) => pair.sides[1 - sides[n]][0]);
  let setBacks = 0;
  while (!isTheRoundDone(game.post, Object.keys(LETTERS)) && game.time < 9000) {
    const { post } = game;
    // the one that is to win a quarrel is carried before its rival; everything else in the order it came
    post.inHand = post.satchel.find((id) => rivalOf(id) && !losers.includes(id)) ?? post.satchel.find((id) => !losers.includes(id)) ?? null;
    game.askAgain = 0;
    game.choice = 'road';
    const id = post.inHand;
    if (!id) return { failed: `no letter after ${post.delivered.length}` };
    const letter = LETTERS[id];
    let limit = 0;
    while (post.satchel.includes(id) && limit < 460) {
      const away = flat(rider, letter);
      const isShut = !isDoorOpen(letter.hours, game.lamp.along, letter.along);
      const line = game.route?.points;
      const controls = isShut && away < 6 ? { ...idle(), push: rider.speed > 0.5 ? -1 : 0 } : away < 34 || !line ? goStraightTo(rider, letter, 5) : rideTheRoute(rider, line, true);
      stepTheGame(game, controls, STEP);
      if (game.events.splice(0).some(({ kind }) => kind === 'set-back')) setBacks++;
      if (!(isShut && away < 34)) limit += STEP;
    }
    if (post.satchel.includes(id)) return { failed: `${id}: ${flat(rider, letter).toFixed(0)} m away at ${rider.around.toFixed(0)},${rider.along.toFixed(0)}, height ${rider.height.toFixed(1)}, ${rider.mode}` };
  }
  return { name: nameOfTheLand(game.post), delivered: game.post.delivered.length, byGoose: game.post.byGoose, setBacks, minutes: game.time / 60, metres: game.counts.metres };
}

function ride() {
  for (let n = Number(part); n < 8; n += Number(parts)) {
    const sides = [n & 1, (n >> 1) & 1, (n >> 2) & 1];
    const round = rideTheRound(sides);
    if (round.failed) { fail(`${sides}: ${round.failed}`); continue; }
    console.log(`${round.name}: ${round.delivered} letters carried${round.byGoose.length ? `, ${round.byGoose} by the goose` : ''} in ${round.minutes.toFixed(0)} min, ${(round.metres / 1000).toFixed(1)} km, ${round.setBacks} set-backs`);
  }
}

({ plan, orders, ride })[what]();
for (const words of wrong) console.log(`FAILED ${words}`);
console.log(`${process.exitCode ? 'FAILED' : 'ok'} ${((Date.now() - started) / 1000).toFixed(1)} s`);
