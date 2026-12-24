// Shadows made on the flat map: from the lamp's side, how high is the first thing the light meets? Two maps, near and whole land.
import * as THREE from 'three';
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { shared, SHADE_SIZE } from './land-shader.js';

const heightPaint = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uSun: shared.uSun, uWindow: { value: new THREE.Vector4() } },
  vertexShader: /* glsl */ `
    uniform vec3 uSun; uniform vec4 uWindow; varying float vHigh;
    void main() {
      vec4 at = vec4(position, 1.);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      at = modelMatrix * at; vHigh = at.y;
      vec2 slid = vec2(at.x, -at.z) - at.y * vec2(uSun.x, -uSun.z) / uSun.y;
      gl_Position = vec4((slid - uWindow.xy) / uWindow.zw, 1. - (at.y + 20.) / 130., 1.);
    }`,
  fragmentShader: 'varying float vHigh; void main() { gl_FragColor = vec4(vHigh, 0., 0., 1.); }',
});

function heightTarget(size, wrap) {
  return new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    wrapS: wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, generateMipmaps: false,
  });
}

/** Two shadow maps: one over the whole land for everything that stands still, one sharp window that follows the rider. */
export class HeightShadows {
  constructor(renderer, scene, pieces) {
    this.renderer = renderer;
    this.scene = scene;
    this.pieces = pieces;
    this.wide = heightTarget(SHADE_SIZE.wide, true);
    this.near = heightTarget(SHADE_SIZE.near, false);
    this.camera = new THREE.Camera();
    shared.uShadeWide.value = this.wide.texture;
    shared.uShadeNear.value = this.near.texture;
  }

  draw(target, clear) {
    const { renderer, scene } = this;
    const background = scene.background;
    scene.background = null;
    scene.overrideMaterial = heightPaint;
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color(-50, 0, 0), 1);
    if (clear) renderer.clear();
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    scene.background = background;
  }

  /** Draws the whole land once; again whenever a delivery changes it. */
  drawWholeLand() {
    heightPaint.uniforms.uWindow.value.set(AROUND / 2, ALONG / 2, AROUND / 2, ALONG / 2);
    const autoClear = this.renderer.autoClear;
    this.renderer.autoClear = false;
    const restore = this.pieces.showOnlyCasters();
    [-AROUND, 0, AROUND].forEach((shift, n) => {
      this.pieces.shiftAll(shift);
      this.draw(this.wide, n === 0);
    });
    restore();
    this.renderer.autoClear = autoClear;
    shared.uShadeOn.value = 1;
  }

  /** Draws the sharp window around the rider, with everything that moves. */
  drawNear(around, along, height, half = 62) {
    const slide = 1 / shared.uSun.value.y;
    const texel = (half * 2) / SHADE_SIZE.near;
    const x = Math.round((around - height * shared.uSun.value.x * slide) / texel) * texel;
    const y = Math.round((along + height * shared.uSun.value.z * slide) / texel) * texel;
    heightPaint.uniforms.uWindow.value.set(x, y, half, half);
    shared.uNearWindow.value.set(x, y, half, 1);
    const autoClear = this.renderer.autoClear;
    this.renderer.autoClear = false;
    const restore = this.pieces.showOnlyNear(around, along, half + 50);
    this.draw(this.near, true);
    restore();
    this.renderer.autoClear = autoClear;
  }
}
