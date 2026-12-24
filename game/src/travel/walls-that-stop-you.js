// Round walls: houses, landmark feet and the two ends of the land push a traveller gently back out.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';

const SQUARE = 20;

/** Sorts all solid things into squares, so that only the near ones are asked. Each: { around, along, reach, top }. */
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

  /** Is a place inside a house or the foot of a landmark? The eye of the camera asks this before it settles there. */
  isInside(around, along, height, room = 0.6) {
    const near = this.squares.get(this.name(Math.floor(around / SQUARE), Math.floor(along / SQUARE))) ?? [];
    return near.some((solid) => height < solid.top && Math.hypot(wayRound(solid.around, around), along - solid.along) < solid.reach + room);
  }

  /** Moves the rider out of anything solid. Returns how hard the bump was, in metres a second. */
  pushOut(rider, room = 0.5) {
    let bump = 0;
    for (const solid of this.squares.get(this.name(Math.floor(rider.around / SQUARE), Math.floor(rider.along / SQUARE))) ?? []) {
      if (rider.height > solid.top) continue;
      const x = wayRound(solid.around, rider.around);
      const y = rider.along - solid.along;
      const gap = Math.hypot(x, y);
      const reach = solid.reach + room;
      if (gap >= reach || gap < 1e-4) continue;
      const [nx, ny] = [x / gap, y / gap];
      rider.around = (solid.around + nx * reach + AROUND) % AROUND;
      rider.along = solid.along + ny * reach;
      const into = rider.speedAround * nx + rider.speedAlong * ny;
      if (into < 0) {
        rider.speedAround -= nx * into * 1.15;
        rider.speedAlong -= ny * into * 1.15;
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
