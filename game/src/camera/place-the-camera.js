// Puts the drawing camera at a place on the flat map and turns it the way that place is turned in the tube.
import * as THREE from 'three';
import { RADIUS, rollTheMapIntoATube } from '../rules/the-map-is-the-world-unrolled.js';

const right = new THREE.Vector3();
const up = new THREE.Vector3();
const ahead = new THREE.Vector3();
const look = new THREE.Vector3();
const spot = { x: 0, y: 0, z: 0 };
const basis = new THREE.Matrix4();

/** pose: around, height, along, yaw (0 looks along, positive to the right), pitch, tilt; roll and middle as for the land. */
export function placeTheCamera(camera, pose, roll = 1, middle = 0) {
  rollTheMapIntoATube(pose.around, pose.height, pose.along, roll, middle, spot);
  camera.position.set(spot.x, spot.y, spot.z);
  const turn = (pose.around - middle) * (Math.max(roll, 0.0005) / RADIUS);
  right.set(Math.cos(turn), Math.sin(turn), 0);
  up.set(-Math.sin(turn), Math.cos(turn), 0);
  ahead.set(0, 0, -1);
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  look.copy(ahead).multiplyScalar(cy).addScaledVector(right, sy);
  right.multiplyScalar(cy).addScaledVector(ahead, -sy);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  ahead.copy(look).multiplyScalar(cp).addScaledVector(up, sp);
  up.multiplyScalar(cp).addScaledVector(look, -sp);
  if (pose.tilt) {
    const ct = Math.cos(pose.tilt);
    const st = Math.sin(pose.tilt);
    look.copy(right);
    right.multiplyScalar(ct).addScaledVector(up, st);
    up.multiplyScalar(ct).addScaledVector(look, -st);
  }
  basis.makeBasis(right, up, ahead.negate());
  camera.quaternion.setFromRotationMatrix(basis);
  camera.updateMatrixWorld(true);
  return camera;
}
