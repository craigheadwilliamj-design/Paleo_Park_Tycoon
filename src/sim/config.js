// Tuning that applies everywhere. Content (species, fences, buildings) lives in data.js.

export const SAVE_VERSION = 36;

export const NAME_MAX = 24;                // letters in an exhibit's or an animal's name
export const MAP_W = 192, MAP_H = 128;   // tiles
export const DAY_MIN = 720;              // park minutes a day, midnight to midnight (day.js turns them into clock hours)
export const HOURS = { open: [9, 21], day: [6, 20] };   // clock hours: when guests can be here, and when day animals are up
export const STEP_MIN = 0.25;            // one sim step, in park minutes
export const START_MONEY = 50000;
export const DEBT = { days: 3 };   // nights in a row in debt the bank puts up with; the next one closes the park

// Tile layers (grid.js). Values of the struct layer:
export const S_NONE = 0, S_PATH = 1, S_FENCE = 2, S_BUILDING = 3, S_STAFF = 4;   // S_STAFF: a staff only path
// Values of the water layer:
export const W_NONE = 0, W_SHALLOW = 1, W_DEEP = 2;
// Bits of the flags layer (fence tiles only):
export const F_GATE = 1, F_CHUTE = 2;

// Prices a tile. Fences and buildings carry their own price in data.js.
export const PRICE = { path: 10, staffpath: 10, water: 15, gate: 50, ladder: 50, chute: 50, decor: 10 };
export const REFUND = 0.25;   // share of what something cost that bulldozing it gives back

// Fence condition, 0 to 100.
export const COND = { worn: 50, damaged: 25 };
export const WEAR = {
  perDay: 4,            // condition lost a day by an ordinary fence tile
  testedPerHour: 6,     // extra loss an hour while an animal tests the tile
  breakHours: 10,       // hours of testing before a tile under its animal's danger breaks
  mauledPerHour: 4,     // loss an hour while a big bored animal attacks the tile (wear only: it never breaks a fence on its own)
};

// Animals (animals.js). Needs run 0 (met) to 100 (desperate).
export const ANIMAL = {
  // Swimmers never go for their walls: from this stress they fall ill, losing up to `stressed` health an hour at the worst, and the dangerous ones go for
  // an aquarist in their water (hunts.js). walls: stress for a deep sea animal behind walls that only hold a shallow one.
  sea: { from: 50, stressed: 2, walls: 0.5 },
  secondTrait: 0.35,  // share of animals with two traits
  gapSize: 3,         // the biggest size that fits through a gap in a rock
  fullDays: { hunger: 3, thirst: 2, enrich: 2 },   // park days for a need to go from met to desperate
  lie: { awake: 8, asleep: 34, nap: [30, 70] },   // how much an animal wants to lie down in its active and off hours (wander scores 25 to 35), and nap minutes
  hover: { want: 18, mins: [10, 25] },   // a fish that never rests stops to hover instead: how much it wants to (as lie above), and for how long
  turn: 3,               // minutes between looks while it waits for a turn at a feeder or the water
  squeezeFrom: 85,       // need from which it squeezes in beside the others instead of waiting (health falls from starveFrom)
  bored: 60,             // enrichment need over this makes testing the fence likelier
  big: 3,                // size class from which a bored animal attacks its fence; smaller ones get sick instead
  boredAt: 80,           // enrichment need from which the game calls an animal bored: the chip, and one message a species a pen
  room: { min: 4, full: 8 },   // pen tiles an animal wants, times its body's: under min it gets sick, at full the Space meter is full
  maulFrom: 80,          // enrichment need from which a big animal attacks the fence
  sell: 0.5,             // share of what an animal cost that selling it pays
  stress: { needs: 1.5, weights: { hunger: 1, thirst: 1, enrich: 0.5 }, habitat: 0.8, cramped: 0.8, loose: 0.6, ease: 0.3 },   // weights toward the stress target (boredom counts half), and the share of the way it moves an hour
  misery: { from: 60, least: 20, health: 25 },   // hunger or thirst from which it caps how happy an animal can be, that cap at 100, and how far over its health it can be
  health: { starveFrom: 90, starve: 1.5, boredSick: 0.5, cramped: 0.5, crampedMax: 4, stressed: 0.5, stressFrom: 70, heal: 2, weak: 30 },   // hunger or thirst over starveFrom costs health, ramping up to starve points an hour at 100 (boredSick for boredom, small animals only; cramped: disease at half its minimum room, up to crampedMax times that in a fuller pen); stressed: lost an hour under high stress; heal: gained an hour when all is well
};

