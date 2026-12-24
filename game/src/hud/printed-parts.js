// Small helpers for the printed page over the picture: make a part, and change its text only when it is new.

/** Makes an element with a class, inside a parent. */
export function part(parent, className, tag = 'div', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}

/** Writes text only when it has changed, so that the page is not laid out again for nothing. */
export function write(element, text) {
  if (element.lastText === text) return;
  element.lastText = text;
  element.textContent = text;
}

export function show(element, isShown) {
  if (element.lastShown === isShown) return;
  element.lastShown = isShown;
  element.classList.toggle('hidden', !isShown);
}

/** 1240 becomes "1,240 m", with a space that never breaks. */
export const metres = (value) => `${Math.round(value).toLocaleString('en-US')}\u00a0m`;
