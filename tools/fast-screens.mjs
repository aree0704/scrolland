// Screens draw 60, 75, 144 or 240 times a second. Presses Q, F and Space at each of these rates and checks that no press is
// lost, that the mouse turns the same way as far, and that the bicycle goes as fast. node tools/fast-screens.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));

/** Runs in the page: a day played at one rate of frames, without drawing. */
const playAt = async (rate) => {
  const [{ KeyboardAndMouse }, { idle }] = await Promise.all(['input/keyboard-and-mouse', 'play/autopilot'].map((name) => import(`/src/${name}.js`)));
  const { day } = window.scrolland;
  const input = new KeyboardAndMouse(document.createElement('div'), { mouse: 1, flipMouse: false, lockMouse: false });
  day.begin(null);
  const { game } = day;
  const frame = () => {
    const controls = input.read(game.rider, day.camera.frame.yaw, 1 / rate);
    Object.assign(day.look, input.cameraLook());
    day.play(controls, 1 / rate);
  };
  const wait = (seconds) => { for (let n = 0; n < Math.round(seconds * rate); n++) frame(); };
  const lost = { nextLetter: 0, mount: 0, leapNow: 0 };
  for (let n = 0; n < 40; n++) {
    const [letter, { mode }] = [game.post.inHand, game.rider];
    input.pressed.add('nextLetter');
    frame();
    wait(0.053);
    if (game.post.inHand === letter) lost.nextLetter++;
    input.pressed.add('mount');
    frame();
    wait(0.047);
    if (game.rider.mode === mode) lost.mount++;
  }
  // on foot the mouse turns the camera
  if (game.rider.mode === 'bike') { input.pressed.add('mount'); frame(); wait(0.1); }
  Object.assign(game.rider, { mode: 'walk', speed: 0 });
  const yaw = day.camera.frame.yaw;
  for (let n = 0; n < rate; n++) { input.drag.x = 240 / rate; frame(); }
  const turned = day.camera.frame.yaw - yaw;
  day.begin(null);
  const start = day.game.rider.along;
  for (let n = 0; n < rate * 6; n++) day.play({ ...idle(), push: 1 }, 1 / rate);
  const metres = day.game.rider.along - start;
  // the leap from the viaduct: over the middle at every rate, or the proven leaps would only be proven for some screens
  day.begin(null);
  const [{ landmarkById, topHeight }, { groundHeight }] = await Promise.all(['landmarks/landmark-list', 'world/ground'].map((name) => import(`/src/${name}.js`)));
  const mark = landmarkById.viaduct;
  const { rider } = day.game;
  Object.assign(rider, { around: mark.standAt[0], along: mark.standAt[1], height: topHeight(mark), spring: 1, speed: 0, mode: 'bike' });
  for (let n = 0; n < rate * 0.6; n++) day.play({ ...idle(), leap: true }, 1 / rate);
  let crossed = 0;
  for (let n = 0; n < rate * 60 && !crossed; n++) {
    day.play(idle(), 1 / rate);
    if (Math.abs(rider.around - mark.around) > 320) crossed = n / rate;
  }
  // a frame that took no time at all must not break anything
  day.play({ ...idle(), push: 1 }, 0);
  const isWhole = [rider.around, rider.along, rider.height, rider.speed, groundHeight(rider.around, rider.along)].every(Number.isFinite);
  return JSON.stringify({ lost, turned: Number(turned.toFixed(3)), metres: Number(metres.toFixed(1)), crossed: Number(crossed.toFixed(2)), isWhole });
};

const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 320, height: 200 });
let wrong = 0;
try {
  await browser.goto(`${server.url}/index.html?shot=anywhere&a=10&l=60`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  let usual = null;
  for (const rate of [60, 30, 75, 100, 144, 165, 240, 360]) {
    const said = JSON.parse(await browser.evaluate(`(${playAt})(${rate})`));
    usual ??= said;
    const isGood = !said.lost.nextLetter && !said.lost.mount && Math.abs(said.turned / usual.turned - 1) < 0.05 && Math.abs(said.metres / usual.metres - 1) < 0.05 && said.crossed > 0 && Math.abs(said.crossed / usual.crossed - 1) < 0.08 && said.isWhole;
    if (!isGood) wrong++;
    console.log(`${isGood ? 'ok  ' : 'FAIL'} ${rate} frames a second: Q lost ${said.lost.nextLetter} of 40, F lost ${said.lost.mount} of 40, the mouse turns ${said.turned}, six seconds of pedalling ${said.metres} m, a leap reaches the middle after ${said.crossed} s`);
  }
  for (const line of browser.problems.slice(0, 3)) console.log(`  problem: ${line.slice(0, 300)}`);
} finally {
  await browser.close();
  server.close();
}
process.exitCode = wrong ? 1 : 0;
