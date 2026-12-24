// Everything a traveller can use with one button: ladders, punts, trolleys, rope ends and the post office counter.
import { AROUND } from '../rules/the-map-is-the-world-unrolled.js';
import { STALLS } from '../districts/where-the-markets-stand.js';
import { LANDMARKS, topHeight } from '../landmarks/landmark-list.js';
import { GEAR } from '../rules/stamps-buy-better-gear.js';
import { CROSSINGS } from '../roads/road-network.js';
import { RAIL_WAY, ROPES, wayNeeds } from '../routes/canal-rail-and-ropes.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';

export const POST_OFFICE = { around: 10, along: 32 };

/** The ladder of each landmark, with the place you step off at the top and at the foot. */
export const LADDERS = LANDMARKS.map((mark) => {
  const [around, along] = mark.ladder;
  const from = mark.id === 'bridge' ? 14 : groundHeight(around, along) + (mark.base ?? 0);
  // where the ladder is at each height: it leans on its landmark
  const way = (mark.climb ?? []).map(([up, before]) => [mark.foot + up, mark.along - before]);
  if (way.length) way[0] = [from, along];
  // on the bridge a house stands to the right of the ladder: you are watched from the street
  const seenFrom = mark.id === 'bridge' ? -1 : 1;
  return { id: mark.id, name: mark.name, around, along, from, to: topHeight(mark), way, axis: mark.along, wall: mark.wall, faces: mark.faces ?? 0, end: mark.standAt, looksOut: mark.looksOut, seenFrom };
});

const locks = ['lockA', 'lockB', 'lockC', 'lockD'].map((id) => CROSSINGS[id]);

/** Where you stand to buy: on the road before the middle stall of each market. A district's two markets sell the same. */
export const COUNTERS = STALLS.filter((stall, n) => n % 3 === 1).map(({ around, along, turn, district }) => ({
  kind: 'market', piece: GEAR.find((piece) => piece.district === district), around: (around + Math.sin(turn) * 4 + AROUND) % AROUND, along: along + Math.cos(turn) * 4, reach: 6.5,
})).map((counter) => ({ ...counter, label: `BUY ${counter.piece.name} FOR ${counter.piece.price}\u00a0STAMPS` }));

export const THINGS_TO_USE = [
  ...COUNTERS,
  { kind: 'post', label: 'COLLECT LETTERS', around: POST_OFFICE.around, along: POST_OFFICE.along + 8, reach: 9 },
  ...LADDERS.flatMap((ladder) => [
    { kind: 'ladder', label: `CLIMB ${ladder.name.toUpperCase()}`, around: ladder.around, along: ladder.along, height: ladder.from, reach: 6, ladder },
    { kind: 'ladder', label: 'CLIMB DOWN', around: ladder.end[0], along: ladder.end[1], height: ladder.to, reach: 3.2, ladder, down: true },
  ]),
  ...locks.map(([around]) => ({ kind: 'punt', label: 'TAKE THE PUNT', around: (around + 14) % AROUND, along: canalAlong(around + 14) - 9, reach: 20, needs: wayNeeds.canal })),
  ...[0, RAIL_WAY.line.length - 1].map((n) => ({ kind: 'trolley', label: 'TAKE THE TROLLEY', around: RAIL_WAY.line[n][0], along: RAIL_WAY.line[n][1], reach: 8, needs: wayNeeds.rail, end: n > 0 })),
  ...ROPES.flatMap((rope) => [['a', 'b'], ['b', 'a']].map(([from, to]) => ({ kind: 'rope', label: 'RIDE THE ROPE ACROSS', around: rope[from].around, along: rope[from].along, height: rope[from].height, reach: 7, needs: rope.needs, from: rope[from], to: rope[to] }))),
];
