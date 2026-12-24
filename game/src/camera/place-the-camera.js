// Puts the drawing camera at a spot in the tube, turned to a given sense of up, looking a given way.
import * as THREE from 'three';

const right = new THREE.Vector3();
const up = new THREE.Vector3();
const ahead = new THREE.Vector3();
const look = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** The three directions of someone whose "up" is turned round the tube by `turn`. */
export function sensesAt(turn, yaw, pitch, tilt = 0) {
  right.set(Math.cos(turn), Math.sin(turn), 0);
  up.set(-Math.sin(turn), Math.cos(turn), 0);
  ahead.set(0, 0, -1);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  look.copy(ahead).multiplyScalar(cy).addScaledVector(right, sy);
  right.multiplyScalar(cy).addScaledVector(ahead, -sy);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  ahead.copy(look).multiplyScalar(cp).addScaledVector(up, sp);
  up.multiplyScalar(cp).addScaledVector(look, -sp);
  if (tilt) {
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    look.copy(right);
    right.multiplyScalar(ct).addScaledVector(up, st);
    up.multiplyScalar(ct).addScaledVector(look, -st);
  }
  return { right, up, ahead };
}

/** Turns the camera; its position is set by the caller. */
export function turnTheCamera(camera, turn, yaw, pitch, tilt) {
  sensesAt(turn, yaw, pitch, tilt);
  basis.makeBasis(right, up, ahead.clone().negate());
  camera.quaternion.setFromRotationMatrix(basis);
  camera.updateMatrixWorld(true);
  return camera;
}