// Enrichment items (play.js). Each kind gets old for an animal that keeps at it.
export const PLAY = {
  mins: 15,              // a go on one
  fun: 0.9, most: 0.95,  // share of its boredom a go on something new takes off, and the most one ever does
  love: 1.4,             // times that for a favorite (toys, data.js)
  wears: 0.4,           // novelty a go wears off (1: brand new, 0: sick of it)
  back: 1.8,             // days for all of it to come back
  from: 0.5,             // novelty under which it won't bother
  lively: 60,            // minutes after a go that guests enjoy it more (GUESTS.lively)
  savor: 5,              // minutes of its go left when it smashes something whole, to eat the pieces
  bite: 0.25,            // share of a day's food in a go at a hanging carcass
  melt: 0.14,            // of the season's thaw (weather.js) that ice loses: a block lasts about a day in summer, a week in winter
  restock: 0.25,         // share left on one at which a keeper brings more
  roll: 3,               // tiles a ball rolls at most
};

// The water in sea exhibits (water.js). Murk, slime and clog run from 0 to 100; dirt is counted in food units.
export const WATER = {
  dirt: 155,             // murk a day for each unit of food eaten a day, over the tank's volume (a shallow tile is 1, a deep one 2)
  fastest: 25, clears: 45, settles: 4,   // the most murk a day a tank gains and its filters take out, and what an empty one loses by itself
  carcass: 10,           // a body on the bottom dirties like this much food
  plantsMost: 0.3,       // the most of the dirt plants take care of
  stages: [25, 50, 75],  // cloudy, murky, foul
  view: { murk: 0.5, slime: 0.4, bloom: 0.35 },   // share of the view lost at the worst murk and slime, and what's left of it in a bloom
  stress: 0.5, sick: 3,  // at the worst: added to the stress target (of 1), and health lost an hour once it's foul
  happy: [10, 5], draw: [0.2, 0.1],   // in its favorite sea and its second choice: happier, and that much better to watch
  clog: 25, unclogAt: 45, clogged: 75, unclogMin: 25,   // clog a day for a filter working flat out, when a mechanic comes, when it can't wait, and minutes it takes
  slime: 30, scrubAt: 40, scrubMin: 25,   // slime a day where it grows, when an aquarist comes, and minutes it takes
  // Cleaning by hand, where the filters can't keep up: how dirty before an aquarist starts, minutes a round takes, and the dirt it gets out, in the
  // same units as a filter's `cleans` a day (30). One can only just feed and clean a medium tank (the user's target).
  hand: { from: 25, mins: 60, takes: 3 },
  turnCost: 10, turnDays: 1,   // dollars a tile of water to change the sea, and how long it takes
  spells: {
    crash: { every: [3, 5], mins: 240, says: "Oxygen crash" },   // days between them, and park minutes one lasts
    bloom: { every: [3, 5], mins: 420, says: "Milky bloom" },
  },
  bloomFilter: 2,        // working filters end a bloom this much sooner
  air: { mins: 150, low: 50, hurt: 10 },   // minutes for the oxygen to run out or come back, where animals start to gasp, and health lost an hour with none
};

// What animals leave behind in their pens, and keepers scooping it up (dung.js). All guesses.
export const DUNG = {
  aDay: 2, early: 0.4,   // piles an animal drops a day, and how far along the next one can be already
  weight: [1, 3, 6],     // how much a small, a medium and a big animal's pile counts for
  full: 0.35,            // that much for each tile of the pen is as dirty as it gets
  filthy: 0.5,           // share of that at which it's plain to see
  happy: 12, view: 0.25, // at the worst: happiness lost, and share of the fun of watching
  lasts: 4,              // days until a pile dries up by itself
  from: 4, bucket: 8,    // piles in a pen before a keeper comes, and what they get in one round
  mins: 2,               // minutes to scoop one
  visit: 2, calm: 12,    // and how many they get while they're in a dangerous pen feeding, before it has a chute: with something in a mood to hunt, and without
  wary: 10,              // with a chute, they go in to scoop only while everything in there is this far from the mood to hunt (HUNT.people.from), and leave when it isn't
  // The drone on a Drone Dock: piles in the pen before it goes out, how many it holds, tiles a park minute, minutes over each pile, and minutes to empty itself and charge
  drone: { from: 3, holds: 10, speed: 1.2, mins: 2.5, rest: 45 },
};

