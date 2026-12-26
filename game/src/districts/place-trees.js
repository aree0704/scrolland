// Decides where trees and hedges grow: hedgerows between fields, the orchard rings, loose trees, and the woods that are figures.
import { ALONG, AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { figureHoles, figureOutlines, FIGURES, isInside } from '../discovery/overhead-figures.js';
import { lodgeNear } from '../letters/where-the-doors-face.js';
import { RAIL_WAY } from '../routes/canal-rail-and-ropes.js';
import { stallNear } from './where-the-markets-stand.js';
import { bankDistance, groundHeight, groundSlope, plannedRoadDistance, roadDistance } from '../world/ground.js';
import { HELTER_HILL, ORCHARD, PASTURE, PICTURES, PLAZA, QUARRY } from '../world/land-features.js';
import { seededRandom } from '../world/seeded-random.js';
import { downIntoTheBed, TURNINGS } from '../world/slipways-into-the-bed.js';
import { DISTRICTS } from './district-list.js';
import { KEEP_CLEAR } from './place-houses.js';
import { districtAt } from './which-district.js';

const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

/** Is there room for a plant here? */
function isFree(around, along, houses, room = 3) {
  if (along < 8 || along > ALONG - 8 || roadDistance(around, along) < room * 0.8 || plannedRoadDistance(around, along) < room) return false;
  if (bankDistance(around, along).best > -2.5) return false;
  if (KEEP_CLEAR.some(([a, l, reach]) => Math.hypot(wayRound(a, around), l - along) < reach)) return false;
  if (Math.hypot(wayRound(PLAZA.around, around), PLAZA.along - along) < PLAZA.radius + 4) return false;
  return !houses.some((h) => Math.abs(h.along - along) < 12 && Math.abs(wayRound(h.around, around)) < 12 && Math.hypot(wayRound(h.around, around), h.along - along) < 7 + room);
}

/** Is this place part of a figure or close to one? Nothing else grows there, so that the outline stays clean. */
export function nearFigure(around, along, margin = 1.12) {
  return FIGURES.some((f) => Math.hypot(wayRound(f.around, around), f.along - along) < f.size * margin);
}

/** Would its crown hang over the railway? */
const onTheRails = ({ kind, around, along, scale }) => RAIL_WAY.line.some(([a, l]) => Math.abs(l - along) < 7 && Math.hypot(a - around, l - along) < (kind === 'hedge' ? 3.4 : 2.2 + 3 * scale));

/** Or over one of the tracks that go down into the bed of the canal? */
const TRACKS = TURNINGS.flatMap((turning) => [1, -1].flatMap((way) => downIntoTheBed(turning, way).slice(0, 4)));
const onATrack = ({ kind, around, along, scale }) => TRACKS.some(([a, l], n) => {
  if (n % 4 === 3) return false;
  const [b, m] = TRACKS[n + 1];
  const x = wayRound(tidy(a), around);
  const share = Math.max(0, Math.min(1, (x * (b - a) + (along - l) * (m - l)) / ((b - a) ** 2 + (m - l) ** 2)));
  return Math.hypot(x - (b - a) * share, along - l - (m - l) * share) < (kind === 'hedge' ? 4.2 : 1.8 + 1.6 * scale);
});

/** Would it stand in the middle of the word that the sheep are to spell? */
const inTheWord = ({ around, along }) => Math.abs(wayRound(PASTURE.around, around)) < PASTURE.half[0] && Math.abs(along - PASTURE.along) < PASTURE.half[1];

/** Or on a field that a letter will turn into a picture: a hare, a star, a sun? */
const onAPicture = ({ around, along }) => Object.values(PICTURES).some((p) => Math.hypot(wayRound(p.around, around), along - p.along) < p.size + 3);

/** A length of hedge is straight: where the ground drops under one end of it, none grows. Nor does a tree with half its foot in the air. */
const hangsOverACliff = ({ kind, around, along, height, scale, turn }) => {
  if (kind !== 'hedge') return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, l]) => height - groundHeight(tidy(around + a * scale), along + l * scale) > 1.4);
  const [a, l] = [Math.cos(turn) * 2.4, Math.sin(turn) * 2.4];
  return Math.abs(groundHeight(tidy(around + a), along + l) - groundHeight(tidy(around - a), along - l)) > 2.2;
};
/** Nor does it grow with one end into a house. */
const growsIntoAHouse = ({ kind, around, along, turn }, houses) => kind === 'hedge' && houses.some((house) => Math.abs(house.along - along) < 11
  && [-2.4, 2.4].some((x) => Math.hypot(wayRound(house.around, tidy(around + Math.cos(turn) * x)), house.along - along - Math.sin(turn) * x) < 7 * house.scale));

