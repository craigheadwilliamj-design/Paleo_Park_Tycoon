// Research and the labs. Guests looking at animals (and scientists studying them) earn research points, which buy technologies there and then. The Time
// Travel Lab's drones fly to a stretch of time and bring back random DNA samples of what lived then, each filling in part of a genome; the first
// one discovers the animal. With Plant Samples they bring plant DNA too, and a plant with a whole genome is for sale in the Nature menu. The Genetics Lab's geneticists clone an animal once its genome is complete, and the clone arrives in a crate. No DOM;
// world.js wraps the commands. What there is to research, and when each species lived, is progress.js.
import { DAY_MIN, SCIENCE } from "./config.js";
import { SPECIES, SEAS, SITES, PERIODS, BUILDINGS, TIMELINE_FLOOR, TIMELINE_MAPS } from "./data.js";
import { TECHS, AGES, START_PERIODS, BUILD_TECH, FENCE_TECH, TOOL_TECH, PLANTS } from "./progress.js";
import { newAnimal, crateBeside } from "./animals.js";
import { rand, chance } from "./rng.js";
import { afford, charge } from "./money.js";

const noPoints = () => ({ guests: 0, scientists: 0 });
// points: research points in hand; earned: { today, last } by who earned them; done: technologies bought; periods: open since the park began; full: the bell has said there's no room for more points;
// waters: seas sampled; found: species discovered; early: species -> the stars it needed when an older save found it, if it needs more now; genome: species -> %; plants: the same for prehistoric plants (any at all: found); studied: when a scientist last looked at each.
export const newScience = () => ({
  points: 0, earned: { today: noPoints(), last: noPoints() }, done: [], periods: [...START_PERIODS], full: false, waters: {}, studied: {},
  crew: [], drones: 0, found: {}, early: {}, genome: {}, plants: {}, trips: [], clones: [], reports: [],
});
const REPORTS_KEPT = 12;

// Park minutes since day 1 began: the clock every job is stamped with.
export const nowMin = state => (state.day - 1) * DAY_MIN + state.clock;
const lerp = (a, b, t) => a + (b - a) * t;
const period = id => PERIODS.find(p => p.id === id);

// ---- time ----
// Every epoch, oldest first: {name, from, to (years ago), period, pi (period index), ej (epoch index in its period), map}.
// Each ends where the next begins, the last at TIMELINE_FLOOR.
export const EPOCHS = PERIODS.flatMap((p, pi) => p.epochs.map(([name, from], ej) => ({ name, from, period: p.id, pi, ej })))
  .map((e, i, all) => ({ ...e, to: i + 1 < all.length ? all[i + 1].from : TIMELINE_FLOOR, map: TIMELINE_MAPS[e.name] || TIMELINE_MAPS[e.period] }));
