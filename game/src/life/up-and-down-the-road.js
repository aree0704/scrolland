// Walks somebody up one side of a road and down the other, for ever, with a proper turn at either end.
import { sideOf } from '../roads/road-curves.js';

/** Metres from one point of a road's line to the next. */
const STEP = 4;

/**
 * Where on the round somebody is after so many points of the line.
 * p: the place on the line, side: 1 on the way out, -1 on the way back, turned: how far they have come round, in radians.
 */
export function placeOnTheRound(run, last, aside) {
  const bend = aside / STEP;
  // half a turn takes as long as its half circle is, so that nobody hurries round it
  const half = (Math.PI / 2) * bend;
  const at = ((run % (last * 2)) + last * 2) % (last * 2);
  if (Math.abs(at - last) < half) {
    const turned = ((at - last + half) / (half * 2)) * Math.PI;
    return { p: last - half + Math.sin(turned) * bend, side: Math.cos(turned), turned };
  }
  const fromStart = at > last ? at - last * 2 : at;
  if (Math.abs(fromStart) < half) {
    const turned = Math.PI + ((fromStart + half) / (half * 2)) * Math.PI;
    return { p: half + Math.sin(turned) * bend, side: Math.cos(turned), turned };
  }
  return at < last ? { p: at, side: 1, turned: 0 } : { p: last * 2 - at, side: -1, turned: Math.PI };
}

/** The same place on the land: { middle, height, across, side, facing, lean }. across points to the right of the way out. */
export function upAndDown({ line, heights }, run, aside) {
  const last = line.length - 2;
  const { p, side, turned } = placeOnTheRound(run, last, aside);
  const i = Math.max(0, Math.min(last - 1, Math.floor(p)));
  const t = p - i;
  const [one, two] = [sideOf(line, i), sideOf(line, i + 1)];
  const across = [one[0] + (two[0] - one[0]) * t, one[1] + (two[1] - one[1]) * t];
  const long = Math.hypot(...across) || 1;
  across[0] /= long;
  across[1] /= long;
  return {
    middle: { around: line[i][0] + (line[i + 1][0] - line[i][0]) * t, along: line[i][1] + (line[i + 1][1] - line[i][1]) * t },
    height: heights[i] + (heights[i + 1] - heights[i]) * t,
    across,
    side,
    facing: Math.atan2(-across[1], across[0]) - turned,
    lean: Math.atan2(heights[i + 1] - heights[i], STEP) * Math.cos(turned),
  };
}
