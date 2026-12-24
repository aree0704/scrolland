// The way you chose lies on the land as a red line: up the wall, over the top and down to the door. No arrow is needed.

/** How far along a route you are: the nearest of its points, and how far off it you have strayed. */
export function placeOnTheLine(points, rider, wayRound) {
  let nearest = 0;
  let away = Infinity;
  for (let n = 0; n < points.length; n++) {
    const gap = Math.hypot(wayRound(points[n][0], rider.around), points[n][1] - rider.along);
    if (gap < away) {
      away = gap;
      nearest = n;
    }
  }
  return { nearest, away };
}

/**
 * Keeps the line true: it is cut behind you as you ride, and found again when you leave it.
 * Returns { points, metres, lost } for drawing and for the plate over the address.
 */
export function followTheRedLine(route, rider, wayRound, strayLimit = 45) {
  if (!route?.points?.length) return { points: [], metres: 0, lost: true };
  const { nearest, away } = placeOnTheLine(route.points, rider, wayRound);
  const points = route.points.slice(nearest);
  let metres = away;
  for (let n = 1; n < points.length; n++) metres += Math.hypot(points[n][0] - points[n - 1][0], points[n][1] - points[n - 1][1]);
  return { points, metres, lost: away > strayLimit };
}
