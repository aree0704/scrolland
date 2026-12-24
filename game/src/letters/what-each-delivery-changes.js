// What each delivery changes on the land, where you can see it happen, and which new way it opens.

/**
 * kind says how it is drawn; opens names the new way to travel, if there is one. seconds: how long it takes to grow.
 * at: where to look for it, high: how far above the ground there, reach: half the height of a picture on the ground.
 */
export const CHANGES = [
  { id: 'canal-fills', kind: 'canal', title: 'THE CANAL FILLS', note: 'Water runs both ways round the world. Where it meets, you can punt.', opens: 'canal', seconds: 26, at: [958, 690] },
  { id: 'bridge-street', kind: 'bridge', title: 'THE DRAWBRIDGE COMES DOWN', note: 'Bridge Street carries the ring road again.', opens: 'road', seconds: 6, at: [958, 330] },
  { id: 'the-avenue', kind: 'road', title: 'THE WOOD OPENS', note: 'An avenue runs straight from Low Meadow to Inkwell.', opens: 'road', seconds: 5, at: [130, 640] },
  { id: 'stone-causeway', kind: 'road', title: 'A CAUSEWAY IS LAID', note: 'The Needle and the Cutting are neighbours now.', opens: 'road', seconds: 5, at: [960, 955] },
  { id: 'orchard-ride', kind: 'road', title: 'THE ORCHARD GATES OPEN', note: 'You may ride right through the rings to Margin South.', opens: 'road', seconds: 5, at: [510, 1110] },
  { id: 'west-bridge', kind: 'road', title: 'THE SHORE ROAD IS MENDED', note: 'West Quay leads down to Stone Lock.', opens: 'road', seconds: 5, at: [850, 490] },
  { id: 'rail-open', kind: 'rail', title: 'THE LINE IS CLEAR', note: 'The weeds are off the rails and the signals are up. A pump trolley waits at both halts.', opens: 'rail', seconds: 6, at: [557, 640] },
  { id: 'rope-crane-bridge', kind: 'rope', title: 'A ROPE ACROSS THE WORLD', note: 'From the crane of Tierwick to the towers of Bridge Street, through the middle.', opens: 'rope', seconds: 8, at: [330, 437], high: 78 },
  { id: 'rope-pear-viaduct', kind: 'rope', title: 'THE CIDER ROPE IS STRUNG', note: 'From the Pear up to the Meeting Viaduct.', opens: 'rope', seconds: 8, at: [480, 1000], high: 72 },
  { id: 'rope-quill-needle', kind: 'rope', title: 'PEN AND COMPASS ARE JOINED', note: 'A rope runs from the Quill to the Needle.', opens: 'rope', seconds: 8, at: [150, 1012], high: 80 },
  { id: 'inkwell-lights', kind: 'lights', title: 'INKWELL LIGHTS UP', note: 'Every window in the dark town is lit. You can see it from anywhere.', opens: null, seconds: 5, at: [150, 940] },
  { id: 'pear-chimney', kind: 'chimney', title: 'THE STILL IS LIT', note: 'Warm air climbs beside the Pear. Circle in it.', opens: 'warm air', seconds: 6, at: [507, 1009], high: 26 },
  { id: 'cut-chimney', kind: 'chimney', title: 'THE BRICK KILN SMOKES', note: 'Warm air over the Cutting.', opens: 'warm air', seconds: 6, at: [1150, 936], high: 22 },
  { id: 'ink-chimney', kind: 'chimney', title: 'THE INK VATS BOIL', note: 'Warm air over Margin West.', opens: 'warm air', seconds: 6, at: [182, 1236], high: 22 },
  { id: 'quay-chimney', kind: 'chimney', title: 'THE SMOKEHOUSE IS LIT', note: 'Warm air over East Quay.', opens: 'warm air', seconds: 6, at: [1076, 372], high: 22 },
  { id: 'chalk-hare', kind: 'paint', title: 'A HARE OF CHALK', note: 'The turf is cut away: a white hare runs up the wall of the world.', opens: null, seconds: 4, at: [408, 470], reach: 46 },
  { id: 'flower-star', kind: 'paint', title: 'A FIELD OF FLOWERS', note: 'A star of poppies opens beside Margin East.', opens: null, seconds: 4, at: [720, 1186], reach: 46 },
  { id: 'sun-field', kind: 'paint', title: 'THE SUNFLOWERS ARE OUT', note: 'Long Barns grows a sun you can see from the far side.', opens: null, seconds: 4, at: [812, 236], reach: 44 },
  { id: 'sheep-spell', kind: 'sheep', title: 'THE SHEEP SPELL A WORD', note: 'Look up from the other side: the flock says HELLO.', opens: null, seconds: 9, at: [1226, 150], reach: 15 },
  { id: 'blossom', kind: 'blossom', title: 'THE ORCHARD BLOSSOMS', note: 'All seven rings turn white.', opens: null, seconds: 6, at: [480, 1000] },
  { id: 'regatta', kind: 'boats', title: 'THE REGATTA IS ON', note: 'Forty sails go round the world by water.', opens: null, seconds: 4, at: [240, 700] },
  { id: 'far-lights', kind: 'lights', title: 'THE MARGINS LIGHT UP', note: 'Lamps burn along the last road of the land.', opens: null, seconds: 5, at: [1112, 1270] },
  { id: 'pennants', kind: 'paint', title: 'THE COMPASS IS GILDED', note: 'The four great points of the stone compass shine.', opens: null, seconds: 4, at: [800, 1000], reach: 68 },
  { id: 'last-page', kind: 'finale', title: 'THE MAP IS FINISHED', note: 'Your name is printed on the first page, straight over the post office. Go home and look up.', opens: null, seconds: 6, at: [652, 98], reach: 34 },
];

/** The one change that no letter brings: it is for whoever has noticed everything. */
export const OWN_STAMP = { id: 'own-stamp', kind: 'paint', title: 'YOU ARE ON THE STAMP', note: 'Every wood read, everything found, every landmark climbed: the land prints you on its fields.', opens: null, seconds: 4, at: [354, 600], reach: 42 };

export const changeById = Object.fromEntries([...CHANGES, OWN_STAMP].map((change) => [change.id, change]));
export const secondsToGrow = (id) => changeById[id]?.seconds ?? 5;
