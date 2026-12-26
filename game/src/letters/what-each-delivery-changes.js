// What each delivery changes on the land, where you can see it happen, and which new way it opens.

/**
 * kind says how it is drawn; opens names the new way to travel, if there is one. seconds: how long it takes to grow.
 * was/now: the land before and after, in one line. at: where to look for it, high: how far above the ground there,
 * reach: half the height of a picture on the ground.
 */
export const CHANGES = [
  { id: 'canal-fills', kind: 'canal', title: 'THE CANAL FILLS', was: 'THE CANAL WAS DRY.', now: 'NOW IT GOES ALL THE WAY ROUND.', note: 'Water runs both ways round the world. Where it meets, you can punt.', opens: 'canal', seconds: 26, at: [958, 690] },
  { id: 'dry-road', kind: 'road', title: 'THE DRY ROAD IS PAVED', was: 'THE CANAL BED WAS MUD.', now: 'NOW A ROAD GOES ALL THE WAY ROUND.', note: 'The sluice is nailed shut. Wheels run round the world where boats might have.', opens: 'road', seconds: 12, at: [958, 690] },
  { id: 'green-lane', kind: 'road', title: 'THE OLD LINE IS A LANE', was: 'WEEDS GREW ON THE RAILS.', now: 'NOW IT IS A LANE FOR WHEELS.', note: 'The rails are gone. Ride from Windrow to the orchard without a hill.', opens: 'road', seconds: 6, at: [557, 640] },
  { id: 'bridge-street', kind: 'bridge', title: 'THE DRAWBRIDGE COMES DOWN', was: 'THE BRIDGE WAS UP.', now: 'NOW THE RING ROAD MEETS ITSELF.', note: 'Bridge Street carries the ring road again.', opens: 'road', seconds: 6, at: [958, 330] },
  { id: 'the-avenue', kind: 'road', title: 'THE WOOD OPENS', was: 'THE WOOD WAS A WALL.', now: 'NOW AN AVENUE RUNS THROUGH IT.', note: 'An avenue runs straight from Low Meadow to Inkwell.', opens: 'road', seconds: 5, at: [130, 640] },
  { id: 'stone-causeway', kind: 'road', title: 'A CAUSEWAY IS LAID', was: 'IT WAS A LONG WAY ROUND.', now: 'NOW A CAUSEWAY CUTS ACROSS.', note: 'The Needle and the Cutting are neighbours now.', opens: 'road', seconds: 5, at: [960, 955] },
  { id: 'orchard-ride', kind: 'road', title: 'THE ORCHARD GATES OPEN', was: 'THE ORCHARD WAS SHUT.', now: 'NOW YOU RIDE RIGHT THROUGH.', note: 'You may ride right through the rings to Margin South.', opens: 'road', seconds: 5, at: [510, 1110] },
  { id: 'west-bridge', kind: 'road', title: 'THE SHORE ROAD IS MENDED', was: 'THE SHORE ROAD HAD A HOLE.', now: 'NOW IT IS WHOLE.', note: 'West Quay leads down to Stone Lock.', opens: 'road', seconds: 5, at: [850, 490] },
  { id: 'rail-open', kind: 'rail', title: 'THE LINE IS CLEAR', was: 'WEEDS GREW ON THE RAILS.', now: 'NOW THE TROLLEY RUNS.', note: 'The weeds are off the rails and the signals are up. A pump trolley waits at both halts.', opens: 'rail', seconds: 6, at: [557, 640] },
  { id: 'rope-crane-bridge', kind: 'rope', title: 'A ROPE ACROSS THE WORLD', was: 'THERE WAS ONLY AIR.', now: 'NOW A ROPE CROSSES THE WORLD.', note: 'From the crane of Tierwick to the towers of Bridge Street, through the middle.', opens: 'rope', seconds: 8, at: [330, 437], high: 78 },
  { id: 'rope-pear-viaduct', kind: 'rope', title: 'THE CIDER ROPE IS STRUNG', was: 'THERE WAS ONLY AIR.', now: 'NOW A ROPE CLIMBS FROM THE PEAR.', note: 'From the Pear up to the Meeting Viaduct.', opens: 'rope', seconds: 8, at: [480, 1000], high: 72 },
  { id: 'rope-quill-needle', kind: 'rope', title: 'PEN AND COMPASS ARE JOINED', was: 'THE QUILL STOOD ALONE.', now: 'NOW A ROPE TIES IT TO THE NEEDLE.', note: 'A rope runs from the Quill to the Needle.', opens: 'rope', seconds: 8, at: [150, 1012], high: 80 },
  { id: 'inkwell-lights', kind: 'lights', title: 'INKWELL LIGHTS UP', was: 'INKWELL WAS DARK.', now: 'NOW EVERY WINDOW IS LIT.', note: 'Every window in the dark town is lit. You can see it from anywhere.', opens: null, seconds: 5, at: [150, 940] },
  { id: 'pear-chimney', kind: 'chimney', title: 'THE STILL IS LIT', was: 'THE STILL WAS COLD.', now: 'NOW WARM AIR LIFTS YOUR WINGS.', note: 'Warm air climbs beside the Pear. Circle in it.', opens: 'warm air', seconds: 6, at: [507, 1009], high: 26 },
  { id: 'cut-chimney', kind: 'chimney', title: 'THE BRICK KILN SMOKES', was: 'THE KILN WAS COLD.', now: 'NOW WARM AIR LIFTS YOUR WINGS.', note: 'Warm air over the Cutting.', opens: 'warm air', seconds: 6, at: [1150, 936], high: 22 },
  { id: 'ink-chimney', kind: 'chimney', title: 'THE INK VATS BOIL', was: 'THE VATS WERE COLD.', now: 'NOW WARM AIR LIFTS YOUR WINGS.', note: 'Warm air over Margin West.', opens: 'warm air', seconds: 6, at: [182, 1236], high: 22 },
  { id: 'quay-chimney', kind: 'chimney', title: 'THE SMOKEHOUSE IS LIT', was: 'THE SMOKEHOUSE WAS COLD.', now: 'NOW WARM AIR LIFTS YOUR WINGS.', note: 'Warm air over East Quay.', opens: 'warm air', seconds: 6, at: [1076, 372], high: 22 },
  { id: 'chalk-hare', kind: 'paint', title: 'A HARE OF CHALK', was: 'THE HILL WAS EMPTY.', now: 'NOW A WHITE HARE RUNS UP IT.', note: 'The turf is cut away: a white hare runs up the wall of the world.', opens: null, seconds: 4, at: [408, 470], reach: 46 },
  { id: 'flower-star', kind: 'paint', title: 'A FIELD OF FLOWERS', was: 'THE FIELD WAS BARE.', now: 'NOW IT IS A STAR OF POPPIES.', note: 'A star of poppies opens beside Margin East.', opens: null, seconds: 4, at: [720, 1186], reach: 46 },
  { id: 'sun-field', kind: 'paint', title: 'THE SUNFLOWERS ARE OUT', was: 'THE FIELD WAS BARE.', now: 'NOW A SUN GROWS THERE.', note: 'Long Barns grows a sun you can see from the far side.', opens: null, seconds: 4, at: [812, 236], reach: 44 },
  { id: 'sheep-spell', kind: 'sheep', title: 'THE SHEEP SPELL A WORD', was: 'THE SHEEP STOOD ANYHOW.', now: 'NOW THEY SPELL HELLO.', note: 'Look up from the other side: the flock says HELLO.', opens: null, seconds: 9, at: [1226, 150], reach: 15 },
  { id: 'blossom', kind: 'blossom', title: 'THE ORCHARD BLOSSOMS', was: 'THE ORCHARD WAS GREEN.', now: 'NOW ALL SEVEN RINGS ARE WHITE.', note: 'All seven rings turn white, and warm air hums over them. Circle in it.', opens: 'warm air', seconds: 6, at: [480, 1000] },
  { id: 'regatta', kind: 'boats', title: 'THE REGATTA IS ON', was: 'THE WATER WAS EMPTY.', now: 'NOW FORTY SAILS GO ROUND.', note: 'Forty sails go round the world by water.', opens: null, seconds: 4, at: [240, 700], dry: { title: 'THE REGATTA ROLLS', was: 'THE DRY ROAD WAS EMPTY.', now: 'NOW FORTY SAILS ROLL ROUND.', note: 'There is no water, so they have wheels. Forty sails go round the world by road.' } },
  { id: 'far-lights', kind: 'lights', title: 'THE MARGINS LIGHT UP', was: 'THE LAST ROAD WAS DARK.', now: 'NOW LAMPS BURN ALONG IT.', note: 'Lamps burn along the last road of the land.', opens: null, seconds: 5, at: [1112, 1270] },
  { id: 'pennants', kind: 'paint', title: 'THE COMPASS IS GILDED', was: 'THE COMPASS WAS DULL.', now: 'NOW ITS FOUR POINTS SHINE.', note: 'The four great points of the stone compass shine.', opens: null, seconds: 4, at: [800, 1000], reach: 68 },
  { id: 'last-page', kind: 'finale', title: 'THE MAP IS FINISHED', was: 'THE MAP HAD NO NAME ON IT.', now: 'NOW IT HAS YOURS.', note: 'Your name is printed on the first page, straight over the post office. Go home and look up.', opens: null, seconds: 6, at: [652, 98], reach: 34 },
];

/** The one change that no letter brings: it is for whoever has noticed everything. */
export const OWN_STAMP = { id: 'own-stamp', kind: 'paint', title: 'YOU ARE ON THE STAMP', was: 'NOBODY KNEW YOUR FACE.', now: 'NOW IT IS ON THE STAMP.', note: 'Every wood read, everything found, every landmark climbed: the land prints you on its fields.', opens: null, seconds: 4, at: [354, 600], reach: 42 };

export const changeById = Object.fromEntries([...CHANGES, OWN_STAMP].map((change) => [change.id, change]));
/** A change as it turns out on this land: where there is no water, boats have wheels. */
export const asItTurnsOut = (change, isDry) => (isDry && change.dry ? { ...change, ...change.dry } : change);
export const secondsToGrow =(id) => changeById[id]?.seconds ?? 5;
