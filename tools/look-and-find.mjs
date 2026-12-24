// Can everything hidden on the ground be had? Walks from the nearest road to each of the finds (prove.mjs catches the
// balloons), and looks for the places on the roads
// from which each wood can be read by holding V. node tools/look-and-find.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FINDS, ON_THE_GROUND } from '../game/src/discovery/find-list.js';
import { idle } from '../game/src/play/autopilot.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { nearestRoadPlace } from '../game/src/play/use-what-is-here.js';
import { FIGURES } from '../game/src/discovery/overhead-figures.js';
import { LANDMARKS } from '../game/src/landmarks/landmark-list.js';
import { newGame, whatToSave } from '../game/src/play/new-game.js';
import { wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';
import { houses, plants } from './the-whole-land.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const STEP = 1 / 60;
let wrong = 0;

/** On foot, straight at it; a wall is walked round. */
function walkTo(find) {
  const game = newGame({ houses, plants });
  const { rider } = game;
  Object.assign(rider, { around: find.around, along: find.along });
  Object.assign(rider, nearestRoadPlace(game), { mode: 'walk' });
  const from = Math.hypot(wayRound(rider.around, find.around), find.along - rider.along);
  let setBacks = 0;
  let aside = 0;
  for (let t = 0; t < 150; t += STEP) {
    const way = Math.atan2(wayRound(rider.around, find.around), find.along - rider.along);
    if (rider.wedged > 0.4) aside = t + 2;
    if (rider.mode === 'bike') rider.mode = 'walk';
    stepTheGame(game, { ...idle(), push: 1, look: t < aside ? way + 1.2 : way }, STEP);
    for (const event of game.events.splice(0)) {
      if (event.kind === 'set-back') setBacks++;
      if (event.kind === 'find' && event.find.id === find.id) return { from, seconds: t, setBacks };
    }
  }
  return { from, seconds: 0, setBacks };
}

const missed = [];
let longest = 0;
for (const find of ON_THE_GROUND) {
  const { from, seconds, setBacks } = walkTo(find);
  if (seconds) longest = Math.max(longest, seconds);
  else missed.push(`${find.id} at ${find.around.toFixed(0)},${find.along.toFixed(0)}, ${from.toFixed(0)} m from a road, ${setBacks} set back`);
}
wrong += missed.length;
console.log(`${missed.length ? 'FAIL' : 'ok  '} ${ON_THE_GROUND.length - missed.length} of ${ON_THE_GROUND.length} hidden things are reached on foot from the nearest road, the longest walk ${longest.toFixed(0)} s`);
for (const words of missed) console.log(`  ${words}`);

// the last thing noticed prints the stamp, once and never again
{
  const game = newGame({ houses, plants });
  const last = FINDS.at(-1);
  Object.assign(game.discovery, { read: FIGURES.map(({ id }) => id), climbed: LANDMARKS.map(({ id }) => id), found: FINDS.slice(0, -1).map(({ id }) => id) });
  let printed = 0;
  const play = (seconds) => {
    for (let t = 0; t < seconds; t += STEP) {
      stepTheGame(game, idle(), STEP);
      printed += game.events.splice(0).filter(({ kind }) => kind === 'printed').length;
    }
  };
  play(1);
  const early = printed;
  Object.assign(game.rider, { around: last.around, along: last.along });
  play(6);
  const again = newGame({ houses, plants, saved: JSON.parse(JSON.stringify(whatToSave(game))) });
  for (let t = 0; t < 1; t += STEP) stepTheGame(again, idle(), STEP);
  const twice = again.events.some(({ kind }) => kind === 'printed');
  const isGood = early === 0 && printed === 1 && !twice && game.land.changes['own-stamp'] === 1 && again.land.changes['own-stamp'] === 1;
  if (!isGood) wrong++;
  console.log(`${isGood ? 'ok  ' : 'FAIL'} whoever has noticed everything is printed on the land: ${early} times too early, ${printed} time then, ${twice ? 'and again' : 'not again'} on the next day`);
}

const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const seen = JSON.parse(await browser.evaluate(`(async () => {
    const { FIGURES } = await import('./src/discovery/overhead-figures.js');
    const { readTheFigures } = await import('./src/rules/figures-only-seen-from-overhead.js');
    const { ROAD_LINES } = await import('./src/roads/road-curves.js');
    const { RADIUS, wayRound } = await import('./src/rules/the-map-is-the-world-unrolled.js');
    const { groundHeight } = await import('./src/world/ground.js');
    const { day } = scrolland;
    const { rider } = day.game;
    const away = (from, place) => Math.hypot(2 * RADIUS * Math.sin(Math.abs(wayRound(from.around, place.around)) / RADIUS / 2), from.along - place.along);
    const counts = Object.fromEntries(FIGURES.map((figure) => [figure.id, 0]));
    let places = 0;
    for (const road of ROAD_LINES) if (!road.needs) for (let n = 0; n < road.line.length - 1; n += 5) for (const back of [0, Math.PI]) {
      const [a, along] = road.line[n];
      const around = ((a % 1280) + 1280) % 1280;
      const heading = Math.atan2(road.line[n + 1][0] - a, road.line[n + 1][1] - along) + back;
      Object.assign(rider, { around, along, height: groundHeight(around, along), heading, mode: 'bike', speed: 0 });
      const look = { yaw: 0, pitch: 0.82, turned: 0 };
      day.camera.settle(rider, look);
      day.camera.place(rider, 0, 0);
      places++;
      for (const figure of FIGURES) {
        const discovery = { read: [], gaze: 0, gazeAt: null };
        for (let k = 0; k < 6; k++) if (readTheFigures(discovery, [figure], rider, (place) => day.camera.view(place), away, 0.5, 0.82)) { counts[figure.id]++; break; }
      }
    }
    return JSON.stringify({ counts, places });
  })()`));
  const few = Object.entries(seen.counts).filter(([, count]) => count < 12);
  wrong += few.length;
  console.log(`${few.length ? 'FAIL' : 'ok  '} places on the roads, of ${seen.places}, from which each wood is read: ${Object.entries(seen.counts).map(([id, count]) => `${id} ${count}`).join(', ')}`);
  if (browser.problems.length) console.log(browser.problems.slice(0, 3).join('\n'));
} finally {
  await browser.close();
  server.close();
}
if (wrong) process.exitCode = 1;
