// The four moments shown in the screenshots, each reached by playing: the road overhead, the map, the leap, the canal.
import { idle, flyTo, goStraightTo } from '../play/autopilot.js';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { groundHeight } from '../world/ground.js';

/** Puts the goose beside the rider in the middle of a leap. */
function gooseBeside(day, { right, ahead, high, heading = 0, up = 2, speed = 12, wings = 1, bank = 0.25, door = null }) {
  const { rider } = day.game;
  const sin = Math.sin(rider.heading);
  const cos = Math.cos(rider.heading);
  const around = (rider.around + sin * ahead + cos * right + AROUND) % AROUND;
  const along = rider.along + cos * ahead - sin * right;
  const way = rider.heading + heading;
  day.other.leapBeside({
    around, along, height: rider.mode === 'air' ? rider.height + high : groundHeight(around, along) + high, heading: way, wings, wantsWings: wings > 0, bank,
    speedAround: Math.sin(way) * speed, speedAlong: Math.cos(way) * speed, speedUp: up, speed, airSpeed: speed, above: high,
  }, door ?? { around: (around + AROUND / 2) % AROUND, along });
}

export const MOMENTS = {
  /** Riding the ring road out of Three Ways: the red line climbs the wall and goes over the top to the mill. */
  cover({ day, wish, playOn, rideOn, quiet }) {
    const { game } = day;
    game.post.inHand = 'miller';
    day.look.yaw = wish('yaw', -0.2);
    day.look.pitch = wish('pitch', 0.22);
    const stop = wish('stop', 176);
    playOn(rideOn, ({ rider }) => rider.around > stop && rider.around < 600 && rider.along > 200);
    game.askAgain = 0;
    playOn(rideOn, null, 0.1);
    gooseBeside(day, { right: wish('gx', 6), ahead: wish('gz', 9), high: wish('gy', 5.5), heading: wish('gh', 0.1), up: 6, bank: wish('gb', 0.3) });
    day.gooseHead = 0.6;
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
    const stop = wish('open', 0.62);
    for (let t = 0; t < 3 && day.map.open < stop; t += 1 / 60) day.play(idle(), 1 / 60);
    quiet();
  },

  /** From the top of the Needle across the middle to Tierwick, wings out. */
  leap({ day, wish, playOn, letter, quiet }) {
    const { game } = day;
    morning(game);
    const mark = landmarkById.needle;
    const door = letter('chalk-cutter');
    game.post.satchel = ['chalk-cutter', 'station-master', 'cider-maker'];
    game.post.inHand = 'chalk-cutter';
    Object.assign(game.rider, { around: mark.top[0], along: mark.top[1] - 2, height: topHeight(mark), spring: 1, heading: Math.PI });
    day.camera.settle(game.rider, day.look);
    playOn(() => ({ ...idle(), leap: true }), null, 0.6);
    const high = wish('high', 120);
    let crossed = false;
    playOn(({ rider }) => (rider.mode === 'air' ? flyTo(rider, door) : idle()), ({ rider }) => {
      crossed ||= Math.abs(wayRound(mark.around, rider.around)) > 320;
      return crossed && rider.height < high && rider.wings > 0.95;
    });
    day.look.yaw = wish('yaw', 0);
    day.look.pitch = wish('pitch', 0);
    playOn(({ rider }) => flyTo(rider, door), null, 0.7);
    gooseBeside(day, { right: wish('gx', -9), ahead: wish('gz', 12), high: wish('gy', 4), heading: wish('gh', -0.1), up: -2, bank: wish('gb', -0.35) });
    quiet();
  },

  /** On foot at the miller's door while the canal fills overhead. */
  change({ day, wish, playOn, rideOn, letter, quiet }) {
    const { game } = day;
    const door = letter('miller');
    game.post.inHand = 'miller';
    playOn(rideOn, ({ rider }) => day.distanceTo(door) < 34 && rider.around > 500);
    playOn(({ rider }) => goStraightTo(rider, door, 5), () => game.post.delivered.includes('miller'), 30);
    playOn(() => ({ ...idle(), push: -1 }), null, 0.6);
    playOn((_, t) => ({ ...idle(), mount: t === 0 }), null, 0.3);
    playOn(() => idle(), null, wish('wait', 11));
    game.rider.heading = wish('face', 0);
    day.camera.frame.yaw = wish('yaw', 0);
    day.look.pitch = wish('pitch', 0.2);
    playOn(() => idle(), null, 1.2);
    quiet();
  },
};

/** What a player has done by about ten o'clock: six letters delivered, two woods read, three things found. */
function morning(game) {
  game.post.delivered = ['forester', 'miller', 'rope-maker', 'bridge-keeper', 'station-master', 'cider-maker'];
  game.post.satchel = ['compass-warden', 'chalk-cutter', 'smoker', 'barn-aunt'];
  game.post.stamps = 84;
  for (const id of ['the-avenue', 'canal-fills', 'rope-crane-bridge', 'bridge-street', 'rail-open', 'pear-chimney']) game.land.changes[id] = 1;
  Object.assign(game.discovery, { read: ['fox', 'arrow'], found: ['tip-fox', 'parcel-helter', 'parcel-tierwick'], climbed: ['mill', 'needle', 'hill'] });
}
