// Raises all eight landmarks on the land and keeps their moving parts turning.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { groundHeight } from '../world/ground.js';
import { buildBridgeStreet } from './bridge-street.js';
import { buildGreatMill } from './great-mill.js';
import { buildHelterTower } from './helter-tower.js';
import { landmarkById } from './landmark-list.js';
import { buildViaductHalf } from './meeting-viaduct.js';
import { buildTheNeedle } from './the-needle.js';
import { buildThePear } from './the-pear.js';
import { buildTheQuill } from './the-quill.js';
import { buildTierwickCrane } from './tierwick-crane.js';

const BUILDERS = {
  hill: buildHelterTower, crane: buildTierwickCrane, mill: buildGreatMill, bridge: buildBridgeStreet,
  quill: buildTheQuill, pear: buildThePear, needle: buildTheNeedle,
};

/** Adds every landmark. Returns { turning, leaves }: the parts that move by themselves and the drawbridge. */
export function raiseTheLandmarks(pieces) {
  // landmarks keep more of their colour through the air than the fields behind them
  const rigid = landPaint({ vertexColors: true, bend: 'rigid', grainy: true, clear: 0.5 });
  const bent = landPaint({ vertexColors: true, grainy: true, clear: 0.5 });
  const turning = [];
  const leaves = [];
  const put = (part, around, height, along) => {
    const mesh = new THREE.Mesh(part.geometry, part.bend === 'land' ? bent : rigid);
    mesh.position.set(around + part.at[0], height + part.at[1], -along + part.at[2]);
    if (part.turns) {
      mesh.rotation[part.turns.axis] = part.turns.rest ?? 0;
      turning.push({ mesh, ...part.turns });
    }
    if (part.leaf) leaves.push({ mesh, side: part.leaf });
    return pieces.add(mesh, around + part.at[0], along - part.at[2], part.reach * 1.5, { height: height + part.at[1] + part.reach * 0.4, shadow: true });
  };
  for (const [id, build] of Object.entries(BUILDERS)) {
    const mark = landmarkById[id];
    for (const part of build()) put(part, mark.around, mark.foot, mark.along);
  }
  for (const around of [1120, 480]) {
    const foot = groundHeight(around, 1180);
    put(buildViaductHalf(foot), around, foot, 1180);
  }
  return { turning, leaves };
}

/** Turns sails and cranes, and lowers or raises the drawbridge (open 1 = down, traffic can cross). */
export function moveTheLandmarks({ turning, leaves }, time, bridgeDown) {
  for (const part of turning) {
    part.mesh.rotation[part.axis] = part.swing ? part.rest + Math.sin(time * part.speed) * part.swing : time * part.speed;
  }
  for (const { mesh, side } of leaves) mesh.rotation.z = -side * (1 - bridgeDown) * 1.08;
}
