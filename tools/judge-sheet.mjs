// The four pictures as a stranger first meets them: the cover fitted in 768x480, the other three small beneath it.
// node tools/judge-sheet.mjs [out name] [--grey] [picture ...]     without pictures it takes the ones in screenshots/
// --grey puts the cover beside itself without colour and out of focus: what is still a shape there can be read at a glance.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const words = process.argv.slice(2).filter((word) => word !== '--grey');
const isGrey = process.argv.includes('--grey');
const name = words[0] ?? 'judge';
const pictures = words.length > 1 ? words.slice(1) : readdirSync(join(here, 'screenshots')).sort().map((file) => join(here, 'screenshots', file));
const inside = (path, style = '') => `<img style="${style}" src="data:image/jpeg;base64,${readFileSync(path).toString('base64')}">`;
const [cover, ...others] = pictures;
const row = others.map((path) => inside(path, 'width:253px;height:158px')).join('');
const squint = isGrey ? `<div class="row">${inside(cover, 'width:380px;height:238px;filter:grayscale(1)')}${inside(cover, 'width:380px;height:238px;filter:grayscale(1) blur(5px)')}</div>` : '';
const page = `<style>body{margin:0;background:#1b1b1b;width:768px}img{display:block}.row{display:flex;gap:4px;margin-top:4px}</style>
  ${inside(cover, 'width:768px;height:480px')}<div class="row">${row}</div>${squint}`;
const height = 480 + (others.length ? 162 : 0) + (isGrey ? 242 : 0);
const browser = await openBrowser({ width: 768, height });
try {
  await browser.evaluate(`document.write(${JSON.stringify(page)}); Promise.all([...document.images].map((i) => i.decode()))`);
  let quality = 72;
  let image = await browser.picture({ quality });
  while (image.length > 88000 && quality > 30) image = await browser.picture({ quality: (quality -= 6) });
  mkdirSync(join(here, '.work/look'), { recursive: true });
  writeFileSync(join(here, '.work/look', `${name}.jpg`), image);
  console.log(`.work/look/${name}.jpg ${image.length} bytes at quality ${quality}`);
} finally {
  await browser.close();
}
