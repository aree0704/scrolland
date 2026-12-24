// Prints, for each district, where to stand to look one of its houses in the face: arguments for tools/restage.mjs.
import { placeHouses } from '../game/src/districts/place-houses.js';
import { DISTRICTS } from '../game/src/districts/district-list.js';
import { groundHeight, roadDistance } from '../game/src/world/ground.js';

const away = Number(process.argv[2] ?? 11);
const houses = placeHouses();
console.log(`${houses.length} houses`);
DISTRICTS.forEach((district, kind) => {
  const spots = houses.filter((house) => house.kind === kind).map((house) => {
    // the front is local +z, which is "back along" the land
    const around = house.around + Math.sin(house.turn) * away;
    const along = house.along - Math.cos(house.turn) * away;
    return { house, around, along, step: Math.abs(groundHeight(around, along) - house.height), road: Math.abs(roadDistance(around, along)) };
  });
  spots.sort((a, b) => a.step + a.road * 0.1 - b.step - b.road * 0.1);
  const { house, around, along } = spots[0];
  const face = Math.atan2(house.around - around, house.along - along);
  console.log(`${district.id.padEnd(9)} "anywhere mode=walk a=${around.toFixed(1)} l=${along.toFixed(1)} face=${face.toFixed(2)}"`);
});
