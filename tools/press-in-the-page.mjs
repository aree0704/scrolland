// Random real keys, mouse, wheel, window sizes and page buttons in the real page for a minute: nothing may throw, the game
// must still answer afterwards, and the page must never hold a number that is none. node tools/press-in-the-page.mjs [seconds] [seed]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seededRandom } from '../game/src/world/seeded-random.js';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const seconds = Number(process.argv[2] ?? 60);
const random = seededRandom(Number(process.argv[3] ?? 5));
const pick = (list) => list[Math.floor(random() * list.length)];
const NUMBERS = { Space: 32, Escape: 27, Tab: 9, Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ShiftLeft: 16 };
const BUTTONS = ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space', 'Space', 'KeyE', 'KeyE', 'KeyF', 'KeyQ', 'KeyM', 'KeyR', 'KeyV', 'Escape', 'KeyP', 'Tab', 'Enter', 'ShiftLeft', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'KeyZ'];
const SIZES = [[1280, 800], [1920, 1080], [1280, 720], [900, 900], [2560, 1080], [640, 400]];
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
const count = { keys: 0, drags: 0, sizes: 0, buttons: 0, 'new maps': 0 };
let wrong = 0;
const check = (good, words) => {
  console.log(`${good ? 'ok  ' : 'FAIL'} ${words}`);
  if (!good) wrong++;
};
const key = (type, code) => browser.call('Input.dispatchKeyEvent', { type, code, key: code, windowsVirtualKeyCode: NUMBERS[code] ?? code.charCodeAt(code.length - 1) });
const mouse = (type, x, y, more = {}) => browser.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more });
/** Opens the page as a player does; the pictures themselves are left out, for they are slow here. */
const begin = async () => {
  await browser.waitFor("document.documentElement.dataset.ready === 'yes' && !!document.querySelector('.page button')", 60000);
  await browser.evaluate("scrolland.day.stage.draw = () => {}; document.querySelector('.page button').click()");
};
/** If the page does not answer for half a minute, halts its script and says where it was. */
let answered = Date.now();
let doing = 'opening the page';
await browser.call('Debugger.enable');
browser.on('Debugger.paused', ({ callFrames }) => {
  console.log(callFrames.slice(0, 9).map((one) => `    ${one.functionName || '(nameless)'} ${one.url.split('/').at(-1)}:${one.location.lineNumber + 1}`).join('\n'));
});
const guard = setInterval(async () => {
  if (Date.now() - answered < 30000) return;
  clearInterval(guard);
  console.log(`FAIL no answer for half a minute while ${doing}; ${JSON.stringify(count)}`);
  await Promise.race([browser.call('Debugger.pause'), pause(5000)]);
  await pause(3000);
  process.exitCode = 1;
  await browser.close();
  server.close();
  process.exit();
}, 1000);
try {
  await browser.goto(`${server.url}/index.html`);
  await begin();
  const held = new Set();
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    const what = random();
    answered = Date.now();
    doing = what < 0.8 ? 'a key was pressed' : what < 0.9 ? 'the mouse was drawn' : what < 0.93 ? 'the window changed its size' : 'a button of the page was pressed';
    if (what < 0.8) {
      const code = pick(BUTTONS);
      if (held.has(code)) { await key('keyUp', code); held.delete(code); } else { await key('keyDown', code); held.add(code); }
      count.keys++;
    } else if (what < 0.9) {
      const [x, y] = [300 + random() * 300, 200 + random() * 200];
      await mouse('mousePressed', x, y);
      await mouse('mouseMoved', x + random() * 200 - 100, y + random() * 160 - 80, { buttons: 1 });
      await mouse('mouseReleased', x, y);
      await mouse('mouseWheel', x, y, { deltaX: 0, deltaY: random() * 800 - 400 });
      count.drags++;
    } else if (what < 0.93) {
      const [width, height] = pick(SIZES);
      await browser.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      count.sizes++;
    } else {
      // any button or slider of an open page; a new map loads the page again
      const answer = await browser.evaluate(`(() => {
        const shown = [...document.querySelectorAll('.page button, .page input')].filter((one) => one.offsetParent);
        const one = shown[${Math.floor(random() * 1000)} % (shown.length || 1)];
        if (!one) return '';
        if (one.type === 'range') { one.value = Number(one.min) + ${random()} * (one.max - one.min); one.dispatchEvent(new Event('input', { bubbles: true })); one.dispatchEvent(new Event('change', { bubbles: true })); return 'slider'; }
        const words = one.textContent;
        // the next page will not know this mark
        window.isOld = /^SURE/.test(words);
        setTimeout(() => one.click(), 0);
        return words || 'box';
      })()`);
      if (answer) count.buttons++;
      if (/^SURE/.test(answer)) {
        count['new maps']++;
        await browser.waitFor('!window.isOld', 20000);
        await begin();
      }
    }
    await pause(20 + random() * 120);
    if (random() < 0.05) {
      const state = await browser.evaluate('(() => { const { rider } = scrolland.day.game; return [rider.around, rider.along, rider.height, rider.heading].every(Number.isFinite) && !/NaN|undefined|Infinity/.test(document.body.innerText); })()');
      if (!state) { check(false, 'a number that is none'); break; }
    }
  }
  answered = Date.now();
  doing = 'the buttons were let go';
  for (const code of held) await key('keyUp', code);
  // afterwards: every page shut, the map rolled up, and W still pedals or walks
  await browser.evaluate("(() => { const page = [...document.querySelectorAll('.page button')].find((one) => one.offsetParent && /CARRY ON/.test(one.textContent)); page?.click(); scrolland.day.map.wanted = false; })()");
  await pause(3000);
  const before = JSON.parse(await browser.evaluate('JSON.stringify([scrolland.day.game.time, scrolland.day.game.counts.metres, scrolland.day.game.rider.mode])'));
  await key('keyDown', 'KeyW');
  await pause(3000);
  await key('keyUp', 'KeyW');
  const after = JSON.parse(await browser.evaluate('JSON.stringify([scrolland.day.game.time, scrolland.day.game.counts.metres, scrolland.day.game.rider.mode])'));
  console.log(Object.entries(count).map(([name, value]) => `${name} ${value}`).join(', '));
  check(after[0] > before[0] + 1, `the clock goes on: ${before[0].toFixed(1)} then ${after[0].toFixed(1)}`);
  check(after[1] > before[1] || !['bike', 'walk'].includes(after[2]), `W still moves you, by ${after[2]}`);
  check(!browser.problems.length, `no error in the console ${browser.problems.slice(0, 3).join(' | ').slice(0, 600)}`);
} finally {
  clearInterval(guard);
  await browser.close();
  server.close();
}
if (wrong) process.exitCode = 1;
