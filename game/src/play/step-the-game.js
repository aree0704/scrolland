// One step of play: the rider moves, letters change hands, changes grow, the lamp travels and the ways are compared again.
import { AROUND, straightAcross, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { changeTheMap, growTheChanges } from '../rules/a-delivery-changes-the-map-for-good.js';
import { AIR_MAIL, fallToItsSide, letTheLetterGo, metresFrom, PICKED_UP, wouldReachTheDoor } from '../rules/a-letter-let-go-falls-to-its-side.js';
import { deliveryPay, MOST_LETTERS } from '../rules/a-full-satchel-is-heavier.js';
import { mountOrDismount, nearestThingToUse } from '../rules/change-how-you-travel.js';
import { payForABetterWay, runTheClock, setTheClock } from '../rules/beat-the-road-and-be-paid-for-it.js';
import { compareTheWays } from '../rules/compare-road-canal-rope-and-leap.js';
import { everyoneWritesBack } from '../rules/everyone-writes-back.js';
import { pickUpAFind } from '../rules/figures-only-seen-from-overhead.js';
import { followTheRedLine } from '../rules/follow-the-red-line-over-the-top.js';
import { noteTheClimb } from '../rules/a-landmark-in-every-view.js';
import { plantYourOwnFlag, reachYourFlag, takeUpYourFlag, whereYouAreBound } from '../rules/plant-your-own-flag.js';
import { handOverTheLetter, lettersWaiting, takeTheLetter, turnToTheNextLetter } from '../rules/the-next-address-is-overhead.js';
import { isDoorOpen, moveTheLamp, sitUntilTheLampHasGoneBy } from '../rules/the-lamp-carries-the-day-along.js';
import { noticeTrouble, setBackOnTheRoad } from '../rules/never-lost-never-stuck.js';
import { nothingIsLeftToNotice } from '../rules/notice-everything-and-be-printed.js';
import { aheadOnTheLine } from '../rules/punt-trolley-and-rope.js';
import { ringTheBell } from '../rules/ring-the-bell-and-ask.js';
import { catchWhatFloats } from '../rules/what-falls-up-floats-in-the-middle.js';
import { canSee, PEOPLE, THINGS_TO_TELL } from '../discovery/what-people-know.js';
import { buyTheGear, effectOf, lettersFelt } from '../rules/stamps-buy-better-gear.js';
import { AFLOAT, FINDS, ON_THE_GROUND } from '../discovery/find-list.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { changeById, OWN_STAMP, secondsToGrow } from '../letters/what-each-delivery-changes.js';
import { nearestWay, openRoads } from '../routes/find-the-way.js';
import { CANAL_LENGTH, CANAL_RING, RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { moveTheRider, placeOnTheRope } from '../travel/move-the-rider.js';
import { turnOfTheRut } from '../travel/the-road-steers-a-little.js';
import { THINGS_TO_USE } from '../travel/things-to-use.js';
import { whereAFlagCanStand } from '../travel/where-a-flag-can-stand.js';
import { groundHeight } from '../world/ground.js';
import { onToTheVeryPlace } from './new-game.js';

export const DOOR_REACH = 7;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** Advances the game by one short step. Everything worth telling is added to game.events. */
export function stepTheGame(game, controls, seconds) {
  const { rider, land, post } = game;
  game.time += seconds;
  const tell = (event) => game.events.push(event);
  const rut = turnOfTheRut(rider, controls, game.line?.points);
  for (const event of moveTheRider(game, rut ? { ...controls, turn: rut } : controls, seconds)) {
    if (event.kind === 'leap') game.counts.leaps++;
    if (event.kind === 'landed' && event.across) game.counts.crossings++;
    tell(event);
  }
  game.counts.metres += Math.abs(rider.speed) * seconds;
  moveTheLamp(game.lamp, seconds);
  if (game.waiting) game.waiting = sitUntilTheLampHasGoneBy(game.waiting, game.lamp, !game.shutDoor || controls.push || controls.turn || controls.leap || controls.use || controls.mount, seconds);
  runTheClock(post, seconds);
  for (const id of growTheChanges(land, secondsToGrow, seconds)) {
    tell({ kind: 'change-done', change: changeById[id] });
    game.askAgain = 0;
    if (changeById[id].kind === 'finale') tell({ kind: 'written-back', fresh: everyoneWritesBack(post, Object.keys(LETTERS)) });
  }

  if (controls.mount) tell({ kind: 'mount', mode: mountOrDismount(rider) });
  if (controls.nextLetter) turnToALetter(game);
  game.near = ['bike', 'walk'].includes(rider.mode) ? nearestThingToUse(rider, THINGS_TO_USE, wayRound, (id) => game.tools.isOpen(id)) : null;
  if (game.near?.kind === 'market' && post.gear?.includes(game.near.piece.id)) game.near = null;
  if (game.shutDoor && ['bike', 'walk'].includes(rider.mode) && Math.abs(rider.speed) < 3) game.near = { kind: 'wait', label: `SIT ON THE STEP UNTIL IT IS ${LETTERS[game.shutDoor].hours === 'dark' ? 'DARK' : 'LIGHT'}` };
  if (controls.use) useIt(game, tell);
  handOver(game, tell);
  sendItByAir(game, controls, tell, seconds);
  const reached = reachYourFlag(game);
  if (reached) {
    game.askAgain = 0;
    tell(reached);
  }
  if (controls.bell) {
    game.rang = game.time;
    tell({ kind: 'bell', ...ringTheBell(game.discovery, rider, PEOPLE, THINGS_TO_TELL, flat, canSee) });
  }

  const find = catchWhatFloats(game.discovery, AFLOAT, rider, game.time) ?? (rider.mode !== 'air' || rider.above < 4 ? pickUpAFind(game.discovery, ON_THE_GROUND, rider, flat) : null);
  if (find) {
    post.stamps += 5;
    tell({ kind: 'find', find });
  }
  const mark = noteTheClimb(game.discovery, LANDMARKS, rider, (m) => flat(m, rider));
  if (mark) {
    post.stamps += 3;
    tell({ kind: 'climb-noted', mark });
  }
  if (nothingIsLeftToNotice(game.discovery, { read: FIGURES.length, found: FINDS.length, climbed: LANDMARKS.length }) && changeTheMap(land, OWN_STAMP.id)) tell({ kind: 'printed', change: OWN_STAMP });

  const trouble = noticeTrouble(rider, { wet: rider.wet }, Math.abs(controls.push) > 0.3, seconds);
  if (trouble) {
    setBackOnTheRoad(rider, nearestRoadPlace(game));
    tell({ kind: 'set-back', trouble });
  }
  chooseTheWay(game, controls, seconds);
  return game;
}

const isOpenFor = (game) => (letter) => game.post.gear?.includes('lantern') || isDoorOpen(letter.hours, game.lamp.along, letter.along);

/** In the air or on a rope: is the door of the letter in hand below? Then it can be let go, and falls there by itself. */
function sendItByAir(game, controls, tell, seconds) {
  const { rider, post, falling } = game;
  const letter = LETTERS[post.inHand];
  game.askTheWind = (game.askTheWind ?? 0) - seconds;
  if (falling || !letter || !['air', 'rope'].includes(rider.mode) || rider.height < 14) game.canLetGo = false;
  else if (game.askTheWind <= 0) {
    game.askTheWind = 0.2;
    game.canLetGo = flat(rider, letter) < 170 && isOpenFor(game)(letter) && wouldReachTheDoor(rider, letter, groundHeight);
  }
  if (controls.use && game.canLetGo) {
    game.falling = letTheLetterGo(letter.id, rider);
    game.canLetGo = false;
    tell({ kind: 'letter-let-go', letter });
  }
  if (!game.falling || !fallToItsSide(game.falling, groundHeight, seconds)) return;
  const place = game.falling;
  game.falling = null;
  const done = handOverTheLetter(post, LETTERS, ({ id }) => id === place.id && metresFrom(place, LETTERS[id]) < PICKED_UP, isOpenFor(game), deliveryPay);
  if (done && !done.shut) {
    post.stamps += AIR_MAIL;
    theyHaveIt(game, { ...done, byAir: AIR_MAIL }, tell);
  } else if (post.satchel.includes(place.id)) tell({ kind: 'letter-came-back', letter: LETTERS[place.id] });
}

/** Hands letters over at a door you have come to. */
function handOver(game, tell) {
  const { rider, post } = game;
  if (rider.mode === 'air' || Math.abs(rider.speed) > 9) return;
  const done = handOverTheLetter(post, LETTERS, (letter) => flat(letter, rider) < DOOR_REACH && rider.height < 24, isOpenFor(game), deliveryPay);
  if (!done) {
    game.shutDoor = null;
    return;
  }
  if (done.shut) {
    if (game.shutDoor !== done.letter.id) tell({ kind: 'door-shut', letter: done.letter });
    game.shutDoor = done.letter.id;
    return;
  }
  game.shutDoor = game.waiting = null;
  theyHaveIt(game, done, tell);
}

/** A letter has arrived: the change begins, a better way is paid for, and whatever the people there want sent on comes along. */
function theyHaveIt(game, done, tell) {
  const { post, land } = game;
  const isNews = changeTheMap(land, done.change);
  const better = payForABetterWay(post, done.letter.id);
  if (!isNews) {
    tell({ kind: 'answered', letter: done.letter, stamps: done.stamps, byAir: done.byAir, better, fresh: everyoneWritesBack(post, Object.keys(LETTERS)) });
    game.askAgain = 0;
    return;
  }
  const fresh = lettersWaiting(post, LETTERS).filter((letter) => takeTheLetter(post, letter.id, MOST_LETTERS));
  tell({ kind: 'delivered', letter: done.letter, stamps: done.stamps, byAir: done.byAir, better, change: changeById[done.change], fresh });
  game.askAgain = 0;
}

function useIt(game, tell) {
  const { rider, post } = game;
  if (rider.mode === 'punt' || rider.mode === 'trolley') {
    const back = nearestRoadPlace(game, 4);
    setBackOnTheRoad(rider, back);
    return tell({ kind: 'step-off' });
  }
  const thing = game.near;
  if (!thing) return null;
  if (thing.kind === 'post') {
    const taken = lettersWaiting(post, LETTERS).filter((letter) => takeTheLetter(post, letter.id, MOST_LETTERS));
    game.askAgain = 0;
    return tell({ kind: 'collected', taken });
  }
  if (thing.kind === 'market') {
    game.askAgain = 0;
    return tell({ kind: 'market', piece: thing.piece, answer: buyTheGear(post, thing.piece) });
  }
  Object.assign(rider, { speed: 0, speedAround: 0, speedAlong: 0, speedUp: 0, lean: 0, bank: 0 });
  if (thing.kind === 'wait') game.waiting = { hurry: 1 };
  if (thing.kind === 'ladder') {
    Object.assign(rider, { mode: 'climb', ladder: thing.ladder, around: thing.ladder.around, along: thing.ladder.along, heading: thing.ladder.faces });
    rider.height = thing.down ? thing.ladder.to - 0.5 : thing.ladder.from + 0.2;
  }
  if (thing.kind === 'punt') {
    const { at } = nearestWay(rider, [{ line: CANAL_RING }]);
    rider.mode = 'punt';
    const way = aheadOnTheLine(rider, CANAL_RING, game.line?.points, wayRound);
    rider.ride = { at: CANAL_LENGTH * 1000 + (at / (CANAL_RING.length - 1)) * CANAL_LENGTH, length: Infinity, speed: 0, way };
  }
  if (thing.kind === 'trolley') {
    rider.mode = 'trolley';
    rider.ride = { at: thing.end ? RAIL_WAY.length : 0, length: RAIL_WAY.length, speed: 0, way: thing.end ? -1 : 1 };
  }
  if (thing.kind === 'rope') {
    rider.mode = 'rope';
    rider.ride = { at: 0, length: straightAcross(thing.from, thing.to), speed: 0, from: thing.from, to: thing.to };
    placeOnTheRope(rider, rider.ride);
  }
  return tell({ kind: 'use', thing });
}

/** The nearest dry place on an open road, facing along it. */
export function nearestRoadPlace(game, aside = 0) {
  const { way, at } = nearestWay(game.rider, openRoads((id) => game.tools.isOpen(id)).filter((road) => !road.lift));
  const n = Math.min(at, way.line.length - 2);
  const [a, along] = way.line[n];
  const [b, m] = way.line[n + 1];
  const heading = Math.atan2(b - a, m - along);
  const around = ((a % AROUND) + AROUND) % AROUND;
  return { around, along: along + aside * 0, height: Math.max(way.heights[n], groundHeight(around, along)), heading };
}

/** From your own flag back to the letter in hand, or on to the next letter in the satchel. */
function turnToALetter(game) {
  if (!takeUpYourFlag(game)) turnToTheNextLetter(game.post);
  game.askAgain = 0;
}

/** While the map lies open nothing moves, but a letter, a place of your own and the way there can be picked on it. */
export function planOnTheMap(game, controls) {
  if (controls.finger) {
    game.events.push(plantYourOwnFlag(game, controls.finger, LETTERS, (place) => whereAFlagCanStand(game, place)));
    game.askAgain = 0;
  }
  if (controls.nextLetter) turnToALetter(game);
  if (controls.finger || controls.nextLetter || controls.choose) chooseTheWay(game, controls, 0);
}

/** From the end of the road on to the flag itself: the red line leaves nobody short. */
function leadToTheFlag(options, flag) {
  for (const { kind, points } of options) if (points?.length && ['road', 'canal', 'rail'].includes(kind)) onToTheVeryPlace({ points }, flag);
}

/** Compares the ways again now and then, keeps the chosen one as the red line, and trims it behind the rider. */
function chooseTheWay(game, controls, seconds) {
  const { rider, post } = game;
  const bound = whereYouAreBound(game, LETTERS);
  if (controls.choose) {
    const open = game.options.filter((option) => option.open);
    const wanted = open[controls.choose - 1];
    if (wanted) {
      game.choice = wanted.kind;
      game.askAgain = 0;
    }
  }
  game.askAgain = (game.askAgain ?? 0) - seconds;
  if (!bound) {
    game.options = [];
    game.route = null;
    return;
  }
  if (game.askAgain <= 0) {
    game.askAgain = rider.mode === 'air' ? 2.5 : 1.6;
    game.options = compareTheWays(rider, bound, lettersFelt(post, post.satchel.length), game.tools, effectOf(post, 'spring'), game.choice);
    const road = game.options.find((option) => option.kind === 'road');
    if (game.flag) leadToTheFlag(game.options, game.flag);
    else if (road) setTheClock(post, bound.id, road.metres);
    const chosen = game.options.find((option) => option.kind === game.choice && option.points) ?? game.options.find((option) => option.points);
    game.route = chosen ? { kind: chosen.kind, points: chosen.points, letter: bound.id } : null;
    game.routeChanged = true;
  }
  game.line = followTheRedLine(game.route, rider, wayRound);
  if (game.line.lost && rider.mode !== 'air') game.askAgain = Math.min(game.askAgain, 0.4);
}
