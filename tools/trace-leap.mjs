// Prints one leap second by second: node tools/trace-leap.mjs <landmark> <letter> <load> [gear,gear]
import { landmarkById, topHeight } from '../game/src/landmarks/landmark-list.js';
import { LETTERS } from '../game/src/letters/letter-list.js';
import { flyTo, idle, straightTo } from '../game/src/play/autopilot.js';
import { newGame } from '../game/src/play/new-game.js';
import { stepTheGame } from '../game/src/play/step-the-game.js';

const [markId, letterId, load, gear = ''] = process.argv.slice(2);
const mark = landmarkById[markId];
const letter = LETTERS[letterId];
const game = newGame({});
game.post.satchel = Object.keys(LETTERS).filter((id) => id !== letterId).slice(0, Number(load));
game.post.inHand = null;
game.post.gear = gear.split(',').filter(Boolean);
const { rider } = game;
Object.assign(rider, { around: mark.top[0], along: mark.top[1] - 2, height: topHeight(mark), mode: 'bike', spring: 1, heading: letter.along > mark.top[1] ? 0 : Math.PI });
for (let n = 0; n < 16; n++) stepTheGame(game, { ...idle(), leap: true }, 1 / 30);
for (let n = 0; n < 1800; n++) {
  stepTheGame(game, rider.mode === 'air' ? flyTo(rider, letter) : idle(), 1 / 30);
  const events = game.events.splice(0).map((e) => e.kind + (e.manner ?? '')).join(',');
  if (n % 60 === 0 || events) {
    const way = straightTo(rider, letter);
    console.log(`${(n / 30).toFixed(1)} s at ${rider.around.toFixed(0)},${rider.along.toFixed(0)} high ${rider.height.toFixed(0)} up ${rider.speedUp.toFixed(1)} flat ${rider.speed.toFixed(1)} wings ${rider.wings.toFixed(1)} go ${Math.hypot(way.right, way.ahead).toFixed(0)} ${events}`);
  }
  if (events.includes('landed')) break;
}
