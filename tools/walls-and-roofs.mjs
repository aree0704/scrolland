// Are the houses as solid as they look? Runs at every house from eight sides and drops onto every roof, and checks that
// nobody ends inside a wall, stands on air or stays up there. node tools/walls-and-roofs.mjs
import { DISTRICTS } from '../game/src/districts/district-list.js';
import { placeHouses } from '../game/src/districts/place-houses.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { ROAD_LINES } from '../game/src/roads/road-curves.js';
import { AROUND, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { LADDERS } from '../game/src/travel/things-to-use.js';
import { KILNS } from '../game/src/travel/warm-air-places.js';
import { groundHeight } from '../game/src/world/ground.js';

const STEP = 1 / 60;
const houses = placeHouses();
const faults = [];
const count = { runs: 0, stopped: 0, drops: 0, onRoof: 0, down: 0, longest: 0, jump: 0 };
const say = (house, words) => faults.push(`${house.name ?? DISTRICTS[house.kind].id} at ${house.around.toFixed(0)},${house.along.toFixed(0)}: ${words}`);

/** Plays for a while and watches every step for a sudden jump to another place. */
function play(game, house, controls, seconds, until = () => false) {
  const { rider } = game;
  for (let t = 0; t < seconds; t += STEP) {
    const before = { ...rider };
    stepTheGame(game, { ...idle(), ...controls(rider, t) }, STEP);
    const setBack = game.events.splice(0).some((event) => event.kind === 'set-back');
    const jump = Math.hypot(wayRound(before.around, rider.around), rider.along - before.along);
    if (!setBack) count.jump = Math.max(count.jump, jump);
    if (jump > 2.5 && !setBack) say(house, `thrown ${jump.toFixed(1)} m aside in one step, ${rider.mode} at ${(rider.height - house.height).toFixed(1)} m`);
    if (setBack || until(rider)) return t;
  }
  return seconds;
}

// the kilns and the post office are houses too, each tried from all eight sides
const more = [...KILNS.map(({ id, around, along }) => ({ name: id, around: around + 6, along })), { name: 'post office', around: 10, along: 27 }];
for (const one of more) one.height = groundHeight(one.around, one.along);

[...houses, ...more.flatMap((one) => Array(8).fill(one))].forEach((house, n) => {
  const game = newGame({ houses });
  const { rider } = game;
  // one run at the walls, from another side for every house
  const side = (n % 8) * (Math.PI / 4);
  const from = { around: house.around + Math.sin(side) * 13, along: house.along + Math.cos(side) * 13 };
  const height = groundHeight(from.around, from.along);
  Object.assign(rider, { ...from, height, heading: side + Math.PI, mode: n % 2 ? 'walk' : 'bike' });
  if (!game.walls.isInside(from.around, from.along, height, 0.5)) {
    play(game, house, () => ({ push: 1, look: side + Math.PI }), 4);
    count.runs++;
    if (game.walls.isInside(rider.around, rider.along, rider.height, 0.4) && rider.mode !== 'air') say(house, 'stands inside a wall');
    else count.stopped++;
  }
  // and a drop on the roof, a little off its middle
  const drop = newGame({ houses });
  Object.assign(drop.rider, { around: house.around + 1.2, along: house.along + 0.9, height: house.height + 30, heading: n, mode: 'air', speedUp: 0 });
  let isUp = false;
  play(drop, house, () => ({}), 8, (r) => (isUp = r.mode !== 'air'));
  count.drops++;
  if (isUp && drop.rider.surface === 'roof') count.onRoof++;
  else say(house, `fell through the roof: ${drop.rider.mode} on ${drop.rider.surface} at ${(drop.rider.height - house.height).toFixed(1)} m`);
  const time = play(drop, house, () => ({ push: 1 }), 20, (r) => r.mode === 'bike' && r.surface !== 'roof');
  count.longest = Math.max(count.longest, time);
  if (drop.rider.surface !== 'roof') count.down++;
  else say(house, 'never comes down from the roof');
});

// up every landmark with W held down, and ten seconds more: the railing holds, in every direction you can look
let held = 0;
for (const ladder of LADDERS) for (const look of [ladder.faces, 0, 1.6, 3.1, 4.7]) {
  const game = newGame({ houses });
  const { rider } = game;
  Object.assign(rider, { around: ladder.around, along: ladder.along, height: ladder.from, mode: 'walk' });
  stepTheGame(game, { ...idle(), use: true }, STEP);
  if (rider.mode !== 'climb') faults.push(`${ladder.id}: the ladder cannot be taken`);
  for (let t = 0; t < 40 && rider.mode === 'climb'; t += STEP) stepTheGame(game, { ...idle(), push: 1, hard: true }, STEP);
  for (let t = 0; t < 10; t += STEP) stepTheGame(game, { ...idle(), push: 1, look, hard: true }, STEP);
  const isUp = rider.mode === 'walk' && Math.abs(rider.height - ladder.to) < 0.5;
  if (isUp && !game.walls.isInside(rider.around, rider.along, rider.height + 0.5, 0.3)) held++;
  else faults.push(`${ladder.id}, looking ${look.toFixed(1)}: ${rider.mode} at ${(rider.height - ladder.to).toFixed(1)} m from the top`);
}
console.log(`${held} of ${LADDERS.length * 5} climbs end safely behind the railing`);
// nothing solid may stand on a road: asked at the middle of every road and near both its edges
const { walls } = newGame({ houses });
let asked = 0;
for (const road of ROAD_LINES) road.line.forEach(([around, along], n) => {
  const [a, l] = road.line[n + 1] ?? road.line[n - 1];
  const long = Math.hypot(a - around, l - along) || 1;
  for (const side of [-0.3, 0, 0.3].map((share) => share * road.width)) {
    const place = [around + ((l - along) / long) * side, along - ((a - around) / long) * side];
    asked++;
    if (walls.isInside(((place[0] % AROUND) + AROUND) % AROUND, place[1], road.heights[n] + 0.3, 0.5)) faults.push(`something stands on ${road.id} at ${place.map((x) => x.toFixed(0))}`);
  }
});
console.log(`${asked} places on ${ROAD_LINES.length} roads asked for things that stand in the way`);
console.log(`${count.stopped} of ${count.runs} runs end outside the walls; ${count.onRoof} of ${count.drops} drops land on the roof, ${count.down} ride down again, the longest in ${count.longest.toFixed(1)} s; longest step ${count.jump.toFixed(2)} m`);
for (const line of faults.slice(0, 12)) console.log(`  ${line}`);
console.log(faults.length ? `FAIL: ${faults.length} faults` : 'PASS: the houses are as solid as they look');
if (faults.length) process.exitCode = 1;
