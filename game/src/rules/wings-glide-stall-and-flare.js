// Canvas wings: they turn height into distance, stall when you ask for lift without speed, and flare to a soft landing.
import { FULL_WEIGHT, weightAtHeight } from './weight-fades-with-height.js';

const AREA = 0.0725;
const MOST_LIFT = 1.55;
/** Under this many metres a second over the ground the air no longer turns the nose. */
const SLOW = 2.5;

/**
 * One step on open wings. controls: turn (bank), push (1 noses down for speed, -1 pulls up). lift: warm air, metres a
 * second. The less you weigh, the less lift you need, so near the middle a glide hardly ends. slippery: under 1 when the
 * canvas is waxed, for a flatter glide.
 */
export function glideOnWings(rider, controls, lift, seconds, slippery = 1) {
  const weight = weightAtHeight(rider.height);
  const air = Math.max(0.5, Math.hypot(rider.speedAround, rider.speedAlong, rider.speedUp - lift));
  const flat = Math.hypot(rider.speedAround, rider.speedAlong);
  const climb = Math.atan2(rider.speedUp - lift, Math.max(0.5, flat));
  const pull = FULL_WEIGHT * weight;

  const best = -0.11 * slippery - (1 - weight) * 0.02;
  const wanted = controls.push > 0 ? best - 0.55 * controls.push : best - 0.5 * controls.push;
  const press = AREA * air * air;
  const needed = pull * Math.cos(climb) + (wanted - climb) * air * 1.7;
  const share = Math.max(-0.7, Math.min(MOST_LIFT, needed / press));
  rider.stalling = needed / press > MOST_LIFT && weight > 0.12;
  const upward = share * press;
  // a steep bank spends height: the lift has to carry you and turn you at once
  const steep = 1 / Math.max(0.4, Math.cos(rider.bank) ** 2);
  const slow = press * (0.034 + 0.085 * share * share * steep) * slippery + (controls.push < -0.5 && flat < 12 ? 1.2 : 0);

  rider.bank += (controls.turn * 0.85 - rider.bank) * Math.min(1, seconds * 3.2);
  const aside = Math.sin(rider.bank) * Math.max(3.6, Math.min(13, press * 1.1));
  const push = Math.max(0, controls.push) * 0.35 + (weight < 0.2 ? 0.5 * (controls.push > 0 ? 1 : 0) : 0);

  const sin = flat > SLOW ? rider.speedAround / flat : Math.sin(rider.heading);
  const cos = flat > SLOW ? rider.speedAlong / flat : Math.cos(rider.heading);
  const ahead = -slow * Math.cos(climb) - upward * Math.sin(climb) + push;
  // the side force turns the flight, it never adds speed
  const turned = Math.atan2(aside * seconds, Math.max(1, flat));
  const pace = flat + ahead * seconds;
  rider.speedAround = pace * (sin * Math.cos(turned) + cos * Math.sin(turned));
  rider.speedAlong = pace * (cos * Math.cos(turned) - sin * Math.sin(turned));
  rider.speedUp += (upward * Math.cos(climb) - slow * Math.sin(climb)) * seconds;
  rider.lift = share;
  rider.airSpeed = air;
  turnTheNose(rider, seconds);
  return rider;
}

/** The nose follows the way you fly; with no speed it follows the bars. */
function turnTheNose(rider, seconds) {
  const flat = Math.hypot(rider.speedAround, rider.speedAlong);
  if (flat < SLOW) {
    // against a wall, or falling straight down: turn away with the bars and the wings bite again
    rider.heading += rider.bank * 1.9 * seconds;
    return;
  }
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
