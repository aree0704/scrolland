// The people of the land: one kind to each district, standing at their doors, walking the roads and waving at you.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { isGone } from '../rules/every-letter-opens-and-closes.js';
import { HEARING, WAVING } from '../rules/ring-the-bell-and-ask.js';
import { DISTRICTS } from '../districts/district-list.js';
import { STALLS } from '../districts/where-the-markets-stand.js';
import { landPaint } from '../drawing/land-shader.js';
import { DOORS } from '../letters/where-the-doors-face.js';
import { makesWay } from '../life/make-way-for-the-rider.js';
import { shape } from '../models/shape-kit.js';
import { ROAD_LINES } from '../roads/road-curves.js';
import { upAndDown } from '../life/up-and-down-the-road.js';
import { groundHeight } from '../world/ground.js';
import { canalAlong } from '../world/land-features.js';
import { seededRandom } from '../world/seeded-random.js';
import { FOLK_HEADS } from './folk-heads.js';

const COATS = {
  ram: ['#4f7a4a', '#f4e3b8'], badger: ['#b04a2c', '#f6dcb0'], hare: ['#d49a2e', '#fff3d4'], otter: ['#2f7f88', '#f4e6c6'],
  magpie: ['#3f5f86', '#ffffff'], pig: ['#7da05c', '#fff0d8'], heron: ['#7c93a3', '#f6efdc'], mole: ['#8f5b50', '#f3d9a8'],
};
const STANDS = { heron: '#e9a23a', magpie: '#3a3f4a' };
const WALKERS = 11;
const SEEN_FROM = 210;
const BANKS = [
  ['magpie', 124, 1], ['magpie', 127.4, 1], ['magpie', 77.4, -0.72], ['magpie', 79.8, -0.76], ['ram', 133, -1], ['magpie', 178, 1], ['pig', 440, 1], ['pig', 452, 1], ['badger', 446, -1],
  ['heron', 772, 1], ['heron', 784, 1], ['hare', 758, -1], ['mole', 1090, 1], ['otter', 1010, -1], ['otter', 1018, -1], ['mole', 1108, 1],
];

const tidy = (around) => ((around % AROUND) + AROUND) % AROUND;

const bodyOf = (kind) => shape((kit) => {
  const [coat, trim] = COATS[kind];
  const feet = STANDS[kind] ?? '#4a3528';
  for (const x of [-0.14, 0.14]) {
    kit.pillar(0.09, 0.1, 0.4, { at: [x, 0, 0], paint: feet, sides: 8 });
    kit.ball(0.12, { at: [x, 0.06, -0.07], scale: [0.9, 0.6, 1.6], paint: feet, sides: 8, rows: 6 });
  }
  kit.turned([[0.4, 0.3], [0.36, 0.42], [0.29, 0.72], [0.28, 0.92], [0.17, 1.12], [0.02, 1.16]], { paint: coat, sides: 18, scale: [1, 1, 0.86] });
  kit.turned([[0.405, 0.3], [0.41, 0.36], [0.38, 0.42]], { paint: trim, sides: 18, scale: [1, 1, 0.86] });
  kit.ring(0.2, 0.065, { at: [0, 1.09, 0], turn: [Math.PI / 2, 0, 0], paint: trim, sides: 16 });
  kit.box(0.5, 0.6, 0.04, { at: [0, 0.38, -0.3], turn: [0.12, 0, 0], paint: trim });
  kit.group({ at: [0, 1.4, 0] }, () => FOLK_HEADS[kind](kit));
});

const armOf = (kind) => shape((kit) => {
  const [coat, trim] = COATS[kind];
  kit.pillar(0.1, 0.08, 0.46, { paint: coat, sides: 8 });
  kit.pillar(0.095, 0.095, 0.08, { at: [0, 0.42, 0], paint: trim, sides: 8 });
  kit.ball(0.1, { at: [0, 0.56, 0], paint: STANDS[kind] ?? '#f1dcc0', sides: 8, rows: 6 });
});

