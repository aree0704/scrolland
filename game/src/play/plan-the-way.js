// Planning, on the road and on the open map: which letter or flag, which of the ways there, and the red line that follows.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { setTheClock } from '../rules/beat-the-road-and-be-paid-for-it.js';
import { compareTheWays } from '../rules/compare-road-canal-rope-and-leap.js';
import { secondsForTheWay } from '../rules/every-way-has-its-honest-time.js';
import { theChoiceInHand } from '../rules/letters-that-exclude-each-other.js';
import { followTheRedLine } from '../rules/follow-the-red-line-over-the-top.js';
import { plantYourOwnFlag, takeUpYourFlag, whereYouAreBound } from '../rules/plant-your-own-flag.js';
import { effectOf, lettersFelt } from '../rules/stamps-buy-better-gear.js';
import { turnToTheNextLetter } from '../rules/the-next-address-is-overhead.js';
import { LETTERS } from '../letters/letter-list.js';
import { whereAFlagCanStand } from '../travel/where-a-flag-can-stand.js';
import { onToTheVeryPlace } from './new-game.js';

/** While the map lies open nothing moves, but a letter, a place of your own and the way there can be picked on it. */
export function planOnTheMap(game, controls) {
  if (controls.finger) {
    game.events.push(plantYourOwnFlag(game, controls.finger, LETTERS, (place) => whereAFlagCanStand(game, place)));
    game.askAgain = 0;
  }
  if (controls.nextLetter) turnToALetter(game);
  if (controls.finger || controls.nextLetter || controls.choose) chooseTheWay(game, controls, 0);
}

/** From your own flag back to the letter in hand, or on to the next letter in the satchel. */
export function turnToALetter(game) {
  if (!takeUpYourFlag(game)) turnToTheNextLetter(game.post);
  game.askAgain = 0;
}

/** Compares the ways again now and then, keeps the chosen one as the red line, and trims it behind the rider. */
export function chooseTheWay(game, controls, seconds) {
  const { rider } = game;
  const bound = whereYouAreBound(game, LETTERS);
  const wanted = controls.choose && game.options.filter((option) => option.open)[controls.choose - 1];
  if (wanted) {
    game.choice = wanted.kind;
    game.askAgain = 0;
  }
  game.askAgain = (game.askAgain ?? 0) - seconds;
  if (!bound) {
    game.options = [];
    game.route = game.rival = null;
    return;
  }
  if (game.askAgain <= 0) compareThemAgain(game, bound);
  game.line = followTheRedLine(game.route, rider, wayRound);
  if (game.line.lost && rider.mode !== 'air') game.askAgain = Math.min(game.askAgain, 0.4);
}

function compareThemAgain(game, bound) {
  const { rider, post, flag, choice } = game;
  game.askAgain = rider.mode === 'air' ? 2.5 : 1.6;
  game.options = compareTheWays(rider, bound, lettersFelt(post, post.satchel.length), game.tools, (id) => effectOf(post, id), choice);
  const road = game.options.find((option) => option.kind === 'road');
  if (flag) leadToTheFlag(game.options, flag);
  else if (road) setTheClock(post, bound.id, road.metres);
  const chosen = game.options.find((option) => option.kind === choice && option.points) ?? game.options.find((option) => option.points);
  game.route = chosen ? { kind: chosen.kind, points: chosen.points, letter: bound.id } : null;
  game.routeChanged = true;
  game.rival = flag ? null : theWayToTheOther(game);
}

/** While two letters that exclude each other are with you: the way to the one you do not hold, for the second line on the land. */
function theWayToTheOther(game) {
  const { rider, post } = game;
  const other = theChoiceInHand(post)?.letters.find((id) => id !== post.inHand);
  const way = other && game.tools.findWay(rider, LETTERS[other], ['road']);
  return way ? { letter: other, points: way.points, metres: way.length, seconds: secondsForTheWay(way.metres) } : null;
}

/** From the end of the road on to the flag itself: the red line leaves nobody short. */
function leadToTheFlag(options, flag) {
  for (const { kind, points } of options) if (points?.length && ['road', 'canal', 'rail'].includes(kind)) onToTheVeryPlace({ points }, flag);
}
