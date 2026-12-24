// Gathers everything that lives on the land and moves it once a frame.
import * as THREE from 'three';
import { landPaint } from '../drawing/land-shader.js';
import { paper, post } from '../changes/hang-lanterns-along-the-canal.js';
import { puntShape } from '../changes/sail-the-regatta.js';
import { CropsInTheFields } from '../districts/crops-in-the-fields.js';
import { GrassByTheRoad } from '../districts/grass-by-the-road.js';
import { floatTheBalloons } from '../discovery/float-the-balloons.js';
import { hideTheFinds } from '../discovery/hide-the-finds.js';
import { foldTheParachute } from '../letters/a-letter-on-its-parachute.js';
import { openTheDoors } from '../letters/doors-and-post-office.js';
import { CHANGES, OWN_STAMP } from '../letters/what-each-delivery-changes.js';
import { bringThePeople } from '../people/folk.js';
import { howFar } from '../rules/a-delivery-changes-the-map-for-good.js';
import { THINGS_TO_USE } from '../travel/things-to-use.js';
import { sendOutTheCarts } from './carts-on-the-roads.js';
import { letTheGeeseFly } from './geese-in-the-middle.js';
import { hangTheWashing } from './washing-on-the-lines.js';

/** What letters paint on the fields: crops make room for it. */
const PICTURES = [...CHANGES, OWN_STAMP].filter(({ kind }) => kind === 'paint');

/** Adds people, carts, geese, washing, doors, finds and punts. Returns { counts, live(game, time, centre) }. */
export function settleTheLand(stage, world) {
  const people = bringThePeople(stage);
  const carts = sendOutTheCarts(stage);
  const geese = letTheGeeseFly(stage);
  const washing = hangTheWashing(stage.pieces, world.houses, world.plants);
  const doors = openTheDoors(stage);
  const finds = hideTheFinds(stage);
  const balloons = floatTheBalloons(stage);
  const parachute = foldTheParachute(stage);

  const grass = new GrassByTheRoad(stage);
  const crops = new CropsInTheFields(stage, world.fields, world.houses);

  const wood = landPaint({ vertexColors: true, bend: 'rigid' });
  const model = puntShape();
  const moored = THINGS_TO_USE.filter((thing) => thing.kind === 'punt').map((thing) => {
    const mesh = new THREE.Mesh(model, wood);
    mesh.position.set(thing.around, -0.75, -(thing.along + 5));
    mesh.rotation.y = Math.PI / 2;
    return stage.pieces.add(mesh, thing.around, thing.along + 5, 5, { height: 0 });
  });
  const own = new THREE.Mesh(model, wood);
  own.frustumCulled = false;
  own.visible = false;
  // a lantern at the bow, for the night
  const glow = landPaint({ vertexColors: true, bend: 'rigid', glow: 0.9, glowColor: '#ffb45c', clear: 0.5 });
  const bow = [new THREE.Mesh(post(), wood), new THREE.Mesh(paper(), glow)];
  for (const part of bow) {
    part.frustumCulled = false;
    part.visible = false;
    stage.scene.add(part);
  }
  stage.scene.add(own);

  return {
    counts: { people: people.count, carts: carts.count, washing },
    live(game, time, centre) {
      people.live(game, time, centre);
      carts.roll(time, centre, game.rider);
      // the geese keep the game's own clock: a rider in their wake has to be where they are drawn
      geese.fly(game?.time ?? time, centre);
      const { rider } = game;
      grass.grow(rider.around, rider.along, stage.roll > 0.9995 && rider.height < 70, game.walls);
      crops.grow(rider.around, rider.along, stage.roll > 0.9995 && rider.height < 90, PICTURES.filter(({ id }) => howFar(game.land, id) > 0.15), game.walls);
      doors.mark(game.boundFor, rider, time, centre);
      finds.show(game.discovery, time);
      balloons.show(game.discovery, game.time);
      parachute.show(game.falling, rider, time, stage.roll > 0.9995);
      const afloat = game.tools.isOpen('canal');
      for (const piece of moored) piece.on = afloat;
      own.visible = rider.mode === 'punt';
      if (own.visible) {
        own.position.set(rider.around, rider.height - 0.95, -rider.along);
        own.rotation.y = -rider.heading;
      }
      for (const part of bow) {
        part.visible = own.visible;
        if (!own.visible) continue;
        part.position.set(rider.around + Math.sin(rider.heading) * 1.9, rider.height - 0.6, -(rider.along + Math.cos(rider.heading) * 1.9));
        part.rotation.y = -rider.heading;
        part.scale.setScalar(0.72);
      }
    },
  };
}
