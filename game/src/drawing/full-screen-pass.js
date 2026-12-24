// Makes the material of one full-screen step: a plain sheet over the whole picture with a paint of its own.
import * as THREE from 'three';

const PLAIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** A material that covers the picture and ignores depth. */
export const pass = (fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({ vertexShader: PLAIN, fragmentShader, uniforms, depthTest: false, depthWrite: false });
