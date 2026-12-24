// Divides every district into fields with a crop, a colour and a direction for the plough.
import { ALONG } from '../rules/the-map-is-the-world-unrolled.js';
import { bankDistance, groundHeight, groundSlope } from '../world/ground.js';
import { HELTER_HILL, PLAZA, QUARRY, ORCHARD } from '../world/land-features.js';
import { hashPair } from '../world/seeded-random.js';
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from './district-list.js';
import { districtAt } from './which-district.js';

const CROPS = ['rows', 'rows', 'plain', 'pasture', 'stubble', 'rows', 'plain'];

/** Is this place free for farming? Landmark grounds, water and cliffs are not. */
export function canBeFarmed(around, along) {
  if (along < 16 || along > ALONG - 16) return false;
  if (bankDistance(around, along).best > -7) return false;
  if (Math.hypot(wayRound(HELTER_HILL.around, around), along - HELTER_HILL.along) < HELTER_HILL.radius + 6) return false;
  if (Math.hypot(wayRound(QUARRY.around, around), along - QUARRY.along) < QUARRY.foot) return false;
  if (Math.hypot(wayRound(PLAZA.around, around), along - PLAZA.along) < PLAZA.radius + 8) return false;
  if (Math.hypot(wayRound(ORCHARD.around, around), along - ORCHARD.along) < ORCHARD.radius + 6) return false;
  const slope = groundSlope(around, along);
  return Math.hypot(slope.around, slope.along) < 0.62;
}

/** Every field: { corners: 4 points, middle, district, color, crop, turn }, laid on a leaning, uneven grid. */
export function layOutFields() {
  const fields = [];
  DISTRICTS.forEach((district, d) => {
    const lean = (hashPair(d, 3) - 0.5) * 0.9;
    const cos = Math.cos(lean);
    const sin = Math.sin(lean);
    const size = district.fieldSize;
    const corner = (i, j) => {
      const x = (i + (hashPair(i, j, d * 7 + 1) - 0.5) * 0.42) * size;
      const y = (j + (hashPair(i, j, d * 7 + 2) - 0.5) * 0.42) * size * 0.8;
      return [district.around + x * cos - y * sin, district.along + x * sin + y * cos];
    };
    for (let i = -7; i < 7; i++) {
      for (let j = -10; j < 10; j++) {
        const corners = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
        const middle = [0, 1].map((n) => corners.reduce((sum, c) => sum + c[n], 0) / 4);
        if (middle[1] < 24 || middle[1] > ALONG - 24) continue;
        if (Math.abs(middle[0] - district.around) > 320) continue;
        const where = districtAt(middle[0], middle[1]);
        if (where.index !== d || where.inside < 4) continue;
        if (!canBeFarmed(...middle)) continue;
        const roll = hashPair(i, j, d + 40);
        fields.push({
          corners, middle, district: d,
          color: district.ground[Math.floor(hashPair(i, j, d + 11) * district.ground.length)],
          crop: CROPS[Math.floor(roll * CROPS.length)],
          turn: lean + (hashPair(i, j, d + 5) < 0.5 ? 0 : Math.PI / 2),
          height: groundHeight(...middle),
          seed: Math.floor(hashPair(i, j, d + 77) * 1e6),
        });
      }
    }
  });
  return fields;
}

/** The corners of a field pulled in from its edge, to leave a green margin for hedges. */
export function pullIn(corners, metres) {
  const middle = [0, 1].map((n) => corners.reduce((sum, c) => sum + c[n], 0) / corners.length);
  return corners.map(([x, y]) => {
    const dx = middle[0] - x;
    const dy = middle[1] - y;
    const length = Math.hypot(dx, dy);
    const share = Math.min(0.45, (metres * 1.42) / length);
    return [x + dx * share, y + dy * share];
  });
}