// What animals do with the scenery in their pen (scenery.js).
export const SCENERY = {
  want: 22,              // how much one wants to, plus up to 20 on a roll (wander scores 25 to 35)
  every: [120, 260],     // park minutes before it bothers again
  hide: [15, 35], nose: [12, 22], thread: 1,   // minutes spent once it's there
  school: 9, most: 5,    // tiles from which its herd comes along, and how many
  fun: 2,                // boredom it takes off
};

// Herds, friends and rivals (social.js). An hour is 60 park minutes: 12 a day.
export const SOCIAL = {
  friend: 50, rival: -40,          // a bond (-100 to 100) from which two are friends, or rivals
  chemistry: [-0.6, 1], loner: 0.2, trait: 0.3,   // how two are bound to get on, less for a species that doesn't herd, and what one suiting or clashing trait adds or takes
  grow: [0.035, 0.07],             // share of the way a bond moves an hour in the same pen, and side by side: friends in two or three days
  fade: 0.008, missAfter: 4,       // share a bond loses an hour apart, and hours apart before they miss each other
  near: 3, room: 1.5,               // tiles past their bodies that count as side by side, and that company keeps to
  graze: 4, moveOn: 0.12,          // tiles a herd's leader keeps to while the herd grazes, and how often it moves them all on instead
  stray: 0.08, alone: 0.6,         // how often a herd animal, and a loner, goes its own way
  newDays: 2, griefDays: 3,        // days a newcomer hangs back, and days friends grieve
  calm: 0.85, grief: 20, happy: [6, -12],   // a friend's company times the stress target, missing one added to it, and happiness for each
  spat: { reach: 5, mins: 8, every: [240, 600], stress: 4 },   // tiles past its body it goes to pick a fight, how long it lasts, park minutes between them, and the stress it leaves
};

// Hunts, fights and the piles they leave (hunts.js). Times in park minutes: two a real second at normal speed.
// Animals that live in and out of the water (shore.js).
// Heat and cold and the animals (airFor and feels in weather.js, animals.js). What's comfortable is `comfort` on BIOMES and SPECIES (data.js).
export const HEAT = {
  full: 30, from: 0.15,   // °F past what's comfortable that's as bad as it gets (1), and the share of that it starts to notice
  sun: 10,                // °F warmer it feels by day with a clear sky, to one that's cold
  want: 55,               // how much they want out of it, times how bad it is (WEATHER.want for the weather, wander 25 to 35)
  stay: 35,               // how much one that has found somewhere cool wants to stay, times how hot it is
  mins: [20, 40],         // park minutes in the shade or the water before they look round again
  mud: 20,                // how much more they want a wallow
  shown: 0.3,             // how bad it is before their page says so
  stress: 25, happy: -8,  // stress target and happiness for one out in it, times how bad it is
  shade: 2,               // tiles round a tree's foot that are in its shade
};
export const DEN = {
  brisk: 2,      // how much faster than its walk an animal goes through a shelter's doorway
  queue: 12,     // how far out from the doorway they line up, in half bodies
  clear: 0.3,    // how far in one going out may still be (0 to 1) when the next sets off
};
export const SHORE = {
  want: { bask: 24, dive: 32, lurk: 26, wade: 17, wallow: 20 },   // how much one wants to, plus up to 20 on a roll (wander scores 25 to 35), and up to 10 by how much land or deep it likes
  every: { bask: 110, dive: 45, lurk: 200, wade: 160, wallow: 240, refuge: 40 },   // park minutes before it does again, give or take a third (bask: over how much land it likes)
  mins: { bask: [40, 80], dive: [20, 45], lurk: [30, 60], wade: [15, 35], wallow: [50, 90], refuge: [60, 120] },
  ashore: [0.3, 0.8],    // how much of its share of land it picks for itself, with a feeder on land and without: food and basking take it there too
  bank: 3,               // tiles from the water it still basks
  cold: 0.3,             // warmth (weather.js, 0 to 1) under which it doesn't, and land animals stay out of the water
  heat: 0.6,             // how much more it's in the water on the hottest day, and less on the coldest
  hot: 1.2,              // the same for a land animal's wish to wade
  slog: 3,               // times the effort of a step through shallow water, for a land animal choosing its way
  calm: 6, perch: 12,    // stress a bask or a wade takes off, and a bask up on a rock or a lie in the mud
  shake: 4,              // park minutes it stands shaking the mud off after a wallow
  coat: { soaks: 30, lasts: 300, rain: 5 },   // park minutes for the mud to cover it and to wear off, and how much sooner in the rain (water takes it off at once)
  ambush: 7, eager: 40,  // tiles from which a lurker goes for its prey, and the urge it takes (HUNT.from otherwise)
  refuge: 60, cover: 8,  // steps a loose one goes to hide in a pond, and how much further than the nearest of it its spot can be
  unseen: 2,             // tiles from which guests notice one that's hiding (STAFF.panicTiles otherwise)
  wrong: 0.5,            // what water of the wrong depth is worth to the Water meter
};

