// The two waves that run at the head of the filling canal: a rolling crest, foam before it and spray thrown over it.
import * as THREE from 'three';
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint } from '../drawing/land-shader.js';
import { CANAL, canalAlong } from '../world/land-features.js';
import { hashPair } from '../world/seeded-random.js';

const CREST = 54;
const SPRAY = 70;
const HALF = 7.2;
const matrix = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const place = new THREE.Vector3();
const size = new THREE.Vector3();
const color = new THREE.Color();
const [deep, foam] = [new THREE.Color('#4fc0cc'), new THREE.Color('#ffffff').multiplyScalar(1.15)];

/** Adds both waves. Returns { run(share, time, wrapTo) }: share is how much of the canal is full. */
export function runTheHeadOfTheWater(scene) {
  const paint = landPaint({ vertexColors: false, bend: 'rigid', gloss: 0.4, clear: 0.5, defines: { SOFT: 1, RIM: '0.4' } });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), paint, (CREST + SPRAY) * 2);
  mesh.setColorAt(0, color);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let slot = 0;
  const drop = (around, along, height, sideways, tall, tint) => {
    matrix.compose(place.set(around, height, -along), turn, size.set(sideways, tall, sideways));
    mesh.setMatrixAt(slot, matrix);
    mesh.setColorAt(slot, tint);
    slot++;
  };

  /** One wave; side is -1 or 1, the way round the world it runs. */
  const wave = (share, side, time, wrapTo, strength) => {
    const at = CANAL.sluice + side * share * (AROUND / 2);
    const line = (ahead) => canalAlong((((at + side * ahead) % AROUND) + AROUND) % AROUND);
    const lean = (line(3) - line(-3)) / 6;
    const long = Math.hypot(1, lean);
    const base = wrapTo(((at % AROUND) + AROUND) % AROUND);
    // ahead: metres in front of the wave; across: metres from the middle of the canal
    const spot = (ahead, across) => [base + side * (ahead + across * lean) / long, line(0) + (ahead * lean - across) / long];
    for (let n = 0; n < CREST; n++) {
      const row = n % 3;
      const across = ((Math.floor(n / 3) + 0.5) / (CREST / 3) - 0.5) * 2 * HALF;
      const own = hashPair(n, 17);
      const boil = Math.sin(time * (7 + own * 5) + own * 40);
      const bow = 1.6 * (1 - (across / HALF) ** 2);
      const [x, y] = spot([1.5, 0.1, -1.8][row] + bow + own * 0.6, across);
      const wide = ([0.62, 0.95, 1.15][row] + own * 0.3) * strength;
      drop(x, y, [-0.35, 0.45, 0.05][row] + boil * 0.16 + bow * 0.2, wide, wide * [0.75, 1.15, 0.8][row], color.copy(deep).lerp(foam, [1, 0.94, 0.3][row]));
    }
    for (let n = 0; n < SPRAY; n++) {
      const own = hashPair(n, 23);
      const t = (time * (0.9 + own * 0.5) + hashPair(n, 24)) % 1;
      const [x, y] = spot(0.6 + t * (2 + own * 3.4), (hashPair(n, 25) - 0.5) * 2 * HALF * (1 + t * 0.2));
      const wide = (0.1 + own * 0.24) * (1 - t * 0.6) * strength;
      drop(x, y, 0.5 + 4 * t * (1 - t) * (1.1 + own * 2.6) * strength, wide, wide, color.copy(foam));
    }
  };

  return {
    run(share, time, wrapTo) {
      mesh.visible = share > 0.002 && share < 1;
      if (!mesh.visible) return;
      slot = 0;
      // where the two meet, on the far side of the world, they stand up once and are gone
      const strength = Math.min(1, share * 40) * (share > 0.97 ? 1 + Math.sin(((share - 0.97) / 0.03) * Math.PI) * 1.4 - (share - 0.97) / 0.03 : 1);
      for (const side of [-1, 1]) wave(share, side, time, wrapTo, Math.max(0.01, strength));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}
