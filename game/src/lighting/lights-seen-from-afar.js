// After dark every window and lantern is a point of light on the other side of the world: the land overhead is the night sky.
import * as THREE from 'three';
import { shared } from '../drawing/land-shader.js';

/** Who lights them: people at home always; the dark town, the margins and the canal only once their letters have come. */
export const LIT_BY = { home: 0, inkwell: 1, margins: 2, canal: 3 };

const paint = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uMid: shared.uMid, uBend: shared.uBend, uLamp: shared.uLamp, uLampReach: shared.uLampReach, uHigh: shared.uPixelsHigh, uLit: { value: new THREE.Vector4(1, 0, 0, 0) } },
  vertexShader: /* glsl */ `
    attribute vec3 aLight; uniform float uMid, uBend, uLamp, uLampReach, uHigh; uniform vec4 uLit; varying vec3 vColor; varying float vHalo;
    void main() {
      float t = (position.x - uMid) * uBend, h = sin(t * .5);
      vec4 at = viewMatrix * vec4(sin(t) / uBend - position.y * sin(t), 2. * h * h / uBend + position.y * cos(t), position.z, 1.);
      float away = length(at.xyz);
      // the light sits behind a wall or a roof: it is drawn some metres nearer on the same line of sight
      float isPaper = step(2.5, aLight.y), far = smoothstep(24., 90., away);
      gl_Position = projectionMatrix * vec4(at.xyz * (1. - min(.5, mix(11., mix(1.2, 11., far), isPaper) / away)), 1.);
      float dark = smoothstep(.72, 1.12, abs(-position.z - uLamp) / uLampReach);
      float lit = dark * (aLight.y < .5 ? uLit.x : aLight.y < 1.5 ? uLit.y : aLight.y < 2.5 ? uLit.z : uLit.w);
      // close by there is a real window or a real lantern; far off the light stays a point that can still be seen
      float grown = aLight.x * projectionMatrix[1][1] * uHigh * .5 / max(1., away), least = uHigh * (aLight.y > 2.5 ? .0135 : .0125);
      vColor = mix(vec3(1., .62, .24), vec3(1., .8, .5), aLight.z) * lit * far * (aLight.y > 2.5 ? 3.6 : 3.2);
      // a paper lantern close by has a wide soft halo in the damp air over the water
      vHalo = isPaper * lit * (1. - far) * .5; grown *= 1. + 4.5 * isPaper * (1. - far);
      gl_PointSize = min(700., max(grown, least));
      if (lit < .01) gl_Position = vec4(2., 2., 2., 1.);
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vColor; varying float vHalo;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard; float soft = (1. - r) * (1. - r);
      gl_FragColor = vec4(vColor * (smoothstep(.22, .0, r) + .2 * soft) + vec3(1., .5, .16) * vHalo * soft * (.35 + .65 * exp(-r * 9.)), 1.);
    }`,
});

/** lights: { around, along, height, size, by, warm }. Returns { shine({ inkwell, margins, canal }, isRolled) }. */
export function lightsSeenFromAfar(scene, lights) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(lights.flatMap(({ around, along, height }) => [around, height, -along]), 3));
  geometry.setAttribute('aLight', new THREE.Float32BufferAttribute(lights.flatMap(({ size, by, warm }) => [size, by, warm]), 3));
  const points = new THREE.Points(geometry, paint());
  points.frustumCulled = false;
  points.userData.noShadow = true;
  points.renderOrder = 4;
  scene.add(points);
  return {
    count: lights.length,
    shine({ inkwell, margins, canal }, isRolled) {
      points.visible = isRolled;
      points.material.uniforms.uLit.value.set(1, inkwell, margins, canal);
    },
  };
}