export const HUNT = {
  hunger: 0.6, from: 65,           // how much of the urge is hunger (the rest is boredom), and the urge (0 to 100) from which it hunts
  want: 60,                        // how much it wants to, plus half the urge (wander scores 25 to 35, a need up to 100)
  easy: 6, alone: 6,               // tiles nearer that a sick one or a lone one seems, and how far its own kind has to be for that
  stalk: 60, look: 4, rush: 9,     // longest it walks after one, minutes between looks at where it is, and tiles away from which it runs
  sprint: 4, flee: 3, wind: 15,    // times walking speed, for the hunter and for the prey, and how long the hunter can keep it up
  scare: 7, calm: 8,               // tiles from which the others run too, and how long they keep running
  pant: 20, every: [150, 300],     // how long it stands panting after losing one, and before it tries again
  fun: 70,                         // boredom a kill or a fight takes off
  // A loose one of this danger or more goes after people, and so does one in its pen after a keeper who walks in. What's different then: the urge it takes, how near they have to be (tiles) and from how near they seem alone,
  people: { danger: 3, from: 35, reach: 60, alone: 3,
    stalk: 2, sprint: 1.3,         // times its walking speed after them, and times the speed of someone running once it charges
    every: [12, 35],               // how long before it tries again, whether it got them or not
    dodged: [3, 12],               // the same when a keeper it was after in its pen got out of the gate
    meat: 15, fun: 25,             // food in a person (a big hunter isn't full after one), and the boredom it takes off
    seen: 12 },                    // tiles from which others see it happen, and run
  // One with a temper (a species' snatch.temper), loose or with a keeper in its pen: the stress from which it goes for whoever's too near, how near (tiles), how long it keeps after them, how long it leaves people alone after getting one, and the stress it lets off.
  temper: { stress: 50, reach: 11, wind: 10, every: [60, 120], calm: 25 },
  // A stressed swimmer that went for an aquarist: how long before it tries again, when it got them and when they got out, and the stress it takes off. Long
  // enough to get the tank fed and cleaned in between.
  sour: { every: [360, 720], dodged: [180, 360], calm: 25,
    circle: 6, wide: 2, turn: 0.8 },   // first it circles them: park minutes, tiles further off than it bites from, and how far round it goes at a time (radians)
};
export const SCRAP = {
  lineUp: 1,                       // one with a scene of its own for eating people stepping into place for it
  strike: 3, cloud: 9, settle: 2.5,   // the lunge, the cloud of dust, and the cloud thinning out
  pounce: 1, close: 0.55,          // the last of the lunge, when they leap at each other, and how much of the gap is left after it
  hate: -70, stress: 60,           // the bond under which, and the stress over which, a squabble turns into a fight
  winner: [5, 15], loser: [25, 45],   // health each loses
};
export const PILE = {
  meat: [0, 2, 15, 40, 150, 400],  // food in a dead animal, by size class
  picked: 0.55,                    // share left under which it looks picked at
  rots: 3, bones: 1,               // days before what's left has rotted, and that the bones stay
};

// The weather and the animals (weather.js, animals.js).
export const WEATHER = {
  degrees: [18, 90],    // °F at the coldest and the hottest warmth() gets (weather.js); what people fancy, basking and bathing go by that (animals' own comfort is in °F)
  from: 0.3,                       // how hard it has to come down (0 to 1) before they take notice
  minds: { rain: 0.3, storm: 1, snow: 0.8 },   // how much most animals mind being out in it (a species' own: weather, data.js)
  felt: 0.5,                       // minding it this much, one caught out gets stressed
  want: 80,                        // how much they want to get in, times how much they mind (wander scores 25 to 35, a need up to 100)
  settle: 18,                      // how much less than that they want to lie down once they're in
  stay: [15, 30], huddle: [8, 16], // minutes between looks at the sky, under a roof and bunched up in the open
  close: 2,                        // tiles past their bodies a huddling herd keeps to
  stress: 40, happy: -15,          // stress target and happiness for one caught out, times how much it minds
  likes: 8,                        // happiness for one that likes this weather
};

// Walking speeds, tiles a park minute.
export const SPEED = { guest: 1.6, staff: 2.2, animal: 0.3 };

