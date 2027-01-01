// Research and time travel content: when every species lived, how rare its DNA is and what it's worth to science, what each period costs to
// calibrate, and the technologies. The rules are science.js; the plain numbers (samples, odds, rates) are SCIENCE in config.js.
// EVERY NUMBER IN THIS FILE IS PROVISIONAL: first guesses for playtesting, waiting for the user's review (docs/balance.md lists them).

// ---- species ----
// [from, to, rarity, research]
// from, to: when it lived, in years ago. An expedition brings back only species of the period it was sent to (`period`, data.js); the range says which of its epochs and ages.
// rarity: 1 (its DNA turns up all the time) to 5 (hardly ever): SCIENCE.rarity turns it into odds.
// research: what it's worth to science, 1 to 10. Nothing to do with how popular, dear or dangerous it is.
const M = 1e6;
const SURVEY = {
  anom: [518 * M, 499 * M, 3, 8], opab: [508 * M, 505 * M, 4, 9], hall: [518 * M, 505 * M, 3, 9],
  saca: [467 * M, 455 * M, 2, 8], came: [470 * M, 425 * M, 3, 5],
  tril: [433 * M, 385 * M, 1, 4], csom: [433 * M, 420 * M, 3, 6],
  dunk: [382 * M, 359 * M, 3, 6], tikt: [376 * M, 372 * M, 4, 10], icht: [365 * M, 360 * M, 3, 9], jaek: [410 * M, 402 * M, 3, 7],
  arth: [346 * M, 290 * M, 2, 6], eryo: [304 * M, 280 * M, 2, 5], rhiz: [345 * M, 311 * M, 3, 6], dcau: [306 * M, 255 * M, 1, 6], stet: [370 * M, 300 * M, 2, 7],
  lyst: [254 * M, 247 * M, 1, 5], dime: [295 * M, 272 * M, 2, 6], coty: [280 * M, 268 * M, 3, 6], inos: [259 * M, 252 * M, 4, 7], plhy: [303 * M, 285 * M, 2, 6],
  scut: [259 * M, 252.2 * M, 2, 5], mosc: [265 * M, 260 * M, 2, 5], prio: [283 * M, 272 * M, 4, 6], este: [269 * M, 264 * M, 3, 6], heli: [290 * M, 268 * M, 3, 8],
  plat: [214 * M, 204 * M, 1, 4], coel: [221 * M, 196 * M, 1, 5], desm: [232 * M, 208 * M, 2, 5], eryt: [248 * M, 243 * M, 4, 5], post: [228 * M, 202 * M, 4, 6],
  noth: [246 * M, 232 * M, 2, 6], tany: [245 * M, 230 * M, 3, 8], shon: [237 * M, 215 * M, 4, 6],
  dipl: [155 * M, 149.5 * M, 2, 3], dryo: [156 * M, 149 * M, 1, 3], comp: [151.5 * M, 149.2 * M, 3, 6], allo: [155 * M, 148 * M, 4, 3], steg: [155 * M, 149.2 * M, 2, 3],
  orni: [154.5 * M, 150 * M, 3, 5], scel: [197 * M, 185 * M, 2, 6], kent: [155 * M, 148 * M, 3, 4], apat: [155 * M, 149.5 * M, 2, 3], ichy: [201 * M, 182 * M, 1, 5],
  cera: [154 * M, 149 * M, 4, 4], dilo: [196 * M, 183 * M, 4, 4], liop: [166 * M, 150 * M, 5, 4],
  trex: [68.5 * M, 66 * M, 5, 2], mosa: [82 * M, 66 * M, 4, 3], spin: [100 * M, 93.5 * M, 5, 7], styr: [75.5 * M, 74.5 * M, 2, 3], carc: [100 * M, 93.5 * M, 5, 3],
  velo: [75 * M, 71 * M, 3, 4], igua: [126 * M, 122 * M, 1, 5], hyps: [130 * M, 125 * M, 1, 4], ovir: [76 * M, 71 * M, 3, 6], para: [76.9 * M, 73.5 * M, 2, 4],
  anky: [68 * M, 66 * M, 3, 3], cnot: [72 * M, 69 * M, 4, 4], argt: [97 * M, 93 * M, 4, 5], ther: [71 * M, 68 * M, 4, 8], elsm: [80.5 * M, 77 * M, 3, 4],
  psit: [125 * M, 101 * M, 1, 6], gall: [71 * M, 68 * M, 1, 4], pach: [70 * M, 66 * M, 3, 4], tric: [68 * M, 66 * M, 1, 2], utah: [135 * M, 125 * M, 4, 4],
  amar: [130 * M, 122 * M, 3, 5], dche: [71 * M, 68 * M, 5, 8], prot: [75 * M, 71 * M, 1, 5], xiph: [105 * M, 66 * M, 2, 4],
  basi: [41 * M, 34 * M, 4, 9], pcer: [34 * M, 23.1 * M, 3, 6], ambu: [50 * M, 47 * M, 4, 10], andr: [48 * M, 41 * M, 5, 8], bron: [37.5 * M, 34 * M, 2, 4],
  hyae: [42 * M, 16 * M, 2, 5], gast: [57 * M, 45 * M, 3, 6],
  otod: [20 * M, 3.6 * M, 4, 3], chal: [16 * M, 5.5 * M, 3, 7], aepy: [20.6 * M, 4.9 * M, 2, 4], kele: [15.5 * M, 14 * M, 4, 6], amph: [20.4 * M, 9 * M, 3, 5],
  daeo: [23 * M, 16 * M, 3, 4], puru: [13 * M, 6 * M, 4, 5],
  mamm: [400000, 4000, 1, 3], dodo: [11000, 340, 2, 6], smil: [2.5 * M, 10000, 3, 3], mega: [400000, 10500, 3, 5], arct: [1.8 * M, 12000, 4, 4],
  gauk: [500000, 180, 1, 6], gpit: [2 * M, 300000, 5, 8], macr: [2.4 * M, 12000, 2, 7], mglo: [400000, 7700, 2, 3], dire: [125000, 9500, 1, 3],
  doed: [2 * M, 10500, 3, 5], elas: [2.5 * M, 39000, 3, 5], thyl: [2 * M, 90, 3, 8], mast: [2.5 * M, 11000, 2, 3], stel: [126000, 258, 3, 7],
};
// Give each species its range, rarity and research (data.js).
export function survey(species) {
  for (const [id, s] of Object.entries(species)) { const [from, to, rarity, research] = SURVEY[id]; Object.assign(s, { range: [from, to], rarity, research }); }
  return species;
}

