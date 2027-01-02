// Saving: the state as JSON, typed-array grid layers as base64. Derived data is rebuilt on load.
// Every save carries a version; migrate() brings older saves up to date one version at a time.
import { blankGuest } from "./parties.js";
import { newRide } from "./rides.js";
import { newWater } from "./water.js";
import { crateUp } from "./animals.js";
import { SAVE_VERSION, F_CHUTE, PRICE, MAP_W, MAP_H } from "./config.js";
import { doorstep } from "./dens.js";
import { newGrid, autoRot, clearTile, bldTiles, bldSize, frontTiles, walkable, neighbours, idx, isFence, fenceId } from "./grid.js";
import { newScience } from "./science.js";
import { newPrestige } from "./prestige.js";
import { newOpinion } from "./opinions.js";
import { newHr, newPerson, newFaces } from "./people.js";
import { newSelf } from "./quirks.js";
import { crateBeside } from "./animals.js";
import { FENCE_IDS, BUILDINGS, SITES, PERIODS, SPECIES, FENCES, BIOMES, GRUMBLES, SAYS } from "./data.js";
import { TECHS, BUILD_TECH, FENCE_TECH, TOOL_TECH, PLANTS } from "./progress.js";
import { S_BUILDING, S_PATH } from "./config.js";
import { rebuildExhibits } from "./exhibits.js";

const LAYERS = { water: Uint8Array, struct: Uint8Array, fence: Uint8Array, cond: Uint8Array, flags: Uint8Array, bld: Int32Array, decor: Uint16Array, ex: Int32Array };

