// Wild geese fly the length of the land up where little weighs much; open your wings behind them and their wake takes you along.
import { ALONG, AROUND, RADIUS, wayRound } from './the-map-is-the-world-unrolled.js';

/**
 * Each skein turns back at the ends of the land. pace: metres a second, faster than any road. They fly where the middle is
 * empty: every rope that is strung through it sends one of them away for good.
 */
export const SKEINS = [
  { id: 'geese-of-tierwick', around: 226, height: 96, count: 9, pace: 15, start: 420 },
  { id: 'geese-of-quarters', around: 860, height: 108, count: 7, pace: 14, start: 2100 },
  { id: 'geese-of-longspan', around: 1010, height: 90, count: 7, pace: 16, start: 150 },
];
const RUN = ALONG - 60;

/** Where the leading goose of a skein is at a time, and which way it flies. */
export function whereTheGeeseAre(skein, time) {
  const run = (skein.start + time * skein.pace) % (RUN * 2);
  const back = run > RUN;
  const around = skein.around + Math.sin(time * 0.05 + skein.start) * 40;
  return { around: ((around % AROUND) + AROUND) % AROUND, along: 30 + (back ? RUN * 2 - run : run), height: skein.height, way: back ? -1 : 1 };
}

/** Where someone is, seen from a skein: metres behind its leader, to the side and above. */
function seenFrom(leader, rider) {
  return { behind: (leader.along - rider.along) * leader.way, aside: (wayRound(leader.around, rider.around) * (RADIUS - leader.height)) / RADIUS, above: rider.height - leader.height };
}

/** The nearest skein within so many metres, for pointing it out. */
export function geeseNearby(rider, time, reach, isLost = () => false) {
  return SKEINS.filter(({ id }) => !isLost(id)).map((skein) => whereTheGeeseAre(skein, time)).find((leader) => {
    const { behind, aside, above } = seenFrom(leader, rider);
    return Math.hypot(behind, aside, above) < reach;
  }) ?? null;
}

/**
 * Draws a rider on open wings along behind the leader, as long as they do not steer or dive out of it. Returns how firmly
 * the wake holds, 0 to 1.
 */
export function joinTheWake(rider, controls, time, seconds, isLost = () => false) {
  if (rider.wings < 0.5 || Math.abs(controls.turn) > 0.6 || Math.abs(controls.push) > 0.6) return 0;
  for (const skein of SKEINS) {
    if (isLost(skein.id)) continue;
    const leader = whereTheGeeseAre(skein, time);
    const { behind, aside, above } = seenFrom(leader, rider);
    if (behind < 0 || behind > 46 || Math.abs(aside) > 20 || Math.abs(above) > 16) continue;
    const hold = Math.min(1, seconds * 2.4);
    const speed = skein.pace + Math.max(-4, Math.min(7, (behind - 11) * 0.5));
    rider.speedAlong += (leader.way * speed - rider.speedAlong) * hold;
    rider.speedAround += (-aside * 0.7 - rider.speedAround) * hold;
    rider.speedUp += (Math.max(-3, Math.min(3, (1.2 - above) * 0.7)) - rider.speedUp) * hold * 1.6;
    return 1 - Math.min(0.7, Math.hypot(aside / 20, above / 16) * 0.7);
  }
  return 0;
}
