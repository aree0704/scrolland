// The camera sits low behind the rider and looks up far enough that the land closes overhead in every picture.

/** How far back, how high and how steeply the camera looks for each way of travelling. */
const FRAMES = {
  bike: { back: 5.2, up: 1.75, pitch: 0.2, fov: 66 },
  walk: { back: 4.6, up: 1.9, pitch: 0.17, fov: 64 },
  air: { back: 7.6, up: 1.7, pitch: 0.02, fov: 72 },
  climb: { back: 8.5, up: 1.5, pitch: 0.2, fov: 68 },
  punt: { back: 7, up: 2.4, pitch: 0.18, fov: 66 },
  trolley: { back: 6.6, up: 2.2, pitch: 0.18, fov: 66 },
  rope: { back: 7.4, up: 0.8, pitch: 0.05, fov: 72 },
};

/**
 * Moves the camera's own numbers towards the right frame: speed pulls it back and widens the view, a fall tips it
 * down towards the land that is coming, and the player's own look is added on top.
 */
export function frameTheLandOverhead(camera, rider, look, seconds) {
  const frame = FRAMES[rider.mode] ?? (rider.mode === 'hop' ? FRAMES.walk : FRAMES.bike);
  const rush = Math.min(1, Math.max(0, Math.abs(rider.speed) - 7) / 14);
  const ease = 1 - Math.exp(-seconds * 3.2);
  camera.back += (frame.back + rush * 1.3 - camera.back) * ease;
  camera.up += (frame.up - camera.up) * ease;
  camera.fov += (frame.fov + rush * 7 - camera.fov) * ease;
  const falling = rider.mode === 'air' ? Math.max(-0.55, Math.min(0.3, rider.speedUp * 0.022)) : -rider.grade * 0;
  camera.pitch += (frame.pitch + falling + look.pitch - camera.pitch) * ease;
  const turn = Math.atan2(Math.sin(rider.heading + look.yaw - camera.yaw), Math.cos(rider.heading + look.yaw - camera.yaw));
  camera.yaw += turn * (1 - Math.exp(-seconds * (rider.mode === 'walk' || rider.mode === 'hop' ? 2.2 : 3.6)));
  camera.tilt += (-(rider.lean + rider.bank) * 0.22 - camera.tilt) * ease;
  camera.shake = Math.max(0, camera.shake - seconds * 2.4);
  return camera;
}
