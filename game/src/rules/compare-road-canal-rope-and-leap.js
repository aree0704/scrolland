// For the letter in hand: every honest way to its door with its real cost, so that choosing a road is the game.
import { heightNeededWithLetters } from './a-full-satchel-is-heavier.js';
import { markWhatBeatsTheRoad, secondsAcross, secondsByRope, secondsForTheWay } from './every-way-has-its-honest-time.js';

/** Metres of road below which a door counts as next door. */
const NEAR = 160;

/**
 * Lists the ways to an address. tools: { findWay(from, to, kinds), across(from, to), climbs, ropes, isOpen, round }.
 * Each option: { kind, label, metres, seconds, cost, points, open, beatsTheRoad }. Closed ways are shown with what would open them.
 * letters: how many the satchel feels like. effect(id): what a bought piece of gear does. chosen: the way already picked.
 */
export function compareTheWays(from, address, letters, tools, effect = () => 1, chosen = null) {
  const options = [];
  const stronger = effect('spring');
  const road = tools.findWay(from, address, ['road']);
  if (road) options.push({ kind: 'road', label: 'BY ROAD', metres: road.length, seconds: secondsForTheWay(road.metres), cost: 'by bicycle', points: road.points, open: true });

  const need = heightNeededWithLetters(letters, stronger);
  const across = tools.across(from, address);
  // whoever is well up in the air is on the way across already, whichever side is nearer by now
  const isFlying = from.mode === 'air' && from.height > 40;
  const high = isFlying || (from.height >= need && liesAcross(from, address, tools.round));
  // nobody climbs a tower for a door that is just down the road, unless they have set their heart on it
  const isNear = road && road.length < NEAR && chosen !== 'leap';
  const climb = high || isNear ? null : quickestClimb(from, address, need, tools);
  if (high || climb) {
    // height alone is not enough: a slack spring falls back, and the card says so before you find out
    const isSlack = high && !isFlying && from.height < heightNeededWithLetters(letters, stronger, from.spring ?? 1);
    const along = Math.abs(address.along - from.along);
    options.push({
      kind: 'leap', label: 'ACROSS', metres: across, need, high, climb, open: true,
      seconds: isFlying ? null : climb?.seconds ?? secondsAcross(0, 0, along, address.id !== 'flag'),
      cost: isFlying ? 'ON YOUR WAY: STEER FOR IT' : isSlack ? 'WIND THE SPRING FIRST' : high ? 'HIGH ENOUGH: LEAP' : `NEED ${need} m OF HEIGHT`, points: high ? [] : climb.way.points,
    });
  }
  for (const [kind, label, dry] of [['canal', 'BY CANAL', 'dry: the miller holds the sluice'], ['rail', 'BY RAIL', 'line shut: see the station master']]) {
    const way = tools.findWay(from, address, ['road', kind]);
    const used = way?.ids.some((id) => id.startsWith(kind));
    if (used) options.push({ kind, label, metres: way.length, seconds: secondsForTheWay(way.metres, effect), cost: kind === 'canal' ? 'no hills, no hurry' : 'pump and roll', points: way.points, open: true });
    else if (!tools.isOpen(kind) && !tools.isLost?.(kind)) {
      // a way that is being made at this moment says how far it has come
      const grown = tools.howFar(kind);
      const coming = kind === 'canal' ? 'the water is on its way round' : 'the points are being set';
      options.push({ kind, label, metres: null, cost: grown > 0 ? coming : dry, grown, points: null, open: false });
    }
  }
  for (const rope of tools.ropes) {
    if (!tools.isOpen(rope.needs)) continue;
    const ends = tools.across(rope.a, from) < tools.across(rope.b, from) ? [rope.a, rope.b] : [rope.b, rope.a];
    const climb = tools.climbs.find(({ id }) => id === ends[0].mark);
    // once on the top the line runs over the boards to the rope itself
    const isUp = Math.abs(from.height - ends[0].height) < 4 && tools.across(from, ends[0]) < 30;
    const first = isUp ? { length: tools.across(from, ends[0]), points: [[from.around, from.along, from.height], [from.around + tools.round(from.around, ends[0].around), ends[0].along, ends[0].height]] } : tools.findLadder(from, climb);
    const last = tools.findWay(ends[1], address, ['road']);
    if (!first || !last) continue;
    const metres = first.length + tools.across(...ends) + last.length;
    const climbs = (isUp ? 0 : climb.top[2]) + tools.climbs.find(({ id }) => id === ends[1].mark).top[2];
    const seconds = secondsByRope(first.length + last.length, climbs, tools.across(...ends), effect);
    if (metres < (road?.length ?? Infinity) * 1.1) options.push({ kind: 'rope', label: 'BY ROPE', metres, seconds, cost: isUp ? 'here it hangs: E' : `climb ${climb.name.replace(/^The /, 'the ')}`, points: first.points, open: true });
  }
  return markWhatBeatsTheRoad(options).sort((a, b) => b.open - a.open);
}

/**
 * Does a door lie where a leap from here comes down? It must be on the far side of the tube and not too far along it.
 * tools/prove.mjs flies every pair of top and door that this lets through, so whatever is offered really lands.
 */
export function liesAcross(top, address, round) {
  return Math.abs(round(top.around, address.around)) >= 300 && Math.abs(top.along - address.along) <= 520;
}

/** Of the tops that are high enough and have the door across from them the quickest one, with the road to its foot. */
export function quickestClimb(from, address, need, tools) {
  let best = null;
  for (const climb of tools.climbs) {
    if (climb.height < need || !liesAcross({ around: climb.top[0], along: climb.top[1] }, address, tools.round)) continue;
    const way = tools.findLadder(from, climb);
    const seconds = way && secondsAcross(way.length, climb.top[2], Math.abs(climb.top[1] - address.along), address.id !== 'flag');
    if (way && (!best || seconds < best.seconds)) best = { ...climb, way, seconds };
  }
  return best;
}
