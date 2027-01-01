// The water in sea exhibits: which sea each is filled with, how dirty it gets, the filters that clean it, and what each sea does wrong.
// An exhibit's water is e.water (newWater); everything a sea does differently is a field of its entry in SEAS (data.js).
import { DAY_MIN, W_NONE, W_SHALLOW, W_DEEP, S_NONE, S_PATH, S_BUILDING, WATER } from "./config.js";
import { SEAS, SITES, SPECIES, BIOMES, BUILDINGS, DECOR, FENCES } from "./data.js";
import { idx, neighbours, isFence, fenceId, bldTiles, walkable, xy } from "./grid.js";
import { placedDecor } from "./decor.js";
import { range } from "./rng.js";
import { animalsIn } from "./animals.js";
import { fitProblem, riverSwimmer } from "./habitat.js";
import { pilesIn } from "./hunts.js";

// sea, was: what it's filled with and what it was before; turn: minutes until the change is done. murk, slime: 0 to 100, on the water and on
// the glass. air: oxygen, 100 is plenty. spell: minutes left of the sea's crash or bloom; next: minutes until another (0: not picked yet).
// said: the worst state of the water that's been mentioned.
export const newWater = from => ({ sea: "modern", was: "modern", turn: 0, murk: 0, slime: 0, air: 100, spell: 0, next: 0, said: 0, ...from });

export const isTank = e => !!(e && BIOMES[e.biome]?.sea);
const seaOf = e => SEAS[e.water.sea];
// A sea is there to pick once an animal has been discovered from a site it's known from.
export const seaKnown = (state, id) => !SITES.some(s => s.sea === id) || !!state.science.waters[id];
export const seaPrice = t => WATER.turnCost * (t ? t.shallow + t.deep : 0);

// Tanks fill themselves with deep water, and one with a hole in its wall is empty at once (it waits in openPens) until the wall is back.
// before: which exhibit each tile was in until now, and seas: the ids of those that were full tanks, so a tank keeps whatever has been painted
// in it, and only ground that's new to it fills. e.dry: an empty one's tiles that weren't deep, { tile: water }. True if anything changed.
export function fillTanks(state, derived, before, seas) {
  const g = state.grid; let any = false;
  for (const e of state.openPens) if (isTank(e) && !e.dry) {
    any = true; e.dry = {}; e.water = newWater({ sea: e.water.sea, was: e.water.sea });
    g.ex.forEach((id, i) => { if (id === e.id) { if (g.water[i] !== W_DEEP) e.dry[i] = g.water[i]; g.water[i] = W_NONE; } });
  }
  for (const e of state.exhibits) {
    const t = derived.ex.get(e.id);
    if (e.dry) {   // closed again: full, as it was, or if its walls don't hold water now, just a pen
      const { dry } = e; delete e.dry; any = true;
      if (!isAquarium(state, derived, t)) { e.biome = "none"; continue; }
      soak(state, t.tiles.filter(i => !seas.has(before[i])));
      for (const [i, w] of Object.entries(dry)) if (derived.exOf[i] === e.id && g.struct[i] !== S_PATH) g.water[i] = w;
      continue;
    }
    if (e.biome === "none" && isAquarium(state, derived, t)) { const sea = animalsIn(state, e.id).some(a => riverSwimmer(a.sp)) ? "fresh" : "modern"; e.biome = "sea"; e.water = newWater({ sea, was: sea }); any = true; }
    if (isTank(e)) any = soak(state, t.tiles.filter(i => !seas.has(before[i]))) || any;
  }
  return any;
}
export const tankWalls = (state, t) => t.fences.length > 0 && t.fences.every(f => FENCES[fenceId(state.grid, f)].holds);
// Behind nothing but tank walls, with nothing in it that doesn't live in water and no building that belongs out in the park.
function isAquarium(state, derived, t) {
  const g = state.grid, inIt = m => derived.exOf[Math.floor(m.y) * g.w + Math.floor(m.x)] === t.id;
  return tankWalls(state, t) && !state.animals.some(a => !a.crated && SPECIES[a.sp].moves !== "swim" && inIt(a))
    && !state.buildings.some(b => !BUILDINGS[b.type].inside && !BUILDINGS[b.type].anywhere && inIt(b));
}
// Deep water on these tiles, under what's built there too; paths stay dry. Staff caught in it get out at the nearest dry spot.
export function soak(state, tiles) {
  const g = state.grid, wet = new Set(tiles.filter(i => (g.struct[i] === S_NONE || g.struct[i] === S_BUILDING) && g.water[i] !== W_DEEP));
  for (const i of wet) g.water[i] = W_DEEP;
  for (const s of state.staff) {
    const i = Math.floor(s.y) * g.w + Math.floor(s.x); if (!wet.has(i)) continue;
    const seen = new Set([i]); for (const j of seen) { if (walkable(g, j, "staff")) { const [x, y] = xy(g, j); s.x = x + 0.5; s.y = y + 0.5; s.path = []; break; } for (const k of neighbours(g, j)) seen.add(k); }
  }
  return wet.size > 0;
}
// A tank that's a land pen from now on: dry, but for what a building there stands in.
export function drain(state, tiles) {
  const g = state.grid, stands = i => g.struct[i] === S_BUILDING && [undefined, "any"].indexOf(BUILDINGS[state.buildings.find(b => b.id === g.bld[i]).type].water) < 0;
  for (const i of tiles) if (!stands(i)) g.water[i] = W_NONE;
}

