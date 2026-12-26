// Finds the place for a flag beside the finger on the map: dry ground in the open, or else the nearest road.
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { nearestWay } from '../routes/find-the-way.js';
import { groundHeight } from '../world/ground.js';
import { whatIsUnderfoot } from './what-is-underfoot.js';

/** How steep a slope may be for a flag to be ridden or walked to. */
const STEEPEST = 0.6;
/** Metres between the places on the way from the road that are looked at. */
const STEP = 2;

/** Can somebody stand here with both feet on dry ground? */
function isGoodGround(game, around, along) {
  const { wet, around: across, along: ahead } = whatIsUnderfoot(game.land, around, along, groundHeight(around, along));
  return !wet && Math.hypot(across, ahead) < STEEPEST && !game.walls.isInside(around, along, groundHeight(around, along) + 1, 1);
}

/** The place of a flag planted at a finger: { around, along, height }. From there to the nearest road the ground is good all the way. */
export function whereAFlagCanStand(game, finger) {
  const { way, at, away } = nearestWay(finger, game.tools.roads().filter((road) => !road.lift));
  const road = { around: ((way.line[at][0] % AROUND) + AROUND) % AROUND, along: way.line[at][1], height: way.heights[at] };
  const across = game.tools.round(road.around, finger.around);
  let last = road;
  // out from the road as far as one can walk, so that no flag stands across a river or on a cliff
  for (let gone = 0; gone < away; gone += STEP) {
    const share = Math.min(1, (gone + STEP) / away);
    const around = (road.around + across * share + AROUND) % AROUND;
    const along = road.along + (finger.along - road.along) * share;
    if (isGoodGround(game, around, along)) last = { around, along, height: groundHeight(around, along) };
    // the shoulder of a road may be steep, but nobody rides up the bank of the canal
    else if (gone > 8 || way.isDry) break;
  }
  return last;
}