/** Adds everyone. Returns { live(game, time, centre) } which moves walkers and arms. */
export function bringThePeople(stage) {
  const random = seededRandom(77);
  const paint = landPaint({ vertexColors: true, bend: 'rigid', defines: { RIM: '0.35' } });
  const crowd = Object.fromEntries(DISTRICTS.map((district) => [district.people, []]));

  // those who wait for a letter stand at their own door, a little larger, and wave when theirs is in hand
  for (const { id, people, stand, turn } of DOORS) crowd[people].push({ letter: id, ...stand, turn, size: 1.25, phase: random() * 6 });
  // some stand on the banks of the canal and cheer when the water comes
  for (const [kind, around, bank] of BANKS) crowd[kind].push({ banks: true, around, along: canalAlong(around) + bank * 10.5, turn: bank > 0 ? Math.PI : 0, size: 1.35 + random() * 0.15, phase: random() * 6 });
  // behind every stall stands its keeper, and before it somebody who cannot decide
  for (const { around, along, turn, district } of STALLS) {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const at = (ahead, aside) => ({ around: around + sin * ahead + cos * aside, along: along + cos * ahead - sin * aside });
    crowd[DISTRICTS[district].people].push({ ...at(-0.35, 0.2), turn, size: 1.12, phase: random() * 6 });
    if (random() < 0.8) crowd[DISTRICTS[district].people].push({ ...at(2.15, random() * 1.6 - 1.2), turn: turn + Math.PI, shops: true, size: 0.95 + random() * 0.2, phase: random() * 6 });
  }
  // the rest walk up and down the open roads of their own district
  DISTRICTS.forEach((district) => {
    const near = ROAD_LINES.filter((road) => !road.needs && road.id !== 'helter-spiral').map((road) => ({ road, away: Math.min(...road.line.map(([a, l]) => Math.hypot(wayRound(((a % AROUND) + AROUND) % AROUND, district.around), l - district.along))) })).sort((a, b) => a.away - b.away).slice(0, 5);
    for (let n = 0; n < WALKERS; n++) {
      const { road } = near[n % near.length];
      crowd[district.people].push({ road, at: random() * road.line.length, way: random() < 0.5 ? 1 : -1, pace: 0.24 + random() * 0.16, side: road.width / 2 + 0.05 - random() * 0.4, size: 0.95 + random() * 0.2, phase: random() * 6 });
    }
  });
  const meshes = Object.entries(crowd).map(([kind, list]) => {
    const body = new THREE.InstancedMesh(bodyOf(kind), paint, list.length);
    const arms = new THREE.InstancedMesh(armOf(kind), paint, list.length * 2);
    for (const mesh of [body, arms]) {
      mesh.frustumCulled = false;
      stage.scene.add(mesh);
    }
    return { list, body, arms };
  });

  const matrix = new THREE.Matrix4();
  const limb = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const tip = new THREE.Euler();
  const size = new THREE.Vector3();
  const spot = new THREE.Vector3();
  return {
    count: Object.values(crowd).reduce((sum, list) => sum + list.length, 0),
    live(game, time, centre) {
      if (game?.rang && game.rang !== this.heardAt) {
        this.heardAt = game.rang;
        this.rang = time;
      }
      for (const { list, body, arms } of meshes) {
        // only those who can be made out are handed on to be drawn
        let n = -1;
        for (const one of list) {
          let wave = 0;
          let step = 0;
          let { around, along } = one;
          let facing = one.turn;
          let aside = 0;
          let deck = -Infinity;
          if (one.road) {
            // nobody walks where a road used to be
            if (game && isGone(game.land, one.road.id)) continue;
            const { middle, height: road, across, side: hand, facing: ahead } = upAndDown(one.road, one.at + time * one.pace, one.side);
            const isRinging = time - (this.rang ?? -9) < WAVING;
            aside = makesWay({ around: tidy(middle.around), along: middle.along }, game?.rider, isRinging);
            // on a bridge there is no verge to skip to, and the parapet is close
            const lift = road - groundHeight(tidy(middle.around), middle.along);
            const isBridge = lift > 0.5;
            const side = hand * (one.side - 0.7 * Math.max(0, Math.min(1, lift)) + aside * (isBridge ? 0.4 : 1.7));
            around = middle.around + across[0] * side;
            along = middle.along + across[1] * side;
            deck = isBridge ? road : -Infinity;
            facing = ahead;
            step = time * 7 * one.pace * 3 + one.phase;
          } else if (game && one.banks) {
            const water = game.land.changes['canal-fills'] ?? 0;
            const toRider = Math.hypot(wayRound(one.around, game.rider.around), game.rider.along - one.along);
            // and to everyone who comes by in a punt they turn and wave
            const isPassing = game.rider.mode === 'punt' && toRider < 40;
            wave = (water > 0 && water < 1) || toRider < 12 || isPassing ? 1 : 0;
            if (isPassing) facing = Math.atan2(wayRound(one.around, game.rider.around), game.rider.along - one.along);
          } else if (game) {
            const toRider = Math.hypot(wayRound(one.around, game.rider.around), game.rider.along - one.along);
            const waits = Boolean(one.letter) && (game.post.satchel.includes(one.letter) || game.post.inHand === one.letter);
            if (toRider < (one.shops ? 9 : 40)) facing = Math.atan2(wayRound(one.around, game.rider.around), game.rider.along - one.along);
            wave = waits || toRider < 14 ? 1 : 0;
          }
          // the bell: everyone within earshot waves, walkers too
          if (game && time - (this.rang ?? -9) < WAVING && Math.hypot(wayRound(around, game.rider.around), game.rider.along - along) < HEARING * 1.8) wave = 1;
          const flat = tidy(around);
          // half way to the verge they are in the air
          const height = Math.max(groundHeight(flat, along), deck) + aside * (1 - aside) * 1.6;
          const away = stage.fromEye(flat, height, along);
          if (away > SEEN_FROM) continue;
          n++;
          const bob = step ? Math.abs(Math.sin(step)) * 0.09 : Math.sin(time * 2 + one.phase) * 0.015 + wave * Math.abs(Math.sin(time * 5 + one.phase)) * 0.1;
          tip.set(0, -facing, step ? Math.sin(step) * 0.07 : 0);
          turn.setFromEuler(tip);
          const ducks = away < 4.2;
          matrix.compose(spot.set(stage.nearCopy(flat, centre), height + 0.12 + bob, -along), turn, size.setScalar(ducks ? 0.001 : one.size));
          body.setMatrixAt(n, matrix);
          if (away < 60) stage.spots?.under(stage.nearCopy(flat, centre), along, height, { wide: 1.15 * one.size, strength: 0.85 * Math.min(1, (60 - away) / 25) });
          for (const side of [-1, 1]) {
            // on the banks they cheer with both arms, wide of the head, so that it can be seen from the water
            const up = wave && (side > 0 || one.banks);
            const swing = step ? Math.sin(step) * 0.7 * side : 0.1;
            const wide = (one.banks ? 0.8 : 0.45) + Math.sin(time * 8 + one.phase) * (one.banks ? 0.25 : 0.4);
            tip.set(up ? -0.15 : swing, 0, up ? -side * wide : Math.PI + side * 0.35);
            limb.makeRotationFromEuler(tip).setPosition(side * 0.27, 0.98, 0);
            arms.setMatrixAt(n * 2 + (side > 0 ? 1 : 0), limb.premultiply(matrix));
          }
        }
        body.count = n + 1;
        arms.count = body.count * 2;
        body.visible = arms.visible = body.count > 0;
        body.instanceMatrix.needsUpdate = true;
        arms.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
