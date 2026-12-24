// For every letter: the way its door faces, and the dry level place behind it where the lodge of whoever waits there stands.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { bankDistance, groundHeight, plannedRoadDistance, roadDistance } from '../world/ground.js';
import { LETTERS } from './letter-list.js';

/** From the letterbox back to the middle of the lodge, in metres, and how much room it takes. */
const BEHIND = 4.8;
export const LODGE_ROOM = 2.3;
const CLEAR_OF = { mill: 27, quill: 24, pear: 20, needle: 14 };
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

function nearestRoad(place) {
  let best = null;
  let away = Infinity;
  for (const road of ROAD_LINES) for (const point of road.line) {
    const gap = Math.hypot(wayRound(tidy(point[0]), place.around), point[1] - place.along);
    if (gap < away && gap > 0.5) {
      away = gap;
      best = point;
    }
  }
  return best;
}

/** Tries the place straight behind the door first, then to either side of it. */
function lodgeFor(letter, turn) {
  const level = groundHeight(letter.around, letter.along);
  for (const [behind, swing] of [BEHIND, BEHIND + 1.6, BEHIND + 3.2].flatMap((far) => [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2].map((side) => [far, side]))) {
    const way = turn + Math.PI + swing;
    const around = tidy(letter.around + Math.sin(way) * behind);
    const along = letter.along + Math.cos(way) * behind;
    if (roadDistance(around, along) < LODGE_ROOM + 0.8 || plannedRoadDistance(around, along) < LODGE_ROOM + 0.8) continue;
    if (bankDistance(around, along).best > -4 || Math.abs(groundHeight(around, along) - level) > 1.4) continue;
    if (LANDMARKS.some((mark) => Math.hypot(wayRound(mark.around, around), mark.along - along) < (CLEAR_OF[mark.id] ?? 9))) continue;
    return { around, along, turn: Math.atan2(wayRound(around, letter.around), letter.along - along) };
  }
  return null;
}

/** Metres from a place to the edge of the nearest road, measured on the roads themselves; below nought is on the road. */
function besideTheRoads(around, along) {
  let gap = Infinity;
  for (const { line, width } of ROAD_LINES) for (let n = 1; n < line.length; n++) {
    const [a, l] = line[n - 1];
    const [da, dl] = [line[n][0] - a, line[n][1] - l];
    if (Math.abs(l - along) > 20) continue;
    const x = wayRound(tidy(a), around);
    const t = Math.max(0, Math.min(1, (x * da + (along - l) * dl) / (da * da + dl * dl)));
    gap = Math.min(gap, Math.hypot(x - da * t, along - l - dl * t) - width / 2);
  }
  return gap;
}

/** The letterbox and its sign stand beside the door, a step off the road, and not on the path to the lodge. */
function boxFor(letter, turn, lodge) {
  const tries = [[1.9, 0.6]];
  for (const far of [1.9, 2.6, 3.4, 4.4, 5.4, 6.4, 7.6]) for (const swing of [0.9, -0.9, 1.5, -1.5, 0.45, -0.45, 2.1, -2.1, 2.7, -2.7, 0]) {
    tries.push([Math.sin(turn + Math.PI + swing) * far, Math.cos(turn + Math.PI + swing) * far]);
  }
  const isFree = ([x, y]) => [0, 1.5].every((sign) => besideTheRoads(tidy(letter.around + x + sign), letter.along + y) > 0.7)
    && (!lodge || Math.hypot(wayRound(lodge.around, letter.around + x), letter.along + y - lodge.along) > 3);
  const [x, y] = tries.find(isFree) ?? tries[0];
  return { around: tidy(letter.around + x), along: letter.along + y };
}

/** Whoever waits for the letter stands at the door, or beside the letterbox where the door is right on the road. */
function standFor(letter, box) {
  if (besideTheRoads(letter.around, letter.along) > 0.2) return { around: letter.around, along: letter.along };
  let best = null;
  for (let n = 0; n < 16; n++) {
    const around = tidy(box.around + Math.sin((n * Math.PI) / 8) * 1.5);
    const along = box.along + Math.cos((n * Math.PI) / 8) * 1.5;
    const away = Math.hypot(wayRound(letter.around, around), along - letter.along);
    if (besideTheRoads(around, along) > 0.5 && (!best || away < best.away)) best = { around, along, away };
  }
  return best ?? { around: letter.around, along: letter.along };
}

/** Is there a lodge within so many metres of a place? Houses and trees make room for them. */
export const lodgeNear = (around, along, room) => DOORS.some(({ lodge }) => lodge && Math.abs(lodge.along - along) < room && Math.hypot(wayRound(lodge.around, around), lodge.along - along) < room);

/** Every door: { id, people, around, along, turn, lodge, box, stand }. turn 0 looks along the land. */
export const DOORS = Object.values(LETTERS).map((letter) => {
  const road = nearestRoad(letter);
  const turn = Math.atan2(wayRound(letter.around, tidy(road[0])), road[1] - letter.along);
  const lodge = lodgeFor(letter, turn);
  const box = boxFor(letter, turn, lodge);
  return { id: letter.id, people: letter.people, around: letter.around, along: letter.along, turn, lodge, box, stand: standFor(letter, box) };
});
