// Looks under everything that stands on the land: is there air between its foot and the ground, or a corner that hangs over a slope?
// node tools/nothing-floats.mjs [how many to print]
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const most = Number(process.argv[2] ?? 24);
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
const browser = await openBrowser({ width: 320, height: 200 });

const search = async () => {
  const { day } = window.scrolland;
  const THREE = await import('three');
  const { groundHeight } = await import('./src/world/ground.js');
  const { deckUnder } = await import('./src/roads/bridge-decks.js');
  const { CHANGES } = await import('./src/letters/what-each-delivery-changes.js');
  const wrap = (a) => ((a % 1280) + 1280) % 1280;
  day.stage.draw = () => {};
  window.scrolland.restage('anywhere', { a: 640, l: 60, changed: CHANGES.map((one) => one.id).join(',') });
  for (let n = 0; n < 30; n++) day.show(0.3);
  for (const { object } of day.stage.pieces.pieces) object.scale.setScalar(1);
  day.stage.scene.updateMatrixWorld(true);
  const all = [];
  const v = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const feet = new Map();
  /** The points of a shape that lie lowest: what it stands on. */
  const footOf = (geometry) => {
    if (feet.has(geometry)) return feet.get(geometry);
    const { position } = geometry.attributes;
    let low = Infinity;
    for (let i = 0; i < position.count; i++) low = Math.min(low, position.getY(i));
    const foot = [];
    for (let i = 0; i < position.count; i++) if (position.getY(i) < low + 0.12) foot.push([position.getX(i), position.getY(i), position.getZ(i)]);
    feet.set(geometry, foot);
    return foot;
  };
  const stand = (geometry, whole, label) => {
    let least = Infinity;
    let widest = -Infinity;
    for (const [x, y, z] of footOf(geometry)) {
      v.set(x, y, z).applyMatrix4(whole);
      const around = wrap(v.x);
      const deck = deckUnder(around, -v.z);
      let gap = v.y - groundHeight(around, -v.z);
      if (deck) gap = Math.min(Math.abs(gap), Math.abs(v.y - deck.height));
      least = Math.min(least, gap);
      widest = Math.max(widest, gap);
    }
    all.push({ label, least, widest, place: `${wrap(v.x).toFixed(0)}, ${(-v.z).toFixed(0)}` });
  };
  const kindOf = (mesh) => {
    const box = mesh.geometry.boundingBox ?? (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox);
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map((n) => n.toFixed(1)).join('x');
    return `${mesh.isInstancedMesh ? 'many' : 'one'} ${size}`;
  };
  const fixed = new Set();
  for (const piece of day.stage.pieces.pieces) {
    if (!piece.on || piece.close > 0) continue;
    piece.object.traverse((mesh) => {
      fixed.add(mesh);
      if (!mesh.isMesh || !('RIGID' in (mesh.material.defines ?? {})) || mesh.parent !== day.stage.scene) return;
      const home = mesh.matrixWorld.clone();
      home.elements[12] += (piece.object.userData.baseX ?? 0) - piece.object.position.x;
      if (!mesh.isInstancedMesh) return stand(mesh.geometry, home, kindOf(mesh));
      for (let n = 0; n < mesh.count; n++) {
        mesh.getMatrixAt(n, matrix);
        if (Math.abs(matrix.determinant()) < 1e-4) continue;
        stand(mesh.geometry, matrix.clone().premultiply(home), kindOf(mesh));
      }
      return null;
    });
  }
  // and whatever moves: people, sheep, carts
  day.stage.scene.traverse((mesh) => {
    if (fixed.has(mesh) || !mesh.isInstancedMesh || !mesh.visible || !('RIGID' in (mesh.material.defines ?? {}))) return;
    for (let n = 0; n < mesh.count; n++) {
      mesh.getMatrixAt(n, matrix);
      if (Math.abs(matrix.determinant()) < 1e-4) continue;
      stand(mesh.geometry, matrix.clone().premultiply(mesh.matrixWorld), `moving ${kindOf(mesh)}`);
    }
  });
  const kinds = new Map();
  for (const one of all) {
    const kind = kinds.get(one.label) ?? { label: one.label, count: 0, floating: 0, hanging: 0, sunk: 0, worst: -9, place: '' };
    kind.count += 1;
    if (one.least > 0.12) kind.floating += 1;
    else if (one.widest > 0.6) kind.hanging += 1;
    if (one.widest < -1.2) kind.sunk += 1;
    const bad = Math.max(one.least > 0.12 ? one.least + 1 : -9, one.widest);
    if (bad > kind.worst) Object.assign(kind, { worst: bad, place: `${one.place} (gap ${one.least.toFixed(2)} to ${one.widest.toFixed(2)})` });
    kinds.set(one.label, kind);
  }
  return [...kinds.values()].filter((kind) => kind.floating + kind.hanging + kind.sunk > 0).sort((a, b) => b.floating * 5 + b.hanging - a.floating * 5 - a.hanging);
};

try {
  await browser.goto(`${server.url}/index.html?shot=anywhere`);
  await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
  const kinds = await browser.evaluate(`(${search})()`);
  for (const one of kinds.slice(0, most)) console.log(`${one.label}: of ${one.count}, ${one.floating} float, ${one.hanging} hang over, ${one.sunk} sunk; worst at ${one.place}`);
} finally {
  await browser.close();
  server.close();
}
