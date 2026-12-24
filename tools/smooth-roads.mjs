// Do the wheels feel a road and not a staircase? Goes along every road, bridge and ramp in steps of a hand's breadth, then rides
// each both ways at full speed and counts how often the bicycle leaves the ground without a leap.
// node tools/smooth-roads.mjs
import { LETTERS } from '../game/src/letters/letter-list.js';
import { rideTheRoute } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { ROAD_LINES } from '../game/src/roads/road-curves.js';
import { AROUND } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { whatIsUnderfoot } from '../game/src/travel/what-is-underfoot.js';
import { houses, plants } from './the-whole-land.mjs';

const STEP = 1 / 60;
const HAND = 0.2;
/** A kerb this high is felt; the hump over the canal may lift the wheels now and then. */
const FELT = 0.16;
const MOST_HOPS = 10;
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

function everythingOpen() {
  const game = newGame({ houses, plants });
  for (const { change } of Object.values(LETTERS)) game.land.changes[change] = 1;
  return game;
}

const { land } = everythingOpen();
const under = {};
const kerbs = [];
let metres = 0;
const steep = [];
for (const road of ROAD_LINES) {
  let last = null;
  let rise = 0;
  let steepest = { grade: 0 };
  for (let n = 1; n < road.line.length; n++) {
    const [[a, l], [b, m]] = [road.line[n - 1], road.line[n]];
    const far = Math.hypot(b - a, m - l);
    for (let t = 0; t < 1; t += HAND / far) {
      whatIsUnderfoot(land, tidy(a + (b - a) * t), l + (m - l) * t, road.heights[n] + 1.2, under);
      const place = `${tidy(a + (b - a) * t).toFixed(0)},${(l + (m - l) * t).toFixed(0)}`;
      // a slope goes on as it began, a step does not
      const next = last === null ? 0 : under.height - last;
      if (last !== null && Math.abs(next - rise) > FELT) kerbs.push(`${road.id} at ${place}: ${(next - rise).toFixed(2)} m`);
      if (Math.abs(next) / HAND > steepest.grade) steepest = { grade: Math.abs(next) / HAND, place };
      last = under.height;
      rise = next;
      metres += HAND;
    }
  }
  steep.push({ id: road.id, ...steepest });
}
steep.sort((x, y) => y.grade - x.grade);
console.log(`the steepest: ${steep.slice(0, 8).map((one) => `${one.id} ${Math.round(one.grade * 100)}% at ${one.place}`).join('; ')}`);
console.log(`${kerbs.length ? 'FAIL' : 'ok  '} ${kerbs.length} steps of more than ${FELT * 100} cm on ${metres.toFixed(0)} m of road`);
for (const note of kerbs.slice(0, 20)) console.log(`  ${note}`);

const hops = [];
for (const road of ROAD_LINES) {
  for (const isBack of [false, true]) {
    const game = everythingOpen();
    const points = road.line.map(([a, l], n) => [a, l, road.heights[n]]);
    if (isBack) points.reverse();
    const [[a, l, height], [b, m]] = [points[2], points[4]];
    const { rider } = game;
    Object.assign(rider, { around: tidy(a), along: l, height, heading: Math.atan2(b - a, m - l), speed: 6 });
    let before = 'bike';
    for (let t = 0; t < road.length / 7 + 5; t += STEP) {
      stepTheGame(game, { ...rideTheRoute(rider, points), hard: true }, STEP);
      game.events.length = 0;
      if (rider.mode === 'air' && before !== 'air') hops.push(`${road.id} at ${rider.around.toFixed(0)},${rider.along.toFixed(0)}`);
      before = rider.mode;
    }
  }
}
const isGood = !kerbs.length && hops.length <= MOST_HOPS;
console.log(`${hops.length <= MOST_HOPS ? 'ok  ' : 'FAIL'} ${ROAD_LINES.length} roads both ways at full speed: the wheels leave the ground ${hops.length} times${hops.length ? `, ${hops.slice(0, 8).join('; ')}` : ''}`);
if (!isGood) process.exitCode = 1;
