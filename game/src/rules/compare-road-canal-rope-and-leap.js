// For the letter in hand: every honest way to its door with its real cost, so that choosing a road is the game.
import { heightNeededWithLetters } from './a-full-satchel-is-heavier.js';
import { ROAD_PACE } from './beat-the-road-and-be-paid-for-it.js';

/**
 * Lists the ways to an address. tools: { findWay(from, to, kinds), across(from, to), climbs, ropes, isOpen, round }.
 * Each option: { kind, label, metres, cost, points, open, start }. Closed ways are shown with what would open them.
 * letters: how many the satchel feels like. stronger: what a bought spring adds to a leap.
 */
export function compareTheWays(from, address, letters, tools, stronger = 1) {
  const options = [];
  const road = tools.findWay(from, address, ['road']);
  if (road) options.push({ kind: 'road', label: 'BY ROAD', metres: road.length, cost: `${minutes(road.length / ROAD_PACE)} by bicycle`, points: road.points, open: true });

  const need = heightNeededWithLetters(letters, stronger);
  const across = tools.across(from, address);
  const opposite = Math.abs(tools.round(from.around, address.around)) > 300;
  if (opposite) {
    const high = from.height >= need;
    const climb = high ? null : nearestClimb(from, need, tools);
    options.push({
      kind: 'leap', label: 'ACROSS', metres: across, need, high, climb, open: true,
      cost: high ? 'HIGH ENOUGH: LEAP' : `NEED ${need} m OF HEIGHT`, points: climb?.way?.points ?? null,
    });
  }
  for (const [kind, label, dry] of [['canal', 'BY CANAL', 'dry: the miller holds the sluice'], ['rail', 'BY RAIL', 'line shut: see the station master']]) {
    const way = tools.findWay(from, address, ['road', kind]);
    const used = way?.ids.some((id) => id.startsWith(kind));
    if (used) options.push({ kind, label, metres: way.length, cost: kind === 'canal' ? 'no hills, no hurry' : 'pump and roll', points: way.points, open: true });
    else if (!tools.isOpen(kind)) {
      // a way that is being made at this moment says how far it has come
      const grown = tools.howFar(kind);
      const coming = kind === 'canal' ? 'the water is on its way round' : 'the points are being set';
      options.push({ kind, label, metres: null, cost: grown > 0 ? coming : dry, grown, points: null, open: false });
    }
  }
  for (const rope of tools.ropes) {
    if (!tools.isOpen(rope.needs)) continue;
    const ends = tools.across(rope.a, from) < tools.across(rope.b, from) ? [rope.a, rope.b] : [rope.b, rope.a];
    const first = tools.findWay(from, ends[0], ['road']);
    const last = tools.findWay(ends[1], address, ['road']);
    if (!first || !last) continue;
    const metres = first.length + tools.across(...ends) + last.length;
    if (metres < (road?.length ?? Infinity) * 1.1) options.push({ kind: 'rope', label: 'BY ROPE', metres, cost: `climb ${rope.name}`, points: first.points, open: true });
  }
  return options.sort((a, b) => b.open - a.open);
}

/** The nearest place that is high enough to leap from, with the road to its foot. */
export function nearestClimb(from, need, tools) {
  let best = null;
  for (const climb of tools.climbs) {
    if (climb.height < need) continue;
    const way = tools.findWay(from, climb, ['road']);
    if (way && (!best || way.length < best.way.length)) best = { ...climb, way };
  }
  return best;
}

function minutes(seconds) {
  const whole = Math.round(seconds);
  return whole < 60 ? `${whole} s` : `${Math.floor(whole / 60)} min ${String(whole % 60).padStart(2, '0')} s`;
}
