// Keeps every fixed piece of the land on the side of the seam nearest to the rider, and hides pieces out of view.
import * as THREE from 'three';
import { AROUND, rollTheMapIntoATube, wayRound } from '../rules/the-map-is-the-world-unrolled.js';

const sphere = new THREE.Sphere();
const frustum = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const spot = { x: 0, y: 0, z: 0 };

/** The list of fixed pieces: each has a middle on the flat map, a reach, and whether it throws a shadow. */
export class WrappedPieces {
  constructor(scene) {
    this.scene = scene;
    this.pieces = [];
  }

  /** Adds a piece. close/far: draw it only between these distances from the camera. */
  add(object, around, along, reach, { height = 8, shadow = true, close = 0, far = Infinity } = {}) {
    object.frustumCulled = false;
    object.userData.baseX = object.position.x;
    this.scene.add(object);
    const piece = { object, around, along, reach, height, shadow, close, far, on: true, inView: true };
    this.pieces.push(piece);
    return piece;
  }

  remove(piece) {
    this.scene.remove(piece.object);
    this.pieces.splice(this.pieces.indexOf(piece), 1);
  }

  shiftAll(shift) {
    for (const { object } of this.pieces) object.position.x = object.userData.baseX + shift;
  }

  /** Moves each piece to the copy nearest to `middle`, and hides what the camera cannot see. */
  arrange(middle, camera, roll, mid) {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const piece of this.pieces) {
      const near = middle + wayRound(((middle % AROUND) + AROUND) % AROUND, piece.around);
      piece.object.position.x = piece.object.userData.baseX + (near - piece.around);
      rollTheMapIntoATube(near, piece.height, piece.along, roll, mid, spot);
      sphere.center.set(spot.x, spot.y, spot.z);
      sphere.radius = piece.reach;
      const away = sphere.center.distanceTo(camera.position);
      piece.inView = away >= piece.close && away < piece.far && frustum.intersectsSphere(sphere);
      piece.object.visible = piece.on && piece.inView;
    }
  }

  showOnlyCasters() {
    const before = this.pieces.map(({ object }) => [object, object.visible, object.position.x]);
    for (const piece of this.pieces) piece.object.visible = piece.on && piece.shadow && piece.close === 0;
    const hidden = this.hideActors();
    return () => {
      for (const [object, visible, x] of before) { object.visible = visible; object.position.x = x; }
      for (const object of hidden) object.visible = true;
    };
  }

  showOnlyNear(around, along, reach) {
    const before = this.pieces.map(({ object }) => [object, object.visible]);
    for (const piece of this.pieces) {
      const away = Math.hypot(wayRound(around, piece.around), along - piece.along);
      piece.object.visible = piece.on && piece.shadow && piece.close === 0 && away < reach + piece.reach;
    }
    const hidden = this.scene.children.filter((object) => object.visible && object.userData.noShadow);
    for (const object of hidden) object.visible = false;
    return () => {
      for (const [object, visible] of before) object.visible = visible;
      for (const object of hidden) object.visible = true;
    };
  }

  hideActors() {
    const fixed = new Set(this.pieces.map((piece) => piece.object));
    const hidden = this.scene.children.filter((object) => object.visible && !fixed.has(object));
    for (const object of hidden) object.visible = false;
    return hidden;
  }
}
