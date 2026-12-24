// The other carrier: a goose who works the same land by the same rules, climbs, leaps, glides and rides without you.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { flyTo, idle, rideTheRoute } from '../play/autopilot.js';
import { moveTheRider, newRider } from '../travel/move-the-rider.js';
import { Walls } from '../travel/walls-that-stop-you.js';

/** Tops and doors, turn about: every leap among them is one that the proofs have flown. */
const ROUND = [['needle', 'rope-maker'], ['viaduct', 'station-master'], ['needle', 'chalk-cutter'], ['viaduct', 'cider-maker']];

export class OtherCarrier {
  constructor(land) {
    this.game = { rider: newRider({}), land, post: { satchel: ['x'] }, walls: new Walls([]), lamp: { along: 600 } };
    this.turn = 0;
    this.wait = 0;
    this.climbUp();
  }

  /** Stands the goose on a landmark top with a full spring. */
  climbUp() {
    const [top, door] = ROUND[this.turn++ % ROUND.length];
    const mark = landmarkById[top];
    this.door = LETTERS[door];
    Object.assign(this.game.rider, newRider({ around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), spring: 1, heading: this.door.along > mark.top[1] ? 0 : Math.PI }));
    this.wait = 3;
    this.held = 0;
  }

  /** Puts the goose into the air beside someone, with a door to make for: the leap that you see from your saddle. */
  leapBeside(place, door) {
    this.door = door;
    Object.assign(this.game.rider, newRider({}), place, { mode: 'air' });
    this.wait = 0;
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
      if ((this.rest ?? 0) > 6 || (this.riding = (this.riding ?? 0) + seconds) > 40) {
        this.rest = this.riding = 0;
        this.climbUp();
      }
    }
    moveTheRider(this.game, controls, seconds);
    this.weight = weightAtHeight(rider.height);
  }

  wayToDoor() {
    const { rider } = this.game;
    const across = wayRound(rider.around, this.door.around);
    const steps = Math.max(2, Math.ceil(Math.hypot(across, this.door.along - rider.along) / 4));
    return Array.from({ length: steps + 1 }, (_, n) => [rider.around + (across * n) / steps, rider.along + ((this.door.along - rider.along) * n) / steps]);
  }
}
