// Where the hare looks: up along the way to the address, at a goose close by, or wherever the player turns the view.
import { RADIUS, wayRound } from '../rules/the-map-is-the-world-unrolled.js';

const IN_SIGHT = 0.95;
const within =(low, high, value) => Math.max(low, Math.min(high, value));
/** An angle as the shorter turn, from minus half a round to half a round. */
const shorter = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Turns head { turn, up } smoothly towards what is worth looking at. */
export function lookUpTheWay(head, { rider, letter, goose, look }, seconds) {
  // whoever walks the view round to the front is looked at, half way; otherwise the head follows the view as far as a neck can
  const isFaced = Math.abs(shorter(look.yaw)) > 2;
  let turn = isFaced ? shorter(look.yaw + Math.PI) * 0.6 : within(-1.35, 1.35, look.yaw * 0.8);
  let up = isFaced ? 0.12 : look.pitch * 0.6;
  if (letter && !isFaced && Math.abs(turn) < 0.2) {
    const across = wayRound(rider.around, letter.around) / RADIUS;
    // the eyes follow the road up its side of the world, not the short way through the air
    const way = Math.atan2(across, (letter.along - rider.along) / RADIUS) - rider.heading;
    turn = within(-1.05, 1.05, shorter(way) * 0.85);
    up = Math.min(0.5, Math.abs(across) * 0.2);
  }
  // a goose close by is worth a look, unless she is so far round that the road would be lost from sight
  const aside = wayRound(rider.around, goose.around);
  const ahead = goose.along - rider.along;
  const near = Math.hypot(aside, ahead, goose.height - rider.height);
  const towards = shorter(Math.atan2(aside, ahead) - rider.heading);
  if (near < 24 && Math.abs(towards) < IN_SIGHT) {
    turn = towards;
    up = within(-0.1, 0.6, (goose.height - rider.height) / Math.max(6, near));
  }
  const ease = 1 - Math.exp(-seconds * 4);
  head.turn += (turn - head.turn) * ease;
  head.up += (up - head.up) * ease;
}
