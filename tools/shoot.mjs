// Takes the entry's screenshots: opens ?shot=<name>&seed=<n>, waits until the game says it is ready, saves the JPEG.
// node tools/shoot.mjs                      every shot in shots.json into screenshots/
// node tools/shoot.mjs --draft 1 3          only shots 1 and 3, into .work/shots/
// node tools/shoot.mjs --query "?shot=cover&seed=1" --name try-a   one free query, into .work/shots/
// Each shot also leaves a 768x480 look copy in .work/look/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [width, height] = option('--size', '1280x800').split('x').map(Number);
const MAX_BYTES = 256 * 1024 - 2048;

function shotList() {
  if (args.includes('--query')) {
    const queries = args.flatMap((arg, i) => (arg === '--query' ? [args[i + 1]] : []));
    const names = args.flatMap((arg, i) => (arg === '--name' ? [args[i + 1]] : []));
    return queries.map((query, i) => ({ name: `${names[i] ?? `free-${i}`}.jpg`, query }));
  }
  const all = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  const wanted = args.filter((arg, i) => /^[1-4]$/.test(arg) && args[i - 1] !== '--lanes');
  return wanted.length ? all.filter((shot) => wanted.includes(shot.name[0])) : all;
}

const draft = args.includes('--draft') || args.includes('--query');
const folder = join(here, draft ? '.work/shots' : 'screenshots');
mkdirSync(folder, { recursive: true });
mkdirSync(join(here, '.work/look'), { recursive: true });
const server = await serveFolder(join(here, 'game'));

/** Runs one shot in a browser of its own and saves both pictures. */
async function takeShot(shot) {
  const browser = await openBrowser({ width, height });
  try {
    const started = Date.now();
    await browser.goto(`${server.url}/index.html${shot.query}`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", Number(option('--wait', '240')) * 1000);
    let quality = 90;
    let image = await browser.picture({ quality });
    while (image.length > MAX_BYTES && quality > 40) {
      quality -= 3;
      image = await browser.picture({ quality });
    }
    writeFileSync(join(folder, shot.name), image);
    const look = await browser.picture({ quality: 60, clip: { x: 0, y: 0, width, height, scale: 768 / width } });
    writeFileSync(join(here, '.work/look', shot.name), look);
    console.log(`${shot.name}: ${image.length} bytes at quality ${quality}, look ${look.length}, ${((Date.now() - started) / 1000).toFixed(1)} s`);
    for (const line of browser.notes.slice(-6)) console.log(`  note: ${line.slice(0, 400)}`);
    for (const line of browser.problems.slice(0, 6)) console.log(`  problem: ${line}`);
  } catch (error) {
    console.log(`${shot.name}: FAILED ${String(error.message).slice(0, 1600)}`);
    for (const line of browser.notes.slice(-4)) console.log(`  note: ${line.slice(0, 300)}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

const queue = shotList();
const lanes = Number(option('--lanes', '2'));
await Promise.all(Array.from({ length: lanes }, async () => {
  while (queue.length) await takeShot(queue.shift());
}));
if (server.missing.length) console.log(`missing files: ${[...new Set(server.missing)].slice(0, 8).join(', ')}`);
server.close();
