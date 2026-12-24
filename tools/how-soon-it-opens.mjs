// Opens the page and writes down how long each part of building the land takes, and which functions take longest.
// node tools/how-soon-it-opens.mjs [how many functions to name]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const HOW_MANY = Number(process.argv[2] ?? 14);
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
try {
  // every new line on the title page marks the end of the part before it
  await browser.call('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.marks = [];
    new MutationObserver(() => {
      const line = document.querySelector('.working');
      const words = line ? line.textContent : 'the page';
      if (marks.at(-1)?.[0] !== words) marks.push([words, performance.now()]);
    }).observe(document, { childList: true, subtree: true, characterData: true });` });
  await browser.call('Profiler.enable');
  await browser.call('Profiler.setSamplingInterval', { interval: 500 });
  await browser.call('Profiler.start');
  await browser.goto(`${server.url}/index.html`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 120000);
  const { marks, end } = JSON.parse(await browser.evaluate('JSON.stringify({ marks, end: performance.now() })'));
  const { profile } = await browser.call('Profiler.stop');
  marks.forEach(([words, at], n) => console.log(`${String(Math.round((marks[n + 1]?.[1] ?? end) - at)).padStart(6)} ms  ${words || '(ready)'}`));
  console.log(`${String(Math.round(end)).padStart(6)} ms  until the player may start`);

  const own = new Map();
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  profile.samples.forEach((id, n) => {
    const { functionName, url, lineNumber } = byId.get(id).callFrame;
    const name = `${functionName || '(nameless)'} ${url.split('/').slice(-2).join('/')}:${lineNumber + 1}`;
    own.set(name, (own.get(name) ?? 0) + profile.timeDeltas[n] / 1000);
  });
  // a long halt outside the scripts belongs to whatever was asked for just before it
  const nameOf = (id) => { const { functionName, url } = byId.get(id).callFrame; return `${functionName || '(nameless)'} ${url.split('/').at(-1)}`; };
  let halt = 0;
  let before = '';
  profile.samples.forEach((id, n) => {
    const name = nameOf(id);
    if (name.startsWith('(program)')) { halt += profile.timeDeltas[n] / 1000; return; }
    if (halt > 120) console.log(`  halt of ${Math.round(halt)} ms after ${before} and before ${name}`);
    halt = 0;
    before = name;
  });
  console.log('time of their own:');
  for (const [name, ms] of [...own].sort((a, b) => b[1] - a[1]).slice(0, HOW_MANY)) console.log(`${String(Math.round(ms)).padStart(6)} ms  ${name}`);
} finally {
  await browser.close();
  server.close();
}
