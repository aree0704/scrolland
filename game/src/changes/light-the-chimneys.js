// Chimneys and their smoke: it climbs to the middle of the tube, where nothing weighs anything, and spreads out there.
import * as THREE from 'three';
import { RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';
import { landPaint, shared } from '../drawing/land-shader.js';
import { shape } from '../models/shape-kit.js';
import { CHIMNEYS } from '../travel/warm-air-places.js';
import { groundHeight } from '../world/ground.js';
import { hashPair } from '../world/seeded-random.js';

const PUFFS = 26;
const TOP = 17;

const chimneyShape = () => shape((kit) => {
  kit.box(8.4, 4.4, 6.4, { at: [2.6, 0, 0], paint: '#d9a585', foot: 0.3 });
  kit.gable(7.6, 3, 9.2, { at: [2.6, 4.3, 0], turn: [0, Math.PI / 2, 0], paint: '#8f5b50', top: '#b0766a' });
  kit.box(1.4, 2.4, 0.2, { at: [3.4, 0, 3.24], paint: '#5b3a2a' });
  kit.box(1.4, 1.2, 0.2, { at: [5.4, 1.8, 3.24], paint: '#41525c', glow: 1 });
  kit.box(5, 2.6, 5, { at: [-3.4, 0, 0], paint: '#c98f72', foot: 0.3 });
  kit.pillar(2, 1.25, 15, { at: [-3.4, 2.4, 0], paint: '#c98f72', top: '#e2b195', sides: 14 });
  for (const y of [7, 12]) kit.pillar(1.9 - y * 0.03, 1.88 - y * 0.03, 0.7, { at: [-3.4, y, 0], paint: '#f3e2c4', sides: 14 });
  kit.pillar(1.45, 1.65, 1, { at: [-3.4, 16.6, 0], paint: '#8f5b50', sides: 14 });
});

/** Puffs like cauliflowers: seven lobes each, no two alike, lighter on the side of the lamp. */
const smokePaint = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uHigh: { value: 800 }, uAir: shared.uAir },
  vertexShader: /* glsl */ `
    attribute vec2 aPuff; attribute float aSeed; uniform float uHigh; varying float vThick; varying float vAway; varying float vSeed;
    void main() {
      vec4 at = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * at; vThick = aPuff.y; vAway = -at.z; vSeed = aSeed;
      gl_PointSize = min(900., aPuff.x * 3. * projectionMatrix[1][1] * uHigh * .5 / max(.5, -at.z));
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uAir; varying float vThick; varying float vAway; varying float vSeed;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.; float high = -1., body = 0.; vec2 lean = vec2(0.);
      for (int i = 0; i < 7; i++) {
        float n = float(i), a = n * 2.39996 + vSeed * 6.28, own = fract(sin(n * 12.9 + vSeed * 78.2) * 43.7);
        vec2 q = p - vec2(cos(a), sin(a) * .72) * (i == 0 ? 0. : .34 + own * .16); float wide = i == 0 ? .5 : .28 + own * .16, r = length(q) / wide;
        body = max(body, 1. - smoothstep(.8, 1., r)); float z = r < 1. ? wide * sqrt(1. - r * r) + own * .05 : -1.;
        if (z > high) { high = z; lean = q / wide; }
      }
      if (body < .01) discard;
      vec3 c = mix(vec3(.62, .7, .77), vec3(1., .985, .94), smoothstep(-.75, .45, -lean.y * .8 - lean.x * .35 - p.y * .45));
      gl_FragColor = vec4(mix(c, uAir, .4 * (1. - exp(-vAway * .002))), body * vThick * smoothstep(3., 14., vAway));
    }`,
});

/** Adds every chimney. Returns { smoke(time, howLit, wrapTo) } to move the puffs. */
export function lightTheChimneys(pieces, scene) {
  const brick = landPaint({ vertexColors: true, bend: 'rigid', printed: true, grainy: true });
  const model = chimneyShape();
  for (const place of CHIMNEYS) {
    const height = groundHeight(place.around, place.along);
    const mesh = new THREE.Mesh(model, brick);
    mesh.position.set(place.around + 3.4, height - 0.3, -place.along);
    pieces.add(mesh, place.around + 3.4, place.along, 22, { height: height + 6 });
  }
  const count = CHIMNEYS.length * PUFFS;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const puff = new THREE.BufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('aPuff', puff);
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, n) => hashPair(n, 7)), 1));
  const paint = smokePaint();
  const cloud = new THREE.Points(geometry, paint);
  cloud.frustumCulled = false;
  cloud.userData.noShadow = true;
  cloud.renderOrder = 5;
  scene.add(cloud);
  const spot = { x: 0, y: 0, z: 0 };
  return {
    smoke(time, howLit, wrapTo) {
      const roll = shared.uBend.value * RADIUS;
      const middle = shared.uMid.value;
      paint.uniforms.uHigh.value = window.innerHeight * Math.min(1.5, window.devicePixelRatio);
      CHIMNEYS.forEach((place, c) => {
        const lit = place.needs ? howLit(place.needs) : 1;
        const base = groundHeight(place.around, place.along) + TOP;
        for (let n = 0; n < PUFFS; n++) {
          const slot = c * PUFFS + n;
          const age = (n / PUFFS + time * 0.012 + hashPair(c, 1)) % 1;
          if (lit === 0 || age > lit * 1.05) {
            puff.setXY(slot, 0, 0);
            continue;
          }
          // it rises fast at first, slows as it loses its weight, and drifts out into a flat cloud in the middle
          const climb = 1 - Math.pow(1 - Math.min(1, age * 1.35), 1.7);
          const spread = Math.max(0, age - 0.55) * 2.2;
          const swing = Math.sin(age * 7 + c * 2) * (1 + age * 9) + (hashPair(n, 3) - 0.5) * age * 9;
          const around = wrapTo(place.around) + swing + Math.sin(n * 2.4) * spread * 20;
          const along = place.along + Math.cos(n * 2.4) * spread * 40 + age * 11 + (hashPair(n, 4) - 0.5) * age * 8;
          rollTheMapIntoATube(around, base + (RADIUS - 26 - base) * climb, along, roll, middle, spot);
          position.setXYZ(slot, spot.x, spot.y, spot.z);
          puff.setXY(slot, (1.5 + age * 7.5) * (0.62 + hashPair(n, c) * 0.5), Math.min(1, age * 20) * (0.92 - age * 0.4) * Math.min(1, (1 - age) * 7));
        }
      });
      position.needsUpdate = puff.needsUpdate = true;
    },
  };
}
