// Opens the drawing stage: renderer, scene, fixed pieces, shadows and the final picture, and draws one frame when asked.
import * as THREE from 'three';
import { placeTheCamera } from '../camera/place-the-camera.js';
import { RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { FinalPicture } from './final-picture.js';
import { HeightShadows } from './height-shadows.js';
import { shared } from './land-shader.js';
import { WrappedPieces } from './wrapped-pieces.js';

/** Everything the drawing needs, sized to the window. */
export function openTheStage(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = shared.uAir.value;
  const camera = new THREE.PerspectiveCamera(66, 1.6, 0.12, 2600);
  const pieces = new WrappedPieces(scene);
  const shadows = new HeightShadows(renderer, scene, pieces);
  const picture = new FinalPicture(renderer);
  const stage = { renderer, scene, camera, pieces, shadows, picture, scale: 1 };

  stage.resize = () => {
    const ratio = Math.min(still ? 1 : window.devicePixelRatio, 1.5) * stage.scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    picture.resize(Math.round(window.innerWidth * ratio), Math.round(window.innerHeight * ratio));
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };

  /** Draws one frame from a pose on the flat map; focus is where the sharp shadows are needed. */
  stage.draw = (pose, focus, roll = 1, middle = 0) => {
    renderer.info.reset();
    shared.uBend.value = Math.max(roll, 0.0005) / RADIUS;
    shared.uMid.value = middle;
    if (camera.fov !== pose.fov) { camera.fov = pose.fov; camera.updateProjectionMatrix(); }
    placeTheCamera(camera, pose, roll, middle);
    pieces.arrange(roll < 0.999 ? middle : focus.around, camera, roll, middle);
    shadows.drawNear(focus.around, focus.along, focus.height, focus.half);
    picture.draw(scene, camera);
  };
  return stage;
}