// ---- plants ----
// The prehistoric plants (data.js, menu "plants"), found by drones like the animals and then sold in the Nature menu.
// [from, to, rarity, size]: when it lived (within its `period`, data.js, the only one it is found in) and how rare its DNA is, as for species; size: "small" or "tree", for how many samples it takes (SCIENCE.plants).
const FLORA = {
  cooksonia: [433 * M, 393 * M, 1, "small"], prototaxites: [425 * M, 370 * M, 4, "tree"],
  wattieza: [388 * M, 383 * M, 3, "tree"], archaeopteris: [385 * M, 359 * M, 2, "tree"],
  horsetail: [323 * M, 252 * M, 1, "small"], calamites: [323 * M, 290 * M, 1, "tree"], scaletree: [340 * M, 299 * M, 2, "tree"], cordaites: [323 * M, 252 * M, 2, "tree"],
  glossopteris: [298 * M, 252 * M, 1, "tree"], walchia: [310 * M, 252 * M, 1, "tree"],
  pleuromeia: [252 * M, 237 * M, 1, "small"], dicroidium: [251 * M, 201 * M, 1, "tree"], bjuvia: [247 * M, 201 * M, 2, "tree"],
  cycad: [201 * M, 66 * M, 1, "small"], treefern: [201 * M, 66 * M, 1, "tree"], puzzle: [199 * M, 66 * M, 2, "tree"], williamsonia: [201 * M, 100 * M, 3, "small"],
  dawnredwood: [100 * M, 66 * M, 2, "tree"], tempskya: [140 * M, 90 * M, 3, "tree"], weichselia: [145 * M, 94 * M, 1, "small"],
};
// Sold from the start, their genomes whole, so a new park has something prehistoric to plant.
export const START_PLANTS = ["horsetail", "cycad"];
export const PLANTS = Object.fromEntries(Object.entries(FLORA).map(([id, [from, to, rarity, size]]) => [id, { range: [from, to], rarity, size, starter: START_PLANTS.includes(id) }]));