export const GUESTS = {
  rush: [[9, 3.4], [10, 3.9], [12, 3.5], [15, 2.2], [19, 0]],   // how busy the gates are by clock hour, times the average: it has to average 1 over the day
  wrapUp: 30,            // park minutes before closing by which a guest means to head home
  baseRate: 0.25,        // arrivals a park minute, averaged over the day, times fame, pull and what the ticket does below
  fame: [0.45, 0.22],    // times that for a park with no stars, and more for each star
  pull: { least: 0.15, most: 3.4, half: 68 },   // times that for what there is to see: it climbs to least + most, half of it at this much draw
  comfort: { watch: 1.25, path: 0.25, lane: 3 },   // guests who fit in comfort at each place to watch from, on a path tile and at each counter
  off: { need: 0.75, protest: 0.75, line: 0.5, crowd: 0.5, crush: 1.5, bin: 0.25, grime: 0.5 },   // stars lost for each thing they went without, a line they gave up on, a full park, the most a packed one costs, no bin close by, and a dirty restroom
  ticket: 20,            // default ticket price
  fair: [10, 8],         // what guests think a ticket is worth in a park with no stars, and more for each star
  dear: 2, bargain: 1.2, // times that price at which nobody comes any more, and the most a cheap ticket adds to the crowd (1: at the fair price)
  stay: [120, 260],      // minutes a guest means to stay
  watchMin: [6, 14],     // minutes spent at a viewing spot
  parties: [[2, [0]], [4, [0, 0]], [1.5, [0, 0, 0]], [1, [0, 0, 0, 0]], [1, [0, 1]], [1, [0, 2]], [1.5, [0, 0, 1]], [1.5, [0, 0, 2]], [2, [0, 0, 1, 2]], [0.7, [0, 0, 1, 1, 2]]],   // who comes together, and how often: 0 a grown up, 1 a big kid, 2 a little one
  tower: [0.25, 12],     // from the top of the tower: the share of a watched pen's fun each pen in sight is worth, and the most in all
  rider: 0.5,            // the share of grown-ups who want to go on the rides too (every kid does)
  also: { hunger: 50, thirst: 40, bladder: 50, tired: 50, litter: 70, wet: 25 },   // need over which someone uses a stand their party has come to anyway
  thirst: 260, thirstHeat: [0.6, 1.5],   // park minutes to go from fine to parched, and how much faster that goes when it's freezing and when it's hot
  kidBladder: 1.4,       // times as fast a kid needs the restroom
  eats: 16, oops: 0.012, sob: 5, melts: 90,   // minutes they carry what they're eating, the chance a minute a walking kid drops an ice cream, and how long the tears and the mess last
  brolly: 0.4, soak: 45, dryOff: 60,   // share who brought an umbrella, minutes of pouring rain to get soaked without one, and to dry off again
  giftChance: 0.6,       // share of guests who mean to buy a souvenir
  perch: { tired: 9, near: 9, odds: 0.5 },   // someone who's walked a bit takes a free seat this many tiles off, this often when they next decide where to go
  tiredMin: 420,         // park minutes for a guest to go from fresh to worn out
  taste: [1.25, 0.85],   // fun from an animal that's their thing, and from any other
  lively: 1.4,           // times the draw and the fun of an animal that has just been playing
  wow: 15,               // fun from one kind of animal that wins over anybody
  sadUnder: 40,          // happiness under which guests feel sorry for an animal
  kill: { love: 20, gasp: 6, hate: -20, stars: 1, mins: 10, stay: 8 },   // seeing one animal kill another: fun for those who love it, for most, and for those who can't bear it, stars it costs them, how long it shows on them, and minutes longer the others stay to watch
  poorValue: 0.6,        // fun against the ticket's cost under which the visit wasn't worth it
  reviewEvery: 15,       // park minutes between the reviews the park keeps
};