export const epochsOf = periodId => EPOCHS.filter(e => e.period === periodId);
export const epochOf = years => EPOCHS.find(e => years <= e.from && years > e.to) || EPOCHS[EPOCHS.length - 1];
// The timeline slider: u from 0 (the oldest) to 1 (today). One equal bar a period, split equally into its epochs,
// a log scale of years inside each epoch.
export function yearsAt(u) {
  u = Math.max(0, Math.min(1 - 1e-9, u));
  const n = PERIODS.length, pi = Math.floor(u * n), k = PERIODS[pi].epochs.length, f = (u * n - pi) * k, ej = Math.floor(f);
  const e = EPOCHS.find(x => x.pi === pi && x.ej === ej);
  return { years: e.from * Math.pow(e.to / e.from, f - ej), epoch: e };
}
export function uAt(years) {
  const e = epochOf(years), t = Math.log(years / e.from) / Math.log(e.to / e.from);
  return (e.pi + (e.ej + t) / PERIODS[e.pi].epochs.length) / PERIODS.length;
}
// Where a drone can be sent, by name: a whole period (level 0), an epoch (1) or an age (2). { id, level, period, epoch, from, to }.
export const INTERVALS = Object.fromEntries([
  ...PERIODS.map(p => { const all = epochsOf(p.id); return { id: p.id, level: 0, period: p.id, epoch: "", from: all[0].from, to: all[all.length - 1].to }; }),
  ...EPOCHS.map(e => ({ id: e.name, level: 1, period: e.period, epoch: e.name, from: e.from, to: e.to })),
  ...EPOCHS.flatMap(e => (AGES[e.name] || []).map(([id, from], i, all) => ({ id, level: 2, period: e.period, epoch: e.name, from, to: i + 1 < all.length ? all[i + 1][1] : e.to }))),
].map(iv => [iv.id, iv]));
export const agesOf = epoch => Object.values(INTERVALS).filter(iv => iv.level === 2 && iv.epoch === epoch);
// The pools a drone draws from: the species and the plants of that period (each has one, the same as its tab on the shelf) alive in some part of it. Art has nothing to do with it.
export const speciesIn = iv => Object.keys(SPECIES).filter(sp => SPECIES[sp].period === iv.period && SPECIES[sp].range[0] > iv.to && SPECIES[sp].range[1] < iv.from);
export const plantsIn = iv => Object.keys(PLANTS).filter(id => BUILDINGS[id].period === iv.period && PLANTS[id].range[0] > iv.to && PLANTS[id].range[1] < iv.from);
// Fossil sites, for the map to show where the animals found so far are known from. Nothing goes by them.
export const sitesIn = ep => SITES.filter(s => s.from > ep.to && s.to < ep.from && s.at && s.at[ep.map]);

// ---- stars ----
// The park has, or has ever had, the stars for something (always, in sandbox mode).
export const hasStars = (state, n) => !!state.sandbox || state.prestige.best + 1e-9 >= (n || 0);
export const needsStars = n => `Needs ${n} ${n === 1 ? "star" : "stars"}.`;
// What a species needs, to be found and to be cloned, and whether the park can find it: once found, always.
export const starsFor = (state, sp) => state.science.early[sp] ?? SPECIES[sp].stars ?? 0;
export const findable = (state, sp) => isFound(state, sp) || genomeOf(state, sp) > 0 || hasStars(state, starsFor(state, sp));
// Why a building with `stars` is still locked, or "". Stars open it for good, with no research.
export const starProblem = (state, def) => hasStars(state, def.stars) ? "" : needsStars(def.stars);

