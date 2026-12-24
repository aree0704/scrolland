// A new player with slow hands: only whole buttons, seen and pressed too late, and W held down nearly all the time.
// Shows whether the bicycle can be ridden and the first letter found without practice.
// node tools/clumsy-player.mjs [letters]
import { readFileSync } from 'node:fs';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { landmarkById, topHeight } from '../game/src/landmarks/landmark-list.js';
import { flyTo, idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { timeToStepOff } from '../game/src/rules/change-how-you-travel.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { groundHeight } from '../game/src/world/ground.js';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { houses, plants } from './the-whole-land.mjs';

const leaps = JSON.parse(readFileSync(new URL('../game/src/routes/proven-leaps.json', import.meta.url), 'utf8'));
const wanted =Number(process.argv[2] ?? 5);
const STEP = 1 / 60;

/** late: seconds between seeing and pressing. glance: seconds between two looks at the road. */
function ride({ late, glance, seed }) {
  const random = seededRandom(seed);
  const game = newGame({ houses, plants });
  const { rider, post } = game;
  const pressed = [];
  const told = { bump: 0, 'set-back': 0, wet: 0 };
  const times = [];
  let held = idle();
  let look = 0;
  let goOn = false;
  let offRoad = 0;
  let t = 0;
  for (; t < 240 * wanted && post.delivered.length < wanted; t += STEP) {
    if (t > look) {
      look = t + glance * (0.7 + random() * 0.6);
      const letter = LETTERS[post.inHand];
      const points = game.line?.points;
      if (letter) {
        const away = Math.hypot(wayRound(rider.around, letter.around), letter.along - rider.along);
        // the red line a little way ahead, or the door itself once it is near
        const aim = away < 16 || !points?.length ? [letter.around, letter.along] : points.find(([a, l]) => Math.hypot(wayRound(rider.around, a), l - rider.along) > 9) ?? points.at(-1);
        const way = Math.atan2(wayRound(rider.around, aim[0]), aim[1] - rider.along) - rider.heading;
        const gap = Math.atan2(Math.sin(way), Math.cos(way)) + (random() - 0.5) * 0.12;
        const wish = { ...idle(), push: Math.abs(gap) > 1.1 && rider.speed > 5 ? -1 : 1, turn: Math.abs(gap) < 0.09 ? 0 : Math.sign(gap), look: rider.heading + gap };
        if (away < 14 && rider.speed > 6) wish.push = -1;
        pressed.push([t + late, wish]);
      }
    }
    while (pressed.length && pressed[0][0] <= t) held = pressed.shift()[1];
    stepTheGame(game, goOn ? { ...held, nextLetter: true } : held, STEP);
    goOn = false;
    if (rider.surface !== 'road') offRoad += STEP;
    for (const event of game.events.splice(0)) {
      if (event.kind in told) told[event.kind]++;
      // a door that keeps other hours: somebody else first
      if (event.kind === 'door-shut') goOn = true;
      if (event.kind === 'delivered') times.push(Math.round(t));
      if (process.argv[3] === 'where' &&event.kind === 'set-back' && told['set-back'] < 6) console.log(`  ${event.trouble} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} heading ${rider.heading.toFixed(2)} for ${post.inHand}; line ${JSON.stringify(game.line?.points?.slice(0, 5).map((p) => p.map((v) => Math.round(v))))} ${game.route?.kind}`);
    }
  }
  return { times, told, offRoad: Math.round((100 * offRoad) / t) };
}

/** One leap from a landmark's top to a door on the far side, flown with whole buttons pressed too late. */
function fly([markId, letterId], { late, glance, seed }) {
  const random = seededRandom(seed);
  const game = newGame({ houses, plants });
  const { rider } = game;
  const mark = landmarkById[markId];
  const letter = LETTERS[letterId];
  game.post.satchel = [letterId, 'forester', 'miller'].slice(0, 3);
  Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), spring: 1, heading: letter.along > mark.top[1] ? 0 : Math.PI });
  for (let n = 0; n < 40; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
  const pressed = [];
  let held = idle();
  let look = 0;
  const whole = (value) => (Math.abs(value) < 0.3 ? 0 : Math.sign(value));
  for (let t = 0; t < 150; t += STEP) {
    if (t > look && rider.mode === 'air') {
      look = t + glance * (0.7 + random() * 0.6);
      const wish = flyTo(rider, letter);
      // the same button is not pressed twice before the first press has worked
      const waiting = pressed.some(([, one]) => one.leapNow);
      pressed.push([t + late, { ...wish, turn: whole(wish.turn), push: whole(wish.push), leapNow: wish.leapNow && !waiting }]);
    }
    while (pressed.length && pressed[0][0] <= t) held = pressed.shift()[1];
    stepTheGame(game, held, STEP);
    held = { ...held, leapNow: false };
    const down = game.events.splice(0).find((event) => event.kind === 'landed' || event.kind === 'set-back');
    if (down) return { manner: down.manner ?? 'wet', away: Math.hypot(wayRound(rider.around, letter.around), rider.along - letter.along) };
  }
  return { manner: 'still up', away: 999 };
}