// The tanks a filter at b's place stands against, one entry each: { ex: the sea exhibit, dx, dy: which way its wall is, end: the wall runs along
// as far as the filter's lower or right end, row: the lowest of the filter's rows it's beside }. A wall at its side comes before one behind or in front of it.
export function filterWalls(state, derived, b) {
  const g = state.grid, tiles = bldTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot), out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const walls = [];
    for (const i of tiles) {
      const x = i % g.w + dx, y = Math.floor(i / g.w) + dy, f = y * g.w + x;
      if (x < 0 || y < 0 || x >= g.w || y >= g.h || !isFence(g, f) || !FENCES[fenceId(g, f)].holds) continue;
      walls.push({ row: y - b.y, far: dx ? y > b.y : x > b.x, of: neighbours(g, f).map(j => derived.exOf[j]).filter(id => id && isTank(state.exhibits.find(e => e.id === id))) });
    }
    for (const ex of new Set(walls.flatMap(w => w.of))) if (!out.some(o => o.ex === ex)) out.push({ ex, dx, dy, row: Math.max(...walls.map(w => w.row)), end: walls.some(w => w.far && (!w.of.length || w.of.includes(ex))) });
  }
  return out;
}
// The one it cleans: its own (`b.tank`) while it stands against it, else the first. null: none.
export function filterWall(state, derived, b) {
  const walls = filterWalls(state, derived, b);
  return walls.find(w => w.ex === b.tank) || walls[0] || null;
}
// Every filter holds on to the tank it cleans, so a new tank beside it doesn't take it. One whose tank is open for now waits for it to close.
export function keepTanks(state, derived) {
  for (const b of state.buildings) if (BUILDINGS[b.type].cleans && !(state.openPens || []).some(e => e.id === b.tank)) b.tank = filterPen(state, derived, b);
}
export function setFilterTank(state, derived, b, ex) {
  if (!b || !BUILDINGS[b.type].cleans) return "Not a filter.";
  if (!filterWalls(state, derived, b).some(w => w.ex === ex)) return "Not against that tank.";
  b.tank = ex; return "";
}
// Its pipe is on the right of the picture: turned round for a wall on the left. From its side the pipe's in the middle, and it's which way it faces.
export const mirrored = (wall, rot = 0) => (rot & 1 ? rot === 3 : !!wall && (wall.dx < 0 || wall.dy < 0 && !wall.end));
export const filterPen = (state, derived, b) => filterWall(state, derived, b)?.ex || 0;
export const filtersOf = (state, derived, exId) => state.buildings.filter(b => BUILDINGS[b.type].cleans && filterPen(state, derived, b) === exId);
// What a filter cleans a day right now, in the same units as food. Clogging slows it only past half way.
const power = b => BUILDINGS[b.type].cleans;
export const filterRate = (state, b) => (state.power.on ? power(b) * Math.min(1, 2 * (1 - (b.clog || 0) / 100)) : 0);

// What dirties a tank and what cleans it, a day.
export function waterLoad(state, derived, e) {
  const g = state.grid, t = derived.ex.get(e.id), here = animalsIn(state, e.id), filters = filtersOf(state, derived, e.id);
  const eaten = here.reduce((n, a) => n + SPECIES[a.sp].food, 0), dead = pilesIn(state, derived, e.id).length * WATER.carcass;
  const plants = t ? t.tiles.reduce((n, i) => n + (DECOR[placedDecor(g, i)?.type]?.cleans || 0), 0) : 0;
  const volume = t ? t.tiles.reduce((n, i) => n + (g.water[i] === W_DEEP ? 2 : g.water[i] === W_SHALLOW ? 1 : 0), 0) : 0;
  const dirt = Math.max(0, eaten + dead - Math.min(plants, (eaten + dead) * WATER.plantsMost));
  return { dirt, volume, filters, cleans: filters.reduce((n, b) => n + filterRate(state, b), 0), could: filters.reduce((n, b) => n + power(b), 0) };
}

