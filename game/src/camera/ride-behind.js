// The camera in play: follows the rider in the tube, turns over with them in the middle, and rises above the open map.
import * as THREE from 'three';
import { ALONG, AROUND, RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';
import { frameTheLandOverhead } from '../rules/camera-frames-the-land-overhead.js';
import { turnUpOver } from '../rules/up-turns-over-in-the-middle.js';
import { weightAtHeight } from '../rules/weight-fades-with-height.js';
import { groundHeight } from '../world/ground.js';
import { eyeOverFeet, roomForTheEye } from './keep-out-of-houses.js';
import { turnTheCamera } from './place-the-camera.js';

const spot = { x: 0, y: 0, z: 0 };
const point = new THREE.Vector3();
const flatEye = new THREE.Quaternion();
const eyeAt = new THREE.Vector3();
/** The ways to travel on which a wall can come between the rider and the eye. */
const WALLS_NEAR = new Set(['bike', 'walk', 'hop', 'air', 'climb']);
const wrap = (a) => ((a % AROUND) + AROUND) % AROUND;

export class RideBehind {
  constructor(stage) {
    this.stage = stage;
    this.frame = { back: 5.2, lift: 0, fov: 66, pitch: 0.2, yaw: 0, tilt: 0, shake: 0 };
    this.sense = { turn: 0, speed: 0 };
    this.room = 1;
  }

  /** Jumps straight to the rider without any easing. */
  settle(rider, look, walls = null) {
    this.sense.turn = rider.around / RADIUS;
    this.sense.speed = 0;
    this.room = 1;
    this.frame.yaw = rider.heading + look.yaw;
    for (let n = 0; n < 60; n++) frameTheLandOverhead(this.frame, rider, look, 0.1);
    if (walls) this.room = roomForTheEye(1, this.frame, rider, walls, 1);
  }

  /** One step of the camera's own movement. */
  step(rider, look, seconds, walls = null) {
    const own = rider.around / RADIUS;
    turnUpOver(this.sense, own, weightAtHeight(rider.height), seconds);
    const lag = own - this.sense.turn;
    const heading = Math.atan2(Math.sin(rider.heading) * Math.cos(lag), Math.cos(rider.heading));
    frameTheLandOverhead(this.frame, { ...rider, heading }, look, seconds);
    if (walls) this.room = WALLS_NEAR.has(rider.mode) ? roomForTheEye(this.room, this.frame, rider, walls, seconds) : 1;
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
    // the eye sinks as it looks up, so that the rider keeps the same place low in the picture
    const inAir = rider.mode === 'air' || rider.mode === 'rope';
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const back = frame.back * this.room;
    const high = eyeOverFeet({ lift: frame.lift, pitch }, back, inAir);
    // a step to the side leaves the rider at one edge of the picture and the road at the other
    const aside = (frame.aside ?? 0) * this.room;
    const x = -sy * back + cy * aside;
    const side = [Math.cos(turn), Math.sin(turn)];
    camera.position.set(spot.x + side[0] * x - side[1] * high, spot.y + side[1] * x + side[0] * high, spot.z + cy * back + sy * aside);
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
    const ground = groundHeight(wrap(around), -camera.position.z) + 0.55;
    if (height >= ground) return;
    const fit = (RADIUS - ground) / across;
    camera.position.x *= fit;
    camera.position.y = RADIUS + (camera.position.y - RADIUS) * fit;
  }

  /** Blends from the rider's shoulder to a place high over the opened sheet; what lay ahead of the rider is now up. */
  riseAboveTheMap(rider, open, mapLook) {
    const { camera } = this.stage;
    // the eye is up there well before the sheet lies flat, so that you see it open
    const early = Math.min(1, open * 1.9);
    const t = early * early * (3 - 2 * early);
    const tall = Math.max(1, 1.52 / camera.aspect);
    // half way it looks in at the end of the opening roll, at last almost straight down
    const pitch = -0.5 - 0.68 * open;
    // when it lies flat the whole sheet is on the table, from edge to edge
    const flat = Math.max(0, open * 2 - 1) * (1 - mapLook.near);
    const high = (1420 * tall) * (1 - mapLook.near * 0.62) * (1 + flat * 0.13);
    const along = ALONG / 2 + (rider.along - ALONG / 2) * mapLook.near + mapLook.along - flat * 45;
    eyeAt.set(mapLook.across, high * Math.sin(-pitch), -along + high * Math.cos(pitch));
    flatEye.copy(camera.quaternion);
    const from = camera.position.clone();
    const fov = camera.fov;
    camera.fov = fov + (58 - fov) * t;
    camera.updateProjectionMatrix();
    turnTheCamera(camera, 0, 0, pitch, 0);
    camera.quaternion.slerpQuaternions(flatEye, camera.quaternion.clone(), Math.min(1, t * 1.25));
    // rise first, then move out over the sheet: the path never cuts through the rolling land
    const rise = Math.min(1, open * 1.5);
    const lift = rise * rise * (3 - 2 * rise);
    camera.position.set(from.x + (eyeAt.x - from.x) * t, from.y + (eyeAt.y - from.y) * t, from.z + (eyeAt.z - from.z) * (t * 0.7 + lift * 0.3));
  }

  /** The other way about, while the map lies flat: which place is under a point of the page? Null beside the sheet. */
  placeUnder(x, y) {
    const { camera, middle } = this.stage;
    point.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const { position } = camera;
    const at = { across: 0, along: 0 };
    let ground = 0;
    // the hills stand up from the sheet: a few steps find the slope the finger lies on
    for (let n = 0; n < 6; n++) {
      const far = (ground - position.y) / point.y;
      at.across = position.x + point.x * far;
      at.along = -(position.z + point.z * far);
      if (Math.abs(at.across) > AROUND / 2 || at.along < 0 || at.along > ALONG) return null;
      ground = groundHeight(wrap(middle + at.across), at.along);
    }
    return { around: wrap(middle + at.across), along: at.along };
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
