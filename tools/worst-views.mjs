// Travels every road both ways (or, with "rides", the canal, the railway and a rope) and measures the picture every so many metres:
// how much of it is filled by something close to the eye, how dark it is, how much of it is one flat colour. Prints the worst
// places, so that only those need looking at.
// node tools/worst-views.mjs [metres between places] [how many to print] [rides]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const every = Number(process.argv[2] ?? 90);
const most = Number(process.argv[3] ?? 8);
const rides = process.argv[4] === 'rides';
const LANES = 3;
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));

/** Runs in the page: measures each place of this lane. */
const measure = async (every, lane, lanes, rides) => {
  const { day } = window.scrolland;
  const THREE = await import('three');
  const { ROAD_LINES } = await import('./src/roads/road-curves.js');
  const { pass } = await import('./src/drawing/full-screen-pass.js');
  const { renderer, picture } = day.stage;
  const [w, h] = [160, 100];
  const whole = w * h;
  const small = new THREE.WebGLRenderTarget(w, h);
  const reach = pass('uniform sampler2D uDepth, uSeen; varying vec2 vUv; void main() { float d = texture2D(uDepth, vUv).r; float m = .12 * 4200. / (4200. - d * (4200. - .12)); gl_FragColor = vec4(texture2D(uSeen, vUv).rgb, min(m / 20., 1.)); }', { uDepth: { value: null }, uSeen: { value: null } });
  const pixels = new Uint8Array(whole * 4);
  const all = [];
  const draw = day.stage.draw;
  // a way that a letter opens is looked at once it is open
  const changed = 'canal-fills,rail-open,rope-crane-bridge,bridge-street,the-avenue,stone-causeway,orchard-ride,west-bridge';
  let n = 0;

  /** Measures the picture of one moment and writes it down under its name. */
  const lookAt = (name, wishes) => {
    if (n++ % lanes !== lane) return;
    day.stage.draw = () => {};
    window.scrolland.restage('anywhere', { changed, ...wishes });
    day.stage.draw = draw;
    day.hare.root.scale.setScalar(0.001);
    day.show(0.016);
    reach.uniforms.uDepth.value = picture.main.depthTexture;
    reach.uniforms.uSeen.value = picture.main.texture;
    picture.run(reach, small);
    renderer.readRenderTargetPixels(small, 0, 0, w, h, pixels);
    renderer.setRenderTarget(null);
    let close = 0;
    let dark = 0;
    const colours = new Map();
    for (let k = 0; k < pixels.length; k += 4) {
      // the road under the eye may be near: only the upper three quarters count
      if (k > pixels.length * 0.25 && pixels[k + 3] < 51) close += 1;
      if (pixels[k] + pixels[k + 1] + pixels[k + 2] < 60) dark += 1;
      const colour = (pixels[k] >> 4) * 256 + (pixels[k + 1] >> 4) * 16 + (pixels[k + 2] >> 4);
      colours.set(colour, (colours.get(colour) ?? 0) + 1);
    }
    const { rider } = day.game;
    all.push({ name, place: `a=${rider.around.toFixed(0)} l=${rider.along.toFixed(0)} h=${rider.height.toFixed(1)} face=${rider.heading.toFixed(2)}`, close: close / whole / 0.75, dark: dark / whole, flat: Math.max(...colours.values()) / whole });
  };

  if (rides) {
    for (let a = 5; a < 1280; a += every) lookAt('canal', { a, l: 700, mode: 'punt' });
    for (let at = 10; at < 1340; at += every) lookAt('rail', { a: 557, l: 640, mode: 'trolley', at });
    for (let at = 10; at < 360; at += every) lookAt('rope', { a: 330, l: 437, mode: 'rope', at });
    return all;
  }
  const jump = Math.max(1, Math.round(every / 4));
  for (const road of ROAD_LINES) {
    for (let i = 3; i < road.line.length - 3; i += jump) {
      const [a, l] = road.line[i];
      for (const way of [2, -2]) {
        const [b, m] = road.line[i + way];
        lookAt(road.id, { a, l, h: road.heights[i] + 0.15, face: Math.atan2(b - a, m - l) });
      }
    }
  }
  return all;
};

const lanes = await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
  const browser = await openBrowser({ width: 320, height: 200 });
  try {
    await browser.goto(`${server.url}/index.html?shot=anywhere`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
    return await browser.evaluate(`(${measure})(${every}, ${lane}, ${LANES}, ${rides})`);
  } finally {
    await browser.close();
  }
}));
server.close();
const all = lanes.flat();
console.log(`${all.length} views`);
for (const by of ['close', 'dark', 'flat']) {
  const worst = [...all].sort((a, b) => b[by] - a[by]).slice(0, most);
  console.log(`${by}: the usual ${(all.reduce((sum, one) => sum + one[by], 0) / all.length * 100).toFixed(1)} %`);
  for (const one of worst) console.log(`  ${(one[by] * 100).toFixed(0)} %  ${one.name} ${one.place}`);
}
