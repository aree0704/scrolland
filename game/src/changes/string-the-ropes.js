// Ropes strung straight through the air from one landmark to another, hung with pennants; they grow out from one end.
import * as THREE from 'three';
import { RADIUS } from '../rules/the-map-is-the-world-unrolled.js';
import { ROPES } from '../routes/canal-rail-and-ropes.js';

const inTube = (end) => {
  const turn = end.around / RADIUS;
  return new THREE.Vector3(Math.sin(turn) * (RADIUS - end.height - 2), RADIUS - Math.cos(turn) * (RADIUS - end.height - 2), -end.along);
};
const COLORS = ['#f4ecd6', '#efc65a', '#2f7f88', '#f4ecd6', '#d98d5f', '#5f7687'];

/** Adds all ropes, hidden. Returns { grow(id, share), show(isRolled) }. */
export function stringTheRopes(scene) {
  const made = {};
  for (const rope of ROPES) {
    const a = inTube(rope.a);
    const b = inTube(rope.b);
    const way = b.clone().sub(a);
    const long = way.length();
    const group = new THREE.Group();
    group.position.copy(a);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), way.normalize());
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: '#6b4c30' }));
    line.scale.z = long;
    group.add(line);
    const flags = Math.floor(long / 7);
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1.6, 0, 0, 1.6, 0, -3.6, 0], 3));
    const pennants = new THREE.InstancedMesh(flag, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flags);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    for (let n = 0; n < flags; n++) {
      // pennants hang towards the nearer ground, so they turn over at the middle
      matrix.makeRotationZ(n * 0.05 + (n > flags / 2 ? 0.4 : 0)).setPosition(0, 0, (n + 0.5) * 7);
      pennants.setMatrixAt(n, matrix);
      pennants.setColorAt(n, color.set(COLORS[n % COLORS.length]));
    }
    group.add(pennants);
    group.visible = false;
    group.userData.noShadow = true;
    scene.add(group);
    made[rope.needs] = { group, line, pennants, long, flags, share: 0 };
  }
  let rolled = true;
  return {
    grow(id, share) {
      const rope = made[id];
      rope.share = share;
      rope.group.visible = share > 0 && rolled;
      rope.line.scale.z = Math.max(0.01, share * rope.long);
      rope.pennants.count = Math.floor(share * rope.flags);
    },
    show(isRolled) {
      rolled = isRolled;
      for (const rope of Object.values(made)) rope.group.visible = rolled && rope.share > 0;
    },
  };
}