/** The whole of the other way: rides to the landmark, climbs its ladder, leaps with the spring as it is, and lands. */
function goAcross(letterId, [around, along], byAirMail = false) {
  const game = newGame({ houses, plants });
  const { rider, post } = game;
  Object.assign(rider, { around, along, height: groundHeight(around, along) });
  post.inHand = letterId;
  if (byAirMail) Object.assign(post, { satchel: [letterId], gear: ['lantern'] });
  game.choice = 'leap';
  const letter = LETTERS[letterId];
  const steps = [];
  let held = 0;
  let promised = 0;
  for (let t = 0; t < 400; t += STEP) {
    let wish = idle();
    promised ||= game.options.find((option) => option.kind === 'leap')?.seconds ?? 0;
    if (post.delivered.length) return { steps, share: t / promised };
    if (rider.mode === 'air') wish = { ...(rider.leapFrom ? flyTo(rider, letter) : idle()), use: byAirMail && game.canLetGo };
    else if (steps.includes('landed')) return { steps, away: Math.hypot(wayRound(rider.around, letter.around), rider.along - letter.along), seconds: t };
    else if (rider.mode === 'climb') wish.push = 1;
    else if (steps.includes('climbed') || game.options.some((option) => option.kind === 'leap' && option.cost.endsWith('LEAP'))) {
      // on the top, or wherever the card says that it is high enough: hold Space for most of a second and let go
      held += STEP;
      wish.leap = held > 0.5 && held < 1.4;
    } else if (game.near?.kind === 'ladder') wish.use = true;
    else {
      const points = game.line?.points ?? [];
      const [around, along] = points.find(([a, l]) => Math.hypot(wayRound(rider.around, a), l - rider.along) > 8) ?? points.at(-1) ?? [rider.around, rider.along];
      const gap = Math.atan2(wayRound(rider.around, around), along - rider.along) - rider.heading;
      const turn = Math.atan2(Math.sin(gap), Math.cos(gap));
      Object.assign(wish, { push: Math.abs(turn) > 1 && rider.speed > 4 ? -1 : 1, turn: Math.abs(turn) < 0.1 ? 0 : Math.sign(turn) });
    }
    stepTheGame(game, wish, STEP);
    for (const event of game.events.splice(0)) if (['climbed', 'leap', 'crossed', 'landed', 'set-back'].includes(event.kind) && (event.kind !== 'landed' || steps.includes('leap'))) steps.push(event.kind === 'landed' ? (event.across ? 'landed' : 'fell back') : event.kind);
    if (steps.includes('fell back')) break;
  }
  steps.push(`${rider.mode} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)}`, `by ${game.route?.kind}`);
  return { steps, away: 999, seconds: 0 };
}