// ---- periods ----
// Open from the start: one from each era, with cheap, easy land animals in each. ❓ Waiting for the user's approval.
export const START_PERIODS = ["Permian", "Jurassic", "Quaternary"];
// What calibrating for each of the others costs, by what lives there, not by how old it is.
export const CALIBRATION = { Cambrian: 90, Ordovician: 60, Silurian: 60, Devonian: 90, Carboniferous: 90, Permian: 100, Triassic: 130, Jurassic: 160, Cretaceous: 220, Paleogene: 130, Neogene: 140, Quaternary: 130 };
// The ages (ICS stages) an epoch splits into, for the finest Temporal Precision: [name, years ago it began]. Only epochs with enough animals to be worth it.
export const AGES = {
  Cisuralian: [["Asselian", 298.9 * M], ["Sakmarian", 293.5 * M], ["Artinskian", 290.1 * M], ["Kungurian", 283.3 * M]],
  "Late Triassic": [["Carnian", 237 * M], ["Norian", 227 * M], ["Rhaetian", 205.7 * M]],
  "Late Jurassic": [["Oxfordian", 161.5 * M], ["Kimmeridgian", 154.8 * M], ["Tithonian", 149.2 * M]],
  "Early Cretaceous": [["Berriasian", 143.1 * M], ["Valanginian", 137.1 * M], ["Hauterivian", 132.6 * M], ["Barremian", 125.8 * M], ["Aptian", 121.4 * M], ["Albian", 113.2 * M]],
  "Late Cretaceous": [["Cenomanian", 100.5 * M], ["Turonian", 93.9 * M], ["Coniacian", 89.8 * M], ["Santonian", 85.7 * M], ["Campanian", 83.6 * M], ["Maastrichtian", 72.2 * M]],
  Eocene: [["Ypresian", 56 * M], ["Lutetian", 48.1 * M], ["Bartonian", 41 * M], ["Priabonian", 37.7 * M]],
  Miocene: [["Aquitanian", 23.03 * M], ["Burdigalian", 20.4 * M], ["Langhian", 16 * M], ["Serravallian", 13.8 * M], ["Tortonian", 11.6 * M], ["Messinian", 7.2 * M]],
  Pleistocene: [["Gelasian", 2.58 * M], ["Calabrian", 1.8 * M], ["Chibanian", 774000], ["Late Pleistocene", 129000]],
};

