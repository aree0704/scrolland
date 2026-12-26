// Prints every headline the game can print, at four sizes of window, and measures: inside the picture, not under or over
// another plate, not on the rider's head, and no words cut off. node tools/every-headline-fits.mjs
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './headless-browser.mjs';
import { serveFolder } from './serve-folder.mjs';

const SIZES = [[1280, 720], [1280, 800], [1600, 900], [1920, 1080]];
const server = await serveFolder(join(fileURLToPath(new URL('..', import.meta.url)), 'game'));
let wrong = 0;

/** Runs in the page: tells everything that can happen and returns what does not fit. */
const measure = async () => {
  const { day } = window.scrolland;
  const { page, game } = day;
  const { LETTERS } = await import('./src/letters/letter-list.js');
  const { CHANGES, OWN_STAMP } = await import('./src/letters/what-each-delivery-changes.js');
  const { FINDS } = await import('./src/discovery/find-list.js');
  const { FIGURES } = await import('./src/discovery/overhead-figures.js');
  const { PEOPLE, THINGS_TO_TELL } = await import('./src/discovery/what-people-know.js');
  const { GEAR } = await import('./src/rules/stamps-buy-better-gear.js');
  const { LANDMARKS } = await import('./src/landmarks/landmark-list.js');
  const { nameOfTheLand, PAIRS, rivalOf } = await import('./src/rules/letters-that-exclude-each-other.js');
  const letters = Object.values(LETTERS);
  // whose letter it was, and who was too late for it
  const of = (change) => {
    const letter = letters.find((one) => one.change === change.id);
    return { letter, tooLate: LETTERS[rivalOf(letter?.id)] };
  };
  const ENDINGS_OF_THE_LAND = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => nameOfTheLand({ delivered: PAIRS.map(({ sides }, k) => sides[(n >> k) & 1][0]), refused: [] }));
  const better = { saved: 148, extra: 24 };
  const longest = PEOPLE.reduce((most, person) => (person.kind.length > most.kind.length ? person : most));
  const events = [
    ...CHANGES.map((change) => ({ kind: 'delivered', change, better, ...of(change) })), ...ENDINGS_OF_THE_LAND.map((land) => ({ kind: 'written-back', land })), { kind: 'printed', change: OWN_STAMP },
    ...CHANGES.map((change) => ({ kind: 'goose-first', change, ...of(change) })).filter(({ tooLate }) => tooLate),
    ...letters.map((letter) => ({ kind: 'answered', letter, better })), ...letters.filter(({ hours }) => hours).map((letter) => ({ kind: 'door-shut', letter })),
    ...FINDS.map((find) => ({ kind: 'find', find })), ...FIGURES.map((figure) => ({ kind: 'figure', figure })), ...LANDMARKS.map((mark) => ({ kind: 'climb-noted', mark })),
    { kind: 'landed', roof: true }, ...['soft', 'firm', 'tumble'].map((manner) => ({ kind: 'landed', across: true, manner })),
    { kind: 'collected', taken: [1, 2, 3] }, { kind: 'collected', taken: [] }, { kind: 'bell', person: longest }, ...THINGS_TO_TELL.map((thing) => ({ kind: 'bell', person: longest, thing })),
    ...GEAR.flatMap((piece) => [{ kind: 'market', piece, answer: 'bought' }, { kind: 'market', piece, answer: 49 }]), { kind: 'set-back' }, { kind: 'flag-reached' }, { kind: 'letter-came-back' },
    ...CHANGES.map((change) => ({ kind: 'delivered', change, better, byAir: 12, nth: 3, ...of(change) })),
  ];
  const box = (element) => element.getBoundingClientRect();
  const isShown = (element) => getComputedStyle(element).display !== 'none' && getComputedStyle(element).visibility !== 'hidden' && box(element).width > 0;
  const crosses = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const said = [];
  let lowest = 0;
  for (const event of events) {
    page.tell(event, game);
    page.update(game, day.camera, 0, 0, 0);
    const plate = page.news.plate;
    const name = `${event.kind} "${page.news.title.textContent}"`;
    if (!isShown(plate)) { said.push(`${name} is not to be seen`); continue; }
    const at = box(plate);
    lowest = Math.max(lowest, at.bottom / window.innerHeight);
    if (at.left < 0 || at.right > window.innerWidth || at.top < 0) said.push(`${name} runs out of the picture`);
    if (plate.scrollWidth > plate.clientWidth + 1 || plate.scrollHeight > plate.clientHeight + 1) said.push(`${name} is cut off`);
    for (const [other, element] of [['the letter', page.letter.plate], ['the small map', page.map.plate], ['the speed', page.feel.plate], ['the ways', page.ways.plate], ['the hook', page.hook], ['the address', page.address.plate], ['the counts', page.counts]]) {
      if (isShown(element) && crosses(at, box(element))) said.push(`${name} lies on ${other}`);
    }
  }
  // and the line of buttons under the open map, with and without a flag
  Object.assign(day.map, { open: 1, roll: 0, wanted: true });
  game.discovery.read.push(...FIGURES.map(({ id }) => id));
  for (const finger of [null, { around: 300, along: 700 }]) {
    if (finger) day.play({ push: 0, turn: 0, finger }, 0.01);
    day.show(0.01);
    const at = box(page.news.prompt);
    const name = `the line under the map "${page.news.what.textContent}"`;
    if (!isShown(page.news.prompt) || at.left < 0 || at.right > window.innerWidth || at.bottom > window.innerHeight) said.push(`${name} is not all in the picture`);
    for (const [other, element] of [['the letters', page.legend.left], ['what was noticed', page.legend.right], ['the ways', page.ways.plate], ['the counts', page.counts]]) {
      if (isShown(element) && crosses(at, box(element))) said.push(`${name} lies on ${other}`);
    }
  }
  // and every card of the ways, from every landmark to every door: the words may not run into the time, nor out of the plate
  Object.assign(day.map, { open: 0, roll: 1, wanted: false });
  const { compareTheWays } = await import('./src/rules/compare-road-canal-rope-and-leap.js');
  // the choice between two letters: every pair, each side in the hand, with the longest metres and times
  const { OPENS_AND_CLOSES } = await import('./src/rules/every-letter-opens-and-closes.js');
  for (const { sides } of PAIRS) {
    for (const [one, other] of [[0, 1], [1, 0]].map((order) => order.map((n) => sides[n][0]))) {
      Object.assign(game, { flag: null, rival: { letter: other, metres: 1888, seconds: 208, points: [] }, route: { kind: 'road' }, options: [{ kind: 'road', open: true, metres: 1888, seconds: 208, label: 'BY ROAD', cost: 'by bicycle' }] });
      Object.assign(game.post, { inHand: one, satchel: [one, other] });
      page.choice.update(game, false);
      const plate = box(page.choice.plate);
      if (plate.left < 0 || plate.bottom > box(page.counts).top + 1) said.push(`the choice ${one} or ${other} is not all in the picture`);
      for (const line of page.choice.plate.querySelectorAll('.head, .bar, .opens, .closes')) if (line.scrollWidth > line.clientWidth + 1) said.push(`the choice ${one} or ${other} cuts off "${line.textContent}"`);
    }
  }
  game.rival = null;
  const shut = PAIRS.flatMap(({ sides }) => OPENS_AND_CLOSES[LETTERS[sides[0][0]].change].takes);
  for (const change of CHANGES) if (!shut.includes(change.id)) game.land.changes[change.id] = 1;
  const widthOf = (element) => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect(); };
  const cards = new Set();
  const ways = page.ways;
  for (const isOpen of [1, 0.4, 0]) {
    for (const id of ['canal-fills', 'rail-open']) game.land.changes[id] = isOpen;
    for (const mark of LANDMARKS) {
      for (const [height, spring] of [[mark.foot + 1, 1], [mark.foot + mark.top[2], 1], [mark.foot + mark.top[2], 0]]) {
        for (const letter of letters) {
          const from = { around: mark.top[0], along: mark.top[1], height, spring, mode: 'bike' };
          const options = compareTheWays(from, letter, 4, game.tools);
          const fresh = options.filter(({ label, cost, climb }) => !cards.has(label + cost + climb?.name));
          if (!fresh.length) continue;
          for (const { label, cost, climb } of options) cards.add(label + cost + climb?.name);
          for (const option of options) if (option.seconds) Object.assign(option, { seconds: 208, beatsTheRoad: true });
          Object.assign(game, { options });
          ways.update(game);
          for (const { row, name, metres, cost, time } of ways.rows) {
            if (!isShown(row)) continue;
            const words = `the card "${name.textContent} ${metres.textContent} / ${cost.textContent}"`;
            if (isShown(time) && crosses(widthOf(cost), box(time))) said.push(`${words} runs into its time`);
            if (crosses(widthOf(name), widthOf(metres))) said.push(`${words} runs into its metres`);
            if (widthOf(cost).right > box(row).right) said.push(`${words} runs out of the plate`);
          }
        }
      }
    }
  }
  return JSON.stringify({ count: events.length, cards: cards.size, lowest, said });
};

await Promise.all([SIZES.slice(0, 2), SIZES.slice(2)].map(async (sizes) => {
  for (const [width, height] of sizes) {
    const browser = await openBrowser({ width, height });
    try {
      await browser.goto(`${server.url}/index.html?shot=anywhere&a=640&l=300`);
      await browser.waitFor("document.documentElement.dataset.ready === 'yes'", 60000);
      const { count, cards, lowest, said } = JSON.parse(await browser.evaluate(`(${measure})()`));
      // the rider's cap begins at about half the height of the picture
      if (lowest > 0.45) said.push(`a headline reaches down to ${(lowest * 100).toFixed(0)} % of the picture`);
      wrong += said.length;
      console.log(`${said.length ? 'FAIL' : 'ok  '} ${width}x${height}: ${count} headlines and ${cards} cards of ways, the longest reaches down to ${(lowest * 100).toFixed(0)} % of the picture`);
      for (const words of said.slice(0, 8)) console.log(`  ${words}`);
    } finally {
      await browser.close();
    }
  }
}));
server.close();
process.exitCode = wrong ? 1 : 0;