// Litter, bins and dirty restrooms (litter.js). All provisional.
export const LITTER = {
  reach: 12, slob: 0.12,   // how many tiles a guest will carry their rubbish to a bin, and the share who never look for one
  most: 500, blows: 0.5,   // pieces the park keeps, and the share that blows away overnight
  patch: 8, from: 3,       // tiles across the patch a janitor sweeps in one go, and the pieces in it before they come (one will do after closing)
  broom: 1.3, mins: 1.8, pan: 30,   // tiles they reach from where they stand, minutes for each piece, and pieces a trip
  news: 60,                // pieces lying about that make the news when there's no janitor
  bin: { from: 0.6, late: 0.25, mins: 8 },   // how full before one gets emptied, the same after closing, and minutes it takes
  // Restrooms: visits since the last cleaning that make one grubby, dirty and filthy, the same for a clean after closing, minutes it's shut for, the need over
  // which someone goes into a filthy one anyway, how many tiles further they'd walk than to a dirty or filthy one, and minutes it shows on them
  grime: { at: [30, 60, 100], late: 15, mins: 15, desperate: 88, shy: [0, 0, 12, 40], haunts: 20 },
  // Piece-minutes among it (at most so many pieces at once) before a guest grumbles, and for the most stars it costs
  mind: { most: 5, from: 150, full: 450, stars: 0.75 },
  pri: { filthy: 5, overflow: 4, dirty: 3, sweep: 2, early: 1 },
};

// Information Boards and Park Maps (signs.js): how many tiles from its front one works, how much more guests learn at an exhibit with a board (Recorded Talks add
// to it), and how much slower they tire, for how many park minutes, once they've passed a map.
export const SIGNS = {
  board: { reach: 3, learn: 0.1 },
  map: { reach: 2, tiredCut: 0.15, mins: 120 },
  // Stopping to read one: the share of parties walking by who do, once a visit each, for how many park minutes, and how many can be at one before the next walk on
  read: { board: 0.4, map: 0.5, mins: [3, 6], most: 6 },
};

// Zoo prestige (prestige.js): a score of 0 to 100 from five parts, and the stars it earns.
export const PRESTIGE = {
  weights: { appeal: 70, guests: 30 },
  // The score each step needs. Fixed numbers, never a share of the species there are, so new ones change nothing.
  stars: [[0.5, 0], [1, 4], [1.5, 42], [2, 46], [2.5, 51], [3, 58], [3.5, 67], [4, 76], [4.5, 82], [5, 91]].map(([stars, score]) => ({ stars, score })),
  appeal: { full: 450, again: 0.5, well: [20, 85] },   // appeal that is full marks (a quarter of it is half marks), what each next animal of a kind counts for against the one before, and the happiness (or health, if lower) at which one counts for nothing and in full
  guests: [1, 4.5],      // guests' own stars for none and for full marks
  days: 3,               // days that visits are averaged over, today included
  slack: 3,              // how far under its score a park keeps its stars
  sickly: 30,            // health under which an animal doesn't count
  unhappy: 50, common: 0.15,   // what the board calls unhappy, and the share of guests who have to grumble before it's listed
};

// Running costs (upkeep.js), a day.
export const UPKEEP = {
  exhibit: 600, freeExhibits: 2,    // for each exhibit with animals in it, past the first two
  visitor: 18, freeVisitors: 150,   // for each visitor, past the first of the day
  most: [{ under: 1.5, share: 0 }, { under: 2, share: 0.1 }, { under: 2.5, share: 0.2 }, { under: 3, share: 0.35 }, { under: 3.5, share: 0.4 }, { under: Infinity, share: 0.45 }],   // the most it takes of a day's income in a park with fewer stars than this
};

// Protests at pens whose animals are in a bad way, and fines (protests.js). An hour is 60 park minutes, 12 a day.
export const PROTEST = {
  under: 45, over: 55,   // happiness (or health, if lower) of the worst off kind in a pen: under this is a bad way, over the other is all right again
  after: 2, calm: 3,     // hours in a row of the one before a protest starts, and of the other before it's over
  want: 85,              // hunger or thirst that ends up on the signs
  size: [4, 3, 12], share: 0.5,   // protesters at a pen on the first day, how many more each day after, and the most; and the most for each tile of path along its fence
  joins: 0.6, leaves: 0.3,   // chance that a party who saw the pen joins in, and that one who didn't goes straight home
  keeps: 0.3,            // share of the crowd at the gate that still comes with a protest at every pen
  stars: 1.5,            // the most stars a protester gives
};
export const FINES = { escape: 500, death: 0.5, deathMost: 5000, person: 5000 };   // for each step of danger of what got out, the share of its price when one dies, the most that is, and for a guest or one of the staff killed

