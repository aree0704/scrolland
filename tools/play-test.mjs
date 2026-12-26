// Plays the real page with real key presses and reports what went wrong: errors, missing files, a button that does nothing.
// Software drawing is slow, so the picture is only drawn when one is taken; everything else runs as in play.
// node tools/play-test.mjs [WxH] [out picture name]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const [size = '1280x800', name = 'play'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width, height });
const failures = [];
const check = (words, isGood, detail = '') => {
  console.log(`${isGood ? 'ok  ' : 'FAIL'} ${words}${detail === '' ? '' : `: ${detail}`}`);
  if (!isGood) failures.push(words);
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const NUMBERS = { Space: 32, Escape: 27 };
const key = (type, code) => browser.call('Input.dispatchKeyEvent', { type, code, key: code, windowsVirtualKeyCode: NUMBERS[code] ?? code.charCodeAt(code.length - 1) });
const press = async (code, ms = 60) => {
  await key('keyDown', code);
  await pause(ms);
  await key('keyUp', code);
};
const state = () => browser.evaluate(`(() => { const { day } = scrolland; const { rider, post } = day.game; return { mode: rider.mode, around: rider.around, along: rider.along, height: rider.height, speed: rider.speed, wings: rider.wings, inHand: post.inHand, options: day.game.options.map((o) => o.kind + (o.open ? '' : '-')), choice: day.game.choice, open: day.map.open, time: day.game.time, title: document.title }; })()`);
const until = (test, ms) => browser.waitFor(test, ms).then(() => true, () => false);

/** Draws the present moment once and saves it. */
const picture = async (label) => {
  await browser.evaluate('scrolland.day.stage.draw = scrolland.draw; scrolland.day.show(0.016); scrolland.day.stage.draw = () => {}');
  writeFileSync(join(here, '.work/shots', `${name}-${label}.jpg`), await browser.picture({ quality: 80 }));
};

try {
  await browser.goto(`${server.url}/index.html`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  await browser.evaluate('scrolland.draw = scrolland.day.stage.draw; scrolland.day.stage.draw = () => {}');
  await pause(500);
  await picture('title');
  check('the title has counts', /\d+ letters, \d+ endings.*\d+ ways to travel/.test((await state()).title), `${(await state()).title.length} characters`);
  await browser.evaluate("document.querySelector('.page button').click()");
  await pause(300);
  await key('keyDown', 'KeyW');
  const pressed = Date.now();
  await pause(4000);
  // beside other browsers the title picture may still be on its way: what counts is three seconds of riding
  await until('scrolland.day.game.time > 3', 12000);
  const rode = await state();
  check('W pedals', rode.speed > 5 && rode.mode === 'bike', `${rode.speed.toFixed(1)} m/s after ${rode.time.toFixed(1)} s of play, ${((Date.now() - pressed) / 1000).toFixed(1)} s on the clock`);
  await picture('ride');
  await key('keyUp', 'KeyW');
  check('the ways are compared', rode.options.length >= 2, rode.options.join(' '));
  await press('KeyQ');
  await pause(300);
  const turned = await state();
  check('Q turns to the next letter', turned.inHand !== rode.inHand, turned.inHand);
  await press('Digit2');
  await pause(300);
  check('2 picks another way', (await state()).choice !== 'road', (await state()).choice);
  await browser.evaluate('scrolland.day.game.rider.spring = 1');
  await press('Space', 700);
  await pause(1100);
  const leapt = await state();
  check('Space leaps', leapt.mode === 'air' && leapt.height > 12, `${leapt.mode} at ${leapt.height.toFixed(0)} m`);
  await press('Space');
  await pause(900);
  check('Space opens the wings', (await state()).wings > 0.8, (await state()).wings.toFixed(2));
  await press('Space');
  check('wings shut, it comes down again', await until("scrolland.day.game.rider.mode !== 'air'", 14000));
  await pause(1500);
  await press('KeyF');
  await pause(300);
  check('F gets off the bicycle', (await state()).mode === 'walk');
  const before = await state();
  await press('KeyW', 1200);
  const after = await state();
  check('W walks', Math.hypot(after.around - before.around, after.along - before.along) > 1.5);
  // stand where the letter i hangs overhead, look up and hold still
  await browser.evaluate(`(() => { const { day } = scrolland; const { rider } = day.game; const wood = { around: 1200, along: 584 }; let best = [9, 0];
    const stand = (along) => { Object.assign(rider, { around: 600, along, height: 20, heading: 0, mode: 'walk' }); day.camera.settle(rider, { yaw: 0, pitch: 0.82 }); day.camera.place(rider, 0, 0); return day.camera.view(wood); };
    for (let along = 200; along < 700; along += 10) { const seen = stand(along); if (seen.shown && seen.middle < best[0]) best = [seen.middle, along]; } stand(best[1]); })()`);
  await key('keyDown', 'KeyV');
  await pause(1500);
  await picture('look-up');
  await pause(2500);
  await key('keyUp', 'KeyV');
  const read = await browser.evaluate('scrolland.day.game.discovery.read.join()');
  check('V looks up and a wood is read', read.length > 0, read);
  // stop beside somebody and ring
  await browser.evaluate("Object.assign(scrolland.day.game.rider, { around: 452, along: 295, mode: 'walk', speed: 0 })");
  await press('KeyR');
  await pause(300);
  check('R rings, and somebody tells where to look', await browser.evaluate('scrolland.day.game.discovery.heard.length') === 1);
  await press('KeyM');
  check('M unrolls the world', await until('scrolland.day.map.open === 1', 5000));
  const routeNow = () => browser.evaluate('JSON.stringify([scrolland.day.game.route?.letter, scrolland.day.game.route?.kind, scrolland.day.lineLaid])').then(JSON.parse);
  const planned = await routeNow();
  await press('KeyQ');
  await pause(200);
  await press('Digit1');
  await pause(300);
  const replanned = await routeNow();
  check('Q and 1 plan on the open map', planned[0] !== replanned[0] && replanned[1] === 'road' && planned[2] !== replanned[2], `${planned[0]} by ${planned[1]}, then ${replanned[0]} by ${replanned[1]}`);
  const mouse = (type, x, y) => browser.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const point = [Math.round(width * 0.42), Math.round(height * 0.45)];
  await mouse('mousePressed', ...point);
  await mouse('mouseReleased', ...point);
  await pause(300);
  const planted = await browser.evaluate('(() => { const { day } = scrolland; const { flag, route } = day.game; if (!flag) return null; const seen = day.camera.view(flag); const pin = [...document.querySelectorAll(".mapmark")].find((one) => one.textContent === "YOUR FLAG"); return { x: seen.x, y: seen.y, bound: route?.letter, pin: pin?.getBoundingClientRect().bottom, held: Boolean(document.pointerLockElement) }; })()');
  // a flag steps aside from water, walls and cliffs: what counts is that the finger was understood
  const aside = await browser.evaluate(`import('./src/travel/where-a-flag-can-stand.js').then(({ whereAFlagCanStand }) => { const { day } = scrolland; const { flag } = day.game; const finger = day.camera.placeUnder(${point}); const right = whereAFlagCanStand(day.game, finger); const from = (place) => Math.hypot(day.game.tools.round(place.around, flag.around), place.along - flag.along); return { fromTheFinger: from(finger), fromTheRightPlace: from(right) }; })`);
  check('a click on the open map plants your own flag there', planted?.bound === 'flag' && aside.fromTheRightPlace < 0.5 && Math.hypot(planted.x - point[0], planted.y - point[1]) < width / 42 && planted.pin > 0 && !planted.held, `${JSON.stringify(planted)}, ${aside.fromTheFinger.toFixed(0)} m from the finger, ${aside.fromTheRightPlace.toFixed(1)} m from the nearest place where it can stand`);
  await picture('map');
  await press('KeyM');
  check('M rolls it up again', await until('scrolland.day.map.open === 0', 5000));
  check('the flag stands on the land', await until("/^YOUR OWN FLAG/.test(document.querySelector('.address .who').textContent)", 3000), await browser.evaluate("document.querySelector('.address').textContent"));
  await press('Escape');
  await pause(200);
  check('Escape pauses', await browser.evaluate("getComputedStyle(document.querySelectorAll('.page')[1]).display !== 'none'"));
  await picture('pause');
  // a window made larger behind the pause page must not leave an empty canvas there
  await browser.evaluate('scrolland.day.stage.isBlank = false; scrolland.day.stage.draw = (focus) => { scrolland.drawnPaused = (scrolland.drawnPaused ?? 0) + 1; scrolland.draw(focus); }');
  await browser.call('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: 1, mobile: false });
  const isDrawn = await until('scrolland.day.stage.renderer.domElement.width === Math.round(1100 * scrolland.day.stage.scale) && scrolland.drawnPaused > 0 && !scrolland.day.stage.isBlank', 8000);
  await pause(1500);
  const times = await browser.evaluate('scrolland.drawnPaused ?? 0');
  check('a new size of window is drawn behind the pause page, and then the page rests', isDrawn && times < 4, `drawn ${times} times`);
  await browser.evaluate('scrolland.day.stage.draw = () => {}');
  await browser.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await pause(300);
  await press('Escape');
  await key('keyDown', 'KeyW');
  await key('keyDown', 'ArrowUp');
  await key('keyUp', 'ArrowUp');
  check('with two buttons for pedalling down, one may be let go', await browser.evaluate('scrolland.input.isHeld("ahead")'));
  await key('keyUp', 'KeyW');
  check('and with both let go it stops', !(await browser.evaluate('scrolland.input.isHeld("ahead")')));
  await browser.evaluate("window.dispatchEvent(new Event('beforeunload'))");
  const kept = await browser.evaluate("JSON.parse(localStorage.getItem('scrolland-day-1'))?.post?.satchel.length");
  check('the day is kept', kept > 0, `${kept} letters`);
  const cost = await browser.evaluate(`(() => { const { day } = scrolland; const idle = { push: 1, turn: 0 }; const t = performance.now(); for (let n = 0; n < 120; n++) { day.play(idle, 1 / 60); day.show(1 / 60); } return (performance.now() - t) / 120; })()`);
  check('the scripts leave time to draw', cost < 9, `${cost.toFixed(1)} ms a frame`);
} finally {
  for (const line of browser.problems.slice(0, 8)) console.log(`  problem: ${line.slice(0, 500)}`);
  check('no error in the console', browser.problems.length === 0);
  check('no missing file', server.missing.length === 0, server.missing.slice(0, 4).join(' '));
  await browser.close();
  server.close();
}
if (failures.length) process.exitCode = 1;
