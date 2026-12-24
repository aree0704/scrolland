// Opens the game on keyboards that are not American and checks that every hint names the letter that is printed on the key.
// node tools/other-keyboards.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const KEYBOARDS = {
  French: { layout: { KeyW: 'z', KeyA: 'q', KeyQ: 'a', KeyM: ',', KeyS: 's', KeyD: 'd', KeyE: 'e', KeyF: 'f', KeyR: 'r', KeyV: 'v' }, want: { ride: 'Z S', steer: 'Q D', map: ',', next: 'A' } },
  Russian: { layout: { KeyW: 'ц', KeyA: 'ф', KeyQ: 'й', KeyM: 'ь' }, want: { ride: 'W S', steer: 'A D', map: 'M', next: 'Q' } },
  silent: { layout: null, want: { ride: 'W S', steer: 'A D', map: 'M', next: 'Q' } },
};
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
await Promise.all(Object.entries(KEYBOARDS).map(async ([name, { layout, want }]) => {
  const browser = await openBrowser({ width: 640, height: 400 });
  const check = (words, isGood, detail) => {
    console.log(`${isGood ? 'ok  ' : 'FAIL'} ${name}: ${words}: ${detail}`);
    if (!isGood) process.exitCode = 1;
  };
  try {
    // the silent one never answers at all
    const answer = layout ? `Promise.resolve(new Map(Object.entries(${JSON.stringify(layout)})))` : 'new Promise(() => {})';
    await browser.call('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(navigator, 'keyboard', { value: { getLayoutMap: () => ${answer} } });` });
    await browser.goto(`${server.url}/index.html`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
    await browser.evaluate('scrolland.day.stage.draw = () => {}');
    const keys = await browser.evaluate("[...document.querySelectorAll('.page .keys b')].map((one) => one.textContent)");
    check('the first page', keys.includes(want.ride) && keys.includes(want.steer) && keys.includes(want.map) && keys.includes(want.next), keys.join(' | '));
    await browser.evaluate("document.querySelector('.page button').click(); new Promise((done) => setTimeout(done, 700))");
    const said = await browser.evaluate("[document.querySelector('.prompt').textContent, document.querySelector('.smallmap .key').textContent].join(' | ')");
    check('on the way', said.startsWith(want.ride[0]) && said.includes(`| ${want.map} `), said);
    const above = await browser.evaluate("(() => { const { day } = scrolland; day.look.yaw = 2.6; day.show(0.016); return import('./src/input/letters-on-your-keys.js').then(({ onYourKeys }) => onYourKeys('NEXT LETTER: THE QUEEN OF A HILL · HOLD V TO LOOK UP · A GO') ); })()");
    check('in a sentence', above.includes('QUEEN OF A HILL') && above.includes('HOLD V') && above.endsWith(`· ${want.steer[0]} GO`), above);
    check('no error', browser.problems.length === 0, browser.problems.slice(0, 2).join(' '));
  } finally {
    await browser.close();
  }
}));
server.close();
