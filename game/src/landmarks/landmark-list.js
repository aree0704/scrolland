// The eight landmarks as facts: where each stands, how tall it is, where you can climb it and how high you then stand.
import { groundHeight } from '../world/ground.js';

const foot = (around, along) => groundHeight(around, along);

/**
 * climb: the way the ladder goes, as [height above the landmark's foot, metres in front of its middle], bottom to top.
 * faces: the way you look while climbing, when it is not along the land. stepOff: where you stand at the top.
 * looksOut: the way you turn at the top, when the tower itself would stand before your nose.
 * standAt: where you stand after the climb, and leap from.
 * base: how high the stone steps are on which the ladder stands.
 * wall: the middle of the tower such a ladder hangs on, and how many metres in front of it.
 * top: the platform you reach, its height above the landmark's foot, its radius.
 */
export const LANDMARKS = [
  { id: 'hill', name: 'Helter Hill', district: 'helter', around: 1185, along: 395, tall: 24, climb: [[0, 7.2], [19.2, 7.2]], top: [1185, 395, 19.2, 3.4] },
  { id: 'crane', name: 'The Tiers', district: 'tierwick', around: 330, along: 437, tall: 50, climb: [[0, 8.4], [31, 5.3]], top: [330, 437, 31, 4.2] },
  { id: 'mill', name: 'The Great Mill', district: 'windrow', around: 640, along: 414, tall: 112, climb: [[0, 25.4], [41.4, 21.2]], stepOff: [640, 397], looksOut: 2.6, top: [640, 414, 41.4, 19.5] },
  { id: 'bridge', name: 'Bridge Street', district: 'longspan', around: 958, along: 330, tall: 82, ladder: [926.2, 325.3], wall: [936, 9.1], faces: Math.PI / 2, stepOff: [942, 330], top: [958, 330, 64, 21] },
  { id: 'quill', name: 'The Quill', district: 'inkwell', around: 150, along: 1012, tall: 104, climb: [[0, 24.2], [88, 5.3]], top: [150, 1012, 88, 4.6] },
  { id: 'pear', name: 'The Pear', district: 'ringlet', around: 480, along: 1000, tall: 84, climb: [[0, 24], [27, 23.8], [69, 6.4]], top: [480, 1000, 69, 5.2] },
  { id: 'needle', name: 'The Needle', district: 'quarters', around: 800, along: 1000, tall: 102, base: 1.4, climb: [[0, 10.4], [92, 5.6]], top: [800, 1000, 92, 5] },
  { id: 'viaduct', name: 'The Meeting Viaduct', district: 'midmeet', around: 1120, along: 1180, tall: 200, climb: [[0, 13], [120, 7.4]], top: [1120, 1180, 120, 9] },
].map((mark) => ({ ...mark, standAt: mark.stepOff ?? [mark.top[0], mark.top[1] - mark.top[3] * 0.6], ladder: mark.ladder ?? [mark.around, mark.along - mark.climb[0][1]], foot: mark.id === 'bridge' ? 0 : foot(mark.around, mark.along) }));

export const landmarkById = Object.fromEntries(LANDMARKS.map((mark) => [mark.id, mark]));

/** The height you stand at on top of a landmark. */
export const topHeight = (mark) => mark.foot + mark.top[2];
