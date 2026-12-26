// Plays the real rules without drawing and proves two promises: every letter can be delivered by road, in an order the
// game allows, and every leap that is offered really comes down on the other side. Writes proven-leaps.json.
// node tools/prove.mjs [roads|leaps|markets|balloons|geared|all]    geared: the leaps again, with everything the markets sell
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANDMARKS, topHeight } from '../game/src/landmarks/landmark-list.js';
import { LETTER_COUNT, LETTERS } from '../game/src/letters/letter-list.js';
import { answersCarried, isTheRoundDone, lettersOfTheRound } from '../game/src/rules/everyone-writes-back.js';
import { nameOfTheLand } from '../game/src/rules/letters-that-exclude-each-other.js';
import { PEOPLE, THINGS_TO_TELL } from '../game/src/discovery/what-people-know.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { AFLOAT } from '../game/src/discovery/find-list.js';
import { flyThrough, flyTo, goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { whereItFloats } from '../game/src/rules/what-falls-up-floats-in-the-middle.js';
import { ROAD_PACE } from '../game/src/rules/beat-the-road-and-be-paid-for-it.js';
import { heightNeededWithLetters } from '../game/src/rules/a-full-satchel-is-heavier.js';
import { liesAcross } from '../game/src/rules/compare-road-canal-rope-and-leap.js';
import { SKEINS, whereTheGeeseAre } from '../game/src/rules/geese-carry-you-in-their-wake.js';
import { effectOf, GEAR, lettersFelt } from '../game/src/rules/stamps-buy-better-gear.js';
import { ROPES } from '../game/src/routes/canal-rail-and-ropes.js';
import { COUNTERS } from '../game/src/travel/things-to-use.js';
import { groundHeight } from '../game/src/world/ground.js';
import { isDoorOpen } from '../game/src/rules/the-lamp-carries-the-day-along.js';
import { straightAcross, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { houses, plants } from './the-whole-land.mjs';

/** Metres a second up a ladder, between a steady and a hurried climb. */
const CLIMBING = 10;
const what = process.argv[2] ?? 'all';
const STEP = 1 / 30;
const ANSWERS_TRIED = 24;
const gearWorn = what === 'geared' ? GEAR.map((piece) => piece.id) : (process.argv[3] ?? '').split(',').filter(Boolean);
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** Rides the whole round of letters by road alone. */
function proveRoads() {
  const game = newGame({ houses, plants });
  let seconds = 0;
  let setBacks = 0;
  const notes = [];
  let first = null;
  const all = Object.keys(LETTERS);
  while (!(first && answersCarried(game.post, LETTER_COUNT) >= ANSWERS_TRIED) && seconds < 9000) {
    if (!first && isTheRoundDone(game.post, all)) {
      first = summary(game, setBacks);
      // the last change has to grow before anybody writes back
      for (let t = 0; t < 8; t += STEP) stepTheGame(game, idle(), STEP);
      game.events.length = 0;
    }
    let limit = 0;
    const id = game.post.inHand;
    if (!id) {
      notes.push(`no letter in hand after ${game.post.delivered.length}`);
      break;
    }
    const letter = LETTERS[id];
    game.choice = 'road';
    const before = game.post.delivered.length;
    while (game.post.inHand === id && game.post.delivered.length === before && limit < 420) {
      const near = flat(game.rider, letter) < 34;
      const waits = near && !isDoorOpen(letter.hours, game.lamp.along, letter.along);
      const line = game.route?.points;
      const controls = waits && flat(game.rider, letter) < 6 ? { ...idle(), push: game.rider.speed > 0.5 ? -1 : 0 } : near || !line ? goStraightTo(game.rider, letter, 5) : rideTheRoute(game.rider, line, true);
      stepTheGame(game, controls, STEP);
      for (const event of game.events.splice(0)) if (event.kind === 'set-back') { setBacks++; notes.push(`${id}: set back (${event.trouble}) at ${Math.round(game.rider.around)},${Math.round(game.rider.along)}`); }
      limit += STEP;
      if (waits) limit -= STEP * 0.8;
    }
    seconds += limit;
    if (game.post.delivered.length === before) {
      notes.push(`FAILED ${id}: ${Math.round(flat(game.rider, letter))} m away at ${Math.round(game.rider.around)},${Math.round(game.rider.along)} mode ${game.rider.mode}`);
      break;
    }
  }
  // doors that keep lamp hours are left out: waiting is not riding
  const clocks = Object.entries(game.post.clocks).filter(([id]) => !LETTERS[id].hours).map(([, clock]) => clock);
  const beaten = clocks.filter((clock) => clock.spent < clock.par).length;
  const pace = clocks.reduce((sum, clock) => sum + clock.par, 0) / clocks.reduce((sum, clock) => sum + clock.spent, 0);
  notes.push(`plain riding beats the road's own time ${beaten} of ${clocks.length} times; a rider makes ${(pace * ROAD_PACE).toFixed(1)} m/s, the clock allows ${ROAD_PACE}`);
  return { ...(first ?? summary(game, setBacks)), notes, answers: answersCarried(game.post, LETTER_COUNT) };
}

const summary = (game, setBacks) => ({ delivered: game.post.delivered.length, round: lettersOfTheRound(game.post, LETTER_COUNT), land: nameOfTheLand(game.post), minutes: Math.round(game.time / 60), setBacks, metres: Math.round(game.counts.metres), stamps: game.post.stamps });

/** Leaps from every top that is high enough towards every address on the far side, with every load. */
function proveLeaps() {
  const pairs = [];
  const quicker = [];
  const flights = [];
  const game0 = newGame({ houses, plants });
  let tried = 0;
  const failed = [];
  for (const mark of LANDMARKS) {
    for (const letter of Object.values(LETTERS)) {
      if (!liesAcross({ around: mark.top[0], along: mark.top[1] }, letter, wayRound)) continue;
      let good = 0;
      let offered = 0;
      for (const load of [1, 3, 6]) {
        const worn = { gear: gearWorn };
        if (topHeight(mark) < heightNeededWithLetters(lettersFelt(worn, load), effectOf(worn, 'spring'))) continue;
        offered++;
        tried++;
        const result = leapFrom(mark, letter, load);
        if (result.landed && load === 3) {
          const [around, along] = mark.ladder;
          const road = game0.tools.findWay({ around, along }, letter, ['road']);
          const seconds = (topHeight(mark) - 10) / CLIMBING + result.seconds + result.away / ROAD_PACE;
          if (road) quicker.push(road.length / ROAD_PACE - seconds);
          flights.push(result.seconds + result.away / ROAD_PACE);
        }
        if (result.landed) good++;
        else failed.push(`${mark.id}>${letter.id} with ${load}: ${result.why}`);
      }
      if (offered && good === offered) pairs.push([mark.id, letter.id]);
    }
  }
  return { tried, proven: pairs.length, pairs, failed, quicker, flights: flights.sort((a, b) => a - b) };
}

/** Buys every piece of gear at its counter with the same button a player has. Returns what went wrong. */
function proveMarkets() {
  const game = newGame({ houses, plants });
  const notes = [];
  const press = (counter) => {
    Object.assign(game.rider, { around: counter.around, along: counter.along, mode: 'walk', speed: 0, speedAround: 0, speedAlong: 0, height: groundHeight(counter.around, counter.along) });
    stepTheGame(game, { ...idle(), use: true }, STEP);
    return game.events.splice(0).find((event) => event.kind === 'market');
  };
  for (const counter of COUNTERS) {
    const { piece } = counter;
    if (game.post.gear.includes(piece.id)) continue;
    game.post.stamps = piece.price - 1;
    if (press(counter)?.answer !== 1) notes.push(`${piece.id}: sold for too little`);
    game.post.stamps = piece.price;
    if (press(counter)?.answer !== 'bought' || game.post.stamps !== 0) notes.push(`${piece.id}: could not be bought`);
    if (press(counter)) notes.push(`${piece.id}: sold twice`);
  }
  if (game.post.gear.length !== GEAR.length) notes.push(`${game.post.gear.length} of ${GEAR.length} pieces for sale`);
  return notes;
}

/** Rings the bell beside everybody. Returns how much of what is hidden can be learned by asking. */
function proveBell() {
  const game = newGame({ houses, plants });
  for (const person of PEOPLE) {
    Object.assign(game.rider, { around: person.around, along: person.along, mode: 'walk', speed: 0, height: groundHeight(person.around, person.along) });
    stepTheGame(game, { ...idle(), bell: true }, STEP);
  }
  const answers = game.events.filter((event) => event.kind === 'bell' && event.thing);
  return { told: game.discovery.heard.length, twice: answers.length - new Set(answers.map((event) => event.thing.id)).size };
}

/** Opens the wings some way behind each skein and lets go of everything: how far do the geese carry a rider in half a minute? */
function proveWake() {
  return SKEINS.map((skein) => {
    const game = newGame({ houses, plants });
    const leader = whereTheGeeseAre(skein, 0);
    Object.assign(game.rider, { around: leader.around + 8, along: leader.along - 30 * leader.way, height: leader.height + 7, mode: 'air', wings: 1, wantsWings: true, speedAlong: 11 * leader.way, heading: leader.way > 0 ? 0 : Math.PI });
    const from = game.rider.along;
    for (let t = 0; t < 30; t += STEP) stepTheGame(game, idle(), STEP);
    return { carried: Math.round(Math.abs(game.rider.along - from)), held: game.rider.wake > 0 };
  });
}

/** Leaps after every balloon from the tops, the nearest first, until one flight catches it. Returns what was caught and how. */
function proveBalloons() {
  return AFLOAT.map((thing) => {
    const tops = LANDMARKS.filter((mark) => topHeight(mark) >= heightNeededWithLetters(1, 1)).sort((a, b) => Math.abs(a.top[1] - thing.along) - Math.abs(b.top[1] - thing.along));
    let nearest = Infinity;
    for (const mark of tops) {
      const game = newGame({ houses, plants });
      game.post.satchel = game.post.satchel.slice(0, 1);
      game.post.inHand = null;
      const { rider } = game;
      Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), mode: 'bike', spring: 1, speed: 0, heading: thing.along > mark.top[1] ? 0 : Math.PI });
      for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
      for (let t = 0; t < 90; t += STEP) {
        const place = whereItFloats(thing, game.time);
        stepTheGame(game, rider.mode === 'air' ? flyThrough(rider, place) : idle(), STEP);
        nearest = Math.min(nearest, straightAcross(rider, place));
        const events = game.events.splice(0);
        if (events.some((event) => event.kind === 'find' && event.find.id === thing.id)) return { id: thing.id, from: mark.id, seconds: t };
        if (events.some((event) => event.kind === 'landed' || event.kind === 'set-back')) break;
      }
    }
    return { id: thing.id, from: null, nearest };
  });
}

