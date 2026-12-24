// Plays the real rules without drawing and proves two promises: every letter can be delivered by road, in an order the
// game allows, and every leap that is offered really comes down on the other side. Writes game/src/routes/proven.js.
// node tools/prove.mjs [roads|leaps|all]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { roomOfHouse } from '../game/src/districts/house-room.js';
import { placeHouses } from '../game/src/districts/place-houses.js';
import { LANDMARKS, topHeight } from '../game/src/landmarks/landmark-list.js';
import { LETTER_COUNT, LETTERS } from '../game/src/letters/letter-list.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { flyTo, goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { heightNeededWithLetters } from '../game/src/rules/a-full-satchel-is-heavier.js';
import { isDoorOpen } from '../game/src/rules/the-lamp-carries-the-day-along.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';

const what = process.argv[2] ?? 'all';
const houses = placeHouses();
const roomOf = roomOfHouse;
const STEP = 1 / 30;
const flat = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/** Rides the whole round of letters by road alone. */
function proveRoads() {
  const game = newGame({ houses, roomOf });
  let seconds = 0;
  let setBacks = 0;
  const notes = [];
  while (game.post.delivered.length < LETTER_COUNT && seconds < 9000) {
    let limit = 0;
    const id = game.post.inHand;
    if (!id) {
      notes.push(`no letter in hand after ${game.post.delivered.length}`);
      break;
    }
    const letter = LETTERS[id];
    game.choice = 'road';
    while (game.post.inHand === id && !game.post.delivered.includes(id) && limit < 420) {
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
    if (!game.post.delivered.includes(id)) {
      notes.push(`FAILED ${id}: ${Math.round(flat(game.rider, letter))} m away at ${Math.round(game.rider.around)},${Math.round(game.rider.along)} mode ${game.rider.mode}`);
      break;
    }
  }
  return { delivered: game.post.delivered.length, minutes: Math.round(game.time / 60), setBacks, notes, metres: Math.round(game.counts.metres), stamps: game.post.stamps };
}

/** Leaps from every top that is high enough towards every address on the far side, with every load. */
function proveLeaps() {
  const pairs = [];
  let tried = 0;
  const failed = [];
  for (const mark of LANDMARKS) {
    for (const letter of Object.values(LETTERS)) {
      if (Math.abs(wayRound(mark.top[0], letter.around)) < 300) continue;
      if (Math.abs(mark.top[1] - letter.along) > 520) continue;
      let good = 0;
      let offered = 0;
      for (const load of [1, 3, 6]) {
        if (topHeight(mark) < heightNeededWithLetters(load)) continue;
        offered++;
        tried++;
        const result = leapFrom(mark, letter, load);
        if (result.landed) good++;
        else failed.push(`${mark.id}>${letter.id} with ${load}: ${result.why}`);
      }
      if (offered && good === offered) pairs.push([mark.id, letter.id]);
    }
  }
  return { tried, proven: pairs.length, pairs, failed };
}

function leapFrom(mark, letter, load) {
  const game = newGame({});
  game.post.satchel = Object.keys(LETTERS).filter((id) => id !== letter.id).slice(0, load);
  game.post.inHand = null;
  const { rider } = game;
  Object.assign(rider, { around: mark.top[0], along: mark.top[1] - 2, height: topHeight(mark), mode: 'bike', spring: 1, speed: 0, heading: letter.along > mark.top[1] ? 0 : Math.PI });
  for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, STEP);
  let crossed = false;
  for (let t = 0; t < 130; t += STEP) {
    stepTheGame(game, rider.mode === 'air' ? flyTo(rider, letter) : idle(), STEP);
    if (Math.abs(wayRound(mark.top[0], rider.around)) > 320) crossed = true;
    const down = game.events.splice(0).find((event) => event.kind === 'landed' || event.kind === 'set-back');
    if (!down) continue;
    const away = Math.round(flat(rider, letter));
    if (!crossed) return { landed: false, why: `fell back after ${t.toFixed(0)} s` };
    if (down.kind === 'landed' && down.manner === 'tumble') return { landed: false, why: `tumbled ${down.drop.toFixed(1)} m/s` };
    return { landed: away < 160, why: `came down ${away} m off` };
  }
  return { landed: false, why: `still up at height ${rider.height.toFixed(0)}, ${rider.airSpeed.toFixed(0)} m/s` };
}

const started = Date.now();
if (what !== 'leaps') {
  const roads = proveRoads();
  console.log(`roads: ${roads.delivered} of ${LETTER_COUNT} letters delivered in ${roads.minutes} min of play, ${roads.metres} m, ${roads.setBacks} set-backs, ${roads.stamps} stamps`);
  for (const note of roads.notes.slice(0, 12)) console.log(`  ${note}`);
  if (roads.delivered < LETTER_COUNT) process.exitCode = 1;
}
if (what !== 'roads') {
  const leaps = proveLeaps();
  console.log(`leaps: ${leaps.tried} tried, ${leaps.failed.length} failed, ${leaps.proven} pairs of top and door proven`);
  for (const note of leaps.failed.slice(0, 14)) console.log(`  ${note}`);
  if (leaps.failed.length) process.exitCode = 1;
  else {
    const file = fileURLToPath(new URL('../game/src/routes/proven-leaps.json', import.meta.url));
    writeFileSync(file, `${JSON.stringify(leaps.pairs)}\n`);
  }
}
console.log(`${((Date.now() - started) / 1000).toFixed(1)} s`);
