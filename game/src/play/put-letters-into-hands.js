// How letters arrive: handed over at the door, or let go in the air; then the change begins and new letters come along.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { changeTheMap } from '../rules/a-delivery-changes-the-map-for-good.js';
import { airMailPays, fallToItsSide, letTheLetterGo, letterForTheDoorBelow, metresFrom, PICKED_UP, wouldReachTheDoor } from '../rules/a-letter-let-go-falls-to-its-side.js';
import { deliveryPay, MOST_LETTERS } from '../rules/a-full-satchel-is-heavier.js';
import { payForABetterWay } from '../rules/beat-the-road-and-be-paid-for-it.js';
import { everyoneWritesBack } from '../rules/everyone-writes-back.js';
import { handOverTheLetter, lettersWaiting, takeTheLetter } from '../rules/the-next-address-is-overhead.js';
import { isDoorOpen } from '../rules/the-lamp-carries-the-day-along.js';
import { LETTERS } from '../letters/letter-list.js';
import { changeById } from '../letters/what-each-delivery-changes.js';
import { groundHeight } from '../world/ground.js';

/** Metres from a door within which you are at it. */
const DOOR_REACH = 7;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);
const isOpenFor = (game) => (letter) => game.post.gear?.includes('lantern') || isDoorOpen(letter.hours, game.lamp.along, letter.along);

/** Hands letters over at a door you have come to, or remembers that it is shut. */
export function handOverAtTheDoor(game, tell) {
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

/** In the air or on a rope: is the door of one of your letters below? Then it can be let go, and falls there by itself. */
export function sendItByAir(game, controls, tell, seconds) {
  const { rider, post, falling } = game;
  const isUp = ['air', 'rope'].includes(rider.mode);
  if (!isUp) game.mailed = 0;
  game.askTheWind = (game.askTheWind ?? 0) - seconds;
  if (falling || !isUp || rider.height < 14) game.canLetGo = null;
  else if (game.askTheWind <= 0) {
    game.askTheWind = 0.2;
    game.canLetGo = letterForTheDoorBelow(post, LETTERS, (letter) => flat(rider, letter) < 170 && isOpenFor(game)(letter) && wouldReachTheDoor(rider, letter, groundHeight));
  }
  if (controls.use && game.canLetGo) {
    const letter = game.canLetGo;
    game.mailed = (game.mailed ?? 0) + 1;
    game.falling = { ...letTheLetterGo(letter.id, rider), nth: game.mailed };
    game.canLetGo = null;
    tell({ kind: 'letter-let-go', letter });
  }
  if (game.falling && fallToItsSide(game.falling, groundHeight, seconds)) itLiesOnTheLand(game, tell);
}

/** The letter that was let go has come down: near its door somebody runs out for it, elsewhere it is brought back to you. */
function itLiesOnTheLand(game, tell) {
  const { post, falling } = game;
  game.falling = null;
  const done = handOverTheLetter(post, LETTERS, ({ id }) => id === falling.id && metresFrom(falling, LETTERS[id]) < PICKED_UP, isOpenFor(game), deliveryPay);
  if (done && !done.shut) {
    const byAir = airMailPays(falling.nth);
    post.stamps += byAir;
    game.counts.byAir += 1;
    game.counts.mostInOneFlight = Math.max(game.counts.mostInOneFlight, falling.nth);
    theyHaveIt(game, { ...done, byAir, nth: falling.nth }, tell);
    // still up: the letter for the nearest door comes to hand, for there may be time for one more
    if (game.rider.mode === 'air') post.inHand = nearestDoor(post, game.rider) ?? post.inHand;
  } else if (post.satchel.includes(falling.id)) {
    game.mailed = Math.max(0, game.mailed - 1);
    tell({ kind: 'letter-came-back', letter: LETTERS[falling.id] });
  }
}

const nearestDoor = (post, rider) => [...post.satchel].sort((a, b) => flat(LETTERS[a], rider) - flat(LETTERS[b], rider))[0];

/** A letter has arrived: the change begins, a better way is paid for, and whatever the people there want sent on comes along. */
function theyHaveIt(game, { letter, stamps, byAir, nth, change }, tell) {
  const { post, land } = game;
  const isNews = changeTheMap(land, change);
  const better = payForABetterWay(post, letter.id);
  if (isNews) {
    const fresh = lettersWaiting(post, LETTERS).filter(({ id }) => takeTheLetter(post, id, MOST_LETTERS));
    tell({ kind: 'delivered', letter, stamps, byAir, nth, better, change: changeById[change], fresh });
  } else tell({ kind: 'answered', letter, stamps, byAir, nth, better, fresh: everyoneWritesBack(post, Object.keys(LETTERS)) });
  game.askAgain = 0;
}
