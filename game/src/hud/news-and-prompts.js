// News of what has just happened, and the one button that does something here.
import { secondsUntilOpen } from '../rules/the-lamp-carries-the-day-along.js';
import { timeToStepOff } from '../rules/change-how-you-travel.js';
import { aBetterWay } from '../rules/every-way-has-its-honest-time.js';
import { geeseNearby } from '../rules/geese-carry-you-in-their-wake.js';
import { isOneAhead } from '../rules/what-falls-up-floats-in-the-middle.js';
import { whoHears } from '../rules/ring-the-bell-and-ask.js';
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { AFLOAT } from '../discovery/find-list.js';
import { PEOPLE } from '../discovery/what-people-know.js';
import { OPENS_AND_CLOSES, openedAndClosed } from '../rules/every-letter-opens-and-closes.js';
import { ANSWERS, TOO_LATE } from '../letters/answers-they-write.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { part, show, write } from './printed-parts.js';

const TRAVEL = {
  punt: 'PUSH WITH THE POLE · E STEP ASHORE', trolley: 'PUMP THE HANDLE · E STEP OFF', rope: 'SLIDE ALONG THE ROPE', climb: 'CLIMB · SHIFT FASTER',
};

const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);
/** What was paid beside the letter's own stamps, and for what. */
function betterWay({ better, byAir, nth }) {
  const quicker = better?.saved ? `${better.saved}\u00a0s better than the road: ${better.extra}\u00a0stamp${better.extra > 1 ? 's' : ''} more` : '';
  return byAir ? `${nth > 1 ? `Letter ${nth} of one flight` : 'Air mail'}: ${byAir}\u00a0stamps more${quicker ? ` · ${quicker}` : ''}` : quicker;
}

const lower = (who) => who.toLowerCase();
/** What a letter has closed for good, and what the one writes who was too late. */
function whatItCost({ letter, tooLate }) {
  const closed = OPENS_AND_CLOSES[letter.change];
  const lost = closed ? `Closed for good: ${lower(closed.closes)}.` : '';
  if (!tooLate) return lost;
  const who = lower(tooLate.to);
  return `${lost} ${who[0].toUpperCase()}${who.slice(1)} writes: \u201c${TOO_LATE[tooLate.id]}\u201d`;
}

/** The answer to the bell, in the words of whoever stood nearest. */
function whatTheySay({ person, thing }) {
  const who = `The ${person.kind}`;
  if (!thing) return [`${person.kind.toUpperCase()}: GOOD MORNING!`, 'Nothing new here. Ring at another door, or at a market.', 3];
  const where = thing.where[0] + thing.where.slice(1).toLowerCase();
  if (thing.kind === 'wood') return [`LOOK UP AT ${thing.where}`, `${who} says one of the woods there is a picture, seen from here. Hold V and keep it in the glass.`, 6];
  if (thing.kind === 'balloon') return ['SOMETHING FELL UP', `${who} lost a balloon over ${where}. It hangs in the middle, where nothing falls: leap, open your wings and fly through it.`, 6.5];
  return [`SOMETHING FELL OFF A CART`, `${who} says it lies on quiet ground in ${where}. The place is marked on your map.`, 6];
}

