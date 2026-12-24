// Sends riders off in every direction, by every means, and proves nobody falls out of the world or stays hanging.
// node tools/cross-everywhere.mjs [ground|air]   (the two halves can run side by side)
import { AROUND, RADIUS } from '../game/src/rules/the-map-is-the-world-unrolled.js';
import { idle } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';

const STEP = 1 / 30;
const LENGTH = 1440;
const faults = [];
const tally = { rides: 0, seams: 0, middles: 0, leaps: 0, longest: 0, setBacks: 0 };

/** One rider with one habit for a while; returns the seconds spent in the air at the longest. */
function send(words, start, habit, seconds) {
  const game = newGame({});
  const { rider } = game;
  Object.assign(rider, start);
  let air = 0;
  let longest = 0;
  let still = 0;
  let before = rider.around;
  for (let n = 0; n < seconds / STEP; n++) {
    stepTheGame(game, { ...idle(), ...habit(rider, n * STEP) }, STEP);
    if (Math.abs(rider.around - before) > AROUND * 0.9) tally.seams++;
    before = rider.around;
    for (const event of game.events.splice(0)) {
      if (event.kind === 'crossed') tally.middles++;
      if (event.kind === 'leap') tally.leaps++;
      if (event.kind === 'set-back') tally.setBacks++;
    }
    const numbers = [rider.around, rider.along, rider.height, rider.heading, rider.speedAround, rider.speedAlong, rider.speedUp];
    if (!numbers.every(Number.isFinite)) return faults.push(`${words}: not a number at ${n * STEP} s`);
    if (rider.along < 0 || rider.along > LENGTH || rider.height > RADIUS + 1 || rider.height < -8) return faults.push(`${words}: outside at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} high ${rider.height.toFixed(0)}`);
    air = rider.mode === 'air' ? air + STEP : 0;
    longest = Math.max(longest, air);
    still = rider.mode === 'air' && Math.hypot(rider.speedAround, rider.speedAlong, rider.speedUp) < 0.6 ? still + STEP : 0;
    if (still > 12) return faults.push(`${words}: hangs still at ${rider.height.toFixed(0)} m`);
  }
  tally.rides++;
  tally.longest = Math.max(tally.longest, longest);
  if (air > 100) faults.push(`${words}: still in the air after ${air.toFixed(0)} s at ${rider.height.toFixed(0)} m`);
}

const half = process.argv[2] ?? 'both';
for (let turn = 0; turn < 12; turn++) {
  const heading = (turn / 12) * Math.PI * 2;
  for (const [around, along] of half === 'air' ? [] : [[10, 300], [640, 760], [1270, 1100], [320, 60], [900, 1390]]) {
    send(`ride ${around},${along} heading ${turn}`, { around, along, heading }, () => ({ push: 1 }), 60);
    send(`walk ${around},${along} heading ${turn}`, { around, along, heading, mode: 'walk' }, () => ({ push: 1, look: heading, hard: true }), 40);
  }
  for (const up of half === 'ground' ? [] : [40, 55, 62, 70]) {
    const thrown = { around: 200 + turn * 90, along: 720, height: 30, heading, mode: 'air', speedUp: up, speedAround: Math.sin(heading) * 8, speedAlong: Math.cos(heading) * 8 };
    send(`thrown ${up} heading ${turn}`, thrown, () => ({}), 120);
    send(`thrown ${up} heading ${turn}, wings held out`, thrown, (rider, time) => ({ leapNow: time < STEP && !rider.wantsWings, push: 1 }), 160);
    send(`thrown ${up} heading ${turn}, wings and hands off`, thrown, (rider, time) => ({ leapNow: Math.abs(time - 3) < STEP / 2 }), 200);
  }
}
send('still in the very middle', { around: 300, along: 720, height: RADIUS - 0.5, mode: 'air' }, () => ({}), 200);
send('still in the very middle, wings out', { around: 300, along: 720, height: RADIUS - 0.5, mode: 'air', wantsWings: true, wings: 1 }, () => ({}), 200);

console.log(Object.entries(tally).map(([name, value]) => `${name} ${Math.round(value)}`).join(', '));
for (const line of faults.slice(0, 14)) console.log(`  ${line}`);
console.log(faults.length ? `FAIL: ${faults.length} faults` : 'PASS: nobody fell out of the world and nobody stayed hanging');
if (faults.length) process.exitCode = 1;
