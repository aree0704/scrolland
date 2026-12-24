// Sets out a new day on the land: the rider at the post office, the first letters, the lamp, and nothing changed yet.
import { AROUND, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { howFar, isOpenNow } from '../rules/a-delivery-changes-the-map-for-good.js';
import { STALLS } from '../districts/where-the-markets-stand.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';
import { FIRST_LETTERS } from '../letters/letter-list.js';
import { DOORS } from '../letters/where-the-doors-face.js';
import { CANAL_WAYS, RAIL_WAY, ROPES, wayNeeds } from '../routes/canal-rail-and-ropes.js';
import { findTheWay, openRoads } from '../routes/find-the-way.js';
import { newRider } from '../travel/move-the-rider.js';
import { Walls } from '../travel/walls-that-stop-you.js';
import { groundHeight } from '../world/ground.js';

const FOOT_REACH = { hill: 4.8, crane: 0, mill: 22, bridge: 0, quill: 19.5, pear: 15, needle: 8.4, viaduct: 0 };

/** Everything a rider can run into: houses, landmark feet, tree trunks are left out so that woods can be ridden through. */
function solidThings(houses, roomOf) {
  const solids = houses.map((house) => ({ around: house.around, along: house.along, reach: roomOf(house) * 0.62, top: house.height + 7 }));
  for (const mark of LANDMARKS) if (FOOT_REACH[mark.id]) solids.push({ around: mark.around, along: mark.along, reach: FOOT_REACH[mark.id], top: topHeight(mark) - 2.5 });
  for (const around of [1120, 480]) for (const x of [-24, -8, 8, 24]) solids.push({ around: around + x, along: 1180, reach: 4.6, top: 150 });
  for (const x of [-22, 22]) for (const z of [-9, 9]) solids.push({ around: 958 + x, along: 330 + z, reach: 3.6, top: 60 });
  for (const { lodge } of DOORS) if (lodge) solids.push({ around: lodge.around, along: lodge.along, reach: 1.7, top: groundHeight(lodge.around, lodge.along) + 4 });
  for (const { around, along } of STALLS) solids.push({ around, along, reach: 1.5, top: groundHeight(around, along) + 3 });
  solids.push({ around: 10, along: 27, reach: 7.5, top: 14 });
  return solids;
}

/** The last stretch from the end of the road to the thing itself, over open ground, so that the red line leaves nobody short. */
function onToTheVeryPlace(way, { around, along }) {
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
    findWay(from, to, kinds) {
      const ways = openRoads((id) => isOpenNow(land, id));
      if (kinds.includes('canal') && isOpen('canal')) ways.push(...CANAL_WAYS);
      if (kinds.includes('rail') && isOpen('rail')) ways.push(RAIL_WAY);
      return findTheWay(from, to, ways, (way) => (way.kind === 'canal' ? 0.8 : way.kind === 'rail' ? 0.6 : 1));
    },
  };
  return tools;
}

/** A fresh game. saved: what an earlier visit left behind. */
export function newGame({ houses = [], roomOf = () => 6, saved = null } = {}) {
  const start = { around: 12, along: 52 };
  const land = { changes: {} };
  const game = {
    time: 0,
    name: 'HARE',
    rider: newRider({ ...start, height: groundHeight(start.around, start.along), heading: 0.06 }),
    post: { satchel: [...FIRST_LETTERS], delivered: [], inHand: FIRST_LETTERS[0], stamps: 0, gear: [] },
    land,
    lamp: { along: 520, way: 1 },
    discovery: { read: [], found: [], climbed: [], heard: [], told: [], gaze: 0, gazeAt: null },
    walls: new Walls(solidThings(houses, roomOf)),
    tools: wayTools(land),
    options: [],
    choice: 'road',
    route: null,
    counts: { leaps: 0, metres: 0, crossings: 0 },
    events: [],
  };
  if (saved) {
    Object.assign(game.rider, saved.rider);
    Object.assign(game.post, saved.post);
    Object.assign(land.changes, saved.changes);
    Object.assign(game.lamp, saved.lamp);
    Object.assign(game.discovery, saved.discovery);
    Object.assign(game.counts, saved.counts);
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
    rider: onFoot ? { around, along, height, heading } : game.lastRoad, post: game.post, changes, lamp: game.lamp, discovery: { ...game.discovery, gaze: 0, gazeAt: null }, counts: game.counts, time: game.time, name: game.name,
  };
}
export { AROUND };
