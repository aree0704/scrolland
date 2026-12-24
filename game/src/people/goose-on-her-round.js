// The other carrier: a goose who works the same land by the same rules, climbs, leaps, glides and rides without you.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { fallToItsSide, letTheLetterGo, wouldReachTheDoor } from '../rules/a-letter-let-go-falls-to-its-side.js';
import { heightNeededWithLetters } from '../rules/a-full-satchel-is-heavier.js';
import { liesAcross } from '../rules/compare-road-canal-rope-and-leap.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { flyTo, idle, rideTheRoute } from '../play/autopilot.js';
import { moveTheRider, newRider } from '../travel/move-the-rider.js';
import { Walls } from '../travel/walls-that-stop-you.js';
import { groundHeight } from '../world/ground.js';

/** Every leap she can make with one letter: the same tops and doors that the proofs have flown. */
const LEAPS = LANDMARKS.filter((mark) => topHeight(mark) >= heightNeededWithLetters(1)).flatMap((mark) => Object.values(LETTERS)
  .filter((door) => liesAcross({ around: mark.top[0], along: mark.top[1] }, door, wayRound)).map((door) => ({ mark, door })));
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** From how many metres on she is too small for anybody to see her leave. */
const UNSEEN_FROM = 75;

/** The leap you would see best from where you are: from a top close by, or down to a door close by; never the last one again. */
export function leapWorthWatching(watcher, lately) {
  // she does not appear out of nothing beside somebody who stands on the same top
  const isUpThere = (mark) => watcher.height > 30 && flat(watcher, mark) < 40;
  const rate = ({ mark, door }) => Math.min(flat(watcher, mark), flat(watcher, door) + 60) + (lately.includes(door.id) ? 900 : 0) + (lately.at(-1) === mark.id ? 80 : 0) + (isUpThere(mark) ? 2000 : 0);
  return LEAPS.reduce((best, leap) => (rate(leap) < rate(best) ? leap : best));
}

export class OtherCarrier {
  /** walls: what she must not ride through. watcher: the hare, near whom she likes to work. */
  constructor(land, walls = new Walls([]), watcher = null) {
    this.game = { rider: newRider({}), land, post: { satchel: ['x'] }, walls, lamp: { along: 600 } };
    this.watcher = watcher;
    this.lately = [];
    this.wait = 0;
    this.climbUp();
  }

  /** Stands the goose on a landmark top with a full spring. */
  climbUp() {
    const { mark, door } = this.watcher ? leapWorthWatching(this.watcher, this.lately) : LEAPS[0];
    this.lately = [...this.lately.slice(-5), door.id, mark.id];
    this.door = door;
    Object.assign(this.game.rider, newRider({ around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), spring: 1, heading: this.door.along > mark.top[1] ? 0 : Math.PI }));
    this.wait = 3;
    this.held = 0;
    // every other letter she lets fall to its door on the way: whoever watches learns how it is done
    this.sendsByAir = !this.sendsByAir;
  }

  /** Lets go of her letter where it will come down at the door, and lets it fall. */
  sendTheLetter(seconds) {
    const { rider } = this.game;
    if (this.falling && fallToItsSide(this.falling, groundHeight, seconds)) this.falling = null;
    if (!this.sendsByAir || rider.mode !== 'air' || rider.height < 14) return;
    this.ask = (this.ask ?? 0) - seconds;
    if (this.ask > 0 || flat(rider, this.door) > 170) return;
    this.ask = 0.25;
    if (!wouldReachTheDoor(rider, this.door, groundHeight)) return;
    this.falling = letTheLetterGo(this.door.id, rider);
    this.sendsByAir = false;
    this.lettersSent = (this.lettersSent ?? 0) + 1;
  }

  /** Puts the goose into the air beside someone, with a door to make for: the leap that you see from your saddle. */
  leapBeside(place, door) {
    this.door = door;
    Object.assign(this.game.rider, newRider({}), place, { mode: 'air' });
    this.wait = 0;
    this.sendsByAir = false;
  }

  /** One step of the goose's own day. */
  step(seconds) {
    const { rider } = this.game;
    let controls = idle();
    if (this.wait > 0) this.wait -= seconds;
    else if (rider.mode === 'air') controls = flyTo(rider, this.door);
    else if (this.held !== null) {
      this.held += seconds;
      controls.leap = this.held < 0.6;
      if (this.held > 0.7) this.held = null;
    } else {
      controls = rideTheRoute(rider, this.wayToDoor(), true);
      if (Math.hypot(wayRound(rider.around, this.door.around), this.door.along - rider.along) < 9 || rider.tumble > 0) this.rest = (this.rest ?? 0) + seconds;
      this.riding = (this.riding ?? 0) + seconds;
      // nobody sees her set out again: as long as you stand near, she has a rest beside the letterbox
      const isUnseen = !this.watcher || flat(rider, this.watcher) > UNSEEN_FROM;
      if (isUnseen && ((this.rest ?? 0) > 6 || this.riding > 40)) {
        this.rest = this.riding = 0;
        this.climbUp();
      }
    }
    moveTheRider(this.game, controls, seconds);
    this.sendTheLetter(seconds);
    this.weight = weightAtHeight(rider.height);
  }

  wayToDoor() {
    const { rider } = this.game;
    const across = wayRound(rider.around, this.door.around);
    const steps = Math.max(2, Math.ceil(Math.hypot(across, this.door.along - rider.along) / 4));
    return Array.from({ length: steps + 1 }, (_, n) => [rider.around + (across * n) / steps, rider.along + ((this.door.along - rider.along) * n) / steps]);
  }
}
