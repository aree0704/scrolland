// After each of the 24 deliveries the view must go to the change by itself, show its plate, and come back to the road.
// node tools/eyes-follow-the-change.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));

/** Runs in the page: hands in one letter at its door and watches the camera. how: 'stand', 'ride' or 'hold V'. */
const handIn = async (id, how) => {
  const [{ LETTERS }, { changeById }, { groundHeight }, { idle }] = await Promise.all(['letters/letter-list', 'letters/what-each-delivery-changes', 'world/ground', 'play/autopilot'].map((name) => import(`/src/${name}.js`)));
  const { day } = window.scrolland;
  const letter = LETTERS[id];
  day.begin(null);
  day.eyesFollow = true;
  const { game } = day;
  const { rider } = game;
  Object.assign(rider, { around: letter.around, along: letter.along, height: groundHeight(letter.around, letter.along), heading: 1, speed: 0, mode: how === 'stand' ? 'walk' : 'bike' });
  Object.assign(day.look, { yaw: 0, pitch: 0, asked: how === 'hold V' });
  day.camera.settle(rider, day.look, game.walls);
  game.land.changes[letter.change] = 1;
  day.tell({ kind: 'delivered', letter, stamps: 3, better: null, change: changeById[letter.change], fresh: [] });
  const controls = () => ({ ...idle(), push: how === 'stand' ? 0 : 0.6 });
  let [best, plate] = [9, false];
  for (let t = 0; t < 4.6; t += 0.05) {
    day.play(controls(), 0.05);
    if (Math.round(t * 20) % 16 !== 15) continue;
    day.show(0.016);
    const seen = game.changedPlace && day.camera.view(game.changedPlace, 4);
    if (seen?.ahead) best = Math.min(best, seen.middle);
    plate ||= !day.page.changed.plate.hidden && getComputedStyle(day.page.changed.plate).display !== 'none' && day.page.changed.plate.offsetWidth > 0;
  }
  day.look.asked = false;
  for (let t = 0; t < 2.2; t += 0.05) day.play(controls(), 0.05);
  const back = Math.abs(Math.atan2(Math.sin(day.camera.frame.yaw - rider.heading), Math.cos(day.camera.frame.yaw - rider.heading)));
  return JSON.stringify({ best: Number(best.toFixed(2)), plate, back: Number(back.toFixed(2)) });
};

const server = await serveFolder(join(here, 'game'));
const jobs = Object.values(LETTERS).flatMap(({ id }, n) => [[id, 'stand'], ...(n % 3 === 0 ? [[id, 'hold V'], [id, 'ride']] : [])]);
let wrong = 0;
const count = { stand: 0, 'hold V': 0, ride: 0 };
await Promise.all([0, 1, 2].map(async (lane) => {
  const browser = await openBrowser({ width: 640, height: 400 });
  try {
    await browser.goto(`${server.url}/index.html?shot=anywhere&a=10&l=60`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 45000);
    for (const [id, how] of jobs.filter((_, i) => i % 3 === lane)) {
      const said = JSON.parse(await browser.evaluate(`(${handIn})('${id}', '${how}')`));
      // who rides on is left alone; who stands or asks sees the place in the middle part of the picture
      const isGood = how === 'ride' ? said.back < 0.2 : said.best < 0.45 && said.plate && said.back < 0.2;
      if (isGood) count[how]++;
      else {
        wrong++;
        console.log(`FAIL ${id}, ${how}: ${JSON.stringify(said)}`);
      }
    }
    for (const line of browser.problems.splice(0, 4)) console.log(`  problem: ${line.slice(0, 500)}`);
  } finally {
    await browser.close();
  }
}));
await server.close?.();
console.log(`${jobs.length - wrong} of ${jobs.length} deliveries seen as they should be: ${JSON.stringify(count)}`);
process.exitCode = wrong ? 1 : 0;
