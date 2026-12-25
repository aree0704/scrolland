// Opens the drawing stage: renderer, scene, fixed pieces, shadows and the final picture, and draws one frame when asked.
import * as THREE from 'three';
import { AROUND, RADIUS, rollTheMapIntoATube, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { FinalPicture } from './final-picture.js';
import { HeightShadows } from './height-shadows.js';
import { shared } from './land-shader.js';
import { laySoftSpots } from './soft-spots-under-things.js';
import { WrappedPieces } from './wrapped-pieces.js';

const AIR = 0.0022;
const REACH = 760;
const spot = { x: 0, y: 0, z: 0 };
const tableTop = new THREE.Color(0.5, 0.66, 0.7);

/** Everything the drawing needs, sized to the window. */
export function openTheStage(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = shared.uAir.value.clone();
  const camera = new THREE.PerspectiveCamera(66, 1.6, 0.12, 4200);
  const pieces = new WrappedPieces(scene);
  const shadows = new HeightShadows(renderer, scene, pieces);
  const picture = new FinalPicture(renderer);
  const spots = laySoftSpots(scene);
  const stage = { renderer, scene, camera, pieces, shadows, picture, spots, scale: 1, roll: 1, middle: 0 };

  stage.resize = () => {
    const ratio = Math.min(still ? 1 : window.devicePixelRatio, 1.5) * stage.scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    picture.resize(Math.round(window.innerWidth * ratio), Math.round(window.innerHeight * ratio));
    shared.uPixelsHigh.value = window.innerHeight * ratio;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // a canvas of a new size is empty until the next frame, and behind the pause page there is none
    stage.isBlank = true;
  };

  /** Sets how far the map is rolled: 1 is the closed tube, 0 the flat sheet, opened about `middle`. */
  stage.rollTo = (roll, middle) => {
    stage.roll = roll;
    stage.middle = middle;
    const open = 1 - roll;
    shared.uBend.value = Math.max(roll, 0.0005) / RADIUS;
    shared.uMid.value = middle;
    shared.uSheetHalf.value = roll > 0.9995 ? 1e6 : AROUND / 2;
    shared.uAirThick.value = AIR * Math.pow(roll, 3);
    shared.uFarEnd.value = roll;
    shared.uLampReach.value = REACH + open * 9000;
  };

  /** What lies behind everything: the air of this hour, or the table when the map is open. */
  stage.fillTheAir = () => scene.background.copy(shared.uAir.value).lerp(tableTop, Math.min(1, (1 - stage.roll) * 1.6));

  /** The copy of a place that lies nearest to the middle of what is drawn. */
  stage.nearCopy = (around, centre) => centre + wayRound(((centre % AROUND) + AROUND) % AROUND, around);

  /** Is a thing so near the eye that it would fill the picture? Such things duck. */
  stage.tooClose = (around, height, along, reach) => stage.fromEye(around, height, along) < reach;

  /** Metres from the eye to a place as it is bent now. */
  stage.fromEye = (around, height, along) => {
    rollTheMapIntoATube(around, height + 1, along, stage.roll, stage.middle, spot);
    return Math.hypot(spot.x - camera.position.x, spot.y - camera.position.y, spot.z - camera.position.z);
  };

  /** Draws one frame through the stage camera; focus is where the sharp shadows are needed. */
  stage.draw = (focus) => {
    renderer.info.reset();
    rollTheMapIntoATube(focus.around, focus.height + 1.2, focus.along, stage.roll, stage.middle, spot);
    shared.uRider.value.set(spot.x, spot.y, spot.z, stage.roll > 0.98 ? 1 : 0);
    // the light that is carried by night: a lantern on the bow, or one that hangs at the handlebars
    const light = stage.lantern ?? { around: focus.around, along: focus.along, height: focus.height + 1.2 };
    rollTheMapIntoATube(light.around, light.height, light.along, stage.roll, stage.middle, spot);
    shared.uLantern.value.set(spot.x, spot.y, spot.z, stage.roll > 0.98 ? (stage.lantern ? 1 : 0.4) : 0);
    pieces.arrange(focus.around, camera, stage.roll, stage.middle);
    shadows.drawNear(focus.around, focus.along, focus.height, focus.half);
    picture.draw(scene, camera);
    stage.isBlank = false;
  };
  return stage;
}
