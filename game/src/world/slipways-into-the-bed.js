// Ramps from the north bank down into the bed of the canal: two at every road that crosses it, one each way round the world.
import { roadById } from '../roads/road-curves.js';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { CANAL, canalAlong } from './land-features.js';

/** The four roads over the canal, in the order in which they stand round the world. */
const CROSSED_BY = ['ink-road', 'pear-road', 'stone-road', 'cut-road'];
/** Metres north of the middle of the canal where a track leaves its road. */
const LEAVES_AT = 15;
/** A ramp begins so far from its road, is so long, and lies so far from the middle of the bed. */
const FROM = 33;
const LONG = 26;
const ASIDE = [3.2, 7.8];
const TOP = 1.5;

/** Each place where a track leaves a road: { road, at (point of its line), around, along }. */
export const TURNINGS = CROSSED_BY.map((road) => {
  const { line } = roadById[road];
  const at = line.findIndex(([a, l]) => l - canalAlong(a) > LEAVES_AT);
  return { road, at, around: line[at][0], along: line[at][1] };
});

/** The way from a turning down to the middle of the bed, to the right (way 1) or to the left (way -1). */
export function downIntoTheBed({ around, along }, way) {
  const beside = (metres, off) => [around + way * metres, canalAlong(around + way * metres) + off];
  return [[around, along], beside(13, 11.5), beside(25, 7.6), beside(FROM, 5.6), beside(FROM + LONG * 0.55, 5), beside(FROM + LONG, 4), beside(FROM + LONG + 14, 0)];
}

/** How high a ramp lies at a place in the canal, or null where there is none. */
export function rampAt(around, along) {
  const off = along - canalAlong(around);
  if (off < ASIDE[0] || off > ASIDE[1]) return null;
  for (const turning of TURNINGS) {
    const away = Math.abs(wayRound(((turning.around % AROUND) + AROUND) % AROUND, around));
    if (away < FROM - 8 || away > FROM + LONG) continue;
    const share = Math.max(0, (away - FROM) / LONG);
    return TOP + (CANAL.bed - TOP) * share;
  }
  return null;
}
