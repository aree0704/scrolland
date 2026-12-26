// Is choosing a road worth it? From every door to every other door: which way does the card call the quickest, and by how much?
// On the first morning, with every way open, and with everything the markets sell. A game of routes needs more than one answer.
// node tools/which-way-is-best.mjs
import { LETTERS } from '../game/src/letters/letter-list.js';
import { newGame } from '../game/src/play/new-game.js';
import { compareTheWays } from '../game/src/rules/compare-road-canal-rope-and-leap.js';
import { effectOf, GEAR } from '../game/src/rules/stamps-buy-better-gear.js';
import { groundHeight } from '../game/src/world/ground.js';
import { finishTheLand } from './one-land.mjs';

const doors = Object.values(LETTERS);
/** Less than this is not worth a ladder. */
const WORTH = 5;

function tally(name, { open, gear, letters }) {
  const game = newGame();
  if (open) finishTheLand(game, open);
  const best = {};
  const saved = [];
  let journeys = 0;
  for (const from of doors) {
    const start = { around: from.around, along: from.along, height: groundHeight(from.around, from.along), mode: 'bike', spring: 1 };
    for (const to of doors) {
      if (from === to) continue;
      journeys++;
      const ways = compareTheWays(start, to, letters, game.tools, (id) => effectOf({ gear }, id)).filter((way) => way.open);
      const quickest = ways.reduce((best, way) => (way.seconds < best.seconds ? way : best));
      best[quickest.kind] = (best[quickest.kind] ?? 0) + 1;
      const gain = ways.find((way) => way.kind === 'road').seconds - quickest.seconds;
      if (gain >= WORTH) saved.push(gain);
    }
  }
  saved.sort((a, b) => a - b);
  const share = saved.length / journeys;
  console.log(`${name}: ${saved.length} of ${journeys} journeys (${Math.round(share * 100)}%) have a way that beats the road, by ${Math.round(saved[saved.length >> 1] ?? 0)} s in the middle and ${Math.round(saved.at(-1) ?? 0)} s at most; quickest ${Object.entries(best).map(([kind, times]) => `${kind} ${times}`).join(', ')}`);
  return share;
}

const shares = [
  tally('first morning, four letters', { open: null, gear: [], letters: 4 }),
  tally('first morning, one letter', { open: null, gear: [], letters: 1 }),
  tally('water, rails, bees, three letters', { open: [0, 0, 0], gear: [], letters: 3 }),
  tally('water, rails, bees, all the gear', { open: [0, 0, 0], gear: GEAR.map((piece) => piece.id), letters: 1.5 }),
  tally('wheels, grass, carts, all the gear', { open: [1, 1, 1], gear: GEAR.map((piece) => piece.id), letters: 1.5 }),
];
const isGood = shares[0] >= 0.1 && shares[3] >= 0.33 && shares[4] >= 0.2;
console.log(isGood ? 'PASS' : 'FAIL');
if (!isGood) process.exitCode = 1;
