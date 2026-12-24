// The land as the page builds it, for the proofs that play without drawing: every house, and every hedge and tree.
import { layOutFields } from '../game/src/districts/lay-out-fields.js';
import { placeHouses } from '../game/src/districts/place-houses.js';
import { placeTrees } from '../game/src/districts/place-trees.js';

export const houses = placeHouses();
export const plants = placeTrees(layOutFields(), houses);
