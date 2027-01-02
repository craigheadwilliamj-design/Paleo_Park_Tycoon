// Game content. Species, fences, biomes and buildings are plain data: systems read these, never special-case an id.
import { ROSTER } from "./roster.js";
import { survey } from "./progress.js";

// Fence types. tier: security against an animal's danger (electric is the only 6).
// wear: multiplier on WEAR.perDay. holds: what water the wall keeps (land fences keep fresh water painted inside).
// tank: drawn as a raised tank this many px high, water up to its rim (sheet layout in tools/sprites/fences.py).
// All but the hedge and the palisade have to be researched first (FENCE_TECH, progress.js).
// casts: how many px tall it is for its shadow (view/shadows.js); none for glass and wire, which let the light through.
export const FENCES = {
  hedge:    { name: "Hedge", casts: 11, tier: 1, price: 20,  wear: 1.4, color: "#4f7a3a", sprite: "art/fences/hedge.png" },
  palisade: { name: "Log Palisade", casts: 14, tier: 2, price: 40,  wear: 1.2, color: "#7a5532", sprite: "art/fences/palisade.png" },
  glass:    { name: "Glass Wall",   tier: 3, price: 120, wear: 1.0, color: "#9cc9cf", sprite: "art/fences/glass.png" },
  stone:    { name: "Stone Wall", casts: 11, tier: 4, price: 150, wear: 0.8, color: "#8b8a82", sprite: "art/fences/stone.png" },
  concrete: { name: "Concrete", casts: 13, tier: 5, price: 400, wear: 0.4, color: "#b5b1a6", sprite: "art/fences/concrete.png" },
  electric: { name: "Electric",     tier: 6, price: 160, wear: 1.0, color: "#d9b84a", power: true, sprite: "art/fences/electric.png", spriteOff: "art/fences/electric-off.png" },
  aquarium: { name: "Aquarium Wall", casts: 28, tier: 3, price: 220, wear: 0.8, color: "#6fb1c9", holds: "shallow", sprite: "art/fences/aquarium.png", tank: 36 },
  lagoon:   { name: "Lagoon Wall", casts: 44, tier: 5, price: 500, wear: 0.6, color: "#3c7f9c", holds: "deep", sprite: "art/fences/lagoon.png", tank: 60 },
};
export const FENCE_IDS = Object.keys(FENCES);

// Exhibit biomes. ground, and water (shallow, deep), are the colors tools/sprites/ground.py puts the ground art on: run it
// again after changing one or adding a biome.
export const BIOMES = {
  none:      { name: "Bare Dirt", comfort: [30, 90],  ground: "#8a7354", water: ["#5d8fa8", "#3f6e8a"] },
  grassland: { name: "Grassland", comfort: [30, 95],  ground: "#a3a04a", water: ["#5f99a6", "#3d7486"] },
  temperate: { name: "Temperate", comfort: [30, 85],  ground: "#5f8a3e", water: ["#4f8aa0", "#33677f"] },
  wetland:   { name: "Wetland", comfort: [40, 95],    ground: "#5e6b3a", water: ["#465a46", "#2e3e32"] },
  desert:    { name: "Desert", comfort: [40, 110],     ground: "#d8c08a", water: ["#7fc0bf", "#4f9a9f"] },
  tropical:  { name: "Tropical", comfort: [50, 100],   ground: "#3f7a3a", water: ["#3fb3b0", "#21848c"] },
  boreal:    { name: "Boreal", comfort: [-10, 70],     ground: "#4f5e44", water: ["#4b6470", "#2f4652"] },
  tundra:    { name: "Tundra", comfort: [-20, 60],     ground: "#c9cfc8", water: ["#7b97a8", "#56748a"] },
  sea:       { name: "Aquatic", comfort: [-20, 120],    ground: "#d6c89a", water: ["#3aa6c4", "#1f6f9c"], sea: true },   // what tank walls make: not a land pen's to pick
  coastal:   { name: "Coastal", comfort: [20, 90],     ground: "#dccb9c", water: ["#58a9b4", "#2f768c"] },
};
// What a tank can be filled with. fresh: river water, for the swimmers without `sea`; the rest are salt. water: shallow and deep. trouble: what goes wrong in it (WATER.spells, or "slime" on the glass); clogs: how
// much faster filters clog. says: the trouble in a word or two. Named by what the water was like, not by period: the same seas came back.
export const SEAS = {
  modern: { name: "Modern Sea", says: "No trouble", water: BIOMES.sea.water },
  fresh:  { name: "Freshwater", says: "No trouble", water: ["#8a9a6a", "#55653f"], fresh: true },
  slime:  { name: "Slime Sea", says: "Slimy glass", water: ["#6fa86a", "#3b7352"], trouble: "slime" },
  lime:   { name: "Lime Sea", says: "Crusty filters", water: ["#6fd6cf", "#3fa5b4"], clogs: 2.5 },
  dark:   { name: "Dark Sea", says: "Oxygen crashes", water: ["#3b6488", "#1b3458"], trouble: "crash" },
  chalk:  { name: "Chalk Sea", says: "Milky blooms", water: ["#92c8dc", "#5b98c0"], trouble: "bloom" },
};

export const PARK_GROUND = "#7d8c58";   // mowed turf outside every exhibit
export const PARK_WATER = ["#5c94a6", "#3d7186"];

