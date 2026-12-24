// The pause page: the buttons, the options, carry on, or start again with a clean map.
import { part, show } from '../hud/printed-parts.js';
import { onYourKeys } from '../input/letters-on-your-keys.js';
import { TheCarriersBook } from './the-carriers-book.js';

export const BUTTONS = [
  ['W S', 'pedal, brake; nose down, up'], ['A D', 'steer, bank'], ['SPACE', 'hold and let go: leap. In the air: wings'], ['M', 'unroll the world'], ['V', 'look up'], ['E', 'climb, punt, rope; drop air mail'],
  ['F', 'on or off the bicycle'], ['1 to 4', 'pick your road'], ['Q', 'next letter in the satchel'], ['SHIFT', 'stand on the pedals, run'], ['R', 'ring the bell, ask people'], ['MOUSE', 'look about; on the map, plant your flag'],
];

export class PausePage {
  constructor(screen, options, { onCarryOn, onRestart, onChange, onSet }) {
    this.page = part(screen, 'page');
    const sheet = part(this.page, 'plate sheet');
    part(sheet, '', 'h2', 'THE LETTERS CAN WAIT');
    const keys = part(sheet, 'keys');
    for (const [button, words] of BUTTONS) {
      part(keys, '', 'b', onYourKeys(button));
      part(keys, '', 'span', words);
    }
    const slider = (words, name, low, high) => {
      const label = part(sheet, '', 'label', words);
      const input = part(label, '', 'input');
      Object.assign(input, { type: 'range', min: low, max: high, step: 0.05, value: options[name] });
      input.addEventListener('input', () => { options[name] = Number(input.value); onChange(options); });
      input.addEventListener('change', () => onSet(name));
    };
    const tick = (words, name, from = (v) => v, to = (v) => v) => {
      const label = part(sheet, '', 'label', words);
      const input = part(label, '', 'input');
      Object.assign(input, { type: 'checkbox', checked: from(options[name]) });
      input.addEventListener('change', () => { options[name] = to(input.checked); onChange(options); });
    };
    slider('Sound', 'sound', 0, 1);
    slider('Tune', 'tune', 0, 1);
    slider('Mouse speed', 'mouse', 0.3, 2.5);
    tick('Mouse up looks down', 'flipMouse');
    tick('Hold the mouse', 'lockMouse');
    tick('Full sharpness', 'picture', (v) => v === 'full', (v) => (v ? 'full' : 'light'));
    const carryOn = part(sheet, 'main', 'button', 'CARRY ON');
    carryOn.addEventListener('click', onCarryOn);
    this.carryOn = carryOn;
    const again = part(sheet, '', 'button', 'START A NEW MAP');
    again.addEventListener('click', () => {
      if (again.asked) return onRestart();
      again.asked = true;
      again.textContent = 'SURE? ALL LETTERS GO BACK';
      return null;
    });
    this.again = again;
    this.book = new TheCarriersBook(this.page);
    this.open(false);
  }

  open(isOpen, game) {
    this.isOpen = isOpen;
    show(this.page, isOpen);
    if (!isOpen) return;
    this.book.writeUp(game);
    this.again.asked = false;
    this.again.textContent = 'START A NEW MAP';
    this.carryOn.focus();
  }
}
