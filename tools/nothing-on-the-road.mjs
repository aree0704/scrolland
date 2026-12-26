// Takes every triangle that is drawn on the land and asks whether it sticks into the room a rider needs on a road: two metres
// wide about the middle of the road, from the knee to the top of the ears. Prints what does, thing by thing.
// No land has every way, so it looks at one of three: the first morning, the land of the first letters of each pair, or that
// of the second ones. Hurdles and young trees may stand on a road that this land has lost.
// node tools/nothing-on-the-road.mjs [morning|water|wheels] [how many to print]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const which = process.argv[2] ?? 'morning';
const most = Number(process.argv[3] ?? 12);
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 320, height: 200 });

const search = async (which) => {
  const { day } = window.scrolland;
  const { CHANGES } = await import('./src/letters/what-each-delivery-changes.js');
  const { isGone } = await import('./src/rules/every-letter-opens-and-closes.js');
  const { DRY_ROADS, GREEN_LANE } = await import('./src/routes/roads-that-can-be-lost.js');
  const theOthers = { morning: CHANGES.map(({ id }) => id), water: ['dry-road', 'green-lane', 'orchard-ride'], wheels: ['canal-fills', 'rail-open', 'blossom'] }[which];
  const changes = CHANGES.map(({ id }) => id).filter((id) => !theOthers.includes(id));
  const land = { changes: Object.fromEntries(changes.map((id) => [id, 1])) };
  const { ROAD_LINES: everyLine } = await import('./src/roads/road-curves.js');
  const ROAD_LINES = [...everyLine, ...DRY_ROADS, GREEN_LANE].filter((road) => !isGone(land, road.id) && !(road.isDry && land.changes['canal-fills']) && (!road.needs || land.changes[road.needs]));
  const THREE = await import('three');
  const AROUND = 1280;
  const HALF = 1;
  const wrap = (a) => ((a % AROUND) + AROUND) % AROUND;
  const squares = new Map();
  const { CANAL_RING, RAIL_WAY } = await import('./src/routes/canal-rail-and-ropes.js');
  const ring = CANAL_RING.map(([a, l]) => [a, l]);
  const onRails = land.changes['rail-open'] ? [RAIL_WAY] : [];
  const onWater = land.changes['canal-fills'] ? [{ id: 'the canal', line: ring, heights: ring.map(() => 0.2) }] : [];
  for (const road of [...ROAD_LINES, ...onRails, ...onWater]) {
    for (let i = 0; i < road.line.length - 1; i++) {
      const [a, l] = road.line[i];
      const [b, m] = road.line[i + 1];
      const stretch = { road: road.id, a: wrap(a), l, da: b - a, dl: m - l, h: road.heights[i], dh: road.heights[i + 1] - road.heights[i] };
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) {
        const name = Math.floor(wrap(stretch.a + stretch.da / 2 + x * 4) / 4) * 1000 + Math.floor((l + stretch.dl / 2 + y * 4) / 4);
        if (!squares.has(name)) squares.set(name, []);
        squares.get(name).push(stretch);
      }
    }
  }
  /** Which road runs through this point, if any? */
  const inTheWay = (x, y, z) => {
    const around = wrap(x);
    const list = squares.get(Math.floor(around / 4) * 1000 + Math.floor(-z / 4));
    if (!list) return null;
    for (const one of list) {
      let da = around - one.a;
      if (da > AROUND / 2) da -= AROUND;
      if (da < -AROUND / 2) da += AROUND;
      const dl = -z - one.l;
      const t = (da * one.da + dl * one.dl) / (one.da ** 2 + one.dl ** 2);
      if (t < 0 || t > 1) continue;
      if (Math.hypot(da - one.da * t, dl - one.dl * t) > HALF) continue;
      const high = y - one.h - one.dh * t;
      if (high > 0.5 && high < 2.3) return { road: one.road, high };
    }
    return null;
  };
  const found = new Map();
  let triangles = 0;
  const [p, q, r, s] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const matrix = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const sift = (mesh, label, whole, n) => {
    const { position } = mesh.geometry.attributes;
    const { index } = mesh.geometry;
    const count = Math.min(index ? index.count : position.count, mesh.geometry.drawRange.count);
    for (let i = 0; i < count; i += 3) {
      [p, q, r].forEach((v, k) => v.fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(whole));
      triangles += 1;
      const long = Math.max(p.distanceTo(q), q.distanceTo(r), r.distanceTo(p));
      const parts = Math.min(24, Math.max(1, Math.ceil(long / 0.6)));
      for (let u = 0; u <= parts; u++) for (let v = 0; v <= parts - u; v++) {
        s.set(0, 0, 0).addScaledVector(p, u / parts).addScaledVector(q, v / parts).addScaledVector(r, 1 - (u + v) / parts);
        const hit = inTheWay(s.x, s.y, s.z);
        if (!hit) continue;
        const name = `${label}${n === undefined ? '' : ` #${n}`} on ${hit.road} (${Math.round(wrap(s.x) / 6)}, ${Math.round(-s.z / 6)})`;
        const one = found.get(name) ?? { name, points: 0, low: 9, high: 0, box: [9999, 0, 9999, 0], paint: '' };
        one.points += 1;
        one.low = Math.min(one.low, hit.high);
        one.high = Math.max(one.high, hit.high);
        one.box = [Math.min(one.box[0], wrap(s.x)), Math.max(one.box[1], wrap(s.x)), Math.min(one.box[2], -s.z), Math.max(one.box[3], -s.z)];
        const { color } = mesh.geometry.attributes;
        if (color) one.paint = [0, 1, 2].map((c) => color.getComponent(index ? index.getX(i) : i, c).toFixed(2)).join('/');
        found.set(name, one);
      }
    }
  };
  day.stage.draw = () => {};
  window.scrolland.restage('anywhere', { a: 640, l: 60, changed: changes.join(',') });
  for (let n = 0; n < 30; n++) day.show(0.3);
  // from afar the landmarks are drawn a little larger than they are
  for (const { object } of day.stage.pieces.pieces) object.scale.setScalar(1);
  day.stage.scene.updateMatrixWorld(true);
  const kinds = new Map();
  for (const piece of day.stage.pieces.pieces) {
    // the simple copy for the distance stands in the same place, and what is hidden is not there
    if (!piece.on || piece.close > 0) continue;
    piece.object.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
      const uv = Object.keys(mesh.material.defines ?? {}).filter((name) => !/SIZE/.test(name)).join('+');
      const label = `${mesh.isInstancedMesh ? `one of ${mesh.count}` : 'mesh'} [${uv}] near ${Math.round(piece.around)}, ${Math.round(piece.along)}`;
      if (/LAND|ROAD|WATER|POOL/.test(uv)) return;
      // the trolley may stand on its own rails
      if (/^RIGID$/.test(uv) && Math.hypot(piece.around - RAIL_WAY.line[0][0], piece.along - RAIL_WAY.line[0][1]) < 1) return;
      const home = mesh.matrixWorld.clone();
      home.elements[12] += (piece.object.userData.baseX ?? 0) - piece.object.position.x;
      kinds.set(uv, (kinds.get(uv) ?? 0) + 1);
      if (!mesh.isInstancedMesh) return sift(mesh, label, home);
      mesh.geometry.computeBoundingSphere();
      for (let n = 0; n < mesh.count; n++) {
        mesh.getMatrixAt(n, matrix);
        matrix.premultiply(home);
        at.setFromMatrixPosition(matrix);
        // far from any road: no need to look at each of its faces
        const near = [-8, -4, 0, 4, 8].some((x) => [-8, -4, 0, 4, 8].some((y) => squares.has(Math.floor(wrap(at.x + x) / 4) * 1000 + Math.floor((-at.z + y) / 4))));
        if (near) sift(mesh, label, matrix, n);
      }
      return null;
    });
  }
  return { triangles, kinds: [...kinds], all: [...found.values()].sort((a, b) => b.points - a.points) };
};

try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const { triangles, all, kinds } = await browser.evaluate(`(${search})('${which}')`);
  console.log(`${which}: ${(triangles / 1e6).toFixed(2)} M triangles near roads looked at; ${kinds.map(([name, n]) => `${name || 'plain'} ${n}`).join(', ')}`);
  console.log(`${all.length} things stick into the way`);
  // a ramp that begins on a crossing touches the road beside it with a few points; anything larger is a fault
  if (all.some((one) => one.points > 100)) process.exitCode = 1;
  for (const one of all.slice(0, most)) console.log(`  ${one.points} points, ${one.low.toFixed(1)} to ${one.high.toFixed(1)} m up, ${one.box.map((v) => v.toFixed(1)).join(' ')}, paint ${one.paint}: ${one.name}`);
} finally {
  await browser.close();
  server.close();
}
