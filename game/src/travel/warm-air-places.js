// Where warm air rises: chimneys that a letter lights, and ripe fields that work while the lamp is over them.

/** mouth: how high the chimney opens, for one that belongs to a landmark and is built with it. The others are brick kilns. */
export const WARM_AIR = [
  { id: 'still', around: 507, along: 1009, reach: 17, strength: 9.5, needs: 'pear-chimney', mouth: 22.6 },
  { id: 'kiln', around: 1150, along: 936, reach: 17, strength: 9.5, needs: 'cut-chimney' },
  { id: 'vats', around: 182, along: 1236, reach: 17, strength: 9.5, needs: 'ink-chimney' },
  { id: 'smokehouse', around: 1076, along: 372, reach: 17, strength: 9.5, needs: 'quay-chimney' },
  { id: 'baker', around: 128, along: 120, reach: 16, strength: 8.5 },
  { id: 'potter', around: 256, along: 214, reach: 16, strength: 8.5 },
  { id: 'bees', around: 446, along: 1048, reach: 24, strength: 8.5, needs: 'blossom', hums: true },
  { id: 'wheat', around: 690, along: 300, reach: 26, strength: 7, sunny: true },
  { id: 'rape', around: 392, along: 760, reach: 26, strength: 7, sunny: true },
  { id: 'flats', around: 740, along: 790, reach: 26, strength: 7, sunny: true },
];
export const CHIMNEYS = WARM_AIR.filter((column) => !column.sunny && !column.hums);
export const KILNS = CHIMNEYS.filter((column) => !column.mouth);
