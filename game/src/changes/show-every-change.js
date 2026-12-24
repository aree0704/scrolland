// Watches the list of changes and shows each one on the land as it grows: this is where a delivery becomes visible.
import * as THREE from 'three';
import { AROUND, wayRound } from '../rules/the-map-is-the-world-unrolled.js';
import { howFar } from '../rules/a-delivery-changes-the-map-for-good.js';
import { shared } from '../drawing/land-shader.js';
import { LIT_BY, lightsSeenFromAfar } from '../lighting/lights-seen-from-afar.js';
import { roadById } from '../roads/road-curves.js';
import { groundHeight } from '../world/ground.js';
import { clearTheLine } from './clear-the-line.js';
import { fillTheCanal } from './fill-the-canal.js';
import { hangLanternsAlongTheCanal } from './hang-lanterns-along-the-canal.js';
import { layTheRailway } from './lay-the-railway.js';
import { lightTheChimneys } from './light-the-chimneys.js';
import { lightTheTowns } from './light-the-towns.js';
import { paintTheFields } from './paint-the-fields.js';
import { printYourName } from './print-your-name.js';
import { printYourStamp } from './print-your-stamp.js';
import { sailTheRegatta } from './sail-the-regatta.js';
import { spellWithSheep } from './spell-with-sheep.js';
import { stringTheRopes } from './string-the-ropes.js';
import { runTheHeadOfTheWater } from './the-head-of-the-water.js';

const gone = new THREE.Matrix4().makeScale(0, 0, 0);
const white = new THREE.Color('#fff4f0').multiplyScalar(1.5);
const pink = new THREE.Color('#f6c9cf').multiplyScalar(1.5);

/** Every light of the night as a point: a window or two to each house, the street lamps, the lanterns by the water. */
function everyLight(houses, streets, lanterns) {
  const inTown = (house) => (house.kind === 4 && house.around < 340 ? LIT_BY.inkwell : house.along > 1205 ? LIT_BY.margins : LIT_BY.home);
  return [
    ...houses.map((house, n) => ({ around: house.around, along: house.along, height: house.height + 3 + (n % 3) * 1.3, size: 1.5 + house.tint, by: inTown(house), warm: (n * 0.618) % 1 })),
    ...Object.entries(streets).flatMap(([town, spots]) => spots.map(({ around, along }) => ({ around, along, height: groundHeight(around, along) + 5, size: 1.4, by: LIT_BY[town], warm: 0.5 }))),
    ...lanterns.map(({ around, along, height }) => ({ around, along, height: height + 2.8, size: 1.9, by: LIT_BY.canal, warm: 0.15 })),
  ];
}

/** Builds everything that can change and returns { update(game, time, wrapTo) }. */
export function showEveryChange(stage, roads, plants, houses) {
  const { pieces, scene } = stage;
  const canal = fillTheCanal(pieces);
  const heads = runTheHeadOfTheWater(scene);
  const railway = layTheRailway(pieces);
  const track = clearTheLine(pieces);
  track.clear(0);
  const chimneys = lightTheChimneys(pieces, scene);
  const lamps = lightTheTowns(pieces);
  const lanterns = hangLanternsAlongTheCanal(pieces);
  const farLights = lightsSeenFromAfar(scene, everyLight(houses, lamps.spots, lanterns.spots));
  const pictures = { ...paintTheFields(pieces), 'own-stamp': [printYourStamp(pieces)] };
  const regatta = sailTheRegatta(stage);
  const flock = spellWithSheep(pieces);
  const ropes = stringTheRopes(scene);
  const shown = {};
  let bridgeDown = 0;

  /** Opens a road step by step: trees on it fall as it comes. */
  const openRoad = (id, share) => {
    const list = roads[id] ?? [];
    list.forEach((piece, n) => { piece.on = share > (n / Math.max(1, list.length)) * 0.8; });
    if (id !== 'the-avenue') return;
    const { line } = roadById[id];
    const reached = line.slice(0, Math.ceil(share * line.length));
    for (const plant of plants) {
      if (plant.wood !== 'avenue' || plant.felled) continue;
      if (!reached.some(([a, l]) => Math.hypot(wayRound(((a % AROUND) + AROUND) % AROUND, plant.around), plant.along - l) < 10)) continue;
      plant.felled = true;
      for (const { mesh, slot } of plant.meshes) {
        mesh.setMatrixAt(slot, gone);
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  };
  const bloom = (share) => {
    for (const [n, plant] of plants.entries()) {
      if (plant.kind !== 'fruit' || plant.inBloom || (n * 0.618) % 1 > share) continue;
      plant.inBloom = true;
      for (const { mesh, slot } of plant.meshes) {
        mesh.setColorAt(slot, n % 3 ? white : pink);
        mesh.instanceColor.needsUpdate = true;
      }
    }
  };
  const show = {
    'canal-fills': (share) => { canal.fill(share); lanterns.light(share); },
    'bridge-street': (share) => { bridgeDown = share * share * (3 - 2 * share); },
    'the-avenue': (share) => openRoad('the-avenue', share),
    'stone-causeway': (share) => openRoad('stone-causeway', share),
    'orchard-ride': (share) => openRoad('orchard-ride', share),
    'west-bridge': (share) => openRoad('west-bridge', share),
    'rail-open': (share) => track.clear(share),
    'rope-crane-bridge': (share) => ropes.grow('rope-crane-bridge', share),
    'rope-pear-viaduct': (share) => ropes.grow('rope-pear-viaduct', share),
    'rope-quill-needle': (share) => ropes.grow('rope-quill-needle', share),
    'inkwell-lights': (share) => { shared.uTownLit.value.x = share; lamps.light('inkwell', share); },
    'far-lights': (share) => { shared.uTownLit.value.y = share; lamps.light('margins', share); },
    blossom: bloom,
  };

  return {
    ropes,
    printed: null,
    bridgeDown: () => bridgeDown,
    /** Shows the present state. Returns true when something large moved, so that the wide shadows are drawn again. */
    update(game, time, wrapTo) {
      let redraw = false;
      for (const [id, share] of Object.entries(game.land.changes)) {
        if (shown[id] === share) continue;
        show[id]?.(share);
        for (const piece of pictures[id] ?? []) piece.on = share > 0.15;
        redraw ||= share >= 1 && ['the-avenue', 'bridge-street'].includes(id);
        shown[id] = share;
      }
      const lit = (id) => howFar(game.land, id);
      farLights.shine({ inkwell: lit('inkwell-lights'), margins: lit('far-lights'), canal: lit('canal-fills') }, stage.roll > 0.9995);
      const printed = lit('last-page') > 0.3 ? game.name : null;
      if (printed !== this.printed) {
        if (this.name) pieces.remove(this.name);
        this.name = printed === null ? null : printYourName(pieces, printed);
        this.printed = printed;
      }
      chimneys.smoke(time, lit, wrapTo);
      heads.run(lit('canal-fills'), time, wrapTo);
      regatta.sail(time, Math.min(lit('regatta'), lit('canal-fills') >= 1 ? 1 : 0), wrapTo, game.rider);
      flock.walk(lit('sheep-spell'), time);
      const { rider } = game;
      const riding = rider.mode === 'trolley';
      const rest = railway.rest;
      if (riding) this.lastTrolley = { around: rider.around, along: rider.along, height: rider.height - 0.6, heading: rider.heading };
      const at = this.lastTrolley ?? { ...rest, heading: 0 };
      railway.placeTrolley(at.around, at.height, at.along, at.heading, riding ? rider.ride.handle : 0, lit('rail-open') > 0.5);
      return redraw;
    },
  };
}