// Species. len: real length in meters (diet, danger and display size). danger 1 to 5 (fence tier needed).
// biomes: its favorite, then at most one it also likes (the user's rule). water: share of the pen it wants as water, and which kind.
// space: tiles per animal. group: [min, max]. food: units a day of foodType. appeal: guest draw.
// moves: "land", "swim" or "both". sea: lives in sea water (needs a sea exhibit). cruise: keeps swimming while it wanders instead of stopping at each spot.
// life (moves "both"): how it splits its time between land, shallow and deep water, adding up to 1; the pen's water has to match (shore.js, habitat.js).
// basks (optional): a land animal that lies in the sun on a basking rock, and how keen it is, 0 to 1. One with a life basks by its land, unless this says otherwise.
// lurks (optional, with life): it lies in the water with only its eyes and back showing, and hunts from there.
// seabed (optional): it crawls on the bottom of its tank instead of swimming up in the water (view/sea.js).
// darts (optional): it moves by kicks instead of at one speed: dart, float, settle (movers.js). tiles: the longest kick; mins: park minutes one takes; share: how much of
// the way is covered, evenly spaced over the kick; rests: the chance of a rest on the bottom after one, and rest, its minutes. Its walk strip is one kick, and the sprite's
// glide (in darts): it never stops between kicks, it strokes and glides, and only slows down where it means to stay (tiles: what one stroke covers; from: how far into one it starts off).
// kick says how its frames are spread over it: [frames, park minutes], in turn; afloat, when in the kick it leaves the bottom, is right up, starts to sink and is down, in park minutes.
// backward (optional): it swims backward, facing away from where it's going, except on a hunt; it turns round to eat, play or attack.
// size: class 1 tiny, 2 small, 3 medium, 4 large, 5 huge (bored big animals attack fences, small ones get sick; later prey and fights).
// legs: "many" for the crawly ones. active: "day" or "night", when it is awake (it lies down more the rest of the time). drain: per-need multipliers on ANIMAL.fullDays (config.js).
// range, rarity, research: when it lived, how rare its DNA is and what it's worth to science, from progress.js.
// stars: park rating needed for drones to find it, and to clone it. Nothing of danger 4 comes before 2.5, or of danger 5 before 4 (a test checks). starter: partner parks sell it, so it can be bought without the labs once the park has its stars.
// sprite: game sprites from tools/sprites/strips.py (art/animals/<name>-walk|stand-<facing>.png; facing east, which the game mirrors for west, plus optionally
// the four diagonals northeast..southwest and north and south, or north_r, north_l, south_r, south_l: up or down the map with the head
// leaning right or left): frame size (px, square, or [w, h]), frames in the walk, anchor (the feet in a frame), box (each facing's drawn
// bounds, for the selection outline; the facings it has: without the others it walks every way in profile), cycle (tiles walked per walk cycle),
// scale (optional: drawn this much smaller than its pixels, for a drawing too big for the size curve; the Lystrosaurus, Tiktaalik, Dodo and Smilodon are 0.5, the Anomalocaris and Sacabambaspis 0.25).
// swim (optional): moving through water it plays <name>-swim-<facing>.png instead of the walk (frames, cycle: tiles a stroke).
// float (optional, with swim): the row of a frame the water crosses when it floats: swimming, staying put, lying down and lurking (view/swim.js). Left out: halfway up.
// Optional, same script: idle (standing loop: frames, s a cycle), lie (lying down, played backwards to get up: frames, min park
// minutes), rest (lying loop: frames, s) and eat (at the feeder: frames, s; drinking uses it too unless there is a drink), from
// <name>-idle|lie|rest|eat|drink-<facing>.png. Without them: the standing frame.
// None: a labelled placeholder block (view/placeholder.js), `body` long and `tall` times that high.
// provisional: which of its values are still first guesses (roster.js). Those without it are settled.
// snatch (optional): it has a scene of its own for killing a person: which one ("eat": view/snatch.js, "slam": view/slam.js, "swat": view/swat.js, "butt": view/butt.js, "pounce": view/pounce.js, "plow": view/plow.js, "thresh": view/thresh.js, "drag": view/drag.js, "strike": view/strike.js, "chomp": view/chomp.js, "thrash": view/thrash.js, "crunch": view/crunch.js, "roll": view/roll.js and "hook": view/hook.js, in a tank), park minutes it takes, when in it they're gone, and tiles from its middle to where they stand in front of it. turns: it ends with its back to them. shoo: one who's nearer than that backs away. run: it starts this many tiles further off, while both are still running, and gets there at `surge` tiles a minute; steps: when it's on the move in its scene, [from, to, tiles (less than 0: it backs up), slows to a halt?]. ahead: how much room its scene takes up in front of it, tiles, where that's more than reach. onward: the last of the steps is as far as there's room for. leaps: how far it may come at them, tiles, the first that fits (steps then count in leaps), under: how far below them it starts, open: how far from the front wall it would rather be, and room: how much water it would rather have left ahead of it at the end. after: park minutes the scene goes on without it (what it spat out). temper: it does it when it's stressed, not hungry. doing: what its page says meanwhile.
// hunts (optional): species it hunts besides anything a size class smaller, which every meat and fish eater does (hunts.js).
// comfort (optional): the °F it's comfortable in, [from, to], where that isn't its favorite biome's (BIOMES).
// weather (optional): how much it minds rain, storm or snow, where that differs from WEATHER.minds (config.js); below 0 it likes it.
// scenery (optional): what it does with the scenery in its pen, of "hide", "nose" and "thread" (scenery.js): pieces say what they're for with `use`.
// herd (optional): it moves and rests as a herd, round a leader. Without it, a loner that can still make friends (social.js).
// rests (optional): false for a fish or the Anomalocaris, which never lies down or sleeps: it stops and hovers instead (its sprite needs no lie or rest).
// body: tiles it covers, long (always east to west, the way it's drawn) by deep. Its room comes from that: habitat.js.
// room (optional): body tiles it counts as for room instead, for a small animal drawn long (the Sacabambaspis).
export const SPECIES = survey({
  arth: { name: "Arthropleura", plush: "bug", legs: "many", size: 2, active: "night", period: "Carboniferous", stars: 0, starter: true, len: 2.5, danger: 1, biomes: ["wetland", "tropical"], water: 0,
          body: [5, 1], group: [1, 6], foodType: "greens", toys: ["forage"], food: 4, appeal: 4, price: 4250, moves: "land", color: "#5a3b2a",
          sprite: { name: "arthropleura", frame: [112, 60], frames: 16, anchor: [56, 54], cycle: 1.0,   // box: without the feelers
                    idle: { frames: 16, s: 3.0 }, lie: { frames: 10, min: 4 }, rest: { frames: 16, s: 3.7 }, eat: { frames: 16, s: 2.7 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [10, 37, 97, 55], west: [15, 37, 102, 55] } } },
  lyst: { name: "Lystrosaurus", plush: "lizard", wallows: true, herd: true, size: 2, active: "day", period: "Permian", stars: 0, starter: true, len: 1.5, danger: 1, biomes: ["grassland", "desert"], water: 0.05,
          body: [2, 1], group: [3, 10], foodType: "greens", toys: ["forage"], food: 5, appeal: 3, price: 3000, moves: "land", color: "#b08a5a",
          sprite: { name: "lystrosaurus", frame: [112, 64], frames: 16, anchor: [56, 55], scale: 0.5, cycle: 1.0,   // box: standing
                    idle: { frames: 16, s: 3.0 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 3.7 }, eat: { frames: 16, s: 2.9 },
                    attack: { frames: 15, s: 1.5 },
                    box: { east: [20, 26, 92, 56], west: [20, 26, 92, 56] } } },
  dime: { name: "Dimetrodon", plush: "sail", basks: 0.9, size: 3, active: "day", drain: { enrich: 1.5 }, period: "Permian", stars: 2, len: 3.2, danger: 3, biomes: ["desert", "grassland"], water: 0.1,
          body: [5, 1], group: [1, 4], foodType: "meat", toys: ["carcass", "shank"], food: 12, appeal: 7, price: 7650, moves: "land", color: "#b4552a",
          sprite: { name: "dimetrodon", frame: [128, 72], frames: 16, anchor: [64, 60], cycle: 2.0,   // box: without the lunge
                    idle: { frames: 16, s: 3.4 }, lie: { frames: 9, min: 6 }, rest: { frames: 16, s: 4.2 }, eat: { frames: 14, s: 2.8 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [19, 17, 109, 62], west: [19, 17, 109, 62] } } },
  coty: { name: "Cotylorhynchus", plush: "lizard", herd: true, size: 4, active: "day", period: "Permian", stars: 1.5, len: 4.5, danger: 2, biomes: ["grassland", "desert"], water: 0.05,
          body: [5, 2], group: [2, 5], foodType: "greens", toys: ["scratcher", "fruitice"], food: 24, appeal: 8, price: 11050, moves: "land", color: "#2a2f45",
          sprite: { name: "cotylorhynchus", frame: [128, 72], frames: 16, anchor: [64, 60], cycle: 1.9,   // box: without the lunge and the snot bubble
                    idle: { frames: 16, s: 3.5 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 4.3 }, eat: { frames: 16, s: 3.2 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [19, 28, 109, 62], west: [19, 28, 109, 62] } } },
  anom: { name: "Anomalocaris", plush: "bug", legs: "many", size: 1, active: "day", rests: false, period: "Cambrian", stars: 1.5, len: 1.0, danger: 2, biomes: ["sea"], water: 0.9, waterKind: "shallow",
          body: [2, 1], group: [1, 3], foodType: "fish", toys: ["jet", "fishice"], hunts: ["saca", "tril"], food: 4, appeal: 7, price: 5950, moves: "swim", sea: true, seas: ["slime", "lime"], scenery: ["nose", "thread"], cruise: true, color: "#c46a4a",
          sprite: { name: "anomalocaris", frame: [224, 96], frames: 16, anchor: [112, 70], scale: 0.25, cycle: 0.8,   // box: without the lunge
                    idle: { frames: 16, s: 3.5 }, eat: { frames: 16, s: 2.7 }, attack: { frames: 16, s: 1.5 },
                    box: { east: [40, 22, 184, 70], west: [39, 22, 183, 70] } } },
  saca: { name: "Sacabambaspis", herd: true, size: 1, active: "day", rests: false, period: "Ordovician", stars: 0.5, len: 0.25, danger: 1, biomes: ["sea"], water: 0.9, waterKind: "shallow",
          body: [2, 1], room: 1, group: [4, 12], foodType: "greens", toys: ["jet"], food: 1, appeal: 6, price: 2550, moves: "swim", sea: true, seas: ["lime", "slime"], scenery: ["hide", "thread"], cruise: true, color: "#5d5552",
          sprite: { name: "sacabambaspis", frame: [176, 72], frames: 16, anchor: [88, 50], scale: 0.25, cycle: 0.5,   // box: without the lunge
                    idle: { frames: 16, s: 4.0 }, eat: { frames: 16, s: 3.4 }, attack: { frames: 16, s: 1.6 },
                    box: { east: [20, 22, 150, 50], west: [26, 22, 156, 50] } } },
  dunk: { name: "Dunkleosteus", size: 4, active: "day", rests: false, drain: { enrich: 1.5 }, period: "Devonian", stars: 3.5, len: 6, danger: 4, biomes: ["sea"], water: 0.9, waterKind: "deep",
          body: [7, 2], group: [1, 2], foodType: "fish", toys: ["jet", "fishice"], food: 20, appeal: 13, price: 22100, moves: "swim", sea: true, seas: ["dark", "lime"], scenery: ["nose"], cruise: true, color: "#575048", snatch: { scene: "crunch", mins: 11.8, down: 10.16, reach: 6, surge: 3.5, leaps: [5.2, 3.6, 2.5], under: 0.6, open: 5, steps: [[0, 2, 0.18], [2, 3.7, 0.12], [3.7, 4, 0.34], [4.16, 4.9, 0.36, 1]] },
          sprite: { name: "dunkleosteus", frame: [160, 88], frames: 16, anchor: [80, 76], cycle: 1.8,   // box: without the lunge
                    idle: { frames: 16, s: 4.0 }, eat: { frames: 15, s: 2.6 }, attack: { frames: 16, s: 1.6 },
                    box: { east: [17, 16, 143, 71], west: [17, 16, 143, 71] } } },
  tikt: { name: "Tiktaalik", herd: true, size: 2, active: "day", period: "Devonian", stars: 0.5, len: 2.7, danger: 1, biomes: ["wetland", "tropical"], water: 0.5, life: { land: 0.15, shallow: 0.6, deep: 0.25 }, weather: { rain: -1 },
          body: [4, 1], group: [2, 6], foodType: "fish", toys: ["jet", "fishice"], food: 5, appeal: 5, price: 3850, moves: "both", color: "#6b7a4a",
          sprite: { name: "tiktaalik", frame: [192, 80], frames: 16, anchor: [96, 57], scale: 0.5, cycle: 1.4, swim: { frames: 16, cycle: 1.8 }, float: { swim: 42, still: 42, rest: 52 },   // box: standing
                    idle: { frames: 16, s: 3.7 }, lie: { frames: 17, min: 4 }, rest: { frames: 16, s: 3.6 }, eat: { frames: 14, s: 2.4 }, attack: { frames: 16, s: 1.5 },
                    box: { east: [19, 30, 172, 57], west: [19, 30, 172, 57] } } },
  trex: { name: "Tyrannosaurus rex", plush: "biter", size: 5, active: "day", drain: { enrich: 1.5 }, speed: 2, period: "Cretaceous", stars: 4.5, len: 12, danger: 5, biomes: ["temperate", "grassland"], water: 0.05,
          body: [10, 2], group: [1, 2], foodType: "meat", toys: ["carcass", "ball"], food: 60, appeal: 25, price: 68000, moves: "land", color: "#6a5a3a", snatch: { scene: "eat", mins: 10.94, down: 7.1, reach: 5.3 },
          sprite: { name: "tyrannosaurus", frame: [240, 120], frames: 16, anchor: [120, 108], cycle: 4.8,   // box: without the lunge and the tail whip, so taps and the outline stay on it
                    idle: { frames: 16, s: 3.5 }, lie: { frames: 12, min: 7 }, rest: { frames: 16, s: 4.3 }, eat: { frames: 16, s: 3.0 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [28, 26, 213, 113], west: [27, 26, 212, 113] } } },
  mosa: { name: "Mosasaurus", size: 5, active: "day", drain: { enrich: 1.5 }, period: "Cretaceous", stars: 4.5, len: 15, danger: 5, biomes: ["sea"], water: 0.9, waterKind: "deep",
          body: [10, 2], group: [1, 2], foodType: "fish", toys: ["jet", "ball"], food: 45, appeal: 22, price: 59500, moves: "swim", sea: true, seas: ["chalk", "dark"], breathes: true, scenery: ["nose"], cruise: true, color: "#447f92", snatch: { scene: "thrash", mins: 11.2, down: 7.84, reach: 7.25, surge: 3.5, leaps: [6, 4.5, 3, 2, 1.5], under: 1.4, open: 5, room: 5, steps: [[1.1, 2, 0.55], [2, 3, 0.45]], after: 9.6 },
          sprite: { name: "mosasaurus", frame: [240, 112], frames: 12, anchor: [120, 84], cycle: 1.6,   // box: without the lunge
                    idle: { frames: 16, s: 4.0 }, lie: { frames: 17, min: 4 }, rest: { frames: 16, s: 4.4 }, eat: { frames: 16, s: 2.6 },
                    attack: { frames: 16, s: 1.6 },
                    box: { east: [26, 29, 210, 86], west: [30, 29, 214, 86] } } },
  mamm: { name: "Woolly Mammoth", plush: "tusks", herd: true, size: 4, active: "day", period: "Quaternary", stars: 3.5, len: 5.5, danger: 3, biomes: ["tundra", "grassland"], water: 0.05, weather: { snow: -1 },
          body: [7, 2], group: [2, 6], foodType: "greens", toys: ["scratcher", "ball", "melon"], food: 36, appeal: 16, price: 34000, moves: "land", color: "#b8472a", snatch: { scene: "slam", mins: 19.08, down: 13.88, reach: 3.3, temper: true, doing: "Slamming someone" },
          sprite: { name: "mammoth", frame: [192, 104], frames: 16, anchor: [96, 92], cycle: 2.5,   // box: standing
                    idle: { frames: 16, s: 3.6 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 4.3 }, eat: { frames: 16, s: 3.2 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [36, 27, 156, 93], west: [36, 27, 156, 93] } } },
  dodo: { name: "Dodo", plush: "bird", herd: true, size: 1, active: "day", period: "Quaternary", stars: 1, len: 1, danger: 1, biomes: ["tropical", "coastal"], water: 0.05,
          body: [2, 1], group: [3, 8], foodType: "greens", toys: ["forage"], food: 3, appeal: 4, price: 4250, moves: "land", color: "#5a6b8c",
          sprite: { name: "dodo", frame: [112, 72], frames: 16, anchor: [56, 62], scale: 0.5, cycle: 0.95,   // box: standing
                    idle: { frames: 16, s: 3.2 }, lie: { frames: 14, min: 5 }, rest: { frames: 16, s: 3.4 }, eat: { frames: 16, s: 2.4 },
                    attack: { frames: 12, s: 1.2 },
                    box: { east: [24, 12, 88, 63], west: [24, 12, 88, 63] } } },
  smil: { name: "Smilodon", plush: "furry", basks: 0.5, herd: true, size: 3, active: "day", drain: { enrich: 1.5 }, period: "Quaternary", stars: 3.5, len: 2, danger: 4, biomes: ["grassland", "temperate"], water: 0.05,
          body: [3, 1], group: [2, 5], foodType: "meat", toys: ["ball", "carcass", "shank"], hunts: ["macr"], food: 10, appeal: 13, price: 25500, moves: "land", color: "#ec8e2a",
          sprite: { name: "smilodon", frame: [160, 88], frames: 16, anchor: [80, 79], scale: 0.5, cycle: 1.9,   // box: standing
                    idle: { frames: 16, s: 3.4 }, lie: { frames: 11, min: 5 }, rest: { frames: 16, s: 3.8 }, eat: { frames: 16, s: 2.8 },
                    attack: { frames: 16, s: 1.4 },
                    box: { east: [26, 24, 132, 80], west: [28, 24, 134, 80] } } },
  spin: { name: "Spinosaurus", plush: "sail", size: 5, active: "day", drain: { enrich: 1.5 }, speed: 1.5, period: "Cretaceous", stars: 4.5, len: 14, danger: 5, biomes: ["wetland", "coastal"], water: 0.5, life: { land: 0.4, shallow: 0.4, deep: 0.2 },
          body: [11, 2], group: [1, 2], foodType: "fish", toys: ["jet", "scratcher"], food: 45, appeal: 24, price: 63750, moves: "both", color: "#5f5e33",
          sprite: { name: "spinosaurus", frame: [256, 112], frames: 16, anchor: [128, 100], cycle: 4.6, swim: { frames: 16, cycle: 5 }, float: { swim: 76, still: 72, rest: 94 },   // box: standing
                    idle: { frames: 16, s: 4 }, lie: { frames: 10, min: 7 }, rest: { frames: 16, s: 4.2 }, eat: { frames: 16, s: 3.0 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [26, 35, 226, 101], west: [30, 35, 230, 101] } } },
  plat: { name: "Plateosaurus", plush: "neck", herd: true, size: 4, active: "day", period: "Triassic", stars: 2, len: 8, danger: 2, biomes: ["temperate", "desert"], water: 0.05,
          body: [8, 2], group: [3, 8], foodType: "greens", toys: ["scratcher", "fruitice"], food: 24, appeal: 11, price: 18700, moves: "land", color: "#6a2f5c",
          sprite: { name: "plateosaurus", frame: [192, 104], frames: 16, anchor: [96, 93], cycle: 3.3,   // box: standing
                    idle: { frames: 16, s: 3.8 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 4.2 }, eat: { frames: 16, s: 3.0 },
                    attack: { frames: 16, s: 1.5 },
                    box: { east: [24, 25, 168, 94], west: [24, 25, 168, 94] } } },
  dipl: { name: "Diplodocus", plush: "neck", herd: true, size: 5, active: "day", period: "Jurassic", stars: 4, len: 26, danger: 4, biomes: ["grassland", "temperate"], water: 0.05,
          body: [19, 2], group: [3, 6], foodType: "greens", toys: ["scratcher", "melon"], food: 60, appeal: 24, price: 55250, moves: "land", color: "#48525c",
          sprite: { name: "diplodocus", frame: [384, 112], frames: 16, anchor: [192, 101], cycle: 3.2,   // box: standing
                    idle: { frames: 16, s: 4.6 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 4.8 }, eat: { frames: 16, s: 3.4 },
                    attack: { frames: 16, s: 1.6 },
                    box: { east: [22, 35, 362, 102], west: [22, 35, 362, 102] } } },
  coel: { name: "Coelophysis", plush: "biter", herd: true, size: 2, active: "day", period: "Triassic", stars: 1.5, len: 3, danger: 2, biomes: ["desert", "temperate"], water: 0.05,
          body: [4, 1], group: [4, 10], foodType: "meat", toys: ["shank", "forage"], food: 6, appeal: 6, price: 7650, moves: "land", color: "#b4481f",
          sprite: { name: "coelophysis", frame: [208, 104], frames: 16, anchor: [104, 94], scale: 0.5, cycle: 1.8,   // box: standing
                    idle: { frames: 16, s: 3.2 }, lie: { frames: 11, min: 5 }, rest: { frames: 16, s: 3.4 }, eat: { frames: 16, s: 2.2 },
                    attack: { frames: 14, s: 1.1 },
                    box: { east: [28, 45, 180, 95], west: [28, 45, 180, 95] } } },
  styr: { name: "Styracosaurus", plush: "horns", herd: true, size: 4, active: "day", period: "Cretaceous", stars: 3, len: 5.5, danger: 4, biomes: ["temperate", "grassland"], water: 0.05,
          body: [7, 2], group: [3, 8], foodType: "greens", toys: ["scratcher", "melon"], food: 24, appeal: 14, price: 27200, moves: "land", color: "#7a6143",
          sprite: { name: "styracosaurus", frame: [176, 104], frames: 16, anchor: [88, 93], cycle: 3.0,   // box: standing
                    idle: { frames: 13, s: 3.2 }, lie: { frames: 11, min: 6 }, rest: { frames: 16, s: 4.0 }, eat: { frames: 15, s: 2.8 },
                    attack: { frames: 13, s: 1.2 },
                    box: { east: [24, 23, 152, 94], west: [24, 23, 152, 94] } } },
  inos: { name: "Inostrancevia", basks: 0.6, plush: "lizard", size: 3, active: "day", period: "Permian", stars: 2.5, len: 3.5, danger: 4, biomes: ["boreal", "temperate"], water: 0.05,
          body: [5, 1], group: [1, 3], foodType: "meat", toys: ["carcass", "shank"], food: 14, appeal: 10, price: 15300, moves: "land", color: "#8f8f91",
          sprite: { name: "inostrancevia", frame: [232, 120], frames: 16, anchor: [116, 109], scale: 0.5, cycle: 2.0,   // box: standing
                    idle: { frames: 16, s: 3.6 }, lie: { frames: 10, min: 5 }, rest: { frames: 16, s: 4.0 }, eat: { frames: 13, s: 2.4 },
                    attack: { frames: 14, s: 1.3 },
                    box: { east: [28, 36, 204, 110], west: [28, 36, 204, 110] } } },
  carc: { name: "Carcharodontosaurus", plush: "biter", size: 5, active: "day", drain: { enrich: 1.5 }, speed: 2, period: "Cretaceous", stars: 4.5, len: 12.5, danger: 5, biomes: ["desert", "grassland"], water: 0.05,
          body: [10, 2], group: [1, 2], foodType: "meat", toys: ["carcass", "scratcher"], food: 55, appeal: 23, price: 61200, moves: "land", color: "#5d636d",
          sprite: { name: "carcharodontosaurus", frame: [248, 112], frames: 16, anchor: [124, 100], cycle: 4.7,   // box: standing
                    idle: { frames: 16, s: 3.8 }, lie: { frames: 11, min: 7 }, rest: { frames: 16, s: 4.3 }, eat: { frames: 14, s: 2.6 },
                    attack: { frames: 12, s: 1.4 },
                    box: { east: [28, 38, 216, 101], west: [32, 38, 220, 101] } } },
  dryo: { name: "Dryosaurus", plush: "biter", herd: true, size: 2, active: "day", period: "Jurassic", stars: 1, len: 3, danger: 2, biomes: ["temperate", "grassland"], water: 0.05,
          body: [4, 1], group: [4, 12], foodType: "greens", toys: ["forage", "fruitice"], food: 6, appeal: 5, price: 4250, starter: true, moves: "land", color: "#3c5440",
          sprite: { name: "dryosaurus", frame: [216, 104], frames: 16, anchor: [108, 93], scale: 0.5, cycle: 1.7,   // box: standing
                    idle: { frames: 16, s: 3.8 }, lie: { frames: 12, min: 5 }, rest: { frames: 16, s: 4.0 }, eat: { frames: 16, s: 2.8 },
                    attack: { frames: 14, s: 1.3 },
                    box: { east: [28, 44, 188, 94], west: [28, 44, 188, 94] } } },
  velo: { name: "Velociraptor", plush: "biter", herd: true, size: 2, active: "day", speed: 1.5, drain: { enrich: 1.5 }, period: "Cretaceous", stars: 3, len: 2, danger: 3, biomes: ["desert", "grassland"], water: 0.05,
          body: [3, 1], group: [3, 8], foodType: "meat", toys: ["ball", "shank"], hunts: ["dryo"], food: 5, appeal: 12, price: 17000, moves: "land", color: "#48639b",
          sprite: { name: "velociraptor", frame: [192, 112], frames: 16, anchor: [96, 100], scale: 0.5, cycle: 1.7,   // box: standing
                    idle: { frames: 16, s: 3.4 }, lie: { frames: 12, min: 5 }, rest: { frames: 16, s: 3.6 }, eat: { frames: 16, s: 2.3 },
                    attack: { frames: 14, s: 1.3 },
                    box: { east: [36, 44, 156, 101], west: [36, 44, 156, 101] } } },
  igua: { name: "Iguanodon", plush: "biter", herd: true, size: 4, active: "day", period: "Cretaceous", stars: 3, len: 10, danger: 3, biomes: ["temperate", "grassland"], water: 0.05,
          body: [8, 2], group: [3, 8], foodType: "greens", toys: ["scratcher", "fruitice"], food: 26, appeal: 13, price: 23800, moves: "land", color: "#2c5a4a",
          sprite: { name: "iguanodon", frame: [200, 136], frames: 16, anchor: [100, 125], cycle: 3.6,   // box: standing
                    idle: { frames: 16, s: 4.2 }, lie: { frames: 9, min: 6 }, rest: { frames: 16, s: 4.4 }, eat: { frames: 16, s: 3.6 },
                    attack: { frames: 13, s: 1.9 },
                    box: { east: [20, 49, 180, 126], west: [20, 49, 180, 126] } } },
  mega: { name: "Megatherium", plush: "furry", size: 4, active: "day", period: "Quaternary", stars: 3, len: 6, danger: 3, biomes: ["grassland", "temperate"], water: 0.05,
          body: [7, 2], group: [1, 3], foodType: "greens", toys: ["scratcher", "melon"], food: 32, appeal: 15, price: 30600, moves: "land", color: "#8f4f3d",
          sprite: { name: "megatherium", frame: [208, 136], frames: 16, anchor: [104, 126], cycle: 3,   // box: standing
                    idle: { frames: 16, s: 4 }, lie: { frames: 12, min: 5 }, rest: { frames: 16, s: 4.6 }, eat: { frames: 16, s: 3 },
                    attack: { frames: 16, s: 1.8 },
                    box: { east: [44, 47, 164, 127], west: [44, 47, 164, 127] } } },
  arct: { name: "Arctodus", plush: "furry", wallows: true, size: 3, active: "day", period: "Quaternary", stars: 3, len: 3, danger: 4, biomes: ["grassland", "boreal"], comfort: [-10, 80], water: 0.05,
          body: [4, 1], group: [1, 2], foodType: "meat", toys: ["scratcher", "carcass", "shank"], food: 16, appeal: 14, price: 27200, moves: "land", color: "#8a5e4b",
          sprite: { name: "arctodus", frame: [200, 144], frames: 16, anchor: [100, 135], scale: 0.5, cycle: 2.2,   // box: standing
                    idle: { frames: 16, s: 3.8 }, lie: { frames: 12, min: 5 }, rest: { frames: 16, s: 4.4 }, eat: { frames: 16, s: 2.8 },
                    attack: { frames: 14, s: 1.5 },
                    box: { east: [28, 40, 172, 136], west: [28, 40, 172, 136] } } },
  eryo: { name: "Eryops", size: 2, active: "day", period: "Carboniferous", stars: 1, len: 2, danger: 2, biomes: ["wetland", "tropical"], water: 0.4, life: { land: 0.5, shallow: 0.35, deep: 0.15 }, weather: { rain: -1 },
          body: [4, 1], group: [1, 3], foodType: "fish", toys: ["jet", "fishice"], food: 7, appeal: 7, price: 7650, moves: "both", color: "#5a6c34",
          sprite: { name: "eryops", frame: [208, 96], frames: 16, anchor: [104, 85], scale: 0.5, cycle: 1.4, swim: { frames: 16, cycle: 1.8 }, float: { swim: 56, still: 57, rest: 75 },   // box: standing
                    idle: { frames: 16, s: 3.7 }, lie: { frames: 9, min: 4 }, rest: { frames: 16, s: 3.6 }, eat: { frames: 16, s: 2.4 }, attack: { frames: 11, s: 1.6 },
                    box: { east: [32, 36, 176, 86], west: [32, 36, 176, 86] } } },
  otod: { name: "Megalodon", size: 5, active: "day", rests: false, drain: { enrich: 1.5 }, period: "Neogene", stars: 4.5, len: 16, danger: 5, biomes: ["sea"], water: 0.9, waterKind: "deep",
          body: [10, 2], group: [1, 2], foodType: "fish", toys: ["fishice", "ball"], food: 50, appeal: 24, price: 66300, moves: "swim", sea: true, seas: ["modern"], scenery: ["nose"], cruise: true, color: "#3b424e", snatch: { scene: "chomp", mins: 14.8, down: 7.7, reach: 7.25, surge: 3.5, leaps: [4.25, 3, 2, 1.25], under: 1.9, open: 5, steps: [[2.3, 3, 1]] },
          sprite: { name: "megalodon", frame: [240, 128], frames: 16, anchor: [120, 112], cycle: 1.8,   // box: without the lunge
                    idle: { frames: 16, s: 4.0 }, eat: { frames: 16, s: 2.6 }, attack: { frames: 16, s: 1.6 },
                    box: { east: [20, 18, 216, 110], west: [24, 18, 220, 110] } } },
  tril: { name: "Trilobite", plush: "bug", legs: "many", herd: true, size: 1, active: "day", period: "Silurian", stars: 1, len: 0.06, danger: 1, biomes: ["sea"], water: 0.9, waterKind: "shallow",
          body: [1, 1], group: [4, 12], foodType: "greens", toys: ["jet"], food: 1, appeal: 6, price: 2150, moves: "swim", sea: true, seabed: true, seas: ["lime", "slime"], scenery: ["hide", "nose"], color: "#d8703a",
          sprite: { name: "trilobite", frame: [144, 64], frames: 16, anchor: [72, 56], scale: 0.25, cycle: 0.6,   // box: standing, with the feelers
                    idle: { frames: 16, s: 4.0 }, lie: { frames: 10, min: 4 }, rest: { frames: 16, s: 3.4 }, eat: { frames: 16, s: 3.0 },
                    attack: { frames: 16, s: 1.6 },
                    box: { east: [23, 28, 121, 57], west: [23, 28, 121, 57] } } },
  came: { name: "Cameroceras", size: 4, active: "day", rests: false, drain: { enrich: 1.5 }, period: "Ordovician", stars: 3, len: 5.7, danger: 4, biomes: ["sea"], water: 0.9, waterKind: "deep",
          body: [9, 2], group: [1, 2], foodType: "fish", toys: ["ball", "fishice"], food: 18, appeal: 14, price: 25500, moves: "swim", sea: true, backward: true, seas: ["lime", "dark"], scenery: ["nose"], cruise: true, color: "#24574f",
          sprite: { name: "cameroceras", frame: [240, 96], frames: 16, anchor: [120, 64], cycle: 2.2,   // box: without the lunge
                    idle: { frames: 16, s: 4.0 }, eat: { frames: 16, s: 3.0 }, attack: { frames: 16, s: 1.6 },
                    box: { east: [24, 30, 204, 66], west: [36, 30, 216, 66] } } },
  basi: { name: "Basilosaurus", size: 5, active: "day", drain: { enrich: 1.5 }, period: "Paleogene", stars: 4.5, len: 18, danger: 5, biomes: ["sea"], water: 0.9, waterKind: "deep",
          body: [11, 2], group: [1, 2], foodType: "fish", toys: ["ball", "jet"], food: 48, appeal: 23, price: 63750, moves: "swim", sea: true, seas: ["modern"], breathes: true, scenery: ["nose"], cruise: true, color: "#414e5d",
          sprite: { name: "basilosaurus", frame: [256, 112], frames: 16, anchor: [128, 84], cycle: 2.2,   // box: without the lunge
                    idle: { frames: 16, s: 4.4 }, lie: { frames: 17, min: 4 }, rest: { frames: 16, s: 5.0 }, eat: { frames: 16, s: 3.0 },
                    attack: { frames: 16, s: 1.8 },
                    box: { east: [15, 33, 238, 86], west: [18, 33, 241, 86] } } },
  ...ROSTER,
});
export const FOOD_TYPES = ["greens", "meat", "fish"];
export const DANGEROUS = 3;   // a pen holding an animal of this danger or more is fed through its chute, if it has one; without one a keeper walks in and takes their chances

