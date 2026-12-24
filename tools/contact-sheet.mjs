// Puts several pictures on one labelled sheet, so that many candidates cost one look.
// node tools/contact-sheet.mjs <out.jpg> <columns> <cell width> <picture> [<picture> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { openBrowser } from './headless-browser.mjs';

/** Writes the sheet and returns its size in bytes, lowering the quality until it is under the limit. */
export async function makeContactSheet(out, columns, cellWidth, pictures, limit = 88000) {
  const cells = pictures.map((path) => {
    const data = readFileSync(path).toString('base64');
    const type = path.endsWith('.png') ? 'png' : 'jpeg';
    return `<figure><img src="data:image/${type};base64,${data}"><figcaption>${basename(path)}</figcaption></figure>`;
  });
  const cellHeight = Math.round(cellWidth * 0.625) + 4;
  const rows = Math.ceil(pictures.length / columns);
  const width = columns * (cellWidth + 4);
  const height = rows * cellHeight;
  const page = `<style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(${columns},${cellWidth}px);gap:4px}
    figure{margin:0;position:relative;height:${cellHeight - 4}px}img{width:100%;height:100%;object-fit:contain}
    figcaption{position:absolute;left:0;bottom:0;background:#000b;color:#fff;font:13px sans-serif;padding:1px 5px}</style>${cells.join('')}`;
  const browser = await openBrowser({ width, height });
  try {
    await browser.evaluate(`document.write(${JSON.stringify(page)}); Promise.all([...document.images].map((i) => i.decode()))`);
    let quality = 72;
    let image = await browser.picture({ quality });
    while (image.length > limit && quality > 25) {
      quality -= 8;
      image = await browser.picture({ quality });
    }
    writeFileSync(out, image);
    return image.length;
  } finally {
    await browser.close();
  }
}

if (process.argv[1]?.endsWith('contact-sheet.mjs')) {
  const [out, columns, cellWidth, ...pictures] = process.argv.slice(2);
  const bytes = await makeContactSheet(out, Number(columns), Number(cellWidth), pictures);
  console.log(`${out}: ${pictures.length} pictures, ${bytes} bytes`);
}
