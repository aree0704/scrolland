// The ways that are not roads, as data: four reaches of canal, the railway line and three ropes through the middle.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { WATER_LINE } from '../rules/change-how-you-travel.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { evenSteps } from '../roads/road-curves.js';
import { CROSSINGS } from '../roads/road-network.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';

const measure = (line) => line.reduce((sum, p, n) => (n ? sum + Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1]) : 0), 0);

const LOCKS = ['lockA', 'lockB', 'lockC', 'lockD'];
/** The canal between two locks; the first and last few metres are the towpath down from the road. */
export const CANAL_WAYS = LOCKS.map((from, n) => {
  const to = LOCKS[(n + 1) % LOCKS.length];
  const start = CROSSINGS[from];
  const end = CROSSINGS[to];
  const first = start[0] + 4;
  const last = start[0] + ((wayRound(start[0], end[0]) + AROUND) % AROUND) + (n === 3 ? 0 : 4);
  const line = [[start[0], start[1]]];
  for (let a = first; a <= last; a += 4) line.push([a, canalAlong(a)]);
  line.push([start[0] + ((wayRound(start[0], end[0]) + AROUND) % AROUND), end[1]]);
  const even = evenSteps(line, 4);
  return { id: `canal-${n + 1}`, kind: 'canal', from, to, line: even, heights: even.map(([a, l]) => (Math.abs(l - canalAlong(a)) < 3.5 ? WATER_LINE : groundHeight(((a % AROUND) + AROUND) % AROUND, l))), length: measure(even), width: 9 };
});

/** The whole ring of the canal for punting: metres along it, and back to a place. */
export const CANAL_RING = evenSteps(Array.from({ length: 321 }, (_, n) => [n * 4, canalAlong(n * 4)]), 4);
export const CANAL_LENGTH = measure(CANAL_RING);

function railLine() {
  const [a0, l0] = CROSSINGS.halt;
  const [a1, l1] = CROSSINGS.halfway;
  const raw = [];
  for (let n = 0; n <= 60; n++) {
    const t = n / 60;
    raw.push([a0 + (a1 - a0) * t + Math.sin(t * Math.PI * 2) * 12, l0 + (l1 - l0) * t]);
  }
  const line = evenSteps(raw, 4);
  const bare = line.map(([a, l]) => Math.max(2.6, groundHeight(a, l)));
  const heights = bare.map((_, n) => {
    let sum = 0;
    let share = 0;
    for (let k = -14; k <= 14; k++) {
      const w = 15 - Math.abs(k);
      sum += bare[Math.max(0, Math.min(bare.length - 1, n + k))] * w;
      share += w;
    }
    return Math.max(sum / share, bare[n]) + 0.3;
  });
  return { line, heights };
}
const rail = railLine();
export const RAIL_WAY = { id: 'rail-1', kind: 'rail', from: 'halt', to: 'halfway', ...rail, length: measure(rail.line), width: 3 };

const end = (id) => {
  const mark = landmarkById[id];
  return { around: mark.top[0], along: mark.top[1], height: topHeight(mark), mark: id };
};
/** Ropes run in a straight line through the air between two landmark tops. */
export const ROPES = [
  { id: 'rope-1', needs: 'rope-crane-bridge', name: 'the crane', a: end('crane'), b: end('bridge') },
  { id: 'rope-2', needs: 'rope-pear-viaduct', name: 'the Pear', a: end('pear'), b: end('viaduct') },
  { id: 'rope-3', needs: 'rope-quill-needle', name: 'the Quill', a: end('quill'), b: end('needle') },
];

export const wayNeeds = { canal: 'canal-fills', rail: 'rail-open' };
