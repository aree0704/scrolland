// Points at places all over the open map: every flag stands on dry, open ground, and a rider by road comes to it.
// node tools/flags-anywhere.mjs [how many are ridden to]
import { goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { newGame, whatToSave } from '../game/src/play/new-game.js';
import { planOnTheMap } from '../game/src/play/plan-the-way.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { ALONG, AROUND, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { mendAKeptDay } from '../game/src/saving/mend-a-kept-day.js';
import { whatIsUnderfoot } from '../game/src/travel/what-is-underfoot.js';
import { houses, plants } from './the-whole-land.mjs';

const RIDDEN = Number(process.argv[2] ?? 60);
const POINTED = 400;
const STEP = 1 / 30;
let seed = 5;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);
let wrong = 0;
const check = (words, isGood, detail) => {
  if (!isGood) wrong++;
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${words}: ${detail}`);
};

const game = newGame({ houses, plants });
const moved = [];
const bad = [];
for (let n = 0; n < POINTED; n++) {
  const finger = { around: chance() * AROUND, along: chance() * ALONG };
  game.flag = null;
  planOnTheMap(game, { finger });
  const { flag } = game;
  // a finger on a door picks its letter instead
  if (!flag) continue;
  moved.push(flat(flag, finger));
  const { wet } = whatIsUnderfoot(game.land, flag.around, flag.along, flag.height + 0.5);
  if (wet || !game.route || game.walls.isInside(flag.around, flag.along, flag.height + 1, 0.2)) bad.push(`${flag.around.toFixed(0)},${flag.along.toFixed(0)}${wet ? ' wet' : ''}`);
}
moved.sort((a, b) => a - b);
check('flags stand on dry ground in the open, with a way to them', !bad.length, `${moved.length} planted, ${bad.length} wrong ${bad.slice(0, 4).join(' ')}`);
check('most stand just where the finger was', moved[Math.floor(moved.length * 0.6)] < 6, `${moved.filter((metres) => metres < 6).length} within 6 m, half within ${moved[moved.length >> 1].toFixed(0)} m, nine in ten within ${moved[Math.floor(moved.length * 0.9)].toFixed(0)} m, the farthest ${moved.at(-1).toFixed(0)} m`);

const late = [];
let setBacks = 0;
let metres = 0;
for (let n = 0; n < RIDDEN; n++) {
  const day = newGame({ houses, plants });
  while (!day.flag) planOnTheMap(day, { finger: { around: chance() * AROUND, along: chance() * ALONG } });
  const { flag } = day;
  day.events.length = 0;
  let isThere = false;
  for (let t = 0; t < 420 && !isThere; t += STEP) {
    const isNear = flat(day.rider, flag) < 24 || !day.route;
    stepTheGame(day, isNear ? goStraightTo(day.rider, flag, 5) : rideTheRoute(day.rider, day.route.points, true), STEP);
    for (const { kind } of day.events.splice(0)) {
      if (kind === 'flag-reached') isThere = true;
      if (kind === 'set-back') setBacks++;
    }
  }
  metres += day.counts.metres;
  if (!isThere) late.push(`${flag.around.toFixed(0)},${flag.along.toFixed(0)} (rider ${flat(day.rider, flag).toFixed(0)} m off at ${day.rider.around.toFixed(0)},${day.rider.along.toFixed(0)})`);
  else if (day.flag || !day.post.inHand) wrong++;
}
check('riders come to their flags', !late.length, `${RIDDEN - late.length} of ${RIDDEN}, ${Math.round(metres / RIDDEN)} m on average, ${setBacks} set back ${late.slice(0, 5).join('; ')}`);

const door = LETTERS[game.post.satchel[1]];
planOnTheMap(game, { finger: { around: door.around + 6, along: door.along - 6 } });
check('a finger on a door picks its letter', !game.flag && game.post.inHand === door.id, game.post.inHand);
planOnTheMap(game, { finger: { around: 300, along: 700 } });
const again = newGame({ houses, plants, saved: mendAKeptDay(JSON.parse(JSON.stringify(whatToSave(game)))) });
check('the flag still stands the next day', again.flag && flat(again.flag, game.flag) < 0.1 && again.flag.to === game.flag.to, JSON.stringify(again.flag));
planOnTheMap(game, { nextLetter: true });
check('Q goes back to the letter in hand', !game.flag && game.post.inHand === door.id && game.route?.letter === door.id, `${game.route?.letter}`);
process.exitCode = wrong ? 1 : 0;
