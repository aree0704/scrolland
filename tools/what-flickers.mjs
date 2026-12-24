// Holds the hour still, moves the eye by a finger's breadth, and compares the two pictures. Whatever is far away should look the
// same; where it does not, two faces fight for one place or a shape is thinner than a point of the screen. Prints where on the map.
// node tools/what-flickers.mjs [how many places to print]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const most = Number(process.argv[2] ?? 14);
const LANES = 3;
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));

/** Runs in the page: compares the pictures of this lane's places. */
const compare = async (lane, lanes) => {
  const { day } = window.scrolland;
  const THREE = await import('three');
  const { pass } = await import('./src/drawing/full-screen-pass.js');
  const { RADIUS, AROUND } = await import('./src/rules/the-map-is-the-world-unrolled.js');
  const { stage } = day;
  const { renderer, picture, camera } = stage;
  const [w, h] = [picture.main.width, picture.main.height];
  const small = new THREE.WebGLRenderTarget(w, h);
  const copy = pass(`uniform sampler2D uSeen, uDepth; uniform float uWhat; varying vec2 vUv; void main() {
    float d = texture2D(uDepth, vUv).r; float m = .12 * 4200. / (4200. - d * (4200. - .12));
    gl_FragColor = uWhat < .5 ? vec4(sqrt(texture2D(uSeen, vUv).rgb), 1.) : vec4(floor(m / 16.) / 255., fract(m / 16.), 0., 1.); }`, { uSeen: { value: null }, uDepth: { value: null }, uWhat: { value: 0 } });
  const read = (what) => {
    copy.uniforms.uSeen.value = picture.main.texture;
    copy.uniforms.uDepth.value = picture.main.depthTexture;
    copy.uniforms.uWhat.value = what;
    picture.run(copy, small);
    const pixels = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(small, 0, 0, w, h, pixels);
    renderer.setRenderTarget(null);
    return pixels;
  };
  const places = [];
  for (const [a, l] of [[10, 200], [330, 250], [640, 200], [958, 200], [1185, 300], [150, 900], [480, 850], [800, 860], [1100, 900], [640, 1250]]) {
    for (const [face, pitch] of [[0, 0.1], [1.57, 0.6], [3.14, 0.9]]) places.push({ a, l, face, pitch });
  }
  for (const [a, l, h2] of [[330, 437, 180], [800, 700, 203], [150, 1000, 150], [1185, 700, 100]]) places.push({ a, l, h: h2, mode: 'air', wings: 1, face: 0.5 });
  const found = new Map();
  let far = 0;
  let changed = 0;
  let n = 0;
  const draw = stage.draw;
  for (const place of places) {
    if (n++ % lanes !== lane) continue;
    stage.draw = () => {};
    window.scrolland.restage('anywhere', { ...place, changed: 'canal-fills,rail-open,rope-crane-bridge,bridge-street,the-avenue,chalk-hare,flower-star,sun-field,pennants,far-lights' });
    stage.draw = draw;
    const { rider } = day.game;
    const focus = { around: rider.around, along: rider.along, height: rider.height };
    day.show(0);
    draw(focus);
    const before = read(0);
    const metres = read(1);
    camera.position.x += 0.012;
    camera.position.y += 0.009;
    camera.updateMatrixWorld(true);
    draw(focus);
    const after = read(0);
    const way = new THREE.Vector3();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4;
        const away = (metres[k] + metres[k + 1] / 255) * 16;
        if (away < 60 || away > 1500) continue;
        far += 1;
        const jump = Math.max(...[0, 1, 2].map((c) => Math.abs(before[k + c] - after[k + c])));
        if (jump < 34) continue;
        changed += 1;
        way.set(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1, 0.5).unproject(camera).sub(camera.position);
        const ahead = way.dot(camera.getWorldDirection(new THREE.Vector3()));
        way.multiplyScalar(away / ahead).add(camera.position);
        const around = ((Math.atan2(way.x, RADIUS - way.y) * RADIUS) % AROUND + AROUND) % AROUND;
        const high = RADIUS - Math.hypot(way.x, RADIUS - way.y);
        const name = `${Math.round(around / 20) * 20},${Math.round(-way.z / 20) * 20}`;
        const one = found.get(name) ?? { name, points: 0, high: 0, from: new Set() };
        one.points += 1;
        one.high += high;
        one.from.add(`${place.a}/${place.l}/${place.face}`);
        found.set(name, one);
      }
    }
  }
  return { far, changed, places: [...found.values()].map((one) => ({ ...one, high: one.high / one.points, from: [...one.from].slice(0, 3) })) };
};

const lanes = await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
  const browser = await openBrowser({ width: 960, height: 600 });
  try {
    await browser.goto(`${server.url}/index.html?shot=anywhere`);
    await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
    return await browser.evaluate(`(${compare})(${lane}, ${LANES})`);
  } finally {
    await browser.close();
  }
}));
server.close();
const far = lanes.reduce((sum, one) => sum + one.far, 0);
const changed = lanes.reduce((sum, one) => sum + one.changed, 0);
console.log(`${((changed / far) * 100).toFixed(3)} % of what is far away jumps when the eye moves by a finger's breadth`);
const all = new Map();
for (const one of lanes.flatMap((lane) => lane.places)) {
  const was = all.get(one.name);
  if (was) Object.assign(was, { points: was.points + one.points, from: [...was.from, ...one.from] });
  else all.set(one.name, one);
}
for (const one of [...all.values()].sort((a, b) => b.points - a.points).slice(0, most)) console.log(`  ${one.points} points near ${one.name}, ${one.high.toFixed(1)} m high, seen from ${one.from.slice(0, 3).join(' ')}`);
