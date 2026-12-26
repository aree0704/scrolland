// Finds where a road runs above the ground, and says how high its deck is there, so that bridges can be walked on.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { GREEN_LANE } from '../routes/roads-that-can-be-lost.js';
import { groundHeight } from '../world/ground.js';
import { ROAD_LINES } from './road-curves.js';

const SQUARE = 16;
const squares = new Map();

/** Every stretch of raised road: { road, from, to } as point numbers on its line. */
export const DECKS = [];

for (const road of [...ROAD_LINES, GREEN_LANE]) {
  const raised = road.line.map(([a, l], n) => road.heights[n] - groundHeight(a, l) > 0.55);
  let start = -1;
  for (let n = 0; n <= raised.length; n++) {
    if (raised[n] && start < 0) start = Math.max(0, n - 1);
    if (!raised[n] && start >= 0) {
      DECKS.push({ road, from: start, to: Math.min(road.line.length - 1, n) });
      start = -1;
    }
  }
}
for (const deck of DECKS) {
  for (let n = deck.from; n < deck.to; n++) {
    const [a, l] = deck.road.line[n];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const name = squareName(a + i * SQUARE * 0.6, l + j * SQUARE * 0.6);
        if (!squares.has(name)) squares.set(name, new Set());
        squares.get(name).add(deck);
      }
    }
  }
}

function squareName(around, along) {
  return `${Math.floor((((around % AROUND) + AROUND) % AROUND) / SQUARE)},${Math.floor(along / SQUARE)}`;
}

/** Points of a road's line, four metres each, over which a wheel rolls from the land on to the planks. */
const LIP = 0.6;

/** 0 where the planks begin on the land, 1 where the deck carries alone. An end in the middle of a crossing is firm. */
function firmness({ road, from, to }, at) {
  const before = from > 0 ? (at - from) / LIP : 1;
  const after = to < road.line.length - 1 ? (to - at) / LIP : 1;
  return Math.max(0, Math.min(1, before, after));
}

/**
 * The deck under a place: its height, its road and the way it runs, or null. isOpen(road, share) says whether that part of the road can
 * carry anyone yet (a raised drawbridge cannot).
 */
export function deckUnder(around, along, isOpen = () => true) {
  const list = squares.get(squareName(around, along));
  if (!list) return null;
  let best = null;
  for (const deck of list) {
    const { road } = deck;
    // of one bridge the nearest stretch counts: a higher one a few metres on would make a staircase of its ramp
    let nearest = null;
    for (let n = deck.from; n < deck.to; n++) {
      const [a0, l0] = road.line[n];
      const [a1, l1] = road.line[n + 1];
      const x = wayRound(((a0 % AROUND) + AROUND) % AROUND, around);
      const dx = a1 - a0;
      const dl = l1 - l0;
      const share = (x * dx + (along - l0) * dl) / (dx * dx + dl * dl);
      // past its end a deck goes on only where the whole road ends, in the middle of a crossing; elsewhere the land takes over
      const isPast = (share < 0 && n === deck.from && n > 0) || (share > 1 && n === deck.to - 1 && deck.to < road.line.length - 1);
      const t = Math.max(0, Math.min(1, share));
      const away = Math.hypot(x - dx * t, along - l0 - dl * t);
      if (away > road.width / 2 + 0.4 || (nearest && away >= nearest.away)) continue;
      nearest = { away, isPast, share: (n + t) / (road.line.length - 1), height: road.heights[n] + (road.heights[n + 1] - road.heights[n]) * t, road, way: Math.atan2(dx, dl), firm: firmness(deck, n + t) };
    }
    if (!nearest || nearest.isPast) continue;
    if (nearest.firm < 1) nearest.height = groundHeight(around, along) + Math.max(0, nearest.height - groundHeight(around, along)) * nearest.firm;
    // where two bridges cross it is the upper one
    if (isOpen(road, nearest.share) && (!best || nearest.height > best.height)) best = nearest;
  }
  return best;
}