function toB64(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(str, Type) {
  const bytes = typeof Buffer !== "undefined" ? new Uint8Array(Buffer.from(str, "base64")) : Uint8Array.from(atob(str), c => c.charCodeAt(0));
  return new Type(bytes.buffer, bytes.byteOffset, bytes.byteLength / Type.BYTES_PER_ELEMENT);
}

export function serialize(state) {
  const g = state.grid, grid = { w: g.w, h: g.h };
  for (const k of Object.keys(LAYERS)) grid[k] = toB64(g[k]);
  return JSON.stringify({ ...state, grid });
}

// w, h: the size a park from before version 23 grows to.
export function deserialize(text, w = MAP_W, h = MAP_H) {
  const raw = JSON.parse(text);
  const g = newGrid(raw.grid.w, raw.grid.h);
  for (const [k, Type] of Object.entries(LAYERS)) if (raw.grid[k]) g[k].set(fromB64(raw.grid[k], Type));
  const s = migrate({ ...raw, grid: g }, w, h);
  s.guests = s.guests.map(m => Object.assign(blankGuest(), m));
  return s;
}

// v10 -> v11: research tracks, researchers and site scouting became research points, technologies and expeditions to a time. Nothing unlocked is lost: finished steps
// become the technologies nearest to them, fences stay open, and any period with a scouted site or a known animal stays open. Genomes carry
// over untouched. A drone that was out is on its way back from the same period; researchers are let go.
const BECAME = { dronemk2: "capacity1", dronemk3: "quality1", dronemk4: "capacity2" };
function pointsScience(s) {
  const old = s.science, seen = SITES.filter(x => (old.seen || {})[x.id]), known = Object.keys(SPECIES).filter(sp => (old.found || {})[sp] || (old.genome || {})[sp] > 0);
  const now = { ...newScience(), crew: (old.crew || []).filter(c => c.role === "geneticist").map(({ id, role }) => ({ id, role })), drones: old.drones || 0, found: { ...old.found }, genome: { ...old.genome }, clones: old.clones || [] };
  for (const sp of known) now.found[sp] = true;
  for (const id of old.done || []) { const t = BECAME[id] || FENCE_TECH[id] || id; if (TECHS[t] && !now.done.includes(t)) now.done.push(t); }
  now.periods = PERIODS.map(p => p.id).filter(p => now.periods.includes(p) || seen.some(x => x.period === p) || known.some(sp => SPECIES[sp].period === p));
  for (const x of SITES) if (x.sea && (seen.includes(x) || x.fauna.some(sp => known.includes(sp)))) now.waters[x.sea] = true;
  now.trips = (old.trips || []).flatMap(({ id, site, slot, start, end }, i) => { const x = SITES.find(x => x.id === site); if (!x) return []; if (!now.periods.includes(x.period)) now.periods.push(x.period); return [{ id, iv: x.period, sp: "", slot: slot ?? i, start, end }]; });
  now.clones.forEach((c, i) => { if (c.slot === undefined) c.slot = i; });
  s.bell.unshift({ text: "Research now runs on points that guests earn by looking at animals, and drones go to a time instead of a site. What you had carries over.", day: s.day, clock: s.clock, urgent: true });
  return now;
}

// The stars that opened each fence before version 20.
const OLD_STARS = { glass: 1, stone: 1, aquarium: 2, electric: 2.5, concrete: 3, lagoon: 4 };

// What the species that need more stars since version 21 needed before.
const OLD_SPECIES_STARS = { este: 1, scel: 1, desm: 1, coel: 1, csom: 1, anom: 1, dime: 1, noth: 1, hyae: 1.5, para: 2, eryt: 2, post: 2, kele: 2, inos: 2, rhiz: 2, daeo: 1.5, velo: 2.5, andr: 2.5, igua: 2.5, came: 2.5, heli: 2.5, gpit: 2.5, stel: 2.5, steg: 2.5, dunk: 2.5, utah: 3, smil: 3, cera: 3, elsm: 3, amar: 3, tric: 3.5, cnot: 3.5, allo: 3.5, pcer: 3.5, liop: 3.5, shon: 3.5 };

// v35 -> v36: two species left the roster: [what each became, the name it had]. Whatever a park knew of one or owned goes to the other.
const SWAPPED = { orni: ["guan", "Ornitholestes"], kent: ["steg", "Kentrosaurus"] };
function swapSpecies(s) {
  const now = sp => Object.hasOwn(SWAPPED, sp) ? SWAPPED[sp][0] : sp, most = (a, b) => (typeof a === "number" && typeof b === "number" ? Math.max(a, b) : a || b), gone = new Set();
  const walk = o => {   // renames every species, and every list kept by species
    if (!o || typeof o !== "object") return;
    for (const k of ["sp", "by"]) if (typeof o[k] === "string") o[k] = now(o[k]);   // by: who did a kill a guest saw
    for (const id of Object.keys(SWAPPED)) if (Object.hasOwn(o, id)) { const v = o[id], to = now(id); delete o[id]; o[to] = Object.hasOwn(o, to) ? most(o[to], v) : v; }
    for (const v of Object.values(o)) walk(v);
  };
  if (s.science && s.science.early) for (const id of Object.keys(SWAPPED)) delete s.science.early[id];   // the one it became needs its own stars
  for (const a of s.animals || []) if (Object.hasOwn(SWAPPED, a.sp)) {
    const [to, was] = SWAPPED[a.sp], name = SPECIES[to].name; gone.add(a.sp); a.sp = to;
    if (a.name && a.name.startsWith(was + " ")) { s.named = s.named || {}; s.named[to] = (s.named[to] || 0) + 1; a.name = `${name} ${s.named[to]}`; }   // a name the player gave it stays
  }
  for (const id of Object.keys(SWAPPED)) if (s.named) delete s.named[id];
  for (const k of ["science", "guests", "staff", "opinion"]) walk(s[k]);
  for (const id of gone) s.bell = [{ text: `${SWAPPED[id][1]} has left the roster. Yours are ${SPECIES[now(id)].name} now.`, day: s.day, clock: s.clock }, ...(s.bell || [])];
}

// Older saves get their missing fields here. Add a step for each new SAVE_VERSION.
export function migrate(s, w = MAP_W, h = MAP_H) {
  if (!s.version || s.version > SAVE_VERSION) throw new Error("Unknown save version.");
  if (s.version < 36) swapSpecies(s);   // first: everything below looks species up
  if (s.version < 7) {   // v6 -> v7: the Snack Stand became the Burger Stand, at a burger's price
    for (const b of s.buildings || []) if (b.type === "snack") { b.type = "burger"; delete b.price; }
    if (s.prices) delete s.prices.snack;
  }
  if (s.version < 8) {   // v7 -> v8: the Gift Stand became the Plushie Stand
    for (const b of s.buildings || []) if (b.type === "gift") { b.type = "plush"; delete b.price; }
    if (s.prices) delete s.prices.gift;
  }
  s.power = s.power || { on: true };
  s.testing = s.testing || {};
  s.bell = s.bell || [];
  s.openPens = s.openPens || [];
  s.litter = s.litter || 0;
  for (const e of [...(s.exhibits || []), ...s.openPens]) e.frail = !!e.frail;   // its damaged fence has been mentioned
  for (const e of [...(s.exhibits || []), ...s.openPens]) e.water = newWater(e.water);   // tanks from before the water needed looking after start out clear
  s.sandbox = !!s.sandbox;
  s.debt = s.debt || 0; s.closed = s.closed || 0; s.upkept = !!s.upkept;
  s.opinion = s.opinion || newOpinion();
  for (const r of s.opinion.reviews || []) if (!SAYS[r.about] && !GRUMBLES[r.about.split(" ")[0]]) r.about = "death";   // from when every attack had lines of its own
  if (!s.prestige) {   // v8 -> v9: stars are prestige now, not what guests thought on the way out. Whatever those opened stays open.
    const o = s.opinion, tally = d => { d.stars = d.happy * 4.5 + d.fine * 3.2 + d.upset * 1.5; return { visits: d.happy + d.fine + d.upset, stars: d.stars, grumbles: { ...d.grumbles } }; };
    s.prestige = { ...newPrestige(), stars: -1, best: s.rating ?? 0 }; tally(o.today);
    if (o.last) s.prestige.log.push(tally(o.last));
    delete s.rating;
    s.bell.unshift({ text: "Stars now rate the whole park, not just guests' visits. Nothing you've unlocked is lost.", day: s.day, clock: s.clock, urgent: true });
  }
  for (const b of [s.books.today, s.books.last]) if (b) { b.upkeep = b.upkeep || 0; b.fines = b.fines || 0; b.sold = b.sold || 0; b.science = b.science || 0; }
  if (!s.science) s.science = newScience();
  else if (s.version < 11) s.science = pointsScience(s);
  s.science = { ...newScience(), ...s.science };
  for (const gst of s.guests || []) {   // guests from before restrooms and gift stands
    if (gst.bladder === undefined) gst.bladder = 0;
    if (gst.thirst === undefined) gst.thirst = 0;
    if (gst.wet === undefined) gst.wet = 0;
    if (gst.gift === undefined) gst.gift = false;
    if (gst.tired === undefined) gst.tired = 0;
    if (gst.litter === undefined) gst.litter = 0;
    gst.saw = gst.saw || []; gst.miss = gst.miss || [];
    if (gst.seed === undefined) { gst.seed = Math.imul(gst.id, 2654435761); gst.path = []; gst.plan = ""; gst.t = 0; }   // from when they walked in single file
    if (gst.plan === "eat") { gst.plan = "use"; gst.use = "hunger"; }
  }
  s.prices = s.prices || {};
  s.spills = s.spills || []; s.trash = s.trash || []; s.dung = s.dung || [];
  for (const gst of s.guests || []) if (!Array.isArray(gst.passed)) gst.passed = [];
  for (const gst of s.guests || []) if (gst.plan === "use" && gst.shop === undefined) { gst.plan = ""; gst.path = []; gst.t = 0; }   // from before lines
  s.hr = s.hr || newHr(s.seed);
  s.bonds = s.bonds || {};
  s.scraps = s.scraps || []; s.piles = s.piles || [];
  s.named = s.named || {};   // the last number given out, by species
  for (const m of s.staff || []) if (!m.traits) {   // staff from when they were "Keeper 3" turn out to be somebody
    m.traits = []; Object.assign(m, newPerson(s, m.role), { think: 0, mind: null, since: s.day, xp: 0, done: {} });
  }
  for (const m of [...(s.animals || []), ...(s.staff || []), ...(s.guests || [])]) { if (m.fy === undefined) m.fy = 0; if (m.fx === undefined) m.fx = 0; }   // the current step's direction
  for (const a of s.animals || []) {   // v1 -> v2: enrichment, stress and health; rest is no longer a need
    delete a.need.rest;
    if (a.need.enrich === undefined) a.need.enrich = 20;
    if (a.stress === undefined) a.stress = 0;
    if (a.health === undefined) a.health = 100;
    if (a.gut === undefined) a.gut = 0;
    if (!a.traits) Object.assign(a, newSelf(s, a));   // from before they were anybody: numbered in the order they came
    a.pen = a.pen || { ex: a.ex, at: 0 }; a.missing = a.missing || "";
    a.stale = a.stale || {}; a.lively = a.lively || 0; a.mud = a.mud || 0;   // from before things got old
    a.bored = !!a.bored; a.cramped = !!a.cramped;
  }
  for (const b of s.buildings || []) if (b.rot === undefined) b.rot = autoRot(s.grid, b.x, b.y, oldDef(b.type));   // v2 -> v3: buildings face a path they already had
  if (s.version < 4) for (const b of s.buildings || []) {   // v3 -> v4: benches are two tiles long; stamp the new one where it is free
    if (b.type !== "bench") continue;
    for (const i of bldTiles(s.grid, b.x, b.y, BUILDINGS.bench, b.rot || 0)) if (s.grid.struct[i] === 0 && !s.grid.water[i]) { s.grid.struct[i] = S_BUILDING; s.grid.bld[i] = b.id; }
  }
  for (const b of s.buildings || []) if (BUILDINGS[b.type].serves && !b.uses) b.uses = { today: 0, last: 0 };
  for (const b of s.buildings || []) if (BUILDINGS[b.type].lanes) Object.assign(b, { line: b.line || [], desks: b.desks || Array(BUILDINGS[b.type].lanes).fill(0), till: b.till || { today: 0, last: 0 }, lost: b.lost || { price: 0, line: 0 } });
  for (const b of s.buildings || []) if (BUILDINGS[b.type].ride) b.ride = { ...newRide(), ...b.ride };
  for (const b of s.buildings || []) if (b.stock) { delete b.stock.bugs; b.took = b.took || {}; }   // from when sheds stocked bugs, which nothing eats
  for (const e of [...(s.exhibits || []), ...s.openPens]) if (e.food) delete e.food.bugs;
  if (s.version < 5) growBuildings(s);
  if (s.version < 6) growLogs(s);
  if (s.version < 10) widenGate(s);
  for (const a of s.animals || []) if (a.crated && !a.x && !a.y) crateBeside(s, a);   // crates used to wait off the map
  if (s.version < 13) {   // v11 -> v12: most shops have to be researched; v12 -> v13: so do the fancier enrichment and the Fossil Dig. The kinds a park already has stay open
    for (const b of s.buildings || []) { const t = BUILD_TECH[b.type]; if (t && !s.science.done.includes(t)) s.science.done.push(t); }
    s.bell.unshift({ text: `${s.version < 12 ? "Most shops, the" : "The"} Fossil Dig and the fancier enrichment are researched now. The kinds you've built stay open.`, day: s.day, clock: s.clock });
  }
  if (s.version < 14) shrinkRocks(s);
  if (s.version === 15) widenPlant(s, "baldcypress");   // only version 15 had it at three tiles
  if (s.version < 17) narrowPlant(s, "sequoia", 4);
  if (s.version < 17) for (const type of ["mangrove", "sunflower", "magnolia"]) widenPlant(s, type);
  if (s.version < 18) { narrowPlant(s, "scaletree", 3); narrowPlant(s, "archaeopteris", 3, 1); narrowPlant(s, "glossopteris", 2); narrowPlant(s, "williamsonia", 2); }
  if (s.version < 19) {   // v18 -> v19: drones find the prehistoric plants. The kinds a park has planted stay for sale
    for (const b of s.buildings || []) if (PLANTS[b.type]) s.science.plants[b.type] = 100;
    s.bell.unshift({ text: "Prehistoric plants are found by drones now, once Plant Samples is researched. The kinds you've planted stay.", day: s.day, clock: s.clock });
  }
  if (s.version < 20) {   // v19 -> v20: fences are researched, not opened by stars, and points have a limit. Fences a park's stars had opened, or that it has built, stay open; points it has are kept
    const open = new Set([...(s.science.kept || []), ...Object.keys(OLD_STARS).filter(id => s.prestige.best + 1e-9 >= OLD_STARS[id]), ...[...new Set(s.grid.fence)].filter(k => k).map(k => FENCE_IDS[k - 1])]);
    for (const id of open) { const t = FENCE_TECH[id]; if (t && !s.science.done.includes(t)) s.science.done.push(t); }
    delete s.science.kept;
    s.bell.unshift({ text: "Fences are researched now, and there's a limit to how many research points a park can hold. The fences and points you have stay.", day: s.day, clock: s.clock });
  }
  if (s.version < 21) {   // v20 -> v21: drones only find animals the park has the stars for, and many need more. The ones already found keep the stars they had
    for (const sp of Object.keys(OLD_SPECIES_STARS)) if (s.science.found[sp] || s.science.genome[sp] > 0 || (s.animals || []).some(a => a.sp === sp)) s.science.early[sp] = OLD_SPECIES_STARS[sp];
    s.bell.unshift({ text: "Drones only find animals the park has the stars for now, and some need more than before. The ones you've found haven't changed.", day: s.day, clock: s.clock });
  }
  if (s.version < 22) {   // v21 -> v22: stars come from the animals' appeal and what guests think, and nothing else
    delete s.prestige.today; s.prestige.log = s.prestige.log.map(({ visits, stars, grumbles }) => ({ visits, stars, grumbles }));
    s.bell.unshift({ text: "Stars now come from how much your animals appeal and what guests think of their visit. Nothing you've unlocked is lost.", day: s.day, clock: s.clock });
  }
  if (s.version < 23 && growMap(s, w, h)) s.bell.unshift({ text: "The park has four times the land now: more on both sides, and out behind.", day: s.day, clock: s.clock });
  if (s.version < 24) trimBacks(s);
  if (s.version < 33) for (const b of s.buildings || []) if (BUILDINGS[b.type]?.den) b.rot = b.rot & 1 ? 2 : 0;   // one flipped is a half turn now: a quarter shows its end
  if (s.version < 25) swapShelters(s);
  if (s.version < 26) {   // v25 -> v26: the feeding chute is researched. A park that has built one keeps it
    if (s.grid.flags.some(f => f & F_CHUTE) && !s.science.done.includes(TOOL_TECH.chute)) s.science.done.push(TOOL_TECH.chute);
    s.bell.unshift({ text: `Feeding chutes are researched now${s.science.done.includes(TOOL_TECH.chute) ? ". Yours stay, and you can build more" : ""}. In a dangerous pen without one, keepers walk in.`, day: s.day, clock: s.clock });
  }
  if (s.version < 27) {   // v26 -> v27: the first tank wall opens all that goes with a tank. A gate in a tank wall is its ladder now, the chutes in them go (paid back), and what's done in the water is an aquarist's
    const g = s.grid, at = i => isFence(g, i) && !!FENCES[fenceId(g, i)]?.holds, had = s.science.done.includes("fence:lagoon");
    s.science.done = s.science.done.filter(id => id !== "fence:lagoon");
    let chutes = 0; for (let i = 0; i < g.flags.length; i++) if (g.flags[i] & F_CHUTE && at(i)) { g.flags[i] &= ~F_CHUTE; chutes++; }
    s.money += chutes * PRICE.chute;
    const tanks = g.struct.some((_, i) => at(i)), kept = had || tanks || (s.buildings || []).some(b => b.type === "filter");
    if (kept && !s.science.done.includes(FENCE_TECH.aquarium)) s.science.done.push(FENCE_TECH.aquarium);
    const sea = id => (s.exhibits || []).some(e => e.id === id && BIOMES[e.biome]?.sea);
    s.jobs = (s.jobs || []).filter(j => !(["feed", "hang", "scrub"].includes(j.kind) && sea(j.ex)));
    for (const j of s.jobs) if (j.kind === "haul" && (sea(j.ex) || sea((s.animals.find(a => a.id === j.animal) || {}).ex))) j.role = "aquarist";
    if (kept) s.bell.unshift({ text: "Tanks have ladders instead of gates, and only an aquarist goes in the water.", day: s.day, clock: s.clock });
  }
  if (s.version < 28) {   // v27 -> v28: bigger filters take the place of the technologies that made every filter better. Each opens the filter in its place; the third is paid back
    const now = { filter1: BUILD_TECH.sandfilter, filter2: BUILD_TECH.pumphouse }, had = s.science.done.filter(id => now[id] || id === "rinse");
    s.science.done = s.science.done.filter(id => !had.includes(id)).concat(had.filter(id => now[id]).map(id => now[id]));
    if (had.includes("rinse")) s.science.points += 120;
    if (had.length) s.bell.unshift({ text: `${had.includes("filter2") ? "The Sand Filter and the Pump House are" : "The Sand Filter is"} researched now, in place of better Water Filters. A tank may need one.`, day: s.day, clock: s.clock });
  }
  // v28 -> v29: what the first tank wall opened is researched piece by piece. A park that has the wall has it all
  if (s.version < 29 && s.science.done.includes(FENCE_TECH.aquarium)) s.science.done = [...new Set([...s.science.done, FENCE_TECH.lagoon, "aquarists", BUILD_TECH.filter])];
  // v29 -> v30: Information Boards and Park Maps used to work all over the park once researched. Now they're put up where they're wanted
  if (s.version < 30) { const had = ["signs", "maps"].filter(id => s.science.done.includes(id)).map(id => `${TECHS[id].name}s`); if (had.length) s.bell.unshift({ text: `${had.join(" and ")} can be built now, and only work where they stand.`, day: s.day, clock: s.clock }); }
  // v30 -> v31: the Forage Box and Carcass Hang can be turned. One that was turned before that never looked it, and stays on the ground it had
  if (s.version < 31) for (const b of s.buildings || []) if (["forage", "carcass"].includes(b.type)) b.rot = 0;
  if (s.version < 32) for (const b of s.buildings || []) if (["filter", "sandfilter", "pumphouse"].includes(b.type)) b.rot = 0;   // they turn now
  // v33 -> v34: litter stays on the paths, bins fill up and restrooms get dirty, and janitors look after all three
  for (const b of s.buildings || []) { const def = BUILDINGS[b.type]; if (def.holds) b.full = b.full || 0; if (def.soils) { b.grime = b.grime || 0; b.shut = b.shut || 0; } }
  if (s.version < 34) { s.trash = []; newFaces(s); s.bell.unshift({ text: "Litter stays where it falls now, bins fill up and restrooms get dirty. Janitors can be hired.", day: s.day, clock: s.clock }); }
  if (s.version < 35) {   // v34 -> v35: the Nothosaurus lives on the coast now, not in a tank. One in a tank is in a crate, to be moved
    const out = s.animals.filter(a => a.sp === "noth" && !a.crated && BIOMES[(s.exhibits || []).find(e => e.id === a.ex)?.biome]?.sea);
    for (const a of out) { crateUp(s, { exOf: s.grid.ex }, a); delete a.hunt; }
    if (out.length) s.bell.unshift({ text: `Nothosaurus lives in Coastal exhibits now. ${out.length > 1 ? `${out.length} are in crates.` : `${out[0].name} is in a crate.`}`, day: s.day, clock: s.clock });
  }
  s.version = SAVE_VERSION;
  return s;
}

// v22 -> v23: a park is 192 by 128 tiles, not 96 by 64. The new land goes on both sides and at the back, so the entrance stays in the middle of the street, and
// everything with a place on the map moves along with the ground it's on.
export function growMap(s, w = MAP_W, h = MAP_H) {
  const g = s.grid, dx = (w - g.w) >> 1, dy = h - g.h;
  if (dx < 0 || dy < 0 || !(dx || dy)) return false;
  const old = g.w, tile = i => ((i / old | 0) + dy) * w + i % old + dx, big = newGrid(w, h);
  for (const k of Object.keys(LAYERS)) for (let i = 0; i < g[k].length; i++) big[k][tile(i)] = g[k][i];
  s.grid = big;
  const keys = o => Object.fromEntries(Object.entries(o).map(([i, v]) => [tile(Number(i)), v])), move = o => { if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) { o.x += dx; o.y += dy; } };
  for (const k of ["buildings", "animals", "staff", "guests", "scraps", "piles", "spills", "trash"]) for (const o of s[k] || []) {
    move(o); move(o.gate);
    if (o.path) o.path = o.path.map(tile);
    if (Array.isArray(o.spot)) o.spot = [o.spot[0] + dx, o.spot[1] + dy];
    if (o.under) o.under = keys(o.under);
  }
  for (const a of s.animals || []) for (const k of ["look", "fence"]) if (Number.isFinite(a[k])) a[k] = tile(a[k]);
  for (const j of s.jobs || []) if (j.tile !== undefined) { j.tile = tile(j.tile); if (j.kind === "repair") j.key = `fix:${j.tile}`; }
  s.testing = keys(s.testing || {});
  return true;
}

