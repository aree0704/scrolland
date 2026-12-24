// Tries one shot with many camera settings without building the land again each time, on one contact sheet.
// node tools/restage.mjs <out name> <columns> "<shot> yaw=0.2 pitch=0.3" ["<shot> ..." ...]
// A setting that begins with "js:" runs that code in the page after the shot and draws again.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeContactSheet } from './contact-sheet.mjs';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const [outName, columns, ...settings] = process.argv.slice(2);
const folder = join(here, '.work/shots');
mkdirSync(folder, { recursive: true });
const server = await serveFolder(join(here, 'game'));
const paths = settings.map((_, i) => join(folder, `${outName}-${String.fromCharCode(97 + i)}.jpg`));
const queue = settings.map((setting, i) => ({ setting, path: paths[i] }));
const started = Date.now();

await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => {
  const browser = await openBrowser({ width: 1280, height: 800 });
  try {
    let isOpen = false;
    while (queue.length) {
      const { setting, path } = queue.shift();
      const [words, code] = setting.split('js:');
      const [name, ...pairs] = words.trim().split(/\s+/);
      const wishes = Object.fromEntries(pairs.map((pair) => pair.split('=')));
      if (!isOpen) {
        await browser.goto(`${server.url}/index.html?shot=${name}&${new URLSearchParams(wishes)}`);
        await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 200000).catch((error) => console.log(String(error).slice(0, 900)));
        isOpen = true;
      } else await browser.evaluate(`void scrolland.restage(${JSON.stringify(name)}, ${JSON.stringify(wishes)})`);
      if (code) {
        const said = await browser.evaluate(`(() => { const day = scrolland.day; ${code} })()`);
        if (said !== undefined && said !== null) console.log(`  ${JSON.stringify(said).slice(0, 700)}`);
      }
      // crop=x,y,width,height keeps only that part of the picture, at its true size
      const [x, y, width, height] = (wishes.crop ?? '0,0,1280,800').split(',').map(Number);
      writeFileSync(path, await browser.picture({ quality: 84, clip: { x, y, width, height, scale: 1 } }));
      for (const line of browser.problems.splice(0, 5)) console.log(`  problem: ${line.slice(0, 700)}`);
      for (const line of browser.notes.splice(0, 5)) console.log(`  note: ${line.slice(0, 400)}`);
    }
  } finally {
    await browser.close();
  }
}));
if (server.missing.length) console.log(`missing files: ${[...new Set(server.missing)].slice(0, 8).join(', ')}`);
server.close();
const bytes = await makeContactSheet(join(here, '.work/look', `${outName}.jpg`), Number(columns), { 1: 768, 2: 620 }[columns] ?? 440, paths);
console.log(`.work/look/${outName}.jpg ${bytes} bytes, ${((Date.now() - started) / 1000).toFixed(0)} s`);
