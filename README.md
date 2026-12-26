# SCROLLAND: the world is a rolled-up map, and every letter opens one road and closes another for good | 26 letters, 8 endings, 8 landmarks, 49 leaps, 8 ways to travel

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/aree0704/scrolland/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/aree0704/scrolland/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open world game for a desktop browser. **The one rule: the land is a map rolled into a tube, and you live on the
inside.** Fields, rivers, towns and roads climb both walls and close over your head, upside down to you and right side up
to the people who live there.

**And every letter costs something for good.** The miller would let water into the dry canal: a canal round the world. The
carter wants the same canal kept dry and paved: a road round the world. You have both letters, and only the first one counts.
If you leave them lying for a day, the goose settles it her way. Three such quarrels make eight different lands, and the one
you end with is yours.

- **Look up and you see where you are going.** The next address hangs over your head, and the way to it is a red line that
  starts at your front wheel, climbs the wall of the world and runs across the ceiling.
- **Down is wherever you stand.** Weight is full on the ground and nothing in the middle of the tube. The far side is a long
  way round by road, or straight across: climb a landmark, leap, drift through the middle and come down on the other side.
- **The map really is the world.** Press M and the whole land unrolls on to a table: the same hills, the same houses, the
  same red line, and you still standing on it, as tall as a landmark while the sheet opens.

![Morning before the Ink bridge: the hare glances back from its bicycle with two letters to choose from. The red line runs down into the dry canal, past the tents of its fair, up the wall of the world and over the top to the Great Mill, 502 m overhead; the blue one leads over the bridge to the carter in Bridge Street. The miller opens a canal round the world and closes the dry road for good; the carter opens a road round the world and closes the canal](screenshots/1-cover-one-letter-drowns-this-road-the-other-saves-it.jpg)

| The map | Evening, by wing | The same place, by night, after the miller had his letter |
| --- | --- | --- |
| ![The land unrolls on to a table; the hare stands on it like a playing piece, letter in hand, where the red line begins. Green crosses mark the six ways opened so far, dark ones the six closed for good](screenshots/2-the-world-unrolls-into-its-map.jpg) | ![The hare seen from ahead, wings open in the weightless middle, land on every side, the low lamp behind](screenshots/3-an-evening-leap-through-the-weightless-middle.jpg) | ![The hare poles a punt where the red line went down into the dry canal. The water shines all the way up the wall of the world, only the roofs of the fair look out of it, and a plate says: the dry road, closed for good](screenshots/4-the-same-place-by-night-after-the-water-came.jpg) |
| M unrolls the world, with every way you opened and every way that cost. | Where nothing weighs anything you fly across to the other side. | The canal was dry. Now it goes all the way round, and the dry road is under it. |

## Play

```
node serve.ts
```

Then open http://localhost:8080. Everything is in this folder; nothing is loaded from the network.

| Button | What it does |
| --- | --- |
| W S, arrows | pedal and brake; in the air nose down and nose up |
| A D | steer, bank |
| Space | hold and let go to leap (the wound spring decides how high); in the air it opens and shuts the wings |
| M | unroll the world; click a place to plant your own flag there or a door to take its letter in hand, drag to move the map, wheel to come nearer, Q and 1 to 4 to plan the next road on it |
| V, mouse | look up (the hare looks back at you and holds the letter towards the road overhead), look about |
| E | climb a ladder, take the punt, the trolley or the rope, collect letters, buy at a market; in the air let the letter fall to its door |
| F | on or off the bicycle |
| 1 to 4 | pick your road among the ways on offer |
| Q, R, Shift, Esc | next letter, ring the bell (and ask people), stand on the pedals or run, pause and options |

You are a letter carrier, a hare with a red bicycle that unfolds canvas wings. Four letters are in the satchel on the first
morning. For the one in your hand the page shows every honest way with its real cost, worked out from the land, the
changes so far, your load and your gear: by road, across (and how much height that needs), by canal, by rail, by rope. All of
them are priced in the same coin, the time to the door, and what beats the road wears the colours of the clock. Under each way
stands what it brings or costs you: extra stamps for being early, three for the first climb of a landmark, or no stamps for
speed because the clock will have run out. A fuller
satchel pays better, but you pedal slower and need more height to cross. Across is offered only from a landmark that really
has the door on its far side, the red line runs right to the foot of its ladder, and climbing winds the spring for the leap.

