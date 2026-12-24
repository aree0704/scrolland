// Asks of everybody and everything small whether it has room: nobody inside a wall, in the water or waiting in the middle of
// a road, no lost parcel under a floor, no washing line through a neighbour's house or with a post in the air.
// node tools/everybody-has-room.mjs
import { DISTRICTS } from '../game/src/districts/district-list.js';
import { STALLS } from '../game/src/districts/where-the-markets-stand.js';
import { ON_THE_GROUND } from '../game/src/discovery/find-list.js';
import { DOORS } from '../game/src/letters/where-the-doors-face.js';
import { TO_THE_POST, whereTheWashingHangs } from '../game/src/life/where-the-washing-hangs.js';
import { newGame } from '../game/src/play/new-game.js';
import { ROAD_LINES, sideOf } from '../game/src/roads/road-curves.js';
import { AROUND, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { bankDistance, groundHeight } from '../game/src/world/ground.js';
import { houses, plants } from './the-whole-land.mjs';

const { walls } = newGame({ houses });
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;
const wrong = [];
let asked = 0;

/** Metres to the edge of the nearest road; below nought is on it. */
function toTheRoad(around, along) {
  let gap = Infinity;
  for (const { line, width } of ROAD_LINES) for (let n = 1; n < line.length; n++) {
    const [[a, l], [b, m]] = [line[n - 1], line[n]];
    if (Math.abs(l - along) > 20) continue;
    const x = wayRound(tidy(a), around);
    const t = Math.max(0, Math.min(1, (x * (b - a) + (along - l) * (m - l)) / ((b - a) ** 2 + (m - l) ** 2)));
    gap = Math.min(gap, Math.hypot(x - (b - a) * t, along - l - (m - l) * t) - width / 2);
  }
  return gap;
}
function hasRoom(what, place, { room = 0.3, height = null, dry = true, offRoad = false } = {}) {
  asked++;
  const around = tidy(place.around);
  const at = `${what} at ${around.toFixed(0)}, ${place.along.toFixed(0)}`;
  if (walls.isInside(around, place.along, (height ?? groundHeight(around, place.along)) + 0.5, room)) wrong.push(`${at} is inside a wall`);
  if (dry && bankDistance(around, place.along).best > -0.5) wrong.push(`${at} is in the water`);
  if (offRoad && toTheRoad(around, place.along) < 0) wrong.push(`${at} is on a road`);
}

for (const { id, stand, box } of DOORS) {
  hasRoom(`whoever waits for ${id}`, stand, { offRoad: true });
  hasRoom(`the letterbox of ${id}`, box, { offRoad: true });
}
STALLS.forEach(({ around, along, district }, n) => hasRoom(`market ${n} of ${DISTRICTS[district].name}`, { around, along }, { room: -1.4, offRoad: true }));
for (const find of ON_THE_GROUND) hasRoom(find.id, find, { room: 0.2 });
for (const road of ROAD_LINES) if (!road.needs) road.line.forEach(([around, along], n) => {
  const [x, y] = sideOf(road.line, n);
  for (const side of [-1, 1]) hasRoom(`a walker on ${road.id}`, { around: around + x * side * (road.width / 2), along: along + y * side * (road.width / 2) }, { room: 0.2, height: road.heights[n], dry: false });
});
const lines = whereTheWashingHangs(houses, plants, 44);
for (const { around, along, height, turn } of lines) {
  for (const x of [-TO_THE_POST, -2.3, 0, 2.3, TO_THE_POST]) {
    const place = { around: around + Math.cos(turn) * x, along: along + Math.sin(turn) * x };
    hasRoom('a washing line', place, { room: 0.1, height: height + 1.5, offRoad: true });
    if (Math.abs(x) === TO_THE_POST && height - 0.1 > groundHeight(tidy(place.around), place.along) + 0.1) wrong.push(`a washing post hangs in the air at ${place.around.toFixed(0)}, ${place.along.toFixed(0)}`);
  }
}
for (const words of wrong.slice(0, 20)) console.log(`  ${words}`);
console.log(`${wrong.length ? 'FAIL' : 'PASS'}: ${asked} places asked for ${DOORS.length} doors, ${STALLS.length} markets, ${ON_THE_GROUND.length} finds, ${lines.length} washing lines and all who walk the roads; ${wrong.length} without room`);
process.exit(wrong.length ? 1 : 0);
