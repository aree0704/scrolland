// Follows whoever walks or drives up and down every road for a whole round and looks for a leap from one place to another.
// node tools/nobody-jumps.mjs
import { upAndDown } from '../game/src/life/up-and-down-the-road.js';
import { ROAD_LINES } from '../game/src/roads/road-curves.js';
import '../game/src/world/ground.js';

const FRAME = 1 / 60;
const PACE = 0.5;
let worstStep = [0, ''];
let worstTurn = [0, ''];
let sideways = [0, ''];
for (const road of ROAD_LINES) for (const aside of [1.7, road.width / 2 - 0.4]) {
  let was = null;
  const round = (road.line.length - 2) * 2;
  for (let run = 0; run < round + 2; run += PACE * FRAME) {
    const { middle, across, side, facing } = upAndDown(road, run, aside);
    const at = [middle.around + across[0] * side * aside, middle.along + across[1] * side * aside];
    if (was) {
      const [x, y] = [at[0] - was.at[0], at[1] - was.at[1]];
      const step = Math.hypot(x, y) / FRAME;
      const turn = Math.abs(Math.atan2(Math.sin(facing - was.facing), Math.cos(facing - was.facing))) / FRAME;
      const off = Math.abs(x * Math.cos(facing) - y * Math.sin(facing)) / FRAME;
      if (step > worstStep[0]) worstStep = [step, `${road.id} at ${run.toFixed(2)} of ${round}`];
      if (turn > worstTurn[0]) worstTurn = [turn, `${road.id} at ${run.toFixed(2)} of ${round}`];
      if (off > sideways[0]) sideways = [off, `${road.id} at ${run.toFixed(2)} of ${round}`];
    }
    was = { at, facing };
  }
}
const isSmooth = worstStep[0] < 5 && worstTurn[0] < 4 && sideways[0] < 1.2;
console.log(`${isSmooth ? 'PASS' : 'FAIL'}: at ${PACE * 4} m/s the quickest moment is ${worstStep[0].toFixed(2)} m/s (${worstStep[1]}), the sharpest turn ${worstTurn[0].toFixed(2)} radians a second (${worstTurn[1]}), the most sideways ${sideways[0].toFixed(2)} m/s (${sideways[1]})`);
process.exit(isSmooth ? 0 : 1);
