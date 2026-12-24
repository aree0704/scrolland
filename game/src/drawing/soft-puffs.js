// Smoke, steam and dust: puffs like cauliflowers, seven lobes each, no two alike, lighter on the side of the lamp.
import * as THREE from 'three';
import { RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';
import { hashPair } from '../world/seeded-random.js';
import { shared } from './land-shader.js';

const spot = { x: 0, y: 0, z: 0 };

const puffPaint = (light, shade, close) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uHigh: shared.uPixelsHigh, uAir: shared.uAir, uLamp: shared.uLamp, uLampReach: shared.uLampReach, uLight: { value: new THREE.Vector3(...light) }, uShade: { value: new THREE.Vector3(...shade) }, uClose: { value: new THREE.Vector2(...close) } },
  vertexShader: /* glsl */ `
    attribute vec2 aPuff; attribute float aSeed; uniform float uHigh, uLamp, uLampReach; varying float vThick; varying float vAway; varying float vSeed; varying float vDay;
    void main() {
      vDay = 1. - smoothstep(.62, 1.12, abs(-position.z - uLamp) / uLampReach);
      vec4 at = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * at; vThick = aPuff.y; vAway = -at.z; vSeed = aSeed;
      gl_PointSize = min(900., aPuff.x * 3. * projectionMatrix[1][1] * uHigh * .5 / max(.5, -at.z));
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uAir, uLight, uShade; uniform vec2 uClose; varying float vThick; varying float vAway; varying float vSeed; varying float vDay;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.; float high = -1., body = 0.; vec2 lean = vec2(0.);
      for (int i = 0; i < 7; i++) {
        float n = float(i), a = n * 2.39996 + vSeed * 6.28, own = fract(sin(n * 12.9 + vSeed * 78.2) * 43.7);
        vec2 q = p - vec2(cos(a), sin(a) * .72) * (i == 0 ? 0. : .34 + own * .16); float wide = i == 0 ? .5 : .28 + own * .16, r = length(q) / wide;
        body = max(body, 1. - smoothstep(.8, 1., r)); float z = r < 1. ? wide * sqrt(1. - r * r) + own * .05 : -1.;
        if (z > high) { high = z; lean = q / wide; }
      }
      if (body < .01) discard;
      vec3 c = mix(uShade, uLight, smoothstep(-.75, .45, -lean.y * .8 - lean.x * .35 - p.y * .45)) * mix(vec3(.14, .18, .3), vec3(1.), vDay);
      gl_FragColor = vec4(mix(c, uAir * (.1 + .9 * vDay), .4 * (1. - exp(-vAway * .002))), body * vThick * smoothstep(uClose.x, uClose.y, vAway));
    }`,
});

/** A fixed number of puffs. close: between these two distances from the eye a puff fades in. */
export class SoftPuffs {
  constructor(scene, count, { light = [1, 0.985, 0.94], shade = [0.62, 0.7, 0.77], close = [3, 14] } = {}) {
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.puff = new THREE.BufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('aPuff', this.puff);
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, n) => hashPair(n, 7)), 1));
    this.paint = puffPaint(light, shade, close);
    this.cloud = new THREE.Points(geometry, this.paint);
    this.cloud.frustumCulled = false;
    this.cloud.userData.noShadow = true;
    this.cloud.renderOrder = 5;
    scene.add(this.cloud);
  }

  /** Puts one puff on the land; thick is how solid it looks. */
  set(slot, around, height, along, radius, thick) {
    rollTheMapIntoATube(around, height, along, shared.uBend.value * RADIUS, shared.uMid.value, spot);
    this.position.setXYZ(slot, spot.x, spot.y, spot.z);
    this.puff.setXY(slot, radius, thick);
  }

  hide(slot) {
    this.puff.setXY(slot, 0, 0);
  }

  /** Call once a frame after the puffs are set. */
  done() {
    this.position.needsUpdate = this.puff.needsUpdate = true;
  }
}
