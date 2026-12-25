// The soft dark spot on the ground under everything that moves: wheels, hooves and feet stand on the land instead of floating.
import * as THREE from 'three';
import { shared } from './land-shader.js';

const MOST = 260;
const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const turn = new THREE.Quaternion();
const size = new THREE.Vector3();
const upright = new THREE.Vector3(0, 1, 0);

const paint = () => new THREE.ShaderMaterial({
  // it takes light away from what lies there, whatever its colour
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10,
  uniforms: { uMid: shared.uMid, uBend: shared.uBend },
  vertexShader: /* glsl */ `
    attribute float aDark; uniform float uMid, uBend; varying vec2 vAt; varying float vDark;
    void main() {
      vec4 p = instanceMatrix * vec4(position, 1.); float t = (p.x - uMid) * uBend, h = sin(t * .5); vAt = position.xz * 2.; vDark = aDark;
      vec4 at = viewMatrix * vec4(sin(t) / uBend - p.y * sin(t), 2. * h * h / uBend + p.y * cos(t), p.z, 1.);
      // a road lies a hand's breadth above the ground: the spot comes a little nearer on the same line of sight
      gl_Position = projectionMatrix * vec4(at.xyz * (1. - min(.1, .14 / length(at.xyz))), 1.);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vAt; varying float vDark;
    void main() { float soft = 1. - smoothstep(.12, 1., dot(vAt, vAt)); gl_FragColor = vec4(mix(vec3(1.), vec3(.16, .14, .22), soft * vDark), 1.); }`,
});

/** Lays the spots of one frame. Returns { begin(), under(around, along, height, { wide, long, facing, strength }), done(isShown) }. */
export function laySoftSpots(scene) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 2, 2).rotateX(-Math.PI / 2), paint(), MOST);
  const dark = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
  mesh.geometry.setAttribute('aDark', dark);
  mesh.frustumCulled = false;
  mesh.userData.noShadow = true;
  mesh.renderOrder = 1;
  scene.add(mesh);
  let count = 0;
  return {
    begin() {
      count = 0;
    },
    under(around, along, height, { wide = 0.9, long = wide, facing = 0, strength = 0.6 } = {}) {
      if (count >= MOST || strength < 0.02) return;
      turn.setFromAxisAngle(upright, -facing);
      mesh.setMatrixAt(count, matrix.compose(place.set(around, height + 0.13, -along), turn, size.set(wide, 1, long)));
      dark.array[count++] = strength;
    },
    done(isShown) {
      mesh.count = count;
      mesh.visible = isShown && count > 0;
      mesh.instanceMatrix.needsUpdate = dark.needsUpdate = true;
    },
  };
}