// ---- research ----
export const hasTech = (state, id) => state.science.done.includes(id);
// Whether a building still has to be researched (never in sandbox mode), and why one can't be built yet, or "".
export const unlearned = (state, id) => !!BUILD_TECH[id] && !state.sandbox && !hasTech(state, BUILD_TECH[id]);
export const buildProblem = (state, id, def) => unlearned(state, id) ? "Not researched yet." : plantProblem(state, id) || starProblem(state, def);
// The same for a fence.
export const fenceProblem = (state, id) => !FENCE_TECH[id] || state.sandbox || hasTech(state, FENCE_TECH[id]) ? "" : "Not researched yet.";
// And for a fence tool (the feeding chute).
export const toolProblem = (state, tool) => !TOOL_TECH[tool] || state.sandbox || hasTech(state, TOOL_TECH[tool]) ? "" : "Not researched yet.";
// A prehistoric plant is sold once its genome is whole (always, in sandbox mode).
export const plantGenome = (state, id) => PLANTS[id].starter ? 100 : state.science.plants[id] || 0;
export const plantProblem = (state, id) => !Object.hasOwn(PLANTS, id) || state.sandbox || plantGenome(state, id) >= 100 ? "" : plantGenome(state, id) ? "Genome incomplete." : "Not discovered yet.";
// The sum of an effect over every technology bought.
const sums = new WeakMap();
export function effect(state, key) {
  const done = state.science.done, was = sums.get(done);
  if (was && was.n === done.length) return was.all[key] || 0;
  const all = {}; for (const id of done) for (const [k, v] of Object.entries(TECHS[id]?.effect || {})) all[k] = (all[k] || 0) + v;
  sums.set(done, { n: done.length, all }); return all[key] || 0;
}
// Is what it comes after bought? `any`: one of them will do.
export const techReady = (state, t) => t.needs[t.any ? "some" : "every"](n => hasTech(state, n)) || !t.needs.length;
export const hasPoints = (state, n) => !!state.sandbox || state.science.points + 1e-9 >= n;
// The most points the park can hold. Points already past it (from older saves) are kept, but no more come in until they're spent.
export const pointsRoom = state => state.sandbox ? Infinity : SCIENCE.points.hold + effect(state, "hold");
export const pointsFull = state => state.science.points + 1e-9 >= pointsRoom(state);
// Why a technology can't be bought now, or "".
export function researchProblem(state, id) {
  const t = Object.hasOwn(TECHS, id) && TECHS[id];
  if (!t) return "No such research.";
  if (hasTech(state, id) || t.opens && state.science.periods.includes(t.opens)) return "Already done.";
  const missing = techReady(state, t) ? [] : t.needs.filter(n => !hasTech(state, n));
  if (missing.length) return `Needs ${missing.map(n => TECHS[n].name).join(t.any ? " or " : " and ")}.`;
  if (t.cost > pointsRoom(state) && !hasPoints(state, t.cost)) return "Costs more points than the park can hold.";
  return hasPoints(state, t.cost) ? "" : "Not enough research points.";
}
// Buy one: paid for and working at once, for good.
export function buyTech(state, id) {
  if (!state.sandbox) state.science.points = Math.max(0, state.science.points - TECHS[id].cost);
  state.science.done = [...state.science.done, id];
}
export const researchValue = sp => SPECIES[sp].research;
// Points past what the park can hold are lost.
function earn(state, n, who) { n = Math.max(0, Math.min(n, pointsRoom(state) - state.science.points)); state.science.points += n; state.science.earned.today[who] += n; }
// A guest has finished looking at these animals: each kind there counts once, however many of it there are, and for less each time this guest has seen it before today. more: what a board beside it adds (signs.js).
export function guestStudies(state, gst, animals, more = 0) {
  gst.studied = gst.studied || {};
  for (const sp of new Set(animals.map(a => a.sp))) {
    const times = gst.studied[sp] || 0; gst.studied[sp] = times + 1;
    earn(state, researchValue(sp) * SCIENCE.points.view * Math.pow(SCIENCE.points.repeat, times) * (1 + more), "guests");
  }
}
// How much there is to learn from another look at a species, 0 to 1: it comes back over SCIENCE.points.again days.
export const freshness = (state, sp) => { const at = state.science.studied[sp]; return at === undefined ? 1 : Math.max(0, Math.min(1, (nowMin(state) - at) / (SCIENCE.points.again * DAY_MIN))); };
// The one of these species most worth a scientist's time, and what they'd learn.
export const bestStudy = (state, animals) => [...new Set(animals.map(a => a.sp))].map(sp => ({ sp, worth: researchValue(sp) * freshness(state, sp) })).sort((a, b) => b.worth - a.worth)[0] || null;
// A scientist has finished watching a pen.
export function scientistStudies(state, animals) {
  const best = bestStudy(state, animals); if (!best) return false;
  earn(state, best.worth * SCIENCE.points.observe * (1 + effect(state, "studyMore")), "scientists");
  state.science.studied[best.sp] = nowMin(state); return true;
}
export function scienceNight(state) { const e = state.science.earned; e.last = e.today; e.today = noPoints(); }

export const crewOf = (state, role) => state.science.crew.filter(c => c.role === role);
const labBuilt = (state, lab) => state.buildings.some(b => BUILDINGS[b.type].lab === lab);

