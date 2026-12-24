// Rides for some hundred frames and tells which functions the processor spends its time in, with every draw call sent.
// node tools/where-the-time-goes.mjs [frames]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const frames = Number(process.argv[2] ?? 60);
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 160, height: 100 });
try {
  await browser.goto(`${server.url}/index.html`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  await browser.evaluate("window.requestAnimationFrame = () => 0; document.querySelector('.page button').click(); scrolland.day.show(0.016); new Promise((done) => setTimeout(done, 1500))");
  await browser.call('Profiler.enable');
  await browser.call('Profiler.setSamplingInterval', { interval: 200 });
  await browser.call('Profiler.start');
  // the card is given time after every frame, so that only the work of the processor is counted
  const spent = await browser.evaluate(`(async () => {
    const { day } = scrolland; const all = { play: 0, show: 0 };
    for (let n = 0; n < ${frames}; n++) {
      const a = performance.now(); day.play({ push: 1, turn: 0 }, 1 / 60);
      const b = performance.now(); day.show(1 / 60);
      const c = performance.now(); all.play += b - a; all.show += c - b;
      await new Promise((done) => setTimeout(done, 25));
    }
    return all;
  })()`);
  const { profile } = await browser.call('Profiler.stop');
  console.log(`a frame: ${(spent.play / frames).toFixed(2)} ms of play, ${(spent.show / frames).toFixed(2)} ms of drawing`);
  const own = new Map();
  const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
  profile.samples.forEach((id, n) => {
    const { callFrame } = nodes.get(id);
    const name = `${callFrame.functionName || '(nameless)'} ${callFrame.url.split('/').at(-1)}:${callFrame.lineNumber + 1}`;
    own.set(name, (own.get(name) ?? 0) + profile.timeDeltas[n] / 1000 / frames);
  });
  for (const [name, ms] of [...own].filter(([name]) => !/^\((idle|program)/.test(name)).sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log(`${ms.toFixed(3)} ms  ${name}`);
} finally {
  await browser.close();
  server.close();
}
