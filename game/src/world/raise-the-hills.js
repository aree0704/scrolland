// The height of the bare land, before roads and water are cut into it.
import { ALONG, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { canalAlong, ESTUARY, HELTER_HILL, ORCHARD, QUARRY, YARDS } from './land-features.js';
import { layeredNoise, smoothBetween } from './smooth-noise.js';

/** Rolling downs: broad hills up to about 28 m, never below 2.4 m. */
function rollingDowns(around, along) {
  const broad = layeredNoise(around, along, 6, 3, 5) * 0.5 + 0.5;
  const small = layeredNoise(around, along, 22, 2, 9);
  return 3 + Math.pow(Math.max(0, broad - 0.22) / 0.78, 1.7) * 40 + small * 1.5;
}

/** A round hill with a flat top; the road later cuts a winding shelf into it. */
function helterHill(around, along) {
  const reach = Math.hypot(wayRound(HELTER_HILL.around, around), along - HELTER_HILL.along);
  const t = 1 - Math.max(0, reach - 9) / (HELTER_HILL.radius - 9);
  if (t <= 0) return 0;
  return HELTER_HILL.height * Math.min(1, Math.pow(t, 0.96));
}

/** The quarry of Tierwick: a bowl of six steps, open towards the road. */
function quarryBowl(around, along, base) {
  const x = wayRound(QUARRY.around, around);
  const y = along - QUARRY.along;
  const reach = Math.hypot(x, y);
  if (reach > QUARRY.foot) return base;
  const opening = Math.abs(Math.atan2(x, -y));
  const wall = smoothBetween(0.3, 0.62, opening);
  let height;
  if (reach < QUARRY.rim) {
    const t = Math.max(0, (reach - QUARRY.floor) / (QUARRY.rim - QUARRY.floor)) * QUARRY.steps;
    const step = Math.floor(t);
    height = ((step + smoothBetween(0, 0.26, t - step)) / QUARRY.steps) * QUARRY.height;
  } else height = QUARRY.height * (1 - smoothBetween(QUARRY.rim + 5, QUARRY.foot, reach));
  const raised = 7 + height * wall;
  return base + (raised - base) * smoothBetween(QUARRY.foot, QUARRY.foot - 16, reach);
}

/** The height of the bare land at a place. */
export function raiseTheHills(around, along) {
  let height = rollingDowns(around, along);
  height += (3 - height) * smoothBetween(70, 18, Math.abs(along - canalAlong(around)));
  const shore = Math.abs(wayRound(ESTUARY.around, around)) - ESTUARY.half;
  if (along > ESTUARY.from - 60 && along < ESTUARY.to + 40) height += (3.2 - height) * smoothBetween(60, 6, shore);
  for (const [a, l, flat, blend, level] of YARDS) {
    const reach = Math.hypot(wayRound(a, around), along - l);
    if (reach < blend) height += (level - height) * smoothBetween(blend, flat, reach);
  }
  const ring = Math.hypot(wayRound(ORCHARD.around, around), along - ORCHARD.along);
  if (ring < ORCHARD.radius) height += Math.cos((ring / ORCHARD.radius) * ORCHARD.rings * Math.PI * 2) * 0.7;
  height = quarryBowl(around, along, height);
  const hill = helterHill(around, along);
  if (hill > 0) height = Math.max(height * smoothBetween(30, 0, hill), 0) + hill + 3 * smoothBetween(0, 30, hill);
  const edge = Math.min(along, ALONG - along);
  height += (5 - height) * smoothBetween(26, 6, edge) * 0.6;
  return Math.max(2.2, height);
}