const WAYS = { canal: 'punt', rail: 'trolley', rope: 'rope' };

/** By canal, rail or rope from a place to a door, doing no more than the red line, the prompts and W ask for. */
function goBy(kind, letterId, [around, along]) {
  const game = newGame({ houses, plants });
  const { rider, post, land } = game;
  for (const letter of Object.values(LETTERS)) land.changes[letter.change] = 1;
  Object.assign(rider, { around, along, height: groundHeight(around, along) });
  Object.assign(post, { inHand: letterId, satchel: [letterId], gear: ['lantern'] });
  game.choice = kind;
  stepTheGame(game, idle(), STEP);
  const promised = game.options.find((option) => option.kind === kind)?.seconds;
  if (!promised) return null;
  const steps = [];
  for (let t = 0; t < 500; t += STEP) {
    let wish = idle();
    const thing = game.near;
    if (post.delivered.length) return { steps, seconds: t, share: t / promised };
    if (rider.mode === 'air' || rider.mode === 'hop') wish = idle();
    else if (timeToStepOff(game)) wish.use = true;
    else if (['climb', 'punt', 'trolley', 'rope'].includes(rider.mode)) wish.push = rider.mode === 'climb' && steps.includes('rope') ? -1 : 1;
    else if (thing && (thing.kind === WAYS[kind] || (kind === 'rope' && thing.kind === 'ladder' && !thing.down)) && !steps.includes(WAYS[kind])) wish.use = true;
    else if (thing?.kind === 'ladder' && thing.down && steps.includes('rope')) wish.use = true;
    // no ladder at hand: over the railing, with a tap on Space
    else if (rider.isOnTop && rider.isAtRailing) wish.leap = !rider.held;
    else {
      const door = LETTERS[letterId];
      const points = game.line?.points ?? [];
      const isNear = Math.hypot(wayRound(rider.around, door.around), door.along - rider.along) < 16;
      const [a, l] = isNear ? [door.around, door.along] : points.find(([a, l]) => Math.hypot(wayRound(rider.around, a), l - rider.along) > (rider.mode === 'walk' ? 3 : 8)) ?? points.at(-1) ?? [rider.around, rider.along];
      const way = Math.atan2(wayRound(rider.around, a), l - rider.along);
      const turn = Math.atan2(Math.sin(way - rider.heading), Math.cos(way - rider.heading));
      // too steep for wheels: on foot to the ladder, and back in the saddle on the other side
      const isSteep = rider.mode === 'bike' && rider.wedged > 0.5 && rider.grade > 0.5;
      const isPast = rider.mode === 'walk' && steps.includes('rope-end') && rider.height - groundHeight(rider.around, rider.along) < 3;
      if (isSteep || isPast) wish.mount = true;
      Object.assign(wish, rider.mode === 'walk' ? { push: 1, look: way } : { push: (Math.abs(turn) > 1 && rider.speed > 4) || (isNear && rider.speed > 6) ? -1 : 1, turn: Math.abs(turn) < 0.1 ? 0 : Math.sign(turn) });
    }
    stepTheGame(game, wish, STEP);
    for (const event of game.events.splice(0)) if (['climbed', 'rope-end', 'step-off', 'set-back', 'use'].includes(event.kind)) steps.push(event.kind === 'use' ? event.thing.kind : event.kind);
    // the chosen way is behind once it has been used
    if (steps.includes('step-off') || steps.includes('rope-end')) game.choice = 'road';
  }
  steps.push(`${rider.mode} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} high ${rider.height.toFixed(0)} by ${game.route?.kind}`);
  return { steps };
}