export const MURK = ["Clear", "Cloudy", "Murky", "Foul"];
export const murkStage = e => WATER.stages.filter(n => e.water.murk >= n).length;
export const crashing = e => e.water.air < WATER.air.low;
export const blooming = e => e.water.spell > 0 && seaOf(e).trouble === "bloom";
// How well guests see into a tank, 0 to 1.
export const clearness = e => (1 - WATER.view.murk * Math.max(0, e.water.murk - WATER.stages[0]) / (100 - WATER.stages[0])) * (1 - WATER.view.slime * e.water.slime / 100) * (blooming(e) ? WATER.view.bloom : 1);
// 0: its favorite sea, 1: its second choice, -1: neither. A tank still changing over counts as neither.
export const seaRank = (sp, sea) => (SPECIES[sp].seas || []).indexOf(sea);
export const homeRank = (e, sp) => (e.water.turn > 0 ? -1 : seaRank(sp, e.water.sea));

// What the water does to one animal: extra stress (0 to 1), health lost an hour, happiness, and how good it is to watch.
export function waterFelt(state, e, a) {
  if (!isTank(e)) return { stress: 0, hurt: 0, happy: 0, view: 1 };
  const { murk, air } = e.water, [, murky, foul] = WATER.stages, over = (n, from) => Math.max(0, n - from) / (100 - from), r = homeRank(e, a.sp);
  const gasp = SPECIES[a.sp].breathes ? 0 : Math.max(0, 1 - air / WATER.air.low);
  return { stress: Math.min(1, WATER.stress * over(murk, murky) + gasp), hurt: WATER.sick * over(murk, foul) + WATER.air.hurt * gasp, happy: WATER.happy[r] || 0, view: clearness(e) * (1 + (WATER.draw[r] || 0)) };
}

// Fill a tank with another sea. "" or why not.
export function fillWith(state, derived, e, sea, spend) {
  if (!isTank(e) || !SEAS[sea]) return "No such tank.";
  if (e.water.sea === sea) return "";
  if (!seaKnown(state, sea)) return "No sample yet.";
  if (e.water.turn > 0) return "Still changing.";
  const fresh = !!SEAS[sea].fresh;
  if (animalsIn(state, e.id).some(a => fitProblem(a.sp, e.biome, sea))) return fresh ? "Saltwater animals live here." : "Freshwater animals live here.";
  const grows = water => derived.ex.get(e.id).tiles.some(i => DECOR[placedDecor(state.grid, i)?.type]?.[water]);
  if (fresh && grows("salt")) return "Saltwater plants grow here.";
  if (!fresh && grows("fresh")) return "Freshwater plants grow here.";
  const river = !fresh && state.buildings.find(b => BUILDINGS[b.type].river && derived.exOf[idx(state.grid, b.x, b.y)] === e.id);
  if (river) return `A ${BUILDINGS[river.type].name.toLowerCase()} is in there.`;
  if (!spend(seaPrice(derived.ex.get(e.id)))) return "Not enough money.";
  Object.assign(e.water, { was: e.water.sea, sea, turn: WATER.turnDays * DAY_MIN, spell: 0, next: 0 });
  return "";
}

const say = (bus, text, urgent) => bus.emit("notify", { text, urgent });

