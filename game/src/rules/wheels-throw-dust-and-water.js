// What moves leaves a mark: dust and pebbles behind the wheel, a cloud in a skid, a ring where you land, spray, torn leaves.

export const MOST_BITS = 150;
const LIGHT_PULL = 3.2;

/** A pool of small things in the air, on flat coordinates like everything else. */
export function newDust() {
  return { bits: Array.from({ length: MOST_BITS }, () => ({ age: 1, life: 1 })), next: 0, owed: 0, drawn: 0 };
}

// a counter instead of dice: the same ride always throws the same dust
const roll = (dust) => {
  dust.drawn = (dust.drawn * 16807 + 11) % 2147483647;
  return dust.drawn / 2147483647;
};

function throwUp(dust, kind, rider, { back = 0, side = 0, high = 0.05, up = 1, fast = 0, sideways = 0, size = 0.3, life = 0.9 }) {
  const [sin, cos] = [Math.sin(rider.heading), Math.cos(rider.heading)];
  const bit = dust.bits[dust.next];
  dust.next = (dust.next + 1) % MOST_BITS;
  Object.assign(bit, {
    kind, age: 0, life, size, ground: rider.height - Math.max(0, rider.mode === 'air' ? rider.above ?? 0 : 0), height: rider.height + high,
    around: rider.around - sin * back + cos * side, along: rider.along - cos * back - sin * side,
    speedAround: sin * fast + cos * sideways, speedAlong: cos * fast - sin * sideways, speedUp: up,
  });
}

/** One step: what the wheel, the skid or the pole throws up now, and all that is in the air moves on. */
export function throwDustAndWater(dust, rider, seconds) {
  const speed = Math.abs(rider.speed);
  const loose = () => roll(dust) - 0.5;
  let rate = 0;
  if (rider.mode === 'bike') rate = Math.max(0, speed - 2.5) * 4.6 + (rider.skid > 0.3 && speed > 3 ? 46 : 0);
  else if (rider.mode === 'walk') rate = speed > 3.4 ? 9 : 0;
  else if (rider.mode === 'punt') rate = speed * 6;
  dust.owed = Math.min(6, dust.owed + rate * seconds);
  while (dust.owed >= 1) {
    dust.owed -= 1;
    if (rider.mode === 'punt') {
      throwUp(dust, 'water', rider, { back: 0.5 + loose() * 0.5, side: 0.55 + loose() * 0.3, high: -0.6, sideways: 0.4 + loose() * 1.6, up: 2.4 + roll(dust) * 1.6, size: 0.03 + roll(dust) * 0.045, life: 0.7 });
    } else if (rider.wet) throwUp(dust, 'water', rider, { back: 0.5, side: loose() * 0.4, sideways: loose() * 3, up: 2 + roll(dust) * 2, fast: speed * 0.3, size: 0.12, life: 0.7 });
    else if (roll(dust) < 0.24) throwUp(dust, 'pebble', rider, { back: 0.75, side: loose() * 0.2, sideways: loose() * 2.6, up: 1.4 + roll(dust) * 2, fast: -speed * 0.12, size: 0.045 + roll(dust) * 0.03, life: 0.65 });
    else {
      const cloud = rider.skid > 0.3 ? 1.7 : 1;
      throwUp(dust, 'dust', rider, { back: 0.7 + roll(dust) * 0.3, side: loose() * 0.3, sideways: loose() * 1.1 * cloud, up: 0.35 + roll(dust) * 0.7, fast: speed * 0.16, size: (0.17 + roll(dust) * 0.22) * cloud, life: 0.7 + roll(dust) * 0.5 });
    }
  }
  // whoever brushes past a hedge or a tree takes some leaves along
  dust.shaken = Math.min(8, (dust.shaken ?? 0) + (rider.leaves ?? 0) * Math.min(12, rider.mode === 'air' ? rider.airSpeed : speed) * 5 * seconds);
  while (dust.shaken >= 1) {
    dust.shaken -= 1;
    throwUp(dust, roll(dust) < 0.5 ? 'leaf' : 'pale leaf', rider, { back: loose() * 1.6, side: loose() * 1.8, high: 0.4 + roll(dust) * 1.7, sideways: loose() * 3, up: 0.6 + roll(dust) * 1.6, fast: speed * 0.35, size: 0.05 + roll(dust) * 0.045, life: 0.9 + roll(dust) * 0.8 });
  }
  for (const bit of dust.bits) {
    if (bit.age >= bit.life) continue;
    const isLight = bit.kind !== 'pebble' && bit.kind !== 'water';
    bit.age += seconds;
    bit.speedUp -= (isLight ? LIGHT_PULL * (bit.kind === 'dust' ? 0.28 : 0.9) : 9.8) * seconds;
    const drag = Math.exp(-seconds * (isLight ? 2.4 : 0.5));
    bit.speedAround *= drag;
    bit.speedAlong *= drag;
    bit.around += bit.speedAround * seconds;
    bit.along += bit.speedAlong * seconds;
    bit.height = Math.max(bit.ground, bit.height + bit.speedUp * seconds);
  }
}

/** A ring of dust where you come down, wider the harder you land. */
export function landInARing(dust, rider, drop) {
  const many = Math.min(34, 10 + Math.round(drop * 2.4));
  for (let n = 0; n < many; n++) {
    const turn = (n / many) * Math.PI * 2;
    const push = 1.6 + Math.min(5, drop * 0.4) + roll(dust);
    throwUp(dust, rider.wet ? 'water' : 'dust', rider, {
      back: -Math.cos(turn) * 0.4, side: Math.sin(turn) * 0.4, fast: Math.cos(turn) * push, sideways: Math.sin(turn) * push,
      up: 0.5 + roll(dust), size: 0.2 + roll(dust) * 0.2 + drop * 0.012, life: 0.7 + roll(dust) * 0.4,
    });
  }
}

/** How large a bit is now: it swells quickly and shrinks away. */
export const sizeNow = (bit) => {
  if (bit.age >= bit.life) return 0;
  const t = bit.age / bit.life;
  return bit.kind === 'dust' ? bit.size * (0.62 + Math.min(0.8, t * 3)) * (1 - t * t) : bit.size * (1 - t * t);
};
