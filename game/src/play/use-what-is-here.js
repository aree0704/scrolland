// The one button that does whatever can be done here: climb, take the punt, the trolley or the rope, collect, buy, wait.
import { AROUND, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { MOST_LETTERS } from '../rules/a-full-satchel-is-heavier.js';
import { nearestThingToUse } from '../rules/change-how-you-travel.js';
import { lettersWaiting, takeTheLetter } from '../rules/the-next-address-is-overhead.js';
import { setBackOnTheRoad } from '../rules/never-lost-never-stuck.js';
import { aheadOnTheLine } from '../rules/punt-trolley-and-rope.js';
import { buyTheGear } from '../rules/stamps-buy-better-gear.js';
import { LETTERS } from '../letters/letter-list.js';
import { CANAL_LENGTH, CANAL_RING, RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { nearestWay, openRoads } from '../routes/find-the-way.js';
import { placeOnTheRope } from '../travel/move-the-rider.js';
import { THINGS_TO_USE } from '../travel/things-to-use.js';
import { groundHeight } from '../world/ground.js';

/** What there is to use where the rider stands, or null: the page prints its name beside the button. */
export function whatIsHere({ rider, post, tools, shutDoor }) {
  if (!['bike', 'walk'].includes(rider.mode)) return null;
  if (shutDoor && Math.abs(rider.speed) < 3) return { kind: 'wait', label: `SIT ON THE STEP UNTIL IT IS ${LETTERS[shutDoor].hours === 'dark' ? 'DARK' : 'LIGHT'}` };
  const near = nearestThingToUse(rider, THINGS_TO_USE, wayRound, (id) => tools.isOpen(id));
  return near?.kind === 'market' && post.gear?.includes(near.piece.id) ? null : near;
}

/** Uses it. On the water and on the rails the same button steps off. */
export function useWhatIsHere(game, tell) {
  const { rider, post, near: thing } = game;
  if (rider.mode === 'punt' || rider.mode === 'trolley') {
    setBackOnTheRoad(rider, nearestRoadPlace(game));
    return tell({ kind: 'step-off' });
  }
  if (!thing) return null;
  if (thing.kind === 'post') {
    const taken = lettersWaiting(post, LETTERS).filter((letter) => takeTheLetter(post, letter.id, MOST_LETTERS));
    game.askAgain = 0;
    return tell({ kind: 'collected', taken });
  }
  if (thing.kind === 'market') {
    game.askAgain = 0;
    return tell({ kind: 'market', piece: thing.piece, answer: buyTheGear(post, thing.piece) });
  }
  Object.assign(rider, { speed: 0, speedAround: 0, speedAlong: 0, speedUp: 0, lean: 0, bank: 0 });
  if (thing.kind === 'wait') game.waiting = { hurry: 1 };
  else TAKE[thing.kind](rider, thing, game.line?.points);
  return tell({ kind: 'use', thing });
}

/** How each way of travelling begins. */
const TAKE = {
  ladder(rider, { ladder, down }) {
    Object.assign(rider, { mode: 'climb', ladder, around: ladder.around, along: ladder.along, heading: ladder.faces, height: down ? ladder.to - 0.5 : ladder.from + 0.2 });
  },
  punt(rider, thing, line) {
    const { at } = nearestWay(rider, [{ line: CANAL_RING }]);
    const way = aheadOnTheLine(rider, CANAL_RING, line, wayRound);
    Object.assign(rider, { mode: 'punt', ride: { at: CANAL_LENGTH * 1000 + (at / (CANAL_RING.length - 1)) * CANAL_LENGTH, length: Infinity, speed: 0, way } });
  },
  trolley(rider, { end }) {
    Object.assign(rider, { mode: 'trolley', ride: { at: end ? RAIL_WAY.length : 0, length: RAIL_WAY.length, speed: 0, way: end ? -1 : 1 } });
  },
  rope(rider, { from, to }) {
    Object.assign(rider, { mode: 'rope', ride: { at: 0, length: straightAcross(from, to), speed: 0, from, to } });
    placeOnTheRope(rider, rider.ride);
  },
};

/** The nearest dry place on an open road, facing along it. */
export function nearestRoadPlace(game) {
  const { way, at } = nearestWay(game.rider, openRoads((id) => game.tools.isOpen(id)).filter((road) => !road.lift));
  const n = Math.min(at, way.line.length - 2);
  const [a, along] = way.line[n];
  const [b, m] = way.line[n + 1];
  const around = ((a % AROUND) + AROUND) % AROUND;
  return { around, along, height: Math.max(way.heights[n], groundHeight(around, along)), heading: Math.atan2(b - a, m - along) };
}
