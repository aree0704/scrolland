// Finds a level stretch of road in each town for its market: three stalls in a row, clear of doors, water and landmarks.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { DOORS, lodgeNear } from '../letters/where-the-doors-face.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { bankDistance, groundHeight, plannedRoadDistance, roadDistance } from '../world/ground.js';
import { PLAZA } from '../world/land-features.js';

// district index and the middle of the town that keeps the market
const TOWN_SQUARES = [[0, 1184, 250], [1, 446, 292], [2, 744, 356], [3, 1050, 330], [4, 150, 940], [5, 404, 880], [6, 800, 890], [7, 1112, 900], [5, 470, 1290], [4, 84, 650]];
const APART = 5.2;
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;
const gap = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

function isFree(place, level) {
  const { around, along } = place;
  if (roadDistance(around, along) < 0.5 || plannedRoadDistance(around, along) < 0.5) return false;
  if (bankDistance(around, along).best > -5 || Math.abs(groundHeight(around, along) - level) > 0.8) return false;
  if (lodgeNear(around, along, 6.5) || DOORS.some((door) => gap(door, place) < 7)) return false;
  if (gap(PLAZA, place) < PLAZA.radius + 4) return false;
  return LANDMARKS.every((mark) => gap(mark, place) > 26);
}

function marketIn([district, around, along]) {
  const town = { around, along };
  const spots = [];
  for (const road of ROAD_LINES) {
    if (road.needs || road.spiral || road.lift) continue;
    for (let n = 1; n < road.line.length - 1; n++) {
      const away = gap(town, { around: tidy(road.line[n][0]), along: road.line[n][1] });
      if (away < 75) for (const side of [-1, 1]) spots.push({ road, n, side, away });
    }
  }
  spots.sort((a, b) => a.away - b.away || a.side - b.side);
  for (const { road, n, side } of spots) {
    const [[a, l], [b, m]] = [road.line[n - 1], road.line[n + 1]];
    const length = Math.hypot(b - a, m - l);
    const [dx, dy] = [(b - a) / length, (m - l) / length];
    const back = road.width / 2 + 3.9;
    const stalls = [-APART, 0, APART].map((on) => ({ around: tidy(road.line[n][0] + dx * on + dy * side * back), along: road.line[n][1] + dy * on - dx * side * back }));
    if (!stalls.every((stall) => isFree(stall, road.heights[n]))) continue;
    const turn = Math.atan2(-dy * side, dx * side);
    return stalls.map((stall, k) => ({ ...stall, turn, district, goods: (k + district) % 3 }));
  }
  return [];
}

/** Every stall: { around, along, turn (towards the road), district, goods }. */
export const STALLS = TOWN_SQUARES.flatMap(marketIn);

/** Is there a stall within so many metres? Houses, trees and crops make room. */
export const stallNear = (around, along, room) => STALLS.some((stall) => Math.abs(stall.along - along) < room && gap(stall, { around, along }) < room);
