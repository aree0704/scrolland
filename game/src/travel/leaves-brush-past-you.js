// Hedges, orchards and woods can be ridden through, but not for nothing: leaves fly, it rustles, and you lose some speed.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';

const SQUARE = 10;
/**
 * Where the leaves of each kind of plant are: from and to over its foot, how far they reach, how thick they hang, and
 * how thick for somebody on the ground, who meets only the lowest twigs of a tree.
 */
const LEAVES = {
  hedge: { from: 0, to: 1.8, reach: 1.1, long: 2.2, thick: 1, below: 1 },
  fruit: { from: 1.5, to: 4.7, reach: 1.8, thick: 0.7, below: 0.5 },
  round: { from: 1.7, to: 8, reach: 3, thick: 0.6, below: 0.24 },
  tall: { from: 1.7, to: 9.6, reach: 1.7, thick: 0.6, below: 0.3 },
};
/** How much of your speed the thickest leaves take away in a second. */
const DRAG = 1.7;
const TALL = 1.9;

/** Sorts all plants into squares. Each: { kind, around, along, height, scale, turn, felled }. */
export class Leaves {
  constructor(plants = []) {
    this.squares = new Map();
    for (const plant of plants) {
      const name = this.name(plant.around, plant.along);
      if (!this.squares.has(name)) this.squares.set(name, []);
      this.squares.get(name).push(plant);
    }
  }

  name(around, along) {
    const count = AROUND / SQUARE;
    return ((Math.floor(around / SQUARE) % count) + count) % count * 1000 + Math.floor(along / SQUARE);
  }

  /** How thick the leaves are round somebody at a place, 0 to 1. */
  thickAt({ around, along, height, mode }) {
    let most = 0;
    for (const x of [-SQUARE / 2, SQUARE / 2]) for (const z of [-SQUARE / 2, SQUARE / 2]) {
      for (const plant of this.squares.get(this.name(around + x, along + z)) ?? []) {
        const { from, to, reach, long = 0, ...hangs } = LEAVES[plant.kind];
        const thick = mode === 'air' ? hangs.thick : hangs.below;
        const up = height - plant.height;
        if (plant.felled || thick <= most || up > to * plant.scale || up + TALL < from * plant.scale) continue;
        let across = wayRound(plant.around, around);
        let ahead = along - plant.along;
        // a hedge is long: only the way out of its line counts
        if (long) {
          const inLine = across * Math.cos(plant.turn) + ahead * Math.sin(plant.turn);
          const beside = ahead * Math.cos(plant.turn) - across * Math.sin(plant.turn);
          [across, ahead] = [Math.max(0, Math.abs(inLine) - long), beside];
        }
        if (Math.hypot(across, ahead) < reach * plant.scale + 0.3) most = thick;
      }
    }
    return most;
  }
}

/** Slows a rider among leaves and notes how thick they are, for the ear and the eye. */
export function brushThroughTheLeaves(rider, leaves, seconds) {
  const isFree = !['bike', 'walk', 'hop', 'air'].includes(rider.mode) || rider.surface === 'deck';
  const thick = isFree || !leaves ? 0 : leaves.thickAt(rider);
  rider.leaves = thick;
  if (!thick) return;
  const less = Math.exp(-thick * DRAG * seconds);
  rider.speedAround *= less;
  rider.speedAlong *= less;
}
