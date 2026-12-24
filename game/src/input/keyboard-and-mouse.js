// Reads the keyboard and the mouse and turns them into what the rider wants: pedal, steer, leap, look, use.

const HELD = {
  KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'hard', ShiftRight: 'hard', Space: 'leap', KeyV: 'lookUp',
};
const PRESSED = { KeyE: 'use', Enter: 'use', KeyF: 'mount', KeyQ: 'nextLetter', KeyM: 'map', Tab: 'map', KeyR: 'bell', Escape: 'pause', KeyP: 'pause', Digit1: 'choose1', Digit2: 'choose2', Digit3: 'choose3', Digit4: 'choose4' };

export class KeyboardAndMouse {
  constructor(surface, options) {
    this.options = options;
    /** The buttons that are down, by their own codes: with W and the arrow both down, letting one go still pedals. */
    this.held = new Set();
    this.pressed = new Set();
    this.look = { yaw: 0, pitch: 0, idle: 9 };
    this.drag = { x: 0, y: 0, wheel: 0, far: 0, down: false };
    window.addEventListener('keydown', (event) => {
      // reloading, searching and closing stay with the browser
      if (event.ctrlKey || event.metaKey || event.altKey) {
        // a Mac never tells that a letter was let go while Command is down
        if (event.metaKey) this.held.clear();
        return;
      }
      // on a page of buttons Enter, Space, Tab and the arrows belong to the page
      const { target } = event;
      if (target instanceof HTMLInputElement && target.type === 'text') return;
      if ((target instanceof HTMLInputElement || target instanceof HTMLButtonElement) && PRESSED[event.code] !== 'pause') return;
      const name = HELD[event.code];
      if (name) this.held.add(event.code);
      if (!event.repeat && name === 'leap') this.pressed.add('leapNow');
      if (!event.repeat && PRESSED[event.code]) this.pressed.add(PRESSED[event.code]);
      if (name || PRESSED[event.code]) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.held.clear());
    this.surface = surface;
    this.finger = null;
    this.isOnTheMap = false;
    surface.addEventListener('mousedown', () => {
      this.drag.down = true;
      this.drag.far = 0;
      if (!document.pointerLockElement && options.lockMouse && !this.isOnTheMap) this.askForTheMouse(surface);
    });
    window.addEventListener('mouseup', (event) => {
      // on the open map a press that does not drag it along points at a place
      if (this.isOnTheMap && this.drag.down && this.drag.far < 6) this.finger = { x: event.clientX, y: event.clientY };
      this.drag.down = false;
    });
    window.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement !== surface && !this.drag.down) return;
      this.drag.far += Math.abs(event.movementX) + Math.abs(event.movementY);
      this.drag.x += event.movementX;
      this.drag.y += event.movementY;
    });
    window.addEventListener('wheel', (event) => { this.drag.wheel += event.deltaY; }, { passive: true });
  }

  /** Asks to hold the mouse; a page that may not (inside a strict frame, say) turns the head by dragging instead. */
  async askForTheMouse(surface) {
    try {
      await surface.requestPointerLock?.();
    } catch {
      // dragging does as well
    }
  }

  /** Over the open map the mouse is a finger to point with; rolled up again, the ride takes it back if it had it. */
  pointOnTheMap(isOnTheMap) {
    this.isOnTheMap = isOnTheMap;
    this.finger = null;
    this.surface.style.cursor = isOnTheMap ? 'crosshair' : '';
    if (isOnTheMap) {
      this.hadTheMouse = document.pointerLockElement === this.surface;
      if (this.hadTheMouse) document.exitPointerLock();
    } else if (this.hadTheMouse) this.askForTheMouse(this.surface);
  }

  /** The place on the page that was pointed at since the last time it was asked, or null. */
  tookTheFinger() {
    const { finger } = this;
    this.finger = null;
    return finger;
  }

  /** Was this pressed since the last time it was asked? */
  took(name) {
    return this.pressed.delete(name);
  }

  isHeld(name) {
    for (const code of this.held) if (HELD[code] === name) return true;
    return false;
  }

  /** The controls for this frame. On foot the rider walks where the camera looks. */
  read(rider, cameraYaw, seconds) {
    const on = (name) => (this.isHeld(name) ? 1 : 0);
    const turn = on('right') - on('left');
    const push = on('ahead') - on('back');
    this.turnTheHead(rider, seconds);
    const walking = rider.mode === 'walk' || rider.mode === 'hop';
    return {
      push, turn, hard: Boolean(on('hard')), leap: Boolean(on('leap')), leapNow: this.took('leapNow'), look: walking ? cameraYaw : undefined,
      use: this.took('use'), mount: this.took('mount'), nextLetter: this.took('nextLetter'), bell: this.took('bell'),
      choose: [1, 2, 3, 4].find((n) => this.took(`choose${n}`)),
    };
  }

  /** The mouse turns the head; on wheels it comes back to the road after a while. V looks straight up. */
  turnTheHead(rider, seconds) {
    const { look, drag, options } = this;
    const fine = 0.0026 * options.mouse;
    const walking = rider.mode === 'walk' || rider.mode === 'hop';
    // on foot the mouse turns the camera itself; in the saddle it turns only the head
    look.turned = walking ? drag.x * fine : 0;
    if (drag.x || drag.y) {
      if (!walking) look.yaw += drag.x * fine;
      look.pitch -= drag.y * fine * (options.flipMouse ? -1 : 1);
      look.idle = 0;
    } else look.idle += seconds;
    drag.x = drag.y = 0;
    if (look.idle > 2.2 || (walking && look.yaw)) {
      const ease = 1 - Math.exp(-seconds * 1.8);
      look.yaw -= look.yaw * ease;
      look.pitch -= look.pitch * ease;
    }
    look.yaw = Math.max(-2.8, Math.min(2.8, look.yaw));
    look.pitch = Math.max(-0.7, Math.min(1.25, look.pitch));
    const wantUp = this.isHeld('lookUp') ? 0.82 : 0;
    look.up = (look.up ?? 0) + (wantUp - (look.up ?? 0)) * (1 - Math.exp(-seconds * 5));
  }

  /** What the camera should add to its own frame. */
  cameraLook() {
    return { yaw: this.look.yaw, pitch: this.look.pitch + (this.look.up ?? 0), turned: this.look.turned, asked: this.isHeld('lookUp') };
  }
}
