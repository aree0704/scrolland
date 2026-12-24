// Down is wherever you stand: crossing the middle, "up" swings round to the other side, slowly while you weigh nothing.

/**
 * Turns the camera's sense of up towards the rider's. Both are angles round the tube. With no weight the picture
 * hangs still; as weight returns it rolls over until the land you are falling to is below you.
 */
export function turnUpOver(sense, riderTurn, weight, seconds) {
  let gap = riderTurn - sense.turn;
  gap = Math.atan2(Math.sin(gap), Math.cos(gap));
  const haste = 0.35 + 9 * Math.pow(Math.min(1, weight * 1.6), 2);
  const wanted = gap * haste;
  const most = 1.5 + weight * 14;
  sense.speed += (Math.max(-most, Math.min(most, wanted)) - sense.speed) * Math.min(1, seconds * 7);
  const step = sense.speed * seconds;
  sense.turn += Math.abs(step) > Math.abs(gap) && Math.sign(step) === Math.sign(gap) ? gap : step;
  return sense.turn;
}
