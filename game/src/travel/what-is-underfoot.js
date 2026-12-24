// Says what a traveller would stand on at a place: ground, road, bridge deck or the platform of a landmark.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { howFar, isOpenNow } from '../rules/a-delivery-changes-the-map-for-good.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';
import { deckUnder } from '../roads/bridge-decks.js';
import { bankDistance, groundHeight, groundSlope, roadDistance } from '../world/ground.js';
import { ESTUARY } from '../world/land-features.js';
import { CANAL } from '../world/land-features.js';

const slope = { around: 0, along: 0 };

/** Has the water already come this far round the canal? */
export function canalIsWet(land, around) {
  const fill = howFar(land, 'canal-fills');
  return fill > 0 && Math.abs(wayRound(CANAL.sluice, around)) / 640 <= fill;
}

/** Can the bridge carry someone here yet? The raised drawbridge cannot. */
function bridgeIsOpen(land) {
  return (road, share) => {
    if (!road.needs || isOpenNow(land, road.needs)) return true;
    return road.id === 'bridge-street' && Math.abs(share - 0.5) > 0.085;
  };
}

/**
 * The highest thing at or a little above `height` that can be stood on.
 * Returns { height, surface, around, along (slopes), wet }.
 */
export function whatIsUnderfoot(land, around, along, height, out = {}) {
  const ground = groundHeight(around, along);
  out.height = ground;
  out.surface = roadDistance(around, along) < 0 ? 'road' : 'grass';
  out.wet = false;
  if (ground < 0.4) {
    const { best, kind } = bankDistance(around, along);
    out.surface = 'sand';
    if (best > 0.6 && (kind !== 'canal' || canalIsWet(land, around))) out.wet = true;
  }
  const deck = deckUnder(around, along, bridgeIsOpen(land));
  if (deck && deck.height > ground && height > deck.height - 1.6) {
    out.height = deck.height + 0.1;
    out.surface = 'deck';
    out.wet = false;
  }
  for (const mark of LANDMARKS) {
    const top = topHeight(mark);
    if (height < top - 1.5 || Math.abs(along - mark.top[1]) > 40) continue;
    const aside = wayRound(mark.top[0], around);
    const before = along - mark.top[1];
    // the high walk between the bridge towers is long and narrow, every other platform is round
    const isOn = mark.id === 'bridge' ? Math.abs(aside) < mark.top[3] && Math.abs(before) < 4.4 : Math.hypot(aside, before) < mark.top[3] * (mark.id === 'mill' ? 1 : 1.35);
    if (isOn && top > out.height) {
      out.height = top;
      out.surface = 'deck';
      out.wet = false;
      out.mark = mark.id;
    }
  }
  if (out.surface === 'deck') {
    out.around = 0;
    out.along = 0;
    if (deck && !out.mark) {
      const ahead = deckUnder(around + 1.5, along, () => true) ?? deck;
      const back = deckUnder(around - 1.5, along, () => true) ?? deck;
      const up = deckUnder(around, along + 1.5, () => true) ?? deck;
      const low = deckUnder(around, along - 1.5, () => true) ?? deck;
      out.around = (ahead.height - back.height) / 3;
      out.along = (up.height - low.height) / 3;
    }
  } else {
    groundSlope(around, along, slope);
    out.around = slope.around;
    out.along = slope.along;
  }
  out.mark = undefined;
  return out;
}

/** How far up a foot or a wheel finds a roof, and how steep the tiles count at most: the lowest gear still climbs them. */
const STEP_UP = 0.7;
const STEEPEST_TILES = 0.75;

/** Puts a roof underfoot where one is just below: { height, surface, slopes } in out are changed. */
export function orARoof(walls, around, along, height, out) {
  const roof = walls.roofOver(around, along);
  if (roof === null || roof <= out.height || roof > height + STEP_UP) return out;
  const steep = (one, two) => ((one ?? roof) - (two ?? roof)) / 0.8;
  out.height = roof;
  out.surface = 'roof';
  out.wet = false;
  out.around = steep(walls.roofOver(around + 0.4, along), walls.roofOver(around - 0.4, along));
  out.along = steep(walls.roofOver(around, along + 0.4), walls.roofOver(around, along - 0.4));
  const less = Math.min(1, STEEPEST_TILES / (Math.hypot(out.around, out.along) || 1));
  out.around *= less;
  out.along *= less;
  return out;
}

/** Tiles are smooth: whoever stands on them slides slowly towards the gutter, less while pedalling or walking against it. */
export function slipOnTheTiles(rider, ground, seconds) {
  if (ground.surface !== 'roof') return;
  const slip = Math.abs(rider.speed) > 1 ? 1 : 2.6;
  rider.around -= ground.around * slip * seconds;
  rider.along -= ground.along * slip * seconds;
}

export { ESTUARY };