**The road always gets you there; a better way pays.** Each letter carries the time that a hard rider would need by road.
Every six seconds you save by leaping, punting, pumping or sliding across are worth another stamp. From the foot of a
landmark the leap beats the road three times out of four, by three quarters of a minute, so it is worth looking up first.

**Stamps buy better ways.** Each district's market sells one thing: a stronger spring in Helter (every crossing needs less
height: the Pear is tall enough to leap from, and with a light bag Bridge Street too), waxed wings in Windrow, broad straps in
Ringlet, brass gears in Quarters, a long pole for the punt in Longspan, a roller hook for the ropes in Tierwick, oil for the
trolley in Midmeet, and in Inkwell a night lantern that opens every door at any hour. The costs on the page reckon with what
you own, so what you buy first decides which roads you will pick.

**Air mail.** Down is wherever the letter is when you let it go. Fly over a door, or slide past it on a rope, and when the word
comes press E: the letter falls to that side on a little parachute, keeps some of your speed on the way, and is worth four
stamps more. You need not land at all: the next address may already be under your wings, and the second letter of one flight
pays eight stamps more, the third twelve. So look up before you leap: 45 pairs of doors can be served in one flight. The goose
sends every other letter by air, so watch her.

**Point at the map and go there.** Because the map is the world, a click anywhere on the open sheet plants your own flag on
that very spot of the land. Roll it up again and there it stands, over your head or up the wall, with the red line leading to
it and every way there compared just as for a letter. When you reach it, the line goes back to your letters.

**The air has its own roads.** Warm air rises over chimneys and sunlit fields. Three skeins of wild geese fly the length of the
land; open your wings behind one and its wake carries you, faster than any road, until you steer out of it. The houses are as
solid as they look: walls you slide along, and roofs you can land on, roll down, and leap from again. Hedges and woods can be
ridden through, but leaves fly and you lose some speed; walkers, carts and sails make way when you come. You are not the only
carrier: a goose in a postal cap works by the same rules, and leaps from whichever landmark is nearest to you.

**Every letter opens one way and closes another, for good.** There are only so many stones, planks and geese on a map. Before
you ride, the page says what the letter in your hand will open and what it will close; afterwards the routes, their costs, the
red line, the goose, the carts and the map all know it. A road that lost its stones is grown over with a hurdle at either end.

| Letter to | Opens | Closes for good |
| --- | --- | --- |
| the miller | a canal round the world, for punts | the dry road in its bed, and the fair that stands there |
| the carter | that bed, paved: a road round the world | the canal, and with it the punts |
| the station master | the railway, for the pump trolley | the green lane it could have been |
| the cowherd | a green lane without a hill, for wheels | rails, trolley and signals |
| the bee-keeper | warm air over an orchard in blossom | the ride through its rings |
| the fruit-carter | the ride through the rings | the bees and their warm air |
| the forester | an avenue from Low Meadow to Inkwell | the wood that stood there, and Lock Lane |
| the bridge-keeper | the drawbridge and the ring road | Far Lane, whose planks it took |
| the compass warden | a causeway from the Needle to the Cutting | the north road, whose stones it took |
| the lock-keeper | the shore road | Barn Road, whose stones it took |
| the rope-maker, the pier mason, the map-binder | a rope through the middle each | a skein of geese each: they do not fly where a rope hangs |
| the cider-maker, the fish-smoker, the kiln hand, the ink-boiler | a warm chimney each | a warm field each, or the baker's fire |

**Three quarrels, eight lands.** The first three pairs in the table want opposite things. Whoever gets their letter first has
it; the other one writes back disappointed and keeps what they had. Both letters lie in your satchel for one day of the lamp;
then the goose carries the one you do not hold, and the land changes her way. When the last letter has arrived your land has
its own name, from THE HUMMING HARBOUR (water, rails, bees) to THE OPEN ROAD (wheels, grass, carts). Every one of the eight can be
finished and no door is ever cut off: a tool asks for the way from everywhere to every door in all 432 states of the land.

