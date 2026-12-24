// The four moments shown in the screenshots, each reached by playing: the road overhead, the map, the leap, the canal.
import { goStraightTo, idle } from '../play/autopilot.js';
import { AROUND, RADIUS, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { isDoorOpen } from '../rules/the-lamp-carries-the-day-along.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { CANAL_LENGTH, RAIL_WAY, ROPES } from '../routes/canal-rail-and-ropes.js';
import { ladderAt, ladderRound } from '../rules/walk-jump-and-climb.js';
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
    const wanted = wish('letters', 24);
    playOn(() => {
      const next = letter(game.post.inHand);
      if (!next) return idle();
      const away = day.distanceTo(next);
      if (away > 34) return rideOn(game);
      const waits = away < 6 && !isDoorOpen(next.hours, game.lamp.along, next.along);
      return waits ? { ...idle(), push: game.rider.speed > 0.5 ? -1 : 0 } : goStraightTo(game.rider, next, 5);
    }, () => game.post.delivered.length >= wanted, wish('limit', 3600));
    playOn(() => idle(), null, 7);
  },

  /** Riding the ring road out of Three Ways: the red line climbs the wall and goes over the top to the mill. */
  cover({ day, wish, playOn, rideOn, quiet }) {
    const { game } = day;
    game.post.inHand = 'miller';
    day.look.yaw = wish('yaw', -0.58);
    day.look.pitch = wish('pitch', 0.18);
    day.look.aside = wish('aside', 1.15);
    const [from, start] = [22, 52];
    Object.assign(game.rider, { around: from, along: start, height: groundHeight(from, start), heading: 1.2, speed: 6 });
    const stop = wish('stop', 50);
    playOn(rideOn, ({ rider }) => rider.around > stop && rider.around < 600, 20);
    game.askAgain = 0;
    playOn(rideOn, null, 0.1);
    game.time = Math.max(game.time, 20);
    gooseBeside(day, { right: wish('gx', 3.6), ahead: wish('gz', 4.2), high: wish('gy', 2.7), heading: wish('gh', -2.85), up: 4, bank: wish('gb', 0.06) });
    day.gooseHead = wish('ghead', 0.85);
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
    Object.assign(day.mapLook, { across: 0, along: wish('down', 0), near: wish('near', 0.22) });
    const stop = wish('open', 0.41);
    for (let t = 0; t < 3 && day.map.open < stop; t += 1 / 60) day.play(idle(), 1 / 60);
    quiet();
  },

  /** From the top of Helter Hill across the middle to the Great Mill, wings out: the way the cover offers. */
  leap({ day, wish, playOn, quiet }) {
    const { game } = day;
    const mark = landmarkById.hill;
    game.post.inHand = 'miller';
    game.choice = 'leap';
    // two of the lost balloons were caught on an earlier flight
    game.discovery.found.push('afloat-longspan', 'afloat-tierwick');
    Object.assign(game.rider, { around: mark.top[0], along: mark.top[1] + 1, height: topHeight(mark), spring: wish('spring', 16.6 / 19), heading: 0, speed: 0 });
    day.camera.settle(game.rider, day.look);
    playOn(() => ({ ...idle(), leap: true }), null, 0.6);
    const high = wish('high', 189);
    let crossed = false;
    // nose down along the land until the middle is passed, then the wings go out
    playOn(({ rider }) => ({ ...idle(), push: 1, leapNow: crossed && !rider.wantsWings }), ({ rider }) => {
      crossed ||= Math.abs(wayRound(mark.around, rider.around)) > 320;
      return crossed && rider.height < high && rider.wings > 0.95;
    }, 60);
    // seen from in front: two faces, four wings, and the mill opening like a flower below
    day.look.yaw = wish('yaw', 2.55);
    day.look.pitch = wish('pitch', 0.2);
    day.look.aside = wish('aside', -1.4);
    day.look.near = wish('near', 0.2);
    game.lamp.along = wish('lamp', 800);
    playOn(() => ({ ...idle(), turn: wish('turn', 0.25) }), null, 1.4);
    gooseBeside(day, { right: wish('gx', 5.4), ahead: wish('gz', -0.6), high: wish('gy', -0.6), heading: wish('gh', 0.2), up: 1, bank: wish('gb', 0.25) });
    day.gooseHead = wish('ghead', 0.6);
    quiet();
  },

  /** On foot at the miller's door while the canal fills all the way round the world. */
  change({ day, wish, wishes, playOn, rideOn, letter, quiet }) {
    const { game } = day;
    const id = wishes.who ?? 'miller';
    const door = letter(id);
    let told = null;
    day.listeners.push((event) => { if (event.kind === 'delivered') told = event; });
    game.post.inHand = id;
    playOn(rideOn, () => day.distanceTo(door) < 34);
    playOn(({ rider }) => goStraightTo(rider, door, 5), () => game.post.delivered.includes(id), 30);
    if (id !== 'miller') game.post.inHand = 'miller';
    playOn(() => ({ ...idle(), push: -1 }), null, 0.6);
    playOn((_, t) => ({ ...idle(), mount: t === 0 }), null, 0.3);
    // then down to the bank by Ink Lock, to see the two heads of the water run up the wall towards each other
    const [around, along] = [wish('a', 119), wish('l', 718)];
    Object.assign(game.rider, { around, along, height: groundHeight(around, along), heading: wish('face', 2.4), speedAround: 0, speedAlong: 0, speed: 0 });
    day.look.pitch = wish('pitch', 0.29);
    day.look.aside = wish('aside', 1.3);
    day.camera.settle(game.rider, day.look);
    playOn(() => idle(), () => game.land.changes['canal-fills'] >= wish('water', 0.935), 60);
    day.camera.frame.yaw = wish('yaw', 1.24);
    day.camera.sense.turn = around / RADIUS;
    playOn(() => idle(), null, 0.05);
    quiet();
    // the headline of the delivery stays up while the water runs
    day.page.tell(told, game);
    day.page.news.left = 5;
  },
};

/** What a player has done by about ten o'clock: six letters delivered, two woods read, three things found. */
function morning(game) {
  game.post.delivered = ['forester', 'miller', 'rope-maker', 'bridge-keeper', 'station-master', 'cider-maker'];
  game.post.satchel = ['compass-warden', 'chalk-cutter', 'smoker', 'barn-aunt'];
  game.post.stamps = 41;
  game.post.gear = ['spring', 'pole'];
  for (const id of ['the-avenue', 'canal-fills', 'rope-crane-bridge', 'bridge-street', 'rail-open', 'pear-chimney']) game.land.changes[id] = 1;
  Object.assign(game.discovery, { read: ['fox', 'arrow'], found: ['tip-fox', 'parcel-helter', 'parcel-tierwick', 'afloat-longspan'], climbed: ['mill', 'needle', 'hill'], heard: ['boat', 'parcel-midmeet'], told: ['door-cider-maker', 'stall-9'] });
}
