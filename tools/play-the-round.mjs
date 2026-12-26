// Plays the whole round of letters inside the real page, with page, people and changes running, and looks at the last one.
// node tools/play-the-round.mjs [letters] [out picture name]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const [letters = '99', name = 'round'] = process.argv.slice(2);
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
let failed = false;
try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const started = Date.now();
  const end = await browser.evaluate(`(() => {
    const { day } = scrolland; const draw = day.stage.draw; day.stage.draw = () => {};
    const seen = {}; day.listeners.push((event) => { seen[event.kind] = (seen[event.kind] ?? 0) + 1; });
    let shows = 0; const play = day.play.bind(day); day.play = (controls, seconds) => { play(controls, seconds); if (++shows % 90 === 0) day.show(1 / 60); };
    scrolland.restage('round', { letters: ${Number(letters)} });
    const { game } = day; Object.assign(game.rider, { around: 12, along: 42, height: 5, heading: 0, speed: 0, speedAround: 0, speedAlong: 0 });
    game.lamp.along = 500; Object.assign(day.look, { yaw: 0, pitch: 0.98 }); day.camera.settle(game.rider, day.look);
    day.stage.draw = draw; day.show(1 / 60);
    const clocks = Object.values(game.post.clocks);
    return { quickerThanTheRoad: clocks.filter((c) => c.spent < c.par).length, share: +(clocks.reduce((s, c) => s + c.spent, 0) / clocks.reduce((s, c) => s + c.par, 0)).toFixed(2), delivered: game.post.delivered.length, tooLate: game.post.refused, byGoose: game.post.byGoose, headline: day.page.news.title.textContent, isDone: game.post.answersWritten !== undefined, minutes: Math.round(game.time / 60), changes: Object.values(game.land.changes).filter((c) => c === 1).length, seen };
  })()`);
  console.log(JSON.stringify(end));
  console.log(`${((Date.now() - started) / 1000).toFixed(0)} s`);
  failed = end.delivered < Number(letters) && !end.isDone;
  writeFileSync(join(here, '.work/shots', `${name}.jpg`), await browser.picture({ quality: 82 }));
} finally {
  for (const line of browser.problems.slice(0, 6)) console.log(`  problem: ${line.slice(0, 500)}`);
  if (browser.problems.length || server.missing.length) failed = true;
  await browser.close();
  server.close();
}
console.log(failed ? 'FAIL' : 'PASS');
if (failed) process.exitCode = 1;
