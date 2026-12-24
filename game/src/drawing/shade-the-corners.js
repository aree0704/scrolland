// Darkens the places where things meet: under eaves, at the foot of a tree, between a wheel and the road.
import * as THREE from 'three';
import { pass } from './full-screen-pass.js';

const PLACE = /* glsl */ `
  uniform sampler2D uDepth; uniform vec2 uStep, uTan; uniform float uNear, uFar; varying vec2 vUv;
  float far(vec2 p) { float d = texture2D(uDepth, p).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
  vec3 place(vec2 p) { float d = far(p); return vec3((p * 2. - 1.) * uTan * d, -d); }`;

const LOOK_ROUND = /* glsl */ `${PLACE}
  const int LOOKS = 14;
  void main() {
    vec3 here = place(vUv); float d = -here.z;
    if (d > 520.) { gl_FragColor = vec4(1.); return; }
    // the way the surface faces, taken from whichever neighbour lies on the same surface
    vec3 l = here - place(vUv - vec2(uStep.x, 0.)), r = place(vUv + vec2(uStep.x, 0.)) - here;
    vec3 b = here - place(vUv - vec2(0., uStep.y)), t = place(vUv + vec2(0., uStep.y)) - here;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
    float reach = clamp(.55 + d * .022, .55, 7.), wide = min(reach / d / uTan.y * .5, .12);
    vec2 cell = floor(gl_FragCoord.xy); float turn = fract(52.9829189 * fract(dot(cell, vec2(.06711056, .00583715)))) * 6.2832;
    float shut = 0.;
    for (int i = 0; i < LOOKS; i++) {
      float out_ = (float(i) + .5) / float(LOOKS), a = turn + float(i) * 2.39996;
      vec3 v = place(vUv + vec2(cos(a) * uTan.y / uTan.x, sin(a)) * wide * out_) - here;
      float vv = dot(v, v), fall = max(1. - vv / (reach * reach), 0.);
      shut += fall * fall * max(dot(v, n) - d * .0022 - .012, 0.) / sqrt(vv + .0004);
    }
    float open = clamp(1. - shut / float(LOOKS) * 2.6, 0., 1.);
    gl_FragColor = vec4(mix(open, 1., smoothstep(300., 520., d)), 0., 0., 1.);
  }`;

const SMOOTH = /* glsl */ `${PLACE}
  uniform sampler2D uFrom;
  void main() {
    float d = far(vUv), sum = 0., weight = 0.;
    for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) {
      vec2 p = vUv + (vec2(float(i), float(j)) + .5) * uStep; float w = max(1. - abs(far(p) - d) / (d * .02 + .05), .001);
      sum += texture2D(uFrom, p).r * w; weight += w;
    }
    gl_FragColor = vec4(sum / weight, 0., 0., 1.);
  }`;

/** Looks round every point of the picture and finds how shut in it is. */
export class ShadedCorners {
  constructor() {
    const lens = () => ({ uDepth: { value: null }, uStep: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 3000 } });
    this.look = pass(LOOK_ROUND, lens());
    this.smooth = pass(SMOOTH, { ...lens(), uFrom: { value: null } });
  }

  resize(width, height) {
    this.rough?.dispose();
    this.fine?.dispose();
    const make = () => new THREE.WebGLRenderTarget(Math.ceil(width / 2), Math.ceil(height / 2), { depthBuffer: false });
    this.rough = make();
    this.fine = make();
  }

  /** Draws the corners of the scene whose depth is given; run is the painter of one full-screen pass. */
  draw(depth, camera, run) {
    const high = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
    for (const { uniforms } of [this.look, this.smooth]) {
      uniforms.uDepth.value = depth;
      uniforms.uStep.value.set(1 / this.rough.width, 1 / this.rough.height);
      uniforms.uTan.value.set(high * camera.aspect, high);
      uniforms.uNear.value = camera.near;
      uniforms.uFar.value = camera.far;
    }
    run(this.look, this.rough);
    this.smooth.uniforms.uFrom.value = this.rough.texture;
    run(this.smooth, this.fine);
    return this.fine.texture;
  }
}