// ---- the Time Travel Lab ----
// 0 for the smallest animal, 1 for the largest, on a log scale of body length.
export function sizeOf(sp) {
  const [a, b] = SCIENCE.sizeLen, l = SPECIES[sp].len;
  return Math.max(0, Math.min(1, Math.log(l / a) / Math.log(b / a)));
}
export const periodOpen = (state, id) => state.science.periods.includes(id) || hasTech(state, `cal:${id}`);
export const precision = state => effect(state, "precision");
export const scouting = state => effect(state, "scouting");
// What drones do now: samples a trip, % of a genome each, the chance a sample is the animal they were sent after (0: can't be sent after one).
export const samplesOf = state => SCIENCE.samples + effect(state, "samples");
export const plantSamples = state => effect(state, "plants");   // plant samples a trip, on top of the animals'
export const qualityOf = state => SCIENCE.quality + effect(state, "quality");
export const lockOdds = state => SCIENCE.lock[Math.min(effect(state, "lock"), SCIENCE.lock.length - 1)];
// In sandbox mode (state.sandbox) trips and clones finish at once.
export const tripDays = (state, iv) => state.sandbox ? 0 : period(iv.period).days * (1 - effect(state, "tripTime"));
export const tripCost = iv => Math.round(period(iv.period).trip * SCIENCE.tripCost / 10) * 10;
export const tripOdds = iv => Math.max(0, Math.min(1, 1 - SCIENCE.fail - period(iv.period).risk));   // that it comes back with anything
export const freeDrones = state => state.science.drones - state.science.trips.length;
export const nextDronePrice = state => Math.round(SCIENCE.drones.price * Math.pow(SCIENCE.drones.growth, Math.max(0, state.science.drones - 1)));
// A starter's is whole from the beginning, so drones never bring back its DNA.
export const genomeOf = (state, sp) => SPECIES[sp].starter ? 100 : state.science.genome[sp] || 0;
export const isFound = (state, sp) => !!(state.science.found[sp] || SPECIES[sp].starter);
// How much of an animal to show: 2 its name, 1 only its shape, 0 nothing. Scouting shows what hasn't been found; it finds nothing.
export const knownAs = (state, sp) => isFound(state, sp) || scouting(state) >= 3 ? 2 : scouting(state) >= 2 ? 1 : 0;
export const incomplete = (state, iv) => speciesIn(iv).filter(sp => genomeOf(state, sp) < 100 && findable(state, sp));   // what a drone can bring DNA of now
export const waiting = (state, iv) => speciesIn(iv).filter(sp => !findable(state, sp));   // there, but not before the park has more stars
export const nextFind = (state, iv) => Math.min(...waiting(state, iv).map(sp => starsFor(state, sp)));   // the stars that bring the next of them
export const plantsLeft = (state, iv) => plantSamples(state) ? plantsIn(iv).filter(id => plantGenome(state, id) < 100) : [];
export const nothingNow = (state, iv) => !incomplete(state, iv).length && !plantsLeft(state, iv).length;   // nothing for a drone to bring back
export const recovered = (state, iv) => nothingNow(state, iv) && !waiting(state, iv).length;   // and nothing to come
// Whether a plant's name is known. Its shape always is: it's on its card in the Nature menu.
export const plantKnown = (state, id) => plantGenome(state, id) > 0 || scouting(state) >= 3;
export const canTarget = (state, iv, sp) => lockOdds(state) > 0 && genomeOf(state, sp) > 0 && genomeOf(state, sp) < 100 && speciesIn(iv).includes(sp);