const middleOf = (list) => list.sort((a, b) => a - b)[list.length >> 1];
let wrong = 0;
for (const kind of [...Object.keys(WAYS), 'road']) {
  const tried = [];
  for (const start of [[12, 52], [330, 240], [866, 330], [800, 954], [477, 940], [1127, 1128], [149, 960], [636, 372]]) {
    for (const letterId of Object.keys(LETTERS)) {
      const journey = goBy(kind, letterId, start);
      if (journey) tried.push({ ...journey, words: `${letterId} from ${start}` });
    }
  }
  const lost = tried.filter((one) => !one.seconds || (WAYS[kind] && !one.steps.includes(WAYS[kind])));
  if (lost.length) wrong++;
  console.log(`${lost.length ? 'FAIL' : 'ok  '} by ${kind}: ${tried.length - lost.length} of ${tried.length} journeys that way bring the letter, in ${middleOf(tried.map((one) => one.share).filter(Boolean)).toFixed(2)} of the time on the card`);
  for (const { words, steps } of lost.slice(0, 7)) console.log(`  ${words}: ${steps.slice(-7).join(', ')}`);
}
// every pair of landmark and door that the card offers from one of these places, once
const done = new Set();
const bad = [];
const mailed = [];
for (const start of [[12, 52], [330, 240], [866, 330], [800, 954], [477, 940], [1127, 1128], [149, 960], [636, 372]]) {
  for (const letterId of Object.keys(LETTERS)) {
    const game = newGame({ houses, plants });
    Object.assign(game.rider, { around: start[0], along: start[1] });
    game.post.inHand = letterId;
    stepTheGame(game, idle(), STEP);
    const climb = game.options.find((option) => option.kind === 'leap')?.climb;
    if (!climb || done.has(`${climb.id}>${letterId}`)) continue;
    done.add(`${climb.id}>${letterId}`);
    const { steps, away } = goAcross(letterId, start);
    const { share } = goAcross(letterId, start, true);
    if (share) mailed.push(share);
    if (away >= 200) bad.push(`  ${climb.id} to ${letterId} from ${start}: ${steps.slice(-7).join(', ')}`);
  }
}
console.log(`${bad.length ? 'FAIL' : 'ok  '} up a landmark and across: ${done.size - bad.length} of ${done.size} journeys come down near the door; ${mailed.length} letters let go on the way are there in ${middleOf(mailed).toFixed(2)} of the time on the card`);
for (const note of bad.slice(0, 12)) console.log(note);
wrong += bad.length;
for (const [who, late, glance] of [['quick', 0.12, 0.1], ['usual', 0.25, 0.2], ['slow', 0.4, 0.35]]) {
  const flights = leaps.map((pair, n) => ({ pair, ...fly(pair, { late, glance, seed: n + 1 }) }));
  const good = flights.filter(({ manner, away }) => away < 200 && !['tumble', 'wet', 'still up'].includes(manner));
  const middle = flights.map(({ away }) => away).sort((a, b) => a - b)[Math.floor(flights.length / 2)];
  const manners = {};
  for (const { manner } of flights) manners[manner] = (manners[manner] ?? 0) + 1;
  const isGood = good.length >= flights.length * 0.8;
  if (!isGood) wrong++;
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${who} hands in the air: ${good.length} of ${flights.length} leaps come down near the door, half of them within ${middle.toFixed(0)} m; ${JSON.stringify(manners)}`);
}
for (const [who, late, glance] of [['quick', 0.12, 0.1], ['usual', 0.25, 0.2], ['slow', 0.4, 0.35]]) {
  for (const seed of [1, 2]) {
    const { times, told, offRoad } = ride({ late, glance, seed });
    const isGood = times[0] <= (who === 'slow' ? 90 : 60) && times.length === wanted;
    if (!isGood) wrong++;
    console.log(`${isGood ? 'ok  ' : 'FAIL'} ${who} hands ${seed}: letters after ${times.join(', ')} s; ${told.bump} bumps, ${told['set-back']} set back, ${offRoad}% beside the road`);
  }
}
if (wrong) process.exitCode = 1;
