// On the open map you are a playing piece: the hare stands where you are, as tall as a landmark, and faces whoever reads.

/** Metres to a metre of hare: while the sheet unrolls, and when it lies flat and has to be read. */
const PIECE = { unrolling: 185, flat: 30 };
/** The reader looks down on the sheet: the piece leans back to meet the eye. */
const LEANS_BACK = 0.42;
const smooth = (t) => t * t * (3 - 2 * t);
const within = (low, high, value) => Math.max(low, Math.min(high, value));

/** How many times larger than life the piece is. open: how far the map is unrolled, 0 to 1. */
export function sizeOfThePiece(open) {
  // it grows only as fast as the eye rises: sooner it would fill the picture
  const grown = smooth(within(0, 1, (open - 0.15) / 0.24));
  const settled = smooth(within(0, 1, (open - 0.62) / 0.3));
  return 1 + (PIECE.unrolling + (PIECE.flat - PIECE.unrolling) * settled - 1) * grown;
}

/** Stands the figure on the sheet, turned to the reader, with the letter in the lifted hand. Returns its height in metres. */
export function standOnTheOpenMap(figure, rider, open, time) {
  const size = sizeOfThePiece(open);
  figure.place(rider.around, rider.height, rider.along, Math.PI + 0.35, LEANS_BACK * Math.min(1, size / PIECE.unrolling));
  figure.root.scale.setScalar(size);
  // the face is turned to the light, and the letter is held out to the same side
  figure.pose({ riding: false, weight: 1, time, shows: 1, way: 1.1, headTurn: 0.35, headUp: 0.28 });
  return size * 2;
}
