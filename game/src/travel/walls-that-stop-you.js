// What stops a traveller: the walls of houses, the round feet of landmarks and the two ends of the land.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { roofOver, wayOutOf } from './houses-have-walls-and-roofs.js';

const SQUARE = 20;
/** Someone this little below the eaves is already stepping on the roof. */
const ONTO_THE_ROOF = 0.4;

/** How wide a round thing is at a height: a tower with an outline, [how wide, how high] from its foot up, is not a drum. */
export function reachAt({ reach, outline, foot }, height) {
  if (!outline) return reach;
  const high = height - foot;
  const n = outline.findIndex(([, y]) => y >= high);
  if (n < 1) return outline.at(n)[0];
  const [[r0, y0], [r1, y1]] = [outline[n - 1], outline[n]];
  return r0 + (r1 - r0) * ((high - y0) / (y1 - y0));
}

/** The way out of a round thing, like the way out of a house. */
function wayOutOfARound(solid, around, along, height, room) {
  const x = wayRound(solid.around, around);
  const y = along - solid.along;
  const gap = Math.hypot(x, y);
  const reach = reachAt(solid, height) + room;
  return gap >= reach || gap < 1e-4 ? null : { gap: reach - gap, around: x / gap, along: y / gap };
}

/** Sorts all solid things into squares, so that only the near ones are asked. Each: { around, along, reach, top, form? }. */
export class Walls {
  constructor(solids) {
    this.squares = new Map();
    for (const solid of solids) {
      const span = Math.ceil((solid.reach + 1) / SQUARE);
      const i = Math.floor(solid.around / SQUARE);
      const j = Math.floor(solid.along / SQUARE);
      for (let p = -span; p <= span; p++) for (let q = -span; q <= span; q++) {
        const name = this.name(i + p, j + q);
        if (!this.squares.has(name)) this.squares.set(name, []);
        this.squares.get(name).push(solid);
      }
    }
  }

  name(i, j) {
    const count = AROUND / SQUARE;
    return ((i % count) + count) % count * 1000 + j;
  }

  near(around, along) {
    return this.squares.get(this.name(Math.floor(around / SQUARE), Math.floor(along / SQUARE))) ?? [];
  }

  /** How a thing is left from a place, or null when the place is outside it or over it. */
  wayOut(solid, around, along, height, room) {
    if (solid.plinth || height < solid.from) return null;
    if (!solid.form) return height > solid.top ? null : wayOutOfARound(solid, around, along, height, room);
    if (height > solid.top - ONTO_THE_ROOF && height > (roofOver(solid, around, along) ?? 0) - ONTO_THE_ROOF * 2) return null;
    return wayOutOf(solid, around, along, room);
  }

  /** Is a place inside a house or the foot of a landmark? The eye of the camera asks this before it settles there. */
  isInside(around, along, height, room = 0.6) {
    return this.near(around, along).some((solid) => this.wayOut(solid, around, along, height, room));
  }

  /** The highest roof or stone step at a place that is no higher than `below`: { height, isStone }, or null. */
  roofAt(around, along, below = Infinity) {
    let best = null;
    for (const solid of this.near(around, along)) {
      const height = roofOver(solid, around, along);
      if (height !== null && height <= below && height > (best?.height ?? -Infinity)) best = { height, isStone: Boolean(solid.plinth) };
    }
    return best;
  }

  /** Moves the rider out of anything solid, so that they slide along it. Returns how hard the bump was, in metres a second. */
  pushOut(rider, room = 0.5) {
    let bump = 0;
    for (const solid of this.near(rider.around, rider.along)) {
      const out = this.wayOut(solid, rider.around, rider.along, rider.height, room);
      if (!out) continue;
      rider.around = (rider.around + out.around * out.gap + AROUND) % AROUND;
      rider.along += out.along * out.gap;
      const into = rider.speedAround * out.around + rider.speedAlong * out.along;
      if (into < 0) {
        rider.speedAround -= out.around * into * 1.15;
        rider.speedAlong -= out.along * into * 1.15;
        bump = Math.max(bump, -into);
      }
    }
    for (const [edge, way] of [[6, 1], [ALONG - 6, -1]]) {
      if ((rider.along - edge) * way < 0) {
        rider.along = edge;
        if (rider.speedAlong * way < 0) rider.speedAlong *= -0.2;
      }
    }
    return bump;
  }
}