// v23 -> v24: shops, restrooms, sheds and towers are three tiles deep, not four, so others can stand close behind them. Each keeps its front where it
// was and frees the row at its back; one facing sideways frees the front row instead if that's what keeps it beside its path.
function trimBacks(s) {
  const g = s.grid;
  for (const b of s.buildings || []) {
    const def = BUILDINGS[b.type]; if (!def.broad && b.type !== "tower") continue;
    const own = []; for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === b.id) own.push(i);
    const top = Math.min(...own.map(i => (i / g.w) | 0)); if (Math.max(...own.map(i => (i / g.w) | 0)) - top < def.h) continue;   // already the new size
    const rot = def.still ? 0 : b.rot || 0, beside = y => frontTiles(g, b.x, y, def, rot).filter(i => def.serves ? g.struct[i] === S_PATH : walkable(g, i, "staff")).length;
    b.y = rot === 2 || rot & 1 && !beside(top + 1) && beside(top) ? top : top + 1;
    const keep = new Set(bldTiles(g, b.x, b.y, def, rot));
    for (const i of own) if (!keep.has(i)) { g.struct[i] = 0; g.bld[i] = 0; }
  }
}

// v24 -> v25: shelters are solid, with a doorway at one end, and other sizes. Each goes to the nearest spot in its pen that it fits, with the way in clear:
// on the front row it stood on if it can. One with no room is paid back. Whoever was in the way stands at its doorway.
const OLD_DEN = { s: [7, 3], m: [12, 3], l: [15, 4] };
function swapShelters(s) {
  const g = s.grid, derived = {}, dens = (s.buildings || []).filter(b => BUILDINGS[b.type].den), lost = [], ids = new Set(dens.map(b => b.id)); if (!dens.length) return;
  rebuildExhibits(s, derived);
  const old = dens.map(b => derived.exOf[idx(g, b.x, b.y)]);
  for (let i = 0; i < g.bld.length; i++) if (ids.has(g.bld[i])) { g.bld[i] = 0; g.struct[i] = 0; }
  dens.forEach((b, n) => {
    const def = BUILDINGS[b.type], [ow, oh] = b.type === "shelter_thatch_m" ? [11, 3] : OLD_DEN[b.type.slice(-1)], turn = b.rot, home = [turn ? b.x + ow - def.w : b.x, b.y + oh - def.h]; let best = null;
    const ok = i => derived.exOf[i] === old[n] && !g.struct[i] && !g.water[i] && !neighbours(g, i).some(j => g.flags[j]);
    if (old[n]) for (let y = 0; y + def.h <= g.h; y++) for (let x = 0; x + def.w <= g.w; x++) for (const rot of [turn, 2 - turn]) {
      const far = Math.hypot(x - home[0], y - home[1]) + (rot === turn ? 0 : 1); if (best && far >= best.far) continue;
      const step = doorstep(g, { type: b.type, x, y, rot }); if (step >= 0 && ok(step) && bldTiles(g, x, y, def, rot).every(ok)) best = { x, y, rot, step, far };
    }
    if (!best) { s.money += def.price; lost.push(b); s.bell.unshift({ text: `No room for the new ${def.name}. Refunded.`, day: s.day, clock: s.clock, urgent: true }); return; }
    b.x = best.x; b.y = best.y; b.rot = best.rot;
    for (const i of bldTiles(g, b.x, b.y, def, b.rot)) { g.decor[i] = 0; g.struct[i] = S_BUILDING; g.bld[i] = b.id; }
    for (const m of [...s.animals, ...s.staff]) if (!m.carried && g.bld[idx(g, Math.floor(m.x), Math.floor(m.y))] === b.id) { m.x = best.step % g.w + 0.5; m.y = Math.floor(best.step / g.w) + 0.5; m.path = []; m.t = 0; if (m.sp) m.act = "idle"; }
  });
  s.buildings = s.buildings.filter(b => !lost.includes(b));
  for (const a of s.animals || []) if (!a.crated) { a.path = []; if (a.act === "rest" || a.act === "shelter") { a.act = "idle"; a.t = 0; } }   // old routes may run through one
}

