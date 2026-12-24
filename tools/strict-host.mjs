// Plays on a host that allows nothing but the game's own files: no other origin, no eval, no data scripts, no lent powers.
// node tools/strict-host.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const POLICY = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
let wrong = 0;
const check = (words, isGood, detail = '') => {
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${words}${detail === '' ? '' : `: ${detail}`}`);
  if (!isGood) wrong++;
};

const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'), {
  'content-security-policy': POLICY, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'permissions-policy': 'keyboard-map=(), camera=(), microphone=(), geolocation=()',
});
const browser = await openBrowser({ width: 1280, height: 800 });
try {
  await browser.call('Page.addScriptToEvaluateOnNewDocument', { source: "window.refused = []; document.addEventListener('securitypolicyviolation', (event) => refused.push(`${event.violatedDirective} ${event.blockedURI}`));" });
  await browser.goto(`${server.url}/index.html`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  // the title page has drawn its pictures; without a graphics card more of them would only take time from the ride
  await browser.evaluate('scrolland.day.stage.draw = () => {}');
  await pause(1500);
  await browser.evaluate("document.querySelector('.page button.main').click()");
  await browser.call('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
  await pause(3500);
  const speed = await browser.evaluate('scrolland.day.game.rider.speed');
  check('it opens and W pedals', speed > 3, `${speed.toFixed(1)} m/s`);
  const fonts = await browser.evaluate("[...document.fonts].filter((face) => face.status === 'loaded').length");
  check('all three typefaces are its own', fonts === 3, `${fonts} loaded`);
  const from = JSON.parse(await browser.evaluate("JSON.stringify([...new Set(performance.getEntriesByType('resource').map((entry) => new URL(entry.name).origin))])"));
  check('nothing came from anywhere else', from.length === 1 && from[0] === server.url, `${from.length} origin`);
  const refused = JSON.parse(await browser.evaluate('JSON.stringify(refused)'));
  check('the host had nothing to refuse', refused.length === 0, refused.slice(0, 4).join(' | '));
  check('no error in the console', browser.problems.length === 0, browser.problems.slice(0, 2).join(' | ').slice(0, 300));
  check('no missing file', server.missing.length === 0, server.missing.join(' '));
} finally {
  await browser.close();
  server.close();
}
process.exit(wrong ? 1 : 0);
