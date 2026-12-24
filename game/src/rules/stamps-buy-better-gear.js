// Stamps are money: each town's market sells one piece of gear, and each piece makes another way across the land cheaper.

/**
 * What is for sale, one piece in each district (0 to 7). `by` is how much it changes the thing it works on, and the
 * comparing of ways reckons with it, so a stronger spring really does bring more roofs within reach of a leap.
 */
export const GEAR = [
  { id: 'spring', name: 'A STRONGER SPRING', price: 45, district: 0, by: 1.24, does: 'Every crossing needs less height: now the Pear is tall enough, and with a light bag Bridge Street.' },
  { id: 'hook', name: 'A ROLLER HOOK', price: 30, district: 1, by: 1.4, does: 'You run along the ropes almost half as fast again.' },
  { id: 'wax', name: 'WAXED WINGS', price: 40, district: 2, by: 0.74, does: 'A glide goes a third further for the same height.' },
  { id: 'pole', name: 'A LONG POLE', price: 25, district: 3, by: 1.4, does: 'Every push sends the punt almost half as fast again.' },
  { id: 'lantern', name: 'A NIGHT LANTERN', price: 35, district: 4, by: 1, does: 'Every door opens to you, at any hour, in light or dark.' },
  { id: 'straps', name: 'BROAD STRAPS', price: 40, district: 5, by: 0.5, does: 'Letters weigh half as much, on the road and in the air.' },
  { id: 'gears', name: 'BRASS GEARS', price: 50, district: 6, by: 0.78, does: 'The pedals turn easier: faster on the flat and up hills.' },
  { id: 'oil', name: 'TROLLEY OIL', price: 20, district: 7, by: 1.45, does: 'Each stroke of the handle takes the trolley further.' },
];

/** How much a piece of gear changes the thing it works on; 1 while you do not own it. */
export const effectOf = (post, id) => (post.gear?.includes(id) ? GEAR.find((piece) => piece.id === id).by : 1);

/** How many letters the satchel feels like. */
export const lettersFelt = (post, letters) => letters * effectOf(post, 'straps');

/** Buys a piece of gear at its market. Returns 'bought', 'owned' or how many stamps are still missing. */
export function buyTheGear(post, piece) {
  post.gear ??= [];
  if (post.gear.includes(piece.id)) return 'owned';
  if (post.stamps < piece.price) return piece.price - post.stamps;
  post.stamps -= piece.price;
  post.gear.push(piece.id);
  return 'bought';
}