// v9 -> v10: the entrance is seven tiles wide, not five. It takes the tile each side of it where that's free.
// v13 -> v14: five of the rocks are smaller. Each stays on the front row it stood on, in the middle, and the rest of its ground is free.
// from: how far in from its old corner its new one is.
const SHRUNK = { boulder: { was: [5, 2], from: [1, 1] }, mossyboulder: { was: [5, 2], from: [1, 1] }, snowyboulder: { was: [5, 2], from: [1, 1] }, baskingrock: { was: [4, 2], from: [0, 1] }, fossilrock: { was: [3, 1], from: [0, 0] } };
function shrinkRocks(s) {
  const g = s.grid;
  for (const b of s.buildings || []) {
    const old = SHRUNK[b.type]; if (!old) continue;
    for (const i of bldTiles(g, b.x, b.y, { w: old.was[0], h: old.was[1], plant: true })) if (g.bld[i] === b.id) { g.struct[i] = 0; g.bld[i] = 0; }
    b.x += old.from[0]; b.y += old.from[1];
    for (const i of bldTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot)) { g.struct[i] = S_BUILDING; g.bld[i] = b.id; }
  }
}
// v16 -> v17: the Sequoia is three tiles wide, not four. v17 -> v18: the Scale Tree is two, not three, and
// the Archaeopteris is one, not three, and the Glossopteris and Williamsonia one, not two. Each stays put and frees the rest. from: how far in from its old left end its new one is.
function narrowPlant(s, type, was, from = 0) {
  const g = s.grid, { w } = BUILDINGS[type];
  for (const b of s.buildings || []) if (b.type === type) {
    const old = b.x; b.x += from;
    for (let x = old; x < old + was; x++) { const i = idx(g, x, b.y); if ((x < b.x || x >= b.x + w) && g.bld[i] === b.id) { g.struct[i] = 0; g.bld[i] = 0; } }
  }
}
// v15 -> v16: the Bald Cypress is four tiles wide again. v16 -> v17: so is the Mangrove, and the
// Sunflower and the Magnolia are two. Each planted one was a tile narrower:
// it takes the free tile on its right, or moves one left into the free tile there. With neither, it stands on what it has.
function widenPlant(s, type) {
  const g = s.grid, derived = {}, { w } = BUILDINGS[type]; if (!(s.buildings || []).some(b => b.type === type)) return;
  rebuildExhibits(s, derived);
  const busy = new Set([...s.animals, ...s.staff, ...s.guests].filter(m => !m.carried).map(m => idx(g, Math.floor(m.x), Math.floor(m.y))));
  for (const b of s.buildings) {
    if (b.type !== type) continue;
    const own = idx(g, b.x, b.y), free = x => { const i = idx(g, x, b.y); return x >= 0 && x < g.w && !g.struct[i] && !busy.has(i) && g.water[i] === g.water[own] && derived.exOf[i] === derived.exOf[own]; };
    const x = free(b.x + w - 1) ? b.x : free(b.x - 1) ? b.x - 1 : -1; if (x < 0) continue;
    const i = idx(g, x === b.x ? b.x + w - 1 : x, b.y); b.x = x; clearTile(g, i); g.struct[i] = S_BUILDING; g.bld[i] = b.id;
  }
}
function widenGate(s) {
  const g = s.grid, derived = {}, b = s.buildings.find(b => b.type === "entrance"); if (!b) return;
  const xs = [...g.bld].flatMap((id, i) => id === b.id ? [i % g.w] : []); if (!xs.length || Math.max(...xs) - Math.min(...xs) > 4) return;
  rebuildExhibits(s, derived); b.x = Math.max(0, Math.min(g.w - BUILDINGS.entrance.w, b.x - 1));
  for (const i of bldTiles(g, b.x, b.y, BUILDINGS.entrance, b.rot)) if (!g.struct[i] && !g.water[i] && !derived.exOf[i]) { g.struct[i] = S_BUILDING; g.bld[i] = b.id; }
}

