// Plays inside a frame of another page, under a sub-path, in a browser that keeps nothing, sounds nothing and will not lend
// the mouse: the game must still open, ride, pause and go on. Then the same with the graphics card taken away and given back.
// node tools/bare-browser.mjs
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const failures = [];
const check = (words, isGood, detail = '') => {
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${words}${detail === '' ? '' : `: ${detail}`}`);
  if (!isGood) failures.push(words);
};

/** What a strict page takes away before the game's first line runs. */
const TAKE_AWAY = `
  Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no storage here', 'SecurityError'); } });
  delete window.AudioContext; delete window.webkitAudioContext;
  window.AudioContext = undefined;
  HTMLElement.prototype.requestPointerLock = function () { throw new DOMException('not allowed', 'NotAllowedError'); };
  Element.prototype.requestPointerLock = HTMLElement.prototype.requestPointerLock;
`;

const server = await serveFolder(here);
const browser = await openBrowser({ width: 1280, height: 800 });
const inFrame = (code) => browser.evaluate(`(() => { const inside = document.querySelector('iframe').contentWindow; return inside.eval(${JSON.stringify(code)}); })()`);
const waitInFrame = async (code, ms) => {
  const started = Date.now();
  while (Date.now() - started < ms) {
    if (await inFrame(code).catch(() => false)) return true;
    await pause(150);
  }
  return false;
};
const press = async (code, ms) => {
  const event = { code, key: code, windowsVirtualKeyCode: code === 'Escape' ? 27 : code.charCodeAt(code.length - 1) };
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', ...event });
  await pause(ms);
  await browser.call('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
};
const click = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await browser.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
};

try {
  await browser.call('Page.addScriptToEvaluateOnNewDocument', { source: TAKE_AWAY });
  await browser.goto(`${server.url}/shots.json`);
  await pause(400);
  await browser.evaluate(`document.body.innerHTML = '<iframe src="/game/index.html" style="position:fixed;left:40px;top:60px;width:1100px;height:660px;border:0"></iframe>'`);
  check('it opens in a frame, without storage, sound or a lent mouse', await waitInFrame("document.documentElement.dataset.ready === 'yes'", 60000));
  await inFrame('scrolland.day.stage.draw = () => {}');
  const start = await inFrame("(() => { const box = document.querySelector('.page button').getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; })()");
  await click(40 + start[0], 60 + start[1]);
  await pause(400);
  await click(40 + 550, 60 + 300);
  await press('KeyW', 2500);
  const speed = await inFrame('scrolland.day.game.rider.speed');
  check('W pedals after one click', speed > 4, `${speed.toFixed(1)} m/s`);
  await press('Escape', 60);
  await pause(300);
  check('Escape pauses', await inFrame("document.querySelectorAll('.page button').length > 0"));
  const before = await inFrame('scrolland.day.game.time');
  await inFrame("[...document.querySelectorAll('.page button')].find((button) => button.textContent === 'CARRY ON').click()");
  await pause(1200);
  check('and it goes on', (await inFrame('scrolland.day.game.time')) > before + 0.5);
  check('no error in the console', browser.problems.length === 0, browser.problems.slice(0, 3).join(' | '));

  // the graphics card forgets everything: the page opens again by itself
  await inFrame("window.isTheOldPage = true; window.card = scrolland.day.stage.renderer.getContext().getExtension('WEBGL_lose_context'); card.loseContext()");
  await pause(1500);
  check('the day goes on while the picture is lost', await inFrame('scrolland.day.game.time > 0'));
  await inFrame('card.restoreContext()');
  check('given back, the land opens again', await waitInFrame("!window.isTheOldPage && document.documentElement.dataset.ready === 'yes'", 60000));
} catch (error) {
  check('the game stood it', false, error.message);
} finally {
  await browser.close();
  server.close();
}
process.exit(failures.length ? 1 : 0);