/** Every plant: { around, along, height, scale, turn, kind, district, shade, wood } in lists by kind. */
export function placeTrees(fields, houses) {
  const random = seededRandom(77);
  const plants = [];
  const put = (kind, a, along, scale, extra = {}) => {
    const around = tidy(a);
    plants.push({ kind, around, along, height: groundHeight(around, along) - 0.15, scale, turn: random() * Math.PI * 2, district: districtAt(around, along).index, shade: random(), ...extra });
  };
  for (const figure of FIGURES) {
    const outlines = figureOutlines(figure);
    const holes = figureHoles(figure);
    for (let x = -figure.size * 1.2; x < figure.size * 1.2; x += 4.6) {
      for (let y = -figure.size * 1.2; y < figure.size * 1.2; y += 4.6) {
        const a = figure.around + x + (random() - 0.5) * 1.6;
        const l = figure.along + y + (random() - 0.5) * 1.6;
        if (!outlines.some((o) => isInside(o, a, l)) || holes.some((o) => isInside(o, a, l))) continue;
        if (bankDistance(tidy(a), l).best > -3 || roadDistance(tidy(a), l) < 2) continue;
        put('round', a, l, 0.82 + random() * 0.22, { wood: figure.id });
      }
    }
  }
  // the wood that the forester will open: it stands across the straight way to Inkwell
  for (let a = 96; a < 196; a += 5) {
    for (let l = 462; l < 680; l += 5) {
      const [x, y] = [a + (random() - 0.5) * 3, l + (random() - 0.5) * 3];
      if (Math.hypot((x - 142) / 50, (y - 572) / 108) > 1 || roadDistance(x, y) < 3 || bankDistance(x, y).best > -3) continue;
      put(random() < 0.25 ? 'tall' : 'round', x, y, 0.8 + random() * 0.35, { wood: 'avenue' });
    }
  }
  for (let n = 1; n <= ORCHARD.rings; n++) {
    const reach = (n / ORCHARD.rings) * ORCHARD.radius - 5;
    if (reach < 34) continue;
    const count = Math.floor((reach * Math.PI * 2) / 6.4);
    for (let k = 0; k < count; k++) {
      const turn = (k / count) * Math.PI * 2;
      const a = ORCHARD.around + Math.cos(turn) * reach;
      const l = ORCHARD.along + Math.sin(turn) * reach;
      if (isFree(tidy(a), l, houses, 2.4)) put('fruit', a, l, 0.95 + random() * 0.25);
    }
  }
  for (const field of fields) {
    const share = DISTRICTS[field.district].hedges;
    for (const [i, j] of [[0, 1], [3, 0]]) {
      if (random() > share) continue;
      const [p, q] = [field.corners[i], field.corners[j]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const turn = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const gate = 0.3 + random() * 0.4;
      for (let s = 3; s < long - 2; s += 4.5) {
        const t = s / long;
        if (Math.abs(t - gate) < 0.05) continue;
        const a = p[0] + (q[0] - p[0]) * t;
        const l = p[1] + (q[1] - p[1]) * t;
        if (nearFigure(tidy(a), l) || !isFree(tidy(a), l, houses, 1.6)) continue;
        put('hedge', a, l, 1, { turn });
        if (random() < 0.075) put(random() < 0.3 ? 'tall' : 'round', a, l, 0.8 + random() * 0.4);
      }
    }
  }
  for (let n = 0; n < 4200; n++) {
    const around = random() * AROUND;
    const along = 10 + random() * (ALONG - 20);
    const { index, inside } = districtAt(around, along);
    const slope = groundSlope(around, along);
    const steep = Math.hypot(slope.around, slope.along);
    const border = inside < 7;
    if (!border && steep < 0.22 && random() < 0.93) continue;
    if (steep > 0.9 || nearFigure(around, along) || !isFree(around, along, houses)) continue;
    if (Math.hypot(wayRound(QUARRY.around, around), QUARRY.along - along) < QUARRY.foot - 12) continue;
    const onHill = Math.hypot(wayRound(HELTER_HILL.around, around), HELTER_HILL.along - along) < HELTER_HILL.radius;
    if (onHill && random() < 0.4) continue;
    const tall = index === 4 || index === 6 ? 0.6 : 0.15;
    put(random() < tall ? 'tall' : 'round', around, along, 0.75 + random() * 0.5);
  }
  return plants.filter((plant) => !onTheRails(plant) && !onATrack(plant) && !hangsOverACliff(plant) && !growsIntoAHouse(plant, houses) && !inTheWord(plant) && !onAPicture(plant) &&!lodgeNear(plant.around, plant.along, 6) && !stallNear(plant.around, plant.along, 5));
}
