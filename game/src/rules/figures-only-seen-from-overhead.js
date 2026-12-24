// A wood is only trees while you stand in it; from the other side of the tube it is a fox, a key or an arrow. Look up to read it.

/** How long a wood must be held in the middle of the view before it turns into a picture. */
export const READING_TIME = 1.5;

/** Reading is something you do: with your head up, or from the air. Nobody notices a wood while watching the road. */
export const isReading = (rider, lookUp) => lookUp > 0.4 || (rider.mode === 'air' && rider.height > 60);

/**
 * Which figure you are reading now. You must be far round the tube or high above it, look up, and hold it near the
 * middle of your view. view(place) gives { shown, middle } for a place on the land. Returns the figure just read.
 */
export function readTheFigures(discovery, figures, rider, view, away, seconds, lookUp = 0) {
  let looking = null;
  let best = isReading(rider, lookUp) ? 0.3 : 0;
  for (const figure of figures) {
    if (discovery.read.includes(figure.id)) continue;
    const metres = away(rider, figure);
    if (metres < 170 || metres > 760) continue;
    const { shown, middle } = view(figure);
    if (shown && middle < best) {
      best = middle;
      looking = figure;
    }
  }
  discovery.gaze = looking && looking.id === discovery.gazeAt ? discovery.gaze + seconds : 0;
  discovery.gazeAt = looking?.id ?? null;
  if (looking && discovery.gaze > READING_TIME) {
    discovery.read.push(looking.id);
    discovery.gazeAt = null;
    return looking;
  }
  return null;
}

/** Picks up a hidden thing you are standing on; a figure you have read shows where its tip points. */
export function pickUpAFind(discovery, finds, rider, away) {
  for (const find of finds) {
    if (discovery.found.includes(find.id)) continue;
    if (away(rider, find) < 5) {
      discovery.found.push(find.id);
      return find;
    }
  }
  return null;
}
