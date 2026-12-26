// The one ground that everything stands on: a grid of heights with roads levelled and water cut in, and quick ways to ask it.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { canalAlong, CANAL, ESTUARY, PONDS } from './land-features.js';
import { raiseTheHills } from './raise-the-hills.js';
import { rampAt } from './slipways-into-the-bed.js';
import { layeredNoise, smoothBetween } from './smooth-noise.js';

export const CELL = 2.5;
export const COLUMNS = AROUND / CELL;
export const ROWS = ALONG / CELL + 1;

const heights = new Float32Array(COLUMNS * ROWS);
const column = (i) => ((i % COLUMNS) + COLUMNS) % COLUMNS;

for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) heights[j * COLUMNS + i] = raiseTheHills(i * CELL, j * CELL);

function sample(grid, around, along) {
  const x = around / CELL;
  const y = Math.max(0, Math.min(ROWS - 1.001, along / CELL));
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const a = column(i);
  const b = column(i + 1);
  const low = grid[j * COLUMNS + a] * (1 - u) + grid[j * COLUMNS + b] * u;
  const high = grid[(j + 1) * COLUMNS + a] * (1 - u) + grid[(j + 1) * COLUMNS + b] * u;
  return low * (1 - v) + high * v;
}

const HUMP = 1.5;
/** How steeply a bridge may begin: a bicycle rolls on to it, and does not run against a step. */
const STEEPEST_RAMP = 0.27;

/** Gives every road an even height along its length, then levels the land under it. */
function levelTheRoads() {
  const bare = heights.slice();
  const sum = new Float32Array(heights.length);
  const weight = new Float32Array(heights.length);
  for (const road of ROAD_LINES) {
    const raw = road.line.map(([a, l]) => sample(bare, a, l));
    const last = raw.length - 1;
    const reach = road.spiral ? 3 : 9;
    road.heights = raw.map((height, n) => {
      let total = 0;
      let share = 0;
      for (let k = -reach; k <= reach; k++) {
        const w = 1 + Math.cos((k / (reach + 1)) * Math.PI);
        total += raw[Math.max(0, Math.min(last, n + k))] * w;
        share += w;
      }
      return total / share;
    });
    if (road.spiral) road.heights = road.heights.map((_, n) => raw[0] + (road.spiral.rise + 5 - raw[0]) * smoothClimb(n / last));
    if (road.even) road.heights = raw.map((_, n) => raw[0] + (raw[last] - raw[0]) * smoothClimb(n / last));
    if (road.lift) {
      const metres = road.length / last;
      road.heights = road.heights.map((height, n) => height + Math.min(road.lift * Math.pow(Math.sin((n / last) * Math.PI), 0.62), Math.min(n, last - n) * metres * STEEPEST_RAMP));
    }
  }
  const ends = {};
  for (const road of ROAD_LINES) {
    for (const [name, height] of [[road.from, road.heights[0]], [road.to, road.heights.at(-1)]]) {
      const entry = (ends[name] ??= { total: 0, count: 0 });
      entry.total += height;
      entry.count++;
    }
  }
  for (const road of ROAD_LINES) {
    const last = road.heights.length - 1;
    const first = ends[road.from].total / ends[road.from].count - road.heights[0];
    const final = ends[road.to].total / ends[road.to].count - road.heights[last];
    const blend = Math.min(12, last / 2);
    road.heights = road.heights.map((height, n) => height + first * smoothBetween(blend, 0, n) + final * smoothBetween(last - blend, last, n));
    if (road.lift) continue;
    // a road goes over the canal on a hump, so that whoever stands in a punt can pass below with their hat on
    road.heights = road.heights.map((height, n) => height + HUMP * smoothBetween(30, 7, Math.abs(road.line[n][1] - canalAlong(road.line[n][0]))));
    const full = road.width / 2 + 2.2;
    const fade = road.spiral || road.even ? 5 : 13;
    road.line.forEach(([a, l], n) => {
      const cells = Math.ceil((full + fade) / CELL);
      const ci = Math.round(a / CELL);
      const cj = Math.round(l / CELL);
      for (let j = Math.max(0, cj - cells); j <= Math.min(ROWS - 1, cj + cells); j++) {
        for (let i = ci - cells; i <= ci + cells; i++) {
          const away = Math.hypot(i * CELL - a, j * CELL - l);
          if (away > full + fade) continue;
          const w = Math.pow(1 - Math.max(0, away - full) / (fade + 0.01), 3) / (0.4 + away * away * 0.05);
          const at = j * COLUMNS + column(i);
          sum[at] += road.heights[n] * w;
          weight[at] += w;
          if (away - road.width / 2 < whose[at]) {
            whose[at] = away - road.width / 2;
            roadNumber[at] = ROAD_LINES.indexOf(road) + 1;
          }
          shelf[at] = Math.min(shelf[at], away - full);
          if (!road.needs) near[at] = Math.min(near[at], away - full);
        }
      }
    });
  }
  for (let at = 0; at < heights.length; at++) {
    if (weight[at] <= 0) continue;
    const share = smoothBetween(12, 0, shelf[at]);
    heights[at] += (sum[at] / weight[at] - heights[at]) * share;
  }
}
const near = new Float32Array(heights.length).fill(1e6);
const shelf = new Float32Array(heights.length).fill(1e6);
/** Which road a grid cell belongs to, counted from 1, and how far it is from the edge of that one. */
const whose = new Float32Array(heights.length).fill(1.6);
const roadNumber = new Uint8Array(heights.length);
const smoothClimb = (t) => t * 0.94 + 0.06 * t * t * (3 - 2 * t);

