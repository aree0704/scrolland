// Says in plain words why the land cannot be shown, instead of leaving the first page waiting for ever.
import { part } from '../hud/printed-parts.js';

/** Puts one sheet over everything with the reason and what may help. */
export function sayWhyItCannotStart(screen, error) {
  const isAboutDrawing = /webgl|context/i.test(String(error?.message ?? error));
  screen.textContent = '';
  const sheet = part(part(screen, 'page'), 'plate sheet');
  part(sheet, '', 'h1', 'SCROLLAND');
  part(sheet, '', 'h2', 'THE MAP WILL NOT UNROLL');
  part(sheet, '', 'p', isAboutDrawing
    ? 'This browser cannot draw in three dimensions just now. Scrolland needs WebGL 2: switch on hardware acceleration in the settings, or open the page in another browser.'
    : 'Something went wrong while the land was being unpacked. Loading the page again often helps.');
  part(sheet, 'main', 'button', 'TRY AGAIN').addEventListener('click', () => window.location.reload());
}

/** When the graphics card forgets the picture, keeps the day and opens the page again. */
export function openAgainWhenThePictureIsLost(surface) {
  surface.addEventListener('webglcontextrestored', () => window.location.reload());
}
