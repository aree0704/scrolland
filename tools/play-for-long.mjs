// Does a long day stay light? Rides letter after letter in the real page, drawing now and then, and watches what piles up:
// geometries, textures, page elements and script memory; and measures the slowest single step. node tools/play-for-long.mjs [rounds]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const rounds = Number(process.argv[2] ?? 6);
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 640, height: 400 });
let wrong = 0;
const check = (good, words) => {
  console.log(`${good ? 'ok  ' : 'FAIL'} ${words}`);
  if (!good) wrong++;
};
try {
  await browser.goto(`${server.url}/index.html?shot=anywhere&a=12&l=52`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  await browser.evaluate(`(async () => {
    const { rideTheRoute, goStraightTo, idle } = await import('./src/play/autopilot.js');
    const { LETTERS } = await import('./src/letters/letter-list.js');
    const { day } = scrolland;
    window.slowest = [];
    window.weigh = () => {
      const { memory } = day.stage.renderer.info;
      return { geometries: memory.geometries, textures: memory.textures, elements: document.querySelectorAll('*').length, megabytes: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), delivered: day.game.post.delivered.length };
    };
    // two minutes of play in each round, one picture every two seconds, the map opened and shut once
    window.playOn = () => {
      for (let n = 0; n < 60 * 120; n++) {
        const { game } = day;
        const letter = LETTERS[game.post.inHand];
        const away = letter ? day.distanceTo(letter) : 0;
        const controls = !letter ? idle() : away < 30 ? goStraightTo(game.rider, letter, 5) : rideTheRoute(game.rider, game.line?.points ?? [], true);
        if (n === 3000) day.map.wanted = true;
        if (n === 3200) day.map.wanted = false;
        if (n === 5000) controls.nextLetter = true;
        const before = performance.now();
        day.play(controls, 1 / 60);
        window.slowest.push(performance.now() - before);
        if (n % 120 === 0) day.show(1 / 60);
      }
      return JSON.stringify(window.weigh());
    };
  })()`);
  const weights = [];
  for (let n = 0; n < rounds; n++) weights.push(JSON.parse(await browser.evaluate('window.playOn()')));
  const [first, last] = [weights[1], weights.at(-1)];
  console.log(weights.map((one) => Object.values(one).join('/')).join('  '), '(geometries/textures/elements/MB/letters)');
  check(last.geometries - first.geometries < 40, `geometries: ${first.geometries} then ${last.geometries}`);
  check(last.textures - first.textures < 6, `textures: ${first.textures} then ${last.textures}`);
  check(last.elements - first.elements < 60, `page elements: ${first.elements} then ${last.elements}`);
  check(last.megabytes < first.megabytes + 60, `script memory: ${first.megabytes} MB then ${last.megabytes} MB`);
  const [most, late] = JSON.parse(await browser.evaluate('(() => { const all = window.slowest.sort((a, b) => b - a); return JSON.stringify([all[0], all[Math.floor(all.length / 1000)]]); })()'));
  check(late < 8, `one step in a thousand takes longer than ${late.toFixed(1)} ms, the slowest ${most.toFixed(0)} ms`);
  check(last.delivered > first.delivered, `letters go on being delivered: ${last.delivered}`);
  check(!browser.problems.length, `no error in the console ${browser.problems.slice(0, 2).join(' | ')}`);
} finally {
  await browser.close();
  server.close();
}
if (wrong) process.exitCode = 1;
