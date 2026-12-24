// Turns the list of roads into smooth lines with a point every few metres.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { CROSSINGS, ROADS } from './road-network.js';

const STEP = 4;

/** A smooth line through control points (centripetal enough for our gentle bends), resampled to even steps. */
export function smoothLine(points, step = STEP) {
  const p = [points[0], ...points, points[points.length - 1]];
  const raw = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const t2 = t * t;
      const t3 = t2 * t;
      raw.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3)));
    }
  }
  raw.push(points[points.length - 1]);
  return evenSteps(raw, step);
}

/** The same line with its points an even distance apart; the ends stay where they are. */
export function evenSteps(raw, step) {
  const lengths = [0];
  for (let i = 1; i < raw.length; i++) lengths.push(lengths[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const total = lengths[lengths.length - 1];
  const count = Math.max(2, Math.round(total / step));
  const line = [];
  let j = 0;
  for (let i = 0; i <= count; i++) {
    const want = (total * i) / count;
    while (j < raw.length - 2 && lengths[j + 1] < want) j++;
    const t = (want - lengths[j]) / Math.max(1e-6, lengths[j + 1] - lengths[j]);
    line.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * t, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * t]);
  }
  return line;
}

/** The direction square to a line at one of its points, to the right of whoever follows it. */
export function sideOf(line, n) {
  const a = line[Math.max(0, n - 1)];
  const b = line[Math.min(line.length - 1, n + 1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
}

/** Control points of a road, with around counted onward from its first crossing so that no line jumps at the seam. */
function controlPoints(road) {
  const start = CROSSINGS[road.from];
  const end = CROSSINGS[road.to];
  if (road.spiral) return spiralPoints(road.spiral, start, end);
  const points = [[start[0], start[1]]];
  let last = start[0];
  for (const [around, along] of [...(road.via ?? []), end]) {
    last += wayRound(((last % AROUND) + AROUND) % AROUND, ((around % AROUND) + AROUND) % AROUND);
    points.push([last, along]);
  }
  return points;
}

/** A road that winds up a round hill: it starts at the foot nearest the crossing and ends on the top. */
function spiralPoints(spiral, start, top) {
  const points = [[start[0], start[1]]];
  const first = Math.atan2(start[1] - top[1], wayRound(top[0], start[0]));
  const middle = start[0] + wayRound(start[0], top[0]);
  const count = Math.round(spiral.turns * 20);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const turn = first + t * spiral.turns * Math.PI * 2;
    const reach = spiral.outer + (spiral.inner - spiral.outer) * t;
    points.push([middle + Math.cos(turn) * reach, top[1] + Math.sin(turn) * reach]);
  }
  return points;
}

/** Every road with its line: { ...road, line: [[around, along], ...], length } */
export const ROAD_LINES = ROADS.map((road) => {
  const line = smoothLine(controlPoints(road));
  let length = 0;
  for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return { ...road, line, length };
});

export const roadById = Object.fromEntries(ROAD_LINES.map((road) => [road.id, road]));
