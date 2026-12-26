// Every letter that opens a way closes another one, for good: there are only so many stones, geese and warm fields on a map.

/** For each change: what it opens, what it closes, everything that is gone from then on, and where the closed thing was. */
export const OPENS_AND_CLOSES = {
  'canal-fills': { opens: 'A CANAL ROUND THE WORLD', closes: 'THE DRY ROAD', takes: ['dry-1', 'dry-2', 'dry-road'], was: [131, 700] },
  'dry-road': { opens: 'A ROAD ROUND THE WORLD', closes: 'THE CANAL', takes: ['canal', 'canal-fills'], was: [958, 690] },
  'rail-open': { opens: 'THE PUMP TROLLEY', closes: 'THE GREEN LANE', takes: ['green-lane'], was: [557, 760] },
  'green-lane': { opens: 'A LANE WITHOUT A HILL', closes: 'THE PUMP TROLLEY', takes: ['rail', 'rail-open'], was: [557, 640] },
  blossom: { opens: 'WARM AIR OVER WHITE RINGS', closes: 'THE ORCHARD RIDE', takes: ['orchard-ride'], was: [530, 1120] },
  'orchard-ride': { opens: 'A ROAD THROUGH THE RINGS', closes: "THE BEES' WARM AIR", takes: ['blossom'], was: [446, 1040] },
  'the-avenue': { opens: 'THE AVENUE', closes: 'THE WOOD AND LOCK LANE', takes: ['meadow-lock'], was: [58, 540] },
  'bridge-street': { opens: 'THE RING ROAD', closes: 'FAR LANE, FOR ITS PLANKS', takes: ['far-lane'], was: [590, 190] },
  'stone-causeway': { opens: 'THE CAUSEWAY', closes: 'THE NORTH ROAD, FOR ITS STONES', takes: ['ring-b3'], was: [950, 895] },
  'west-bridge': { opens: 'THE SHORE ROAD', closes: 'BARN ROAD, FOR ITS STONES', takes: ['barn-road'], was: [762, 500] },
  'rope-crane-bridge': { opens: 'A ROPE ACROSS THE WORLD', closes: 'THE GEESE OF TIERWICK', takes: ['geese-of-tierwick'], was: [226, 520] },
  'rope-pear-viaduct': { opens: 'THE CIDER ROPE', closes: 'THE GEESE OF QUARTERS', takes: ['geese-of-quarters'], was: [860, 820] },
  'rope-quill-needle': { opens: 'THE LAST ROPE', closes: 'THE GEESE OF LONGSPAN', takes: ['geese-of-longspan'], was: [1010, 520] },
  'pear-chimney': { opens: 'WARM AIR AT THE PEAR', closes: 'THE WARM RAPE FIELD', takes: ['rape'], was: [392, 760] },
  'quay-chimney': { opens: 'WARM AIR AT EAST QUAY', closes: 'THE WARM WHEAT FIELD', takes: ['wheat'], was: [690, 300] },
  'cut-chimney': { opens: 'WARM AIR AT THE CUTTING', closes: 'THE WARM CLAY FLATS', takes: ['flats'], was: [740, 790] },
  'ink-chimney': { opens: 'WARM AIR AT THE MARGIN', closes: "THE BAKER'S FIRE", takes: ['baker'], was: [128, 120] },
};

/** Everything that the letters delivered so far have taken from the land. It never comes back. */
export function whatIsGone(land) {
  const ids = Object.keys(land.changes);
  if (land.goneAfter !== ids.length) {
    land.goneAfter = ids.length;
    land.gone = new Set(ids.flatMap((id) => OPENS_AND_CLOSES[id]?.takes ?? []));
  }
  return land.gone;
}

/** Is this road, water, skein or warm field lost? Routes, prices, carts, people and the map all ask here. */
export const isGone = (land, thing) => whatIsGone(land).has(thing);

/** The ways opened and closed so far, newest first, for the open map and the last printing. */
export function openedAndClosed(land) {
  const done = Object.keys(land.changes).filter((id) => OPENS_AND_CLOSES[id]).reverse();
  return done.map((id) => ({ id, ...OPENS_AND_CLOSES[id] }));
}
