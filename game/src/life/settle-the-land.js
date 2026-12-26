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

/** In the punt: how far the hare stands from its middle, how far ahead the lantern is, and its size. */
const EDGE = 0.92;
const BOW = 0.55;
const LARGE = 0.52;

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
  // one's own boat is not bent as a whole: what is, gets a window cut in it where it hides the rider
  const own = new THREE.Mesh(model, landPaint({ vertexColors: true }));
  own.frustumCulled = false;
  own.visible = false;
  // a large paper lantern hangs low in the boat: it lights whoever pushes the punt from below
  const glow = landPaint({ vertexColors: true, glow: 0.9, glowColor: '#ffb45c', clear: 0.5 });
  const bow = new THREE.Mesh(paper(), glow);
  const stand = new THREE.Mesh(post(), own.material);
  for (const part of [bow, stand]) {
    part.frustumCulled = part.visible = false;
    stage.scene.add(part);
  }
  stage.scene.add(own);

  return {
    counts: { people: people.count, carts: carts.count, washing },
    live(game, time, centre) {
      people.live(game, time, centre);
      carts.roll(time, centre, game.rider, game.land);
      // the geese keep the game's own clock: a rider in their wake has to be where they are drawn
      geese.fly(game?.time ?? time, centre, game?.tools.isLost);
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
      bow.visible = stand.visible = own.visible;
      stage.lantern = null;
      if (!own.visible) return;
      // the hare stands at the right-hand edge, where the pole goes in
      const [sin, cos] = [Math.sin(rider.heading), Math.cos(rider.heading)];
      const at = (ahead, right) => [rider.around + sin * ahead + cos * right, rider.along + cos * ahead - sin * right];
      const [around, along] = at(0, -EDGE);
      own.position.set(around, rider.height - 0.95, -along);
      own.rotation.y = bow.rotation.y = -rider.heading;
      const [a, l] = at(BOW, -EDGE * 1.7);
      // the lantern hangs beside the middle of its own model: that much further back and lower it is put
      const foot = at(BOW - 1.1 * LARGE, -EDGE * 1.7);
      const high = rider.height + 0.8;
      bow.position.set(foot[0], high - 2.65 * LARGE, -foot[1]);
      bow.scale.setScalar(LARGE);
      stand.position.set(foot[0], rider.height - 0.35, -foot[1]);
      stand.rotation.y = own.rotation.y;
      stand.scale.set(LARGE, 0.52, LARGE);
      stage.lantern = { around: a, along: l, height: high };
    },
  };
}
