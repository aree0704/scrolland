// The eight landmarks as facts: where each stands, how tall it is, where you can climb it and how high you then stand.
import { groundHeight } from '../world/ground.js';

const foot = (around, along) => groundHeight(around, along);

/**
 * ladder: where you start to climb. top: the platform you reach, its height above the landmark's foot, its radius.
 * updraught: warm air you can circle in, if the landmark has any.
 */
export const LANDMARKS = [
  { id: 'hill', name: 'Helter Hill', district: 'helter', around: 1185, along: 395, tall: 24, ladder: [1185, 388.6], top: [1185, 395, 19.2, 3.4] },
  { id: 'crane', name: 'The Tiers', district: 'tierwick', around: 330, along: 437, tall: 50, ladder: [330, 430], top: [330, 437, 31, 4.2] },
  { id: 'mill', name: 'The Great Mill', district: 'windrow', around: 640, along: 414, tall: 112, ladder: [640, 392], top: [640, 414, 41.4, 19.5] },
  { id: 'bridge', name: 'Bridge Street', district: 'longspan', around: 958, along: 330, tall: 82, ladder: [927, 330], top: [958, 330, 64, 30] },
  { id: 'quill', name: 'The Quill', district: 'inkwell', around: 150, along: 1012, tall: 104, ladder: [150, 992], top: [150, 1012, 88, 4.6] },
  { id: 'pear', name: 'The Pear', district: 'ringlet', around: 480, along: 1000, tall: 84, ladder: [480, 976], top: [480, 1000, 69, 5.2] },
  { id: 'needle', name: 'The Needle', district: 'quarters', around: 800, along: 1000, tall: 102, ladder: [800, 991], top: [800, 1000, 92, 5] },
  { id: 'viaduct', name: 'The Meeting Viaduct', district: 'midmeet', around: 1120, along: 1180, tall: 200, ladder: [1120, 1168], top: [1120, 1180, 120, 9] },
].map((mark) => ({ ...mark, foot: mark.id === 'bridge' ? 0 : foot(mark.around, mark.along) }));

export const landmarkById = Object.fromEntries(LANDMARKS.map((mark) => [mark.id, mark]));

/** The height you stand at on top of a landmark. */
export const topHeight = (mark) => mark.foot + mark.top[2];
