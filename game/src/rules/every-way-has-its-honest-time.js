// Every way to a door in the same coin, seconds, so that road, water, rail, rope and air can be weighed against each other.
import { ROAD_PACE } from './beat-the-road-and-be-paid-for-it.js';

/** Metres a second on the way itself, stops and starts included; tools/clumsy-player.mjs holds them against real journeys. */
const PACE = { road: ROAD_PACE, canal: 9.6, rail: 16, rope: 11 };
/** Seconds to get on and off. */
const BOARDING = { road: 0, canal: 6, rail: 6, rope: 6 };
/** What a market sells to make each of them quicker. */
const QUICKER_WITH = { canal: 'pole', rail: 'oil', rope: 'hook' };
const CLIMBING = 9;
/** From the leap until the letter that was let go in the air is at its door, more for a door far along (tools/air-mail.mjs). */
const FLIGHT = 21;
const FLIGHT_A_METRE = 0.04;
/** To your own flag you have to come down yourself. */
const LANDING = 14;

/** Seconds for a way made of legs: metres = { road, canal, rail, rope }. effect(id) tells how much a piece of gear helps. */
export function secondsForTheWay(metres, effect = () => 1) {
  let seconds = 0;
  for (const [kind, far] of Object.entries(metres)) {
    if (far > 0) seconds += BOARDING[kind] + far / (PACE[kind] * (QUICKER_WITH[kind] ? effect(QUICKER_WITH[kind]) : 1));
  }
  return seconds;
}

/** Seconds to a place on the other side: the ride to the ladder, the climb, the leap, and the letter's fall or your own landing. */
export const secondsAcross = (roadMetres, climbMetres, alongMetres, byLetter) => roadMetres / ROAD_PACE + climbMetres / CLIMBING + FLIGHT + alongMetres * FLIGHT_A_METRE + (byLetter ? 0 : LANDING);

/** Seconds along a rope: the ride there, up one tower, through the middle, and down the other. */
export const secondsByRope = (roadMetres, climbMetres, ropeMetres, effect) => secondsForTheWay({ road: roadMetres, rope: ropeMetres }, effect) + climbMetres / CLIMBING;

/** Seconds that are worth getting off the bicycle for. */
const WORTH_IT = 3;

/** Seconds saved that are worth a word, and for how long after a letter came to hand it is said. */
const WORTH_A_WORD = 8;
const SAID_FOR = 15;

/** While a letter is fresh in the hand and the road is chosen: the quickest way that beats it, by how much, and its button. */
export function aBetterWay({ options, route, post, flag }) {
  if (flag || route?.kind !== 'road' || !((post.clocks?.[post.inHand]?.spent ?? SAID_FOR) < SAID_FOR)) return null;
  const open = options.filter((option) => option.open && option.seconds);
  const road = open.find((option) => option.kind === 'road');
  if (!road) return null;
  const best = open.reduce((quickest, option) => (option.seconds < quickest.seconds ? option : quickest), road);
  const saves = Math.round(road.seconds - best.seconds);
  return saves < WORTH_A_WORD ? null : { label: best.label, saves, button: String(options.filter((option) => option.open).indexOf(best) + 1) };
}

/** Marks every open way that beats the road: those are what looking up is for. */
export function markWhatBeatsTheRoad(options) {
  const road = options.find((option) => option.kind === 'road')?.seconds ?? Infinity;
  for (const option of options) option.beatsTheRoad = Boolean(option.open && option.seconds && option.seconds < road - WORTH_IT);
  return options;
}
