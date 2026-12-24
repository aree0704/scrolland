// Canvas wings: they turn height into distance, stall when you ask for lift without speed, and flare to a soft landing.
import { FULL_WEIGHT, weightAtHeight } from './weight-fades-with-height.js';

const AREA = 0.0725;
const MOST_LIFT = 1.55;

/**
 * One step on open wings. controls: turn (bank), push (1 noses down for speed, -1 pulls up). lift: warm air, metres a
 * second. The less you weigh, the less lift you need, so near the middle a glide hardly ends.
 */
export function glideOnWings(rider, controls, lift, seconds) {
  const weight = weightAtHeight(rider.height);
  const air = Math.max(0.5, Math.hypot(rider.speedAround, rider.speedAlong, rider.speedUp - lift));
  const flat = Math.hypot(rider.speedAround, rider.speedAlong);
  const climb = Math.atan2(rider.speedUp - lift, Math.max(0.5, flat));
  const pull = FULL_WEIGHT * weight;

  const best = -0.11 - (1 - weight) * 0.02;
  const wanted = controls.push > 0 ? best - 0.55 * controls.push : best - 0.5 * controls.push;
  const press = AREA * air * air;
  const needed = pull * Math.cos(climb) + (wanted - climb) * air * 1.7;
  const share = Math.max(-0.7, Math.min(MOST_LIFT, needed / press));
  rider.stalling = needed / press > MOST_LIFT && weight > 0.12;
  const upward = share * press;
  const slow = press * (0.034 + 0.085 * share * share) + (controls.push < -0.5 && flat < 12 ? 1.2 : 0);

  rider.bank += (controls.turn * 0.85 - rider.bank) * Math.min(1, seconds * 3.2);
  const aside = Math.sin(rider.bank) * Math.max(3.6, Math.min(13, press * 1.1));
  const push = Math.max(0, controls.push) * 0.35 + (weight < 0.2 ? 0.5 * (controls.push > 0 ? 1 : 0) : 0);

  const sin = flat > 0.8 ? rider.speedAround / flat : Math.sin(rider.heading);
  const cos = flat > 0.8 ? rider.speedAlong / flat : Math.cos(rider.heading);
  const ahead = -slow * Math.cos(climb) - upward * Math.sin(climb) + push;
  rider.speedAround += (sin * ahead + cos * aside) * seconds;
  rider.speedAlong += (cos * ahead - sin * aside) * seconds;
  rider.speedUp += (upward * Math.cos(climb) - slow * Math.sin(climb)) * seconds;
  rider.lift = share;
  rider.airSpeed = air;
  turnTheNose(rider, seconds);
  return rider;
}

/** The nose follows the way you fly; with no speed it follows the bars. */
function turnTheNose(rider, seconds) {
  const flat = Math.hypot(rider.speedAround, rider.speedAlong);
  if (flat < 1.2) return;
  let gap = Math.atan2(rider.speedAround, rider.speedAlong) - rider.heading;
  gap = Math.atan2(Math.sin(gap), Math.cos(gap));
  rider.heading += gap * Math.min(1, seconds * 5);
}

/** How a landing goes: 'soft', 'firm' or 'tumble', from how fast the ground comes up and whether the wings are out. */
export function judgeTheLanding(rider) {
  const drop = -rider.speedUp;
  if (drop < 5.5) return 'soft';
  return drop < (rider.wings > 0.5 ? 13 : 11) ? 'firm' : 'tumble';
}
