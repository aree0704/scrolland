// For pictures that can be made again: a scripted player plays the real game to a fixed step, then one frame is drawn.
import { LETTERS } from '../letters/letter-list.js';
import { idle, rideTheRoute } from '../play/autopilot.js';
import { MOMENTS } from './moments.js';

const STEP = 1 / 60;

/** Runs a moment by its name. wishes: numbers from the address line that move the camera while a picture is being tried. */
export function playToTheMoment(day, name, wishes = {}) {
  const moment = MOMENTS[name];
  day.begin(null);
  // the seed sets the clock of everything that moves by itself: carts, geese, sails and walkers
  day.time = Number(wishes.time ?? 130 + (Number(wishes.seed ?? 1) - 1) * 37);
  day.page.hookLeft = 1e9;
  Object.assign(day.look, { yaw: 0, pitch: 0, asked: false });
  const tools = {
    day, wishes,
    wish: (key, usual) => (wishes[key] === undefined ? usual : Number(wishes[key])),
    /** Plays on with the given player until a test says stop. */
    playOn(player, until, limit = 200) {
      for (let t = 0; t < limit; t += STEP) {
        if (until?.(day.game, t)) return t;
        day.play(player(day.game, t), STEP);
      }
      return limit;
    },
    rideOn: (game) => (game.route ? rideTheRoute(game.rider, game.line?.points.length > 1 ? game.route.points : game.route.points, false) : idle()),
    letter: (id) => LETTERS[id],
    quiet: () => {
      day.page.news.left = 0;
      day.game.events.length = 0;
    },
  };
  moment(tools);
  day.map.roll = day.map.open > 0 ? day.map.roll : 1;
  // two frames: the first settles what is measured on the page, the second is the picture
  day.show(STEP);
  day.show(STEP);
  return day;
}
