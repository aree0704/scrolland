// Can you see what every delivery changes? Looks at each place before and after, once from nearby and once from the other
// side of the world, and counts the points of the picture that became different. node tools/see-the-changes.mjs [change ids]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHANGES as BY_LETTER, OWN_STAMP } from '../game/src/letters/what-each-delivery-changes.js';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const CHANGES = [...BY_LETTER, OWN_STAMP];
const [width, height] = [480, 300];
const RADIUS = 1280 / (Math.PI * 2);
/** Points of the picture that must change, seen from nearby and from overhead. */
const ENOUGH = { near: 300, over: 60 };

/** Runs in the page: draws one place from two sides and keeps or compares the pictures. */
const look = ({ around, along, high, RADIUS: r, compare, dark }) => {
  const { day } = window.scrolland;
  const { stage, game, camera } = day;
  // from the four corners, in case a hill or a house stands before one of them, and from three places overhead, since
  // the lamp or a tree may hang in the line of sight of one
  const eyes = { over0: [around + 640, along - 70, 5], over1: [around + 560, along - 70, 5], over2: [around + 720, along - 70, 5] };
  for (const [n, [x, z]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) eyes[`near${n}`] = [around + x * 62, along + z * 62, 24 + high * 0.8];
  window.kept ??= {};
  const said = {};
  camera.place = () => {};
  for (const [name, [a, l, h]] of Object.entries(eyes)) {
    Object.assign(game.rider, { around: (a + 2560) % 1280, along: Math.max(4, l), height: h, mode: 'walk' });
    game.lamp.along = dark ? (along + 720) % 1440 : along;
    const lens = stage.camera;
    const inTheTube = (x, y, z) => [Math.sin(x / r) * (r - y), r - Math.cos(x / r) * (r - y), -z];
    const ground = day.groundAt(((a % 1280) + 1280) % 1280, Math.max(4, l));
    lens.fov = 42;
    lens.updateProjectionMatrix();
    lens.up.set(-Math.sin(a / r), Math.cos(a / r), 0);
    lens.position.set(...inTheTube(a, ground + h, Math.max(4, l)));
    lens.lookAt(...inTheTube(around, day.groundAt(around, along) + high, along));
    lens.updateMatrixWorld();
    day.show(0);
    day.show(0);
    const canvas = stage.renderer.domElement;
    const page = document.createElement('canvas');
    [page.width, page.height] = [480, 300];
    const pen = page.getContext('2d');
    pen.drawImage(canvas, 0, 0, 480, 300);
    const now = pen.getImageData(0, 0, 480, 300).data;
    const before = window.kept[name];
    if (compare) {
      let count = 0;
      for (let i = 0; i < now.length; i += 4) if (Math.max(Math.abs(now[i] - before[i]), Math.abs(now[i + 1] - before[i + 1]), Math.abs(now[i + 2] - before[i + 2])) > 20) count++;
      const side = name.replace(/\d/, '');
      said[side] = Math.max(said[side] ?? 0, count);
    } else window.kept[name] = now;
  }
  return JSON.stringify(said);
};

const server = await serveFolder(join(here, 'game'));
// the regatta needs the water, so the two stay in one browser; of two letters that exclude each other one is looked at in
// the first browser and the other in the second, since no land has both; the rest is shared out
const wanted = process.argv.slice(2);
const asked = wanted.length ? CHANGES.filter(({ id }) => wanted.includes(id)) : CHANGES;
const NOT_IN_ONE_LAND = [['canal-fills', 'dry-road'], ['rail-open', 'green-lane'], ['blossom', 'orchard-ride']];
const laneOf = (id) => {
  if (id === 'regatta') return 0;
  return NOT_IN_ONE_LAND.find((pair) => pair.includes(id))?.indexOf(id) ?? -1;
};
const lanes = [0, 1, 2].map((n) => asked.filter(({ id }) => laneOf(id) === n));
for (const change of asked.filter(({ id }) => laneOf(id) < 0)) lanes.reduce((least, lane) => (lane.length < least.length ? lane : least)).push(change);
const lines = {};
let wrong = 0;
await Promise.all(lanes.map(async (lane) => {
  const browser = await openBrowser({ width, height });
  try {
    await browser.goto(`${server.url}/index.html?shot=anywhere&a=10&l=60`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 45000);
    await browser.evaluate("import('/src/world/ground.js').then(({ groundHeight }) => { scrolland.day.groundAt = groundHeight; })");
    for (const change of lane) {
      const ask = (compare) => browser.evaluate(`(${look})(${JSON.stringify({ around: change.at[0], along: change.at[1], high: change.high ?? 2, RADIUS, compare, dark: change.kind === 'lights' })})`);
      await ask(false);
      await browser.evaluate(`void (scrolland.day.game.land.changes['${change.id}'] = 1)`);
      const seen = JSON.parse(await ask(true));
      const isSeen = seen.near >= ENOUGH.near && seen.over >= ENOUGH.over;
      if (!isSeen) wrong++;
      lines[change.id] = `${isSeen ? 'ok  ' : 'WEAK'} ${change.id}: ${seen.near} points nearby, ${seen.over} from the other side`;
    }
    for (const line of browser.problems.splice(0, 4)) console.log(`  problem: ${line.slice(0, 400)}`);
  } finally {
    await browser.close();
  }
}));
await server.close?.();
for (const { id } of asked) console.log(lines[id] ?? `WEAK ${id}: not looked at`);
console.log(`${asked.length - wrong} of ${asked.length} changes are plain to see from both places`);
process.exitCode = wrong ? 1 : 0;
