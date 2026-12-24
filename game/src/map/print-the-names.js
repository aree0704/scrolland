// Prints the district names over fields and roofs alike, turned so that the people overhead can read them.
import { DISTRICTS } from '../districts/district-list.js';
import { openMapCanvas } from './map-canvas.js';

/** A sheet that is black where there is no ink and white where a letter lies. */
export function printTheNames() {
  const sheet = openMapCanvas(1.6);
  const { pen, perMetre, px, py } = sheet;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  pen.fillStyle = '#fff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.filter = 'blur(0.8px)';
  for (const district of DISTRICTS) {
    const [around, along] = district.nameAt;
    const size = district.nameSize;
    pen.font = `${size * perMetre}px "Alfa Slab One", serif`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${size * perMetre * 0.06}px`;
    const wide = pen.measureText(district.name).width / perMetre / 2;
    sheet.acrossSeam(around - wide, around + wide, () => {
      pen.translate(px(around), py(along));
      pen.rotate(Math.PI);
      // blue holds a pale rim round each letter, red the ink itself
      pen.lineJoin = 'round';
      pen.strokeStyle = '#00f';
      pen.lineWidth = size * perMetre * 0.13;
      pen.strokeText(district.name, 0, 0);
      pen.fillStyle = '#f0f';
      pen.fillText(district.name, 0, 0);
    });
  }
  pen.filter = 'none';
  return sheet;
}
