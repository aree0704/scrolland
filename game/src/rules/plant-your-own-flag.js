// The map is the world: point at any place on the unrolled sheet, and your own flag stands there on the land, with the red line leading to it.
import { wayRound } from './the-map-is-the-world-unrolled.js';

/** Metres on the map within which a finger means the thing itself and not the ground beside it. */
const MEANT = 32;
/** Metres within which you have arrived. */
const ARRIVED = 7;

const between = (a, b) => Math.hypot(wayRound(a.around, b.around), a.along - b.along);

/**
 * What a finger on the open map does. On a door you have a letter for, that letter comes to hand; on your flag, it is taken
 * up again; anywhere else the flag is planted. standsAt gives the nearest dry and open place: { around, along, height }.
 */
export function plantYourOwnFlag(game, finger, letters, standsAt) {
  const { post } = game;
  if (game.flag && between(game.flag, finger) < MEANT) return takeUpYourFlag(game);
  const [door] = post.satchel.map((id) => letters[id]).sort((a, b) => between(a, finger) - between(b, finger));
  if (door && between(door, finger) < MEANT) {
    game.flag = null;
    post.inHand = door.id;
    return { kind: 'letter-picked', letter: door };
  }
  game.flag = flagAt(standsAt(finger));
  return { kind: 'flag-up' };
}

/** The flag as an address, so that every way there is compared just as for a letter. */
export const flagAt = ({ around, along, height }) => ({ id: 'flag', to: 'YOUR OWN FLAG', around, along, height });

/** Folds the flag: the red line goes back to the letter in your hand. */
export function takeUpYourFlag(game) {
  if (!game.flag) return null;
  game.flag = null;
  return { kind: 'flag-down' };
}

/** Where the red line leads: to your own flag while it stands, or else to the address of the letter in hand. */
export const whereYouAreBound = (game, letters) => game.flag ?? letters[game.post.inHand] ?? null;

/** Have you come to your own flag, on wheels or on foot? Then it is folded, and the letters have their turn again. */
export function reachYourFlag(game) {
  const { flag, rider } = game;
  if (!flag || rider.mode === 'air' || between(flag, rider) > ARRIVED || Math.abs(rider.height - flag.height) > 9) return null;
  game.flag = null;
  return { kind: 'flag-reached' };
}