// How guests walk and stand (crowd.js). Distances in tiles.
export const CROWD = {
  pace: 0.4,             // spread of walking speeds: this share of the usual between the slowest and the quickest
  weary: 0.3,            // share of their speed a worn out guest loses
  run: 1.6,              // times the speed of one running from a loose animal
  wander: 0.35,          // how far out of the way their own idea of a nice line takes them
  push: 1.5,             // what each person standing on a tile adds to walking through it, in tiles
  lane: 0.7,             // how much of a tile's width they spread over
  ahead: 2.2,            // how far ahead they look when cutting a corner
  room: 0.7,             // how close others get before they step round
  turn: 0.6,             // how slowly they turn, 0 to 1
  tile: 2,               // watchers a tile holds before the next one looks elsewhere
  far: 0.15, packed: 3, behind: 2.5, whim: 6,   // picking a place to watch from: what a tile's walk, each person on it, the second row and pure whim weigh
  picket: [2, 6],        // minutes between a protester's steps
  fidget: [1.5, 5],      // park minutes between turning after another animal
  shuffle: 0.35,         // share of those times they also shuffle along
  stroll: [4, 14],       // how far off they go for a while when a pen is packed
  tries: 3,              // times they find a pen packed before they squeeze in anyway
  hurry: [0.5, 1.4], gather: 0.18,   // the slowest and quickest someone goes to keep with their party, and how much each tile apart matters
  beside: 1.6,           // picking a spot by the rest of the party: what each tile away from them weighs
  skip: 0.3,             // how much kids speed up and slow down
  linger: 3,             // minutes longer they watch when an animal has just been playing
};

// Dive shows (shows.js): how far guests walk over for one (tiles), what seeing it through is worth against watching the same animals, the fun lost by
// everyone who sees the diver attacked, and park minutes it shows on them.
// buy: the share of them a good show leaves wanting a souvenir there and then, whether they meant to buy one or not. shop: how near a stand has to be, tiles.
// buzz: how long that lasts. Nobody grumbles if there's none.
export const SHOW = { walk: 22, fun: 0.5, scare: 12, mins: 6, buy: 0.6, shop: 14, buzz: 40 };

// Shops, their prices and their lines (shops.js). Times in park minutes, distances in tiles.
export const SHOPS = {
  most: 50,              // the highest price there is
  free: [1.05, 2.1],     // times the usual price the tightest and the freest spender will pay
  lovedPays: 1.5, lovedFor: 45,   // times more for a souvenir this soon after an animal they loved
  loveWalk: 25,          // how far they'd go out of their way for one
  digWalk: 30,           // and for a kid who wants to dig, or anyone who wants a ride
  rideWait: 2.5,         // how much longer they'd wait for a ride
  line: 14, gap: 0.62,   // places in a line, and how far apart
  apart: 1.1, hang: 7,   // how far one shop's line keeps from another's, and how far off those waiting for someone will go
  patience: [12, 26],    // how long they'll wait
  shun: 60,              // how long they stay away from a shop that was too pricey or too busy
  waitWorth: 2.5, priceWorth: 12,   // picking a shop: a minute's wait, and a price twice the usual, in tiles of walking
  impulse: 0.3, impulseWait: 4, peckish: 30, treat: 10,   // walking by: the chance they stop, the longest wait they'd put up with, and the hunger or thirst it takes (less for a treat)
  had: 40,               // after buying something, how long before they'd stop on impulse again
  fillWorth: 0.25, fancyWorth: 10, again: 25,   // picking a shop, in tiles of walking: each point of need it leaves, not fancying what it sells, and having just had it
  near: 12, nearWorth: 1.6,   // how close a shop has to be to one it goes with, and how much better it sells there
  early: [9, 11],        // the hours of the morning's coffee: full until the first, gone by the second
  off: 0.4, desperate: 85,   // fancying something less than this they won't have it, unless the need is over this
};

// Rides wear out and break down (rides.js). cond runs from 100, just serviced, to 0. Provisional.
export const RIDES = {
  wear: 4,               // cond each run takes off; a busy carousel makes about eight runs a day
  serviceAt: 50,         // a mechanic comes to service it under this
  breaks: 0.3,           // the chance a run breaks it down with cond at 0; it falls away fast with better care (squared)
  serviceMin: 20, mendMin: 45,   // minutes a service takes, and mending one that broke down
  stuck: 4,              // fun lost by whoever was on it (they don't pay either)
};

export const FOOD = {
  order: 1.5,            // the nightly delivery covers this many days of what the animals need
  carry: 40,             // units a keeper carries a trip
  shedRoom: 1600,        // units a shed holds, all foods together, before research
  refill: { days: 2, least: 60 },   // a pen under half full gets more, but not past this many days of food (and at least this many units), so a big feeder with few eaters doesn't drain the shed
  spare: 20,             // units of each food a shed is kept above its share of the order
  even: 0.25,            // the share of each food's order split evenly between the sheds; the rest follows what keepers took from each
  price: { greens: 2, meat: 6, fish: 5 },   // per unit, paid on the nightly delivery
  firstDelivery: 120,    // units of each type a new shed starts with
};

