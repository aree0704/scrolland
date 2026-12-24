// The one rule of the world: the land is a map rolled into a tube, and unrolling it gives the map screen.

/** The land as a flat sheet: metres round (it wraps), metres long, and the radius it is rolled to. */
export const AROUND = 1280;
export const ALONG = 1440;
export const RADIUS = AROUND / (Math.PI * 2);

/** Where a point of the flat sheet stands when the sheet is rolled (roll 1 = closed tube, roll 0 = flat map). */
export function rollTheMapIntoATube(around, height, along, roll = 1, middle = 0, out = { x: 0, y: 0, z: 0 }) {
  const bend = Math.max(roll, 0.0005) / RADIUS;
  const turn = (around - middle) * bend;
  const half = Math.sin(turn / 2);
  out.x = Math.sin(turn) / bend - height * Math.sin(turn);
  out.y = (2 * half * half) / bend + height * Math.cos(turn);
  out.z = -along;
  return out;
}

/** The same sheet, opened: how far the roll has gone after some seconds of holding the map open or closed. */
export function unrollTheWorld(state, wantsMap, seconds) {
  const target = wantsMap ? 1 : 0;
  const step = seconds / 1.5;
  state.open += Math.max(-step, Math.min(step, target - state.open));
  const eased = state.open * state.open * (3 - 2 * state.open);
  state.roll = 1 - eased;
  return state;
}

/** The land straight over your head: the opposite side of the tube. */
export function overheadOf(around) {
  return (around + AROUND / 2) % AROUND;
}

/** The shortest way round from one side to the other, positive to the right, never more than half the land. */
export function wayRound(from, to) {
  let gap = (to - from) % AROUND;
  if (gap > AROUND / 2) gap -= AROUND;
  if (gap < -AROUND / 2) gap += AROUND;
  return gap;
}

/** The straight line through the air between two places on the land. */
export function straightAcross(a, b) {
  const turn = wayRound(a.around, b.around) / RADIUS;
  const ra = RADIUS - (a.height ?? 0);
  const rb = RADIUS - (b.height ?? 0);
  const across = ra * ra + rb * rb - 2 * ra * rb * Math.cos(turn);
  return Math.sqrt(Math.max(0, across) + (a.along - b.along) ** 2);
}
