// Whoever has read every wood, found every hidden thing and climbed every landmark is put on the map as its new stamp.

/** How much of the land has been noticed: { done, of }. totals: { read, found, climbed }, the counts of all there is. */
export function howMuchIsNoticed(discovery, totals) {
  const lists = Object.entries(totals);
  return {
    done: lists.reduce((sum, [list, most]) => sum + Math.min(most, discovery[list].length), 0),
    of: lists.reduce((sum, [, most]) => sum + most, 0),
  };
}

/** True once, at the moment when nothing is left to notice. */
export function nothingIsLeftToNotice(discovery, totals) {
  if (discovery.isPrinted) return false;
  const { done, of } = howMuchIsNoticed(discovery, totals);
  discovery.isPrinted = done >= of;
  return discovery.isPrinted;
}