// dt park minutes for every tank.
export function waterTick(state, derived, bus, dt) {
  const days = dt / DAY_MIN;
  for (const e of state.exhibits) {
    if (!isTank(e)) continue;
    const w = e.water, s = seaOf(e), t = derived.ex.get(e.id), { dirt, volume, filters, cleans } = waterLoad(state, derived, e);
    if (!volume) continue;
    w.turn = Math.max(0, w.turn - dt);
    const net = (dirt - cleans) * WATER.dirt / volume;   // the limits are on what's left over, so too few filters never keep up, however full the tank
    w.murk = Math.max(0, Math.min(100, w.murk + (Math.max(-WATER.clears, Math.min(WATER.fastest, net)) - (dirt ? 0 : WATER.settles)) * days));
    // Filters share the work, and clog by how much of it each does.
    for (const b of filters) if (cleans) b.clog = Math.min(100, (b.clog || 0) + WATER.clog * (s.clogs || 1) * Math.min(1, (w.murk > 0 ? 1 : dirt / cleans)) * filterRate(state, b) / power(b) * (BUILDINGS[b.type].clogs || 1) * days);
    const stage = murkStage(e);
    if (stage >= 2 && stage > w.said) say(bus, `${MURK[stage]} water in ${e.name}.`, true);
    w.said = stage >= 2 ? Math.max(w.said, stage) : stage ? w.said : 0;
    w.slime = Math.max(0, Math.min(100, w.slime + (s.trouble === "slime" && !w.turn ? WATER.slime : 0) * days));
    trouble(state, bus, e, s, t, dt, cleans > 0, volume);
  }
}
// A crash of oxygen or a bloom, every few days in the seas that have them.
function trouble(state, bus, e, s, t, dt, filtered, volume) {
  const w = e.water, spells = !w.turn && WATER.spells[s.trouble];
  if (!spells) w.spell = w.next = 0;
  else if (w.spell > 0) w.spell = Math.max(0, w.spell - dt * (s.trouble === "bloom" && filtered ? WATER.bloomFilter : 1));
  else if (!w.next) w.next = range(state, ...spells.every) * DAY_MIN;
  else if ((w.next = Math.max(0, w.next - dt)) === 0) { w.spell = spells.mins; say(bus, `${spells.says} in ${e.name}.`, s.trouble === "crash"); }
  const airs = state.buildings.reduce((n, b) => n + (t.props.includes(b.id) && BUILDINGS[b.type].airs || 0), 0);
  const to = w.spell > 0 && s.trouble === "crash" ? Math.min(100, 100 * airs / volume) : 100, step = 100 * dt / WATER.air.mins;
  w.air = w.air > to ? Math.max(to, w.air - step) : Math.min(to, w.air + step);
}

// A round of cleaning by hand, done.
export function handClean(state, derived, e) {
  const { volume } = waterLoad(state, derived, e);
  if (volume) e.water.murk = Math.max(0, e.water.murk - WATER.hand.takes * WATER.dirt / volume);
}

// What needs doing in the tanks: job, or null, for one kind of work at one place (staff.js posts them).
export function waterJobs(state, derived) {
  const out = [];
  for (const b of state.buildings) if (BUILDINGS[b.type].cleans && (b.clog || 0) >= WATER.unclogAt) out.push({ key: `unclog:${b.id}`, kind: "unclog", role: "mechanic", ex: filterPen(state, derived, b), bld: b.id, pri: b.clog >= WATER.clogged ? 3 : 1 });
  for (const e of state.exhibits) if (isTank(e)) {
    if (e.water.slime >= WATER.scrubAt) out.push({ key: `scrub:${e.id}`, kind: "scrub", role: "aquarist", ex: e.id, pri: 1 });
    // Dirtier than its filters can help: by hand, as many at it at once as it's short of filters.
    const { dirt, cleans } = waterLoad(state, derived, e), short = dirt - cleans;
    if (e.water.murk >= WATER.hand.from && dirt > 0 && short >= 0) for (let k = 0; k < Math.max(1, Math.ceil(short / BUILDINGS.filter.cleans)); k++) out.push({ key: `clean:${e.id}:${k}`, kind: "clean", role: "aquarist", ex: e.id, pri: murkStage(e) >= 2 ? 2 : 1 });
  }
  return out;
}

// What's wrong with a tank, in a few words each.
export function waterFlags(state, derived, e) {
  if (!isTank(e) || !animalsIn(state, e.id).length) return [];
  const { dirt, filters, could } = waterLoad(state, derived, e), out = [];
  if (!filters.length) { if (murkStage(e) || !state.staff.some(s => s.role === "aquarist")) out.push("No filter."); }   // an aquarist may be keeping up
  else if (could < dirt) out.push("Too few filters.");
  if (filters.length && !state.power.on) out.push("Filters have no power.");
  if (filters.some(b => (b.clog || 0) >= WATER.clogged)) out.push("Clogged filter.");
  if (murkStage(e) >= 2) out.push(`${MURK[murkStage(e)]} water.`);
  if (crashing(e)) out.push("Low oxygen."); if (blooming(e)) out.push("Milky bloom.");
  if (e.water.slime >= WATER.scrubAt) out.push("Slimy glass.");
  return out;
}
