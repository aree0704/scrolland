// Keeps the day between visits in the browser's own storage, and the player's options beside it.
const storageName = 'scrolland-day-1';
const optionsName = 'scrolland-options-1';

function read(name) {
  try {
    return JSON.parse(localStorage.getItem(name));
  } catch {
    return null;
  }
}
function write(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Saves the day; quietly does nothing where the browser keeps no storage. */
export const keepTheDay = (day) => write(storageName, day);
export const yesterday = () => read(storageName);
export function forgetTheDay() {
  try {
    localStorage.removeItem(storageName);
  } catch {
    // nothing was kept
  }
}

const USUAL = { sound: 0.7, tune: 0.8, mouse: 1, flipMouse: false, lockMouse: true, picture: 'full' };
/** The options as they were left; anything of another kind than usual is passed over. */
export function readOptions() {
  const left = read(optionsName) ?? {};
  return Object.fromEntries(Object.entries(USUAL).map(([name, usual]) => [name, typeof left[name] === typeof usual ? left[name] : usual]));
}
export const keepOptions = (options) => write(optionsName, options);
