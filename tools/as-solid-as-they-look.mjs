// Falls and flies against every landmark from all sides: nobody hangs on it, sticks in it or is thrown off it in one step.
// node tools/as-solid-as-they-look.mjs
import { LANDMARKS, topHeight } from '../game/src/landmarks/landmark-list.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { ALONG, AROUND, wayRound } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { houses, plants } from './the-whole-land.mjs';

const STEP = 1 / 60;
const TRIES = 60;
/** Seconds: from the highest tops a glide with nobody steering well lasts more than a minute. */
const LONGEST = 150;
let seed = 11;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let wrong = 0;

/** One fall or flight. Returns how long it took, the longest sidestep beyond its own speed, and whether it ended on its feet. */
function letGo(mark, wings) {
  const game = newGame({ houses, plants });
  const { rider } = game;
  const [turn, away] = [chance() * 6.283, chance() * (wings ? 60 : 24)];
  const height = mark.foot + 15 + chance() * (topHeight(mark) + 10 - mark.foot - 15);
  const around = (mark.around + Math.cos(turn) * away + AROUND) % AROUND;
  const along = Math.max(8, Math.min(ALONG - 8, mark.along + Math.sin(turn) * away));
  // nobody begins inside the walls, nor in the timbers between the walls and the platform on top of them
  const isUnderTheTop = height < topHeight(mark) + 0.3 && Math.hypot(wayRound(mark.top[0], around), along - mark.top[1]) < mark.top[3] + 3;
  if (isUnderTheTop || game.walls.isInside(around, along, height, 0.5)) return null;
  const back = Math.atan2(wayRound(around, mark.around), mark.along - along);
  Object.assign(rider, { around, along, height, mode: 'air', wings, wantsWings: wings > 0, heading: back, speedAround: Math.sin(back) * 14 * wings, speedAlong: Math.cos(back) * 14 * wings, speedUp: 0 });
  let thrown = 0;
  let where = '';
  for (let t = 0; t < LONGEST; t += STEP) {
    const before = { ...rider };
    stepTheGame(game, wings ? { ...idle(), turn: Math.sin(t) } : idle(), STEP);
    const moved = Math.hypot(wayRound(before.around, rider.around), rider.along - before.along);
    const events = game.events.splice(0);
    if (events.some(({ kind }) => kind === 'set-back')) return { seconds: t, thrown, where };
    const push = moved - Math.hypot(before.speedAround, before.speedAlong) * STEP * 1.6;
    if (push > thrown) [thrown, where] = [push, `${before.around.toFixed(1)}, ${before.along.toFixed(1)}, ${before.height.toFixed(1)} m up`];
    if (rider.mode !== 'air') return { seconds: t, thrown, where };
  }
  return { seconds: LONGEST, thrown, hangs: `${rider.around.toFixed(0)}, ${rider.along.toFixed(0)}, ${rider.height.toFixed(0)} m up` };
}

for (const mark of LANDMARKS) {
  for (const wings of [0, 1]) {
    const all = Array.from({ length: TRIES }, () => letGo(mark, wings)).filter(Boolean);
    const hanging = all.filter((one) => one.hangs);
    const thrown = Math.max(...all.map((one) => one.thrown));
    const good = !hanging.length && thrown < 1.6;
    if (!good) wrong++;
    console.log(`${good ? 'ok  ' : 'FAIL'} ${mark.name}: ${all.length} ${wings ? 'flights' : 'falls'}, ${hanging.length} left hanging, the longest ${Math.max(...all.map((one) => one.seconds)).toFixed(0)} s, pushed aside by ${thrown.toFixed(1)} m at most`);
    for (const one of hanging.slice(0, 3)) console.log(`  hangs at ${one.hangs}`);
    for (const one of all.filter((each) => each.thrown >= 1.6).slice(0, 4)) console.log(`  pushed ${one.thrown.toFixed(1)} m at ${one.where}`);
  }
}
process.exitCode = wrong ? 1 : 0;
