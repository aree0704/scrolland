// The whole ground as it lies on the first morning: the painted map, and a shadow of touch under every tree and house.
import { paintContact, paintTheMap } from './paint-the-map.js';

/** Paints everything on one sheet and returns it, still open. */
export function paintTheFinishedMap({ fields, houses, plants }) {
  const sheet = paintTheMap(fields);
  for (const plant of plants) if (plant.kind !== 'hedge') paintContact(sheet, plant.around, plant.along, 4.2 * plant.scale, 0.42);
  for (const house of houses) paintContact(sheet, house.around, house.along, 9 * house.scale, 0.5);
  return sheet;
}
