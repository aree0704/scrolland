// Plays a while, closes the page, opens it again, presses CARRY ON and checks that nothing of the day was lost.
// node tools/come-back-tomorrow.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
const plain = await openBrowser({ width: 1280, height: 800 });
let wrong = 0;
const check = (words, isGood, detail = '') => {
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${words}${detail === '' ? '' : `: ${detail}`}`);
  if (!isGood) wrong++;
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const open = async () => {
  await browser.goto(`${server.url}/index.html`);
  await pause(400);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  await browser.evaluate('scrolland.day.stage.draw = () => {}');
};
const pressTheMainButton = async () => {
  const words = await browser.evaluate("(() => { const button = document.querySelector('.page button.main'); const { textContent } = button; button.click(); return textContent; })()");
  await pause(600);
  return words;
};
/** Does the sheet of a page lie wholly in the window? */
const fits = (n) => browser.evaluate(`(() => { const { top, bottom } = document.querySelectorAll('.page')[${n}].querySelector('.sheet').getBoundingClientRect(); return top >= 0 && bottom <= innerHeight && bottom > top; })()`);
/** What a player would miss if it were gone. */
const look = async () => JSON.parse(await browser.evaluate(`(() => { const { day } = scrolland; const { post, discovery, land, rider, name, options } = day.game;
  return JSON.stringify({ delivered: post.delivered, satchel: post.satchel, stamps: post.stamps, gear: post.gear, heard: discovery.heard, found: discovery.found, read: discovery.read, changes: Object.keys(land.changes).sort(), roads: [...day.printed].sort(), around: Math.round(rider.around), along: Math.round(rider.along), name, ways: options.filter((o) => o.open).map((o) => o.kind).sort(), need: options.find((o) => o.kind === 'leap')?.need }); })()`));

try {
  await open();
  check('a first day begins', (await pressTheMainButton()) === 'TAKE THE LETTERS');
  await browser.evaluate(`(() => { const { game } = scrolland.day; game.name = 'OLIVE';
    Object.assign(game.post, { delivered: ['forester', 'miller', 'rope-maker'], satchel: ['bridge-keeper', 'station-master'], inHand: 'bridge-keeper', stamps: 33, gear: ['spring', 'lantern'] });
    Object.assign(game.land.changes, { 'the-avenue': 1, 'canal-fills': 1, 'rope-crane-bridge': 1, 'west-bridge': 0.4 });
    Object.assign(game.discovery, { heard: ['boat'], found: ['tip-fox'], read: ['fox'] });
    Object.assign(game.rider, { around: 330, along: 240, height: 8 }); game.askAgain = 0; })()`);
  await pause(1200);
  const before = await look();
  await browser.evaluate("window.dispatchEvent(new Event('beforeunload'))");
  await open();
  check('the title page offers to carry on', (await pressTheMainButton()) === 'CARRY ON');
  await pause(1200);
  const after = await look();
  for (const name of ['delivered', 'satchel', 'stamps', 'gear', 'heard', 'found', 'read', 'changes', 'roads', 'name', 'ways', 'need']) {
    const [one, two] = [JSON.stringify(before[name]), JSON.stringify(after[name])];
    check(`${name} as it was`, one === two, one === two ? one : `${one} became ${two}`);
  }
  check('the rider stands where they stopped', Math.hypot(before.around - after.around, before.along - after.along) < 6, `${after.around}, ${after.along}`);
  check('the new roads are printed again', after.roads.includes('the-avenue') && after.roads.includes('west-bridge'), after.roads.join(' '));

  // the pause page by keyboard alone, and a new map asked for from it
  const press = async (code, words = code) => {
    const text = code === 'Enter' ? '\r' : undefined;
    const windowsVirtualKeyCode = { Enter: 13, Escape: 27, Tab: 9, Space: 32, ArrowLeft: 37 }[code] ?? 0;
    await browser.call('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', code, key: words, windowsVirtualKeyCode, text });
    await browser.call('Input.dispatchKeyEvent', { type: 'keyUp', code, key: words, windowsVirtualKeyCode });
    await pause(250);
  };
  const isPaused = () => browser.evaluate("!document.querySelectorAll('.page')[1].classList.contains('hidden') || !document.querySelectorAll('.page')[0].classList.contains('hidden')");
  await browser.evaluate('(() => { window.levels = []; const old = AudioParam.prototype.setTargetAtTime; AudioParam.prototype.setTargetAtTime = function (value, ...rest) { if (value < 1) levels.push(value); return old.call(this, value, ...rest); }; })()');
  await press('KeyW', 'w');
  await press('Escape');
  check('Escape pauses', await isPaused());
  for (const [width, height] of [[1280, 720], [1920, 1080], [1280, 800]]) {
    await browser.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await pause(200);
    check(`the pause page fits ${width}x${height}`, await fits(1));
  }
  await browser.evaluate('void (levels.length = 0)');
  await pause(300);
  check('the wind is still while the letters wait', await browser.evaluate('levels.length > 0 && levels.every((level) => level === 0)'));
  const inHand = await browser.evaluate('scrolland.day.game.post.inHand');
  await press('KeyQ', 'q');
  await press('KeyM', 'm');
  await press('Enter');
  await pause(300);
  check('Enter presses CARRY ON', !(await isPaused()));
  check('what was pressed in the pause is forgotten', (await browser.evaluate('scrolland.day.game.post.inHand')) === inHand && !(await browser.evaluate('scrolland.day.map.wanted')));
  await press('KeyM', 'm');
  check('M still opens the map', await browser.evaluate('scrolland.day.map.wanted'));
  await press('KeyM', 'm');
  await press('Escape');
  await browser.evaluate("(() => { const again = [...document.querySelectorAll('button')].find((button) => button.textContent === 'START A NEW MAP'); again.click(); setTimeout(() => again.click(), 50); })()");
  await pause(1500);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  check('a new map starts clean', (await pressTheMainButton()) === 'TAKE THE LETTERS');
  await pause(500);
  const fresh = await look();
  check('nothing is left of the old day', fresh.delivered.length === 0 && fresh.roads.length === 0 && fresh.stamps === 0 && fresh.name === 'HARE', JSON.stringify([fresh.delivered, fresh.roads, fresh.stamps, fresh.name]));
  check('no error in the console', browser.problems.length === 0, browser.problems.slice(0, 2).join(' | ').slice(0, 300));

  // the graphics card forgets the picture for a moment
  await browser.evaluate("(() => { scrolland.day.game.post.delivered = ['forester']; scrolland.isOld = true; const lose = document.getElementById('land').getContext('webgl2').getExtension('WEBGL_lose_context'); lose.loseContext(); setTimeout(() => lose.restoreContext(), 300); })()");
  await pause(1500);
  await browser.waitFor("window.scrolland && !scrolland.isOld && document.documentElement.dataset.ready === 'yes'", 60000);
  const pressNew = () => browser.evaluate("(() => { const all = [...document.querySelectorAll('.page')[0].querySelectorAll('button')]; const button = all.find((one) => !one.classList.contains('main')); button.click(); return `${button.textContent}|${document.querySelectorAll('.page')[0].classList.contains('hidden')}`; })()");
  const asked = await pressNew();
  check('NEW MAP asks before it wipes the kept day', /^SURE\?.*\|false$/.test(asked), asked);
  check('the title page fits', await fits(0));
  check('a lost picture opens again with the day kept', (await pressTheMainButton()) === 'CARRY ON');

  // another browser, one that cannot draw in three dimensions
  await plain.call('Page.addScriptToEvaluateOnNewDocument', { source: 'HTMLCanvasElement.prototype.getContext = ((old) => function (kind, ...rest) { return /webgl/.test(kind) ? null : old.call(this, kind, ...rest); })(HTMLCanvasElement.prototype.getContext);' });
  await plain.goto(`${server.url}/index.html`);
  await plain.waitFor("document.body.textContent.includes('THE MAP WILL NOT UNROLL')", 30000);
  check('without WebGL the page says why', await plain.evaluate("document.body.textContent.includes('WebGL 2')"));
} finally {
  await plain.close();
  await browser.close();
  server.close();
}
if (wrong) process.exitCode = 1;
