// Counts what the graphics card is asked to draw in each of the pictures and in a few busy places.
// node tools/count-triangles.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

// about one and a half million; the floor of the quarry, with 190 houses in view, is the fullest place on the land
const BUDGET = 1.6e6;
const VIEWS = [['cover'], ['map'], ['leap'], ['change'], ['anywhere', { a: 330, l: 250 }], ['anywhere', { a: 150, l: 900, pitch: 0.8 }], ['anywhere', { a: 744, l: 330, face: 1.5 }], ['anywhere', { a: 480, l: 900, pitch: 0.4 }]];
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 640, height: 400 });
try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  for (const [name, wishes = {}] of VIEWS) {
    const { triangles, calls } = await browser.evaluate(`(() => { const { day } = scrolland; const draw = day.stage.draw; day.stage.draw = () => {}; scrolland.restage('${name}', ${JSON.stringify(wishes)}); day.stage.draw = draw; day.show(1 / 60); const { triangles, calls } = day.stage.renderer.info.render; return { triangles, calls }; })()`);
    console.log(`${triangles > BUDGET ? 'OVER' : 'ok  '} ${name} ${JSON.stringify(wishes)}: ${(triangles / 1e6).toFixed(2)} M triangles in ${calls} calls`);
    if (triangles > BUDGET) process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
