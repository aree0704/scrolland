// Ring your bell near people and they wave; the nearest one tells you a single thing worth looking for, and it goes on your map.

/** How far the bell carries, and how long they wave after it. */
export const HEARING = 24;
export const WAVING = 3.2;

/** The nearest person who can hear you: people are { id, knows, around, along }. */
export function whoHears(rider, people, away) {
  let best = null;
  let near = HEARING;
  for (const person of people) {
    const metres = away(rider, person);
    if (metres < near) {
      near = metres;
      best = person;
    }
  }
  return best;
}

/** What is still news to you: not read, not found and not heard of. */
export const isNews = (discovery, thing) => ![discovery.read, discovery.found, discovery.heard].some((list) => list.includes(thing.id));

/**
 * Those at their doors look up all day and know the woods overhead; market keepers know what fell off which cart. Each
 * person tells one thing, the nearest they can see that is news to you. Returns { person, thing } or null if nobody hears.
 */
export function ringTheBell(discovery, rider, people, things, away, canSee) {
  const person = whoHears(rider, people, away);
  if (!person) return null;
  if (discovery.told.includes(person.id)) return { person, thing: null };
  const known = things.filter((thing) => isNews(discovery, thing) && canSee(person, thing));
  const thing = known.sort((a, b) => (b.kind === person.knows) - (a.kind === person.knows) || away(person, a) - away(person, b))[0] ?? null;
  if (thing) {
    discovery.told.push(person.id);
    discovery.heard.push(thing.id);
  }
  return { person, thing };
}