The other letters paint: Inkwell lights its windows and its streets; the sheep spell a word that only the other side can read. Stand still after a delivery and your eyes go to the place that is changing,
wherever it hangs; when you ride on, hold V to see it. The last letter goes to the printer, who sets your name in red on the
land straight over the post office.

**Then everyone writes back.** The page tells you what your land is called and how many ways you opened and closed. The round
does not end: three answers are always in the satchel, and each door has something to say.

**The carrier's book.** Press Esc and your round so far lies beside the options: letters, those let go in the air and the most
in one flight, the minutes you are ahead of the road, how often you went through the middle, the woods read and the things found.

**Noticing pays.** Eight woods are pictures when seen from the far side: a fox, an arrow, a key. Look up (hold V) and the
reading glass comes out; hold a wood still in it, and the thing it points at begins to shine. Ring your bell beside anybody at a door or a stall and they tell you
one thing worth looking for: a wood that is a picture from where they stand, a parcel that fell off a cart, or one that fell *up*: eight parcels got away on balloons and hang in the middle of the tube, where
nothing weighs anything. Leap, open your wings and fly through them. What you are told goes on your map.

**Day is a place that moves.** A sun-lamp travels along the middle of the tube. Towards the far end of its wire it burns low:
its light turns golden, and behind it most of the world lies in the night. Then every window is a point of light over your
head, you carry a lantern of your own, and once the miller has had his letter the canal is a hoop of paper lanterns round the
world, if that is how you chose. Some doors open only in the light, some only after dark. Sit down on the step of a shut door (E) and the lamp slides
over the land until it opens.

Read every wood, find every hidden thing and climb every landmark, and the land prints you on its fields: a postage stamp
eighty metres tall.

## The land

| District | Its people | Landmark |
| --- | --- | --- |
| Helter | rams | Helter Hill, a road wound round a hill |
| Tierwick | badgers | The Tiers, a town built up the inside of a quarry, and its crane |
| Windrow | hares | The Great Mill |
| Longspan | otters | Bridge Street, a street that is a bridge |
| Inkwell | magpies | The Quill |
| Ringlet | pigs | The Pear, in an orchard of rings |
| Quarters | herons | The Needle, on a compass laid in stone |
| Midmeet | moles | The Meeting Viaduct, which stands on both sides of the world and joins in the middle |

## How it is made

The game runs on flat coordinates: `around` (which wraps), `along` and `height`. Physics, roads, routes and saving never
hear about the tube; gravity is a function of height. Only the drawing bends the world, in one vertex shader with one
number that goes from 1 (a closed tube) to 0 (a flat sheet). Light and shadow are worked out on the flat map and bent with it.

- `game/src/rules/`: the rules of play, one mechanic to a file, without any drawing.
- `game/src/world/`, `districts/`, `roads/`, `landmarks/`, `letters/`, `changes/`, `discovery/`, `people/`, `life/`: the land and
  all that is on it, built in code. There are no picture or model files.
- `game/src/drawing/`, `lighting/`, `camera/`, `map/`, `hud/`, `audio/`, `input/`, `saving/`, `title/`, `play/`, `shot-mode/`.
- `node tools/shoot.mjs` draws the four pictures again (`CHROME=<path to a headless Chrome>`). The numbers in them are the
  game's own state.

## How it is tried out

`node tools/<name>.mjs` runs each of these; most take less than a minute.

