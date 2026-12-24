// Looks for the things that make a picture stand still for a moment in the middle of play: shaders that are put together only
// when something first comes into view, and large pictures or shapes sent to the graphics card again.
// node tools/no-hitches.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const WATCH = `
  window.sent = { programs: 0, bytes: 0, largest: '' };
  const size = (data) => data?.byteLength ?? (typeof data === 'number' ? data : 0);
  const gl = WebGL2RenderingContext.prototype;
  const watch = (name, count) => { const was = gl[name]; gl[name] = function (...all) { count(all); return was.apply(this, all); }; };
  let most = 0;
  const add = (name, bytes) => { sent.bytes += bytes; if (bytes > most) { most = bytes; sent.largest = name + ' ' + (bytes / 1e6).toFixed(2) + ' MB'; } };
  watch('linkProgram', () => { sent.programs += 1; });
  for (const name of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) watch(name, (all) => add(name, Math.max(...all.map((one) => (one?.byteLength ? one.byteLength : 0)))));
  window.takeSent = () => { const was = { ...sent }; Object.assign(sent, { programs: 0, bytes: 0, largest: '' }); most = 0; return was; };
`;
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 480, height: 300 });
let looked = 0;
const look = async (words, code, mayHold = false) => {
  const { programs, bytes, largest, play } = await browser.evaluate(`(async () => { const { day } = scrolland; takeSent(); const started = performance.now(); await (async () => { ${code} })(); return { ...takeSent(), play: performance.now() - started }; })()`);
  const isHitch = !mayHold && (programs > 0 || bytes > 12e6);
  looked += 1;
  if (isHitch || mayHold) console.log(`${isHitch ? 'HITCH' : 'ok   '} ${words}: ${programs} shaders, ${(bytes / 1e6).toFixed(1)} MB sent (largest ${largest || 'nothing'}), ${play.toFixed(0)} ms`);
  if (isHitch) process.exitCode = 1;
};
try {
  await browser.call('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  const started = Date.now();
  await browser.goto(`${server.url}/index.html`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  console.log(`the land stood after ${((Date.now() - started) / 1000).toFixed(1)} s`);
  await browser.evaluate('window.requestAnimationFrame = () => 0');
  await browser.evaluate('new Promise((done) => setTimeout(done, 1500))');
  await look('the title page', 'day.show(0.016)', true);
  await look('the first moment of play', "document.querySelector('.page button').click(); day.show(0.016);");
  await look('the next', 'day.show(0.016)');
  await look('dust behind the wheel', 'day.game.rider.speed = 9; for (let n = 0; n < 60; n++) day.play({ push: 1, turn: 1, hard: true, leap: false }, 0.016); day.show(0.016);');
  await look('a leap is chosen', "day.game.choice = 'leap'; day.play({ push: 0, turn: 0 }, 0.016); day.show(0.016);");
  await look('the map opens', 'day.map.wanted = true; for (let n = 0; n < 30; n++) day.play({}, 0.016); day.show(0.016);');
  await look('the map lies flat', 'for (let n = 0; n < 200; n++) day.play({}, 0.016); day.show(0.016);');
  await look('and closes', 'day.map.wanted = false; for (let n = 0; n < 200; n++) day.play({}, 0.016); day.show(0.016);');
  const letters = await browser.evaluate("import('./src/letters/letter-list.js').then((all) => all.LETTERS_IN_ORDER?.map((one) => one.id) ?? Object.keys(all.LETTERS))");
  const changes = await browser.evaluate("import('./src/letters/what-each-delivery-changes.js').then((all) => all.CHANGES.map((one) => one.id))");
  console.log(`${letters.length} letters, ${changes.length} changes`);
  for (const id of changes) await look(`the change ${id}`, `day.game.land.changes['${id}'] = 1; day.show(0.016); day.time += 0.016; day.show(0.016);`);
  for (const [a, l] of [[60, 200], [400, 500], [744, 330], [1000, 800], [150, 1100], [700, 1300]]) await look(`round the land at ${a}, ${l}`, `Object.assign(day.game.rider, { around: ${a}, along: ${l}, height: 40 }); day.camera.settle(day.game.rider, day.look); day.show(0.016);`);
  await look('high in the middle', 'Object.assign(day.game.rider, { height: 190, mode: "air", wings: 1 }); day.camera.settle(day.game.rider, day.look); day.show(0.016);');
  console.log(`${looked} moments looked at`);
} finally {
  await browser.close();
  server.close();
}