/** Slides along every rope without steering, at several hours. Returns the balloons that can be reached that way every time. */
function balloonsByRope() {
  const always = new Set();
  for (const rope of ROPES) {
    const taken = [0, 13, 26, 39, 52].map((hour) => {
      const game = newGame({ houses, plants });
      game.time = hour;
      Object.assign(game.rider, { mode: 'rope', ride: { at: 0, length: straightAcross(rope.a, rope.b), speed: 0, from: rope.a, to: rope.b } });
      for (let t = 0; t < 80 && game.rider.mode === 'rope'; t += STEP) stepTheGame(game, { ...idle(), push: 1 }, STEP);
      return game.discovery.found;
    });
    for (const id of taken[0]) if (taken.every((list) => list.includes(id))) always.add(id);
  }
  return [...always];
}

function leapFrom(mark, letter, load) {
  const game = newGame({ houses, plants });
  game.post.gear = [...gearWorn];
  game.post.satchel = Object.keys(LETTERS).filter((id) => id !== letter.id).slice(0, load);
  game.post.inHand = null;
  const { rider } = game;
  Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), mode: 'bike', spring: 1, speed: 0, heading: letter.along > mark.top[1] ? 0 : Math.PI });
  for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
  let crossed = false;
  for (let t = 0; t < 130; t += STEP) {
    stepTheGame(game, rider.mode === 'air' ? flyTo(rider, letter) : idle(), STEP);
    // nearly as far round as the door itself: some doors are only just on the far side
    if (Math.abs(wayRound(mark.top[0], rider.around)) > Math.min(320, Math.abs(wayRound(mark.top[0], letter.around)) - 20)) crossed = true;
    const down = game.events.splice(0).find((event) => event.kind === 'landed' || event.kind === 'set-back');
    if (!down) continue;
    const away = Math.round(flat(rider, letter));
    if (!crossed) return { landed: false, why: `fell back after ${t.toFixed(0)} s` };
    if (down.kind === 'landed' && down.manner === 'tumble') return { landed: false, why: `tumbled ${down.drop.toFixed(1)} m/s` };
    return { landed: away < 160, seconds: t, away, why: `came down ${away} m off` };
  }
  return { landed: false, why: `still up at height ${rider.height.toFixed(0)}, ${rider.airSpeed.toFixed(0)} m/s` };
}

