// Plays every sound of the game into a buffer, without loudspeakers, and measures it: nothing silent, nothing that hurts.
// node tools/hear-the-sounds.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const server = await serveFolder(join(here, 'game'));
const browser = await openBrowser({ width: 320, height: 200 });

/** Runs in the page. Returns [name, peak, loudness] for each sound. */
const listen = async () => {
  const [{ openTheSound }, { BellsStampsAndSprings }, { WindAndWheels }, { TuneForTheRoad }] = await Promise.all(['open-the-sound', 'bells-stamps-and-springs', 'wind-and-wheels', 'a-tune-for-the-road'].map((name) => import(`/src/audio/${name}.js`)));
  const record = async (name, seconds, play) => {
    const tape = new OfflineAudioContext(1, 44100 * seconds, 44100);
    window.AudioContext = function Tape() { return tape; };
    const sound = openTheSound(0.7);
    tape.resume = () => Promise.resolve();
    sound.wake();
    delete tape.resume;
    play(sound, tape);
    const data = (await tape.startRendering()).getChannelData(0);
    let [peak, sum, broken] = [0, 0, false];
    for (const value of data) {
      if (!Number.isFinite(value)) broken = true;
      peak = Math.max(peak, Math.abs(value));
      sum += value * value;
    }
    return [name, broken ? NaN : peak, Math.sqrt(sum / data.length)];
  };
  const events = [{ kind: 'leap' }, { kind: 'hop' }, { kind: 'wings-open' }, { kind: 'wings-shut' }, { kind: 'landed', drop: 3 }, { kind: 'landed', drop: 14 }, { kind: 'crossed' }, { kind: 'bump' }, { kind: 'delivered' }, { kind: 'answered' }, { kind: 'change-done' }, { kind: 'collected' }, { kind: 'find' }, { kind: 'climb-noted' }, { kind: 'market', answer: 'bought' }, { kind: 'market', answer: 9 }, { kind: 'bell' }, { kind: 'bell', thing: {} }, { kind: 'door-shut' },
    { kind: 'flag-up' }, { kind: 'flag-down' }, { kind: 'flag-reached' }, { kind: 'letter-let-go' }, { kind: 'letter-came-back' }];
  const out = [];
  for (const event of events) out.push(await record(`${event.kind}${event.drop ?? ''}${event.answer ?? ''}${event.thing ? ' and an answer' : ''}`, 2, (sound) => new BellsStampsAndSprings(sound).tell(event)));
  const rider = { mode: 'bike', speed: 9, airSpeed: 9, height: 2, wings: 0, spring: 0.5, surface: 'road', freewheel: false, skid: 0, bank: 0, lift: 0 };
  const travel = { 'on the road': rider, 'on grass': { ...rider, surface: 'grass' }, 'through a hedge': { ...rider, surface: 'grass', leaves: 1 }, 'a fast glide': { ...rider, mode: 'air', wings: 1, airSpeed: 24, speed: 24, height: 60 }, 'no weight': { ...rider, mode: 'air', wings: 1, airSpeed: 20, speed: 20, height: 203 } };
  for (const [name, one] of Object.entries(travel)) out.push(await record(name, 3, (sound) => new WindAndWheels(sound).hear(one, 1 - one.height / 204, 0.016, false)));
  out.push(await record('the tune', 12, (sound, tape) => {
    const tune = new TuneForTheRoad(sound);
    tune.play(1, false);
    for (let t = 0.25; t < 11.9; t += 0.25) tape.suspend(t).then(() => { tune.play(1, false); tape.resume(); });
  }));
  return JSON.stringify(out);
};

let wrong = 0;
try {
  await browser.goto(`${server.url}/styles/screen.css`);
  for (const [name, peak, loud] of JSON.parse(await browser.evaluate(`(${listen})()`))) {
    // the weightless middle is meant to be silent
    const isGood = name === 'no weight' ? peak < 0.05 : peak > 0.01 && peak < 0.95;
    if (!isGood) wrong++;
    console.log(`${isGood ? 'ok  ' : 'FAIL'} ${name}: peak ${Number(peak).toFixed(3)}, loudness ${loud.toFixed(4)}`);
  }
} finally {
  await browser.close();
  await server.close?.();
}
process.exitCode = wrong ? 1 : 0;
