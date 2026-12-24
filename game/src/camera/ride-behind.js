// The camera in play: follows the rider in the tube, turns over with them in the middle, and rises above the open map.
import * as THREE from 'three';
import { ALONG, AROUND, RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';
import { frameTheLandOverhead } from '../rules/camera-frames-the-land-overhead.js';
import { turnUpOver } from '../rules/up-turns-over-in-the-middle.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { groundHeight } from '../world/ground.js';
import { turnTheCamera } from './place-the-camera.js';

const spot = { x: 0, y: 0, z: 0 };
const point = new THREE.Vector3();
const flatEye = new THREE.Quaternion();
const eyeAt = new THREE.Vector3();
const wrap = (a) => ((a % AROUND) + AROUND) % AROUND;

export class RideBehind {
  constructor(stage) {
    this.stage = stage;
    this.frame = { back: 5.2, up: 1.75, fov: 66, pitch: 0.2, yaw: 0, tilt: 0, shake: 0 };
    this.sense = { turn: 0, speed: 0 };
  }

  /** Jumps straight to the rider without any easing. */
  settle(rider, look) {
    this.sense.turn = rider.around / RADIUS;
    this.sense.speed = 0;
    this.frame.yaw = rider.heading + look.yaw;
    for (let n = 0; n < 60; n++) frameTheLandOverhead(this.frame, rider, look, 0.1);
  }

  /** One step of the camera's own movement. */
  step(rider, look, seconds) {
    const own = rider.around / RADIUS;
    turnUpOver(this.sense, own, weightAtHeight(rider.height), seconds);
    const lag = own - this.sense.turn;
    const heading = Math.atan2(Math.sin(rider.heading) * Math.cos(lag), Math.cos(rider.heading));
    frameTheLandOverhead(this.frame, { ...rider, heading }, look, seconds);
  }

  /** How much the rider's own "up" is ahead of what the picture shows: the figure is turned back by it. */
  lagOf(rider) {
    const gap = this.sense.turn - rider.around / RADIUS;
    return Math.atan2(Math.sin(gap), Math.cos(gap));
  }

  /** Puts the stage camera where it belongs for this frame. open: how far the map is unrolled, 0 to 1. */
  place(rider, open, time, mapLook = { across: 0, along: 0, near: 0 }) {
    const { stage, frame } = this;
    const { camera, roll, middle } = stage;
    const shift = middle * (Math.max(roll, 0.0005) / RADIUS);
    rollTheMapIntoATube(rider.around, rider.height, rider.along, roll, middle, spot);
    const turn = roll > 0.9995 ? this.sense.turn - shift : (rider.around - middle) * roll / RADIUS + this.lagOf(rider);
    const shake = frame.shake * frame.shake * 0.12;
    const yaw = frame.yaw + Math.sin(time * 37) * shake * 0.2;
    const pitch = frame.pitch + Math.sin(time * 43) * shake * 0.2;
    // the eye stands behind and above the shoulders, on a line that tips only half as far as the look
    const low = pitch * 0.5;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const back = frame.back * Math.cos(low);
    const high = 1.15 + frame.up - frame.back * Math.sin(low);
    const x = -sy * back;
    const side = [Math.cos(turn), Math.sin(turn)];
    camera.position.set(spot.x + side[0] * x - side[1] * high, spot.y + side[1] * x + side[0] * high, spot.z + cy * back);
    this.stayAboveGround(camera, middle, roll);
    if (camera.fov !== frame.fov) {
      camera.fov = frame.fov;
      camera.updateProjectionMatrix();
    }
    turnTheCamera(camera, turn, yaw, pitch, frame.tilt);
    if (open > 0) this.riseAboveTheMap(rider, open, mapLook);
    camera.updateMatrixWorld(true);
  }

  /** Lifts the eye out of hills and lets it stop at the end-papers. */
  stayAboveGround(camera, middle, roll) {
    camera.position.z = Math.max(-ALONG + 1.5, Math.min(-1.5, camera.position.z));
    if (roll < 0.98) return;
    const across = Math.hypot(camera.position.x, camera.position.y - RADIUS);
    const height = RADIUS - across;
    const around = middle + Math.atan2(camera.position.x, RADIUS - camera.position.y) * RADIUS;
    const ground = groundHeight(wrap(around), -camera.position.z) + 0.75;
    if (height >= ground) return;
    const fit = (RADIUS - ground) / across;
    camera.position.x *= fit;
    camera.position.y = RADIUS + (camera.position.y - RADIUS) * fit;
  }

  /** Blends from the rider's shoulder to a place high over the opened sheet, names the right way up. */
  riseAboveTheMap(rider, open, mapLook) {
    const { camera } = this.stage;
    const t = open * open * (3 - 2 * open);
    const tall = Math.max(1, 1.52 / camera.aspect);
    const pitch = -1.12;
    const high = (1180 * tall) * (1 - mapLook.near * 0.62);
    const along = ALONG / 2 + (rider.along - ALONG / 2) * mapLook.near + mapLook.along;
    eyeAt.set(mapLook.across, high * Math.sin(-pitch), -along - high * Math.cos(pitch));
    flatEye.copy(camera.quaternion);
    const from = camera.position.clone();
    const fov = camera.fov;
    camera.fov = fov + (58 - fov) * t;
    camera.updateProjectionMatrix();
    turnTheCamera(camera, 0, Math.PI, pitch, 0);
    camera.quaternion.slerpQuaternions(flatEye, camera.quaternion.clone(), Math.min(1, t * 1.25));
    // rise first, then move out over the sheet: the path never cuts through the rolling land
    const rise = Math.min(1, open * 1.5);
    const lift = rise * rise * (3 - 2 * rise);
    camera.position.set(from.x + (eyeAt.x - from.x) * t, from.y + (eyeAt.y - from.y) * t, from.z + (eyeAt.z - from.z) * (t * 0.7 + lift * 0.3));
  }

  /** Where a place on the land appears: { shown, middle (0 is the centre of the view), x, y in pixels, metres }. */
  view(place, high = 0) {
    const { camera, roll, middle } = this.stage;
    const around = roll > 0.9995 ? place.around : this.stage.nearCopy(place.around, middle);
    rollTheMapIntoATube(around, (place.height ?? groundHeight(wrap(place.around), place.along)) + high, place.along, roll, middle, spot);
    point.set(spot.x, spot.y, spot.z);
    const metres = point.distanceTo(camera.position);
    point.project(camera);
    const ahead = point.z < 1;
    return {
      shown: ahead && Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98, ahead, middle: Math.hypot(point.x, point.y / camera.aspect), metres,
      x: (point.x * 0.5 + 0.5) * window.innerWidth, y: (0.5 - point.y * 0.5) * window.innerHeight,
    };
  }
}