const started = Date.now();
if (what === 'roads' || what === 'all') {
  const roads = proveRoads();
  console.log(`roads: ${roads.delivered} of the ${roads.round} letters of this round delivered (${roads.land}, ${LETTER_COUNT} letters in all) in ${roads.minutes} min of play, ${roads.metres} m, ${roads.setBacks} set-backs, ${roads.stamps} stamps`);
  for (const note of roads.notes.slice(0, 12)) console.log(`  ${note}`);
  console.log(`  then everyone writes back: ${roads.answers} of ${ANSWERS_TRIED} answers carried`);
  if (roads.delivered < roads.round || !roads.land || roads.answers < ANSWERS_TRIED) process.exitCode = 1;
}
if (what === 'markets' || what === 'all') {
  const wrong = proveMarkets();
  console.log(`markets: ${GEAR.length - wrong.length} of ${GEAR.length} pieces of gear bought at ${COUNTERS.length} counters`);
  for (const note of wrong) console.log(`  ${note}`);
  const bell = proveBell();
  console.log(`bell: ${bell.told} of ${THINGS_TO_TELL.length} hidden things are told by ${PEOPLE.length} people`);
  const wake = proveWake();
  console.log(`geese: carried ${wake.map((one) => `${one.carried} m`).join(', ')} in half a minute with no hand on the bars`);
  if (wake.some((one) => !one.held || one.carried < 380)) process.exitCode = 1;
  if (wrong.length || bell.twice || bell.told < THINGS_TO_TELL.length) process.exitCode = 1;
}
if (what === 'balloons' || what === 'all') {
  const flights = proveBalloons();
  const caught = flights.filter((flight) => flight.from);
  console.log(`balloons: ${caught.length} of ${AFLOAT.length} caught in the middle, ${caught.map((flight) => `${flight.id.slice(7)} from the ${flight.from} in ${flight.seconds.toFixed(0)} s`).join(', ')}`);
  for (const flight of flights) if (!flight.from) console.log(`  FAILED ${flight.id}: never nearer than ${flight.nearest.toFixed(0)} m`);
  const byRope = balloonsByRope();
  console.log(`  and ${byRope.length} from a rope, whatever the hour: ${byRope.map((id) => id.slice(7)).join(', ')}`);
  if (caught.length < AFLOAT.length || !byRope.length) process.exitCode = 1;
}
if (what === 'leaps' || what === 'geared' || what === 'all') {
  const leaps = proveLeaps();
  console.log(`leaps: ${leaps.tried} tried, ${leaps.failed.length} failed, ${leaps.proven} pairs of top and door proven, from ${[...new Set(leaps.pairs.map(([top]) => top))].join(', ')}`);
  const won = leaps.quicker.filter((seconds) => seconds > 0);
  console.log(`  from the foot of the ladder the leap beats the road ${won.length} of ${leaps.quicker.length} times, by ${Math.round(won.reduce((sum, seconds) => sum + seconds, 0) / Math.max(1, won.length))} s on average`);
  console.log(`  from the leap to the door: ${[0, 0.25, 0.5, 0.75, 0.999].map((share) => leaps.flights[Math.floor(leaps.flights.length * share)].toFixed(0)).join(', ')} s (quickest, quarter, middle, three quarters, slowest)`);
  for (const note of leaps.failed.slice(0, 14)) console.log(`  ${note}`);
  if (leaps.failed.length) process.exitCode = 1;
  else if (!gearWorn.length) {
    const file = fileURLToPath(new URL('../game/src/routes/proven-leaps.json', import.meta.url));
    writeFileSync(file, `${JSON.stringify(leaps.pairs)}\n`);
  }
}
console.log(`${((Date.now() - started) / 1000).toFixed(1)} s`);
