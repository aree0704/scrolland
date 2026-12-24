// Every house is as solid as it looks: walls you slide along, and a roof you can land on and roll down.
import { wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { DISTRICTS } from '../districts/district-list.js';

/**
 * As the houses are built, in metres. half: half the width and depth of the walls, at: their middle beside the house's own,
 * eaves: where the roof begins, roof: its form, how far it reaches to either side and from front to back, and its rise.
 */
const FORMS = {
  helter: { half: [4.5, 3.3], at: [0, 0], eaves: 2.9, roof: { form: 'ridge across', reach: [5.2, 4.1], rise: 3.6 } },
  tierwick: { half: [2.9, 3.1], at: [0, 0], eaves: 8.1, roof: { form: 'ridge', reach: [2.85, 3.1], rise: 3.7 } },
  windrow: { half: [6.1, 4.2], at: [0, 0], eaves: 3.7, roof: { form: 'ridge across', reach: [6.7, 5.3], rise: 5.8 } },
  longspan: { half: [3.7, 4.9], at: [0, 0.5], eaves: 4.7, roof: { form: 'barrel', reach: [4.1, 4.9], rise: 3 } },
  inkwell: { half: [3.2, 3.5], at: [0, 0], eaves: 7.1, roof: { form: 'ridge', reach: [3.7, 3.9], rise: 7.4 } },
  ringlet: { half: [5.2, 3.9], at: [1.4, 0], eaves: 4.4, roof: { form: 'cone', reach: [4.3, 4.3], rise: 6.6 } },
  quarters: { half: [4.1, 4.6], at: [0, 0.5], eaves: 5.1, roof: { form: 'dome', reach: [4.4, 4.9], rise: 3.7 } },
  midmeet: { half: [5, 3.8], at: [0, 0], eaves: 4.7, roof: { form: 'saw', reach: [5.1, 3.9], rise: 2.6 } },
};

/** How high the roof stands over its eaves at a place, both as shares of its reach from -1 to 1. */
const RISES = {
  flat: () => 0,
  ridge: (x) => 1 - Math.abs(x),
  'ridge across': (x, z) => 1 - Math.abs(z),
  barrel: (x) => Math.sqrt(1 - x * x),
  cone: (x, z) => Math.max(0, 1 - Math.hypot(x, z)),
  dome: (x, z) => Math.sqrt(Math.max(0, 1 - (x * x + z * z) * 1.5)),
  // three teeth: a short steep pane and a long slope, over and over
  saw: (x) => {
    const tooth = ((x + 1) * 1.5) % 1;
    return tooth < 0.2 ? tooth * 5 : (1 - tooth) / 0.8;
  },
};

/** A placed house as something to run into. reach is the circle round all of it, for finding it quickly. */
export function asSolid(house) {
  const form = FORMS[DISTRICTS[house.kind].id];
  const reach = (Math.hypot(...form.roof.reach) + Math.hypot(...form.at)) * house.scale;
  return { around: house.around, along: house.along, reach, top: house.height + form.eaves * house.scale, house, form, sin: Math.sin(house.turn), cos: Math.cos(house.turn) };
}

/** A plain block that stands square to the land: half its size across and along, from its lowest height to its eaves. */
export function asBlock({ around, along, half, from = -Infinity, top, roof = null }) {
  return { around, along, reach: Math.hypot(...half) + 1, from, top, house: { scale: 1, height: 0 }, form: { half, at: [0, 0], eaves: top, roof }, sin: 0, cos: 1 };
}

/** A low stone base with steps all round it: nothing stops you, you walk up on to it. */
export function asPlinth({ around, along, foot, half, high, isRound = false }) {
  return { around, along, reach: Math.hypot(...half) + 1, plinth: { foot, half, high, isRound } };
}

/** How high the steps of a base are at a place, or null beside it. */
function stepsUnder({ around: middle, along: line, plinth: { foot, half, high, isRound } }, around, along) {
  const [x, z] = [Math.abs(wayRound(middle, around)), Math.abs(along - line)];
  const inwards = isRound ? half[0] - Math.hypot(x, z) : Math.min(half[0] - x, half[1] - z);
  return inwards < -0.6 ? null : foot + Math.min(high, (inwards + 0.6) * 1.1);
}

/** Where a place lies beside a house, in the house's own metres: x to its right hand, z out of its front door. */
function besideIt(solid, around, along) {
  const across = wayRound(solid.around, around) / solid.house.scale;
  const ahead = (along - solid.along) / solid.house.scale;
  return [across * solid.cos + ahead * solid.sin, across * solid.sin - ahead * solid.cos];
}

/** The height of the roof over a place on the land, or null where there is none. */
export function roofOver(solid, around, along) {
  if (solid.plinth) return stepsUnder(solid, around, along);
  if (!solid.form?.roof) return null;
  const { eaves, roof, at } = solid.form;
  const [x, z] = besideIt(solid, around, along);
  const round = roof.form === 'cone';
  const [p, q] = [(x - (round ? 0 : at[0])) / roof.reach[0], (z - (round ? 0 : at[1])) / roof.reach[1]];
  // the drying-houses have a low wing beside the cone
  if (round && Math.hypot(p, q) > 1) return Math.abs(x - at[0]) < solid.form.half[0] && Math.abs(z - at[1]) < solid.form.half[1] ? solid.top : null;
  if (Math.abs(p) > 1 || Math.abs(q) > 1) return null;
  return solid.house.height + (eaves + RISES[roof.form](p, q) * roof.rise) * solid.house.scale;
}

/** The shortest way out of the walls, as { gap, around, along }: how deep, and the direction out. Null when outside. */
export function wayOutOf(solid, around, along, room) {
  const { half, at } = solid.form;
  const [x, z] = besideIt(solid, around, along);
  const [dx, dz] = [x - at[0], z - at[1]];
  const extra = room / solid.house.scale;
  const [overX, overZ] = [Math.abs(dx) - half[0], Math.abs(dz) - half[1]];
  if (overX >= extra || overZ >= extra) return null;
  let out;
  let deep;
  if (overX > 0 && overZ > 0) {
    // round the corner, so that nobody catches on it
    const gap = Math.hypot(overX, overZ);
    if (gap >= extra) return null;
    out = [(Math.sign(dx) * overX) / gap, (Math.sign(dz) * overZ) / gap];
    deep = extra - gap;
  } else if (overX > overZ) [out, deep] = [[Math.sign(dx) || 1, 0], extra - overX];
  else [out, deep] = [[0, Math.sign(dz) || 1], extra - overZ];
  return { gap: deep * solid.house.scale, around: out[0] * solid.cos + out[1] * solid.sin, along: out[0] * solid.sin - out[1] * solid.cos };
}
