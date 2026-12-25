// Turns a rider's numbers into a figure on the land: where it stands, how it leans, how wide the wings are.
import { weightAtHeight } from '../rules/weight-fades-with-height.js';

/** Poses a carrier. over: the turn round the tube that the figure still has to make up. look: where the head turns. */
export function poseTheRider(figure, rider, { over = 0, time = 0, seconds = 0, around = rider.around, headTurn = 0, headUp = 0, wave = 0, shows = 0, way = 0 } = {}) {
  const weight = weightAtHeight(rider.height);
  const onWheels = ['bike', 'air', 'trolley', 'punt'].includes(rider.mode);
  const heading = Math.atan2(Math.sin(rider.heading) * Math.cos(over), Math.cos(rider.heading));
  let pitch = 0;
  if (rider.mode === 'bike') pitch = Math.atan(rider.grade ?? 0);
  if (rider.mode === 'air') {
    const level = Math.max(4, Math.hypot(rider.speedAround, rider.speedAlong));
    pitch = Math.max(-0.75, Math.min(0.6, Math.atan2(rider.speedUp, level) * (rider.wings > 0.3 ? 0.75 : 0.4)));
  }
  const bank = rider.mode === 'air' ? rider.bank : 0;
  const lift = rider.mode === 'rope' ? 0 : rider.mode === 'trolley' ? 0.15 : 0;
  figure.root.scale.setScalar(1);
  figure.place(around, rider.height + lift, rider.along, heading, pitch, bank, over);
  const riding = onWheels && rider.mode !== 'trolley' && rider.mode !== 'punt';
  figure.pose({
    riding, speed: riding || ['walk', 'hop'].includes(rider.mode) ? Math.abs(rider.mode === 'air' ? rider.airSpeed : rider.speed) : 0, weight, steer: rider.steer ?? 0, lean: rider.mode === 'bike' ? rider.lean : 0,
    shows, way, poling: rider.mode === 'punt' ? rider.stride * 0.9 : null,
    crouch: rider.crouch, wings: rider.mode === 'air' ? rider.wings : Math.min(rider.wings, 0.99), lift: 0.35 + (1 - weight) * 0.4 + Math.max(-0.2, Math.min(0.4, -rider.speedUp * 0.02)),
    headTurn, headUp: headUp - pitch * 0.6, step: rider.mode === 'climb' ? rider.height * 3 : rider.stride, time, wave, seconds, pedalling: rider.pedalling, tumble: rider.tumble > 0 ? -Math.sin((1.1 - rider.tumble) * 5.7) * 0.35 : 0,
  });
}
