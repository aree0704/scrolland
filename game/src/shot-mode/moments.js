// The four moments shown in the screenshots, each reached by playing: the road overhead, the map, the leap, the canal.
import { goStraightTo, idle } from '../play/autopilot.js';
import { AROUND, RADIUS, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { LETTERS } from '../letters/letter-list.js';
import { isTheRoundDone } from '../rules/everyone-writes-back.js';
import { isDoorOpen } from '../rules/the-lamp-carries-the-day-along.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { CANAL_LENGTH, RAIL_WAY, ROPES } from '../routes/canal-rail-and-ropes.js';
import { newGlance } from '../camera/look-at-what-you-changed.js';
import { lookUpTheWay } from '../people/look-up-the-way.js';
import { ladderAt,ladderRound } from '../rules/walk-jump-and-climb.js';
import { LADDERS } from '../travel/things-to-use.js';
import { groundHeight } from '../world/ground.js';

/** Puts the goose beside the rider in the middle of a leap. */
function gooseBeside(day, { right, ahead, high, heading = 0, up = 2, speed = 12, wings = 1, bank = 0.25, door = null }) {
  const { rider } = day.game;
  const sin = Math.sin(rider.heading);
  const cos = Math.cos(rider.heading);
  // near the middle a metre to the side is many metres of map
  const wide = rider.mode === 'air' ? RADIUS / Math.max(8, RADIUS - rider.height) : 1;
  const around = (rider.around + (sin * ahead + cos * right) * wide + AROUND * 2) % AROUND;
  const along = rider.along + cos * ahead - sin * right;
  const way = rider.heading + heading;
  day.other.leapBeside({
    around, along, height: rider.mode === 'air' ? rider.height + high : groundHeight(around, along) + high, heading: way, wings, wantsWings: wings > 0, bank,
    speedAround: Math.sin(way) * speed, speedAlong: Math.cos(way) * speed, speedUp: up, speed, airSpeed: speed, above: high,
  }, door ?? { around: (around + AROUND / 2) % AROUND, along });
}

export const MOMENTS = {
  /** Standing or riding anywhere on the land at any hour: for looking a place over while building it. */
  anywhere({ day, wish, wishes, playOn, quiet }) {
    const { game } = day;
    const [around, along] = [wish('a', 10), wish('l', 60)];
    for (const id of (wishes.changed ?? '').split(',').filter(Boolean)) game.land.changes[id] = 1;
    if (wishes.hand) game.post.inHand = wishes.hand;
    if (wishes.choice) game.choice = wishes.choice;
    game.lamp.along = wish('lamp', along + 100);
    const height = wish('h', -1);
    Object.assign(game.rider, { around, along, height: height < 0 ? groundHeight(around, along) : height, heading: wish('face', 0), mode: wishes.mode ?? 'bike', wings: wish('wings', 0), wantsWings: wish('wings', 0) > 0 });
    if (wishes.mode === 'punt') game.rider.ride = { at: CANAL_LENGTH * (around / AROUND), length: Infinity, speed: 2 };
    if (wishes.mode === 'climb') {
      const ladder = LADDERS.find((one) => one.id === wishes.ladder) ?? LADDERS[2];
      const up = ladder.from + wish('up', 12);
      Object.assign(game.rider, { ladder, around: ladderRound(ladder, up), along: ladderAt(ladder, up), height: up, heading: ladder.faces });
    }
    if (wishes.mode === 'rope') game.rider.ride = { at: wish('at', 150), length: straightAcross(ROPES[0].a, ROPES[0].b), speed: 8, from: ROPES[0].a, to: ROPES[0].b };
    if (wishes.mode === 'trolley') game.rider.ride = { at: wish('at', 40), length: RAIL_WAY.length, speed: 6 };
    Object.assign(day.look, { yaw: wish('yaw', 0), pitch: wish('pitch', 0), aside: wishes.aside === undefined ? undefined : Number(wishes.aside), near: wish('near', 0) });
    day.camera.settle(game.rider, day.look);
    playOn(() => idle(), null, wish('wait', 0.1));
    day.camera.settle(game.rider, day.look, game.walls);
    quiet();
    if (wish('ring', 0)) playOn((_, t) => ({ ...idle(), bell: t === 0 }), null, 0.4);
  },

  /** The whole round: rides on from letter to letter until so many are delivered. The play-test runs it to the last page. */
  round({ day, wish, playOn, rideOn, letter }) {
    const { game } = day;
    const wanted = wish('letters', Infinity);
    const everyId = Object.keys(LETTERS);
    playOn(() => {
      const next = letter(game.post.inHand);
      if (!next) return idle();
      const away = day.distanceTo(next);
      if (away > 34) return rideOn(game);
      const waits = away < 6 && !isDoorOpen(next.hours, game.lamp.along, next.along);
      return waits ? { ...idle(), push: game.rider.speed > 0.5 ? -1 : 0 } : goStraightTo(game.rider, next, 5);
    }, () => game.post.delivered.length >= wanted || isTheRoundDone(game.post, everyId), wish('limit', 3600));
    playOn(() => idle(), null, 7);
  },

  /**
   * Before the Ink bridge with two letters that exclude each other: the red line goes down into the dry canal, climbs the wall
   * in it and goes over the top to the mill; the blue one goes over the bridge to the carter. One of them ends the other.
   */
  cover({ day, wish, playOn, rideOn, letter, quiet }) {
    const { game } = day;
    // the miller's letter is in the hand and the carter's beside it
    game.post.inHand = 'miller';
    game.post.lying = { 'the-canal': 75 };
    // at this hour one donkey cart is on the bridge and two are at the fair in the bed
    day.time = wish('time', day.time + 855);
    Object.assign(day.look, { yaw: wish('yaw', -0.55), pitch: 0, aside: wish('aside', 1) });
    const [from, start] = [wish('a', 97), wish('l', 800)];
    Object.assign(game.rider, { around: from, along: start, height: groundHeight(from, start), heading: wish('face', 3.1), speed: 6 });
    const stop = wish('stop', 747);
    playOn(rideOn, ({ rider }) => rider.along < stop, 20);
    game.askAgain = 0;
    playOn(rideOn, null, 0.1);
    game.time = Math.max(game.time, 20);
    game.lamp.along = wish('lamp', 760);
    // a wide view from low down, so that the bed of the canal, the wall and the mill overhead are one sweep
    const wide = { fov: 92, back: 4.3, lift: 1.25, tilt: day.camera.frame.tilt, pitch: 0.36 };
    for (const [name, value] of Object.entries(wide)) day.camera.frame[name] = wish(name, value);
    gooseBeside(day, { right: wish('gx', -8), ahead: wish('gz', 3), high: wish('gy', 8), heading: wish('gh', 0.6), up: 4, bank: wish('gb', -0.2) });
    day.gooseHead = wish('ghead', 0.55);
    // V has just been pressed: the hare glances back and lifts the letter towards the road overhead
    day.look.asked = wish('asked', 1) > 0;
    lookUpTheWay(day.head, { rider: game.rider, letter: letter('miller'), goose: day.other.game.rider, look: day.look }, 9);
    quiet();
  },

  /** The map half unrolled after a morning's work. */
  map({ day, wish, quiet }) {
    const { game } = day;
    morning(game);
    game.post.inHand = 'compass-warden';
    Object.assign(game.rider, { around: 330, along: 240, height: groundHeight(330, 240), heading: 1.5 });
    day.play(idle(), 0.1);
    day.camera.settle(game.rider, day.look);
    day.map.wanted = true;
    Object.assign(day.mapLook, { across: 0, along: wish('down', 90), near: wish('near', 0.2) });
    const stop = wish('open', 0.41);
    for (let t = 0; t < 3 && day.map.open < stop; t += 1 / 60) day.play(idle(), 1 / 60);
    quiet();
  },

  /** Evening, from the top of the Needle across the middle to the boat-builder at the lock, wings out; the canal is full by now. */
  leap({ day, wish, wishes, playOn, quiet }) {
    const { game } = day;
    const mark = landmarkById[wishes.mark ?? 'needle'];
    game.land.changes['canal-fills'] = game.land.changes['the-avenue'] = 1;
    game.post.delivered = ['miller', 'forester'];
    game.post.satchel = ['boat-builder', 'rope-maker'];
    game.post.inHand = 'boat-builder';
    game.choice = 'leap';
    // two of the lost balloons were caught on an earlier flight
    game.discovery.found.push('afloat-longspan', 'afloat-tierwick');
    Object.assign(game.rider, { around: mark.top[0], along: mark.top[1] + 1, height: topHeight(mark), spring: wish('spring', 16.6 / 19), heading: wish('face', -2.8), speed: 0 });
    day.camera.settle(game.rider, day.look);
    playOn(() => ({ ...idle(), leap: true }), null, 0.6);
    // the wings go out just before the middle, so that they are full where there is no weight
    const early = wish('open', 176);
    let isTime = false;
    playOn(({ rider }) => ({ ...idle(), push: 1, leapNow: isTime && !rider.wantsWings }), ({ rider }) => {
      isTime ||= rider.height > early;
      return isTime && rider.wings > 0.9;
    }, 60);
    game.lamp.along = wish('lamp', 940);
    // seen from ahead and a little from the side: the face, both wings, the land all round, and the bright end of the world behind
    playOn(() => {
      day.look.yaw = wish('yaw', -0.2) - game.rider.heading;
      return { ...idle(), turn: wish('turn', -0.3) };
    }, null, wish('wait', 0.5));
    const { frame } = day.camera;
    const ahead = { fov: 76, back: 3.7, lift: -0.7, pitch: 0.1, aside: 0.3, yaw: wish('yaw', -0.2), tilt: 0 };
    for (const [name, value] of Object.entries(ahead)) frame[name] = wish(name, value);
    lookUpTheWay(day.head, { rider: game.rider, letter: null, goose: day.other.game.rider, look: day.look }, 9);
    quiet();
  },

  /**
   * The place of the choice, the night after the miller had his letter: the canal is full all the way round the world, and
   * where the red line went down to the fair only the roofs of the tents look out of the water.
   */
  change({ day, wish, wishes, playOn, rideOn, letter, quiet }) {
    const { game } = day;
    const door = letter('miller');
    game.post.inHand = 'miller';
    playOn(rideOn, () => day.distanceTo(door) < 34);
    playOn(({ rider }) => goStraightTo(rider, door, 5), () => game.post.delivered.includes('miller'), 30);
    for (const id of ['canal-fills', 'inkwell-lights']) game.land.changes[id] = 1;
    game.post.inHand = wishes.hand ?? 'kiln-hand';
    game.choice = wishes.choice ?? 'canal';
    // the lamp has gone to the far end of its wire and burns low
    game.lamp.along = wish('lamp', 1140);
    // under the Ink bridge soon, on the way round to Stone Lock: way 1 goes up the wall behind, way -1 comes down from it
    const [around, way] = [wish('a', 104), wish('way', -1)];
    Object.assign(game.rider, { mode: 'punt', around, speed: 2 * way, ride: { at: CANAL_LENGTH * (1000 + around / AROUND), length: Infinity, speed: 2 * way, way } });
    day.look.yaw = wish('yaw', -2.8);
    playOn(() => ({ ...idle(), push: 1 }), null, 1.2);
    day.glance = newGlance();
    game.changedPlace = null;
    const { frame } = day.camera;
    // seen from ahead of the bow: the face in the light of the lantern, and behind it the water that climbs the wall
    const low = { fov: 84, back: 3.2, lift: 0.8, pitch: 0.34, aside: -1.15, tilt: 0 };
    for (const [name, value] of Object.entries(low)) frame[name] = wish(name, value);
    frame.yaw = game.rider.heading + wish('yaw', -2.8);
    day.look.asked = wish('asked', 0) > 0;
    lookUpTheWay(day.head, { rider: game.rider, letter: null, goose: day.other.game.rider, look: day.look }, 9);
    quiet();
  },
};

/** What a player has done by about ten o'clock: six letters delivered, two woods read, three things found. */
function morning(game) {
  game.post.delivered = ['forester', 'miller', 'rope-maker', 'bridge-keeper', 'station-master', 'cider-maker'];
  // the carter and the cowherd were too late; bees or carts is still to be decided
  game.post.refused = ['carter', 'cowherd'];
  game.post.satchel = ['compass-warden', 'chalk-cutter', 'bee-keeper', 'fruit-carter'];
  game.post.stamps = 41;
  game.post.gear = ['spring', 'pole'];
  for (const id of ['the-avenue', 'canal-fills', 'rope-crane-bridge', 'bridge-street', 'rail-open', 'pear-chimney']) game.land.changes[id] = 1;
  Object.assign(game.discovery, { read: ['fox', 'arrow'], found: ['tip-fox', 'parcel-helter', 'parcel-tierwick', 'afloat-longspan'], climbed: ['mill', 'needle', 'hill'], heard: ['boat', 'parcel-midmeet'], told: ['door-cider-maker', 'stall-9'] });
}
