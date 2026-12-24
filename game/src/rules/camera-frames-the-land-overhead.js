// The camera sits low behind the rider and looks up far enough that the land closes overhead in every picture.

/** How far back, how much above the rider and how steeply the camera looks for each way of travelling. */
const FRAMES = {
  bike: { back: 4.6, lift: 0.3, pitch: 0.4, fov: 82, aside: 1.1 },
  walk: { back: 4.4, lift: 0.1, pitch: 0.24, fov: 64, aside: 0.8 },
  air: { back: 5.8, lift: 0.8, pitch: 0.06, fov: 76 },
  climb: { back: 6.4, lift: 0.4, pitch: 0.3, fov: 74, aside: 3.4 },
  punt: { back: 6.4, lift: 0.1, pitch: 0.16, fov: 72, aside: 1 },
  trolley: { back: 6, lift: 0, pitch: 0.16, fov: 72, aside: 1 },
  rope: { back: 5.4, lift: 0, pitch: 0.05, fov: 74, aside: 2.4 },
};

/**
 * Moves the camera's own numbers towards the right frame: speed pulls it back and widens the view, a fall tips it
 * down towards the land that is coming, and the player's own look is added on top.
 */
export function frameTheLandOverhead(camera, rider, look, seconds) {
  const onFoot = rider.mode === 'walk' || rider.mode === 'hop';
  const frame = onFoot ? FRAMES.walk : FRAMES[rider.mode] ?? FRAMES.bike;
  const rush = Math.min(1, Math.max(0, Math.abs(rider.speed) - 7) / 14);
  const ease = 1 - Math.exp(-seconds * 3.2);
  camera.back += ((frame.back + rush * 1.3) * (1 - (look.near ?? 0)) - camera.back) * ease;
  camera.lift += (frame.lift - camera.lift) * ease;
  // the rider keeps a little to the left, so that the road ahead lies open in the picture
  const aside = look.aside ?? (frame.aside ?? 0) * (rider.mode === 'climb' ? rider.ladder.seenFrom : 1);
  camera.aside = (camera.aside ?? 0) + (aside - (camera.aside ?? 0)) * ease;
  camera.fov += (frame.fov + rush * 7 - camera.fov) * ease;
  const falling = rider.mode === 'air' ? Math.max(-0.55, Math.min(0.3, rider.speedUp * 0.022)) : 0;
  const crouching = rider.crouch * 0.16;
  camera.pitch += (frame.pitch + falling + crouching + look.pitch - camera.pitch) * ease;

  const wanted = rider.heading + look.yaw - camera.yaw;
  const turn = Math.atan2(Math.sin(wanted), Math.cos(wanted));
  // on foot the camera only drifts round behind you while you walk away from it
  const follow = onFoot ? (rider.looksOut > 0 || look.isLed ? 3 : rider.speed > 0.5 ? 1.5 * Math.max(0, Math.cos(turn)) : 0) : 3.6;
  camera.yaw += turn * (1 - Math.exp(-seconds * follow)) + (onFoot ? look.turned ?? 0 : 0);
  camera.tilt += (-(rider.lean + rider.bank) * 0.22 - camera.tilt) * ease;
  camera.shake = Math.max(0, camera.shake - seconds * 2.4);
  return camera;
}