// ---- technologies ----
export const CATEGORIES = {
  timetravel: { name: "Time Travel", icon: "drone" }, habitats: { name: "Habitats", icon: "fence" },
  operations: { name: "Park Operations", icon: "hammer" }, guests: { name: "Guest Services", icon: "guest" },
};
// Each: name, cat (its category), cost (research points), needs (technologies it comes after), level (its place in a line of upgrades, if it's in one), about, and
// effect: numbers that add up over everything bought (effect() in science.js); what each does is said by EFFECT in view/research.js.
export const TECHS = {
  // any: one of its needs is enough.
  // Seven drone branches. Quality opens the way to Signature Lock and Scouting to Precision; the others stand alone.
  capacity1: { name: "Sample Bay", line: "Sample Capacity", cat: "timetravel", level: 1, cost: 60, needs: [], effect: { samples: 1 }, about: "A drone comes back with more samples." },
  capacity2: { name: "Sample Bay II", line: "Sample Capacity", cat: "timetravel", level: 2, cost: 160, needs: ["capacity1"], effect: { samples: 1 }, about: "A drone comes back with more samples." },
  capacity3: { name: "Sample Bay III", line: "Sample Capacity", cat: "timetravel", level: 3, cost: 380, needs: ["capacity2"], effect: { samples: 1 }, about: "A drone comes back with more samples." },
  fasttrips: { name: "Faster Trips", line: "Expedition Speed", cat: "timetravel", level: 1, cost: 60, needs: [], effect: { tripTime: 0.15 }, about: "Expeditions are back sooner." },
  speed2: { name: "Faster Trips II", line: "Expedition Speed", cat: "timetravel", level: 2, cost: 150, needs: ["fasttrips"], effect: { tripTime: 0.1 }, about: "Expeditions are back sooner." },
  speed3: { name: "Faster Trips III", line: "Expedition Speed", cat: "timetravel", level: 3, cost: 340, needs: ["speed2"], effect: { tripTime: 0.1 }, about: "Expeditions are back sooner." },
  autopilot: { name: "Autopilot", cat: "timetravel", cost: 800, needs: ["speed2"], effect: { autopilot: 1 }, about: "A drone can be told to keep going back." },
  quality1: { name: "Clean Samples", line: "Sample Quality", cat: "timetravel", level: 1, cost: 50, needs: [], effect: { quality: 2 }, about: "Each sample fills in more of a genome." },
  quality2: { name: "Clean Samples II", line: "Sample Quality", cat: "timetravel", level: 2, cost: 100, needs: ["quality1"], effect: { quality: 1 }, about: "Each sample fills in more of a genome." },
  quality3: { name: "Clean Samples III", line: "Sample Quality", cat: "timetravel", level: 3, cost: 220, needs: ["quality2"], effect: { quality: 1 }, about: "Each sample fills in more of a genome." },
  lock1: { name: "Signature Lock", line: "DNA Signature Lock", cat: "timetravel", level: 1, cost: 120, needs: ["quality1"], effect: { lock: 1 }, about: "Send a drone after one animal whose DNA you already have some of." },
  lock2: { name: "Signature Lock II", line: "DNA Signature Lock", cat: "timetravel", level: 2, cost: 300, needs: ["lock1"], effect: { lock: 1 }, about: "The animal you're after is what you get." },
  scouting1: { name: "Life Signs", line: "Scouting", cat: "timetravel", level: 1, cost: 30, needs: [], effect: { scouting: 1 }, about: "See how many kinds of animals a time holds." },
  scouting2: { name: "Silhouettes", line: "Scouting", cat: "timetravel", level: 2, cost: 80, needs: ["scouting1"], effect: { scouting: 1 }, about: "See the shapes of animals not found yet." },
  scouting3: { name: "Field Guide", line: "Scouting", cat: "timetravel", level: 3, cost: 200, needs: ["scouting2"], effect: { scouting: 1 }, about: "Know what every animal is before you have its DNA." },
  precision1: { name: "Epoch Targeting", line: "Temporal Precision", cat: "timetravel", level: 1, cost: 100, needs: ["scouting1"], effect: { precision: 1 }, about: "Send drones to one epoch of a period." },
  precision2: { name: "Age Targeting", line: "Temporal Precision", cat: "timetravel", level: 2, cost: 260, needs: ["precision1"], effect: { precision: 1 }, about: "Send drones to one age of an epoch, where there are enough animals to split it." },

  plants1: { name: "Plant Samples", line: "Plant Samples", cat: "timetravel", level: 1, cost: 60, needs: [], effect: { plants: 1 }, about: "Drones bring back plant DNA too." },
  plants2: { name: "Plant Samples II", line: "Plant Samples", cat: "timetravel", level: 2, cost: 160, needs: ["plants1"], effect: { plants: 1 }, about: "Drones bring back more plant DNA." },

  tough: { name: "Hardwearing Fences", cat: "habitats", level: 1, cost: 60, needs: [], effect: { wearCut: 0.25 }, about: "Fences last longer." },
  tough2: { name: "Hardwearing Fences II", cat: "habitats", level: 2, cost: 160, needs: ["tough"], effect: { wearCut: 0.25 }, about: "Fences last longer." },
  rotation: { name: "Enrichment Rotation", cat: "habitats", cost: 80, needs: [], effect: { fresh: 0.25 }, about: "Things to play with get interesting again sooner." },
  reach: { name: "Wider Reach", cat: "habitats", cost: 160, needs: ["air:heatlamp", "air:mistfan"], any: true, effect: { climateReach: 2 }, about: "Heat lamps and misting fans cover more ground." },
  thermostats: { name: "Thermostats", cat: "habitats", cost: 200, needs: ["reach"], effect: { runCut: 0.4 }, about: "Heat lamps and misting fans cost less to run." },
  diets: { name: "Balanced Diets", cat: "habitats", cost: 140, needs: ["rotation"], effect: { heal: 0.5 }, about: "Animals get their health back faster." },

  stores1: { name: "Tall Shelves", cat: "operations", level: 1, cost: 60, needs: [], effect: { shedRoom: 0.5 }, about: "More room in every food shed." },
  stores2: { name: "Walk-In Cooler", cat: "operations", level: 2, cost: 150, needs: ["stores1"], effect: { shedRoom: 0.5 }, about: "More room in every food shed." },
  stores3: { name: "Deep Freeze", cat: "operations", level: 3, cost: 320, needs: ["stores2"], effect: { shedRoom: 0.5 }, about: "More room in every food shed." },
  feedcarts: { name: "Feed Carts", cat: "operations", cost: 100, needs: ["stores1"], effect: { foodTrip: 0.5 }, about: "Keepers bring more food at a time." },
  incub1: { name: "Faster Incubators", cat: "operations", level: 1, cost: 70, needs: [], effect: { cloneTime: 0.25 }, about: "Clones are ready sooner." },
  incub2: { name: "Faster Incubators II", cat: "operations", level: 2, cost: 180, needs: ["incub1"], effect: { cloneTime: 0.25 }, about: "Clones are ready sooner." },
  cheap1: { name: "Cheaper Cloning", line: "Cloning Costs", cat: "operations", level: 1, cost: 150, needs: [], effect: { cloneCut: 0.1 }, about: "Clones cost less." },
  cheap2: { name: "Cheaper Cloning II", line: "Cloning Costs", cat: "operations", level: 2, cost: 400, needs: ["cheap1"], effect: { cloneCut: 0.1 }, about: "Clones cost less." },
  cheap3: { name: "Cheaper Cloning III", line: "Cloning Costs", cat: "operations", level: 3, cost: 900, needs: ["cheap2"], effect: { cloneCut: 0.1 }, about: "Clones cost less." },
  radios: { name: "Staff Radios", cat: "operations", cost: 80, needs: [], effect: { staffWalk: 0.1 }, about: "Staff get where they're needed faster." },
  kits: { name: "Repair Kits", cat: "operations", cost: 140, needs: ["radios"], effect: { fixCut: 0.25 }, about: "Mechanics mend fences, filters and rides faster." },
  scientists: { name: "Scientists", cat: "operations", cost: 120, needs: [], effect: { scientists: 1 }, about: "Hire scientists, who walk the park and study the animals for extra research points." },
  notebooks: { name: "Field Notebooks", cat: "operations", cost: 120, needs: ["scientists"], effect: { studyCut: 0.25 }, about: "Scientists finish an observation sooner." },
  methods: { name: "Better Methods", cat: "operations", cost: 180, needs: ["scientists"], effect: { studyMore: 0.25 }, about: "Scientists learn more from each observation." },

  // How many research points the park can hold. None costs more than what's held before it.
  hold1: { name: "Filing Cabinets", line: "Research Storage", cat: "operations", level: 1, cost: 200, needs: [], effect: { hold: 300 }, about: "The park can hold more research points." },
  hold2: { name: "Records Room", line: "Research Storage", cat: "operations", level: 2, cost: 500, needs: ["hold1"], effect: { hold: 600 }, about: "The park can hold more research points." },
  hold3: { name: "Data Center", line: "Research Storage", cat: "operations", level: 3, cost: 1000, needs: ["hold2"], effect: { hold: 800 }, about: "The park can hold more research points." },

  signs: { name: "Information Board", cat: "guests", cost: 70, needs: [], builds: "infoboard", about: "Guests learn more at the exhibits beside one, and so do you." },
  talks: { name: "Recorded Talks", cat: "guests", cost: 180, needs: ["signs"], effect: { learn: 0.15 }, about: "Every Information Board talks, and guests learn more from it." },
  maps: { name: "Park Map", cat: "guests", cost: 90, needs: ["signs"], builds: "parkmap", about: "Guests who pass one waste fewer steps." },
  tills: { name: "Quick Tills", cat: "guests", level: 1, cost: 80, needs: [], effect: { serveCut: 0.2 }, about: "Lines at shops and restrooms move faster." },
  tills2: { name: "Quick Tills II", cat: "guests", level: 2, cost: 200, needs: ["tills"], effect: { serveCut: 0.15 }, about: "Lines at shops and restrooms move faster." },
};
// Buildings that have to be researched, each a technology of its own, `builds` being the building it opens (data.js): [building, name, cost, the one it comes after, about].
// Shops open from the start: one food, one drink and one gift (Burger Stand, Soda Cart, Plushie Stand: whatever the weather, for anyone).
// Enrichment open from the start: the log, the forage box (the starters love it) and the ball, so there's something for every animal, on land or in water.
const SHOPS = [
  ["hotdog", "Hot Dog Cart", 25, "", "A quick, cheap bite."],
  ["fries", "Fry Stand", 40, "hotdog", "Sells best near burgers and hot dogs."],
  ["pizza", "Pizza Stand", 90, "fries", "One stop feeds a whole party."],
  ["taco", "Taco Stand", 60, "hotdog", "A good meal and a quick line."],
  ["popcorn", "Popcorn Cart", 30, "", "Guests grab it on the way past."],
  ["candy", "Cotton Candy Cart", 45, "popcorn", "Kids love it."],
  ["icecream", "Ice Cream Cart", 45, "popcorn", "Sells on warm days."],
  ["bottled", "Water Cart", 20, "", "Cheap, and anyone will have one."],
  ["lemonade", "Lemonade Cart", 35, "bottled", "Sells on warm days."],
  ["slush", "Slushie Cart", 50, "lemonade", "Sells on hot days, most of all to kids."],
  ["smoothie", "Smoothie Stand", 80, "lemonade", "Takes the edge off hunger too."],
  ["coffee", "Coffee Stand", 45, "bottled", "For grown-ups, on mornings and cold days."],
  ["cocoa", "Hot Cocoa Cart", 45, "coffee", "Sells when it's cold."],
  ["balloons", "Balloon Cart", 30, "", "Kids want one the moment they see it."],
  ["umbrellas", "Umbrella Cart", 35, "balloons", "Everybody wants one once it rains."],
  ["hats", "Hat Stand", 70, "balloons", "Sells on warm days."],
];
const ATTRACTIONS = [
  ["dig", "Fossil Dig", 80, "", "Guests dig for fossils and take one home."],
  ["playground", "Playground", 40, "", "Kids play while the grown-ups rest."],
  ["touchpool", "Ediacaran Touch Pool", 100, "", "Guests touch the oldest animals there are."],
  ["tower", "Observation Tower", 140, "", "Guests see the exhibits around it from the top."],
  ["carousel", "Dino Carousel", 120, "dig", "A ride for kids and grown-ups."],
];
const TOYS = [
  ["scratcher", "Scratching Post", 35, "", "Big plant eaters love to rub up against it."],
  ["melon", "Whole Melon", 45, "scratcher", "Plant eaters smash it in one go, and guests love it."],
  ["fruitice", "Frozen Fruit", 35, "", "A cold treat for plant eaters."],
  ["shank", "Frozen Shank", 50, "fruitice", "A cold treat for meat eaters."],
  ["carcass", "Carcass Hang", 90, "shank", "Meat eaters leap at it."],
  ["fishice", "Frozen Fish", 50, "fruitice", "A cold treat for fish eaters, floating in their water."],
  ["jet", "Bubble Jet", 60, "", "For animals that swim."],
];
const CLIMATE = [
  ["heatlamp", "Heat Lamp", 80, "", "Warms the animals around it."],
  ["mistfan", "Misting Fan", 80, "", "Cools the animals around it."],
];
export const BUILD_TECH = { infoboard: "signs", parkmap: "maps" };   // building -> the technology that opens it
for (const [kind, line, cat, list] of [["shop", "Shops", "guests", SHOPS], ["fun", "Attractions", "guests", ATTRACTIONS], ["toy", "Enrichment", "habitats", TOYS], ["air", "Climate", "habitats", CLIMATE]])
  for (const [id, name, cost, after, about] of list) TECHS[BUILD_TECH[id] = `${kind}:${id}`] = { name, line, cat, cost, needs: after ? [`${kind}:${after}`] : [], builds: id, about };
