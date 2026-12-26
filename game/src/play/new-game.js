// Sets out a new day on the land: the rider at the post office, the first letters, the lamp, and nothing changed yet.
import { AROUND, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { howFar, isOpenNow } from '../rules/a-delivery-changes-the-map-for-good.js';
import { isGone } from '../rules/every-letter-opens-and-closes.js';
import { flagAt } from '../rules/plant-your-own-flag.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';
import { FIRST_LETTERS } from '../letters/letter-list.js';
import { CANAL_WAYS, RAIL_WAY, ROPES, wayNeeds } from '../routes/canal-rail-and-ropes.js';
import { findTheWay, openRoads } from '../routes/find-the-way.js';
import { Leaves } from '../travel/leaves-brush-past-you.js';
import { newRider } from '../travel/move-the-rider.js';
import { Walls } from '../travel/walls-that-stop-you.js';
import { everythingSolid } from '../travel/what-is-solid-on-the-land.js';
import { groundHeight } from '../world/ground.js';

/** The last stretch from the end of the road to the thing itself, over open ground, so that the red line leaves nobody short. */
export function onToTheVeryPlace(way, { around, along }) {
  const [a, l] = way.points.at(-1);
  const across = wayRound(((a % AROUND) + AROUND) % AROUND, around);
  const metres = Math.hypot(across, along - l);
  const steps = Math.floor(metres / 4);
  for (let n = 1; n <= steps; n++) {
    const at = [a + (across * n) / steps, l + ((along - l) * n) / steps];
    way.points.push([...at, groundHeight(((at[0] % AROUND) + AROUND) % AROUND, at[1])]);
  }
  return way;
}

/** The questions that comparing the ways needs answered, bound to the present state of the land. */
export function wayTools(land) {
  const isOpen = (name) => isOpenNow(land, wayNeeds[name] ?? name);
  const tools = {
    isOpen,
    howFar: (name) => howFar(land, wayNeeds[name] ?? name),
    round: wayRound,
    across: straightAcross,
    ropes: ROPES,
    climbs: LANDMARKS.map((mark) => ({ id: mark.id, name: mark.name, around: mark.ladder[0], along: mark.ladder[1], height: topHeight(mark), top: mark.top })),
    findLadder: (from, climb) => {
      const way = tools.findWay(from, climb, ['road']);
      return way && climb.id !== 'bridge' ? onToTheVeryPlace(way, climb) : way;
    },
    isLost: (name) => isGone(land, name),
    roads: () => openRoads((id) => isOpenNow(land, id), (id) => isGone(land, id)),
    findWay(from, to, kinds) {
      const ways = tools.roads();
      if (kinds.includes('canal') && isOpen('canal')) ways.push(...CANAL_WAYS);
      if (kinds.includes('rail') && isOpen('rail')) ways.push(RAIL_WAY);
      return findTheWay(from, to, ways, (way) => (way.kind === 'canal' ? 0.8 : way.kind === 'rail' ? 0.6 : 1));
    },
  };
  return tools;
}

/** A fresh game. saved: what an earlier visit left behind. */
export function newGame({ houses = [], plants = [], saved = null } = {}) {
  const start = { around: 12, along: 52 };
  const land = { changes: {} };
  const game = {
    time: 0,
    name: 'HARE',
    rider: newRider({ ...start, height: groundHeight(start.around, start.along), heading: 0.06 }),
    post: { satchel: [...FIRST_LETTERS], delivered: [], refused: [], byGoose: [], lying: {}, inHand: FIRST_LETTERS[0], stamps: 0, gear: [] },
    land,
    lamp: { along: 520, way: 1 },
    discovery: { read: [], found: [], climbed: [], heard: [], told: [], gaze: 0, gazeAt: null },
    walls: new Walls(everythingSolid(houses)),
    leaves: new Leaves(plants),
    tools: wayTools(land),
    options: [],
    choice: 'road',
    route: null,
    flag: null,
    falling: null,
    counts: { leaps: 0, metres: 0, crossings: 0, byAir: 0, mostInOneFlight: 0 },
    events: [],
  };
  if (saved) {
    Object.assign(game.rider, saved.rider);
    Object.assign(game.post, saved.post);
    Object.assign(land.changes, saved.changes);
    Object.assign(game.lamp, saved.lamp);
    Object.assign(game.discovery, saved.discovery);
    Object.assign(game.counts, saved.counts);
    if (saved.flag) game.flag = flagAt(saved.flag);
    game.time = saved.time ?? 0;
    game.name = saved.name ?? game.name;
  }
  return game;
}

/** What is worth keeping between visits. */
export function whatToSave(game) {
  const { around, along, height, heading } = game.rider;
  const onFoot = ['bike', 'walk'].includes(game.rider.mode);
  const changes = Object.fromEntries(Object.keys(game.land.changes).map((id) => [id, 1]));
  return {
    rider: onFoot ? { around, along, height, heading } : game.lastRoad, post: game.post, flag: game.flag, changes, lamp: game.lamp, discovery: { ...game.discovery, gaze: 0, gazeAt: null }, counts: game.counts, time: game.time, name: game.name,
  };
}
export { AROUND };
