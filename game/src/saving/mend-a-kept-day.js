// Reads a kept day with care: what an older map or a torn page left behind is dropped, and everything else is carried on.
import { FIGURES } from '../discovery/overhead-figures.js';
import { FINDS } from '../discovery/find-list.js';
import { LANDMARKS } from '../landmarks/landmark-list.js';
import { FIRST_LETTERS, LETTERS } from '../letters/letter-list.js';
import { CHANGES, OWN_STAMP } from '../letters/what-each-delivery-changes.js';
import { PAIRS, rivalOf } from '../rules/letters-that-exclude-each-other.js';
import { GEAR } from '../rules/stamps-buy-better-gear.js';
import { ALONG, AROUND } from '../rules/the-map-is-the-world-unrolled.js';

const isNumber = (value) => Number.isFinite(value);
/** The names on a list that this map still knows, each once. */
const known = (list, names) => (Array.isArray(list) ? [...new Set(list)].filter((id) => typeof id === 'string' && (!names || names.includes(id))) : []);
const idsOf = (list) => list.map(({ id }) => id);
const numbers = (from, names) => Object.fromEntries(names.filter((name) => isNumber(from?.[name])).map((name) => [name, from[name]]));

/** A clock for each letter that is being timed, as far as both its numbers can be read. */
const mendTheClocks = (clocks) => Object.fromEntries(Object.entries(clocks ?? {}).filter(([id, clock]) => LETTERS[id] && isNumber(clock?.par) && isNumber(clock.spent)));

function mendThePost(post) {
  const letters = Object.keys(LETTERS);
  // an answer carried to a door counts again, so one name may stand on this list more than once
  const delivered = Array.isArray(post.delivered) ? post.delivered.filter((id) => letters.includes(id)) : [];
  const byGoose = known(post.byGoose, letters).filter((id, n, all) => rivalOf(id) && !all.slice(0, n).includes(rivalOf(id)));
  // of two that exclude each other only one can have arrived first; a day from before there were pairs is put right here
  const refused = [];
  for (const { sides } of PAIRS) {
    const both = sides.map(([id]) => id);
    const first = both.find((id) => byGoose.includes(id)) ?? both.find((id) => delivered.includes(id) && !known(post.refused, letters).includes(id));
    if (first) refused.push(rivalOf(first));
  }
  const isFinished = letters.every((id) => delivered.includes(id) || refused.includes(id) || byGoose.includes(id));
  const satchel = known(post.satchel, letters).filter((id) => isFinished || ![...delivered, ...refused, ...byGoose].includes(id));
  if (!satchel.length && !delivered.length) satchel.push(...FIRST_LETTERS);
  const inHand = satchel.includes(post.inHand) ? post.inHand : satchel[0] ?? null;
  return {
    delivered, refused, byGoose, lying: numbers(post.lying, idsOf(PAIRS)), satchel, inHand, gear: known(post.gear, idsOf(GEAR)), clocks: mendTheClocks(post.clocks), stamps: 0, ...numbers(post, ['stamps', 'answersWritten', 'secondsSaved']),
  };
}

/** The kept day as the game can use it, or null when nothing of it can be read. */
export function mendAKeptDay(kept) {
  if (!kept || typeof kept !== 'object' || !kept.post || typeof kept.post !== 'object') return null;
  const { rider, discovery } = kept;
  const isOnTheLand = (place) => ['around', 'along', 'height'].every((name) => isNumber(place?.[name])) && place.along >= 0 && place.along <= ALONG && Math.abs(place.around) <= AROUND * 2;
  const post = mendThePost(kept.post);
  // whatever has been delivered has changed the land, but for the letters that came too late
  const never = post.refused.map((id) => LETTERS[id].change);
  const changed = [...Object.keys(kept.changes ?? {}), ...[...post.delivered, ...post.byGoose].map((id) => LETTERS[id].change)].filter((id) => !never.includes(id));
  return {
    rider: isOnTheLand(rider) ? numbers(rider, ['around', 'along', 'height', 'heading']) : {},
    post,
    flag: isOnTheLand(kept.flag) ? numbers(kept.flag, ['around', 'along', 'height']) : null,
    changes: Object.fromEntries(known(changed, idsOf([...CHANGES, OWN_STAMP])).map((id) => [id, 1])),
    lamp: { ...numbers(kept.lamp, ['along']), ...(Math.abs(kept.lamp?.way) === 1 ? { way: kept.lamp.way } : {}) },
    discovery: {
      read: known(discovery?.read, idsOf(FIGURES)),
      found: known(discovery?.found, idsOf(FINDS)),
      climbed: known(discovery?.climbed, idsOf(LANDMARKS)),
      heard: known(discovery?.heard),
      told: known(discovery?.told),
    },
    counts: numbers(kept.counts, ['leaps', 'metres', 'crossings', 'byAir', 'mostInOneFlight']),
    time: isNumber(kept.time) ? Math.max(0, kept.time) : 0,
    name: typeof kept.name === 'string' ? kept.name : undefined,
  };
}
