// The day itself: steps the game, moves the camera, shows every change, writes the page and draws the frame.
import { AROUND, RADIUS, unrollTheWorld, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { readTheFigures } from '../rules/figures-only-seen-from-overhead.js';
import { whereYouAreBound } from '../rules/plant-your-own-flag.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { landInARing, newDust, throwDustAndWater } from '../rules/wheels-throw-dust-and-water.js';
import { isInTheHat } from '../camera/keep-out-of-houses.js';
import { leadTheLook, lookAtWhatYouChanged, newGlance, somethingChanged } from '../camera/look-at-what-you-changed.js';
import { RideBehind } from '../camera/ride-behind.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { DISTRICTS } from '../districts/district-list.js';
import { districtAt } from '../districts/which-district.js';
import { shared } from '../drawing/land-shader.js';
import { drawThemLargerThanLife, moveTheLandmarks } from '../landmarks/raise-the-landmarks.js';
import { topHeight } from '../landmarks/landmark-list.js';
import { foldTheParachute } from '../letters/a-letter-on-its-parachute.js';
import { LETTERS } from '../letters/letter-list.js';
import { DustBehindTheWheel } from '../life/dust-behind-the-wheel.js';
import { paintRoad, strikeOutTheRoad } from '../map/paint-the-map.js';
import { setTheTable } from '../map/the-table-under-the-map.js';
import { OtherCarrier } from '../people/goose-on-her-round.js';
import { LetterCarrier } from '../people/letter-carrier.js';
import { lookUpTheWay } from '../people/look-up-the-way.js';
import { poseTheRider } from '../people/pose-the-rider.js';
import { sizeOfThePiece, standOnTheOpenMap } from '../people/stand-on-the-open-map.js';
import { roadById } from '../roads/road-curves.js';
import { BeadsOfTheLeap } from '../routes/bead-the-leap.js';
import { RedLine } from '../routes/draw-the-red-line.js';
import { DRY_ROADS, GREEN_LANE } from '../routes/roads-that-can-be-lost.js';
import { whatIsGone } from '../rules/every-letter-opens-and-closes.js';
import { groundHeight } from '../world/ground.js';
import { newGame } from './new-game.js';
import { planOnTheMap } from './plan-the-way.js';
import { stepTheGame } from './step-the-game.js';

const LONGEST_STEP = 1 / 120;
/** Metres from which the line to the other letter of a choice is printed over whatever stands before it. */
const FAR_ENOUGH = 70;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

export class TheDay {
  constructor(stage, world, page) {
    Object.assign(this, { stage, world, page, time: 0, listeners: [] });
    this.camera = new RideBehind(stage);
    this.hare = new LetterCarrier('hare');
    this.goose = new LetterCarrier('goose');
    stage.scene.add(this.hare.root, this.goose.root);
    this.gooseLetter = foldTheParachute(stage, '#1f7f8c');
    this.line = new RedLine(stage.scene);
    this.lineAgain = new RedLine(stage.scene);
    // the way to the other letter of a choice, in the colour of its card
    this.lineOfTheOther = new RedLine(stage.scene, { color: '#0399ab', half: 0.95, widen: 1 / 50 });
    this.farLineOfTheOther = new RedLine(stage.scene, { color: '#0399ab', half: 1.1, widen: 1 / 40, isPrintedOver: true });
    this.beads = new BeadsOfTheLeap(stage.scene);
    this.dustDrawn = new DustBehindTheWheel(stage.scene);
    this.table = setTheTable(stage.scene);
    this.look = { yaw: 0, pitch: 0, turned: 0 };
    this.mapLook = { across: 0, along: 0, near: 0 };
    this.printed = new Set();
    this.begin(null);
  }

  /** Starts a day: a fresh one, or the one that was kept. */
  begin(saved) {
    this.game = newGame({ houses: this.world.houses, plants: this.world.plants, saved });
    this.other = new OtherCarrier(this.game.land, this.game.walls, this.game.rider);
    this.map = { open: 0, roll: 1, wanted: false };
    this.lineLaid = -1;
    this.dust = newDust();
    this.head = { turn: 0, up: 0 };
    this.glance = newGlance();
    this.restful = 0;
    this.camera.settle(this.game.rider, this.look);
  }

  /** Moves everything on by some seconds of play. controls belong to the hare. */
  play(controls, seconds) {
    const { game } = this;
    if (this.map.open === 0 && !this.map.wanted) {
      const share = lookAtWhatYouChanged(this.glance, game.rider, controls, Boolean(this.look.asked), seconds);
      // while the hours go by, the eyes are on the lamp
      this.restful += ((game.waiting ? 1 : 0) - this.restful) * (1 - Math.exp(-seconds * 1.6));
      const own = this.restful > 0.01 ? { ...this.look, pitch: this.look.pitch + this.restful * 0.34 } : this.look;
      const look = share ? leadTheLook(own, share, game.rider, game.changedPlace ?? this.lastPlace, 0.3) : own;
      // every frame plays all of its own time, in steps that are short enough: on a fast screen a frame that waited for
      // the next step would swallow the button pressed in it
      const all = Math.max(0.0005, Math.min(0.1, seconds));
      const steps = Math.max(1, Math.ceil(all / LONGEST_STEP - 0.001));
      const step = all / steps;
      for (let n = 0; n < steps; n++) {
        stepTheGame(game, n === 0 ? controls : { ...controls, leapNow: false, use: false, mount: false, nextLetter: false, bell: false, choose: undefined }, step);
        throwDustAndWater(this.dust, game.rider, step);
        this.other.step(step);
        this.camera.step(game.rider, look, step, game.walls);
        this.look.turned = look.turned = 0;
      }
    } else planOnTheMap(game, controls);
    this.time += seconds;
    unrollTheWorld(this.map, this.map.wanted, seconds);
    this.notice(seconds);
    for (const event of game.events.splice(0)) this.tell(event);
    this.markTheChange();
  }

  /** Keeps the place of the newest change for the plate that hangs there, as long as it is news. */
  markTheChange() {
    const { glance, game } = this;
    if (glance.left <= 0) {
      game.changedPlace = null;
      return;
    }
    const { title, was, now, at: [around, along], high = 2, reach = 0 } = glance.change;
    this.lastPlace = game.changedPlace = { title, was, now, reach, around, along, height: groundHeight(around, along) + high, wasSeen: glance.wasSeen };
  }

  /** Looks for figures in the picture that is being shown. */
  notice(seconds) {
    const { game } = this;
    if (this.map.open > 0) return;
    const figure = readTheFigures(game.discovery, FIGURES, { ...game.rider }, (place) => this.camera.view(place), (rider, place) => {
      const turn = wayRound(rider.around, place.around) / RADIUS;
      return Math.hypot(2 * RADIUS * Math.sin(Math.abs(turn) / 2), rider.along - place.along);
    }, seconds, this.look.pitch);
    if (figure) {
      game.post.stamps += 3;
      game.events.push({ kind: 'figure', figure });
    }
  }

  tell(event) {
    if (event.kind === 'landed') {
      this.camera.frame.shake = Math.min(1.4, event.drop * 0.08);
      landInARing(this.dust, this.game.rider, event.drop);
    }
    if (event.kind === 'bump') this.camera.frame.shake = 0.7;
    if (['delivered', 'printed', 'goose-first'].includes(event.kind) && this.eyesFollow) {
      somethingChanged(this.glance, event.change);
      this.markTheChange();
    }
    this.page.tell(event, this.game);
    for (const listener of this.listeners) listener(event);
  }

  /** Prints every road that a letter has opened on the small map: one just delivered, or all of a day that was kept. */
  printTheNewRoads() {
    const { land } = this.game;
    const roadsOf = (id) => (id === 'dry-road' ? DRY_ROADS : id === 'green-lane' ? [GREEN_LANE] : roadById[id] ? [roadById[id]] : []);
    const fresh = Object.keys(land.changes).filter((id) => roadsOf(id).length && !this.printed.has(id));
    // and every road that a letter has taken away is struck out
    const lost = [...whatIsGone(land)].filter((id) => roadById[id] && !this.printed.has(id) && !roadById[id].needs);
    if (!fresh.length && !lost.length) return;
    for (const id of fresh) for (const road of roadsOf(id)) paintRoad(this.world.sheet, road);
    for (const id of lost) strikeOutTheRoad(this.world.sheet, roadById[id]);
    for (const id of [...fresh, ...lost]) this.printed.add(id);
    this.page.map.draw(this.world.sheet);
  }

  /** Lays the red line again when the way or the place on it has changed. */
  layTheLine() {
    const { game, stage } = this;
    const points = game.line?.points ?? [];
    const mark = `${game.route?.kind}${game.route?.letter}${points.length}${game.routeChanged}`;
    if (mark === this.lineLaid) return;
    this.lineLaid = mark;
    game.routeChanged = false;
    this.layTheLineOfTheOther();
    if (points.length < 2) {
      this.line.hide();
      this.lineAgain.hide();
      return;
    }
    // points may run past the seam: start them on the rider's own side
    const shift = stage.nearCopy(((points[0][0] % AROUND) + AROUND) % AROUND, game.rider.around) - points[0][0];
    const near = points.map(([a, l, h]) => [a + shift, l, h]);
    this.line.lay(near, 5);
    const far = near.at(-1)[0] - game.rider.around;
    this.lineAgain.lay(near.map(([a, l, h]) => [a - Math.sign(far) * AROUND, l, h]), 5);
  }

  /** Two letters exclude each other: the second line begins where the ways part, so that the red one stays whole. */
  layTheLineOfTheOther() {
    const { game, stage } = this;
    const points = game.rival?.points ?? [];
    if (points.length < 2) {
      this.farLineOfTheOther.hide();
      return this.lineOfTheOther.hide();
    }
    const mine = game.line?.points ?? [];
    const isShared = ([a, l]) => mine.some(([x, y]) => Math.hypot(wayRound(((a % AROUND) + AROUND) % AROUND, ((x % AROUND) + AROUND) % AROUND), y - l) < 3);
    const fork = Math.max(0, points.findIndex((point) => !isShared(point)) - 1);
    const shift = stage.nearCopy(((points[0][0] % AROUND) + AROUND) % AROUND, game.rider.around) - points[0][0];
    const own = points.slice(fork).map(([a, l, h]) => [a + shift, l, h]);
    // you know the way you ride; the other one shows through hills and houses, from some way off
    const { rider } = game;
    const far = Math.max(0, own.findIndex(([a, l]) => Math.hypot(a - rider.around, l - rider.along) > FAR_ENOUGH));
    this.farLineOfTheOther.lay(own.slice(far), 0);
    return this.lineOfTheOther.lay(own.slice(0, far + 1), 0);
  }

  /** Names lie faintly on the land; looking up or unrolling the map inks them all, and the next address has its own inked always. */
  inkTheNames(bound, isOpen) {
    const lookedUp = Math.max(0, Math.min(1, (this.look.pitch - 0.35) / 0.4));
    // as the map opens the names fade in again the right way up for whoever reads it
    shared.uPrint.value = isOpen ? this.world.names.onTheMap : this.world.names.overhead;
    shared.uPrintStrength.value = isOpen ? 0.86 * Math.min(1, this.map.open * 5) : 0.16 + 0.6 * lookedUp;
    // from the middle of the tube the land is so near on every side that a name in full ink would hide it
    const isHigh = this.game.rider.height > 70;
    const [around, along] = bound && !isOpen && !isHigh ?DISTRICTS[districtAt(bound.around, bound.along).index].nameAt : [-9999, -9999];
    shared.uPrintBound.value.set(around, along);
  }

  /** Draws the present moment. */
  show(seconds) {
    const { stage, world, game, camera, time } = this;
    const { rider } = game;
    const bound = game.boundFor = whereYouAreBound(game, LETTERS);
    shared.uTime.value = time;
    const isOpen = this.map.open > 0;
    stage.rollTo(this.map.roll, isOpen ? rider.around : 0);
    const nearCopy = (around) => stage.nearCopy(around, rider.around);
    this.inkTheNames(bound, isOpen);
    world.lamp.moveLamp(game.lamp.along, stage.roll);
    stage.fillTheAir();
    world.lamp.showEnds(!isOpen);
    world.changes.ropes.show(!isOpen);
    this.table.show(this.map.open, this.map.roll);
    const redraw = world.changes.update(game, time, nearCopy);
    moveTheLandmarks(world.marks, time, world.changes.bridgeDown());
    stage.spots.begin();
    world.life.live(game, time, rider.around);
    if (redraw || !this.shaded) stage.shadows.drawWholeLand();
    this.shaded = true;

    this.printTheNewRoads();
    lookUpTheWay(this.head, { rider, letter: bound, goose: this.other.game.rider, look: this.look }, seconds);
    if (isOpen) standOnTheOpenMap(this.hare, rider, this.map.open, time);
    else poseTheRider(this.hare, rider, { over: camera.lagOf(rider), time, seconds, headTurn: this.head.turn, headUp: this.head.up, wave: this.wave ?? 0, shows: this.head.shows, way: this.head.way });
    const other = this.other.game.rider;
    poseTheRider(this.goose, other, { around: nearCopy(other.around), time: time + 5, seconds, over: this.gooseOver ?? 0, headTurn: this.gooseHead ?? 0.3 });
    for (const one of [rider, other]) this.shadeTheGroundUnder(one, nearCopy(one.around));
    if (isOpen) {
      // of all the spots only the one under the playing piece is left, as wide as it is
      const wide = sizeOfThePiece(this.map.open) * 1.5;
      stage.spots.begin();
      stage.spots.under(rider.around, rider.along, rider.height + 5, { wide, strength: 0.8 });
      // the reader's light throws its shadow up the sheet
      stage.spots.under(rider.around + wide * 0.12, rider.along + wide * 0.85, rider.height + 12, { wide: wide * 1.5, long: wide * 2.3, strength: 0.6 });
    }
    stage.spots.done(true);
    this.hare.root.visible = isOpen || !isInTheHat(camera.room);
    this.goose.root.visible = !isOpen;
    this.gooseLetter.show(this.other.falling, rider, time, !isOpen);
    this.dustDrawn.draw(this.dust, rider, time, !isOpen);
    this.layTheLine();
    this.lineAgain.mesh.visible = isOpen && this.line.mesh.visible;

    const leapWay = game.options.find((option) => option.kind === 'leap');
    // in the air the string still hangs from the top that was left, so that there is a line to steer along
    const start = leapWay && (leapWay.high || !leapWay.climb ? (rider.mode === 'air' && rider.leapFrom) || rider :{ around: leapWay.climb.top[0], along: leapWay.climb.top[1], height: topHeight({ foot: leapWay.climb.height - leapWay.climb.top[2], top: leapWay.climb.top }) });
    this.beads.string(start ?? rider, bound ? { around: bound.around, along: bound.along, height: groundHeight(bound.around, bound.along) + 2 } : rider, time, !isOpen && Boolean(bound && start) && (game.route?.kind === 'leap' || rider.mode === 'air' && rider.height > 60), stage.camera.position);

    camera.place(rider, this.map.open, time, this.mapLook);
    drawThemLargerThanLife(world.marks, (place) => camera.view(place).metres);
    // the sharp shadows reach round the rider, or round the piece on the open map
    stage.draw({ around: rider.around, along: rider.along, height: rider.height, half: isOpen ? 120 : undefined });
    this.page.update(game, camera, this.map.open, seconds, this.look.pitch);
    this.weight = weightAtHeight(rider.height);
  }

  /** The spot below a carrier: dark and small under the wheels, wide and faint as they rise, gone at house height. */
  shadeTheGroundUnder(one, around) {
    if (['punt', 'rope', 'climb', 'trolley'].includes(one.mode)) return;
    const isFlying = one.mode === 'air' || one.mode === 'hop';
    const above = isFlying ? Math.max(0, one.above ?? one.height - groundHeight(((around % AROUND) + AROUND) % AROUND, one.along)) : 0;
    const share = Math.max(0, 1 - above / 14);
    const isRiding = one.mode === 'bike' || one.mode === 'air';
    const wings = 1 + (one.wings ?? 0) * 2.4;
    this.stage.spots.under(around, one.along, one.height - above, { wide: (isRiding ? 1.4 : 1.2) * wings * (1 + above * 0.06), long: (isRiding ? 2.7 : 1.1) * (1 + above * 0.06), facing: one.heading, strength: 0.95 * share * share });
  }

  distanceTo(place) {
    return flat(this.game.rider, place);
  }
}
