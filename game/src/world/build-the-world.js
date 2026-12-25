// Builds the whole land once, step by step, so that the title page can say what is being drawn.
import * as THREE from 'three';
import { shared } from '../drawing/land-shader.js';
import { layOutFields } from '../districts/lay-out-fields.js';
import { placeHouses } from '../districts/place-houses.js';
import { placeTrees } from '../districts/place-trees.js';
import { buildHouses, buildTrees } from '../districts/plant-and-build.js';
import { standTheLadders } from '../landmarks/ladders-up-the-landmarks.js';
import { raiseTheLandmarks } from '../landmarks/raise-the-landmarks.js';
import { setUpTheMarkets } from '../districts/market-stalls.js';
import { standTheLodges } from '../letters/lodges-at-the-doors.js';
import { hangTheLamp } from '../lighting/hang-the-lamp.js';
import { paintTheFinishedMap } from '../map/paint-the-finished-map.js';
import { makeGrain } from '../map/paint-the-map.js';
import { printTheNames } from '../map/print-the-names.js';
import { buildRoads } from '../roads/build-roads.js';
import { showEveryChange } from '../changes/show-every-change.js';
import { settleTheLand } from '../life/settle-the-land.js';
import { buildTheLand, sheetTexture } from './build-the-land.js';

const nextTurn = () => new Promise((done) => setTimeout(done, 0));

function grainTexture() {
  const grain = makeGrain();
  const texture = new THREE.DataTexture(grain.data, grain.size, grain.size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Builds everything and returns the parts that play needs. tell(text) is called before each step. painting: the map, on its way. */
export async function buildTheWorld(stage, tell, painting) {
  const world = {};
  const steps = [
    ['Ploughing the fields', () => { world.fields = layOutFields(); }],
    ['Printing the names', () => {
      world.names = { overhead: sheetTexture(printTheNames(true), false), onTheMap: sheetTexture(printTheNames(false), false) };
      shared.uPrint.value = world.names.overhead;
      shared.uGrain.value = grainTexture();
    }],
    ['Building the towns', () => {
      world.houses = placeHouses();
      world.plants = placeTrees(world.fields, world.houses);
      buildHouses(stage.pieces, world.houses);
      buildTrees(stage.pieces, world.plants);
      standTheLodges(stage.pieces);
      setUpTheMarkets(stage.pieces);
    }],
    ['Raising the landmarks', () => {
      world.marks = raiseTheLandmarks(stage.pieces);
      standTheLadders(stage.pieces);
    }],
    ['Laying the roads', () => { world.roads = buildRoads(stage.pieces); }],
    ['Waking the people', () => {
      world.lamp = hangTheLamp(stage.scene);
      world.changes = showEveryChange(stage, world.roads, world.plants, world.houses);
      world.life = settleTheLand(stage, world);
    }],
    ['Painting the map', async () => { world.sheet = await painting ?? paintTheFinishedMap(world); }],
    ['Rolling it into a tube', () => buildTheLand(stage.pieces, sheetTexture(world.sheet, true))],
  ];
  for (const [text, work] of steps) {
    tell(text);
    await nextTurn();
    await work();
  }
  return world;
}
