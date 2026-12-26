// Moves the rider one step in whichever way they are travelling, and tells what happened: landings, bumps, splashes.
import { AROUND, RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { satchelDrag } from '../rules/a-full-satchel-is-heavier.js';
import { rideTheBicycle } from '../rules/bicycle-has-momentum.js';
import { leap, windTheSpring } from '../rules/freewheeling-winds-the-spring.js';
import { effectOf, lettersFelt } from '../rules/stamps-buy-better-gear.js';
import { crossByRope, pumpTheTrolley, puntAlongTheCanal } from '../rules/punt-trolley-and-rope.js';
import { climbTheLadder, jump, walkOnFoot } from '../rules/walk-jump-and-climb.js';
import { warmAirAt } from '../rules/warm-air-lifts-over-chimneys.js';
import { breathOfTheMiddle, driftThroughTheMiddle, FULL_WEIGHT, pullDown, weightAtHeight } from '../rules/weight-fades-with-height.js';
import { joinTheWake } from '../rules/geese-carry-you-in-their-wake.js';
import { glideOnWings, judgeTheLanding } from '../rules/wings-glide-stall-and-flare.js';
import { isOpenNow } from '../rules/a-delivery-changes-the-map-for-good.js';
import { isGone } from '../rules/every-letter-opens-and-closes.js';
import { CANAL_LENGTH, CANAL_RING, RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { slideAlongTheKerb } from './bridges-have-kerbs.js';
import { brushThroughTheLeaves } from './leaves-brush-past-you.js';
import { holdAtTheRailing } from './railings-round-the-tops.js';
import { WARM_AIR } from './warm-air-places.js';
import { orARoof, slipOnTheTiles, whatIsUnderfoot } from './what-is-underfoot.js';

const under = {};

/** A rider at rest at a place. */
export function newRider(place) {
  return {
    around: 0, along: 0, height: 0, heading: 0, speedAround: 0, speedAlong: 0, speedUp: 0, rise: 0, speed: 0, mode: 'bike',
    steer: 0, lean: 0, bank: 0, skid: 0, spring: 0.35, wings: 0, wantsWings: false, crouch: 0, stride: 0, pedalling: 0, grade: 0,
    airSpeed: 0, lift: 0, stalling: false, freewheel: false, tumble: 0, warm: 0, held: 0, ...place,
  };
}

/** One step. controls: push, turn, hard, leap (held), leapNow (just pressed), look. Returns a list of happenings. */
export function moveTheRider(game, controls, seconds) {
  const { rider } = game;
  const events = [];
  if (rider.tumble > 0) {
    rider.tumble = Math.max(0, rider.tumble - seconds);
    controls = { ...controls, push: 0, turn: 0, leap: false, leapNow: false };
  }
  if (rider.mode === 'climb') {
    if (climbTheLadder(rider, rider.ladder, controls, seconds)) events.push({ kind: 'climbed', ladder: rider.ladder });
  } else if (rider.mode === 'punt' || rider.mode === 'trolley' || rider.mode === 'rope') moveOnALine(game, controls, seconds, events);
  else if (rider.mode === 'air' || rider.mode === 'hop') moveThroughAir(game, controls, seconds, events);
  else moveOnGround(game, controls, seconds, events);
  rider.around = ((rider.around % AROUND) + AROUND) % AROUND;
  brushThroughTheLeaves(rider, game.leaves, seconds);
  return events;
}

function moveOnGround(game, controls, seconds, events) {
  const { rider, land } = game;
  const letters = lettersFelt(game.post, game.post.satchel.length);
  whatIsUnderfoot(land, rider.around, rider.along, rider.height + 0.6, under);
  orARoof(game.walls, rider.around, rider.along, rider.height, under);
  if (rider.mode === 'bike') {
    rideTheBicycle(rider, controls, under, seconds, satchelDrag(letters) * effectOf(game.post, 'gears'));
    windTheSpring(rider, seconds);
  } else walkOnFoot(rider, controls, controls.look ?? rider.heading, seconds);

  // hold to crouch over the spring, let go to leap; a short tap is only a hop
  if (controls.leap) {
    rider.held += seconds;
    rider.crouch = Math.min(1, Math.max(0, rider.held - 0.14) / 0.45);
  } else if (rider.held > 0) {
    const big = rider.held > 0.32 && rider.spring > 0.12;
    rider.held = 0;
    rider.crouch = 0;
    if (big) {
      const used = rider.spring;
      const up = leap(rider, letters, effectOf(game.post, 'spring'));
      rider.wantsWings = false;
      events.push({ kind: 'leap', up, used });
    } else {
      jump(rider);
      events.push({ kind: 'hop' });
    }
    rider.height += 0.1;
    return;
  }
  const before = { around: rider.around, along: rider.along, height: rider.height };
  rider.around += rider.speedAround * seconds;
  rider.along += rider.speedAlong * seconds;
  slipOnTheTiles(rider, under, seconds);
  rider.isOnTop = rider.surface === 'deck' && Boolean(holdAtTheRailing(rider, before));
  if (!rider.isOnTop) rider.cameByRope = false;
  const bump = Math.max(rider.surface === 'deck' ? slideAlongTheKerb(rider, before, seconds) : 0, game.walls.pushOut(rider));
  if (bump > 3) events.push({ kind: 'bump', hard: bump });
  whatIsUnderfoot(land, rider.around, rider.along, rider.height + 0.9, under);
  orARoof(game.walls, rider.around, rider.along, rider.height, under);
  const fall = rider.height + rider.rise * seconds - FULL_WEIGHT * weightAtHeight(rider.height) * seconds * seconds;
  if (fall > under.height + 0.14 && (Math.abs(rider.speed) > 6 || fall > under.height + 1.2)) {
    rider.speedUp = Math.max(-2, rider.rise);
    rider.height = fall;
    rider.mode = rider.mode === 'bike' ? 'air' : 'hop';
    rider.wantsWings = false;
    return;
  }
  const rise = Math.max(-14, Math.min(14, (under.height - rider.height) / seconds));
  rider.rise += (rise - rider.rise) * 0.4;
  rider.height = under.height;
  rider.speedUp = 0;
  rider.airSpeed = Math.abs(rider.speed);
  rider.bank *= Math.exp(-seconds * 6);
  rider.wings = Math.max(0, rider.wings - seconds * 1.6);
  rider.surface = under.surface;
  rider.wet = under.wet;
}

function moveThroughAir(game, controls, seconds, events) {
  const { rider, land } = game;
  const weight = weightAtHeight(rider.height);
  if (controls.leapNow && rider.mode === 'air') {
    rider.wantsWings = !rider.wantsWings;
    events.push({ kind: rider.wantsWings ? 'wings-open' : 'wings-shut' });
  }
  rider.held = 0;
  rider.wings += Math.max(-seconds * 3, Math.min(seconds * 2.2, (rider.wantsWings ? 1 : 0) - rider.wings));
  rider.warm = warmAirAt(rider, WARM_AIR, wayRound, (id) => isOpenNow(land, id), game.lamp.along, (id) => isGone(land, id));
  pullDown(rider, seconds);
  breathOfTheMiddle(rider, seconds);
  rider.wake = 0;
  if (rider.wings > 0.35) {
    glideOnWings(rider, controls, rider.warm, seconds, effectOf(game.post, 'wax'));
    rider.wake = game.time === undefined ? 0 : joinTheWake(rider, controls, game.time, seconds, (id) => isGone(land, id));
  } else {
    const sin = Math.sin(rider.heading);
    const cos = Math.cos(rider.heading);
    const nudge = rider.mode === 'hop' ? 5 : 2.2;
    rider.speedAround += (cos * controls.turn + sin * controls.push) * nudge * seconds;
    rider.speedAlong += (-sin * controls.turn + cos * controls.push) * nudge * seconds;
    rider.bank += (controls.turn * 0.3 - rider.bank) * Math.min(1, seconds * 3);
    rider.airSpeed = Math.hypot(rider.speedAround, rider.speedAlong, rider.speedUp);
    rider.stalling = false;
  }
  const before = rider.height;
  const turned = driftThroughTheMiddle(rider, seconds);
  if (Math.abs(turned) > 0.0001) rider.heading = Math.atan2(Math.sin(rider.heading) * Math.cos(turned), Math.cos(rider.heading));
  if (Math.abs(turned) > 1) events.push({ kind: 'crossed' });
  rider.speed = Math.hypot(rider.speedAround, rider.speedAlong);
  const bump = game.walls.pushOut(rider);
  if (bump > 3) events.push({ kind: 'bump', hard: bump });
  whatIsUnderfoot(land, rider.around, rider.along, Math.max(before, rider.height) + 0.3, under);
  orARoof(game.walls, rider.around, rider.along, Math.max(before, rider.height), under);
  rider.above = rider.height - under.height;
  if (rider.height > under.height) return;
  const manner = rider.mode === 'hop' ? 'soft' : judgeTheLanding(rider);
  const drop = -rider.speedUp;
  rider.height = under.height;
  rider.rise = 0;
  if (rider.mode === 'hop') rider.mode = 'walk';
  else {
    rider.mode = 'bike';
    if (manner === 'tumble') {
      rider.tumble = 1.1;
      rider.speedAround *= 0.3;
      rider.speedAlong *= 0.3;
    }
    const from = rider.leapFrom;
    events.push({ kind: 'landed', manner, drop, from, roof: under.surface === 'roof', across: from ? Math.abs(wayRound(from.around, rider.around)) > AROUND * 0.2 : false });
  }
  rider.leapFrom = null;
  rider.speedUp = 0;
  rider.wantsWings = false;
  rider.warm = 0;
  rider.wet = under.wet;
  rider.surface = under.surface;
}

/** Punt, trolley and rope all follow a line; only the way they are driven differs. */
function moveOnALine({ rider, post }, controls, seconds, events) {
  const { ride } = rider;
  let done = null;
  if (rider.mode === 'punt') {
    puntAlongTheCanal(ride, controls, seconds, effectOf(post, 'pole'));
    const at = ((ride.at % CANAL_LENGTH) + CANAL_LENGTH) % CANAL_LENGTH;
    alongALine(rider, CANAL_RING, null, at / CANAL_LENGTH, ride);
    rider.height = 0.35;
  } else if (rider.mode === 'trolley') {
    done = pumpTheTrolley(ride, controls, rider.grade, seconds, effectOf(post, 'oil'));
    alongALine(rider, RAIL_WAY.line, RAIL_WAY.heights, ride.at / RAIL_WAY.length, ride);
    rider.height += 0.6;
  } else {
    done = crossByRope(ride, controls, rider.height, seconds, effectOf(post, 'hook'));
    placeOnTheRope(rider, ride);
  }
  rider.speed = ride.speed;
  rider.stride += Math.abs(ride.speed) * seconds;
  if (done === 'end' || (done === 'start' && rider.mode === 'rope' && controls.push < 0)) {
    if (rider.mode === 'rope') {
      const end = done === 'end' ? ride.to : ride.from;
      Object.assign(rider, { around: end.around, along: end.along, height: end.height, mode: 'walk', surface: 'deck', cameByRope: true, speedAround: 0, speedAlong: 0, speedUp: 0, speed: 0, rise: 0 });
      events.push({ kind: 'rope-end', mark: end.mark });
    }
  }
}

function alongALine(rider, line, heights, share, { speed, way = 1 }) {
  const n = Math.max(0, Math.min(line.length - 1.001, share * (line.length - 1)));
  const i = Math.floor(n);
  const t = n - i;
  const [a0, l0] = line[i];
  const [a1, l1] = line[i + 1];
  rider.around = a0 + (a1 - a0) * t;
  rider.along = l0 + (l1 - l0) * t;
  // the one who pushes looks where they are going, and at rest where they mean to go
  rider.heading = Math.atan2(a1 - a0, l1 - l0) + ((Math.abs(speed) > 0.2 ? speed : way) < 0 ? Math.PI : 0);
  if (heights) {
    rider.height = heights[i] + (heights[i + 1] - heights[i]) * t;
    rider.grade = (heights[i + 1] - heights[i]) / Math.hypot(a1 - a0, l1 - l0);
  }
}

/** A place on a rope: a straight line in the round cross-section, turned back into around and height. */
export function placeOnTheRope(rider, ride) {
  const spot = (end) => {
    const turn = end.around / RADIUS;
    return [Math.sin(turn) * (RADIUS - end.height), -Math.cos(turn) * (RADIUS - end.height), end.along];
  };
  const a = spot(ride.from);
  const b = spot(ride.to);
  const t = ride.at / ride.length;
  const [x, y, along] = [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * t);
  const before = rider.around;
  rider.around = ((Math.atan2(x, -y) * RADIUS) % AROUND + AROUND) % AROUND;
  rider.height = RADIUS - Math.hypot(x, y) - 1.2;
  rider.along = along;
  const turned = wayRound(before, rider.around) / RADIUS;
  if (ride.at === 0) rider.heading = Math.atan2(0.6, Math.sign(b[2] - a[2]) || 1);
  rider.heading = Math.atan2(Math.sin(rider.heading) * Math.cos(turned), Math.cos(rider.heading));
}
