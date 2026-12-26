// One step of play: the rider moves, letters change hands, changes grow, the lamp travels and the ways are compared again.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { changeTheMap, growTheChanges } from '../rules/a-delivery-changes-the-map-for-good.js';
import { noteTheClimb } from '../rules/a-landmark-in-every-view.js';
import { runTheClock } from '../rules/beat-the-road-and-be-paid-for-it.js';
import { mountOrDismount } from '../rules/change-how-you-travel.js';
import { FIRST_CLIMB } from '../rules/every-road-has-its-price.js';
import { everyoneWritesBack, isTheRoundDone } from '../rules/everyone-writes-back.js';
import { nameOfTheLand } from '../rules/letters-that-exclude-each-other.js';
import { pickUpAFind } from '../rules/figures-only-seen-from-overhead.js';
import { noticeTrouble, setBackOnTheRoad } from '../rules/never-lost-never-stuck.js';
import { nothingIsLeftToNotice } from '../rules/notice-everything-and-be-printed.js';
import { reachYourFlag } from '../rules/plant-your-own-flag.js';
import { ringTheBell } from '../rules/ring-the-bell-and-ask.js';
import { moveTheLamp, sitUntilTheLampHasGoneBy } from '../rules/the-lamp-carries-the-day-along.js';
import { catchWhatFloats } from '../rules/what-falls-up-floats-in-the-middle.js';
import { AFLOAT, FINDS, ON_THE_GROUND } from '../discovery/find-list.js';
import { FIGURES } from '../discovery/overhead-figures.js';
import { canSee, PEOPLE, THINGS_TO_TELL } from '../discovery/what-people-know.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { LETTERS } from '../letters/letter-list.js';
import { changeById, OWN_STAMP, secondsToGrow } from '../letters/what-each-delivery-changes.js';
import { moveTheRider } from '../travel/move-the-rider.js';
import { turnOfTheRut } from '../travel/the-road-steers-a-little.js';
import { chooseTheWay, turnToALetter } from './plan-the-way.js';
import { handOverAtTheDoor, letTheGooseBeFirst, sendItByAir } from './put-letters-into-hands.js';
import { nearestRoadPlace, useWhatIsHere, whatIsHere } from './use-what-is-here.js';

const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** Advances the game by one short step. Everything worth telling is added to game.events. */
export function stepTheGame(game, controls, seconds) {
  const { rider, post } = game;
  game.time += seconds;
  const tell = (event) => game.events.push(event);
  travel(game, controls, seconds, tell);
  letTimePass(game, controls, seconds, tell);

  if (controls.mount) tell({ kind: 'mount', mode: mountOrDismount(rider) });
  if (controls.nextLetter) turnToALetter(game);
  game.near = whatIsHere(game);
  if (controls.use) useWhatIsHere(game, tell);
  handOverAtTheDoor(game, tell);
  sendItByAir(game, controls, tell, seconds);
  letTheGooseBeFirst(game, tell, seconds);
  const reached = reachYourFlag(game);
  if (reached) {
    game.askAgain = 0;
    tell(reached);
  }
  if (controls.bell) {
    game.rang = game.time;
    tell({ kind: 'bell', ...ringTheBell(game.discovery, rider, PEOPLE, THINGS_TO_TELL, flat, canSee) });
  }
  post.stamps += noticeWhatIsThere(game, tell);

  const trouble = noticeTrouble(rider, { wet: rider.wet }, Math.abs(controls.push) > 0.3, seconds);
  if (trouble) {
    setBackOnTheRoad(rider, nearestRoadPlace(game));
    tell({ kind: 'set-back', trouble });
  }
  chooseTheWay(game, controls, seconds);
  return game;
}

/** The rider moves, and what comes of it is counted. */
function travel(game, controls, seconds, tell) {
  const { rider, counts } = game;
  const rut = turnOfTheRut(rider, controls, game.line?.points);
  for (const event of moveTheRider(game, rut ? { ...controls, turn: rut } : controls, seconds)) {
    if (event.kind === 'leap') counts.leaps++;
    if (event.kind === 'landed' && event.across) counts.crossings++;
    tell(event);
  }
  counts.metres += Math.abs(rider.speed) * seconds;
}

/** The lamp travels, the clock of the letter in hand runs, and every change that has begun grows. */
function letTimePass(game, controls, seconds, tell) {
  const { land, lamp, post } = game;
  moveTheLamp(lamp, seconds);
  if (game.waiting) game.waiting = sitUntilTheLampHasGoneBy(game.waiting, lamp, !game.shutDoor || controls.push || controls.turn || controls.leap || controls.use || controls.mount, seconds);
  runTheClock(post, seconds);
  for (const id of growTheChanges(land, secondsToGrow, seconds)) {
    tell({ kind: 'change-done', change: changeById[id] });
    game.askAgain = 0;
    // whichever letter was the last one: when its change is done the round is, and the land has its name
    if (post.answersWritten === undefined && isTheRoundDone(post, Object.keys(LETTERS))) tell({ kind: 'written-back', land: nameOfTheLand(post), fresh: everyoneWritesBack(post, Object.keys(LETTERS)) });
  }
}

/** Finds, climbs, and the stamp for whoever has noticed everything. Returns the stamps earned by it. */
function noticeWhatIsThere({ rider, discovery, land, time }, tell) {
  let stamps = 0;
  const find = catchWhatFloats(discovery, AFLOAT, rider, time) ?? (rider.mode !== 'air' || rider.above < 4 ? pickUpAFind(discovery, ON_THE_GROUND, rider, flat) : null);
  if (find) {
    stamps += 5;
    tell({ kind: 'find', find });
  }
  const mark = noteTheClimb(discovery, LANDMARKS, rider, (m) => flat(m, rider));
  if (mark) {
    stamps += FIRST_CLIMB;
    tell({ kind: 'climb-noted', mark });
  }
  if (nothingIsLeftToNotice(discovery, { read: FIGURES.length, found: FINDS.length, climbed: LANDMARKS.length }) && changeTheMap(land, OWN_STAMP.id)) tell({ kind: 'printed', change: OWN_STAMP });
  return stamps;
}