// Fences, the same way, `fence` being the one it opens. The hedge and the palisade are open from the start.
const WALLS = [
  ["glass", "Glass Wall", 60, "", "Guests see right through it."],
  ["stone", "Stone Wall", 150, "glass", "Holds dangerous animals."],
  ["electric", "Electric", 400, "stone", "The strongest there is, while the power is on."],
  ["concrete", "Concrete", 500, "stone", "Holds almost anything, and lasts."],
  ["aquarium", "Aquarium Wall", 80, "glass", "Holds aquatic animals and fills itself. Opens the Ladder too."],
  ["lagoon", "Lagoon Wall", 50, "aquarium", "Holds the biggest aquatic animals."],
];
export const FENCE_TECH = {};   // fence -> the technology that opens it
for (const [id, name, cost, after, about] of WALLS) TECHS[FENCE_TECH[id] = `fence:${id}`] = { name, line: "Fences", cat: "habitats", cost, needs: after ? [`fence:${after}`] : [], fence: id, about };
// Aquarists apply once they're researched (STAFF.needs).
TECHS.aquarists = { name: "Aquarists", line: "Staff", cat: "habitats", cost: 40, needs: ["fence:aquarium"], role: "aquarist", effect: { aquarists: 1 }, about: "Scuba divers who feed, clean and look after aquatic animals." };
// Water filters, after the tank they're for. What a tank takes (wall, Lagoon Wall, aquarists, filter) used to be one technology for 200 points: apart they cost the same.
for (const [id, name, cost, after, about] of [["filter", "Water Filter", 30, "fence:aquarium", "Cleans a tank, so an aquarist doesn't have to."], ["sandfilter", "Sand Filter", 80, "water:filter", "Cleans what a medium tank needs."], ["pumphouse", "Pump House", 200, "water:sandfilter", "Cleans a giant tank, and clogs slower."]])
  TECHS[BUILD_TECH[id] = `water:${id}`] = { name, line: "Water Filters", cat: "habitats", cost, needs: [after], builds: id, about };
