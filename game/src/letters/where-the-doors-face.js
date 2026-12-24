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

/** Is there a lodge within so many metres of a place? Houses and trees make room for them. */
export const lodgeNear = (around, along, room) => DOORS.some(({ lodge }) => lodge && Math.abs(lodge.along - along) < room && Math.hypot(wayRound(lodge.around, around), lodge.along - along) < room);

/** Every door: { id, people, around, along, turn, lodge }. turn 0 looks along the land. */
export const DOORS = Object.values(LETTERS).map((letter) => {
  const road = nearestRoad(letter);
  const turn = Math.atan2(wayRound(letter.around, tidy(road[0])), road[1] - letter.along);
  return { id: letter.id, people: letter.people, around: letter.around, along: letter.along, turn, lodge: lodgeFor(letter, turn) };
});