/** How deep into water a place lies: below 0 is dry land, in metres from the bank. */
export function bankDistance(around, along) {
  let best = CANAL.half - Math.abs(along - canalAlong(around));
  let kind = 'canal';
  if (along > ESTUARY.from - 30 && along < ESTUARY.to + 40) {
    const wide = ESTUARY.half + layeredNoise(around, along, 14, 2, 31) * 20;
    const ends = Math.min(along - ESTUARY.from, ESTUARY.to - along + 14) * 0.7;
    const taper = wide * smoothBetween(-10, 70, Math.min(along - ESTUARY.from, (ESTUARY.to - along) * 0.6 + 30));
    const inside = Math.min(taper - Math.abs(wayRound(ESTUARY.around, around)), ends);
    if (inside > best) { best = inside; kind = 'estuary'; }
  }
  for (const [a, l, r] of PONDS) {
    const inside = r - Math.hypot(wayRound(a, around), along - l);
    if (inside > best) { best = inside; kind = 'pond'; }
  }
  return { best, kind };
}

function cutTheWater() {
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLUMNS; i++) {
      const { best, kind } = bankDistance(i * CELL, j * CELL);
      if (best < -9) continue;
      const at = j * COLUMNS + i;
      const bed = kind === 'canal' ? CANAL.bed : kind === 'estuary' ? ESTUARY.bed : -2.6;
      const slope = kind === 'canal' ? 3.2 : 6;
      const ramp = kind === 'canal' ? rampAt(i * CELL, j * CELL) : null;
      const cut = Math.max(ramp ?? -Infinity, 1.5 + (bed - 1.5) * smoothBetween(-1.5, slope, best));
      if (best > -1.5) heights[at] = Math.min(heights[at], cut);
      else heights[at] += (Math.min(heights[at], 1.5) - heights[at]) * smoothBetween(-9, -1.5, best);
    }
  }
}

levelTheRoads();
cutTheWater();

/** The height of the ground at a place. */
export const groundHeight = (around, along) => sample(heights, around, along);

/** The steepness of the ground: metres of rise per metre, to the right and ahead. */
export function groundSlope(around, along, out = { around: 0, along: 0 }) {
  out.around = (groundHeight(around + 1.4, along) - groundHeight(around - 1.4, along)) / 2.8;
  out.along = (groundHeight(around, along + 1.4) - groundHeight(around, along - 1.4)) / 2.8;
  return out;
}

/** How near a grid cell is to the edge of an open road, for painting and planting; below 0 is on the road. */
export const roadDistance = (around, along) => near[Math.max(0, Math.min(ROWS - 1, Math.round(along / CELL))) * COLUMNS + column(Math.round(around / CELL))];

/** The same for every road, also those that a letter has yet to open: nobody builds on them. */
export const plannedRoadDistance = (around, along) => shelf[Math.max(0, Math.min(ROWS - 1, Math.round(along / CELL))) * COLUMNS + column(Math.round(around / CELL))];

/** The road that runs over a place, whether it is open or not, or undefined. */
export const roadAt = (around, along) => ROAD_LINES[roadNumber[Math.max(0, Math.min(ROWS - 1, Math.round(along / CELL))) * COLUMNS + column(Math.round(around / CELL))] - 1];

export const heightGrid = heights;
