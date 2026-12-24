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

/**
 * The round landmarks as they are built: [how wide, how high] from the foot up. No ledge is quite flat, so that whoever
 * falls on one slides off it. The bottle of the Quill ends at its neck, and from there up there is only the pen.
 */
const ROUND_ONES = {
  hill: [[5.2, 0], [5.2, 13], [3.3, 18.4]],
  mill: [[23.6, 0], [21.6, 9], [17.4, 13], [15.2, 30], [14, 35], [19.6, 39]],
  quill: [[20.6, 0], [20.9, 11], [19.5, 15], [12.2, 19.5], [12.2, 28], [1.7, 34], [1.7, 86]],
  pear: [[16.4, 0], [15.9, 9], [17.6, 11], [21.5, 18], [22, 27], [18.6, 37], [13.4, 46], [10.6, 54], [9.6, 61], [7.6, 67]],
  needle: [[8.4, 0], [8.4, 60], [6, 90]],
};
/** The piers of the viaduct, across from its middle: [where, half their width, half their depth]. The arches are open. */
const PIERS = [[0, 2.3, 7.5], [-14.5, 2.3, 7.5], [14.5, 2.3, 7.5], [-28.3, 1.7, 9], [28.3, 1.7, 9]];

function feetOfTheLandmarks() {
  const solids = Object.entries(ROUND_ONES).map(([id, outline]) => {
    const { around, along, foot } = landmarkById[id];
    // the hill's tower goes right up to its platform, the others end where the timbers under it begin
    const gap = id === 'hill' ? 0.6 : 2.5;
    return { around, along, foot, outline, reach: Math.max(...outline.map(([wide]) => wide)), top: topHeight(landmarkById[id]) - gap };
  });
  const { crane, mill, quill, pear, needle } = landmarkById;
  // the vane of the feather is a blade across the land
  solids.push(asBlock({ around: quill.around - 2.5, along: quill.along, half: [10.5, 0.8], from: quill.foot + 40, top: quill.foot + 85.5 }));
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
  for (const x of [-22, 22]) {
    for (const z of [-8.3, 8.3]) solids.push(asBlock({ around: middle + x, along: along + z, half: [7.4, 3.8], top: 30 }));
    // over the arch each tower is one block with a flat edge round its roof
    solids.push(asBlock({ around: middle + x, along, half: [7.4, 12], from: 24.5, top: 56, roof: { form: 'flat', reach: [7.5, 12.1], rise: 0 } }));
  }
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
