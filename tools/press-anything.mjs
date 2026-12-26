// A player who presses anything: random buttons held for random times, for hours of play, without drawing. Looks for numbers
// that break, riders who leave the world, and places where nothing moves any more.
// node tools/press-anything.mjs [days] [minutes a day] [first seed]
import { LETTERS } from '../game/src/letters/letter-list.js';
import { LANDMARKS, topHeight } from '../game/src/landmarks/landmark-list.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame, whatToSave } from '../game/src/play/new-game.js';
import { planOnTheMap } from '../game/src/play/plan-the-way.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { ALONG, AROUND, RADIUS, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { COUNTERS, THINGS_TO_USE } from '../game/src/travel/things-to-use.js';
import { groundHeight } from '../game/src/world/ground.js';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { oneLand } from './one-land.mjs';
import { houses, plants } from './the-whole-land.mjs';

const days = Number(process.argv[2] ?? 40);
const minutes = Number(process.argv[3] ?? 12);
const STEP = 1 / 60;
/** The bed of the estuary, where you sink before somebody fishes you out. */
const DEEPEST = -9;
const wrong = [];
const seen = {};
const places = [...THINGS_TO_USE, ...COUNTERS, ...Object.values(LETTERS), ...LANDMARKS.map((mark) => ({ around: mark.top[0], along: mark.top[1], height: topHeight(mark) }))];
const isWhole = (rider) => ['around', 'along', 'height', 'heading', 'speedAround', 'speedAlong', 'speedUp', 'speed', 'spring', 'lean', 'bank', 'wings'].every((name) => Number.isFinite(rider[name]));

function oneDay(seed) {
  const random = seededRandom(seed);
  let game = newGame({ houses, plants });
  // some days begin with half the map already changed
  if (seed % 2) for (const id of oneLand([random(), random(), random()].map(Math.round)).arrived) if (random() < 0.6) game.land.changes[LETTERS[id].change] = 1;
  game.post.stamps = 200;
  let held = idle();
  let until = 0;
  let still = 0;
  let last = { around: 0, along: 0, height: 0 };
  for (let t = 0; t < minutes * 60; t += STEP) {
    if (t > until) {
      until = t + 0.15 + random() ** 2 * 5;
      const pick = (list) => list[Math.floor(random() * list.length)];
      held = { ...idle(), push: pick([1, 1, 1, 0, -1]), turn: pick([0, 0, 1, -1, 0.4, -0.4]), hard: random() < 0.4, leap: random() < 0.3, look: random() * 6.28 };
      Object.assign(held, { leapNow: random() < 0.4, use: random() < 0.35, mount: random() < 0.12, nextLetter: random() < 0.1, bell: random() < 0.1, choose: random() < 0.15 ? 1 + Math.floor(random() * 4) : undefined });
      // now and then somewhere else, so that everything there is to use gets used
      if (random() < 0.06 && ['bike', 'walk'].includes(game.rider.mode)) {
        const place = pick(places);
        Object.assign(game.rider, { around: place.around, along: place.along, height: place.height ?? groundHeight(place.around, place.along), speed: 0, speedAround: 0, speedAlong: 0 });
      }
      if (random() < 0.08) planOnTheMap(game, { ...idle(), finger: random() < 0.8 ? { around: random() * AROUND, along: random() * ALONG } : { ...pick(places) }, choose: 1 + Math.floor(random() * 4) });
      if (random() < 0.01) game = newGame({ houses, plants, saved: JSON.parse(JSON.stringify(whatToSave(game))) });
    }
    stepTheGame(game, held, STEP);
    held = { ...held, leapNow: false, use: false, mount: false, nextLetter: false, bell: false, choose: undefined };
    const { rider } = game;
    for (const event of game.events.splice(0)) seen[event.kind] = (seen[event.kind] ?? 0) + 1;
    seen[`by ${rider.mode}`] = (seen[`by ${rider.mode}`] ?? 0) + STEP;
    const where = `day ${seed} at ${t.toFixed(1)} s, ${rider.mode} ${rider.around.toFixed?.(0)},${rider.along.toFixed?.(0)} high ${rider.height.toFixed?.(1)}`;
    if (!isWhole(rider)) return wrong.push(`a number broke: ${where}`);
    if (rider.along < -8 || rider.along > ALONG + 8 || rider.height > RADIUS + 1 || rider.height < DEEPEST) return wrong.push(`left the world: ${where}`);
    const moved = Math.hypot(wayRound(last.around, rider.around), rider.along - last.along, rider.height - last.height);
    if (moved > 0.4 || held.push <= 0) {
      still = 0;
      last = { around: rider.around, along: rider.along, height: rider.height };
    } else still += STEP;
    if (still > 14) {
      wrong.push(`nothing moves: ${where}`);
      still = 0;
    }
  }
  return null;
}

const started = Date.now();
const first = Number(process.argv[4] ?? 1);
for (let seed = first; seed < first + days; seed++) oneDay(seed);
console.log(Object.entries(seen).map(([kind, n]) => `${kind} ${Math.round(n)}`).join(', '));
for (const note of wrong.slice(0, 20)) console.log(note);
console.log(`${wrong.length ? 'WRONG' : 'PASS'}: ${days} days of ${minutes} min, ${wrong.length} things wrong, ${((Date.now() - started) / 1000).toFixed(0)} s`);
process.exitCode = wrong.length ? 1 : 0;