// Why a drone can't go there (after one animal, if target is given), or "".
export function tripProblem(state, iv, target = "") {
  if (!iv) return "No such time.";
  if (!labBuilt(state, "timetravel")) return "No Time Travel Lab.";
  if (!periodOpen(state, iv.period)) return "Not calibrated.";
  if (iv.level > precision(state)) return `Needs ${TECHS[iv.level > 1 ? "precision2" : "precision1"].name}.`;
  if (!speciesIn(iv).length && !plantsLeft(state, iv).length) return "No animals known.";
  if (recovered(state, iv)) return "Fully recovered.";
  if (nothingNow(state, iv)) return needsStars(nextFind(state, iv));
  if (target) {
    if (!Object.hasOwn(SPECIES, target) || !speciesIn(iv).includes(target)) return "Not from this time.";
    if (!lockOdds(state)) return `Needs ${TECHS.lock1.name}.`;
    if (!genomeOf(state, target)) return "No DNA to go by.";
    if (genomeOf(state, target) >= 100) return "Genome complete.";
  }
  if (freeDrones(state) < 1) return "No free drone.";
  return afford(state, tripCost(iv)) ? "" : "Not enough money.";
}
// The lowest number (from 0) not in use: which drone flies a trip, which incubator grows a clone.
export const freeSlot = list => { let i = 0; while (list.some(x => x.slot === i)) i++; return i; };
// One trip, there and back, sent by the player. again: it repeats, which takes Autopilot and is only ever switched on by hand (World.repeatTrip).
export const canRepeat = state => effect(state, "autopilot") > 0;
export function sendTrip(state, iv, target = "", again = false) {
  const start = nowMin(state), trips = state.science.trips;
  charge(state, tripCost(iv)); state.books.today.science += tripCost(iv);
  trips.push({ id: state.nextId++, iv: iv.id, sp: target, again, slot: freeSlot(trips), start, end: start + tripDays(state, iv) * DAY_MIN });
}
// Which species a sample is from: likelier the commoner its DNA. Every one the park has the stars for, with a genome still to finish, has a chance; the rest are never drawn.
export const sampleWeight = sp => SCIENCE.rarity[(SPECIES[sp] || PLANTS[sp]).rarity - 1];
function draw(state, pool) {
  let at = rand(state) * pool.reduce((n, id) => n + sampleWeight(id), 0);
  return pool.find(id => (at -= sampleWeight(id)) < 0) || pool[pool.length - 1];
}
function drawSample(state, iv, target) {
  const pool = incomplete(state, iv);
  if (!pool.length) return "";
  if (target && genomeOf(state, target) < 100 && chance(state, lockOdds(state))) return target;
  return draw(state, pool);
}
// What a sample adds to a plant's genome: always between the least and the most for its size, nearer the most with better samples.
function plantWorth(state, id) {
  const [least, most] = SCIENCE.plants[PLANTS[id].size], better = Math.min(1, effect(state, "quality") * SCIENCE.plants.quality);
  return least + (most - least) * (better + (1 - better) * rand(state));
}
// The first DNA of a species: it's discovered for good, along with the water it lived in.
function discover(state, bus, sp) {
  const sc = state.science; sc.found[sp] = true;
  for (const s of SITES) if (s.sea && s.fauna.includes(sp) && !sc.waters[s.sea]) { sc.waters[s.sea] = true; bus.emit("notify", { text: `${SEAS[s.sea].name} water sample.` }); }
}
// A drone lands. Its report waits in the lab until dismissed: { id, slot, day, iv, sp (its target), failed, got: [{ sp, n: samples, from, to: genome %, fresh: just discovered }], plants: the same, with id for sp }.
function land(state, bus, t) {
  const sc = state.science, iv = INTERVALS[t.iv], r = { id: state.nextId++, slot: t.slot, day: state.day, iv: t.iv, sp: t.sp, failed: !chance(state, tripOdds(iv)), got: [] };
  if (!r.failed) for (let k = samplesOf(state); k > 0; k--) {
    const sp = drawSample(state, iv, t.sp); if (!sp) break;
    const from = genomeOf(state, sp), to = Math.min(100, Math.round((from + qualityOf(state) * (1 + (rand(state) * 2 - 1) * SCIENCE.spread)) * 10) / 10);
    let g = r.got.find(g => g.sp === sp);
    if (!g) r.got.push(g = { sp, n: 0, from, to, fresh: !isFound(state, sp) });
    g.n++; g.to = sc.genome[sp] = to;
    if (!sc.found[sp]) discover(state, bus, sp);
  }
  r.plants = [];
  if (!r.failed) for (let k = plantSamples(state); k > 0; k--) {
    const pool = plantsLeft(state, iv); if (!pool.length) break;
    const id = draw(state, pool), from = plantGenome(state, id), to = Math.min(100, Math.ceil((from + plantWorth(state, id)) * 10) / 10);
    let g = r.plants.find(g => g.id === id);
    if (!g) r.plants.push(g = { id, n: 0, from, to, fresh: !from });
    g.n++; g.to = sc.plants[id] = to;
  }
  sc.reports.unshift(r); sc.reports.length = Math.min(sc.reports.length, REPORTS_KEPT);
  const names = f => [...r.got.filter(f).map(g => SPECIES[g.sp].name), ...r.plants.filter(f).map(g => BUILDINGS[g.id].name)].join(", "), found = names(g => g.fresh), whole = names(g => g.to >= 100);
  bus.emit("notify", { text: [`Drone ${t.slot + 1} is back from the ${t.iv}${r.failed ? ", empty" : ""}.`, found && `${found} discovered.`, whole && `Genome complete: ${whole}.`].filter(Boolean).join(" ") });
}

