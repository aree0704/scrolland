// Warm air rises over working chimneys and over ripe fields under the lamp; circle in it and it carries you up.

/**
 * How fast the air rises at a place. columns: { around, along, reach, strength, sunny, needs }. A sunny column works
 * only while the lamp is near; a chimney only once its fire is lit. isLost: a letter may have taken a warm place for good.
 */
export function warmAirAt(place, columns, wayRound, isLit, lampAlong, isLost = () => false) {
  let rise = 0;
  for (const column of columns) {
    if ((column.needs && !isLit(column.needs)) || isLost(column.id)) continue;
    const away = Math.hypot(wayRound(column.around, place.around), place.along - column.along);
    const reach = column.reach * (1 + place.height / 220);
    if (away > reach) continue;
    const sun = column.sunny ? Math.max(0, 1 - Math.abs(lampAlong - column.along) / 420) : 1;
    const top = place.height > 165 ? Math.max(0, 1 - (place.height - 165) / 30) : 1;
    const middle = 1 - (away / reach) ** 2;
    rise = Math.max(rise, column.strength * middle * sun * top);
  }
  return rise;
}
