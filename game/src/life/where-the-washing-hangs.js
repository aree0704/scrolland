// Looks for places for washing lines: beside a house, clear of everybody else's, and with both posts on level ground.
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { bankDistance, groundHeight, plannedRoadDistance } from '../world/ground.js';

/** From the middle of a line to either post, in metres. */
export const TO_THE_POST = 4.6;
const FROM_THE_HOUSE = 11;
const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

/** How much lower one post would stand than the other, with the line turned so. */
function slantOf(around, along, turn) {
  const foot = (x) => groundHeight(tidy(around + Math.cos(turn) * x), along + Math.sin(turn) * x);
  const [one, two] = [foot(-TO_THE_POST), foot(TO_THE_POST)];
  return { slant: Math.abs(one - two), height: Math.min(one, two) };
}

/** Is there nothing of a list within so many metres of either post or of the middle of the line? */
const isClear = (things, room, around, along, turn) => [-TO_THE_POST, 0, TO_THE_POST].every((x) => {
  const at = [tidy(around + Math.cos(turn) * x), along + Math.sin(turn) * x];
  return things.every((thing) => Math.abs(thing.along - at[1]) > room || Math.hypot(wayRound(thing.around, at[0]), thing.along - at[1]) > room);
});

/** Up to `most` places: { around, along, height, turn, kind }. Every line runs along the slope, never up it. */
export function whereTheWashingHangs(houses, plants, most) {
  const places = [];
  const step = Math.max(1, Math.floor(houses.length / (most * 2.2)));
  for (let start = 0; start < step && places.length < most; start++) {
    for (let n = 3 + start; n < houses.length && places.length < most; n += step) {
      const house = houses[n];
      const way = house.turn + Math.PI / 2;
      const around = tidy(house.around + Math.cos(way) * FROM_THE_HOUSE);
      const along = house.along + Math.sin(way) * FROM_THE_HOUSE;
      if (plannedRoadDistance(around, along) < 6 || bankDistance(around, along).best > -6) continue;
      if (places.some((other) => Math.hypot(wayRound(other.around, around), other.along - along) < 12)) continue;
      const turns = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ((n % 5) * 0.4) + (k * Math.PI) / 8);
      const best = turns.filter((turn) => isClear(houses, 6, around, along, turn) && isClear(plants, 2.6, around, along, turn)).map((turn) => ({ turn, ...slantOf(around, along, turn) })).sort((a, b) => a.slant - b.slant)[0];
      if (best && best.slant < 0.3) places.push({ around, along, height: best.height, turn: best.turn, kind: n % 4 });
    }
  }
  return places;
}
