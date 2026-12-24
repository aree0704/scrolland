// The buttons are known by their place on the keyboard; this finds out which letters are printed there on yours, so that a
// French or a German keyboard is told of its own letters and not of somebody else's.

const printed = new Map();

/** Asks the browser once, before the first page is printed. Where it does not say, the usual letters stand. */
export async function readTheLettersOnYourKeys() {
  try {
    // nobody waits at the door for the answer
    const layout = await Promise.race([navigator.keyboard.getLayoutMap(), new Promise((_, giveUp) => setTimeout(giveUp, 700))]);
    for (const letter of 'WASDEFMQRV') {
      const own = layout.get(`Key${letter}`);
      // a Greek or Russian keyboard has the Latin letters beside its own
      if (/^[!-~]$/.test(own ?? '')) printed.set(letter, own.toUpperCase());
    }
  } catch {
    // the usual letters stand
  }
}

const own = (letter) => printed.get(letter) ?? letter;

/** A button ("W", "A D") or a line that names one ("HOLD V TO LOOK UP", "… · E CLIMB DOWN"), as this keyboard has it. */
export function onYourKeys(text) {
  if (!printed.size || !text) return text;
  if (/^[A-Z]( [A-Z])?$/.test(text)) return text.split(' ').map(own).join(' ');
  return text.replace(/(· |HOLD |Hold )([A-Z])(?= )/g, (_, before, letter) => before + own(letter));
}