// Buildings. w and h in tiles (sized against people, who are 28 px tall: a stand's eaves sit just over a head), facing south (a placed building turns: b.rot, grid.js). Feeders stand inside exhibits; everything else on park ground.
// People use a building only from the tiles in front of it; anySide: from any side (feeders and props).
// stars: the rating that opens it, for good. retired: can't be built any more, but old ones stand. fixed: can't be built or bulldozed. ask: bulldozing it asks first. menu: the build menu group (guest, staff, science, exhibits, plants: the prehistoric ones, modern: plants alive today, each with the `biome` whose tab it's under, rock).
// frames: the sprite is a strip of that many pictures side by side; the view picks one (feeders: what's in them and how full); high: how many pixels tall they are. feeds: animals eat from it, and it holds this many units of food. drinks: animals drink from it; it never runs dry.
// plant (rocks too): drawn at its own size, standing on its footprint's bottom edge and spilling past it; turning one flips it. gap: columns of it that stay open ground, for animals up to size ANIMAL.gapSize. anywhere: inside an exhibit or out.
// long (optional): its shadow drawn this many times longer (view/shadows.js).
// den: a shelter, for animals up to size class `size`, `holds` of them: they walk in at one end (east, or west turned) and are out of sight in there
// (dens.js). door: how far its inner edge is from that end, tiles. mask: a doorway that isn't a plain box,
// solid where one going in shows (tools/sprites/shelters.py). All shelters of a size do the same.
// back: rows at the back that its gaps don't go through. front: the part of its picture that stands in front of whoever is on it.
// open: its rows from the back, a dot for every tile an animal can stand on (gap is the same for whole columns). top: a rock to bask on, from this many tiles
// along it to that: a whole body has to fit between. row: the row it lies on, from the back (1 if left out). eases: the share of its boredom a lie there takes off, while it's new to it.
// floats: it lies in the water up to this row of its picture, and bobs. low: px its picture hangs below its footprint. fresh: not in a sea exhibit. river: only in a freshwater tank, which can't be filled with salt water while it's there.
// flat: it lies on the ground, so any size walks over it and it throws no shade. mud: a wallow, and from where to where along its picture's footprint it's wet, px. sinks: a shallow one, and the furthest down anyone goes in it, px (left out, as far as it wades). fits: as for enrich, below. lies: tiles of its middle that have to be in the mud; the rest can lie out over the rim (left out, all of it has to be in).
// enrich: an enrichment prop, played with by bored animals (inside an exhibit). fits: the species it's for (their fields: a range of numbers, or a list; left out, any).
// clip: what an animal playing with it looks like it's doing (its idle loop, left out). crumbs: colors of the bits it sends flying.
// toss: where they fly from: up, pixels over its foot (12), and mid, only its middle. hung: its picture in two, the frame and what swings from it below row from
// (parts: a strip, full, picked at and bare).
// climate: what it takes care of, "cold" or "hot", for animals within reach tiles in its pen, while it's on (b.on, climate.js); run: $ for a whole day on. off, spin: its picture off, and going round, n frames. bulb, hub: how far off the ground that is, px.
// bubbles: it lies on the bottom and bubbles stream from it, up pixels over its foot.
// glide: whoever's at it in the water glides in and out, bobbing, till its nose is past pixels beyond the middle (and down to up pixels over its foot).
// half: its picture once it's about half gone; its puddle grows and it drips as it melts.
// smashed: its picture once it's all gone; it bursts into bits of these colors (bursts) as it goes.
// heart: animals go for its middle, if there's room to.
// rubs: whoever plays with it rocks against it. tall: it fades while something is behind it, like a tree.
// still: it only has one side to show, so turning it does nothing.
// hangs: food hung on it, its type and how much: only those who eat that use it, and keepers bring more (bite: share of a day's food in a go, left out, PLAY.bite; whole: the first go takes it all; melts: it dwindles by the season). show: times as long that guests enjoy whoever had a go. rolls: it ends up somewhere else after a go (plain: its picture without its marks, which turn as it goes). water: "on" goes only on water, "any" on water or land (all of it on one or the other), "edge" on land or shallow water or half and half, "sea" only in a sea exhibit's water, where it stands on the bottom; left out, land.
// broad: as wide and as deep whichever way it faces, with the top of its roof over the ground behind. vendor: how many mind it while the park's open (looks only). windows: they each have their own, in px: how far apart, how wide, and from how far off the ground up to where. gate: people walk through it, by these of its columns: the first, and how many. share: how much hunger it takes off each of those they came with. goes: sells better near these.
// ride: they all go round together (rides.js): minutes a lap, a whole run, waiting for more riders and climbing on, then in px how far out the seats are, how
// flat the circle looks, its middle from the left and above the bottom edge (an operator's booth stands to the right of it), and the deck's rim.
// pits: whoever's turn it is goes in, to one of these spots: px from its top left corner, and the way they face. fun: what a turn is worth to them, and to each of those they came with.
// hand: what they walk off with, and its color (view/carry.js). drops: how easily a kid lets go of it.
// keep: what they carry or wear from then on (m.own, view/carry.js), one each. rain: only sells while it's coming down.
// sign: what it tells guests, "board" or "map" (signs.js). Nobody sets out for one, so what it `serves` is no need.
// posh: only guests this free with their money (SHOPS.free) want one. early: how much more they fancy it in the morning. card: its picture on menus. short: its name on a build card, if the whole one won't fit. serves: the guest need it answers; stay: minutes a guest spends there (default 4); lanes: how many it serves at once, the rest wait in line (shops.js); sale: its usual price; cost: what each one costs the park; fills: how much of the need it takes off (all of it if left out); gives: what else it does to them; warm: how much more it sells in the heat (below 0, in the cold), kids, adults: times as keen they are on it; treat: they buy it on impulse, and this many times as often. natural: drawn at its picture's own size, over the edges of its footprint. tip: its tooltip there. unique: one a park. lab: which lab it is (science.js). upkeep: paid every night. lit: its lights are on after dark.
export const BUILDINGS = {
  entrance: { name: "Entrance", lit: true, natural: true, still: true, sprite: "art/buildings/entrance.png", vendor: 2, windows: { apart: 78, w: 16, up: [14, 31] }, gate: [2, 3], w: 7, h: 2, price: 0, fixed: true, color: "#c9a16a" },
  shed:     { name: "Food Shed", lit: true, sprite: "art/buildings/shed.png", spriteBack: "art/buildings/shed-back.png", spriteSide: "art/buildings/shed-side.png",  w: 4, h: 3, broad: true, price: 2500, ask: true, menu: "staff", tip: "Keepers fetch food here. Restocked every night.", color: "#8a6a4a" },
  feeder:   { name: "Feeder", sprite: "art/buildings/feeder.png", spriteBack: "art/buildings/feeder.png", spriteSide: "art/buildings/feeder.png", frames: 7, high: 18, w: 1, h: 1, price: 300, inside: true, anySide: true, feeds: 120, menu: "exhibits", tip: "Goes inside an exhibit. Holds 120 food. Keepers fill it.", color: "#c2a35a" },
  fooddish: { name: "Food Dish", sprite: "art/buildings/feeder-dish.png", frames: 7, high: 15, still: true, w: 1, h: 1, price: 150, inside: true, anySide: true, feeds: 60, menu: "exhibits", tip: "Goes inside an exhibit. Holds 60 food, for small animals. Keepers fill it.", color: "#9c9587" },
  foodtrough: { name: "Long Trough", sprite: "art/buildings/feeder-trough.png", spriteBack: "art/buildings/feeder-trough.png", spriteSide: "art/buildings/feeder-trough-side.png", frames: 7, high: 19, w: 3, h: 1, price: 700, inside: true, anySide: true, feeds: 300, menu: "exhibits", tip: "Goes inside an exhibit. Holds 300 food, with room for a herd to eat side by side. Keepers fill it.", color: "#9c5a30" },
  foodrock: { name: "Boulder Feeder", sprite: "art/buildings/feeder-slab.png", frames: 7, high: 32, still: true, w: 2, h: 2, price: 1100, inside: true, anySide: true, feeds: 500, menu: "exhibits", tip: "Goes inside an exhibit. Holds 500 food, for the biggest eaters. Keepers fill it.", color: "#9c9587" },
  clam:     { name: "Clam Feeder", sprite: "art/buildings/feeder-clam.png", frames: 7, high: 26, still: true, w: 2, h: 1, price: 500, inside: true, anySide: true, feeds: 120, water: "on", menu: "exhibits", tip: "Stands on the bottom, in a pond or an aquatic exhibit. Keepers fill it, or aquarists in a tank.", color: "#f2bb8f" },
  waterdish: { name: "Water Dish", sprite: "art/buildings/water-dish.png", still: true, w: 1, h: 1, price: 150, inside: true, anySide: true, fresh: true, drinks: true, menu: "exhibits", tip: "Goes inside an exhibit. Animals drink from it, and it's always full.", color: "#4a98bc" },
  watertrough: { name: "Water Trough", sprite: "art/buildings/water-trough.png", spriteBack: "art/buildings/water-trough.png", spriteSide: "art/buildings/water-trough-side.png", w: 3, h: 1, price: 400, inside: true, anySide: true, fresh: true, drinks: true, menu: "exhibits", tip: "Goes inside an exhibit. Room for a herd to drink side by side, and it's always full.", color: "#4a98bc" },
  filter:   { name: "Water Filter", sprite: "art/buildings/filter.png", spriteBack: "art/buildings/filter-back.png", spriteSide: "art/buildings/filter-side.png", views: { side: { sprite: "art/buildings/filter-side.png", pane: [5, 12, 8, 23], pipe: { up: 14, deep: 9 } }, back: { sprite: "art/buildings/filter-back.png", pane: null } }, w: 2, h: 2, price: 800, upkeep: 20, anySide: true, cleans: 30, against: "tank", pane: [12, 13, 22, 23], pipe: { x: 29, hi: 8, lo: 19, up: 26, deep: 9 }, menu: "exhibits", tip: "Cleans a tank. Goes outside, against its wall. Mechanics unclog it.", color: "#8fa3ad" },
  sandfilter: { name: "Sand Filter", sprite: "art/buildings/sandfilter.png", spriteBack: "art/buildings/sandfilter-back.png", spriteSide: "art/buildings/sandfilter-side.png", views: { side: { sprite: "art/buildings/sandfilter-side.png", pane: [0, 29, 3, 48], pipe: { up: 13, deep: 8 } }, back: { sprite: "art/buildings/sandfilter-back.png", pane: null } }, w: 4, h: 2, price: 1800, upkeep: 45, anySide: true, cleans: 75, against: "tank", pane: [22, 17, 37, 33], pipe: { x: 58, hi: 14, lo: 31, up: 48, deep: 8 }, menu: "exhibits", tip: "Cleans a medium tank by itself. Goes outside, against its wall. Mechanics unclog it.", color: "#8fa3ad" },
  pumphouse: { name: "Pump House", sprite: "art/buildings/pumphouse.png", spriteBack: "art/buildings/pumphouse-back.png", spriteSide: "art/buildings/pumphouse-side.png", views: { side: { sprite: "art/buildings/pumphouse-side.png", pane: [0, 71, 4, 97], pipe: { up: 23, deep: 8 } }, back: { sprite: "art/buildings/pumphouse-back.png", pane: null } }, w: 6, h: 3, price: 4000, upkeep: 100, anySide: true, cleans: 180, clogs: 0.7, against: "tank", pane: [53, 46, 72, 64], pipe: { x: 92, hi: 50, lo: 64, up: 85, deep: 15, from: 23 }, menu: "exhibits", tip: "Cleans a giant tank, and clogs slower. Goes outside, against its wall. Mechanics unclog it.", color: "#8fa3ad" },
  dronedock: { name: "Drone Dock", sprite: "art/buildings/dronedock.png", card: "art/buildings/dronedock-card.png", still: true, w: 2, h: 2, price: 900, upkeep: 25, anySide: true, drone: true, against: "pen", menu: "exhibits", tip: "Its drone cleans up the exhibit beside it, whatever lives there. Goes outside, against the fence. Needs power.", color: "#8fa3ad" },
  heatlamp: { name: "Heat Lamp", sprite: "art/buildings/heatlamp.png", off: "art/buildings/heatlamp-off.png", natural: true, still: true, tall: true, climate: "cold", reach: 4, run: 40, bulb: 59, w: 2, h: 1, price: 600, inside: true, anySide: true, menu: "climate", tip: "Keeps animals near it warm. Comes on when one is cold. Needs power.", color: "#8a4a2a" },
  mistfan:  { name: "Misting Fan", sprite: "art/buildings/mistfan.png", spin: { sprite: "art/buildings/mistfan-spin.png", n: 4 }, natural: true, still: true, tall: true, climate: "hot", reach: 4, run: 40, hub: 50, w: 2, h: 1, price: 600, inside: true, anySide: true, menu: "climate", tip: "Keeps animals near it cool. Comes on when one is hot. Needs power.", color: "#7a9ab0" },
  log:      { name: "Enrichment Log", sprite: "art/buildings/log.png", spriteBack: "art/buildings/log.png", spriteSide: "art/buildings/log-side.png", w: 2, h: 1, price: 200, inside: true, anySide: true, enrich: 1, menu: "enrich", tip: "Goes inside an exhibit. Animals play with it when they're bored.", color: "#7a5a3a" },
  forage:   { name: "Forage Box", sprite: "art/buildings/forage.png", spriteBack: "art/buildings/forage.png", spriteSide: "art/buildings/forage-side.png", natural: true, clip: "eat", crumbs: ["#4a2a1c", "#6b3d26", "#6b3d26", "#d8731c", "#cf4224", "#f0ad36"], w: 5, h: 1, price: 150, inside: true, anySide: true, enrich: 1, fits: { size: [1, 3] }, menu: "enrich", tip: "Soil and leaves with snacks buried in them. For animals up to medium size.", color: "#8a6238" },
  scratcher: { name: "Scratching Post", sprite: "art/buildings/scratcher.png", still: true, tall: true, rubs: true, crumbs: ["#5a2414", "#8e421c", "#b85a24", "#ffc15e"], toss: { up: 24 }, w: 2, h: 1, price: 350, inside: true, anySide: true, enrich: 1, menu: "enrich", tip: "A rough trunk to rub up against. Big plant eaters love it.", color: "#a07a4a" },
  ball:     { name: "Giant Ball", sprite: "art/buildings/ball.png", plain: "art/buildings/ball-plain.png", spriteBack: "art/buildings/ball.png", spriteSide: "art/buildings/ball.png", w: 2, h: 2, price: 450, inside: true, anySide: true, enrich: 1, water: "any", rolls: true, menu: "enrich", tip: "Rolls about the pen. Goes on land or in water, where it floats.", color: "#c8452f" },
  carcass:  { name: "Carcass Hang", sprite: "art/buildings/carcass.png", spriteBack: "art/buildings/carcass.png", spriteSide: "art/buildings/carcass-side.png", natural: true, hung: { frame: "art/buildings/carcass-frame.png", parts: "art/buildings/carcass-hung.png", from: 14, end: "art/buildings/carcass-frame-side.png", back: 24 }, tall: true, clip: "attack", crumbs: ["#7a1016", "#b01c22", "#d8402f", "#f0c89a"], toss: { up: 24, mid: true }, heart: true, w: 4, h: 1, price: 600, inside: true, anySide: true, enrich: 1, hangs: { type: "meat", n: 40 }, menu: "enrich", tip: "For meat eaters. Keepers hang up more from the food shed.", color: "#8e3a34" },
  fruitice: { name: "Frozen Fruit", sprite: "art/buildings/fruitice.png", half: "art/buildings/fruitice-half.png", crumbs: ["#ffffff", "#d3f0ff", "#8fcdf6"], toss: { up: 14 }, still: true, clip: "eat", w: 2, h: 1, price: 250, inside: true, anySide: true, enrich: 1, hangs: { type: "greens", n: 16, bite: 0.08, melts: true }, menu: "enrich", tip: "For plant eaters. Melts, fastest in summer. Keepers bring another.", color: "#a8d4c4" },
  shank:    { name: "Frozen Shank", sprite: "art/buildings/shank.png", half: "art/buildings/shank-half.png", crumbs: ["#ffffff", "#d3f0ff", "#8fcdf6", "#d42f42"], toss: { up: 14 }, still: true, clip: "eat", w: 2, h: 1, price: 300, inside: true, anySide: true, enrich: 1, hangs: { type: "meat", n: 16, bite: 0.08, melts: true }, menu: "enrich", tip: "For meat eaters. Melts, fastest in summer. Keepers bring another.", color: "#d49aa0" },
  fishice:  { name: "Frozen Fish", sprite: "art/buildings/fishice.png", half: "art/buildings/fishice-half.png", crumbs: ["#ffffff", "#d3f0ff", "#8fcdf6", "#c3ccd8"], toss: { up: 14 }, glide: { past: -5, up: 15 }, still: true, clip: "eat", w: 2, h: 1, price: 300, inside: true, anySide: true, enrich: 1, water: "on", hangs: { type: "fish", n: 16, bite: 0.08, melts: true }, menu: "enrich", tip: "Floats in water, for fish eaters. Melts, fastest in summer. Keepers bring another.", color: "#a4c8e8" },
  melon:    { name: "Whole Melon", sprite: "art/buildings/melon.png", smashed: "art/buildings/melon-smashed.png", crumbs: ["#6fa516", "#1f4020", "#96c41e"], toss: { up: 14 }, bursts: ["#fa3c28", "#fa3c28", "#c81616", "#ff6a55", "#f2e08c", "#6fa516", "#1f4020", "#2b1412"], still: true, clip: "attack", w: 2, h: 1, price: 100, inside: true, anySide: true, enrich: 1, show: 2, hangs: { type: "greens", n: 6, whole: true }, menu: "enrich", tip: "For plant eaters. Smashed in one go, and guests love it. Keepers bring another.", color: "#4f8f3a" },
  jet:      { name: "Bubble Jet", airs: 90, sprite: "art/buildings/jet.png", still: true, bubbles: { up: 17 }, glide: { past: 8 }, heart: true, w: 3, h: 1, price: 500, inside: true, anySide: true, enrich: 1, water: "on", fits: { moves: ["swim", "both"] }, menu: "enrich", tip: "Goes in water. For animals that swim.", color: "#6fc0d8" },
  shelter_timber_s: { name: "Night Box", sprite: "art/buildings/shelter-timber-s.png", plant: true, w: 7, h: 2, den: { size: 2, holds: 4, door: 1.81, mask: "art/buildings/shelter-timber-s-door.png" }, views: { side: { w: 4, h: 7, sprite: "art/buildings/shelter-timber-s-side.png", ramp: "art/buildings/shelter-timber-s-side-ramp.png", wall: 50, den: { door: 0, up: 1, mask: null } } }, price: 500, inside: true, anySide: true, menu: "shelter", tip: "Cedar boards under a sloping metal roof. Holds four small animals.", color: "#b5622b" },
  shelter_timber_m: { name: "Stable", sprite: "art/buildings/shelter-timber-m.png", plant: true, w: 14, h: 3, den: { size: 4, holds: 6, door: 3.94, mask: "art/buildings/shelter-timber-m-door.png" }, views: { side: { w: 8, h: 14, sprite: "art/buildings/shelter-timber-m-side.png", ramp: "art/buildings/shelter-timber-m-side-ramp.png", wall: 110, den: { door: 0, up: 1, mask: null } } }, price: 1500, inside: true, anySide: true, menu: "shelter", tip: "Dark boards, green shingles and a sliding door. Holds six animals, up to large ones.", color: "#4f6f45" },
  shelter_timber_l: { name: "Great Barn", sprite: "art/buildings/shelter-timber-l.png", plant: true, w: 18, h: 3, den: { size: 5, holds: 8, door: 4.94, mask: "art/buildings/shelter-timber-l-door.png" }, views: { side: { w: 10, h: 18, sprite: "art/buildings/shelter-timber-l-side.png", ramp: "art/buildings/shelter-timber-l-side-ramp.png", wall: 110, den: { door: 0, up: 2, mask: null } } }, price: 3800, inside: true, anySide: true, menu: "shelter", tip: "Green shingles on heavy log posts. Holds eight animals of any size.", color: "#4f6f45" },
  shelter_rock_s: { name: "Stone Hut", sprite: "art/buildings/shelter-rock-s.png", plant: true, w: 7, h: 2, den: { size: 2, holds: 4, door: 2.19, mask: "art/buildings/shelter-rock-s-door.png" }, views: { side: { w: 4, h: 7, sprite: "art/buildings/shelter-rock-s-side.png", ramp: "art/buildings/shelter-rock-s-side-ramp.png", wall: 53, den: { door: 0, up: 1, mask: null } } }, price: 500, inside: true, anySide: true, menu: "shelter", tip: "Stone blocks under a thick timber roof. Holds four small animals.", color: "#a79c84" },
  shelter_rock_m: { name: "Rock Den", sprite: "art/buildings/shelter-rock-m.png", plant: true, w: 14, h: 3, den: { size: 4, holds: 6, door: 4.5, mask: "art/buildings/shelter-rock-m-door.png" }, views: { side: { w: 8, h: 14, sprite: "art/buildings/shelter-rock-m-side.png", ramp: "art/buildings/shelter-rock-m-side-ramp.png", wall: 100, ledges: true, den: { door: 0, up: 1, mask: null } } }, price: 1500, inside: true, anySide: true, menu: "shelter", tip: "Sculpted rock with a cave mouth. Holds six animals, up to large ones.", color: "#a79c84" },
  shelter_rock_l: { name: "Snow Cave", sprite: "art/buildings/shelter-rock-l.png", plant: true, w: 18, h: 3, den: { size: 5, holds: 8, door: 5, mask: "art/buildings/shelter-rock-l-door.png" }, views: { side: { w: 10, h: 18, sprite: "art/buildings/shelter-rock-l-side.png", ramp: "art/buildings/shelter-rock-l-side-ramp.png", den: { door: 0, up: 2, mask: null } } }, price: 3800, inside: true, anySide: true, menu: "shelter", tip: "Sculpted rock under snow and icicles. Holds eight animals of any size.", color: "#6f8499" },
  shelter_thatch_s: { name: "Planted Den", sprite: "art/buildings/shelter-thatch-s.png", plant: true, w: 8, h: 2, den: { size: 2, holds: 4, door: 2.38, mask: "art/buildings/shelter-thatch-s-door.png" }, views: { side: { w: 5, h: 8, sprite: "art/buildings/shelter-thatch-s-side.png", ramp: "art/buildings/shelter-thatch-s-side-ramp.png", wall: 27, den: { door: 0, up: 1, mask: null } } }, price: 500, inside: true, anySide: true, menu: "shelter", tip: "Concrete under a bank of grass. Holds four small animals.", color: "#6b8f26" },
  shelter_thatch_m: { name: "Night House", sprite: "art/buildings/shelter-thatch-m.png", plant: true, w: 14, h: 3, den: { size: 4, holds: 6, door: 4.25, mask: "art/buildings/shelter-thatch-m-door.png" }, views: { side: { w: 8, h: 14, sprite: "art/buildings/shelter-thatch-m-side.png", ramp: "art/buildings/shelter-thatch-m-side-ramp.png", wall: 126, den: { door: 0, up: 1, mask: null } } }, price: 1500, inside: true, anySide: true, menu: "shelter", tip: "Concrete, timber slats and a steel doorway. Holds six animals, up to large ones.", color: "#aca4a2" },
  shelter_thatch_l: { name: "Elephant House", sprite: "art/buildings/shelter-thatch-l.png", plant: true, w: 18, h: 3, den: { size: 5, holds: 8, door: 4.88, mask: "art/buildings/shelter-thatch-l-door.png" }, views: { side: { w: 10, h: 18, sprite: "art/buildings/shelter-thatch-l-side.png", ramp: "art/buildings/shelter-thatch-l-side-ramp.png", wall: 121, den: { door: 0, up: 2, mask: null } } }, price: 3800, inside: true, anySide: true, menu: "shelter", tip: "A curved timber roof over big stone blocks. Holds eight animals of any size.", color: "#bf6a2c" },
  research: { name: "Research Lab", lit: true, w: 7, h: 5, price: 9000, unique: true, retired: true, sprite: "art/buildings/research.png", spriteBack: "art/buildings/research-back.png", spriteSide: "art/buildings/research-side.png", lab: "research", ask: true, tip: "Research needs no lab now.", color: "#5a4a8c" },
  timetravel: { name: "Time Travel Lab", lit: true, w: 7, h: 5, price: 8000, upkeep: 80, unique: true, sprite: "art/buildings/timetravel.png", spriteBack: "art/buildings/timetravel-back.png", spriteSide: "art/buildings/timetravel-side.png", lab: "timetravel", ask: true, menu: "science", tip: "Drones scout fossil sites and bring back genomes. Comes with one drone.", color: "#2f7a7e" },
  genetics: { name: "Genetics Lab", lit: true, w: 7, h: 5, price: 4000, upkeep: 60, unique: true, sprite: "art/buildings/genetics.png", spriteBack: "art/buildings/genetics-back.png", spriteSide: "art/buildings/genetics-side.png", lab: "genetics", ask: true, menu: "science", tip: "Geneticists clone animals with a complete genome.", color: "#8e3a46" },
  // The concession stands (tools/sprites/stands.py), three guests at a time.
  ...Object.fromEntries([
    ["burger", "Burger Stand", { hand: ["burger"], price: 1500, serves: "hunger", sale: 12, cost: 4, stay: 2.4, gives: { thirst: 15 }, tip: "A big meal, but a slower line. Put it beside a path." }],
    ["pizza", "Pizza Stand", { hand: ["slice"], price: 1600, serves: "hunger", fills: 80, share: 40, sale: 10, cost: 3, stay: 2, gives: { thirst: 10 }, tip: "Whoever they came with gets a slice too. Put it beside a path." }],
    ["taco", "Taco Stand", { hand: ["taco"], price: 1500, serves: "hunger", fills: 85, sale: 9, cost: 3, stay: 1.2, gives: { thirst: 10 }, tip: "A good meal and a quick line. Put it beside a path." }],
    ["fries", "Fry Stand", { hand: ["fries"], price: 1100, serves: "hunger", fills: 40, sale: 5, cost: 1, stay: 1.2, gives: { thirst: 25 }, treat: 1.2, goes: ["burger", "hotdog"], tip: "Sells best near burgers and hot dogs. Makes guests thirsty. Put it beside a path." }],
    ["smoothie", "Smoothie Stand", { hand: ["cup", "#f0689c"], price: 1400, serves: "thirst", fills: 80, sale: 8, cost: 3, stay: 1.75, gives: { hunger: -25 }, warm: 0.5, posh: 1.5, tip: "Takes the edge off hunger too. Only the bigger spenders want one. Put it beside a path." }],
    ["coffee", "Coffee Stand", { hand: ["mug", "#7a4a2c"], price: 1200, serves: "thirst", fills: 50, sale: 5, cost: 1, stay: 1.5, gives: { tired: -40 }, warm: -0.5, early: 0.8, kids: 0, treat: 1.2, tip: "For grown-ups, on mornings and cold days. Perks up the tired. Put it beside a path." }],
    ["plush", "Plushie Stand", { price: 2000, serves: "gift", keep: "plush", sale: 18, cost: 6, stay: 1.75, kids: 1.5, tip: "Guests take home the animal they liked best. Put it near a favorite, beside a path." }],
    ["hats", "Hat Stand", { price: 1700, serves: "gift", keep: "hat", sale: 14, cost: 4, stay: 1.75, warm: 0.6, kids: 1.2, tip: "Guests wear them round the park. Sells on warm days. Put it beside a path." }],
  ].map(([id, name, d]) => [id, { name, lit: true, natural: true, vendor: 2, w: 4, h: 3, broad: true, sprite: `art/buildings/stand-${id}.png`, card: `art/buildings/stand-${id}-card.png`, spriteBack: `art/buildings/stand-${id}-back.png`, spriteSide: `art/buildings/stand-${id}-side.png`, lanes: 3, upkeep: 30, menu: "shop", color: "#c96b27", ...d }])),
  restroom: { name: "Restroom", lit: true, sprite: "art/buildings/restroom.png", spriteBack: "art/buildings/restroom-back.png", spriteSide: "art/buildings/restroom-side.png", natural: true, doors: [-0.62, 0.62], w: 4, h: 3, broad: true, price: 1200, serves: "bladder", soils: true, lanes: 4, stay: 4, sale: 0, cost: 1, upkeep: 15, menu: "guest", tip: "Guests relieve themselves here. Put it beside a path.", color: "#6f8fa8" },
  carousel: { name: "Dino Carousel", short: "Carousel", sprite: "art/buildings/carousel.png", spriteBack: "art/buildings/carousel-back.png", spriteSide: "art/buildings/carousel-side.png", broad: true, natural: true, lit: true, w: 9, h: 3, price: 6500, serves: "ride", keep: "rode", ride: { lap: 15, run: 30, gather: 6, climb: 4, orbit: 40, tilt: 0.34, mid: 56, up: 28, rim: 55, booth: [0, 26, 28, 26] }, lanes: 6, stay: 38, sale: 6, cost: 1, fun: [5, 1], kids: 1.4, upkeep: 40, menu: "guest", tip: "Six at a time ride the dinosaurs, kids and grown-ups. Put it beside a path.", color: "#5e763b" },
  // Attractions with keen: once a visit each, the share of [kids, grown-ups] who want a go. spots: where they stand, as pits, but just looking.
  // loop: a part of its picture that moves: where in it, a frame's size, how many, in rows of cols. round: a round one, how far its foot reaches across and back, px (its shadow), and wall: how high it stands, px. views: what else changes with its front to the left (side) or away from us (back); to the right is the side one mirrored (posed, grid.js). sees: tiles away a pen can be and still be seen from the top. rests: tiredness it takes off whoever waits below. lookout: where whoever has gone up stands in its picture, and which way they look; front is the picture of what's nearer than them.
  touchpool: { name: "Ediacaran Touch Pool", short: "Touch Pool", sprite: "art/buildings/touchpool.png", spriteBack: "art/buildings/touchpool-back.png", spriteSide: "art/buildings/touchpool-side.png", loop: { sprite: "art/buildings/touchpool-water.png", at: [15, 41], frame: [50, 33], n: 48, cols: 8, fps: 8 }, round: [31, 23], wall: 13, natural: true, w: 5, h: 5, price: 3000, serves: "touch", keep: "touched", keen: [1, 0.4], spots: [[27, 82, [0, -1]], [53, 82, [0, -1]], [1, 58, [1, 0]], [79, 58, [-1, 0]], [12, 26, [0, 1]], [68, 26, [0, 1]]], views: { side: { loop: { sprite: "art/buildings/touchpool-water-side.png", at: [15, 41], frame: [50, 33], n: 48, cols: 8, fps: 8 }, spots: [[27, 82, [0, -1]], [53, 82, [0, -1]], [2, 67, [1, 0]], [0, 47, [1, 0]], [12, 26, [0, 1]], [66, 24, [0, 1]]] },
    back: { loop: { sprite: "art/buildings/touchpool-water-back.png", at: [15, 41], frame: [50, 29], n: 48, cols: 8, fps: 8 }, spots: [[27, 17, [0, 1]], [53, 17, [0, 1]], [1, 50, [1, 0]], [79, 50, [-1, 0]], [10, 77, [0, -1]], [69, 77, [0, -1]]] } }, lanes: 6, stay: 12, sale: 5, cost: 1, fun: [4, 2], kids: 1.5, upkeep: 30, menu: "guest", tip: "Guests reach in and touch the oldest animals there are. Put it beside a path.", color: "#3f7f86" },
  // gear: the parts that move (view/playground.js), px: each swing's middle and the spot it's for, the bar and the seats' rows; the seesaw's middle and half its length, and its ends.
  // laps: round the slide about every `long` minutes, by way of these: x, y, its share of the time to the next, and how. A spot's fourth: sit, dig or slide. hid: walking behind the slide (gear.hide). gear.end: seen from its end; each swing's bar and seat are its own.
  playground: { name: "Playground", sprite: "art/buildings/playground.png", spriteBack: "art/buildings/playground-back.png", spriteSide: "art/buildings/playground-side.png", front: "art/buildings/playground-front.png", natural: true, w: 6, h: 6, price: 1800, serves: "play", keep: "played", keen: [1, 0], spots: [[7, 54, [1, 0], "slide"], [70, 29, [0, 1], "sit"], [82, 29, [0, 1], "sit"], [12, 79, [1, 0], "sit"], [38, 79, [-1, 0], "sit"], [64, 85, [1, 0], "dig"]], gear: { swings: [[70, 1], [82, 2]], bar: -11, seat: 20, seesaw: [25, 73, 20], ends: [[12, 3], [38, 4]], chute: "art/buildings/playground-chute.png" }, laps: { long: 9, way: [[7, 54, 3, "up"], [21, 21, 1.2, "walk"], [35, 21, 0.8, "sit"], [38, 26, 1.1, "slide"], [58, 53, 0.5, "slide"], [62, 61, 3.6, "walk"], [7, 61, 0.6, "walk"], [7, 54]] }, views: {
    side: { front: "art/buildings/playground-front-side.png", spots: [[36, 42, [1, 0], "slide"], [76, 58, [-1, 0], "sit"], [76, 77, [-1, 0], "sit"], [20, 16, [0, 1], "sit"], [20, 44, [0, -1], "sit"], [31, 85, [-1, 0], "dig"]], gear: { end: true, swings: [[76, 1, 13, 49], [76, 2, 32, 68]], seesaw: [20, 24, 14], ends: [[10, 3], [38, 4]], hide: "art/buildings/playground-dino.png" }, laps: { long: 9, way: [[36, 42, 1, "hid"], [50, 42, 2.4, "hid"], [50, 12, 0.6, "walk"], [50, 18, 0.8, "sit"], [50, 24, 1.6, "slide"], [50, 68, 1.6, "walk"], [36, 60, 1.8, "walk"], [36, 42]] } },
    back: { front: "art/buildings/playground-front-back.png", frontAt: 31, spots: [[88, 80, [-1, 0], "slide"], [25, 67, [0, -1], "sit"], [13, 67, [0, -1], "sit"], [83, 19, [-1, 0], "sit"], [57, 19, [1, 0], "sit"], [31, 27, [-1, 0], "dig"]], gear: { swings: [[25, 1], [13, 2]], bar: 35, seat: 58, seesaw: [70, 13, 20], ends: [[83, 3], [57, 4]], chute: "art/buildings/playground-chute-back.png" }, laps: { long: 9, way: [[88, 80, 3, "up"], [74, 47, 1.2, "walk"], [60, 47, 0.8, "sit"], [57, 52, 1.1, "slide"], [37, 79, 0.5, "slide"], [33, 87, 3.6, "walk"], [88, 87, 0.6, "walk"], [88, 80]] } } }, rests: 30, lanes: 6, stay: 20, sale: 0, cost: 0, fun: [5, 0], adults: 0, upkeep: 10, menu: "guest", tip: "Kids play while the grown-ups get their breath back. Free. Put it beside a path.", color: "#c9a96a" },
  tower:    { name: "Observation Tower", short: "Tower", sprite: "art/buildings/tower.png", spriteBack: "art/buildings/tower-back.png", spriteSide: "art/buildings/tower-side.png", tall: true, lookout: { front: "art/buildings/tower-front.png", at: [[13, 68, [-1, 0]], [27, 68, [0, 1]], [48, 68, [0, 1]], [62, 68, [1, 0]]] }, broad: true, natural: true, w: 4, h: 3, price: 5000, serves: "view", keep: "climbed", keen: [1, 0.6], doors: [0], sees: 14, lanes: 4, stay: 10, sale: 6, cost: 1, fun: [2, 2], upkeep: 35, menu: "guest", tip: "Guests see every exhibit around it from the top. Build it among your best pens. Put it beside a path.", color: "#8a6a4a" },
  dig:      { name: "Fossil Dig", sprite: "art/buildings/dig.png", spriteBack: "art/buildings/dig-back.png", spriteSide: "art/buildings/dig-side.png", natural: true, w: 5, h: 5, price: 2400, serves: "dig", keep: "fossil", pits: [[13, 42, 1], [15, 61, 1], [32, 61, 1], [49, 61, -1], [66, 61, -1], [67, 42, -1]], views: { side: { pits: [[34, 20, 1], [18, 23, 1], [18, 37, 1], [18, 51, 1], [18, 66, 1], [38, 66, 1]] }, back: { front: "art/buildings/dig-front.png", pits: [[66, 40, -1], [66, 21, -1], [49, 21, -1], [32, 21, 1], [15, 21, 1], [14, 42, 1]] } }, lanes: 6, stay: 10, sale: 4, cost: 1, fun: [4, 2], kids: 2, adults: 0, upkeep: 25, menu: "guest", tip: "Kids dig up a fossil and take it with them while the rest of the family looks on. Put it beside a path.", color: "#d3b070" },
  bench:    { name: "Bench", sprite: "art/buildings/bench.png", spriteBack: "art/buildings/bench-back.png", spriteSide: "art/buildings/bench-side.png", natural: true, onPath: true, seats: 2, w: 2, h: 1, price: 150, serves: "tired", stay: 14, sale: 0, cost: 0, menu: "guest", tip: "Tired guests sit here. Put it on a path or beside one.", color: "#9a7448" },
  bin:      { name: "Trash Bin", sprite: "art/buildings/bin.png", spriteBack: "art/buildings/bin-plain.png", spriteSide: "art/buildings/bin-plain.png", natural: true, onPath: true, w: 1, h: 1, price: 80, serves: "litter", holds: 40, stay: 1, sale: 0, cost: 0, menu: "guest", tip: "Guests bin their rubbish. Without one it ends up on the path. Put it on a path or beside one.", color: "#5f6b66" },
  infoboard: { name: "Information Board", short: "Info Board", sprite: "art/buildings/infoboard.png", spriteBack: "art/buildings/infoboard-back.png", spriteSide: "art/buildings/infoboard-side.png", natural: true, onPath: true, sign: "board", w: 1, h: 1, price: 120, serves: "learn", sale: 0, cost: 0, menu: "guest", tip: "Guests learn more at the exhibits beside it. Put it on a path or beside one.", color: "#9a7448" },
  parkmap:  { name: "Park Map", sprite: "art/buildings/parkmap.png", spriteBack: "art/buildings/parkmap-back.png", spriteSide: "art/buildings/parkmap-side.png", natural: true, onPath: true, sign: "map", w: 2, h: 1, price: 200, serves: "way", sale: 0, cost: 0, menu: "guest", tip: "Guests who pass it waste fewer steps for a while. Put it on a path or beside one.", color: "#9a7448" },
  // The food carts (tools/sprites/carts.py), one guest at a time.
  ...Object.fromEntries([
    ["hotdog", "Hot Dog Cart", "hotdog", { hand: ["hotdog"], price: 700, serves: "hunger", fills: 60, sale: 7, cost: 3, gives: { thirst: 15 }, tip: "A quick bite. Put it beside a path." }],
    ["popcorn", "Popcorn Cart", "popcorn", { hand: ["popcorn"], price: 600, serves: "hunger", fills: 30, sale: 6, cost: 2, gives: { thirst: 30 }, treat: 1.5, tip: "Guests grab it on the way past. Makes them thirsty. Put it beside a path." }],
    ["candy", "Cotton Candy Cart", "candy", { hand: ["floss"], drops: 0.5, price: 600, serves: "hunger", fills: 15, short: "Cotton Candy", sale: 5, cost: 1, kids: 2.5, adults: 0.6, treat: 1.5, tip: "Kids love it. Hardly fills anyone up. Put it beside a path." }],
    ["icecream", "Ice Cream Cart", "icecream", { hand: ["cone"], drops: 1, price: 650, serves: "hunger", fills: 30, sale: 6, cost: 2, warm: 0.9, kids: 1.4, treat: 1.3, tip: "Sells on warm days. Put it beside a path." }],
    ["soda", "Soda Cart", "soda", { hand: ["cup", "#3f7fc4"], price: 600, serves: "thirst", fills: 80, sale: 4, cost: 1, warm: 0.2, tip: "An everyday drink. Put it beside a path." }],
    ["bottled", "Water Cart", "water", { hand: ["bottle"], price: 450, serves: "thirst", fills: 100, sale: 2, cost: 1, warm: 0.3, tip: "Cheap, and anyone will have one. Put it beside a path." }],
    ["lemonade", "Lemonade Cart", "lemonade", { hand: ["cup", "#f8d440"], price: 600, serves: "thirst", fills: 80, sale: 5, cost: 2, warm: 0.8, tip: "Sells on warm days. Put it beside a path." }],
    ["slush", "Slushie Cart", "slush", { hand: ["cup", "#9c74e0"], price: 650, serves: "thirst", fills: 70, sale: 6, cost: 2, warm: 1, kids: 1.4, treat: 1.3, tip: "Sells on hot days. Kids love it. Put it beside a path." }],
    ["cocoa", "Hot Cocoa Cart", "cocoa", { hand: ["mug", "#d8402f"], price: 600, serves: "thirst", fills: 70, sale: 5, cost: 2, warm: -1, kids: 1.2, treat: 1.3, tip: "Sells when it's cold. Put it beside a path." }],
    ["balloons", "Balloon Cart", "balloon", { price: 600, serves: "whim", keep: "balloon", sale: 6, cost: 1, kids: 1.2, adults: 0.1, tip: "Kids want one the moment they see it. Put it beside a path." }],
    ["umbrellas", "Umbrella Cart", "umbrella", { price: 650, serves: "wet", keep: "umbrella", rain: true, sale: 10, cost: 3, stay: 0.6, tip: "Nobody needs one until it rains. Then everybody does. Put it beside a path." }],
  ].map(([id, name, art, d]) => [id, { name, lit: true, natural: true, onPath: true, vendor: 1, w: 2, h: 2, sprite: `art/buildings/cart-${art}.png`, card: `art/buildings/cart-${art}-card.png`, spriteBack: `art/buildings/cart-${art}-back.png`, spriteSide: `art/buildings/cart-${art}-side.png`, lanes: 1, stay: 0.9, upkeep: 10, menu: "shop", color: "#c96b27", ...d }])),
  horsetail: { name: "Horsetails", sprite: "art/plants/horsetail.png", plant: true, w: 2, h: 1, price: 60, anywhere: true, anySide: true, menu: "plants", period: "Carboniferous", biome: "wetland", tip: "A thick clump, taller than a person.", color: "#4f8f3a" },
  cycad:     { name: "Cycad", sprite: "art/plants/cycad.png", plant: true, w: 1, h: 1, price: 90, anywhere: true, anySide: true, menu: "plants", period: "Jurassic", biome: "tropical", tip: "Squat, with stiff fronds and an orange cone.", color: "#3f7f45" },
  treefern:  { name: "Tree Fern", sprite: "art/plants/treefern.png", plant: true, shade: true, w: 1, h: 1, price: 150, anywhere: true, anySide: true, menu: "plants", period: "Jurassic", biome: "tropical", tip: "A shaggy trunk under a wide green crown.", color: "#4a9a3a" },
  puzzle:    { name: "Monkey Puzzle", sprite: "art/plants/puzzle.png", plant: true, shade: true, w: 1, h: 1, price: 200, anywhere: true, anySide: true, menu: "plants", period: "Jurassic", biome: "temperate", tip: "A tall, spiky conifer.", color: "#2f5a3a" },
  scaletree: { name: "Scale Tree", sprite: "art/plants/scaletree.png", plant: true, shade: true, w: 2, h: 1, price: 350, anywhere: true, anySide: true, menu: "plants", period: "Carboniferous", biome: "wetland", tip: "A giant from the coal swamps.", color: "#7d9a3f" },
  archaeopteris: { name: "Archaeopteris", sprite: "art/plants/archaeopteris.png", plant: true, shade: true, w: 1, h: 1, price: 300, anywhere: true, anySide: true, menu: "plants", period: "Devonian", biome: "wetland", tip: "One of the first trees, from the Devonian.", color: "#4f9a3a" },
  cooksonia:     { name: "Cooksonia", sprite: "art/plants/cooksonia.png", plant: true, w: 1, h: 1, price: 40, anywhere: true, anySide: true, menu: "plants", period: "Silurian", biome: "wetland", tip: "One of the first land plants. No leaves, just forked stems with little cups.", color: "#c8622a" },
  wattieza:      { name: "Wattieza", sprite: "art/plants/wattieza.png", plant: true, shade: true, w: 1, h: 1, price: 260, anywhere: true, anySide: true, menu: "plants", period: "Devonian", biome: "tropical", tip: "The oldest known tree, from before trees had proper leaves.", color: "#7c9a3a" },
  prototaxites:  { name: "Prototaxites", sprite: "art/plants/prototaxites.png", plant: true, w: 2, h: 1, price: 250, anywhere: true, anySide: true, menu: "plants", period: "Devonian", biome: "grassland", tip: "A giant that may have been a fungus, or something with no living relatives.", color: "#c9b886" },
  calamites:     { name: "Calamites", sprite: "art/plants/calamites.png", plant: true, shade: true, w: 1, h: 1, price: 220, anywhere: true, anySide: true, menu: "plants", period: "Carboniferous", biome: "wetland", tip: "A horsetail the size of a tree.", color: "#4f9a3a" },
  cordaites:     { name: "Cordaites", sprite: "art/plants/cordaites.png", plant: true, shade: true, w: 1, h: 1, price: 280, anywhere: true, anySide: true, menu: "plants", period: "Carboniferous", biome: "tropical", tip: "A tall early cousin of the conifers, with leaves like straps.", color: "#4a9a3a" },
  glossopteris:  { name: "Glossopteris", sprite: "art/plants/glossopteris.png", plant: true, shade: true, w: 1, h: 1, price: 200, anywhere: true, anySide: true, menu: "plants", period: "Permian", biome: "boreal", tip: "The Permian's tree, in autumn color.", color: "#c8742a" },
  walchia:       { name: "Walchia", sprite: "art/plants/walchia.png", plant: true, shade: true, w: 1, h: 1, price: 180, anywhere: true, anySide: true, menu: "plants", period: "Permian", biome: "desert", tip: "An early conifer that liked it dry.", color: "#7f9068" },
  pleuromeia:    { name: "Pleuromeia", sprite: "art/plants/pleuromeia.png", plant: true, w: 1, h: 1, price: 90, anywhere: true, anySide: true, menu: "plants", period: "Triassic", biome: "grassland", tip: "It took over when most other plants had died out.", color: "#5a8438" },
  dicroidium:    { name: "Dicroidium", sprite: "art/plants/dicroidium.png", plant: true, shade: true, w: 1, h: 1, price: 240, anywhere: true, anySide: true, menu: "plants", period: "Triassic", biome: "temperate", tip: "A seed fern as big as a tree, with peeling bark.", color: "#5f8a68" },
  bjuvia:        { name: "Bjuvia", sprite: "art/plants/bjuvia.png", plant: true, shade: true, w: 1, h: 1, price: 220, anywhere: true, anySide: true, menu: "plants", period: "Triassic", biome: "tropical", tip: "A cousin of the cycads, with leaves like paddles.", color: "#8a8a30" },
  williamsonia:  { name: "Williamsonia", sprite: "art/plants/williamsonia.png", plant: true, w: 1, h: 1, price: 160, anywhere: true, anySide: true, menu: "plants", period: "Jurassic", biome: "grassland", tip: "Jurassic, with cones like big flowers.", color: "#3f7a45" },
  dawnredwood:   { name: "Dawn Redwood", sprite: "art/plants/dawnredwood.png", plant: true, shade: true, w: 2, h: 1, price: 380, anywhere: true, anySide: true, menu: "plants", period: "Cretaceous", biome: "temperate", tip: "Known from fossils before anyone found a living one.", color: "#7a9f4e" },
  tempskya:      { name: "Tempskya", sprite: "art/plants/tempskya.png", plant: true, shade: true, w: 2, h: 1, price: 240, anywhere: true, anySide: true, menu: "plants", period: "Cretaceous", biome: "wetland", tip: "A fern with a trunk made of its own stems and roots.", color: "#6f9a4a" },
  weichselia:    { name: "Weichselia", sprite: "art/plants/weichselia.png", plant: true, w: 2, h: 1, price: 150, anywhere: true, anySide: true, menu: "plants", period: "Cretaceous", biome: "grassland", tip: "A tough fern from places that often burned.", color: "#5f8f4a" },
  oak:           { name: "Oak", sprite: "art/plants/oak.png", plant: true, shade: true, w: 3, h: 1, price: 300, anywhere: true, anySide: true, menu: "modern", biome: "temperate", tip: "Broad, heavy and gnarled.", color: "#4f8f2f" },
  sequoia:       { name: "Giant Sequoia", sprite: "art/plants/sequoia.png", plant: true, shade: true, w: 3, h: 1, price: 500, anywhere: true, anySide: true, menu: "modern", biome: "temperate", tip: "The biggest tree there is.", color: "#a8502f" },
  kapok:         { name: "Kapok", sprite: "art/plants/kapok.png", plant: true, shade: true, w: 4, h: 1, price: 500, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "A rainforest giant on great spreading roots.", color: "#6fae1c" },
  banyan:        { name: "Banyan", sprite: "art/plants/banyan.png", plant: true, shade: true, w: 4, h: 1, price: 350, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "A braided trunk under a huge, spreading crown.", color: "#2c7a2a" },
  coconut:       { name: "Coconut Palm", sprite: "art/plants/coconut.png", plant: true, shade: true, w: 1, h: 1, price: 200, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Bends with the wind, heavy with coconuts.", color: "#a4bf1e" },
  bamboo:        { name: "Bamboo", sprite: "art/plants/bamboo.png", plant: true, shade: true, w: 2, h: 1, price: 180, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Thick golden canes in a tight clump.", color: "#b8a81a" },
  banana:        { name: "Banana", sprite: "art/plants/banana.png", plant: true, shade: true, w: 1, h: 1, price: 150, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Huge torn leaves over a ripe bunch.", color: "#6aa814" },
  baldcypress:   { name: "Bald Cypress", sprite: "art/plants/baldcypress.png", plant: true, shade: true, w: 4, h: 1, price: 300, anywhere: true, anySide: true, menu: "modern", biome: "wetland", water: "edge", tip: "Shallow water or land.", color: "#5b7f62" },
  mangrove:      { name: "Mangrove", sprite: "art/plants/mangrove.png", plant: true, shade: true, w: 4, h: 1, price: 180, anywhere: true, anySide: true, menu: "modern", biome: "wetland", water: "edge", tip: "Shallow water or land.", color: "#4b6d44" },
  acacia:        { name: "Acacia", sprite: "art/plants/acacia.png", plant: true, shade: true, w: 1, h: 1, price: 220, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "The flat-topped tree of the savanna.", color: "#8a8a34" },
  baobab:        { name: "Baobab", sprite: "art/plants/baobab.png", plant: true, shade: true, w: 3, h: 1, price: 350, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "A trunk as wide as a house.", color: "#8a6656" },
  redbud:        { name: "Eastern Redbud", sprite: "art/plants/redbud.png", plant: true, shade: true, w: 1, h: 1, price: 200, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Blossoms before it has a single leaf.", color: "#e83fa0" },
  grasstree:     { name: "Grass Tree", sprite: "art/plants/grasstree.png", plant: true, w: 1, h: 1, price: 150, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Black trunk, wild hair, one tall spike.", color: "#8fae35" },
  pampasgrass:   { name: "Pampas Grass", sprite: "art/plants/pampasgrass.png", plant: true, w: 1, h: 1, price: 90, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Feathery plumes, taller than you.", color: "#fbe6c0" },
  sunflower:     { name: "Sunflower", sprite: "art/plants/sunflower.png", plant: true, w: 2, h: 1, price: 70, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Three big golden faces.", color: "#fdc80a" },
  coneflower:    { name: "Coneflower", sprite: "art/plants/coneflower.png", plant: true, w: 1, h: 1, price: 60, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Drooping petals, spiky orange cones.", color: "#b928bb" },
  wildtulip:     { name: "Wild Tulip", sprite: "art/plants/wildtulip.png", plant: true, w: 1, h: 1, price: 50, anywhere: true, anySide: true, menu: "modern", biome: "grassland", tip: "Little red cups from the steppe.", color: "#e20a13" },
  ginkgo:        { name: "Ginkgo", sprite: "art/plants/ginkgo.png", plant: true, shade: true, w: 2, h: 1, price: 200, anywhere: true, anySide: true, menu: "modern", biome: "temperate", tip: "A living fossil, all gold.", color: "#e0b020" },
  magnolia:      { name: "Magnolia", sprite: "art/plants/magnolia.png", plant: true, shade: true, w: 2, h: 1, price: 160, anywhere: true, anySide: true, menu: "modern", biome: "temperate", tip: "Big pale flowers. Its family knew the dinosaurs.", color: "#3a6a3a" },
  blackspruce:   { name: "Black Spruce", sprite: "art/plants/blackspruce.png", plant: true, shade: true, w: 1, h: 1, price: 150, anywhere: true, anySide: true, menu: "modern", biome: "boreal", tip: "A narrow spire from the northern bogs.", color: "#2a4a55" },
  saguaro:       { name: "Saguaro", sprite: "art/plants/saguaro.png", plant: true, long: 2, w: 1, h: 1, price: 140, anywhere: true, anySide: true, menu: "modern", biome: "desert", tip: "A tall desert cactus with upturned arms.", color: "#4f8a3a" },
  dwarfwillow:   { name: "Dwarf Willow", sprite: "art/plants/dwarfwillow.png", plant: true, w: 2, h: 1, price: 80, anywhere: true, anySide: true, menu: "modern", biome: "tundra", tip: "A tree bent low by the wind.", color: "#6f9a56" },
  dwarfbirch:    { name: "Dwarf Birch", sprite: "art/plants/dwarfbirch.png", plant: true, w: 1, h: 1, price: 60, anywhere: true, anySide: true, menu: "modern", biome: "tundra", tip: "A low bush in autumn red.", color: "#d8401c" },
  cottongrass:   { name: "Cotton Grass", sprite: "art/plants/cottongrass.png", plant: true, w: 1, h: 1, price: 50, anywhere: true, anySide: true, menu: "modern", biome: "tundra", tip: "Puffs of white fluff on short stems.", color: "#f1ece0" },
  arcticpoppy:   { name: "Arctic Poppy", sprite: "art/plants/arcticpoppy.png", plant: true, w: 1, h: 1, price: 40, anywhere: true, anySide: true, menu: "modern", biome: "tundra", tip: "Yellow bowls that follow the sun.", color: "#fed502" },
  reindeermoss:  { name: "Reindeer Moss", sprite: "art/plants/reindeermoss.png", plant: true, w: 1, h: 1, price: 40, anywhere: true, anySide: true, menu: "modern", biome: "tundra", tip: "Soft, pale cushions that hug the ground.", color: "#90b78c" },
  elephantear:   { name: "Elephant Ear", sprite: "art/plants/elephantear.png", plant: true, w: 1, h: 1, price: 80, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Heart-shaped leaves taller than you are.", color: "#24865a" },
  monstera:      { name: "Monstera", sprite: "art/plants/monstera.png", plant: true, w: 1, h: 1, price: 70, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Big glossy leaves, cut deep at the edges.", color: "#4c9a1e" },
  birdofparadise: { name: "Bird of Paradise", sprite: "art/plants/birdofparadise.png", plant: true, w: 1, h: 1, price: 80, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Flowers like the heads of crested birds.", color: "#f08a10" },
  heliconia:     { name: "Heliconia", sprite: "art/plants/heliconia.png", plant: true, w: 1, h: 1, price: 80, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Hanging red claws, tipped with gold.", color: "#e02a20" },
  hibiscus:      { name: "Hibiscus", sprite: "art/plants/hibiscus.png", plant: true, w: 1, h: 1, price: 70, anywhere: true, anySide: true, menu: "modern", biome: "tropical", tip: "Big pink flowers with golden middles.", color: "#f0207a" },
  creosote:      { name: "Creosote Bush", sprite: "art/plants/creosote.png", plant: true, w: 2, h: 1, price: 50, anywhere: true, anySide: true, menu: "modern", biome: "desert", tip: "A desert shrub with small yellow flowers.", color: "#8a8a30" },
  montereycypress: { name: "Monterey Cypress", sprite: "art/plants/montereycypress.png", card: "art/plants/montereycypress-card.png", plant: true, shade: true, w: 3, h: 1, price: 300, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Swept sideways by a lifetime of sea wind.", color: "#3f6b38" },
  screwpine:       { name: "Screw Pine", sprite: "art/plants/screwpine.png", plant: true, shade: true, w: 2, h: 1, price: 180, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Stands on stilts, with fruit like a pineapple.", color: "#4f9a35" },
  beachgrass:      { name: "Beach Grass", sprite: "art/plants/beachgrass.png", plant: true, w: 1, h: 1, price: 40, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Holds the dunes together.", color: "#a6b168" },
  seaholly:        { name: "Sea Holly", sprite: "art/plants/seaholly.png", plant: true, w: 1, h: 1, price: 60, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Blue as the sea, and prickly about it.", color: "#4a6fd0" },
  seathrift:       { name: "Sea Thrift", sprite: "art/plants/seathrift.png", plant: true, w: 1, h: 1, price: 40, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Pink pom-poms that don't mind the salt.", color: "#e868a8" },
  morningglory:    { name: "Beach Morning Glory", sprite: "art/plants/morningglory.png", plant: true, flat: true, w: 4, h: 1, open: ["...."], price: 60, anywhere: true, anySide: true, menu: "modern", biome: "coastal", tip: "Creeps across the sand, and doesn't mind being stepped on.", color: "#d868b8" },
  welwitschia:   { name: "Welwitschia", sprite: "art/plants/welwitschia.png", plant: true, w: 3, h: 1, price: 70, anywhere: true, anySide: true, menu: "modern", biome: "desert", tip: "A desert sprawl of long, tattered leaves.", color: "#7f9080" },
  boulder:       { name: "Boulder", sprite: "art/rocks/boulder.png", plant: true, w: 3, h: 1, price: 120, anywhere: true, anySide: true, menu: "rock", tip: "Weathered grey granite.", color: "#a5adb5" },
  mossyboulder:  { name: "Mossy Boulders", sprite: "art/rocks/mossyboulder.png", plant: true, w: 3, h: 1, price: 150, anywhere: true, anySide: true, menu: "rock", tip: "Dark stones under thick moss.", color: "#4a5a3a" },
  snowyboulder:  { name: "Snowy Boulders", sprite: "art/rocks/snowyboulder.png", plant: true, w: 3, h: 1, price: 150, anywhere: true, anySide: true, menu: "rock", tip: "Snow on top, icicles at the edges.", color: "#8fb0c8" },
  baskingrock:   { name: "Basking Rock", sprite: "art/rocks/baskingrock.png", plant: true, w: 3, h: 1, price: 90, anywhere: true, anySide: true, menu: "rock", tip: "A flat slab, warm in the sun.", color: "#c0a468" },
  fossilrock:    { name: "Fossil Rock", sprite: "art/rocks/fossilrock.png", plant: true, w: 2, h: 1, price: 60, anywhere: true, anySide: true, menu: "rock", tip: "Split open on an ammonite.", color: "#b8ab8a" },
  basalt:        { name: "Basalt Columns", sprite: "art/rocks/basalt.png", plant: true, w: 5, h: 2, price: 220, anywhere: true, anySide: true, menu: "rock", tip: "Six-sided steps of cooled lava.", color: "#2f3a48" },
  baskingslab:   { name: "Big Basking Rock", sprite: "art/rocks/baskingslab.png", plant: true, w: 9, h: 3, back: 1, open: ["#########", "#.......#", "..#######"], top: [2, 8], price: 450, inside: true, anySide: true, menu: "enrich", eases: 0.7, tip: "Animals that live by the water climb up to lie in the sun. So do some that don't. Eases stress and boredom. Fits small and medium ones.", color: "#eca452" },
  wallow:        { name: "Mud Wallow", sprite: "art/rocks/wallow.png", plant: true, flat: true, w: 12, h: 5, open: ["............", "............", "............", "............", "............"], top: [1.5, 10.5], row: 2, mud: [30, 162], fits: { wallows: ["big"] }, price: 600, inside: true, anySide: true, menu: "enrich", eases: 0.7, tip: "Big plant eaters, and a few others, lie down in it on warm days. Eases stress and boredom. One at a time.", color: "#5a2c1c" },
  wallow_small:  { name: "Small Mud Wallow", sprite: "art/rocks/wallow-small.png", plant: true, flat: true, w: 8, h: 3, open: ["........", "........", "........"], top: [1, 7], lies: 5, row: 1, mud: [15, 113], sinks: 4, fits: { wallows: ["small"] }, price: 350, inside: true, anySide: true, menu: "enrich", eases: 0.7, tip: "A shallow one for smaller animals that like mud. Eases stress and boredom. One at a time.", color: "#5a2c1c" },
  wallow_giant:  { name: "Giant Mud Wallow", sprite: "art/rocks/wallow-giant.png", plant: true, flat: true, w: 18, h: 6, open: Array(6).fill(".".repeat(18)), top: [4, 14], lies: 9, row: 2, mud: [40, 248], sinks: 4, fits: { wallows: ["giant"] }, price: 1100, inside: true, anySide: true, menu: "enrich", eases: 0.7, tip: "For the longest plant eaters: the neck and tail lie out over the rim. Eases stress and boredom. One at a time.", color: "#5a2c1c" },
  driftlog:      { name: "Floating Log", sprite: "art/rocks/driftlog.png", plant: true, floats: 25, low: 12, w: 8, h: 2, back: 1, open: ["########", "#......#"], top: [1, 7], price: 350, inside: true, water: "on", fresh: true, anySide: true, menu: "enrich", eases: 0.7, tip: "Floats in a pond. Small animals that live by the water climb out onto it to lie in the sun. Eases stress and boredom.", color: "#9a7a5e" },
  ledge:         { name: "Sandstone Ledge", sprite: "art/rocks/ledge.png", plant: true, w: 7, h: 2, price: 300, anywhere: true, anySide: true, menu: "rock", tip: "Layered desert rock.", color: "#c05a30" },
  arch:          { name: "Sandstone Arch", sprite: "art/rocks/arch.png", plant: true, w: 7, h: 1, gap: [3], price: 400, anywhere: true, anySide: true, menu: "rock", tip: "Small and medium animals can walk through.", color: "#c05a30" },
  sea_arch:      { name: "Sea Arch", sprite: "art/rocks/sea-arch.png", plant: true, use: "thread", w: 4, h: 1, gap: [1, 2], price: 400, inside: true, water: "sea", anySide: true, menu: "sea", tip: "Stands on the bottom of an aquatic exhibit. Small and medium animals can swim through.", color: "#a07a60" },
  sunkentree:    { name: "Sunken Tree", sprite: "art/rocks/sunken-tree.png", plant: true, use: "thread", river: true, w: 7, h: 1, gap: [3, 4], price: 450, inside: true, water: "sea", anySide: true, menu: "sea", tip: "Stands on the bottom of a freshwater exhibit. Small and medium animals can swim through.", color: "#5f3f2e" },
};
// Land animals this size and up walk through shallow water (`wades: false` in an entry: not this one). gaitOf: how a species gets about, for walkable (grid.js).
const WADES = 3;
for (const s of Object.values(SPECIES)) if (s.moves === "land") s.wades = s.wades ?? s.size >= WADES;
// The big plant eaters of the land like a mud wallow. `wallows` in an entry says otherwise: true or false, or which one, "giant", "big" or "small" (left to its size: big from BIG up, giant if it's over LONG tiles).
const BIG = 4, LONG = 8;
for (const s of Object.values(SPECIES)) {
  const likes = s.wallows ?? (s.moves === "land" && s.size >= BIG && s.foodType === "greens");
  s.wallows = likes === true ? (s.size < BIG ? "small" : s.body[0] > LONG ? "giant" : "big") : likes;
}
export const gaitOf = sp => (SPECIES[sp].wades ? "wade" : SPECIES[sp].moves);

// ---- Science (science.js) ----

// Geological periods, oldest first. trip: what an expedition's price goes by (SCIENCE.tripCost); days: how long it takes;
// risk: extra chance an expedition comes back with nothing. epochs: [name, years ago it began]; each ends where the next
// begins (the last at TIMELINE_FLOOR). An epoch picks the map; ages, and what each period costs to open, are in progress.js.
export const PERIODS = [
  { id: "Cambrian",      ago: "539–485 million years ago", trip: 1200, days: 0.5, risk: 0.05,
    epochs: [["Early Cambrian", 538.8e6], ["Middle Cambrian", 506.5e6], ["Late Cambrian", 497e6]] },
  { id: "Ordovician",    ago: "485–443 million years ago", trip: 1200, days: 0.5, risk: 0.05,
    epochs: [["Early Ordovician", 485.4e6], ["Middle Ordovician", 471.3e6], ["Late Ordovician", 458.2e6]] },
  { id: "Silurian",      ago: "443–419 million years ago", trip: 1300, days: 0.5, risk: 0.05,
    epochs: [["Early Silurian", 443.1e6], ["Late Silurian", 426.7e6]] },
  { id: "Devonian",      ago: "419–359 million years ago", trip: 1400, days: 0.5, risk: 0.05,
    epochs: [["Early Devonian", 419.6e6], ["Middle Devonian", 393.3e6], ["Late Devonian", 382.7e6]] },
  { id: "Carboniferous", ago: "359–299 million years ago", trip: 1600, days: 0.5, risk: 0.05,
    epochs: [["Mississippian", 358.9e6], ["Pennsylvanian", 323.4e6]] },
  { id: "Permian",       ago: "299–252 million years ago", trip: 1800, days: 0.5, risk: 0.06,
    epochs: [["Cisuralian", 298.9e6], ["Guadalupian", 273.0e6], ["Lopingian", 259.5e6]] },
  { id: "Triassic",      ago: "252–201 million years ago", trip: 2000, days: 0.75, risk: 0.06,
    epochs: [["Early Triassic", 251.9e6], ["Middle Triassic", 246.7e6], ["Late Triassic", 237e6]] },
  { id: "Jurassic",      ago: "201–145 million years ago", trip: 2800, days: 0.75, risk: 0.08,
    epochs: [["Early Jurassic", 201.4e6], ["Middle Jurassic", 174.7e6], ["Late Jurassic", 161.5e6]] },
  { id: "Cretaceous",    ago: "145–66 million years ago",  trip: 3000, days: 0.75, risk: 0.08,
    epochs: [["Early Cretaceous", 143.1e6], ["Late Cretaceous", 100.5e6]] },
  { id: "Paleogene",     ago: "66–23 million years ago",   trip: 1800, days: 0.5, risk: 0.05,
    epochs: [["Paleocene", 66.0e6], ["Eocene", 56.0e6], ["Oligocene", 33.9e6]] },
  { id: "Neogene",       ago: "23–2.6 million years ago",  trip: 1400, days: 0.5, risk: 0.04,
    epochs: [["Miocene", 23.03e6], ["Pliocene", 5.333e6]] },
  { id: "Quaternary",    ago: "2.6 million years ago to today", trip: 1200, days: 0.5, risk: 0.03,
    epochs: [["Pleistocene", 2.58e6], ["Holocene", 11700]] },
];

// Each period's color on the timeline and tabs (the ICS chart colors, as in v1).
export const PERIOD_COLOR = {
  Cambrian: "#7FA056", Ordovician: "#009270", Silurian: "#B3E1B6", Devonian: "#C28A4D", Carboniferous: "#67A599", Permian: "#F04028",
  Triassic: "#812B92", Jurassic: "#34B2C9", Cretaceous: "#7FC64E", Paleogene: "#FD9A52", Neogene: "#F2D32A", Quaternary: "#E8E27A",
};

export const TIMELINE_FLOOR = 10;
// The map an epoch shows (by its name, else its period's): art/timeline/<name>.png, 260 x 130 Mollweide, from v1's
// tools/timeline/genmaps.py, drafted from the PALEOMAP PaleoDEMs (Scotese & Wright 2018, CC BY 4.0; credited in the panel).
export const TIMELINE_MAPS = {
  Cambrian: "cambrian", Ordovician: "ordovician", Silurian: "silurian", Devonian: "devonian", Carboniferous: "carboniferous",
  Permian: "permian", Triassic: "triassic", Jurassic: "jurassic", "Early Jurassic": "jurassic-early", "Late Jurassic": "jurassic-late",
  "Early Cretaceous": "cretaceous-early", "Late Cretaceous": "cretaceous-late", Paleogene: "paleogene", Neogene: "neogene",
  Pleistocene: "pleistocene", Holocene: "holocene",
};
export const TIMELINE_MAP_SIZE = [260, 130];

// Real fossil sites (from v1's tools/timeline/sites.py), for reference: the Time Travel Lab's map shows where the animals found so far are known from. from/to: years ago.
// fauna: species found there. Its period is the one it starts in. sea: the water sample that comes with discovering one of them (SEAS).
// at: its marker's pixel on each map it shows on (placed by plate reconstruction in v1's tools/timeline/placesites.py).
export const SITES = [
  { id: "burgess",   name: "Burgess Shale", where: "British Columbia, Canada", period: "Cambrian", from: 507e6, to: 505e6, at: { cambrian: [68, 66] }, fauna: ["anom", "opab", "hall"], sea: "slime" },
  { id: "anzaldo",   name: "Anzaldo Formation", where: "Sacabamba, Cochabamba, Bolivia", period: "Ordovician", from: 467e6, to: 460e6, at: { ordovician: [32, 86] }, fauna: ["saca"], sea: "lime" },
  { id: "trenton",   name: "Trenton Limestone", where: "Middleville, New York", period: "Ordovician", from: 454e6, to: 450e6, at: { ordovician: [94, 83] }, fauna: ["came"], sea: "lime" },
  { id: "wrensnest", name: "Wren's Nest", where: "Dudley, England", period: "Silurian", from: 430e6, to: 427e6, at: { silurian: [117, 88] }, fauna: ["tril"], sea: "lime" },
  { id: "kokomo", name: "Kokomo Limestone", where: "Indiana, USA", period: "Silurian", from: 425e6, to: 422e6, at: { silurian: [94, 86] }, fauna: ["csom"] },
  { id: "willwerath", name: "Willwerath", where: "Rhineland-Palatinate, Germany", period: "Devonian", from: 409e6, to: 403e6, at: { devonian: [134, 83] }, fauna: ["jaek"] },
  { id: "fram",      name: "Fram Formation", where: "Ellesmere Island, Canada", period: "Devonian", from: 378e6, to: 372e6, at: { devonian: [117, 65] }, fauna: ["tikt"] },
  { id: "britta", name: "Britta Dal Formation", where: "East Greenland", period: "Devonian", from: 367e6, to: 360e6, at: { devonian: [127, 71] }, fauna: ["icht"] },
  { id: "cleveland", name: "Cleveland Shale", where: "Cleveland, Ohio, USA", period: "Devonian", from: 362e6, to: 359e6, at: { devonian: [110, 94] }, fauna: ["dunk"], sea: "dark" },
  { id: "burdiehouse", name: "Burdiehouse Limestone", where: "Edinburgh, Scotland", period: "Carboniferous", from: 340e6, to: 337e6, at: { carboniferous: [129, 61] }, fauna: ["rhiz"] },
  { id: "beargulch", name: "Bear Gulch Limestone", where: "Montana, USA", period: "Carboniferous", from: 324e6, to: 318e6, at: { carboniferous: [105, 58] }, fauna: ["stet"] },
  { id: "joggins",   name: "Joggins Fossil Cliffs", where: "Nova Scotia, Canada", period: "Carboniferous", from: 315e6, to: 312e6, at: { carboniferous: [126, 70] }, fauna: ["arth"] },
  { id: "elcobre",   name: "El Cobre Canyon", where: "New Mexico, USA", period: "Carboniferous", from: 306e6, to: 299e6, at: { carboniferous: [103, 63] }, fauna: ["eryo"] },
  { id: "pennredbeds", name: "Late Pennsylvanian Red Beds", where: "Texas and New Mexico, USA", period: "Carboniferous", from: 304e6, to: 299.5e6, at: { carboniferous: [103, 67] }, fauna: ["dcau"] },
  { id: "cutler", name: "Cutler Formation", where: "New Mexico, USA", period: "Permian", from: 298e6, to: 293e6, at: { permian: [104, 54] }, fauna: ["plhy"] },
  { id: "texasred",  name: "Texas Red Beds", where: "Texas, USA", period: "Permian", from: 290e6, to: 275e6, at: { permian: [106, 61] }, fauna: ["dime"] },
  { id: "pedrafogo", name: "Pedra de Fogo Formation", where: "Maranhão, Brazil", period: "Permian", from: 280e6, to: 273.5e6, at: { permian: [121, 87] }, fauna: ["prio"] },
  { id: "phosphoria", name: "Phosphoria Formation", where: "Southeastern Idaho, USA", period: "Permian", from: 279e6, to: 272e6, at: { permian: [106, 47] }, fauna: ["heli"] },
  { id: "hennessey", name: "Hennessey Formation", where: "Oklahoma, USA", period: "Permian", from: 276e6, to: 272e6, at: { permian: [114, 60] }, fauna: ["coty"] },
  { id: "ocher", name: "Ocher", where: "Perm Krai, Russia", period: "Permian", from: 268e6, to: 265e6, at: { permian: [161, 37] }, fauna: ["este"] },
  { id: "karootapino", name: "Karoo, Tapinocephalus Zone", where: "Western Cape, South Africa", period: "Permian", from: 265e6, to: 260e6, at: { permian: [109, 113] }, fauna: ["mosc"] },
  { id: "karoolate", name: "Karoo, Daptocephalus Zone", where: "Eastern Cape, South Africa", period: "Permian", from: 256e6, to: 252.2e6, at: { permian: [116, 114] }, fauna: ["lyst"] },
  { id: "sokolki",   name: "Sokolki", where: "Arkhangelsk, Russia", period: "Permian", from: 255e6, to: 252.3e6, at: { permian: [149, 36] }, fauna: ["inos", "scut"] },
  { id: "burgersdorp", name: "Burgersdorp Formation", where: "Eastern Cape, South Africa", period: "Triassic", from: 247.5e6, to: 247e6, at: { triassic: [128, 108] }, fauna: ["eryt"] },
  { id: "sangiorgio", name: "Monte San Giorgio", where: "Ticino, Switzerland", period: "Triassic", from: 243e6, to: 239e6, at: { triassic: [139, 42] }, fauna: ["tany"] },
  { id: "muschelkalk", name: "Upper Muschelkalk", where: "Franconia, Germany", period: "Triassic", from: 242e6, to: 238e6, at: { triassic: [129, 37] }, fauna: ["noth"] },
  { id: "luning", name: "Luning Formation", where: "Nevada, USA", period: "Triassic", from: 229e6, to: 225e6, at: { triassic: [90, 47] }, fauna: ["shon"] },
  { id: "chinle", name: "Chinle Formation", where: "Arizona, USA", period: "Triassic", from: 225e6, to: 208e6, at: { triassic: [89, 55] }, fauna: ["post", "desm"] },
  { id: "trossingen", name: "Trossingen Formation", where: "Trossingen, Germany", period: "Triassic", from: 211e6, to: 204e6, at: { triassic: [136, 37] }, fauna: ["plat"] },
  { id: "ghostranch", name: "Ghost Ranch", where: "New Mexico, USA", period: "Triassic", from: 208e6, to: 205e6, at: { triassic: [104, 41] }, fauna: ["coel"] },
  { id: "dorset", name: "Dorset Coast", where: "Lyme Regis, England", period: "Jurassic", from: 199e6, to: 190e6, at: { "jurassic-early": [133, 32] }, fauna: ["scel", "ichy"] },
  { id: "kayenta", name: "Kayenta Formation", where: "Arizona, USA", period: "Jurassic", from: 196e6, to: 183e6, at: { "jurassic-early": [92, 46] }, fauna: ["dilo"] },
  { id: "kimmeridge", name: "Kimmeridge Clay", where: "Dorset, England", period: "Jurassic", from: 157e6, to: 152e6, at: { "jurassic-late": [134, 28] }, fauna: ["liop"] },
  { id: "tendaguru", name: "Tendaguru", where: "Lindi, Tanzania", period: "Jurassic", from: 155e6, to: 150e6, at: { "jurassic-late": [141, 91] }, fauna: ["kent"] },
  { id: "morrison",  name: "Morrison Formation", where: "Utah, USA", period: "Jurassic", from: 154e6, to: 150e6, at: { "jurassic-late": [94, 36] }, fauna: ["dipl", "dryo", "allo", "steg", "cera", "orni", "apat"] },
  { id: "solnhofen", name: "Solnhofen Limestone", where: "Bavaria, Germany", period: "Jurassic", from: 151e6, to: 150e6, at: { "jurassic-late": [141, 29] }, fauna: ["comp"] },
  { id: "cedarmtn", name: "Cedar Mountain Formation", where: "Utah, USA", period: "Cretaceous", from: 135e6, to: 125e6, at: { "cretaceous-early": [90, 30] }, fauna: ["utah"] },
  { id: "wealden", name: "Wealden Group", where: "Isle of Wight, England", period: "Cretaceous", from: 130e6, to: 125e6, at: { "cretaceous-early": [131, 29] }, fauna: ["hyps"] },
  { id: "amarga", name: "La Amarga Formation", where: "Neuquén, Argentina", period: "Cretaceous", from: 130e6, to: 125e6, at: { "cretaceous-early": [107, 98] }, fauna: ["amar"] },
  { id: "bernissart", name: "Bernissart", where: "Hainaut, Belgium", period: "Cretaceous", from: 126e6, to: 122e6, at: { "cretaceous-early": [136, 29] }, fauna: ["igua"] },
  { id: "yixian", name: "Yixian Formation", where: "Liaoning, China", period: "Cretaceous", from: 125e6, to: 120e6, at: { "cretaceous-early": [202, 27] }, fauna: ["psit"] },
  { id: "kemkem",    name: "Kem Kem Beds", where: "Errachidia, Morocco", period: "Cretaceous", from: 100e6, to: 94e6, at: { "cretaceous-late": [126, 47] }, fauna: ["spin", "carc"] },
  { id: "huincul", name: "Huincul Formation", where: "Neuquén, Argentina", period: "Cretaceous", from: 97e6, to: 93e6, at: { "cretaceous-late": [96, 99] }, fauna: ["argt"] },
  { id: "niobrara", name: "Niobrara Chalk", where: "Kansas, USA", period: "Cretaceous", from: 87e6, to: 82e6, at: { "cretaceous-late": [91, 27] }, fauna: ["xiph"] },
  { id: "pierre", name: "Pierre Shale", where: "Wallace County, Kansas, USA", period: "Cretaceous", from: 80.5e6, to: 79.5e6, at: { "cretaceous-late": [84, 25] }, fauna: ["elsm"] },
  { id: "dinopark",  name: "Dinosaur Park Formation", where: "Alberta, Canada", period: "Cretaceous", from: 76.5e6, to: 74.4e6, at: { "cretaceous-late": [90, 16] }, fauna: ["styr", "para"] },
  { id: "djadochta", name: "Djadochta Formation", where: "Ömnögovi, Mongolia", period: "Cretaceous", from: 75e6, to: 71e6, at: { "cretaceous-late": [186, 30] }, fauna: ["velo", "prot", "ovir"] },
  { id: "lacolonia", name: "La Colonia Formation", where: "Chubut, Argentina", period: "Cretaceous", from: 72e6, to: 69e6, at: { "cretaceous-late": [98, 103] }, fauna: ["cnot"] },
  { id: "nemegt", name: "Nemegt Formation", where: "Ömnögovi, Mongolia", period: "Cretaceous", from: 70e6, to: 68e6, at: { "cretaceous-late": [183, 31] }, fauna: ["gall", "ther", "dche"] },
  { id: "hellcreek", name: "Hell Creek Formation", where: "Montana, USA", period: "Cretaceous", from: 67e6, to: 66.1e6, at: { "cretaceous-late": [92, 19] }, fauna: ["trex", "tric", "anky", "pach"] },
  { id: "maastricht", name: "Maastricht Formation", where: "Limburg, Netherlands", period: "Cretaceous", from: 68e6, to: 66.1e6, at: { "cretaceous-late": [135, 28] }, fauna: ["mosa"], sea: "chalk" },
  { id: "kuldana", name: "Kuldana Formation", where: "Kohat, Pakistan", period: "Paleogene", from: 50e6, to: 47e6, at: { paleogene: [177, 54] }, fauna: ["ambu"] },
  { id: "messel", name: "Messel Pit", where: "Hesse, Germany", period: "Paleogene", from: 48e6, to: 47e6, at: { paleogene: [133, 25] }, fauna: ["gast"] },
  { id: "irdinmanha", name: "Irdin Manha Formation", where: "Inner Mongolia, China", period: "Paleogene", from: 45e6, to: 40e6, at: { paleogene: [190, 26] }, fauna: ["andr"] },
  { id: "chadron", name: "Chadron Formation", where: "South Dakota, USA", period: "Paleogene", from: 37e6, to: 34e6, at: { paleogene: [80, 24] }, fauna: ["bron"] },
  { id: "jackson",   name: "Jackson Group", where: "Alabama, USA", period: "Paleogene", from: 35e6, to: 34e6, at: { paleogene: [80, 36] }, fauna: ["basi"] },
  { id: "whiteriver", name: "White River Badlands", where: "South Dakota, USA", period: "Paleogene", from: 33.9e6, to: 30e6, at: { paleogene: [84, 27] }, fauna: ["hyae"] },
  { id: "bugti", name: "Dera Bugti", where: "Balochistan, Pakistan", period: "Paleogene", from: 28e6, to: 23.1e6, at: { paleogene: [175, 61] }, fauna: ["pcer"] },
  { id: "agate", name: "Agate Fossil Beds", where: "Nebraska, USA", period: "Neogene", from: 22e6, to: 15e6, at: { neogene: [70, 28] }, fauna: ["daeo", "aepy", "amph"] },
  { id: "patagonia", name: "Collón Curá Formation", where: "Patagonia, Argentina", period: "Neogene", from: 18e6, to: 14e6, at: { neogene: [92, 104] }, fauna: ["kele"] },
  { id: "tunggur", name: "Tunggur Formation", where: "Inner Mongolia, China", period: "Neogene", from: 13e6, to: 11e6, at: { neogene: [196, 28] }, fauna: ["chal"] },
  { id: "gatun",     name: "Gatun Formation", where: "Colón, Panama", period: "Neogene", from: 10.5e6, to: 9.5e6, at: { neogene: [73, 57] }, fauna: ["otod"] },
  { id: "urumaco", name: "Urumaco Formation", where: "Falcón, Venezuela", period: "Neogene", from: 9e6, to: 6e6, at: { neogene: [81, 55] }, fauna: ["puru"] },
  { id: "guangxi", name: "Guangxi Caves", where: "Guangxi, China", period: "Quaternary", from: 2e6, to: 0.3e6, at: { pleistocene: [204, 43] }, fauna: ["gpit"] },
  { id: "riverbluff", name: "Riverbluff Cave", where: "Springfield, Missouri, USA", period: "Quaternary", from: 830000, to: 50000, at: { pleistocene: [71, 33] }, fauna: ["arct"] },
  { id: "steppe", name: "Mammoth Steppe", where: "Northern Eurasia", period: "Quaternary", from: 0.3e6, to: 12000, at: { pleistocene: [160, 18] }, fauna: ["elas", "mglo"] },
  { id: "labrea",    name: "La Brea Tar Pits", where: "Los Angeles, USA", period: "Quaternary", from: 50000, to: 12000, at: { pleistocene: [55, 35] }, fauna: ["smil", "dire", "mast"] },
  { id: "lujan",     name: "Luján Formation", where: "Buenos Aires, Argentina", period: "Quaternary", from: 21000, to: 12000, at: { pleistocene: [92, 95] }, fauna: ["mega", "macr", "doed"] },
  { id: "berelyokh", name: "Berelyokh Mammoth Graveyard", where: "Yakutia, Russia", period: "Quaternary", from: 15000, to: 12000, at: { pleistocene: [182, 9] }, fauna: ["mamm"] },
  { id: "maresonges", name: "Mare aux Songes", where: "Mauritius", period: "Quaternary", from: 4300, to: 4100, at: { holocene: [170, 83] }, fauna: ["dodo"] },
  { id: "funkisland", name: "Funk Island", where: "Newfoundland, Canada", period: "Quaternary", from: 500, to: 225, at: { holocene: [100, 22] }, fauna: ["gauk"] },
  { id: "commander", name: "Commander Islands", where: "Bering Sea", period: "Quaternary", from: 283, to: 256, at: { holocene: [214, 18] }, fauna: ["stel"] },
  { id: "tasmania", name: "Tasmania", where: "Australia", period: "Quaternary", from: 220, to: 90, at: { holocene: [217, 101] }, fauna: ["thyl"] },
];

// Ground clutter the player can place (decor.js). from: whose pictures it uses in art/ground/details.png (a biome, or park);
// looks: which of them. One with sprites stands on its own instead, at its own size: its looks go through the sprites, then
// through them again flipped. water: "edge" goes on land or shallow water, "open" only with water all around it, "sea" on the bottom of a tank (salt: not a freshwater one; fresh: only a freshwater one); left out,
// land only. sways: how far its top swings in the water, px. shallow: its picture
// in a tank that's only shallow, where the usual one would stick out of the water. flat: lies under everything that walks. price: PRICE.decor if left out. menu: its list in the build menu, and biome its tab there if that list has one for each biome. Saves hold a piece by its place in this list and its look: only add at the end.
export const DECOR = {
  lawn:      { name: "Lawn Tuft", from: "park", looks: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10], menu: "grass" },
  grass:     { name: "Green Grass", from: "temperate", looks: [0, 1], menu: "grass" },
  golden:    { name: "Golden Grass", from: "grassland", looks: [0, 1, 4, 6, 7, 8], menu: "grass" },
  scrub:     { name: "Dry Scrub", from: "grassland", looks: [3, 2], menu: "grass" },
  marsh:     { name: "Marsh Grass", from: "wetland", looks: [1, 4, 7], menu: "grass" },
  cattail:   { name: "Small Cattails", from: "wetland", looks: [0], menu: "grass" },
  sage:      { name: "Desert Sage", from: "desert", looks: [2, 3, 8], menu: "grass" },
  frost:     { name: "Frosty Grass", from: "tundra", looks: [6, 7, 8, 9], menu: "grass" },
  heath:     { name: "Heath", from: "tundra", looks: [4, 5], menu: "grass" },
  fern:      { name: "Fern", from: "temperate", looks: [3, 2], menu: "leaves" },
  clover:    { name: "Clover", from: "temperate", looks: [9, 10, 11], menu: "leaves" },
  sprout:    { name: "Sprouts", from: "none", looks: [9, 10, 11], menu: "leaves" },
  jungle:    { name: "Jungle Leaves", from: "tropical", looks: [6, 5, 7, 1, 3], menu: "leaves" },
  leaves:    { name: "Fallen Leaves", from: "temperate", looks: [6, 7], menu: "leaves" },
  redleaf:   { name: "Red Leaves", from: "tropical", looks: [9, 10, 11], menu: "leaves" },
  mushroom:  { name: "Mushrooms", from: "temperate", looks: [8], menu: "leaves" },
  moss:      { name: "Moss", from: "wetland", looks: [6, 8, 9, 10, 11], menu: "leaves" },
  lichen:    { name: "Lichen", from: "boreal", looks: [3, 5, 2, 4], menu: "leaves" },
  stone:     { name: "Brown Stones", from: "none", looks: [2, 1, 0], menu: "rocks" },
  sandstone: { name: "Sandstone", from: "desert", looks: [0, 5, 7, 9, 10], menu: "rocks" },
  greystone: { name: "Grey Stones", from: "tundra", looks: [1, 0, 2, 3], menu: "rocks" },
  mossrock:  { name: "Mossy Rocks", from: "temperate", looks: [4, 5], menu: "rocks" },
  wetstone:  { name: "Wet Stones", from: "wetland", looks: [5], menu: "rocks" },
  mound:     { name: "Dirt Mound", from: "none", looks: [5, 3, 4], menu: "rocks" },
  stick:     { name: "Fallen Stick", from: "none", looks: [6, 7, 8], menu: "rocks" },
  pinecone:  { name: "Pinecone", from: "boreal", looks: [1, 0], menu: "rocks" },
  snow:      { name: "Snow Patch", from: "tundra", looks: [10, 11], menu: "rocks" },
  reeds:     { name: "Common Reeds", sprites: ["art/plants/reeds.png"], looks: [0, 1], water: "edge", price: 40, menu: "modern", biome: "wetland", tip: "Shallow water or land.", color: "#6f8f4a" },
  bulrush:   { name: "Cattails", sprites: ["art/plants/cattails.png"], looks: [0, 1], water: "edge", price: 40, menu: "modern", biome: "wetland", tip: "Shallow water or land.", color: "#5f7f3a" },
  lilypad:   { name: "Lily Pads", sprites: ["art/plants/lilypads-1.png", "art/plants/lilypads-2.png"], looks: [0, 1, 2, 3], water: "open", price: 50, flat: true, menu: "modern", biome: "wetland", tip: "Open water, shallow or deep.", color: "#677642" },
  kelp:     { name: "Giant Kelp", sprites: ["art/plants/kelp.png"], shallow: "art/plants/kelp-young.png", cleans: 0.5, use: "hide", looks: [0, 1], water: "sea", salt: true, sways: 3, price: 80, menu: "water", tip: "Grows on the bottom of a saltwater exhibit. Animals swim through it.", color: "#c9ae1a" },
  coral:    { name: "Coral", sprites: ["art/plants/coral.png", "art/plants/coral-pink.png", "art/plants/coral-yellow.png"], use: "nose", looks: [0, 1, 2, 3, 4, 5], water: "sea", salt: true, price: 80, menu: "water", tip: "Grows on the bottom of a saltwater exhibit. Animals swim over it.", color: "#f07a10" },
  sealily:  { name: "Sea Lilies", sprites: ["art/plants/sea-lilies.png"], shallow: "art/plants/sea-lilies-young.png", cleans: 0.5, use: "nose", looks: [0, 1], water: "sea", salt: true, sways: 2, price: 80, menu: "water", tip: "Grow on the bottom of a saltwater exhibit. Animals swim through them.", color: "#d8452a" },
  tapegrass: { name: "Tape Grass", sprites: ["art/plants/tapegrass.png"], shallow: "art/plants/tapegrass-young.png", cleans: 0.5, use: "hide", looks: [0, 1], water: "sea", fresh: true, sways: 3, price: 80, menu: "water", tip: "Grows on the bottom of a freshwater exhibit. Animals swim through it.", color: "#6fa62c" },
  stonewort: { name: "Stonewort", sprites: ["art/plants/stonewort.png"], cleans: 0.5, looks: [0, 1], water: "sea", fresh: true, sways: 1, price: 80, menu: "water", tip: "Grows on the bottom of a freshwater exhibit. Animals swim over it.", color: "#7fa53a" },
  swordplant: { name: "Amazon Sword", sprites: ["art/plants/swordplant.png"], cleans: 0.5, looks: [0, 1], water: "sea", fresh: true, sways: 1, price: 80, menu: "water", tip: "Grows on the bottom of a freshwater exhibit. Animals swim over it.", color: "#6ca02c" },
  tigerlotus: { name: "Red Tiger Lotus", sprites: ["art/plants/tigerlotus.png"], cleans: 0.5, looks: [0, 1], water: "sea", fresh: true, sways: 1, price: 80, menu: "water", tip: "Grows on the bottom of a freshwater exhibit. Animals swim over it.", color: "#9a2b3f" },
};
export const DECOR_IDS = Object.keys(DECOR);

// Staff traits. walk, work, carry, learn: multipliers on walking speed, how long a job takes, food a trip and experience; danger: on the time
// jobs take with animals of DANGEROUS or more; calm: stress taken off a pen's animals an hour while with them, and five times that a meal; cheer: fun
// given to guests within a few tiles an hour. cost: on the hiring price. flaw: one nobody asks for. roles: only these jobs.
export const TRAITS = {
  quick: { name: "Quick feet", icon: "path", walk: 1.3, cost: 1.2 },
  handy: { name: "Handy", icon: "hammer", work: 0.7, cost: 1.2 },
  strong: { name: "Strong", icon: "crate", carry: 1.5, roles: ["keeper", "aquarist"], cost: 1.2 },
  gentle: { name: "Gentle", icon: "heart", calm: 1.5, roles: ["keeper", "aquarist"], cost: 1.2 },
  learner: { name: "Fast learner", icon: "flask", learn: 1.6, cost: 1.1 },
  favorite: { name: "Crowd favorite", icon: "happy", cheer: 0.6, cost: 1.15 },
  brave: { name: "Predator pro", icon: "alert", danger: 0.6, roles: ["keeper", "guard", "aquarist"], cost: 1.25 },
  clumsy: { name: "Clumsy", icon: "meh", work: 1.5, flaw: true, cost: 0.6 },
  slow: { name: "Takes it easy", icon: "sun", walk: 0.8, flaw: true, cost: 0.6 },
};
// What an animal is like (quirks.js). It never gets two of the same kind. Fields multiply its numbers, except lie, which adds:
// eat, play: how much it wants to; squeeze: how soon it shoves in at a full feeder; lie: how much it likes lying down (a fish: hovering);
// walk: speed; stress: how high its stress goes; fence: how readily it goes for the fence; rain, storm, snow: how much it minds being out in it; show: fun it gives guests;
// lead: likelier to lead a herd; stray: how often it leaves its company; likes, clash: traits it gets on with or not; warm (adds): gets on with anyone.
export const ANIMAL_TRAITS = {
  greedy: { name: "Greedy", icon: "meat", kind: "food", eat: 1.5, squeeze: 1.7, clash: ["greedy"] },
  playful: { name: "Playful", icon: "ball", kind: "play", play: 1.5, likes: ["playful", "restless"] },
  showoff: { name: "Show-off", icon: "star", kind: "guests", show: 1.3, clash: ["showoff"] },
  lazy: { name: "Lazy", icon: "moon", kind: "energy", lie: 8, walk: 0.85, likes: ["lazy"], clash: ["restless"] },
  restless: { name: "Restless", icon: "path", kind: "energy", lie: -8, walk: 1.2, stray: 2 },
  bold: { name: "Bold", icon: "fence", kind: "nerve", fence: 1.15, stress: 0.9, rain: 0, storm: 0.7, lead: 2, stray: 1.5, clash: ["bold"] },
  skittish: { name: "Skittish", icon: "alert", kind: "nerve", stress: 1.25, rain: 2, storm: 1.3, walk: 1.1, stray: 0.3, likes: ["skittish"] },
  easygoing: { name: "Easygoing", icon: "sun", kind: "nerve", stress: 0.75, warm: 0.25 },
};
export const NAMES = ("Ada Alma Amir Bea Bo Bruno Cleo Dev Dot Eli Emi Enzo Fern Finn Gus Hana Hugo Ida Ines Iris Ivo Jade Jonah June Kai Kit Leo Lena Lola Lou "
  + "Mabel Marco Maya Milo Mina Moss Nadia Nell Nico Noor Olive Omar Oscar Otis Pearl Pip Priya Quinn Rafa Remy Rosa Ruth Sam Sana Silas Sol Tess Theo Uma Vera Walt Wes Yuki Zara Zeke").split(" ");

// What a guest came to see: species whose fields all fit (a range of numbers, or a list). kill: how they take seeing one (GUESTS.kill), if not like most.
export const TASTES = {
  hunters: { name: "Big hunters", fits: { danger: [3, 5] }, kill: "love" },
  giants: { name: "Giants", fits: { size: [4, 5] } },
  little: { name: "Little oddballs", fits: { size: [1, 2] } },
  gentle: { name: "Gentle animals", fits: { danger: [1, 2] }, kill: "hate" },
  water: { name: "Water animals", fits: { moves: ["swim", "both"] } },
  crawly: { name: "Creepy crawlies", fits: { legs: ["many"] } },
};
// What can bug a guest. The first five are the needs buildings serve; far: there is one, out of reach. say: what they say of it.
export const GRUMBLES = {
  hunger: { text: "Nothing to eat.", far: "Can't reach the food.", icon: "meat", say: ["I'm starving and there's no food.", "Bring your own lunch."] },
  thirst: { text: "Nothing to drink.", far: "Can't reach a drink.", icon: "drop", say: ["I'd have paid anything for a drink.", "Not one drink in the whole park."] },
  bladder: { text: "No restroom.", far: "Can't reach a restroom.", icon: "toilet", say: ["Where are the restrooms?!", "Great animals. No restroom."] },
  tired: { text: "Nowhere to sit.", far: "Can't reach a bench.", icon: "seat", say: ["My feet are killing me.", "Not a bench in sight."] },
  litter: { text: "No bins.", far: "No bin close by.", icon: "meh", say: ["I carried a wrapper all day.", "Not a bin in sight."] },
  mess: { text: "Litter everywhere.", icon: "broom", say: ["I waded through napkins.", "A wrapper followed me all day.", "Extinct animals, living garbage."] },
  grime: { text: "Dirty restrooms.", icon: "toilet", say: ["I held it for three hours.", "I've seen things in there. Not animals.", "Something in that restroom was ALIVE.", "I wiped my feet on the way OUT."] },
  gift: { text: "No souvenirs.", far: "Can't reach the souvenirs.", icon: "bag", say: ["I wanted a souvenir.", "Nothing to take home for the kids."] },
  sad: { text: "Unhappy animals.", icon: "meh", say: ["Those poor animals.", "The animals looked miserable."] },
  protest: { text: "Protesters.", icon: "sad", say: ["I came to see animals, not a protest.", "They had signs. They had a point.", "Had to explain a picket line to a six year old."] },
  kill: { text: "Saw a kill.", icon: "sad", say: ["It ATE him. In front of my kids!", "I came for the cute ones. I left in tears.", "Why would you put those two together?!", "We don't talk about what we saw."] },
  attack: { text: "Saw a diver attacked.", icon: "alert", say: ["It went for the DIVER.", "They got out. BARELY.", "I thought it was part of the show. It was not."] },
  few: { text: "Not much to see.", icon: "meh", say: ["Is that all of it?", "I'd seen it all in no time."] },
  price: { text: "Pricey tickets.", icon: "ticket", say: ["They want how much for this?", "Not worth the ticket."] },
  costly: { text: "Pricey shops.", icon: "coin", say: ["For THAT much? I'll starve.", "Everything costs a fortune in there."] },
  line: { text: "Long lines.", icon: "guest", say: ["I spent the whole day in line.", "That line never moved."] },
  crowd: { text: "Too crowded.", icon: "guest", say: ["I saw a lot of the backs of heads.", "You couldn't move in there."] },
  death: { text: "Saw someone killed.", icon: "alert", say: ["It ATE a guy. An actual guy.", "There was a man there. Then there wasn't.", "We came for a nice day out. Someone DIED."] },
  slam: { text: "Saw someone slammed.", icon: "alert", say: ["It picked him up. By his FEET.", "Five times. It slammed him FIVE times.", "It stopped. It looked at him. Then it did it AGAIN."] },
  swat: { text: "Saw someone swatted.", icon: "alert", say: ["He went SIDEWAYS.", "He bounced. TWICE.", "I heard it from the gift shop.", "It turned its back on him. He thought it was over."] },
  butt: { text: "Saw someone eaten.", icon: "alert", say: ["It knocked him right out of his SHOES.", "His shoes were still standing there.", "It ran him DOWN. Like a BULL.", "He was WAVING. The whole way down."] },
  pounce: { text: "Saw someone eaten.", icon: "alert", say: ["It FLEW. Feet first. Right into his back.", "It shook him like a dog with a SOCK.", "It just walked off with him. Like LUNCH.", "There's one shoe. ONE."] },
  plow: { text: "Saw someone eaten.", icon: "alert", say: ["It PLOWED him. Like a FIELD.", "I heard it CHEWING.", "It went back for the SHOE.", "There was nothing left. NOTHING."] },
  thresh: { text: "Saw someone eaten.", icon: "alert", say: ["Her legs were still RUNNING.", "It beat him on the ground like a RUG.", "It let go. Then it ROARED at him.", "You could hear that roar at the GATE."] },
  drag: { text: "Saw someone eaten.", icon: "alert", say: ["It dragged him BACKWARDS.", "He left CLAW marks. The GUY did.", "It had him by the ANKLE.", "I heard the crunch. All THREE of them."] },
  strike: { text: "Saw someone eaten.", icon: "alert", say: ["ONE peck. That was all it needed.", "Right on top of the HEAD.", "It hit him like a PICKAXE.", "Then it was all just DUST."] },
  chomp: { text: "Saw a diver eaten.", icon: "alert", say: ["Three gulps. I COUNTED.", "It burped up a FLIPPER.", "They looked right at each other first.", "My kid asked when the diver's coming back out."] },
  thrash: { text: "Saw a diver eaten.", icon: "alert", say: ["It shook them like a RAG.", "It spat the air tank OUT.", "I felt that through the GLASS.", "The diver just went all floppy."] },
  crunch: { text: "Saw a diver eaten.", icon: "alert", say: ["They never even turned AROUND.", "It bit the air tank. The TANK.", "ONE bite. That was all it needed.", "It just hung there. Chewing."] },
  roll: { text: "Saw a diver eaten.", icon: "alert", say: ["I thought it was a LOG.", "It just kept SPINNING.", "Five times round. They both went.", "The flippers went in LAST."] },
  hook: { text: "Saw a diver eaten.", icon: "alert", say: ["It ate them in INSTALLMENTS.", "The MASK got away.", "They were swimming SO hard.", "Every bite, a bit less diver."] },
  loose: { text: "An animal got loose!", icon: "alert", say: ["IT GOT OUT!", "Never. Again."] },
};
// Everything else they say. {a}: the animal they liked best.
export const SAYS = {
  loved: ["I could watch the {a} all day!", "The {a} was the best part.", "Worth it for the {a} alone.", "Did you SEE the {a}?!", "I'm telling everyone about the {a}."],
  hunt: ["I saw a {a} hunt! For REAL!", "The {a} got one right in front of us!", "There was a cloud of dust, then just bones. TEN OUT OF TEN.", "Go at feeding time. Trust me."],
  gasp: ["Did that just HAPPEN?", "I can't look. I'm looking.", "Whoa. WHOA."],
  liked: ["The {a} was pretty neat.", "Never seen a {a} before.", "A nice day out."],
  fine: ["It was all right.", "A nice walk, anyway."],
  new: ["Just got here!", "Where should I go first?", "What's that smell?"],
};
