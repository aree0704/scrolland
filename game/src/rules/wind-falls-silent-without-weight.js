// You can hear height: wind and wheels fade with your weight, until the middle of the tube is quite silent.

/** How loud each sound of travelling is now, from 0 to 1. */
export function soundsOfTravel(rider, weight) {
  const rush = Math.min(1, (rider.airSpeed || Math.abs(rider.speed)) / 22);
  const onWheels = rider.mode === 'bike';
  return {
    wind: rush * rush * (0.15 + 0.85 * weight) * (rider.mode === 'air' ? 1 : 0.5),
    tyres: onWheels ? Math.min(1, Math.abs(rider.speed) / 12) * weight : 0,
    ticking: onWheels && rider.freewheel ? Math.min(1, rider.speed / 14) : 0,
    canvas: rider.mode === 'air' ? rider.wings * (0.3 + 0.7 * rush) * weight : 0,
    leaves: (rider.leaves ?? 0) * Math.min(1, rush * 2.5),
    hush: 1 - weight,
  };
}
