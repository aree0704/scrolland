// How much room each district's kind of house needs round it, in metres; free of any drawing code.
import { DISTRICTS } from './district-list.js';

export const HOUSE_ROOM = { helter: 7.5, tierwick: 4.6, windrow: 9.5, longspan: 7, inkwell: 5.6, ringlet: 8.5, quarters: 7.5, midmeet: 8 };

/** The room one placed house takes up. */
export const roomOfHouse = (house) => HOUSE_ROOM[DISTRICTS[house.kind].id] * house.scale;
