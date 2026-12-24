// A patient player made of rules: rides a route, climbs, leaps and lands. The proofs and the screenshots use it.
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';

export const idle = () => ({ push: 0, turn: 0, hard: false, leap: false, leapNow: false, look: 0 });

/** The way to a place as the crow flies through the tube, seen from the rider: right, up, ahead, and metres. */
export function straightTo(rider, place) {
  const spot = (around, height) => [Math.sin(around / RADIUS) * (RADIUS - height), -Math.cos(around / RADIUS) * (RADIUS - height)];
  const [x0, y0] = spot(rider.around, rider.height);
  const [x1, y1] = spot(place.around, place.height ?? 5);
  const turn = rider.around / RADIUS;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const right = dx * Math.cos(turn) + dy * Math.sin(turn);
  const up = -dx * Math.sin(turn) + dy * Math.cos(turn);
  const ahead = place.along - rider.along;
  return { right, up, ahead, metres: Math.hypot(right, up, ahead) };
}

const turnTowards = (rider, way) => {
  const gap = way - rider.heading;
  return Math.atan2(Math.sin(gap), Math.cos(gap));
};

/** Follows a line of points by bicycle, slowing for bends and for the door at its end. */
export function rideTheRoute(rider, points, stopAtEnd = true) {
  const controls = idle();
  let near = 0;
  let best = Infinity;
  for (let n = 0; n < points.length; n++) {
    const away = Math.hypot(wayRound(points[n][0], rider.around), points[n][1] - rider.along);
    if (away < best) { best = away; near = n; }
  }
  const reach = 1 + Math.round(Math.max(1, Math.abs(rider.speed) * 0.16));
  const aim = points[Math.min(points.length - 1, near + reach)];
  const later = points[Math.min(points.length - 1, near + reach * 3)];
  const gap = turnTowards(rider, Math.atan2(wayRound(rider.around, aim[0]), aim[1] - rider.along));
  const bend = Math.abs(turnTowards(rider, Math.atan2(wayRound(rider.around, later[0]), later[1] - rider.along)));
  controls.turn = Math.max(-1, Math.min(1, gap * 2.6));
  const left = (points.length - 1 - near) * 4;
  let limit = Math.max(4.5, 17 - bend * 13 - Math.abs(gap) * 8);
  if (stopAtEnd) limit = Math.min(limit, 2.2 + left * 0.35);
  controls.push = rider.speed < limit ? 1 : rider.speed > limit + 1.5 ? -1 : 0;
  controls.hard = rider.grade > 0.08;
  return controls;
}

/** Rides or walks straight at a near place. */
export function goStraightTo(rider, place, pace = 6) {
  const controls = idle();
  const way = Math.atan2(wayRound(rider.around, place.around), place.along - rider.along);
  const gap = turnTowards(rider, way);
  if (rider.mode === 'walk') {
    controls.look = way;
    controls.push = 1;
    return controls;
  }
  controls.turn = Math.max(-1, Math.min(1, gap * 2.4));
  controls.push = rider.speed < (Math.abs(gap) > 0.9 ? 2.4 : pace) ? 1 : -0.6;
  return controls;
}

/** Down to this height it is safe to fold the wings and drop: only the platform of the viaduct is higher. */
const OVER_THE_ROOFS = 112;
/** Does a taller platform stand over this door? Whoever drops there with folded wings falls on it. */
const isUnderAPlatform = (place) => LANDMARKS.some((mark) => topHeight(mark) > OVER_THE_ROOFS && Math.hypot(wayRound(mark.top[0], place.around), mark.top[1] - place.along) < 90);

/** Steers a leap at something that floats near the middle: folded on the way up, wings out as soon as the climb fades. */
export function flyThrough(rider, place) {
  const controls = idle();
  const way = straightTo(rider, place);
  const bearing = turnTowards(rider, Math.atan2(way.right, way.ahead));
  if (rider.wings < 0.35) {
    controls.turn = Math.max(-1, Math.min(1, Math.sin(bearing) * 1.5));
    controls.push = Math.max(-1, Math.min(1, Math.cos(bearing) * 1.5));
    if (!rider.wantsWings && rider.height > 110 && (rider.speedUp < 7 || way.up < 6)) controls.leapNow = true;
    return controls;
  }
  controls.turn = Math.max(-1, Math.min(1, bearing * 1.8));
  const flat = Math.max(6, Math.hypot(way.right, way.ahead));
  const wantsUp = Math.max(-6, Math.min(6, (way.up / flat) * rider.speed));
  controls.push = Math.max(-0.9, Math.min(0.9, (rider.speedUp - wantsUp) * 0.3 + (rider.airSpeed < 6 ? 0.5 : 0)));
  return controls;
}

/** Steers a leap and the glide after it: folded to the middle, then wings out and round towards the door. */
export function flyTo(rider, place) {
  const controls = idle();
  const way = straightTo(rider, place);
  const weight = weightAtHeight(rider.height);
  const bearing = turnTowards(rider, Math.atan2(way.right, way.ahead));
  const over = Math.abs(wayRound(rider.around, place.around)) < 330;
  const flat = Math.hypot(way.right, way.ahead);
  if (rider.wings < 0.35) {
    controls.turn = Math.max(-1, Math.min(1, Math.sin(bearing) * 1.5));
    controls.push = Math.max(-1, Math.min(1, Math.cos(bearing) * 1.5));
    const closeBy = flat < rider.height * 2.4;
    const enough = closeBy ? rider.speedUp < -17 || rider.height < OVER_THE_ROOFS : rider.speedUp < -1.6;
    if (!rider.wantsWings && over && enough && weight > 0.05) controls.leapNow = true;
    return controls;
  }
  // far too high over the door: fold the wings and drop
  if (!isUnderAPlatform(place) && rider.height > OVER_THE_ROOFS + 10 && flat < rider.height * 0.8 && rider.wings > 0.95 && rider.speedUp > -8) {
    controls.leapNow = true;
    return controls;
  }
  controls.turn = Math.max(-1, Math.min(1, bearing * 1.8));
  // too high for the distance left: spiral down; a little high: nose down; near the ground: flare
  const share = flat / Math.max(1, rider.height * 6.8);
  if (share < 0.5 && rider.height > 22) {
    controls.turn = bearing < 0 ? -1 : 1;
    controls.push = rider.airSpeed > 18 ? -0.3 : 0.4;
  } else if (share < 1) controls.push = rider.airSpeed > 22 ? 0 : Math.min(0.5, (1 - share) * 0.7);
  const drop = Math.max(0, -rider.speedUp);
  const above = rider.above ?? rider.height;
  // held up by a wall: turn away from it and get some speed again
  if (rider.speed < 6 && above > 30) Object.assign(controls, { turn: 1, push: 1 });
  if (above < 5 + drop * 1.9) {
    controls.push = drop > 3 ? -1 : -0.4;
    controls.turn *= 0.4;
  }
  return controls;
}
