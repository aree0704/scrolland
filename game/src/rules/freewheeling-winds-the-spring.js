// Rolling wheels wind the spring in the hub, fastest when you freewheel downhill; a leap spends all of it at once.

/** Adds to the spring while the wheels turn. A freewheel ticks faster than a pedalled wheel. */
export function windTheSpring(rider, seconds) {
  const rolling = Math.min(1, Math.abs(rider.speed) / 11);
  const free = rider.pedalling === 0 && rider.speed > 4;
  const hill = Math.max(0, -rider.grade) * 1.6;
  const gain = rolling * (free ? 0.16 + hill * 0.5 : 0.055);
  rider.freewheel = free;
  rider.spring = Math.min(1, rider.spring + gain * seconds);
  return rider.spring;
}

/** The upward speed a leap gives: more spring, more speed; more letters, less. A stronger spring gives more of it. */
export function leapSpeed(spring, letters, stronger = 1) {
  return 9 + 16.6 * spring * stronger - 0.6 * letters;
}

/** Leaves the ground. Returns the upward speed that was used. */
export function leap(rider, letters, stronger = 1) {
  const up = leapSpeed(rider.spring, letters, stronger);
  rider.speedUp = Math.max(rider.speedUp, 0) + up;
  rider.spring = 0;
  rider.mode = 'air';
  rider.wings = 0;
  rider.leapFrom = { around: rider.around, along: rider.along, height: rider.height };
  return up;
}
