// Wherever you stand, landmarks hang in view: the game names the ones you can see and remembers those you have climbed.

/** The landmarks in the picture now, nearest first. view(place) gives { shown, middle }. */
export function landmarksInView(landmarks, view, away) {
  return landmarks
    .map((mark) => ({ mark, metres: away(mark), ...view(mark) }))
    .filter((seen) => seen.shown)
    .sort((a, b) => a.metres - b.metres);
}

/** Notes a landmark whose top you stand on. Every one is a place to leap from. */
export function noteTheClimb(discovery, landmarks, rider, away) {
  for (const mark of landmarks) {
    if (discovery.climbed.includes(mark.id)) continue;
    if (Math.abs(rider.height - mark.foot - mark.top[2]) < 3 && away(mark) < mark.top[3] + 4) {
      discovery.climbed.push(mark.id);
      return mark;
    }
  }
  return null;
}