/** Turns a happening into a headline and a note, or nothing. */
function headline(event, game) {
  switch (event.kind) {
    case 'delivered': return [event.change.title, event.change.note, event.tooLate ? 9 : 6.5, betterWay(event), whatItCost(event)];
    case 'goose-first': return ['THE GOOSE WAS FIRST', `You left both letters lying for a day, so she carried the one to ${lower(event.letter.to)}. ${event.change.note}`, 9, '', whatItCost(event)];
    case 'written-back': {
      const { length } = openedAndClosed(game.land);
      return [event.land ?? 'EVERYONE WRITES BACK', `That is what your land is called now: ${length} ways opened, ${length} closed for good. Everyone writes back; three answers are in your satchel.`, 9];
    }
    case 'answered': return [`${event.letter.to} READS`, ANSWERS[event.letter.id], 6, betterWay(event)];
    case 'letter-came-back': return ['MISSED THE DOOR', 'Somebody ran after you with the letter. It is back in your satchel.', 4];
    case 'door-shut': {
      const wait = Math.ceil(secondsUntilOpen(event.letter.hours, game.lamp, event.letter.along) / 60);
      return ['THE DOOR IS SHUT', `This door opens ${event.letter.hours === 'dark' ? 'after dark' : 'in daylight'}. Take another letter for ${wait}\u00a0minute${wait > 1 ? 's' : ''}, or sit down and let the lamp go by.`, 6];
    }
    case 'find': return [event.find.afloat ? 'CAUGHT' : 'FOUND', `${event.find.what[0].toUpperCase()}${event.find.what.slice(1)}. Five stamps.`, 4.5];
    case 'figure': return [`THE WOOD IS ${event.figure.reads}`, 'You can only see it from over here. Something is hidden where it points.', 5.5, 'Three stamps for good eyes'];
    case 'climb-noted': return [event.mark.name.toUpperCase(), `${Math.round(game.rider.height)} m up. Hold Space, let go, and leap.`, 4.5, 'Three stamps for the climb'];
    case 'printed': return [event.change.title, event.change.note, 8];
    case 'landed': return event.roof ? ['ON THE ROOF', 'Whoever lives here has heard you. Roll off it, or leap on from the ridge.', 3.5] : event.across ? ['ACROSS THE WORLD', event.manner === 'soft' ? 'A soft landing. What was up is down.' : event.manner === 'firm' ? 'A firm landing. What was up is down.' : 'Not your best landing. Nothing broken.', 3.5] : null;
    case 'collected': return event.taken.length ? ['LETTERS COLLECTED', `${event.taken.length} more in the satchel.`, 3] : ['NOTHING WAITING', 'Every letter that has been written is already with you.', 3];
    case 'bell': return event.person ? whatTheySay(event) : null;
    case 'market': {
      const { name, does } = event.piece;
      if (event.answer === 'bought') return [`${name.replace(/^AN? /, '')}: YOURS`, does, 5.5];
      return ['NOT ENOUGH STAMPS', `${event.answer}\u00a0more and it is yours. ${does}`, 4];
    }
    case 'flag-reached': return ['YOUR OWN FLAG', 'You pointed at this place on the map, and here it is. The red line goes back to your letters.', 4.5];
    case 'set-back': return ['BACK ON THE ROAD', 'Somebody fished you out and dried your letters.', 3];
    default: return null;
  }
}

export class NewsAndPrompts {
  constructor(page) {
    this.plate = part(page, 'plate news');
    this.title = part(this.plate, 'title slab');
    this.note = part(this.plate, 'note');
    this.cost = part(this.plate, 'cost');
    this.extra = part(this.plate, 'extra');
    this.prompt = part(page, 'prompt');
    this.button = part(this.prompt, '', 'kbd');
    this.what = part(this.prompt, '', 'span');
    this.left = 0;
    show(this.plate, false);
  }

  tell(event, game) {
    const news = headline(event, game);
    if (!news) return;
    write(this.title, news[0]);
    write(this.note, onYourKeys(news[1]));
    write(this.extra, news[3] ?? '');
    show(this.extra, Boolean(news[3]));
    write(this.cost, news[4] ?? '');
    show(this.cost, Boolean(news[4]));
    this.left = news[2];
    show(this.plate, true);
  }

  update(game, seconds, isMapOpen, isPlanning = false) {
    this.left -= seconds;
    show(this.plate, this.left > 0 && !isMapOpen);
    const [button, words] = isPlanning ? this.planning(game) : this.advice(game);
    show(this.prompt, Boolean(words) && (!isMapOpen || isPlanning));
    this.prompt.classList.toggle('planning', isPlanning);
    write(this.button, onYourKeys(button));
    show(this.button, Boolean(button));
    write(this.what, onYourKeys(words ?? ''));
  }

  /** What can be done on the open map. */
  planning({ post, options, flag }) {
    const ways = options.filter((option) => option.open).length;
    const pick = ways > 1 ? ` · 1 TO ${ways} PICK YOUR ROAD` : '';
    const letters = flag ? ' · Q TAKE IT DOWN' : post.satchel.length > 1 ? ' · Q NEXT LETTER' : '';
    return ['CLICK', `${flag ? 'MOVE YOUR FLAG' : 'PLANT YOUR OWN FLAG'}${letters}${pick}`];
  }

