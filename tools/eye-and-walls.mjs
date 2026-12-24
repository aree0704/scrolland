// Does the camera stay out of the houses? Wanders on foot and by bicycle between houses, looking about, and counts how
// long the eye is inside a wall, with and without the rule that brings it nearer. node tools/eye-and-walls.mjs
import { roomForTheEye } from '../game/src/camera/keep-out-of-houses.js';
import { roomOfHouse } from '../game/src/districts/house-room.js';
import { placeHouses } from '../game/src/districts/place-houses.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { nearestRoadPlace, stepTheGame } from '../game/src/play/step-the-game.js';
import { frameTheLandOverhead } from '../game/src/rules/camera-frames-the-land-overhead.js';

const STEP = 1 / 60;
const WALKS = 60;
const SECONDS = 20;
const houses = placeHouses();
let seed = 7;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const count = { steps: 0, before: 0, after: 0, near: 0, jump: 0 };

/** Is the eye in a wall when it keeps this share of its distance? */
function inWall(game, frame, share) {
  const { rider } = game;
  const [sin, cos] = [Math.sin(frame.yaw), Math.cos(frame.yaw)];
  const [back, aside] = [frame.back * share, frame.aside * share];
  return game.walls.isInside(rider.around - sin * back + cos * aside, rider.along - cos * back - sin * aside, rider.height + 1.4, 0.15);
}

for (let n = 0; n < WALKS; n++) {
  const game = newGame({ houses, roomOf: roomOfHouse });
  const { rider } = game;
  const house = houses[Math.floor(chance() * houses.length)];
  Object.assign(rider, { around: house.around, along: house.along });
  Object.assign(rider, nearestRoadPlace(game), { mode: n % 2 ? 'walk' : 'bike' });
  const frame = { back: 4.4, lift: 0, fov: 66, pitch: 0.2, yaw: rider.heading, tilt: 0, shake: 0, aside: 0.8 };
  let room = 1;
  let way = rider.heading;
  let yaw = 0;
  for (let t = 0; t < SECONDS; t += STEP) {
    if (chance() < STEP / 2) way = chance() * 6.28;
    if (chance() < STEP / 3) yaw = (chance() - 0.5) * 5;
    stepTheGame(game, { ...idle(), push: 1, look: way }, STEP);
    game.events.length = 0;
    if (!['walk', 'hop', 'bike'].includes(rider.mode)) continue;
    frameTheLandOverhead(frame, rider, { yaw, pitch: 0, turned: 0 }, STEP);
    const last = room;
    room = roomForTheEye(room, frame, rider, game.walls, STEP);
    count.steps++;
    if (inWall(game, frame, 1)) count.before++;
    if (inWall(game, frame, room)) {
      count.after++;
      if (inWall(game, frame, 0)) count.rider = (count.rider ?? 0) + 1;
      else if (inWall(game, frame, 0.1)) count.nearest = (count.nearest ?? 0) + 1;
      else count.late = (count.late ?? 0) + 1;
    }
    if (room < 0.7) count.near++;
    count.jump = Math.max(count.jump, Math.abs(room - last) * frame.back / STEP);
  }
}

const share = (number) => `${(100 * number / count.steps).toFixed(2)}%`;
const good = count.after < count.before / 8 && count.after / count.steps < 0.005;
console.log(`${good ? 'ok  ' : 'FAIL'} ${WALKS} walks of ${SECONDS} s between houses: the eye would be in a wall ${share(count.before)} of the time, now ${share(count.after)}; it comes near for ${share(count.near)}, at most ${count.jump.toFixed(0)} m/s`);
console.log(`  of that: the rider inside too ${count.rider ?? 0}, nothing nearer to go to ${count.nearest ?? 0}, came too late ${count.late ?? 0} of ${count.steps} steps`);
if (!good) process.exitCode = 1;
