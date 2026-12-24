// Reads everything the page says during a whole day of play, and complains about lines that blink or that never stop.
// node tools/read-the-prompts.mjs [letters]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const letters = Number(process.argv[2]) || 27;
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 640, height: 400 });

/** Runs in the page: rides from door to door and writes down each line under the picture with its beginning and its end. */
const readAlong = async (letters) => {
  const { goStraightTo, idle, rideTheRoute } = await import('./src/play/autopilot.js');
  const { LETTERS } = await import('./src/letters/letter-list.js');
  const { isDoorOpen } = await import('./src/rules/the-lamp-carries-the-day-along.js');
  const { wayRound } = await import('./src/rules/the-map-is-the-world-unrolled.js');
  const { day } = window.scrolland;
  day.begin(null);
  day.stage.draw = () => {};
  const { game } = day;
  const { news } = day.page;
  const STEP = 1 / 20;
  // somebody who only looks at the page for a minute must still be told how to begin
  for (let waited = 0; waited < 60; waited += STEP) {
    day.play(idle(), STEP);
    day.show(STEP);
  }
  const afterAMinute = news.prompt.classList.contains('hidden') ? '' : `${news.button.textContent} ${news.what.textContent}`;
  const lines = [];
  let line = null;
  let t = 0;
  for (; t < 3000 && game.post.delivered.length < letters; t += STEP) {
    const { rider, post } = game;
    // with the last letter delivered there is a moment without any, until everyone has written back
    const door = LETTERS[post.inHand] ?? rider;
    const away = Math.hypot(wayRound(rider.around, door.around), door.along - rider.along);
    let wish = away < 34 ? goStraightTo(rider, door, 5) : rideTheRoute(rider, game.route?.points?.length ? game.route.points : [[door.around, door.along, 0]]);
    if (away < 6 && !isDoorOpen(door.hours, game.lamp.along, door.along)) wish = { ...idle(), push: rider.speed > 0.5 ? -1 : 0, use: game.near?.kind === 'wait' && !game.waiting && rider.speed < 1 };
    day.play(wish, STEP);
    day.show(STEP);
    const isShown = !news.prompt.classList.contains('hidden');
    // a number that counts on does not make another line of it
    const words = isShown ? `${news.button.textContent} ${news.what.textContent}`.trim().replace(/\d+/g, 'N') : '';
    if (words === line?.words) line.end = t;
    else {
      line = { words, begin: t, end: t };
      lines.push(line);
    }
  }
  return { lines, afterAMinute, minutes: t / 60, delivered: game.post.delivered.length };
};

try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const { lines, afterAMinute, minutes, delivered } = await browser.evaluate(`(${readAlong})(${letters})`);
  const said = new Map();
  const blinks = [];
  lines.forEach((line, n) => {
    const { words, begin, end } = line;
    if (!words) return;
    const one = said.get(words) ?? { times: 0, seconds: 0, longest: 0 };
    one.times++;
    one.seconds += end - begin;
    one.longest = Math.max(one.longest, end - begin);
    said.set(words, one);
    // gone for less than half a second and back again
    const [gap, before] = [lines[n - 1], lines[n - 2]];
    if (gap && before?.words === words && gap.end - gap.begin < 0.5) blinks.push(`${words} at ${begin.toFixed(0)} s${gap.words ? `, between: ${gap.words}` : ''}`);
  });
  const all = [...said].sort((a, b) => b[1].seconds - a[1].seconds);
  const nags = all.filter(([, one]) => one.longest > 45);
  const isToldHow = /PEDAL|WALK/.test(afterAMinute);
  console.log(`${isToldHow ? 'ok  ' : 'FAIL'} after a minute without touching anything it says: ${afterAMinute || 'nothing'}`);
  const isGood = isToldHow && blinks.length <= 6 && !nags.length && delivered >= letters;
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${delivered} letters in ${minutes.toFixed(0)} min: ${all.length} different lines, ${blinks.length} blink, ${nags.length} stay for longer than three quarters of a minute`);
  for (const blink of blinks.slice(0, 12)) console.log(`  blinks: ${blink}`);
  for (const [words, { times, seconds, longest }] of all.slice(0, 30)) console.log(`  ${String(times).padStart(3)} times, ${seconds.toFixed(0)} s in all, ${longest.toFixed(0)} s at most: ${words}`);
  if (!isGood || browser.problems.length) process.exitCode = 1;
  for (const line of browser.problems.slice(0, 3)) console.log(`  problem: ${line.slice(0, 300)}`);
} finally {
  await browser.close();
  server.close();
}