| Tool | What it makes sure of |
| --- | --- |
| `every-land` | All 432 states the land can be in: from everywhere to every door there is a way (48,384 asked for). 2,000 rounds in any order, with the goose settling pairs: each one ends, and all eight lands come up. Then a rider plays each of the eight to its last letter. |
| `prove` | Every letter of a round arrives by road, all 8 balloons can be caught, and every leap on offer lands with one, three and six letters. The proven leaps are the count on the page. |
| `clumsy-player` | Slow hands and whole buttons only: the first letter arrives after about a minute, and every journey on offer reaches its door, in the time that the page gave for it. |
| `which-way-is-best` | Choosing pays: from every door to every other, how often another way beats the road (24% on the first morning; with all the gear 44% in the land of water, rails and bees and 31% in that of wheels, grass and carts). |
| `choose-or-plod` | Two players carry one round: the one who takes the quickest way on the card is done two minutes sooner than the one who only rides, with 115 stamps more. Then days by whim, any letter by any way, in several of the eight lands: every round is finished. |
| `air-mail` | On all 49 leaps the letter is let go when the page says so, at once and with slow fingers, and arrives at its door; 52 pairs of doors can be served in one flight. |
| `play-the-round` | A whole round is played in the real page, with what each delivery opens and closes, up to the name of the land. |
| `cross-everywhere`, `press-anything` | Nobody falls out of the world or stays hanging, over the seam, through the middle, or with buttons pressed at random for hours. |
| `walls-and-roofs`, `eye-and-walls` | Every wall stops you, every roof can be landed on, the camera never settles inside a house. |
| `as-solid-as-they-look` | Whoever falls or flies against any of the eight landmarks slides off it: nobody hangs on it, sticks in it or is thrown aside. |
| `nothing-on-the-road` | In three of the lands, no triangle of any model sticks into the room a rider needs on a road or in the dry canal, a trolley on the rails or a punt on the water. |
| `smooth-roads` | Fourteen kilometres of road, dry canal, lane, bridge and ramp without a step that a wheel would feel; at full speed both ways the bicycle never leaves the ground by itself. |
| `nothing-floats` | Lists what stands on the land with air under its foot or a corner hanging over a slope. |
| `everybody-has-room` | Nobody stands in a wall, in the water or in the middle of a road, and no washing line runs through a house. |
| `nobody-jumps` | Walkers and carts turn round at the end of every road instead of leaping to the other side. |
| `flags-anywhere` | Four hundred places pointed at all over the map: each flag stands on dry, open ground, and a rider by road comes to it. |
| `look-and-find` | All 16 things hidden on the ground can be reached (`prove` catches the 8 balloons), and each wood can be read from the roads. |
| `see-the-changes`, `eyes-follow-the-change` | Each of the 26 changes can be seen from nearby and from the far side, and the view finds it. |
| `doors-with-lamp-hours`, `watch-the-goose` | No door keeps you waiting for long, and the other carrier crosses your picture. |
| `play-test`, `press-in-the-page`, `play-for-long` | The real page, with real keys: every button works, nothing goes wrong, nothing piles up in memory. |
| `come-back-tomorrow` | A kept day comes back as it was, and a new map is really new. |
| `torn-days` | 1,500 kept days, each torn somewhere, still open and play on. |
| `fast-screens`, `no-hitches`, `what-flickers` | From 30 to 360 frames a second no press is lost, no picture halts for a shader, and nothing far away flickers. |
| `bare-browser`, `other-keyboards` | It plays inside a frame of another page, without storage or sound, and names the letters printed on your own keys. |
| `every-headline-fits` | All 187 headlines and every choice between two letters, at four sizes of window: inside the picture, on no other plate, no words cut off. |
| `read-the-prompts` | Every hint shown in a whole day of 27 letters: hardly one blinks, none stays longer than three quarters of a minute, and whoever has not moved yet is still told how to begin. |
| `strict-host` | It plays on a host that allows nothing but the game's own files, and asks for nothing that would be refused. |
| `worst-views`, `count-triangles`, `where-the-time-goes` | Every road both ways: where something fills or darkens the picture, and what a frame costs. |
| `planes-of-brightness`, `judge-sheet` | The cover at a glance: the near ground, the walls and the land overhead are steps of brightness, each paler than the one before; the four pictures as small as a stranger first meets them. |
| `any-graphics-card` | Every shader stays within the least that WebGL2 promises on any card. |
| `how-soon-it-opens` | How long each part of building the land takes before the first ride. |
| `hear-the-sounds` | Every sound is there, and none is too loud. |

## Libraries and typefaces

- [three.js](https://threejs.org) 0.185.0, MIT, in `game/vendor/` (`three-LICENSE.txt`).
- Alfa Slab One and Barlow Condensed from Fontsource 5.3.1, SIL Open Font License, in `game/vendor/fonts/` with their licences.

All other code, models, textures and sounds were written for this game. Licence: see `LICENSE`.
