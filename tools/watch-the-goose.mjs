// How often does the other carrier cross your picture? Rides the round of letters with her at work, and counts her leaps,
// how near she comes, and whether she ever ends in a wall or stays hanging. node tools/watch-the-goose.mjs [minutes]
import { LETTERS } from '../game/src/letters/letter-list.js';
import { OtherCarrier } from '../game/src/people/goose-on-her-round.js';
import { goStraightTo, idle, rideTheRoute } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { straightAcross, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { houses, plants } from './the-whole-land.mjs';

const STEP = 1 / 60;
const minutes = Number(process.argv[2] ?? 20);
const game = newGame({ houses, plants });
const { rider } = game;
const goose = new OtherCarrier(game.land, game.walls, rider);
const other = goose.game.rider;
const seen = { leaps: 0, landed: 0, atTheDoor: 0, inWalls: 0, near: 0, close: 0, steps: 0, longestAway: 0, longestInAir: 0 };
let away = 0;
let inAir = 0;
let mode = other.mode;
for (let t = 0; t < minutes * 60; t += STEP) {
  const next = LETTERS[game.post.inHand];
  const metres = next ? Math.hypot(wayRound(rider.around, next.around), next.along - rider.along) : 0;
  const points = game.route?.points?.map(([a, l]) => [((a % 1280) + 1280) % 1280, l]);
  stepTheGame(game, !next ? idle() : metres > 34 && points ? rideTheRoute(rider, points) : goStraightTo(rider, next, 5), STEP);
  game.events.length = 0;
  goose.step(STEP);
  if (mode !== 'air' && other.mode === 'air') seen.leaps++;
  if (mode === 'air' && other.mode !== 'air') {
    seen.landed++;
    if (Math.hypot(wayRound(other.around, goose.door.around), goose.door.along - other.along) < 90) seen.atTheDoor++;
  }
  mode = other.mode;
  inAir = mode === 'air' ? inAir + STEP : 0;
  seen.longestInAir = Math.max(seen.longestInAir, inAir);
  if (mode !== 'air' && game.walls.isInside(other.around, other.along, other.height, 0.2)) seen.inWalls++;
  if (goose.falling && straightAcross({ ...rider }, goose.falling) < 200) seen.falling = (seen.falling ?? 0) + STEP;
  const far = straightAcross({ ...rider }, { ...other });
  seen.steps++;
  if (far < 260) seen.near++;
  if (far < 90) seen.close++;
  away = far < 260 ? 0 : away + STEP;
  seen.longestAway = Math.max(seen.longestAway, away);
}
const share = (n) => `${((n / seen.steps) * 100).toFixed(0)}%`;
console.log(`${minutes} min: ${seen.leaps} leaps, ${seen.landed} landings, ${seen.atTheDoor} of them near the door; nearer than 260 m ${share(seen.near)} of the time, nearer than 90 m ${share(seen.close)}`);
console.log(`longest out of reach ${seen.longestAway.toFixed(0)} s, longest in the air ${seen.longestInAir.toFixed(0)} s, in a wall ${share(seen.inWalls)}`);
console.log(`${goose.lettersSent ?? 0} of her letters fall to their doors by themselves, for ${(seen.falling ?? 0).toFixed(0)} s nearer than 200 m to you`);
const isGood = seen.leaps >= minutes * 0.8 && goose.lettersSent >= minutes / 4&& seen.longestInAir < 90 && seen.inWalls / seen.steps < 0.002;
console.log(isGood ? 'PASS' : 'FAIL');
process.exitCode = isGood ? 0 : 1;
