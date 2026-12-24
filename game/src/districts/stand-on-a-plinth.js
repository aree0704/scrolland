// Puts a footing of stone below a house, so that no corner of it hangs in the air where the ground falls away.
import * as THREE from 'three';
import { shape } from '../models/shape-kit.js';

const DEEP = 2.6;

/** The same shape with a stone footing as wide as its walls. On level ground all of it lies below the grass. */
export function standOnAPlinth(house) {
  const { position } = house.attributes;
  const low = { x: Infinity, z: Infinity };
  const high = { x: -Infinity, z: -Infinity };
  for (let n = 0; n < position.count; n++) {
    if (Math.abs(position.getY(n)) > 0.05) continue;
    low.x = Math.min(low.x, position.getX(n));
    high.x = Math.max(high.x, position.getX(n));
    low.z = Math.min(low.z, position.getZ(n));
    high.z = Math.max(high.z, position.getZ(n));
  }
  // the boathouses stand on posts
  if (low.x > high.x) return house;
  const footing = shape((kit) => {
    const at = [(low.x + high.x) / 2, 0, (low.z + high.z) / 2];
    kit.box(high.x - low.x + 0.1, DEEP, high.z - low.z + 0.1, { at: [at[0], -DEEP, at[2]], paint: '#a99a78', top: '#cbbd98' });
    kit.box(high.x - low.x + 0.34, 0.24, high.z - low.z + 0.34, { at: [at[0], -0.22, at[2]], paint: '#ddd0ad' });
  });
  const whole = new THREE.BufferGeometry();
  for (const [name, { itemSize, array }] of Object.entries(house.attributes)) {
    const added = footing.attributes[name].array;
    const joined = new Float32Array(array.length + added.length);
    joined.set(array);
    joined.set(added, array.length);
    whole.setAttribute(name, new THREE.Float32BufferAttribute(joined, itemSize));
  }
  house.dispose();
  footing.dispose();
  return whole;
}
