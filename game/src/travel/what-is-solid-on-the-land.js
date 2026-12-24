// Lists everything a traveller can run into or stand on: houses, the feet of the landmarks, lodges, stalls and stone steps.
// Tree trunks are left out, so that woods can be ridden through.
import { STALLS } from '../districts/where-the-markets-stand.js';
import { landmarkById, topHeight } from '../landmarks/landmark-list.js';
import { DOORS } from '../letters/where-the-doors-face.js';
import { roadById } from '../roads/road-curves.js';
import { groundHeight } from '../world/ground.js';
import { CANAL, canalAlong } from '../world/land-features.js';
import { asBlock, asPlinth, asSolid } from './houses-have-walls-and-roofs.js';
import { KILNS } from './warm-air-places.js';

/** Round feet, in metres from the middle of the landmark. */
const ROUND_FEET = { hill: 5.2, mill: 23.4, quill: 20.6, pear: 15.9, needle: 8.4 };
/** The piers of the viaduct, across from its middle: [where, half their width, half their depth]. The arches are open. */
const PIERS = [[0, 2.3, 7.5], [-14.5, 2.3, 7.5], [14.5, 2.3, 7.5], [-28.3, 1.7, 9], [28.3, 1.7, 9]];

function feetOfTheLandmarks() {
  const solids = Object.entries(ROUND_FEET).map(([id, reach]) => {
    const { around, along } = landmarkById[id];
    return { around, along, reach, top: topHeight(landmarkById[id]) - 2.5 };
  });
  const { crane, mill, pear, needle } = landmarkById;
  // the tower of the mill goes on above its gallery, and a leap from there goes up along it
  solids.push({ around: mill.around, along: mill.along, reach: 13.6, from: mill.foot + 36, top: mill.foot + 74 });
  for (const x of [-5.6, 5.6]) for (const z of [-5.6, 5.6]) solids.push({ around: crane.around + x, along: crane.along + z, reach: 0.7, top: crane.foot + 28 });
  solids.push(asPlinth({ ...crane, half: [7.5, 7.5], high: 0.8 }));
  // the pier that carries its front over the end of Crane Street
  solids.push(asBlock({ around: crane.around, along: crane.along - 3.6, half: [7.1, 3.5], top: crane.foot - 0.9 }));
  // the still of the cider house, whose chimney warms the air
  solids.push({ around: pear.around + 27, along: pear.along + 9, reach: 3.2, top: pear.foot + 22 });
  solids.push(asPlinth({ ...needle, half: [11.4, 11.4], high: needle.base, isRound: true }));
  // the four posts round the stone compass
  for (const x of [-50.2, 50.2]) for (const z of [-50.2, 50.2]) {
    const [around, along] = [needle.around + x, needle.along + z];
    solids.push({ around, along, reach: 2.9, top: groundHeight(around, along) + 11 });
  }
  for (const around of [1120, 480]) {
    const foot = groundHeight(around, 1180);
    for (const [x, wide, deep] of PIERS) solids.push(asBlock({ around: around + x, along: 1180, half: [wide, deep], top: topHeight(landmarkById.viaduct) - 2.5 }));
    // and the piers of the storey that stands on the platform
    for (const x of [-6.2, 6.2]) solids.push(asBlock({ around: around + x, along: 1180, half: [1.9, 5], from: topHeight(landmarkById.viaduct) - 2.4, top: topHeight(landmarkById.viaduct) + 36 }));
    solids.push(asPlinth({ around, along: 1180, foot, half: [33, 12], high: 1.6 }));
  }
  return solids;
}

/** Bridge Street: two gate towers with the street between their legs, and the houses along both kerbs. */
function onTheBridge() {
  const { around: middle, along } = landmarkById.bridge;
  const solids = [];
  for (const x of [-22, 22]) for (const z of [-8.3, 8.3]) solids.push(asBlock({ around: middle + x, along: along + z, half: [7.4, 3.8], top: 60 }));
  const { line, heights } = roadById['bridge-street'];
  let n = 0;
  for (const side of [-1, 1]) for (let x = 28; x < 78; x += 7.2) for (const z of [7.6, -7.6]) {
    n = n % 14 + 1;
    const around = middle + side * x;
    const street = heights[line.reduce((best, [a], i) => (Math.abs(a - around) < Math.abs(line[best][0] - around) ? i : best), 0)];
    solids.push(asBlock({ around, along: along + z, half: [3.3, 2.7], from: street - 1.5, top: street + 6.7 + ((n * 37) % 5), roof: { form: 'ridge', reach: [3.6, 3.2], rise: 3.6 + (n % 3) } }));
  }
  return solids;
}

/** The kilns, each a brick house with its chimney beside it, and the walls and posts of the sluice. */
function kilnsAndSluice() {
  const solids = KILNS.flatMap(({ around, along }) => {
    const foot = groundHeight(around, along) - 0.3;
    return [
      asBlock({ around: around + 6, along, half: [4.2, 3.2], top: foot + 4.3, roof: { form: 'ridge across', reach: [4.6, 3.8], rise: 3 } }),
      asBlock({ around, along, half: [2.5, 2.5], top: foot + 2.6, roof: { form: 'flat', reach: [2.5, 2.5], rise: 0 } }),
      { around, along, reach: 1.7, top: foot + 17.6 },
    ];
  });
  const along = canalAlong(CANAL.sluice) - 13;
  for (const x of [-24, 24]) solids.push(asBlock({ around: CANAL.sluice + x, along, half: [17, 1.5], top: 3, roof: { form: 'flat', reach: [17, 1.5], rise: 0 } }));
  for (const x of [-6.4, 6.4]) solids.push(asBlock({ around: CANAL.sluice + x, along, half: [1.1, 2], top: 9 }));
  return solids;
}

/** Everything solid, for the walls to sort. */
export function everythingSolid(houses) {
  const solids = [...houses.map(asSolid), ...feetOfTheLandmarks(), ...onTheBridge(), ...kilnsAndSluice()];
  for (const { lodge } of DOORS) if (lodge) solids.push({ around: lodge.around, along: lodge.along, reach: 1.7, top: groundHeight(lodge.around, lodge.along) + 4 });
  for (const { around, along } of STALLS) solids.push({ around, along, reach: 1.5, top: groundHeight(around, along) + 3 });
  // the post office
  const floor = groundHeight(10, 27) - 0.2;
  solids.push(asBlock({ around: 10, along: 27, half: [6.5, 4.3], top: floor + 6.5, roof: { form: 'ridge across', reach: [6.9, 4.9], rise: 3.6 } }));
  solids.push(asBlock({ around: 14, along: 25.6, half: [1.5, 1.5], from: floor + 7, top: floor + 15 }));
  return solids;
}
