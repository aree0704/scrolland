// Joins the day to the person at the keyboard: title page, buttons, sound, saving, pause, and the clock of frames.
import { BellsStampsAndSprings } from '../audio/bells-stamps-and-springs.js';
import { openTheSound } from '../audio/open-the-sound.js';
import { TuneForTheRoad } from '../audio/a-tune-for-the-road.js';
import { WindAndWheels } from '../audio/wind-and-wheels.js';
import { KeepItSmooth } from '../drawing/keep-it-smooth.js';
import { KeyboardAndMouse } from '../input/keyboard-and-mouse.js';
import { forgetTheDay, keepOptions, keepTheDay, readOptions, yesterday } from '../saving/keep-the-day.js';
import { mendAKeptDay } from '../saving/mend-a-kept-day.js';
import { PausePage } from '../title/pause-page.js';
import { idle } from './autopilot.js';
import { whatToSave } from './new-game.js';

/** Lets the player in once the land is built. */
export function openTheDay(day, title, surface, screen) {
  const options = readOptions();
  const sound = openTheSound(options.sound);
  const wind = new WindAndWheels(sound);
  const bells = new BellsStampsAndSprings(sound);
  const tune = new TuneForTheRoad(sound);
  const input = new KeyboardAndMouse(surface, options);
  const smooth = new KeepItSmooth(day.stage);
  let isPlaying = false;
  let last = performance.now();
  let sinceSave = 0;

  const apply = () => {
    sound.setLoudness(options.sound);
    tune.loudness = options.tune;
    smooth.allow(options.picture === 'full' ? 1 : 0.66);
    keepOptions(options);
  };
  const halt = (isHalted) => {
    pause.open(isHalted, day.game);
    // buttons pressed while the letters waited mean nothing once they go on
    input.pressed.clear();
    if (isHalted) document.exitPointerLock?.();
    else document.activeElement?.blur();
  };
  const pause = new PausePage(screen, options, {
    onCarryOn: () => halt(false),
    onRestart: () => {
      // leaving the page keeps the day, and this one is not to be kept
      isPlaying = false;
      forgetTheDay();
      window.location.reload();
    },
    onChange: apply,
    // one ring of the bell tells how loud that is
    onSet: (name) => { if (name === 'sound') bells.tell({ kind: 'bell' }); },
  });
  const save = () => {
    const kept = whatToSave(day.game);
    if (kept.rider) keepTheDay(kept);
  };
  const start = () => {
    sound.wake();
    // the button just pressed must not keep the first key for itself
    document.activeElement?.blur();
    isPlaying = true;
    day.eyesFollow = true;
    day.look.aside = undefined;
    day.page.show(true);
    input.pressed.clear();
  };
  day.listeners.push((event) => {
    bells.tell(event);
    if (['delivered', 'answered', 'written-back', 'printed'].includes(event.kind)) save();
  });
  day.page.show(false);
  const kept = mendAKeptDay(yesterday());
  title.ready({
    hasDay: Boolean(kept?.post.delivered.length),
    onStart: (name) => { forgetTheDay(); day.begin(null); day.game.name = name; start(); },
    onContinue: (name) => { day.begin(kept); day.game.name = name; start(); },
    name: kept?.name,
  });
  apply();
  document.addEventListener('visibilitychange', () => {
    sound.rest(document.hidden);
    // a browser may throw a page away that nobody looks at, without a word
    if (document.hidden && isPlaying) save();
  });
  window.addEventListener('resize', day.stage.resize);
  window.addEventListener('beforeunload', () => { if (isPlaying) save(); });
  // the browser itself takes the first Escape to let go of the mouse: that is a wish to pause as well
  document.addEventListener('pointerlockchange', () => { if (isPlaying && !document.pointerLockElement && !pause.isOpen && !day.map.wanted) halt(true); });

  const turnThePage = () => {
    if (input.took('pause')) halt(!pause.isOpen);
    if (!pause.isOpen && input.took('map')) {
      day.map.wanted = !day.map.wanted;
      input.pointOnTheMap(day.map.wanted);
      Object.assign(day.mapLook, { across: 0, along: 0, near: 0 });
    }
  };

  /** While the map lies open the mouse moves and nears it. */
  const readTheMap = () => {
    const { mapLook } = day;
    mapLook.near = Math.max(0, Math.min(1, mapLook.near - input.drag.wheel * 0.0012));
    const reach = 1.5 - mapLook.near;
    mapLook.across = Math.max(-560, Math.min(560, mapLook.across + input.drag.x * reach));
    mapLook.along = Math.max(-600, Math.min(600, mapLook.along - input.drag.y * reach));
    input.drag.x = input.drag.y = 0;
  };

  const frame = (now) => {
    requestAnimationFrame(frame);
    // the first frame may carry a time from before the start
    const seconds = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (document.hidden) return;
    if (isPlaying) smooth.watch(seconds);
    if (isPlaying) turnThePage();
    const isQuiet = !isPlaying || pause.isOpen;
    const { rider } = day.game;
    if (pause.isOpen) {
      wind.hear(rider, 0, seconds, isQuiet);
      if (day.stage.isBlank) day.show(0);
      return;
    }
    if (isPlaying) {
      if (day.map.open > 0) readTheMap();
      input.drag.wheel = 0;
      const controls = input.read(rider, day.camera.frame.yaw, seconds);
      const finger = input.tookTheFinger();
      if (finger && day.map.open > 0.97) controls.finger = day.camera.placeUnder(finger.x, finger.y);
      Object.assign(day.look, input.cameraLook());
      day.play(controls, seconds);
      if (['bike', 'walk'].includes(rider.mode)) day.game.lastRoad = { around: rider.around, along: rider.along, height: rider.height, heading: rider.heading };
      sinceSave += seconds;
      if (sinceSave > 20) {
        sinceSave = 0;
        save();
      }
    } else {
      // behind the title page the land goes about its business and the camera looks slowly round
      day.look.yaw = Math.sin(now * 0.00012) * 0.4 - 0.55;
      day.look.pitch = 0.2;
      day.look.aside = -1.9;
      day.play(idle(), seconds);
    }
    wind.hear(rider, day.weight ?? 1, seconds, isQuiet || day.map.open > 0);
    tune.play(day.weight ?? 1, isQuiet || day.map.open > 0);
    day.show(seconds);
  };
  requestAnimationFrame(frame);
  return { input, pause, start, options };
}
