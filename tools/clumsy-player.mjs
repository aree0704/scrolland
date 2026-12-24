// A new player with slow hands: only whole buttons, seen and pressed too late, and W held down nearly all the time.
// Shows whether the bicycle can be ridden and the first letter found without practice.
// node tools/clumsy-player.mjs [letters]
import { readFileSync } from 'node:fs';
import { roomOfHouse } from '../game/src/districts/house-room.js';
import { placeHouses } from '../game/src/districts/place-houses.js';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { landmarkById, topHeight } from '../game/src/landmarks/landmark-list.js';
import { flyTo, idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { seededRandom } from '../game/src/world/seeded-random.js';

const leaps = JSON.parse(readFileSync(new URL('../game/src/routes/proven-leaps.json', import.meta.url), 'utf8'));
const wanted =Number(process.argv[2] ?? 5);
const STEP = 1 / 60;
const houses = placeHouses();

/** late: seconds between seeing and pressing. glance: seconds between two looks at the road. */
function ride({ late, glance, seed }) {
  const random = seededRandom(seed);
  const game = newGame({ houses, roomOf: roomOfHouse });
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
  const game = newGame({});
  const { rider } = game;
  const mark = landmarkById[markId];
  const letter = LETTERS[letterId];
  game.post.satchel = [letterId, 'forester', 'miller'].slice(0, 3);
  Object.assign(rider, { around: mark.top[0], along: mark.top[1] - 2, height: topHeight(mark), spring: 1, heading: letter.along > mark.top[1] ? 0 : Math.PI });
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

let wrong = 0;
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
