// Finds the shortest open way between two places along roads, and along canal, rail and rope where those are open.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { DRY_ROADS, GREEN_LANE, HALVES } from './roads-that-can-be-lost.js';

const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

/** The nearest point of any open way: { way, at (point number), away }. */
export function nearestWay(place, ways) {
  let best = null;
  for (const way of ways) {
    for (let n = 0; n < way.line.length; n++) {
      const away = Math.hypot(wayRound(tidy(way.line[n][0]), place.around), place.along - way.line[n][1]);
      if (!best || away < best.away) best = { way, at: n, away };
    }
  }
  return best;
}

const EVERY_ROAD = [...ROAD_LINES.flatMap((road) => HALVES[road.id] ?? [road]), ...DRY_ROADS, GREEN_LANE];

/** The roads open now, without those that a letter has taken away. Each: { id, from, to, line, heights, length, kind }. */
export const openRoads = (isDone, isLost = () => false) => EVERY_ROAD.filter((road) => (!road.needs || isDone(road.needs)) && !isLost(road.id));

/**
 * The shortest way from place to place. Returns { length, points: [[around, along, height]], ids } with around counted
 * onward without a jump at the seam, or null when nothing leads there. cost(way) is the price of one metre.
 */
export function findTheWay(start, goal, ways, cost = () => 1) {
  const first = nearestWay(start, ways);
  const last = nearestWay(goal, ways);
  if (!first || !last) return null;
  const share = (n, way) => (n / (way.line.length - 1)) * way.length * cost(way);
  const best = new Map();
  const queue = [];
  const reach = (name, price, from, way, back) => {
    if (best.has(name) && best.get(name).price <= price) return;
    best.set(name, { price, from, way, back });
    queue.push([price, name]);
  };
  reach(first.way.from, share(first.at, first.way), null, first.way, true);
  reach(first.way.to, share(first.way.line.length - 1 - first.at, first.way), null, first.way, false);
  const links = new Map();
  for (const way of ways) {
    for (const [a, b, back] of [[way.from, way.to, false], [way.to, way.from, true]]) {
      if (!links.has(a)) links.set(a, []);
      links.get(a).push({ way, to: b, back });
    }
  }
  while (queue.length) {
    queue.sort((a, b) => b[0] - a[0]);
    const [price, name] = queue.pop();
    if (best.get(name).price < price) continue;
    for (const { way, to, back } of links.get(name) ?? []) reach(to, price + way.length * cost(way), name, way, back);
  }
  const ends = [];
  if (first.way === last.way) ends.push({ price: Math.abs(first.at - last.at) / (first.way.line.length - 1) * first.way.length * cost(first.way), direct: true });
  if (best.has(last.way.from)) ends.push({ price: best.get(last.way.from).price + share(last.at, last.way), name: last.way.from, back: false });
  if (best.has(last.way.to)) ends.push({ price: best.get(last.way.to).price + share(last.way.line.length - 1 - last.at, last.way), name: last.way.to, back: true });
  if (!ends.length) return null;
  ends.sort((a, b) => a.price - b.price);
  return joinTheLegs(first, last, ends[0], best);
}

function joinTheLegs(first, last, end, best) {
  const legs = [];
  if (end.direct) legs.push([first.way, first.at, last.at]);
  else {
    legs.push(end.back ? [last.way, last.way.line.length - 1, last.at] : [last.way, 0, last.at]);
    let name = end.name;
    while (name) {
      const step = best.get(name);
      const top = step.way.line.length - 1;
      if (step.from === null) legs.push([step.way, first.at, step.back ? 0 : top]);
      else legs.push(step.back ? [step.way, top, 0] : [step.way, 0, top]);
      name = step.from;
    }
    legs.reverse();
  }
  const points = [];
  const ids = [];
  let length = 0;
  // how much of it is road, water and rail: each has its own pace
  const metres = { road: first.away + last.away };
  for (const [way, from, to] of legs) {
    ids.push(way.id);
    const kind = way.kind ?? 'road';
    const step = Math.sign(to - from) || 1;
    for (let n = from; n !== to + step; n += step) {
      let around = way.line[n][0];
      if (points.length) {
        const before = points.at(-1);
        around = before[0] + wayRound(tidy(before[0]), tidy(around));
        const gap = Math.hypot(around - before[0], way.line[n][1] - before[1]);
        if (gap < 0.4) continue;
        length += gap;
        metres[kind] = (metres[kind] ?? 0) + gap;
      }
      points.push([around, way.line[n][1], way.heights[n]]);
    }
  }
  return { length: length + first.away + last.away, metres, points, ids };
}