// Prints the district names over fields and roofs alike: one sheet for the people overhead, one for the unrolled map.
import { DISTRICTS } from '../districts/district-list.js';
import { openMapCanvas } from './map-canvas.js';

/**
 * A sheet that is black where there is no ink and white where a letter lies. forOverhead: turned half round, for whoever
 * looks up at it from the other side; otherwise the right way up for a reader of the unrolled map.
 */
export function printTheNames(forOverhead) {
  const sheet = openMapCanvas(1.6);
  const { pen, perMetre, px, py } = sheet;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  for (const district of DISTRICTS) {
    const [around, along] = district.nameAt;
    const slip = letterTheName(district.name, district.nameSize * perMetre);
    const wide = slip.width / 2 / perMetre;
    sheet.acrossSeam(around - wide, around + wide, () => {
      pen.translate(Math.round(px(around)), Math.round(py(along)));
      if (forOverhead) pen.rotate(Math.PI);
      pen.drawImage(slip, -slip.width / 2, -slip.height / 2);
    });
  }
  return sheet;
}

/** One name on a slip of its own: softening letters costs by the size of the sheet they lie on. */
function letterTheName(name, size) {
  const slip = document.createElement('canvas');
  const pen = slip.getContext('2d');
  const dress = () => {
    pen.font = `${size}px "Alfa Slab One", serif`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${size * 0.06}px`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
  };
  dress();
  slip.width = 2 * Math.ceil(pen.measureText(name).width / 2 + size * 0.2);
  slip.height = 2 * Math.ceil(size * 0.75);
  // a new size wipes the pen as well
  dress();
  pen.filter = 'blur(0.8px)';
  pen.translate(slip.width / 2, slip.height / 2);
  // blue holds a pale rim round each letter, red the ink itself
  pen.lineJoin = 'round';
  pen.strokeStyle = '#00f';
  pen.lineWidth = size * 0.13;
  pen.strokeText(name, 0, 0);
  pen.fillStyle = '#f0f';
  pen.fillText(name, 0, 0);
  return slip;
}
