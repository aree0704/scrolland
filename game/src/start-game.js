// Starts Scrolland. The rules of play come first, one mechanic to a file; everything that draws or sounds comes after.
import './rules/the-map-is-the-world-unrolled.js';
import './rules/every-letter-opens-and-closes.js';
import './rules/letters-that-exclude-each-other.js';
import './rules/weight-fades-with-height.js';
import './rules/bicycle-has-momentum.js';
import './rules/freewheeling-winds-the-spring.js';
import './rules/wings-glide-stall-and-flare.js';
import './rules/wheels-throw-dust-and-water.js';
import './rules/follow-the-red-line-over-the-top.js';
import './rules/a-landmark-in-every-view.js';
import './rules/the-next-address-is-overhead.js';
import './rules/a-delivery-changes-the-map-for-good.js';
import './rules/walk-jump-and-climb.js';
import './rules/change-how-you-travel.js';
import './rules/punt-trolley-and-rope.js';
import './rules/a-letter-let-go-falls-to-its-side.js';
import './rules/a-full-satchel-is-heavier.js';
import './rules/compare-road-canal-rope-and-leap.js';
import './rules/every-way-has-its-honest-time.js';
import './rules/every-road-has-its-price.js';
import './rules/beat-the-road-and-be-paid-for-it.js';
import './rules/plant-your-own-flag.js';
import './rules/stamps-buy-better-gear.js';
import './rules/everyone-writes-back.js';
import './rules/figures-only-seen-from-overhead.js';
import './rules/notice-everything-and-be-printed.js';
import './rules/ring-the-bell-and-ask.js';
import './rules/warm-air-lifts-over-chimneys.js';
import './rules/geese-carry-you-in-their-wake.js';
import './rules/what-falls-up-floats-in-the-middle.js';
import './rules/the-lamp-carries-the-day-along.js';
import './rules/camera-frames-the-land-overhead.js';
import './rules/up-turns-over-in-the-middle.js';
import './rules/wind-falls-silent-without-weight.js';
import './rules/never-lost-never-stuck.js';
import { TheDay } from './play/run-the-day.js';
import { openTheDay } from './play/open-the-day.js';
import { grindTheInkFirst } from './drawing/grind-the-ink-first.js';
import { openTheStage } from './drawing/open-the-stage.js';
import { PrintedPage } from './hud/print-the-page.js';
import { countsInShort, countTheLeaps } from './hud/true-counts.js';
import { readTheLettersOnYourKeys } from './input/letters-on-your-keys.js';
import { sendForThePainter } from './map/paint-while-the-towns-are-built.js';
import { playToTheMoment } from './shot-mode/play-to-the-moment.js';
import { TitlePage } from './title/title-page.js';
import { openAgainWhenThePictureIsLost, sayWhyItCannotStart } from './title/when-it-cannot-start.js';
import { buildTheWorld } from './world/build-the-world.js';

const TITLE = 'SCROLLAND: the world is a rolled-up map, and every letter opens one road and closes another for good';

/** Builds the land behind the title page, then lets the player in, or plays to a picture when one is asked for. */
async function startTheGame() {
  const painting = sendForThePainter();
  const query = new URLSearchParams(window.location.search);
  const shot = query.get('shot');
  const surface = document.getElementById('land');
  const screen = document.getElementById('screen');
  await Promise.all([document.fonts.load('40px "Alfa Slab One"'), document.fonts.load('700 20px "Barlow Condensed"'), document.fonts.load('500 20px "Barlow Condensed"'), countTheLeaps(), readTheLettersOnYourKeys()]);
  document.title = `${TITLE} | ${countsInShort()}`;
  const title = new TitlePage(screen);
  const stage = openTheStage(surface, { still: Boolean(shot) });
  stage.resize();
  openAgainWhenThePictureIsLost(surface);
  const world = await buildTheWorld(stage, (text) => title.tell(text), painting);
  const day = new TheDay(stage, world, new PrintedPage(screen, world));
  window.scrolland = { day, restage: (name, wishes) => playToTheMoment(day, name, wishes) };
  if (shot && shot !== 'title') {
    title.close();
    playToTheMoment(day, shot, Object.fromEntries(query));
  } else {
    title.tell('Grinding the ink');
    await grindTheInkFirst(stage);
    window.scrolland.input = openTheDay(day, title, surface, screen).input;
  }
  document.documentElement.dataset.ready = 'yes';
}

startTheGame().catch((error) => {
  sayWhyItCannotStart(document.getElementById('screen'), error);
  console.error(error);
});