// v5 -> v6: the enrichment log is two tiles long. Each grows onto a free tile beside it in the same exhibit, lying the way
// it did if it can, or moves to the nearest free pair there; one with no room is paid back.
function growLogs(s) {
  const g = s.grid, derived = {}, def = BUILDINGS.log, lost = [];
  rebuildExhibits(s, derived);
  const busy = new Set([...s.animals, ...s.staff].filter(m => !m.carried).map(m => idx(g, Math.floor(m.x), Math.floor(m.y))));
  const byGate = i => neighbours(g, i).some(j => g.flags[j]);
  for (const b of s.buildings) {
    if (b.type !== "log") continue;
    const own = idx(g, b.x, b.y), ex = derived.exOf[own], turn = (b.rot || 0) & 1; let best = null;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) for (const rot of [turn, 1 - turn]) {
      const [w, h] = bldSize(def, rot); if (x + w > g.w || y + h > g.h) continue;
      const tiles = bldTiles(g, x, y, def, rot);
      if (!tiles.every(i => i === own || derived.exOf[i] === ex && !g.struct[i] && !g.water[i] && !busy.has(i) && !byGate(i))) continue;
      const far = (tiles.includes(own) ? 0 : 10 + Math.hypot(x - b.x, y - b.y)) + (rot === turn ? 0 : 1);
      if (!best || far < best.far) best = { x, y, rot, tiles, far };
    }
    g.struct[own] = 0; g.bld[own] = 0;
    if (!best) { s.money += def.price; lost.push(b); s.bell.unshift({ text: `No room for the bigger ${def.name}. Refunded.`, day: s.day, clock: s.clock, urgent: true }); continue; }
    b.x = best.x; b.y = best.y; b.rot = best.rot;
    for (const i of best.tiles) { g.struct[i] = S_BUILDING; g.bld[i] = b.id; }
  }
  s.buildings = s.buildings.filter(b => !lost.includes(b));
  for (const a of s.animals) if (!a.crated) { a.path = []; a.act = "idle"; a.t = 0; }   // old routes may run through it
}