// Research and the labs (science.js). Times in park days. The numbers marked (P) are provisional, as is everything in progress.js: docs/balance.md lists them all.
export const SCIENCE = {
  crew: { geneticist: { lab: "genetics", hire: 3500, wage: 150 } },
  points: {              // (P) research points
    hold: 300,           // the most a park can hold before research (`hold` in progress.js adds to it)
    view: 0.03,          // for a guest's look at a species, times its research value
    repeat: 0.25,        // share of that for the same guest seeing the same species again, and that share again for a third time
    observe: 0.5,        // for a scientist's finished observation, times the research value
    again: 0.75,         // days until there's as much to learn from a species a scientist has just studied
  },
  drones: { max: 5, price: 10000, growth: 1.5 },   // the Time Travel Lab comes with one; each next costs growth times the last
  sizeLen: [1, 12],      // body length (m) treated as smallest and largest for cloneDays
  samples: 3,            // (P) DNA samples a drone brings back
  quality: 12,           // (P) % of a genome a sample fills in
  spread: 0.35,          // a sample is worth this share more or less than that
  rarity: [10, 6, 3.5, 2, 1],   // (P) how likely a sample is to be from a species of rarity 1 to 5, against the others there
  plants: { small: [25, 45], tree: [16.7, 33], quality: 0.15 },   // % of a plant's genome a sample fills in, least and most: 3 to 4 samples for a small one, 4 to 6 for a tree. Each point of better quality closes this share of the gap to the most
  lock: [0, 0.6, 1],     // (P) chance each sample is the animal the drone was sent after, by level of Signature Lock
  tripCost: 0.6,         // (P) an expedition's price as a share of the period's trip (PERIODS in data.js)
  fail: 0.05,            // (P) chance an expedition comes back empty, before the period's risk
  cloneStars: true,      // (P) a species' stars are needed to clone it, as they are for a drone to find it. false: a genome is enough
  cloneDays: [0.5, 2],   // days a clone takes, smallest to largest
};

export const STAFF = {
  wage: { keeper: 60, mechanic: 70, guard: 80, scientist: 120, aquarist: 90, janitor: 50 },   // a day
  hire: { keeper: 500, mechanic: 600, guard: 700, scientist: 900, aquarist: 800, janitor: 400 },   // scientist and aquarist: provisional
  needs: { scientist: "scientists", aquarist: "aquarists" },   // research before anyone applies
  applicants: 3,         // people to choose from for each job
  looks: 10,             // faces drawn for each job (tools/sprites/people.py)
  stars: [0, 12, 40, 100, 220],   // experience for one star, two, and so on; a job is worth xp below
  xp: { feed: 1, hang: 1, repair: 1, unclog: 1, scrub: 1, clean: 2, scoop: 1, service: 2, haul: 2, catch: 6, study: 1, sweep: 0.5, empty: 0.5, wash: 2 },
  startStars: [1, 1, 1, 2, 2, 3],   // an applicant's stars are one of these
  starWalk: 0.05, starWork: 0.1, starCarry: 0.1,   // each star past the first: faster on foot, quicker at the job, more food a trip
  starWage: 0.08, starHire: 0.25,   // and dearer
  flawChance: 0.35, secondTrait: 0.35,
  thinkMin: 2,           // minutes between looks at the job board while free
  swim: 0.6, climb: 0.1, flee: 1,   // an aquarist in the water and on the ladder, times walking speed, and in the water with an animal after them, times running speed
  fillMin: 2, pourMin: 3, fixMin: 20,   // minutes to load up at the shed, fill a feeder and mend a fence tile
  idleMin: [20, 45],     // minutes spent at one spot with nothing to do
  priTiles: 40,          // a step of priority is worth walking this many tiles further
  loveTiles: 25,         // and a favorite animal this many
  loveWork: 0.7, loveCalm: 5,   // a keeper is this much quicker with their favorite, and each meal takes this much stress off it
  studyMin: [18, 30],    // minutes a scientist takes to observe a pen (provisional)
  hungryFrom: 70,        // an animal this hungry at an empty feeder makes the news
  dartMin: 8,            // minutes a guard takes to dart an escaped animal
  dartReach: 5,          // tiles from the bank a guard can dart one that's in the water
  loadMin: 6,            // minutes a keeper takes to crate an animal and pick it up, or to set a crate down
  panicTiles: 5,         // guests this close to a loose animal of danger 3 or more run for the exit
};
