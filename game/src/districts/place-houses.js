// Decides where houses stand: along the roads, thick round each town's middle, and on the steps of the quarry.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { LETTERS } from '../letters/letter-list.js';
import { LODGE_ROOM, lodgeNear } from '../letters/where-the-doors-face.js';
import { bankDistance, groundHeight, groundSlope, plannedRoadDistance, roadDistance } from '../world/ground.js';
import { HELTER_HILL, PLAZA, QUARRY } from '../world/land-features.js';
import { seededRandom } from '../world/seeded-random.js';
import { DISTRICTS } from './district-list.js';
import { HOUSE_ROOM } from './house-room.js';
import { stallNear } from './where-the-markets-stand.js';
import { districtAt } from './which-district.js';

const LETTER_DOORS = Object.values(LETTERS);

/** Towns: around, along, reach. Houses crowd here and thin out along the roads. */
const TOWNS = [
  [10, 60, 70], [1184, 250, 60], [330, 230, 60], [744, 356, 70], [640, 372, 60], [866, 330, 70], [1050, 330, 70], [150, 940, 120], [404, 880, 60],
  [800, 890, 70], [1112, 900, 80], [140, 1250, 70], [470, 1290, 60], [806, 1262, 60], [1112, 1270, 70], [84, 650, 50], [432, 640, 50], [764, 650, 50],
  [1096, 640, 50], [446, 292, 40], [480, 942, 40], [556, 336, 40], [300, 1392, 40],
];
/** Places kept clear for landmarks and people: around, along, reach. */
export const KEEP_CLEAR = [
  [10, 40, 17], [640, 414, 34], [600, 440, 34], [606, 480, 22], [150, 1010, 36], [480, 1000, 46], [1120, 1180, 34], [480, 1180, 30], [560, 960, 12], [560, 336, 12],
  // an open view of the land where the back lane leaves the post office
  [38, 88, 13],
  // the landing meadow by Ink Lock, where people come to watch the water arrive
  [116, 722, 26],
];

/** The top step of the quarry stays open where the crane stands and its ladder starts. */
const CRANE_FOOT = [330, 431, 14];

function seatsOfTierwick(houses, random) {
  const step = (QUARRY.rim - QUARRY.floor) / QUARRY.steps;
  for (let k = 1; k <= QUARRY.steps; k++) {
    const reach = QUARRY.floor + (k + 0.66) * step - step;
    const count = Math.floor(((Math.PI * 2 - 1.5) * reach) / 8.4);
    for (let n = 0; n < count; n++) {
      if (random() < 0.13) continue;
      const turn = 0.75 + ((n + 0.5) / count) * (Math.PI * 2 - 1.5);
      const around = QUARRY.around + Math.sin(turn) * reach;
      const along = QUARRY.along - Math.cos(turn) * reach;
      if (Math.hypot(around - CRANE_FOOT[0], along - CRANE_FOOT[1]) < CRANE_FOOT[2]) continue;
      houses.push({ around, along, height: groundHeight(around, along) - 0.4, turn: turn + Math.PI, kind: 1, scale: 0.86 + random() * 0.2, tint: random() });
    }
  }
}

/** Would one corner of its walls hang lower than its stone footing reaches, as beside the cut of Crane Street? */
function hangsOverAnEdge({ around, along, height, turn, scale }) {
  const [sin, cos] = [Math.sin(turn) * 3 * scale, Math.cos(turn) * 3 * scale];
  return [[-1, -1], [-1, 1], [1, -1], [1, 1]].some(([x, z]) => height - groundHeight((around + x * cos + z * sin + AROUND) % AROUND, along + x * sin - z * cos) > 2.5 * scale);
}

/** Every house: { around, along, height, turn, kind (district index), scale, tint }. */
export function placeHouses() {
  const random = seededRandom(404);
  const houses = [];
  seatsOfTierwick(houses, random);
  const taken = (around, along, room) => houses.some((h) => Math.abs(h.along - along) < 24 && Math.hypot(wayRound(h.around, around), h.along - along) < room + HOUSE_ROOM[DISTRICTS[h.kind].id] * h.scale);
  for (const road of ROAD_LINES) {
    if (road.spiral || road.needs) continue;
    let next = 6 + random() * 6;
    for (let n = 1; n < road.line.length - 1; n++) {
      next -= 4;
      if (next > 0) continue;
      const [a, along] = road.line[n];
      const [b, m] = road.line[n + 1];
      const around = ((a % AROUND) + AROUND) % AROUND;
      const crowd = TOWNS.reduce((most, [ta, tl, reach]) => Math.max(most, 1 - Math.hypot(wayRound(ta, around), tl - along) / reach), 0);
      next = crowd > 0 ? 7 + random() * 5 : 22 + random() * 50;
      for (const side of [-1, 1]) {
        if (random() > 0.3 + crowd * 1.1) continue;
        const kind = districtAt(around, along).index;
        const scale = 0.85 + random() * 0.3;
        const room = HOUSE_ROOM[DISTRICTS[kind].id] * scale;
        const length = Math.hypot(b - a, m - along);
        const [dx, dy] = [(b - a) / length, (m - along) / length];
        const back = road.width / 2 + room * 0.86 + 1 + random() * 4 + (crowd > 0.4 && random() < 0.35 ? room * 2.1 : 0);
        const x = (around + dy * side * back + AROUND) % AROUND;
        const y = along - dx * side * back;
        if (y < 14 || y > ALONG - 14) continue;
        const slope = groundSlope(x, y);
        if (Math.hypot(slope.around, slope.along) > 0.34 || bankDistance(x, y).best > -room * 0.8 - 2) continue;
        if (roadDistance(x, y) < room * 0.55 || plannedRoadDistance(x, y) < room) continue;
        if (LETTER_DOORS.some((letter) => Math.hypot(wayRound(letter.around, x), letter.along - y) < room + 3.5)) continue;
        if (KEEP_CLEAR.some(([ka, kl, reach]) => Math.hypot(wayRound(ka, x), kl - y) < reach + room * 0.6)) continue;
        if (Math.hypot(wayRound(PLAZA.around, x), PLAZA.along - y) < PLAZA.radius + room) continue;
        if (Math.hypot(wayRound(HELTER_HILL.around, x), HELTER_HILL.along - y) < HELTER_HILL.radius) continue;
        if (Math.hypot(wayRound(QUARRY.around, x), QUARRY.along - y) < QUARRY.foot - 26) continue;
        if (taken(x, y, room)) continue;
        // the front (local +z, which is "back along") turns to face the road
        const turn = Math.atan2(-dy * side, -dx * side);
        houses.push({ around: x, along: y, height: groundHeight(x, y) - 0.25, turn, kind, scale, tint: random() });
      }
    }
  }
  return houses.filter((house) => {
    const room = HOUSE_ROOM[DISTRICTS[house.kind].id] * house.scale;
    // the seats of the quarry were set out before the steep street was cut through them
    if (roadDistance(house.around, house.along) < room * 0.6 || hangsOverAnEdge(house)) return false;
    return !lodgeNear(house.around, house.along, room + LODGE_ROOM) && !stallNear(house.around, house.along, room + 2);
  });
}
