// Two ways that share their ground with another one: the dry road in the bed of the canal, and the green lane on the old rails.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { evenSteps, roadById, smoothLine } from '../roads/road-curves.js';
import { CROSSINGS } from '../roads/road-network.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';
import { downIntoTheBed, TURNINGS } from '../world/slipways-into-the-bed.js';
import { RAIL_WAY } from './canal-rail-and-ropes.js';

const measure = (line) => line.reduce((sum, p, n) => (n ? sum + Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1]) : 0), 0);
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

/**
 * The bed of the canal as a road, in four reaches from bridge to bridge. The first two are ridden from the first morning;
 * the others lie in mud until the carter has them paved.
 */
export const DRY_ROADS = TURNINGS.flatMap((start, n) => {
  const next = (n + 1) % TURNINGS.length;
  const end = { ...TURNINGS[next], around: start.around + ((wayRound(tidy(start.around), tidy(TURNINGS[next].around)) + AROUND) % AROUND) };
  const id = `dry-${n + 1}`;
  const stretch = (from, to, points, needs = n > 1 ? 'dry-road' : null) => {
    const line = smoothLine(points);
    return { id, from, to, line, heights: line.map(([a, l]) => groundHeight(tidy(a), l)), length: measure(line), width: 5, needs, isDry: true };
  };
  const inTheBed = (from, to) => {
    const steps = Math.ceil((to - from) / 14);
    return Array.from({ length: steps + 1 }, (_, k) => from + ((to - from) * k) / steps).map((a) => [a, canalAlong(a)]);
  };
  const [down, up] = [downIntoTheBed(start, 1), downIntoTheBed(end, -1).reverse()];
  const [from, to] = [down.at(-1)[0], up[0][0]];
  return [
    stretch(`turning-${n}`, `bed-${n}-right`, down),
    stretch(`bed-${n}-right`, `bed-${next}-left`, inTheBed(from, to)),
    stretch(`bed-${next}-left`, `turning-${next}`, up),
    // below the bridge at its end, from one reach to the next
    stretch(`bed-${next}-left`, `bed-${next}-right`, inTheBed(to, end.around * 2 - to), n > 0 ? 'dry-road' : null),
  ];
});

/** The railway line as a lane: the same bank and the same trestle, without the rails. */
const [halt, halfway] = [CROSSINGS.halt, CROSSINGS.halfway];
const onTheBank = evenSteps([[halt[0], halt[1]], ...RAIL_WAY.line, [halfway[0], halfway[1]]], 4);
const heightOfTheBank = ([a, l]) => {
  const n = RAIL_WAY.line.reduce((best, p, i) => (Math.hypot(p[0] - a, p[1] - l) < Math.hypot(RAIL_WAY.line[best][0] - a, RAIL_WAY.line[best][1] - l) ? i : best), 0);
  const away = Math.hypot(RAIL_WAY.line[n][0] - a, RAIL_WAY.line[n][1] - l);
  return away > 3 ? groundHeight(a, l) : Math.max(groundHeight(a, l), RAIL_WAY.heights[n]);
};
export const GREEN_LANE = { id: 'green-lane', from: 'halt', to: 'halfway', line: onTheBank, heights: onTheBank.map(heightOfTheBank), length: measure(onTheBank), width: 3.4, needs: 'green-lane', isBank: true };

/** The four roads over the canal in two halves each, so that a way can turn off between them. */
const cutAt = ({ road, at }, n) => {
  const whole = roadById[road];
  const part = (from, to, ends) => {
    const line = whole.line.slice(from, to);
    return { ...whole, ...ends, line, heights: whole.heights.slice(from, to), length: measure(line) };
  };
  return [part(0, at + 1, { to: `turning-${n}` }), part(at, whole.line.length, { from: `turning-${n}` })];
};
export const HALVES = Object.fromEntries(TURNINGS.map((turning, n) => [turning.road, cutAt(turning, n)]));