// Fence tools, the same way, `tool` being the one it opens (world.js paint). Until there's a chute, keepers feed dangerous animals on foot.
const GEAR = [["chute", "Feeding Chute", 120, "", "Keepers feed dangerous animals from outside the pen."]];
export const TOOL_TECH = {};   // tool -> the technology that opens it
for (const [id, name, cost, after, about] of GEAR) TECHS[TOOL_TECH[id] = `gear:${id}`] = { name, line: "Feeding", cat: "habitats", cost, needs: after ? [`gear:${after}`] : [], tool: id, about };
// Not after the chute: one takes care of the food, the other of what becomes of it.
TECHS[BUILD_TECH.dronedock = "gear:dronedock"] = { name: "Drone Dock", line: "Cleaning", cat: "habitats", cost: 200, needs: [], builds: "dronedock", about: "A drone cleans up an exhibit, so nobody has to go in." };
TOOL_TECH.ladder = "fence:aquarium";   // part of the tank
// One for every period: `opens` lets drones go there for good. None needs another.
for (const [id, cost] of Object.entries(CALIBRATION)) TECHS[`cal:${id}`] = { name: `${id} Calibration`, line: "Temporal Calibration", cat: "timetravel", cost, needs: [], opens: id, about: `Tune the Time Travel Lab to the ${id}.` };
