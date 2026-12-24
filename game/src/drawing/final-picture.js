// The last step of every frame: a soft bloom, printed-ink edges where shapes overlap, and the tone of a sunlit map.
import * as THREE from 'three';
import { pass } from './full-screen-pass.js';
import { ShadedCorners } from './shade-the-corners.js';

const SHRINK = /* glsl */ `
  uniform sampler2D uFrom; uniform vec2 uStep; uniform float uBright; varying vec2 vUv;
  void main() {
    vec3 c = vec3(0.);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) c += min(texture2D(uFrom, vUv + vec2(float(i), float(j)) * uStep).rgb, vec3(6.));
    c /= 9.; float l = max(c.r, max(c.g, c.b)); c *= mix(1., smoothstep(1.05, 2.2, l), uBright);
    gl_FragColor = vec4(c, 1.);
  }`;

const GROW = /* glsl */ `
  uniform sampler2D uFrom, uUnder; uniform vec2 uStep; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(uFrom, vUv).rgb * 4.;
    c += (texture2D(uFrom, vUv + uStep * vec2(1., 0.)).rgb + texture2D(uFrom, vUv - uStep * vec2(1., 0.)).rgb + texture2D(uFrom, vUv + uStep * vec2(0., 1.)).rgb + texture2D(uFrom, vUv - uStep * vec2(0., 1.)).rgb) * 2.;
    c += texture2D(uFrom, vUv + uStep).rgb + texture2D(uFrom, vUv - uStep).rgb + texture2D(uFrom, vUv + uStep * vec2(1., -1.)).rgb + texture2D(uFrom, vUv + uStep * vec2(-1., 1.)).rgb;
    gl_FragColor = vec4(c / 16. + texture2D(uUnder, vUv).rgb, 1.);
  }`;

const FINISH = /* glsl */ `
  uniform sampler2D uPicture, uBloom, uDepth, uCorners; uniform float uCornerInk; uniform vec2 uStep; uniform float uNear, uFar, uInk, uSoft; varying vec2 vUv;
  float far(vec2 p) { float d = texture2D(uDepth, p).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
  vec3 tone(vec3 c) { c *= .82; vec3 low = min(c, vec3(.62)); vec3 high = max(c - .62, 0.); return low + .38 * (1. - exp(-high / .42)); }
  vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  void main() {
    vec3 c = texture2D(uPicture, vUv).rgb;
    float d = far(vUv); vec2 e = uStep * 1.0;
    float l = far(vUv - vec2(e.x, 0.)), r = far(vUv + vec2(e.x, 0.)), u = far(vUv + vec2(0., e.y)), b = far(vUv - vec2(0., e.y));
    float jump = max(max(l, r) - d, max(u, b) - d); float curve = max(abs(l + r - 2. * d), abs(u + b - 2. * d));
    float edge = smoothstep(.035, .11, min(jump, curve) / d) * (1. - smoothstep(260., 620., d));
    c *= mix(vec3(1.), mix(vec3(.2, .19, .27), vec3(1.), texture2D(uCorners, vUv).r), uCornerInk);
    c = mix(c, c * vec3(.22, .2, .26), edge * uInk);
    c += texture2D(uBloom, vUv).rgb * uSoft;
    c = tone(c); vec2 q = vUv - .5; c *= 1. - dot(q, q) * .22;
    c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.29), 0.);
    vec3 s = toScreen(clamp(c, 0., 1.)); s = mix(s, s * s * (3. - 2. * s), .52);
    gl_FragColor = vec4(s, 1.);
  }`;

/** Draws the scene into a wide-range picture, then finishes it onto the canvas. */
export class FinalPicture {
  constructor(renderer, samples = 4) {
    this.renderer = renderer;
    this.samples = samples;
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.screen.frustumCulled = false;
    this.stage = new THREE.Scene();
    this.stage.add(this.screen);
    this.eye = new THREE.Camera();
    this.shrink = pass(SHRINK, { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uBright: { value: 0 } });
    this.grow = pass(GROW, { uFrom: { value: null }, uUnder: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.corners = new ShadedCorners();
    this.finish = pass(FINISH, {
      uCorners: { value: null }, uCornerInk: { value: 0.85 },
      uPicture: { value: null }, uBloom: { value: null }, uDepth: { value: null }, uStep: { value: new THREE.Vector2() },
      uNear: { value: 0.1 }, uFar: { value: 3000 }, uInk: { value: 0.62 }, uSoft: { value: 0.16 },
    });
  }

  resize(width, height) {
    this.main?.dispose();
    this.levels?.forEach((level) => { level.down.dispose(); level.up.dispose(); });
    const depth = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);
    this.main = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: this.samples, depthTexture: depth });
    this.corners.resize(width, height);
    this.levels = [];
    let w = width;
    let h = height;
    for (let n = 0; n < 5; n++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      const make = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
      this.levels.push({ w, h, down: make(), up: make() });
    }
    this.finish.uniforms.uStep.value.set(1 / width, 1 / height);
  }

  run(material, target) {
    this.screen.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.stage, this.eye);
  }

  draw(scene, camera) {
    const { renderer, levels, shrink, grow, finish } = this;
    renderer.setRenderTarget(this.main);
    renderer.render(scene, camera);
    let from = this.main;
    levels.forEach((level, n) => {
      shrink.uniforms.uFrom.value = from.texture;
      shrink.uniforms.uStep.value.set(0.5 / level.w, 0.5 / level.h);
      shrink.uniforms.uBright.value = n === 0 ? 1 : 0;
      this.run(shrink, level.down);
      from = level.down;
    });
    let small = levels.at(-1).down;
    for (let n = levels.length - 2; n >= 0; n--) {
      grow.uniforms.uFrom.value = small.texture;
      grow.uniforms.uUnder.value = levels[n].down.texture;
      grow.uniforms.uStep.value.set(1 / levels[n + 1].w, 1 / levels[n + 1].h);
      this.run(grow, levels[n].up);
      small = levels[n].up;
    }
    finish.uniforms.uCorners.value = this.corners.draw(this.main.depthTexture, camera, (material, target) => this.run(material, target));
    finish.uniforms.uPicture.value = this.main.texture;
    finish.uniforms.uDepth.value = this.main.depthTexture;
    finish.uniforms.uBloom.value = small.texture;
    finish.uniforms.uNear.value = camera.near;
    finish.uniforms.uFar.value = camera.far;
    this.run(finish, null);
  }
}
