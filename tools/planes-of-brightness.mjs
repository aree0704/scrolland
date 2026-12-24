// Measures whether a picture falls apart into planes: the usual (median) brightness of the ground nearby, the walls, the land overhead
// and the far end, worked out by sending a ray through every eighth point of the picture and seeing where on the tube it lands.
// node tools/planes-of-brightness.mjs ["cover pitch=0.4 ..."]      brightness from 0 (black) to 100 (white)
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const [name, ...pairs] = (process.argv[2] ?? 'cover').trim().split(/\s+/);
const query = new URLSearchParams({ shot: name, seed: '1', ...Object.fromEntries(pairs.map((pair) => pair.split('='))) });

/** Runs in the page. */
const measure = async () => {
  const { RADIUS, ALONG } = await import('./src/rules/the-map-is-the-world-unrolled.js');
  const { day } = window.scrolland;
  const { camera } = day.stage;
  const canvas = document.getElementById('land');
  const [w, h] = [canvas.width, canvas.height];
  const copy = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const pen = copy.getContext('2d');
  pen.drawImage(canvas, 0, 0);
  const { data } = pen.getImageData(0, 0, w, h);
  const planes = {};
  const ray = camera.position.clone();
  const own = day.game.rider.around / RADIUS;
  for (let y = 60; y < h - 40; y += 8) {
    for (let x = 4; x < w; x += 8) {
      ray.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const [px, py] = [camera.position.x, camera.position.y - RADIUS];
      const a = ray.x * ray.x + ray.y * ray.y;
      const b = px * ray.x + py * ray.y;
      const far = (-b + Math.sqrt(Math.max(0, b * b - a * (px * px + py * py - RADIUS * RADIUS)))) / a;
      const along = -(camera.position.z + ray.z * far);
      const turn = Math.atan2(px + ray.x * far, -(py + ray.y * far)) - own;
      const side = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 57.3;
      const plane = along > ALONG ? 'far end' : side < 40 ? (far < 160 ? 'near ground' : null) : side < 120 ? (far < 520 ? 'side walls' : null) : far < 900 ? 'land overhead' : null;
      if (!plane) continue;
      const at = (y * w + x) * 4;
      const [r, g, u] = [data[at], data[at + 1], data[at + 2]];
      const one = planes[plane] ??= { points: 0, all: [], warm: 0, colour: 0 };
      one.points++;
      one.all.push((r * 0.299 + g * 0.587 + u * 0.114) / 2.55);
      one.warm += (r - u) / 2.55;
      one.colour += (Math.max(r, g, u) - Math.min(r, g, u)) / 2.55;
    }
  }
  // the middle value: a hare's ear or a sail in front of a plane does not count for the plane
  for (const one of Object.values(planes)) one.light = one.all.sort((a, b) => a - b)[one.points >> 1];
  for (const one of Object.values(planes)) delete one.all;
  return planes;
};

const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 1280, height: 800 });
try {
  await browser.goto(`${server.url}/index.html?${query}`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const planes = await browser.evaluate(`(${measure})()`);
  const steps = ['near ground', 'side walls', 'land overhead', 'far end'].filter((plane) => planes[plane]);
  const light = steps.map((plane) => planes[plane].light);
  steps.forEach((plane, n) => {
    const { points, warm, colour } = planes[plane];
    console.log(`${plane.padEnd(14)} brightness ${light[n].toFixed(0)}, colour ${(colour / points).toFixed(0)}, ${warm >= 0 ? 'warm' : 'cool'} ${Math.abs(warm / points).toFixed(0)}, ${points} points`);
  });
  const gaps = light.slice(1).map((value, n) => value - light[n]);
  const isGood = gaps.every((gap) => gap >= 7);
  console.log(`${isGood ? 'ok  ' : 'FAIL'} each plane is brighter than the one before it by ${gaps.map((gap) => gap.toFixed(0)).join(', ')} (at least 7)`);
  if (!isGood) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
