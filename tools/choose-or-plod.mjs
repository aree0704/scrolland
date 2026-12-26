// Two players carry the letters of one round by the real rules. One rides the road every time; the other takes whatever the card says
// is quickest, climbs, leaps, slides, pumps and punts, and lets letters fall from the air. Does choosing pay, and does anybody get stuck?
// Then as many days as you like by whim: any letter next, by any way that is open, wise or not.
// node tools/choose-or-plod.mjs [days]    or tell instead of days: every letter with the way it went
import { LETTER_COUNT, LETTERS } from '../game/src/letters/letter-list.js';
import { flyTo, goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { timeToStepOff } from '../game/src/rules/change-how-you-travel.js';
import { answersCarried, everyoneWritesBack, isTheRoundDone } from '../game/src/rules/everyone-writes-back.js';
import { GEAR } from '../game/src/rules/stamps-buy-better-gear.js';
import { isDoorOpen } from '../game/src/rules/the-lamp-carries-the-day-along.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { groundHeight } from '../game/src/world/ground.js';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { finishTheLand } from './one-land.mjs';
import { houses, plants } from './the-whole-land.mjs';

const STEP = 1 / 30;
const LONGEST_DAY = 5400;
const ANSWERS = 24;
const RIDES = { punt: 'canal', trolley: 'rail', rope: 'rope' };
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** The number key of the quickest way, when it is worth it; the road otherwise. */
function pickTheQuickest({ options }) {
  const open = options.filter((option) => option.open);
  const road = open.findIndex((option) => option.kind === 'road');
  let best = road;
  open.forEach((option, n) => { if (option.seconds && option.seconds < (open[best]?.seconds ?? Infinity) - 3) best = n; });
  return best + 1;
}

/** What the hands do next, by the red line, the prompts and the card alone. day: what this player remembers. */
function hands(game, day) {
  const { rider, post, near, route } = game;
  const door = LETTERS[post.inHand];
  const kind = route?.kind;
  if (rider.mode === 'air') {
    // nothing below for the letter in hand: come down where it is easiest
    return { ...(rider.leapFrom && door ? flyTo(rider, door) : idle()), use: Boolean(game.canLetGo) };
  }
  if (rider.mode === 'hop' || game.waiting) return idle();
  if (RIDES[rider.mode]) {
    day.used = true;
    return { ...idle(), push: 1, use: Boolean(game.canLetGo) || timeToStepOff(game) };
  }
  if (rider.mode === 'climb') return { ...idle(), push: day.goesDown ? -1 : 1, hard: true };
  if (rider.isOnTop) {
    if (kind === 'leap' && !day.used) {
      day.held = (day.held ?? 0) + STEP;
      return { ...idle(), leap: day.held > 0.4 && day.held < 1.3 };
    }
    if (kind === 'rope' && !day.used && near?.kind === 'rope') return { ...idle(), use: true };
    if (kind === 'rope' && !day.used && game.line?.points?.length) return walkAlong(game, rider);
    day.goesDown = true;
    if (near?.kind === 'ladder' && near.down) return { ...idle(), use: true };
    if (rider.isAtRailing) return { ...idle(), leap: !rider.held };
    return walkAlong(game, rider);
  }
  day.goesDown = false;
  day.held = 0;
  if (!door) return idle();
  // the red line may pass a ladder that is not the one it leads to
  const [endAround, endAlong] = route?.points.at(-1) ?? [rider.around, rider.along];
  const isAtTheEnd = Math.hypot(wayRound(rider.around, endAround), endAlong - rider.along) < 14;
  const wantsLadder = (kind === 'leap' || kind === 'rope') && near?.kind === 'ladder' && !near.down && isAtTheEnd;
  const wantsRide = (kind === 'canal' && near?.kind === 'punt') || (kind === 'rail' && near?.kind === 'trolley');
  if (!day.used && (wantsLadder || wantsRide)) return { ...idle(), use: true };
  if (kind === 'leap' && game.options.find((option) => option.kind === 'leap')?.cost.endsWith('LEAP')) {
    day.held = 0;
    day.ground = (day.ground ?? 0) + STEP;
    return { ...idle(), leap: day.ground > 0.4 && day.ground < 1.3 };
  }
  day.ground = 0;
  const away = flat(rider, door);
  if (away < 6 && near?.kind === 'wait') return { ...idle(), use: true };
  if (away < 6 && !isDoorOpen(door.hours, game.lamp.along, door.along)) return { ...idle(), push: rider.speed > 0.5 ? -1 : 0 };
  if (away < 34 && rider.height < groundHeight(rider.around, rider.along) + 6) return goStraightTo(rider, door, 5);
  if (rider.mode === 'walk') return rider.wedged > 0.5 || rider.grade > 0.4 || day.walks-- > 0 ? walkAlong(game, rider) : { ...idle(), mount: true };
  if (rider.wedged > 0.5 && rider.grade > 0.5) {
    day.walks = 90;
    return { ...idle(), mount: true };
  }
  // high enough already, but the spring is slack: a round or two on the spot winds it
  if (route && !route.points.length) return { ...idle(), push: 1, turn: 0.4 };
  return rideTheRoute(rider, route?.points ?? [[door.around, door.along, 0]], kind === 'road');
}

function walkAlong(game, rider) {
  const points = game.line?.points ?? [];
  const next = points.find(([a, l]) => Math.hypot(wayRound(rider.around, a), l - rider.along) > 2.5) ?? points.at(-1);
  return next ? { ...idle(), push: 1, look: Math.atan2(wayRound(rider.around, next[0]), next[1] - rider.along) } : idle();
}

/** The number key of any open way at all. */
const pickAnything = ({ options }, chance) => 1 + Math.floor(chance() * options.filter((option) => option.open).length);

/** chance: with it the player also turns to any letter and takes any way, wise or not. */
function carryThemAll(chooses, chance = null, isAfter = false, whichLand = [0, 0, 0]) {
  const game = newGame({ houses, plants });
  const { post, rider } = game;
  const everyId = Object.keys(LETTERS);
  if (isAfter) {
    // the day after the last page: all the gear is bought, and everyone writes back
    const arrived = finishTheLand(game, whichLand);
    Object.assign(post, { delivered: arrived, satchel: [], inHand: null, gear: GEAR.map((piece) => piece.id) });
    everyoneWritesBack(post, Object.keys(LETTERS));
    post.inHand = post.satchel[0];
  }
  const ways = {};
  const told = [];
  let day = {};
  let hand = null;
  let since = 0;
  let setBacks = 0;
  let byAir = 0;
  let slowest = { seconds: 0 };
  let place = '';
  const isDone = () => (isAfter ? answersCarried(post, LETTER_COUNT) >= ANSWERS : isTheRoundDone(post, everyId));
  while (!isDone() && game.time < LONGEST_DAY) {
    const wish = hands(game, day);
    if (Math.abs(rider.speed) > 2) place = `${rider.mode} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} high ${rider.height.toFixed(1)} heading ${rider.heading.toFixed(2)}`;
    const isDown = ['bike', 'walk'].includes(rider.mode) && !rider.isOnTop;
    if (post.inHand !== hand && isDown && game.options.length && game.route?.letter === post.inHand) {
      if (chance && hand !== null && !day.turned) {
        post.inHand = post.satchel[Math.floor(chance() * post.satchel.length)];
        game.askAgain = 0;
        hand = null;
        day = { turned: true };
        stepTheGame(game, idle(), STEP);
        continue;
      }
      hand = post.inHand;
      day = {};
      wish.choose = chance ? pickAnything(game, chance) : chooses ? pickTheQuickest(game) : 1 + game.options.filter((option) => option.open).findIndex((option) => option.kind === 'road');
      day.way = game.options.filter((option) => option.open)[wish.choose - 1]?.kind;
    }
    // the chosen way is behind once it has been used, and the road leads on from there
    if (day.used && isDown && game.choice !== 'road') game.choice = 'road';
    stepTheGame(game, wish, STEP);
    for (const event of game.events.splice(0)) {
      if (event.kind === 'set-back') {
        setBacks++;
        told.push(`  set back: ${event.trouble}, on the way to ${post.inHand} by ${day.way}, last moving ${place}`);
      }
      if (event.kind === 'landed' && event.across) day.used = true;
      if (event.kind !== 'delivered' && event.kind !== 'answered') continue;
      const seconds = game.time - since;
      since = game.time;
      ways[day.way] = (ways[day.way] ?? 0) + 1;
      if (event.byAir) byAir++;
      if (seconds > slowest.seconds) slowest = { seconds, id: event.letter.id, way: day.way };
      told.push(`${event.letter.id} by ${day.way}${event.byAir ? ` (air, letter ${event.nth})` : ''} ${seconds.toFixed(0)} s`);
    }
  }
  if (process.argv[2] === 'tell') console.log(told.join('\n'));
  const stuck = !isDone() ? `; stuck with ${post.inHand}, ${rider.mode} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} high ${rider.height.toFixed(0)}, way ${game.route?.kind}` : '';
  return { delivered: isAfter ? answersCarried(post, LETTER_COUNT) : post.delivered.length, minutes: game.time / 60, stamps: post.stamps, setBacks, byAir, ways, slowest, stuck };
}

const plodder = carryThemAll(false);
const chooser = carryThemAll(true);
const after = [carryThemAll(false, null, true), carryThemAll(true, null, true)];
if (after.some((one) => one.stuck)) process.exitCode = 1;
for (const [name, one] of [['only by road', plodder], ['the quickest way', chooser], ['the answers, only by road', after[0]], ['the answers, the quickest way', after[1]]]) {
  console.log(`${one.stuck ? 'FAIL' : 'ok  '} ${name}: ${one.delivered} letters in ${one.minutes.toFixed(1)} min for ${one.stamps} stamps, ${one.byAir} from the air, ${one.setBacks} set back; ${Object.entries(one.ways).map(([kind, times]) => `${kind} ${times}`).join(', ')}; the slowest ${one.slowest.id} by ${one.slowest.way}, ${one.slowest.seconds.toFixed(0)} s${one.stuck}`);
}
const pays = !chooser.stuck && !plodder.stuck && chooser.stamps > plodder.stamps;
console.log(pays ? `PASS: choosing pays, by ${chooser.stamps - plodder.stamps} stamps and ${((plodder.minutes - chooser.minutes)).toFixed(1)} minutes` : 'FAIL');
if (!pays) process.exitCode = 1;

const DAYS = Number(process.argv[2]) || 10;
// every other day is one after the last page
const whims = Array.from({ length: DAYS }, (_, n) => carryThemAll(true, seededRandom(n + 1), n % 2 > 0, [n >> 1, n >> 2, n >> 3].map((bit) => bit & 1)));
const stuck = whims.filter((one) => one.stuck);
const sum = (name) => whims.reduce((total, one) => total + one[name], 0);
const ways = {};
for (const one of whims) for (const [kind, times] of Object.entries(one.ways)) ways[kind] = (ways[kind] ?? 0) + times;
console.log(`${stuck.length ? 'FAIL' : 'ok  '} ${DAYS} days by whim, any letter by any way: ${DAYS - stuck.length} rounds finished, ${(sum('minutes') / DAYS).toFixed(0)} min each, ${sum('setBacks')} set back, ${sum('byAir')} from the air; ${Object.entries(ways).map(([kind, times]) => `${kind} ${times}`).join(', ')}`);
for (const one of stuck) console.log(`  ${one.delivered} delivered${one.stuck}`);
if (stuck.length) process.exitCode = 1;
