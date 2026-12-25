// Runs in a worker: lays out the same land by itself, paints its map and sends the finished picture back.
import { layOutFields } from '../districts/lay-out-fields.js';
import { placeHouses } from '../districts/place-houses.js';
import { placeTrees } from '../districts/place-trees.js';
import { paintTheFinishedMap } from './paint-the-finished-map.js';

const fields = layOutFields();
const houses = placeHouses();
const plants = placeTrees(fields, houses);
const picture = paintTheFinishedMap({ fields, houses, plants }).canvas.transferToImageBitmap();
self.postMessage(picture, [picture]);
