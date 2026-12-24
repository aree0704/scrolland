// Renders one page with several query strings and lays the results on one contact sheet.
// node tools/try-settings.mjs <page> <out name> <columns> "<query>" ["<query>" ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeContactSheet } from './contact-sheet.mjs';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const [page, outName, columns, ...queries] = process.argv.slice(2);
const folder = join(here, '.work/shots');
mkdirSync(folder, { recursive: true });
const server = await serveFolder(join(here, 'game'));
const paths = queries.map((_, i) => join(folder, `${outName}-${String.fromCharCode(97 + i)}.jpg`));
const queue = queries.map((query, i) => ({ query, path: paths[i] }));

await Promise.all([0, 1, 2].map(async () => {
  if (!queue.length) return;
  const browser = await openBrowser({ width: 1280, height: 800 });
  try {
    while (queue.length) {
      const { query, path } = queue.shift();
      await browser.goto('about:blank');
      await browser.goto(`${server.url}/${page}?${query}`);
      await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 240000);
      writeFileSync(path, await browser.picture({ quality: 82 }));
      for (const line of browser.problems.splice(0, 4)) console.log(`  problem: ${line}`);
      for (const line of browser.notes.splice(0, 4)) console.log(`  note: ${line.slice(0, 400)}`);
    }
  } finally {
    await browser.close();
  }
}));
server.close();
const bytes = await makeContactSheet(join(here, '.work/look', `${outName}.jpg`), Number(columns), Number(columns) > 2 ? 440 : 620, paths);
console.log(`.work/look/${outName}.jpg ${bytes} bytes: ${queries.map((q, i) => `${String.fromCharCode(97 + i)}=${q}`).join('  ')}`);