  /** The most useful button here. */
  advice(game) {
    const { rider } = game;
    if (game.waiting) return ['W', 'THE LAMP GOES BY · RIDE ON'];
    if (game.canLetGo) return ['E', game.canLetGo.id === game.post.inHand ? 'LET THE LETTER FALL: THE DOOR IS BELOW' : `LET IT FALL: THE LETTER TO ${game.canLetGo.to}`];
    const leap = game.options.find((option) => option.kind === 'leap');
    if (leap?.high && rider.mode !== 'air' && rider.crouch < 0.9 && leap.cost.endsWith('LEAP')) return ['SPACE', `HOLD, LET GO, LEAP ACROSS${game.near ? ' · E CLIMB DOWN' : ''}`];
    if (rider.isOnTop && rider.isAtRailing) return ['SPACE', `HOP OVER THE RAILING${game.near ? ` · E ${game.near.label}` : ''}`];
    const short = game.near?.kind === 'market' ? game.near.piece.price - game.post.stamps : 0;
    if (short > 0) return ['', `${game.near.piece.name}: ${short}\u00a0STAMP${short > 1 ? 'S' : ''} SHORT`];
    if (game.near) return ['E', game.near.label];
    if (timeToStepOff(game)) return ['E', rider.mode === 'punt' ? 'STEP ASHORE: THE RED LINE LEAVES THE WATER' : 'STEP OFF: THE LINE ENDS HERE'];
    if (TRAVEL[rider.mode]) return ['W', TRAVEL[rider.mode]];
    if (rider.mode === 'air') {
      if (rider.wings < 0.3 && rider.speedUp < -2 && rider.above > 10) return ['SPACE', 'OPEN THE WINGS'];
      if (rider.wake) return ['A D', 'STEER OUT OF THE WAKE'];
      if (rider.wings > 0.5 && rider.above > 40 && geeseNearby(rider, game.time, 95, game.tools.isLost)) return ['', 'GET BEHIND THE GEESE: THEIR WAKE CARRIES YOU'];
      if (rider.height > 90 && isOneAhead(game.discovery, AFLOAT, rider, game.time)) return ['', rider.wings > 0.5 ? 'A LOST BALLOON: FLY THROUGH IT' : 'A LOST BALLOON: OPEN THE WINGS AND CATCH IT'];
      if (rider.stalling) return ['W', 'NOSE DOWN FOR SPEED'];
      if (rider.above < 26 && rider.speedUp < -4 && rider.wings > 0.5) return ['S', 'FLARE TO LAND SOFTLY'];
      return ['', null];
    }
    if (rider.crouch > 0.9) return ['SPACE', 'LET GO TO LEAP'];
    if (rider.mode === 'bike' && rider.wedged > 0.5 && rider.grade > 0.5) return ['F', 'TOO STEEP FOR WHEELS: GO ON FOOT'];
    // on a bank that is steep only here and there the line stays for a moment, and does not take turns with others
    if (rider.grade > 0.14 && rider.speed < 6 && rider.pedalling > 0 && !rider.isStanding) this.steepUntil = game.time + 1.5;
    if (rider.mode === 'bike' && this.steepUntil > game.time && this.steepUntil < game.time + 2) return ['SHIFT', 'STAND ON THE PEDALS'];
    // which way to take is decided now; what has changed can still be looked at later
    const better = this.left <= 0 && aBetterWay(game);
    if (better) return [better.button, `${better.label} BEATS THE ROAD BY ${better.saves}\u00a0s`];
    if (game.changedPlace && !game.changedPlace.wasSeen) return ['V', 'HOLD, AND SEE WHAT YOU CHANGED'];
    // whoever reads the page first finds the line still there afterwards
    if (Math.abs(rider.speed) > 2) this.hasSetOff = true;
    if ((game.time < 9 || !this.hasSetOff) && !game.post.delivered.length) return ['W', rider.mode === 'bike' ? 'PEDAL · FOLLOW THE RED LINE' : 'WALK · FOLLOW THE RED LINE'];
    // on the way with the second letter: the land overhead has pictures in it
    if (this.left <= 0 && this.saysWoods(game)) return ['V', 'HOLD, AND READ THE WOODS OVERHEAD'];
    const person = this.left <= 0 && Math.abs(rider.speed) < 7 && game.discovery.heard.length < 3 && whoHears(rider, PEOPLE, flat);
    if (person && !game.discovery.told.includes(person.id)) return ['R', `RING, AND ASK THE ${person.kind.toUpperCase()}`];
    if (this.left <= 0 && this.saysMarkets(game)) return ['M', 'STAMPS BUY GEAR AT THE MARKETS: SEE THE MAP'];
    return ['', null];
  }

  /** Said for twenty seconds: whoever has not looked up by then has seen the line, and would rather ride. */
  saysWoods({ post, discovery, time }) {
    if (post.delivered.length !== 1 || discovery.read.length) return false;
    this.woodsSince ??= time;
    return time - this.woodsSince < 20;
  }

  /** Said for a quarter of a minute, once there are stamps enough for any piece; then the player knows. */
  saysMarkets({ post, time }) {
    if (post.gear.length || post.stamps < 45) return false;
    this.richSince ??= time;
    return time - this.richSince < 15;
  }
}