// v4 -> v5: buildings grew to fit the people. Each goes to the nearest spot its new size fits, facing the same way and
// still with a usable front; one with no room anywhere is paid back in full.
const OLD_SIZE = { entrance: [3, 2], shed: [2, 2], research: [4, 3], timetravel: [4, 3], genetics: [4, 3], burger: [2, 2], restroom: [2, 2], plush: [2, 2] };
const oldDef = type => (OLD_SIZE[type] ? { ...BUILDINGS[type], w: OLD_SIZE[type][0], h: OLD_SIZE[type][1] } : BUILDINGS[type]);
function growBuildings(s) {
  const g = s.grid, derived = {}, lost = [];
  rebuildExhibits(s, derived);
  const busy = new Set([...s.animals, ...s.staff].filter(m => !m.carried).map(m => idx(g, Math.floor(m.x), Math.floor(m.y))));
  const free = i => !g.struct[i] && !g.water[i] && !derived.exOf[i] && !busy.has(i);
  const stamp = (b, tiles) => { for (const i of tiles) { g.struct[i] = S_BUILDING; g.bld[i] = b.id; } };
  for (const b of s.buildings) {
    if (!OLD_SIZE[b.type]) continue;
    const def = BUILDINGS[b.type], rot = b.rot || 0, [ow, oh] = bldSize(oldDef(b.type), rot), [w, h] = bldSize(def, rot);
    for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === b.id) { g.bld[i] = 0; g.struct[i] = 0; }
    if (def.fixed) { b.x -= (w - ow) >> 1; stamp(b, bldTiles(g, b.x, b.y, def, rot).filter(free)); continue; }   // the entrance widens where it stands
    const useful = i => (def.serves ? g.struct[i] === S_PATH : walkable(g, i, "staff"));
    let best = null;
    for (let y = 0; y + h <= g.h; y++) for (let x = 0; x + w <= g.w; x++) {
      if (!bldTiles(g, x, y, def, rot).every(free)) continue;
      const far = Math.hypot(x + w / 2 - b.x - ow / 2, y + h / 2 - b.y - oh / 2) + (frontTiles(g, x, y, def, rot).some(useful) ? 0 : 1000);
      if (!best || far < best.far) best = { x, y, far };
    }
    if (!best) { s.money += def.price; lost.push(b); s.bell.unshift({ text: `No room for the bigger ${def.name}. Refunded.`, day: s.day, clock: s.clock, urgent: true }); continue; }
    b.x = best.x; b.y = best.y; stamp(b, bldTiles(g, b.x, b.y, def, rot));
  }
  s.buildings = s.buildings.filter(b => !lost.includes(b));
  // Everyone picks a new way: old routes may run through a wall.
  for (const m of s.guests) { m.path = []; m.plan = ""; m.t = 0; }
  for (const m of s.staff) { m.path = []; m.job = 0; m.t = 0; }
  for (const j of s.jobs) j.by = 0;
  for (const a of s.animals) if (a.escaped) a.path = [];
}
