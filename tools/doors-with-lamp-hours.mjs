// Four doors open only in the light or only in the dark. Arrives at each with the lamp everywhere on its wire, sits down on
// the step, and measures how long a player waits. node tools/doors-with-lamp-hours.mjs
import { LETTERS } from '../game/src/letters/letter-list.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';
import { groundHeight } from '../game/src/world/ground.js';

const STEP = 1 / 60;
const LONGEST = 30;
let wrong = 0;

/** Waits at one door. Returns the seconds until the letter is handed in, and whether W breaks off the waiting. */
function waitAt(letter, along, way) {
  const game = newGame({});
  const { rider, post } = game;
  Object.assign(post, { satchel: [letter.id], inHand: letter.id });
  Object.assign(game.lamp, { along, way });
  Object.assign(rider, { around: letter.around, along: letter.along, height: groundHeight(letter.around, letter.along), mode: 'bike', speed: 0 });
  const isIn = () => post.delivered.includes(letter.id);
  stepTheGame(game, idle(), STEP);
  if (isIn()) return { seconds: 0 };
  stepTheGame(game, idle(), STEP);
  if (game.near?.kind !== 'wait') return { seconds: Infinity, why: 'nobody offers a seat' };
  stepTheGame(game, { ...idle(), use: true }, STEP);
  if (!game.waiting) return { seconds: Infinity, why: 'cannot sit down' };
  // getting up again must work at any time
  const other = { ...game, waiting: { ...game.waiting }, rider: { ...rider } };
  stepTheGame(other, { ...idle(), push: 1 }, STEP);
  if (other.waiting) return { seconds: Infinity, why: 'cannot get up' };
  let t = 0;
  for (; t < 90 && !isIn(); t += STEP) stepTheGame(game, idle(), STEP);
  if (isIn()) stepTheGame(game, idle(), STEP);
  return { seconds: isIn() ? t : Infinity, why: isIn() && game.waiting ? 'the lamp keeps running' : isIn() ? null : 'never opens' };
}

for (const letter of Object.values(LETTERS).filter(({ hours }) => hours)) {
  const waits = [];
  for (const way of [1, -1]) for (let along = 150; along <= 1290; along += 30) {
    const { seconds, why } = waitAt(letter, along, way);
    waits.push(seconds);
    if (why) {
      if (wrong++ < 6) console.log(`  ${letter.id}, lamp at ${along}: ${why}`);
    }
  }
  waits.sort((a, b) => a - b);
  const longest = waits.at(-1);
  if (!(longest < LONGEST)) wrong++;
  console.log(`${longest < LONGEST ? 'ok  ' : 'FAIL'} ${letter.id} (${letter.hours}): open at once ${waits.filter((s) => s === 0).length} of ${waits.length} times, half the waits under ${waits[waits.length >> 1].toFixed(0)} s, the longest ${longest.toFixed(0)} s`);
}
process.exitCode = wrong ? 1 : 0;
