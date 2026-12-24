// Finds where a road runs above the ground, and says how high its deck is there, so that bridges can be walked on.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { groundHeight } from '../world/ground.js';
import { ROAD_LINES } from './road-curves.js';

const SQUARE = 16;
const squares = new Map();

/** Every stretch of raised road: { road, from, to } as point numbers on its line. */
export const DECKS = [];

for (const road of ROAD_LINES) {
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
    for (let n = deck.from; n < deck.to; n++) {
      const [a0, l0] = road.line[n];
      const [a1, l1] = road.line[n + 1];
      const x = wayRound(((a0 % AROUND) + AROUND) % AROUND, around);
      const dx = a1 - a0;
      const dl = l1 - l0;
      const t = Math.max(0, Math.min(1, (x * dx + (along - l0) * dl) / (dx * dx + dl * dl)));
      const away = Math.hypot(x - dx * t, along - l0 - dl * t);
      if (away > road.width / 2 + 0.4) continue;
      if (!isOpen(road, (n + t) / (road.line.length - 1))) continue;
      const height = road.heights[n] + (road.heights[n + 1] - road.heights[n]) * t;
      if (!best || height > best.height) best = { height, road, way: Math.atan2(dx, dl) };
    }
  }
  return best;
}