// A trip on repeat goes straight back until its animal's genome, or everyone's from then, is complete, or the money runs short.
function goAgain(state, bus, t) {
  if (!t.again || !canRepeat(state) || state.sandbox) return;
  const iv = INTERVALS[t.iv], why = tripProblem(state, iv, t.sp);
  if (why) bus.emit("notify", { text: `Drone ${t.slot + 1} stopped repeating. ${why}` }); else sendTrip(state, iv, t.sp, true);
}

// ---- the Genetics Lab ----
export const incubators = state => labBuilt(state, "genetics") ? crewOf(state, "geneticist").length : 0;
export const cloneMinutes = (state, sp) => state.sandbox ? 0 : lerp(...SCIENCE.cloneDays, sizeOf(sp)) * (1 - effect(state, "cloneTime")) * DAY_MIN;
// What a clone costs now. It has to stay over what one sells for (ANIMAL.sell).
export const clonePrice = (state, sp) => Math.round(SPECIES[sp].price * (1 - effect(state, "cloneCut")) / 10) * 10;
export function cloneProblem(state, sp) {
  const s = SPECIES[sp];
  if (!s) return "No such animal.";
  if (!labBuilt(state, "genetics")) return "No Genetics Lab.";
  if (genomeOf(state, sp) < 100) return "Genome incomplete.";
  if (SCIENCE.cloneStars && !hasStars(state, starsFor(state, sp))) return needsStars(starsFor(state, sp));
  if (state.science.clones.length >= incubators(state)) return crewOf(state, "geneticist").length ? "No free incubator." : "No geneticists.";
  if (!afford(state, clonePrice(state, sp))) return "Not enough money.";
  return "";
}

// ---- the tick ----
// Runs every sim step: drones land, clones hatch into crates.
export function scienceTick(state, bus) {
  const sc = state.science, now = nowMin(state), full = pointsFull(state);
  if (full && !sc.full) bus.emit("notify", { text: "No room for more research points." });
  sc.full = full;
  for (const t of sc.trips.filter(t => t.end <= now)) { sc.trips = sc.trips.filter(x => x !== t); land(state, bus, t); goAgain(state, bus, t); }
  for (const c of sc.clones.filter(c => c.end <= now)) {
    sc.clones = sc.clones.filter(x => x !== c);
    const a = newAnimal(state, c.sp, 0); a.crated = true; crateBeside(state, a); state.animals.push(a);
    bus.emit("notify", { text: `${a.name} clone is ready in a crate.` });
  }
}

// Geneticists' wages and lab upkeep, paid every night.
export const scienceBill = state => state.science.crew.reduce((n, c) => n + SCIENCE.crew[c.role].wage, 0)
  + state.buildings.reduce((n, b) => n + (BUILDINGS[b.type].upkeep || 0), 0);
