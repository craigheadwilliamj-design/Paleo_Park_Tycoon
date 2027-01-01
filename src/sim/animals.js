// Animals: needs that drain, and a utility picker that does whatever fixes the most urgent one.
// Every species runs the same ACTIONS table; data (moves, danger, foodType, water, active, drain) decides what each one means.
// Hourly, updateWellbeing turns needs and the habitat score into stress, health and happiness.
import { isDay, isOpen } from "./day.js";
import { SPEED, WEAR, W_NONE, ANIMAL, DUNG, PLAY, SCENERY, SHORE, SOCIAL, WEATHER, HEAT, DAY_MIN } from "./config.js";
import { SPECIES, BUILDINGS, BIOMES, DANGEROUS, gaitOf } from "./data.js";
import { neighbours, walkable, idx, bldTiles, frontTiles, S_FENCE } from "./grid.js";
import { route } from "./paths.js";
import { walk, dart, glide, tileOf, placeAt } from "./movers.js";
import { habitatScore, fitProblem, roomShare, lowWalls } from "./habitat.js";
import { bodyTiles, headSpots, longEnough, overlap } from "./body.js";
import { rand, range, pick, chance } from "./rng.js";
import { newSelf, quirk, quirkSum, called } from "./quirks.js";
import { treat, tiredOf, hadGo, hadBask, playTick } from "./play.js";
import { effect } from "./science.js";
import { skyNow, minds, exposure, airFor, feels } from "./weather.js";
import { indoors, hidden, densFor, denTick, leaveDen, checkDens } from "./dens.js";
import { seeks, isNew, leaderOf, together, friendsOf, rivalsOf, feeling, pickFight, coolOff } from "./social.js";
import { waterFelt, isTank } from "./water.js";
import { mess } from "./dung.js";
import { sights, seenIt, schoolOf, lapsOf, gapsOf } from "./scenery.js";
import { haunt, deepOf, bankOf, perchOf, did, wantsBask, wantsDive, wantsLurk, wantsWade, wantsRefuge, refugeOf, isHiding, dryOf, fordOf, wantsWallow, mudSuits, lengthOn, mudTick } from "./shore.js";
import { eatsMeat, pilesIn, eatPile, huntScore, startHunt, huntTick, turnOn, scrap, badBlood } from "./hunts.js";

export const NEEDS = ["hunger", "thirst", "enrich"];
// The needs this species has: swimmers never get thirsty.
// Swimmers never test or break their walls: stress makes them ill, and dangerous to an aquarist in their water (hunts.js).
export const swims = sp => SPECIES[sp].moves === "swim";
export const stressedAt = sp => (swims(sp) ? ANIMAL.sea.from : ANIMAL.health.stressFrom);
export const needsOf = s => NEEDS.filter(k => k !== "thirst" || s.moves !== "swim");

export function newAnimal(state, sp, exId) {
  const a = { id: state.nextId++, sp, ex: exId, x: 0, y: 0, face: 1, fx: 0, fy: 0, path: [], act: "idle", t: 0,
           need: { hunger: 20, thirst: 20, enrich: 20 }, stale: {}, lively: 0, mud: 0, stress: 0, health: 100, happy: 70, escaped: false, pen: { ex: 0, at: 0 }, missing: "" };
  return Object.assign(a, newSelf(state, a));
}

// The animals living in an exhibit: a crate sitting in it doesn't count.
export const animalsIn = (state, exId) => state.animals.filter(a => a.ex === exId && !a.escaped && !a.crated);

// ---- crates ----
// A crate is a crated animal sitting on the map at its x, y (a.ex is the exhibit it sits in, or 0), or riding
// with the keeper in a.carried. Its needs wait while it's crated.
const crateOn = (state, i, but) => state.animals.some(b => b !== but && b.crated && !b.carried && tileOf(state.grid, b) === i);

// The tiles a keeper can walk to from the entrance: through gates, but not into a pen holding something dangerous.
function keeperReach(state) {
  const g = state.grid, ent = state.buildings.find(b => b.type === "entrance");
  const bad = new Set(state.animals.filter(a => a.ex && !a.escaped && !a.crated && SPECIES[a.sp].danger >= DANGEROUS).map(a => a.ex));
  const ok = i => walkable(g, i, "staff") && !(bad.has(g.ex[i]) && g.struct[i] !== S_FENCE);
  const seen = new Set(ent ? frontTiles(g, ent.x, ent.y, BUILDINGS.entrance, ent.rot).filter(ok) : []);
  for (const i of seen) for (const j of neighbours(g, i)) if (!seen.has(j) && ok(j)) seen.add(j);
  return seen;
}

// Put a crate on the nearest free tile beside the Genetics Lab, where clones hatch and old saves' crates go. It has to be
// one a keeper can get to; a lab with none puts it at the entrance.
export function crateBeside(state, a) {
  const lab = state.buildings.find(b => BUILDINGS[b.type].lab === "genetics"), ent = state.buildings.find(b => b.type === "entrance"), reach = keeperReach(state);
  return !!(lab && putBeside(state, a, lab, reach) || ent && putBeside(state, a, ent, reach) || lab && putBeside(state, a, lab) || ent && putBeside(state, a, ent));
}
function putBeside(state, a, b, reach) {
  const g = state.grid, seen = new Set(bldTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot)), queue = [...seen];
  while (queue.length) {   // out from the building over open ground, never through a fence into a pen
    const i = queue.shift();
    for (const j of neighbours(g, i)) {
      if (seen.has(j)) continue;
      seen.add(j);
      if (g.struct[j] === S_FENCE || !walkable(g, j, "staff")) continue;
      if ((!reach || reach.has(j)) && !crateOn(state, j, a)) { placeAt(g, a, j); return true; }
      queue.push(j);
    }
  }
  return false;
}
// Crates left outside the pens where no keeper can get to them (older saves have some) go back beside the lab.
export function freeCrates(state) {
  const g = state.grid, out = state.animals.filter(a => a.crated && !a.carried && !a.ex);
  if (!out.length) return;
  const reach = keeperReach(state);
  for (const a of out) { const i = tileOf(g, a); if (![i, ...neighbours(g, i)].some(j => reach.has(j))) crateBeside(state, a); }
}

// One caught in the water comes out onto the nearest dry ground a keeper can get to.
export function ashore(state, a) {
  const g = state.grid; if (g.water[tileOf(g, a)] === W_NONE) return;
  let to = -1, least = Infinity;
  for (const i of keeperReach(state)) {
    const d = Math.hypot(i % g.w + 0.5 - a.x, ((i / g.w) | 0) + 0.5 - a.y);
    if (d < least && g.water[i] === W_NONE && g.struct[i] !== S_FENCE && !g.ex[i] && !crateOn(state, i, a)) { least = d; to = i; }
  }
  if (to >= 0) placeAt(g, a, to); else crateBeside(state, a);
}

// Into a crate where it stands.
export function crateUp(state, derived, a) {
  a.crated = true; a.out = a.feel = ""; a.escaped = false; a.path = []; a.act = "idle"; a.t = 0; delete a.home; delete a.fence; delete a.waits; leaveDen(a);
  a.ex = derived.exOf[tileOf(state.grid, a)] || 0;
}
// Why a crate can't open where it sits, or "".
// Why this species can't live in an exhibit, or "".
export function penProblem(state, derived, sp, exId) {
  const e = state.exhibits.find(e => e.id === exId);
  return fitProblem(sp, e.biome, e.water?.sea) || (longEnough(derived.ex.get(exId), sp) ? "" : "Too long for this pen.");
}
export function uncrateProblem(state, derived, a) {
  if (!a || !a.crated) return "Not in a crate.";
  if (a.carried) return "It's on its way.";
  const g = state.grid, i = tileOf(g, a), e = state.exhibits.find(e => e.id === derived.exOf[i]);
  if (!e) return "Not in an exhibit.";
  const misfit = penProblem(state, derived, a.sp, e.id);
  if (misfit) return misfit;
  if (!walkable(g, i, gaitOf(a.sp))) return SPECIES[a.sp].moves === "swim" ? "Needs water." : "Can't stand there.";
  return "";
}
export function letOut(state, derived, a) {
  a.crated = false; a.ex = derived.exOf[tileOf(state.grid, a)]; a.path = []; a.act = "idle"; a.t = 0;
}
export { crateOn };

// Tiles of exhibit exId this species can stand on.
export function standable(state, derived, a) {
  const g = state.grid, t = derived.ex.get(a.ex), mv = gaitOf(a.sp);
  return t ? t.tiles.filter(i => walkable(g, i, mv)).filter(fits(derived, a)) : [];
}

// Those of these tiles where its whole body is inside the pen, or all of them if there are none.
function roomy(derived, a, spots) {
  const t = !a.escaped && derived.ex.get(a.ex); if (!t) return spots;
  const ok = bodyTiles(t, a.sp), out = spots.filter(i => ok.has(i));
  return out.length ? out : spots;
}

export function dropIn(state, derived, a) {
  const spots = emptiest(state, a, dryOf(state, a, roomy(derived, a, standable(state, derived, a))));
  if (spots.length) placeAt(state.grid, a, pick(state, spots));
}

// ---- room for each other ----
// Animals walk past each other but don't stop on each other. Each one holds the tile it stands on, or the one it's
// walking to. crowding(state, a) gives a function: how much of a's body would cover the others' at a tile (0: free).
function crowding(state, a) {
  const g = state.grid, others = state.animals.filter(b => b !== a && !b.crated && !(b.within > 0.5) && b.ex === a.ex)
    .map(b => [b.sp, b.path.length ? b.path[b.path.length - 1] : tileOf(g, b)]);
  return i => others.reduce((n, [sp, j]) => n + overlap(g, a.sp, i, sp, j), 0);
}
// Those of these tiles with the least of the others on them: the free ones, if there are any.
function emptiest(state, a, spots) {
  const crowd = crowding(state, a), by = spots.map(crowd), least = Math.min(...by);
  return spots.filter((_, k) => by[k] === least);
}
// Tiles to stop at when it has nothing to do there: free, and out of the way of the feeders and props if it can be.
function idleSpots(state, derived, a) {
  if (a.escaped) return emptiest(state, a, roamSpots(state, a));
  const g = state.grid, t = derived.ex.get(a.ex), crowd = crowding(state, a);
  const free = dryOf(state, a, roomy(derived, a, standable(state, derived, a))).filter(i => !crowd(i) && !derived.slabs.has(i));   // a basking rock is for basking, and a wallow for wallowing
  if (!t) return free;
  const body = bodyTiles(t, a.sp), used = [...headSpots(g, a.sp, [...tilesOf(state, [...t.feeders, ...t.drinkers, ...t.props]), ...pilesIn(state, derived, a.ex).map(p => tileOf(g, p))]).keys()].filter(i => body.has(i));
  const clear = free.filter(i => !used.some(j => overlap(g, a.sp, i, a.sp, j)));
  return clear.length ? clear : free;
}

// Of the free spots, those by the company it wants just now (social.js) and away from its rivals. A newcomer keeps its distance.
function company(state, a, spots) {
  if (a.escaped || spots.length < 2) return spots;
  const g = state.grid, len = b => SPECIES[b.sp].body[0], gap = b => (len(a) + len(b)) / 2 + SOCIAL.room;
  const far = b => { const j = b.path.length ? b.path[b.path.length - 1] : tileOf(g, b); return i => Math.hypot(i % g.w - j % g.w, ((i / g.w) | 0) - ((j / g.w) | 0)); };
  const foes = rivalsOf(state, a).filter(b => together(a, b)).map(b => [far(b), gap(b)]), clear = spots.filter(i => foes.every(([d, r]) => d(i) > r));
  if (clear.length) spots = clear;
  if (leaderOf(state, a) === a) {   // it grazes about one patch, and now and then moves the herd on: those standing about follow at once
    if (!chance(state, SOCIAL.moveOn)) { const own = far({ ...a, path: [] }), patch = spots.filter(i => own(i) <= SOCIAL.graze); return patch.length ? patch : spots; }
    for (const b of state.animals) if (b !== a && b.sp === a.sp && together(a, b) && b.act === "wander") b.t = Math.min(b.t, range(state, 0, 6));
    return spots;
  }
  const to = seeks(state, a); if (!to) return spots;
  const d = far(to), r = gap(to), by = isNew(state, a) ? spots.filter(i => d(i) > r && d(i) <= 2 * r) : spots.filter(i => d(i) <= r);
  return by.length ? by : isNew(state, a) ? spots : [...spots].sort((i, j) => d(i) - d(j)).slice(0, 4);
}

// An escaped animal roams to land tiles within a few tiles of where it is.
function roamSpots(state, a) {
  const g = state.grid, out = [], cx = Math.floor(a.x), cy = Math.floor(a.y);
  for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 6; x <= cx + 6; x++)
    if (x >= 0 && y >= 0 && x < g.w && y < g.h && walkable(g, idx(g, x, y), "land")) out.push(idx(g, x, y));
  return out;
}

// Big animals don't fit through a small gap (an arch's).
const fits = (derived, a) => (derived.gaps.size ? i => !(derived.gaps.get(i) < SPECIES[a.sp].size) : () => true);
function stayIn(derived, a) { const fit = fits(derived, a); return i => derived.exOf[i] === a.ex && fit(i); }

// ---- shelter (dens.js) ----
// Off to the nearest shelter that takes it, or staying in the one it's in. False if there's none it can get to.
function goIn(a, c) {
  if (indoors(a)) { a.path = []; return true; }
  const to = densFor(c.state, c.derived, a, crowding(c.state, a));
  if (!to.size || !goTo(c.state, c.derived, a, [...to.keys()])) return false;
  const b = to.get(a.path.length ? a.path[a.path.length - 1] : tileOf(c.state.grid, a)); if (!b) return false;
  a.den = b.id; return true;
}

// Out of the heat in the open: by a fan, or in the shade of a tree.
const byOne = (c, a, eased) => eased.size ? dryOf(c.state, a, standable(c.state, c.derived, a)).filter(i => eased.has(i) && !c.derived.slabs.has(i)) : [];   // by a lamp or a fan that's on
const shady = (c, a) => [...byOne(c, a, c.derived.eased.hot), ...(c.derived.shade.size ? dryOf(c.state, a, standable(c.state, c.derived, a)).filter(i => c.derived.shade.has(i) && !c.derived.slabs.has(i)) : [])];

// The way to the nearest of these tiles, or null. A wader goes round shallow water if that's not far, unless it's after a paddle (splash).
export function wayTo(state, derived, a, goals, splash = false) {
  const g = state.grid, mv = gaitOf(a.sp);
  if (a.escaped) return route(g, tileOf(g, a), goals, SPECIES[a.sp].life ? "both" : "land", fits(derived, a), true);
  // Keeping its whole body in the pen all the way; else (an odd shaped pen) squeezing past the fence.
  const here = stayIn(derived, a), body = bodyTiles(derived.ex.get(a.ex), a.sp), good = goals.filter(i => body.has(i)), slog = mv === "wade" && !splash ? i => (g.water[i] !== W_NONE ? SHORE.slog : 1) : null;
  return route(g, tileOf(g, a), good, mv, i => here(i) && body.has(i), true, slog) || route(g, tileOf(g, a), good, mv, here, true, slog) || route(g, tileOf(g, a), goals, mv, here, true, slog);
}
function goTo(state, derived, a, goals, splash) {
  const p = wayTo(state, derived, a, goals, splash);
  if (p) a.path = p;
  return !!p;
}
// Head for the nearest free one of these tiles. All taken: "taken", or with squeeze in beside the others where there's most room.
function claim(state, derived, a, goals, squeeze) {
  const crowd = crowding(state, a), free = goals.filter(i => !crowd(i));
  if (free.length && goTo(state, derived, a, free)) return true;
  if (squeeze) return goTo(state, derived, a, emptiest(state, a, goals)) || goTo(state, derived, a, goals);
  return wayTo(state, derived, a, goals) ? "taken" : false;
}

// Head off to where its head comes to one of these tiles (a feeder, a prop, a fence), or failing that (beside) where its feet are beside one.
// True if it's on its way, "taken" if others have every spot (squeeze: it goes anyway), false if there's no way there.
// spots: feet tile -> the tile it's there for, which it turns to (a.look).
function headTo(state, derived, a, targets, { squeeze = false, beside = true, spots = headSpots(state.grid, a.sp, targets) } = {}) {
  const g = state.grid, t = derived.ex.get(a.ex), body = t && bodyTiles(t, a.sp), here = stayIn(derived, a), open = j => here(j) && walkable(g, j, gaitOf(a.sp));
  if (!t) return false;
  const next = new Map(targets.flatMap(i => neighbours(g, i).map(j => [j, i])));
  for (const [map, whole] of beside ? [[spots, true], [next, false]] : [[spots, true]]) {
    const goals = [...map.keys()].filter(j => open(j) && (!whole || body.has(j))), went = goals.length && claim(state, derived, a, goals, squeeze);
    if (went === true) a.look = map.get(a.path.length ? a.path[a.path.length - 1] : tileOf(g, a));
    if (went) return went;
  }
  return false;
}
// Every spot at these tiles is taken: stand by for a turn, at the free tile nearest them. One already standing by stays put.
// False in a pen too full to have a free tile to wait on.
function standBy(state, derived, a, what, targets) {
  const g = state.grid, here = tileOf(g, a);
  if (a.waits === what && !crowding(state, a)(here)) { a.t = ANIMAL.turn; return "wait"; }
  const spots = idleSpots(state, derived, a);
  if (!spots.length) return false;
  const far = i => Math.min(...targets.map(j => Math.hypot(i % g.w - j % g.w, ((i / g.w) | 0) - ((j / g.w) | 0))));
  for (const i of spots.map(i => [far(i), i]).sort((p, q) => p[0] - q[0]).slice(0, 5)) if (goTo(state, derived, a, [i[1]])) break;
  a.waits = what; a.t = ANIMAL.turn;
  return "wait";
}
// It just had its turn at this, and a needier one is standing by for it.
const hadTurn = (state, a, what, need) => a.act === what && state.animals.some(b => b !== a && b.ex === a.ex && !b.crated && b.waits === what && b.need[need] > a.need[need]);
const desperate = n => n >= ANIMAL.squeezeFrom;
const tilesOf = (state, ids) => state.buildings.filter(b => ids.includes(b.id)).flatMap(b => bldTiles(state.grid, b.x, b.y, BUILDINGS[b.type], b.rot));
// The two tiles nearest an item's middle; from its end, the one that puts their heads level with what hangs there.
// Something's hung on it and it's turned: it runs away from us.
const endOn = b => !!BUILDINGS[b.type].hung && !!(b.rot & 1);
const heartOf = (state, b, tiles) => { if (endOn(b)) return [...tiles].sort((p, q) => p - q).slice(tiles.length / 2, tiles.length / 2 + 1); const mid = b.x + (BUILDINGS[b.type].w - 1) / 2, off = i => Math.abs(i % state.grid.w - mid); return [...tiles].sort((p, q) => off(p) - off(q)).slice(0, 2); };
function waterSpots(state, derived, a) {
  const g = state.grid, t = derived.ex.get(a.ex);
  if (!t) return [];
  return t.tiles.filter(i => walkable(g, i, gaitOf(a.sp)) && (g.water[i] !== W_NONE || neighbours(g, i).some(j => g.water[j] !== W_NONE)));
}

// Its head over the edge of the water, its feet still on the bank: water at the head and none just before it. Or at a water dish.
function drinkSpots(state, derived, a) {
  const g = state.grid, t = derived.ex.get(a.ex), wet = t ? t.tiles.filter(i => g.water[i] !== W_NONE) : [], out = headSpots(g, a.sp, wet);
  for (const [i, w] of out) { const back = Math.sign(i % g.w - w % g.w); if (back && g.water[w + back] !== W_NONE) out.delete(i); }
  const dishes = t ? tilesOf(state, t.drinkers) : [];
  for (const [i, d] of headSpots(g, a.sp, dishes)) if (!out.has(i)) out.set(i, d);
  return [out, [...wet, ...dishes]];
}

// The dead animals in its pen, if it eats meat or fish.
const meatFor = (a, c) => (eatsMeat(a.sp) && a.ex ? pilesIn(c.state, c.derived, a.ex) : []);

// A day's food takes off a day's hunger.
const fed = (a, n) => { a.need.hunger = Math.max(0, a.need.hunger - (n / SPECIES[a.sp].food) * (100 / ANIMAL.fullDays.hunger)); };
// The items in its pen worth a go just now, best first.
const toysFor = (a, c) => (c.t && c.t.props.length ? c.state.buildings.filter(b => c.t.props.includes(b.id)).map(b => [treat(a, b), b]).filter(([n]) => n > 0).sort((p, q) => q[0] - p[0]).map(p => p[1]) : []);

// ---- scenery (scenery.js) ----
// How much it wants to do this with some of the scenery (c.sights is looked up once a choice). No roll without any, so a bare pen's luck is as it was.
const drawn = use => (a, c) => { if (c.sights === undefined) c.sights = sights(c.state, c.derived, a); return c.sights && c.sights[use].length ? SCENERY.want + rand(c.state) * 20 : 0; };
const amused = a => { a.need.enrich = Math.max(0, a.need.enrich - SCENERY.fun); };
// Take it there, and those of its herd close by with it. go(b): send b off, false if it can't.
function withSchool(c, a, act, go) {
  if (!go(a)) return false;
  seenIt(c.state, a);
  for (const b of schoolOf(c.state, a).slice(0, SCENERY.most)) if (go(b)) { b.act = act; delete b.look; delete b.waits; seenIt(c.state, b); }
  return true;
}
// One route by way of all these stops, or null.
function trip(state, derived, a, stops) {
  const g = state.grid, out = []; let from = a;
  for (const i of stops) { const p = wayTo(state, derived, from, [i]); if (!p) return null; out.push(...p); from = { ...a, x: i % g.w + 0.5, y: ((i / g.w) | 0) + 0.5 }; }
  return out;
}

const diveTo = (a, c) => { const spots = deepOf(c.state, a, idleSpots(c.state, c.derived, a)); return spots.length > 1 && goTo(c.state, c.derived, a, [pick(c.state, spots)]); };

// What an animal can do. score: how much it wants to (0 = not at all); start: head off, false if it can't;
// or "wait" if it stands by for a turn; finish: what doing it changes, once its time runs out at the spot. ctx: { state, derived, bus, s, t, ex }.
const ACTIONS = {
  test: {   // push on the pen's weakest fence tile; only when the fence is under its danger, likelier when bored
    score: (a, c) => (c.t && !swims(a.sp) && c.t.security < c.s.danger ? 60 + Math.max(a.need.enrich, ANIMAL.bored) * 0.5 * quirk(a, "fence") : 0),
    start(a, c) {
      const t = c.t; if (!headTo(c.state, c.derived, a, [t.weakest], { squeeze: true })) return false;
      a.t = 60;
      if (!c.state.testing[t.weakest]) c.bus.emit("notify", { text: `${called(a)} is testing the fence.`, ex: a.ex });
      return true;
    },
    finish(a) { a.need.enrich = Math.max(0, a.need.enrich - 10); },
  },
  eat: {
    score: (a, c) => (c.ex && ((c.ex.food[c.s.foodType] || 0) > 0 || meatFor(a, c).length) && !hadTurn(c.state, a, "eat", "hunger") ? a.need.hunger * quirk(a, "eat") : 0),
    start(a, c) {
      delete a.pile;
      const piles = meatFor(a, c).map(p => [Math.hypot(p.x - a.x, p.y - a.y), p]).sort((p, q) => p[0] - q[0]).map(p => p[1]);   // a dead animal before the feeder
      for (const p of piles) if (headTo(c.state, c.derived, a, [tileOf(c.state.grid, p)], { squeeze: true }) === true) { a.pile = p.id; a.t = 10; return true; }
      if (!((c.ex.food[c.s.foodType] || 0) > 0)) return false;
      const at = tilesOf(c.state, c.t ? c.t.feeders : []), go = squeeze => headTo(c.state, c.derived, a, at, { squeeze });
      let went = go(desperate(a.need.hunger * quirk(a, "squeeze")));
      if (went === "taken") { if (standBy(c.state, c.derived, a, "eat", at)) return "wait"; went = go(true); }
      if (went) a.t = 10;
      return went;
    },
    finish(a, c) {
      if (!c.ex) return;
      if (a.pile) { fed(a, eatPile(c.state, a.pile, c.s.food / 2)); delete a.pile; return; }
      const meal = Math.min(c.ex.food[c.s.foodType] || 0, c.s.food / 2), eaten = c.state.books.today.eaten;
      c.ex.food[c.s.foodType] -= meal; eaten[c.s.foodType] = (eaten[c.s.foodType] || 0) + meal;
      fed(a, meal);
    },
  },
  drink: {
    score: (a, c) => (c.s.moves === "swim" ? 0 : a.need.thirst),
    start(a, c) {
      if ((c.s.life || c.s.wades) && c.state.grid.water[tileOf(c.state.grid, a)] !== W_NONE && !crowding(c.state, a)(tileOf(c.state.grid, a))) { a.path = []; a.t = 5; return true; }   // it's in it already
      const [spots, wet] = drinkSpots(c.state, c.derived, a);
      const go = squeeze => {
        const went = headTo(c.state, c.derived, a, wet, { squeeze, spots }), all = went ? [] : waterSpots(c.state, c.derived, a);
        return went || (all.length > 0 && claim(c.state, c.derived, a, all, squeeze));
      };
      let went = go(desperate(a.need.thirst));
      if (went === "taken") { if (standBy(c.state, c.derived, a, "drink", wet)) return "wait"; went = go(true); }
      if (went) a.t = 5;
      return went;
    },
    finish(a) { a.need.thirst = 0; },
  },
  maul: {   // a big bored animal attacks a fence tile: wear only, so a kept-up fence still holds
    score: (a, c) => (c.t && !swims(a.sp) && c.t.fences.length && c.s.size >= ANIMAL.big && a.need.enrich * quirk(a, "fence") >= ANIMAL.maulFrom ? a.need.enrich * 0.9 : 0),
    start(a, c) {
      if (headTo(c.state, c.derived, a, [pick(c.state, c.t.fences)], { beside: false }) !== true && !headTo(c.state, c.derived, a, c.t.fences, { beside: false, squeeze: true })) return false;
      const f = a.look;
      a.fence = f; a.t = 45;
      if (a.noted !== c.state.day) { a.noted = c.state.day; c.bus.emit("notify", { text: `${called(a)} is attacking the fence.`, ex: a.ex }); }
      return true;
    },
    finish(a) { a.need.enrich = Math.max(0, a.need.enrich - 30); delete a.fence; },
  },
  rest: {   // lie down for a while: not a need, just more likely in its off hours, on each animal's own rolls so the park never naps at once
    score(a, c) {   // not out in weather it minds; in a shelter it lies some of it out
      if (c.s.rests === false || c.out) return 0;
      const base = (offHours(c.state, c.s) ? ANIMAL.lie.asleep : ANIMAL.lie.awake) + quirkSum(a, "lie") + rand(c.state) * 20;
      return c.harsh > 0 && indoors(a) && !(c.lamp && !c.storm) ? base + Math.max(0, c.harsh - WEATHER.settle) : base;
    },
    start(a, c) {   // in a shelter once the park has shut, or by a lamp, in the shade, or the nearest spot that's free, out of the way and by its company
      const nap = () => { a.t = range(c.state, ...ANIMAL.lie.nap); return true; };
      if (offHours(c.state, c.s) && !isOpen(c.state) && goIn(a, c)) return nap();
      const easy = a.escaped || c.storm ? [] : c.air > 0 ? shady(c, a) : c.lamp && (c.air < 0 || c.snow > 0) ? byOne(c, a, c.derived.eased.cold) : [];
      if (easy.length && claim(c.state, c.derived, a, easy) === true) return nap();
      if ((c.harsh > 0 || c.air > 0) && goIn(a, c)) return nap();
      const spots = company(c.state, a, haunt(c.state, a, idleSpots(c.state, c.derived, a), c.t ? c.t.feeders : []));
      if (!spots.length || !goTo(c.state, c.derived, a, spots)) a.path = [];
      a.t = range(c.state, ...ANIMAL.lie.nap); return true;
    },
    finish() {},
  },
  shelter: {   // out of the weather or the cold, in a shelter with room for it
    score: (a, c) => (a.escaped || !c.t || !c.t.shelters.length ? 0 : c.harsh),
    start(a, c) {
      if (!goIn(a, c)) return false;
      a.t = range(c.state, ...WEATHER.stay); return true;
    },
    finish() {},
  },
  warm: {   // cold, or snowed on: over by a heat lamp that's on, sooner than into a shelter
    score: (a, c) => (a.escaped || !c.lamp || c.air >= 0 && !(c.snow > 0) ? 0 : (c.lit ? HEAT.stay * Math.max(-c.air, c.snow) : 1 + Math.max(HEAT.want * -c.air, WEATHER.want * c.snow)) + rand(c.state) * 10),
    start(a, c) {
      const spots = byOne(c, a, c.derived.eased.cold); if (!spots.length) return false;
      if (!indoors(a) && spots.includes(tileOf(c.state.grid, a)) && !crowding(c.state, a)(tileOf(c.state.grid, a))) a.path = [];
      else if (claim(c.state, c.derived, a, spots) !== true) return false;
      a.t = range(c.state, ...HEAT.mins); return true;
    },
    finish() {},
  },
  cool: {   // too hot: into the water if it goes in, or the shade or the mist, whichever it fancies; with none of those, a shelter
    score: (a, c) => (a.escaped || c.air <= 0 || !c.t ? 0 : (c.here > 0 ? HEAT.want : HEAT.stay) * c.air + rand(c.state) * 10),
    start(a, c) {
      if (!indoors(a) && c.here <= 0 && !a.mud && !crowding(c.state, a)(tileOf(c.state.grid, a))) { a.path = []; a.t = range(c.state, ...HEAT.mins); return true; }   // it's cool where it is
      const g = c.state.grid, at = standable(c.state, c.derived, a), crowd = crowding(c.state, a);
      const wet = () => {
        if (!c.s.wades && !c.s.life) return false;
        const pool = c.s.wades ? fordOf(c.state, a, roomy(c.derived, a, at)) : at.filter(i => g.water[i] !== W_NONE), free = pool.filter(i => !crowd(i));
        return free.length > 0 && !!goTo(c.state, c.derived, a, [pick(c.state, free)], true);
      };
      const dry = () => { const spots = shady(c, a); return spots.length > 0 && claim(c.state, c.derived, a, spots) === true; };
      if (!(chance(c.state, 0.5) ? wet() || dry() : dry() || wet()) && !goIn(a, c)) return false;
      a.t = range(c.state, ...HEAT.mins); return true;
    },
    finish() {},
  },
  huddle: {   // no room in a shelter: a herd bunches up round its leader
    score: (a, c) => (a.escaped || !c.s.herd ? 0 : Math.max(0, WEATHER.want * c.out, HEAT.want * -c.here) - 5),
    start(a, c) {
      const g = c.state.grid, boss = leaderOf(c.state, a); if (!boss) return false;
      a.path = []; a.t = range(c.state, ...WEATHER.huddle);
      if (boss === a) return true;
      const at = boss.path.length ? boss.path[boss.path.length - 1] : tileOf(g, boss), d = i => Math.hypot(i % g.w - at % g.w, ((i / g.w) | 0) - ((at / g.w) | 0));
      if (d(tileOf(g, a)) <= c.s.body[0] / 2 + WEATHER.close && !crowding(c.state, a)(tileOf(g, a))) return true;
      const by = idleSpots(c.state, c.derived, a).sort((i, j) => d(i) - d(j)).slice(0, 4);
      if (by.length) goTo(c.state, c.derived, a, by);
      return true;
    },
    finish() {},
  },
  hover: {   // a fish never lies down: now and then it stops and hangs in the water a while, day and night alike
    score: (a, c) => (c.s.rests === false ? ANIMAL.hover.want + quirkSum(a, "lie") + rand(c.state) * 20 : 0),
    start(a, c) {
      const spots = idleSpots(c.state, c.derived, a);
      if (!spots.length || !goTo(c.state, c.derived, a, spots)) a.path = [];
      a.t = range(c.state, ...ANIMAL.hover.mins); return true;
    },
    finish() {},
  },
  play: {   // the best enrichment item in the pen that isn't old hat (play.js)
    score: (a, c) => (toysFor(a, c).length ? a.need.enrich * quirk(a, "play") : 0),
    start(a, c) {   // with every spot at one taken, the next best; at all of them, it does something else
      for (const b of toysFor(a, c)) {
        const all = tilesOf(c.state, [b.id]), at = endOn(b) ? heartOf(c.state, b, all) : all, go = (tiles, how) => headTo(c.state, c.derived, a, tiles, how) === true;
        if (BUILDINGS[b.type].heart && go(heartOf(c.state, b, at), { beside: false }) || go(at, { squeeze: desperate(a.need.enrich) })) { a.toy = b.id; a.t = PLAY.mins; return true; }
      }
      return false;
    },
    arrived(a, c) {   // what goes all at once goes a little before its time is up
      if (a.had || a.t > PLAY.savor) return;
      const b = c.state.buildings.find(b => b.id === a.toy), h = b && BUILDINGS[b.type].hangs;
      if (h && h.whole && b.left > 0) { const got = hadGo(c.state, a, b); if (got) { fed(a, got); a.had = true; } }
    },
    finish(a, c) {
      if (a.had) return;
      const b = c.state.buildings.find(b => b.id === a.toy), got = b && hadGo(c.state, a, b);
      if (!got) return;
      if (BUILDINGS[b.type].hangs) fed(a, got);
      if (BUILDINGS[b.type].rolls && !c.state.animals.some(o => o !== a && o.act === "play" && o.toy === b.id)) c.bus.emit("rolled", { id: b.id });
    },
  },
  wander: {
    score: (a, c) => 25 + rand(c.state) * 10,
    start(a, c) {
      const spots = company(c.state, a, haunt(c.state, a, idleSpots(c.state, c.derived, a), c.t ? c.t.feeders : []));
      if (spots.length) goTo(c.state, c.derived, a, [pick(c.state, spots)]);
      a.t = range(c.state, 5, 20); return true;
    },
    clockMoving: s => !!s.cruise,   // its time runs while it swims, or a cruiser would wander for ever
    arrived(a, c) {   // a cruiser (fish, sea reptiles) never stops mid-wander: it heads somewhere else
      if (!c.s.cruise || a.escaped) return;
      const spots = company(c.state, a, idleSpots(c.state, c.derived, a));
      if (spots.length > 1) goTo(c.state, c.derived, a, [pick(c.state, spots)]);
    },
    finish() {},
  },
  bask: {   // out on the bank in the sun, or up on a rock if there's one free
    score: (a, c) => (c.minds > 0 || c.air > 0 || !c.s.life && !hasSlab(c) ? 0 : wantsBask(c.state, a, freshSlab(c, a) ? a.need.enrich * quirk(a, "play") : 0)),   // a land animal only on a rock; a bored one is keener, as with a toy
    start(a, c) {
      const crowd = crowding(c.state, a), up = perchOf(c.state, c.derived, a, c.derived.slabs.size ? standable(c.state, c.derived, a) : []).filter(i => !crowd(i)); did(c.state, a, "bask");
      if (up.length && goTo(c.state, c.derived, a, [pick(c.state, up)])) { a.t = range(c.state, ...SHORE.mins.bask); return true; }
      const spots = c.s.life ? bankOf(c.state, idleSpots(c.state, c.derived, a)) : [];
      if (!spots.length || !goTo(c.state, c.derived, a, [pick(c.state, spots)])) return false;
      a.t = range(c.state, ...SHORE.mins.bask); return true;
    },
    finish(a, c) {
      const rock = c.derived.slabs.get(tileOf(c.state.grid, a)); a.stress = Math.max(0, a.stress - (rock ? SHORE.perch : SHORE.calm));
      if (rock) hadBask(a, rock.type);
    },
  },
  wallow: {   // one that likes mud lies down in it, one at a time, and shakes itself off after
    score: (a, c) => (c.minds > 0 || !c.s.wallows || !hasSlab(c, b => mudFor(a, b)) ? 0 : wantsWallow(c.state, a, hasSlab(c, b => mudFor(a, b) && !tiredOf(a, b.type)) ? a.need.enrich * quirk(a, "play") : 0)),
    start(a, c) {
      const crowd = crowding(c.state, a), busy = c.state.animals.filter(b => b !== a && b.act === "wallow").map(b => c.derived.slabs.get(b.path.length ? b.path[b.path.length - 1] : tileOf(c.state.grid, b)));
      const spots = perchOf(c.state, c.derived, a, roomy(c.derived, a, standable(c.state, c.derived, a)), true).filter(i => !crowd(i) && !busy.includes(c.derived.slabs.get(i))); did(c.state, a, "wallow");
      if (!spots.length || !goTo(c.state, c.derived, a, [pick(c.state, spots)])) return false;
      a.t = range(c.state, ...SHORE.mins.wallow) + SHORE.shake; return true;
    },
    arrived(a) { a.mud = Math.max(a.mud || 0, Math.min(1, 1 - (a.t - SHORE.shake - 6) / SHORE.coat.soaks)); },
    finish(a, c) {
      const b = c.derived.slabs.get(tileOf(c.state.grid, a)); if (!b) return;
      a.mud = 1; a.stress = Math.max(0, a.stress - SHORE.perch); hadBask(a, b.type);
    },
  },
  wade: {   // a big land animal cools its feet in the shallows, and its herd with it
    score: (a, c) => (c.minds > 0 || !c.t || !c.t.shallow ? 0 : wantsWade(c.state, a)),
    start(a, c) {
      const go = b => {
        const crowd = crowding(c.state, b), spots = fordOf(c.state, b, roomy(c.derived, b, standable(c.state, c.derived, b))).filter(i => !crowd(i)); did(c.state, b, "wade");
        if (!spots.length || !goTo(c.state, c.derived, b, [pick(c.state, spots)], true)) return false;
        b.t = range(c.state, ...SHORE.mins.wade); return true;
      };
      if (!go(a)) return false;
      for (const b of schoolOf(c.state, a)) if (go(b)) { b.act = "wade"; delete b.look; delete b.waits; }
      return true;
    },
    finish(a) { a.stress = Math.max(0, a.stress - SHORE.calm); },
  },
  dive: {   // all the way under for a while, from one deep spot to the next
    score: (a, c) => wantsDive(c.state, a),
    start(a, c) {
      did(c.state, a, "dive");
      if (!diveTo(a, c)) return false;
      a.t = range(c.state, ...SHORE.mins.dive); return true;
    },
    clockMoving: () => true,
    arrived(a, c) { diveTo(a, c); },
    finish() {},
  },
  lurk: {   // still in the water with only its eyes and back out, and off after whatever comes too close
    score: (a, c) => wantsLurk(c.state, a),
    start(a, c) {
      const all = idleSpots(c.state, c.derived, a), deep = deepOf(c.state, a, all), spots = deep.length ? deep : all.filter(i => c.state.grid.water[i] !== W_NONE); did(c.state, a, "lurk");
      if (!spots.length || !goTo(c.state, c.derived, a, [pick(c.state, spots)])) return false;
      a.t = range(c.state, ...SHORE.mins.lurk); return true;
    },
    arrived(a, c) {
      if (huntScore(c.state, c.derived, a, c.ex ? c.ex.food[c.s.foodType] || 0 : 0, SHORE.eager) && startHunt(c.state, c.derived, c.bus, a, SHORE.ambush)) a.act = "hunt";
    },
    finish() {},
  },
  refuge: {   // loose: to the nearest pond, to lie low in it, and off to another spot after a while
    score: (a, c) => wantsRefuge(c.state, a),
    start(a, c) {
      const spots = emptiest(c.state, a, refugeOf(c.state, c.derived, a, fits(c.derived, a))); did(c.state, a, "refuge");
      if (!spots.length || !goTo(c.state, c.derived, a, [pick(c.state, spots)])) return false;
      a.t = range(c.state, ...SHORE.mins.refuge); return true;
    },
    arrived(a, c) { if (!isHiding(c.state, a)) a.t = 0; },   // it never got there, or the pond's been filled in
    finish(a, c) { if (isHiding(c.state, a)) { a.need.thirst = 0; if (chance(c.state, 0.5)) did(c.state, a, "refuge"); else delete a.shore.refuge; } },
  },
  hide: {   // a small one shelters among the fronds, and its herd with it
    score: drawn("hide"),
    start: (a, c) => withSchool(c, a, "hide", b => {
      const crowd = crowding(c.state, b), ok = new Set(roomy(c.derived, b, standable(c.state, c.derived, b))), free = c.sights.hide.filter(i => ok.has(i) && !crowd(i));
      if (!free.length || !goTo(c.state, c.derived, b, [pick(c.state, free)])) return false;
      b.t = range(c.state, ...SCENERY.hide); return true;
    }),
    finish: amused,
  },
  nose: {   // poke at something growing there: from one side, then the other
    score: drawn("nose"),
    start(a, c) {
      const at = pick(c.state, c.sights.nose);
      if (headTo(c.state, c.derived, a, [at], { beside: false }) !== true) return false;
      a.t = range(c.state, ...SCENERY.nose); a.half = a.t / 2; seenIt(c.state, a); return true;
    },
    arrived(a, c) {
      if (!(a.t <= a.half) || a.look === undefined) return;
      delete a.half;
      const g = c.state.grid, x = a.look % g.w, side = Math.sign(a.x - x - 0.5);
      headTo(c.state, c.derived, a, [a.look], { beside: false, spots: new Map([...headSpots(g, a.sp, [a.look])].filter(([i]) => Math.sign(i % g.w - x) === -side)) });
    },
    finish: amused,
  },
  thread: {   // through a gap in the rocks, round, and through again, its herd behind it
    score: drawn("thread"),
    start(a, c) {
      const b = pick(c.state, c.sights.thread), gaps = gapsOf(c.state, b);
      return withSchool(c, a, "thread", m => {
        const ok = new Set(standable(c.state, c.derived, m)), path = trip(c.state, c.derived, m, lapsOf(c.state, m, b, pick(c.state, gaps), i => ok.has(i)));
        if (!path) return false;
        m.path = path; m.t = SCENERY.thread; return true;
      });
    },
    finish: amused,
  },
  hunt: {   // after a smaller animal in the pen, or people: a keeper who's walked in, or anyone once it's loose; hunts.js has it from there
    score: (a, c) => huntScore(c.state, c.derived, a, c.ex ? c.ex.food[c.s.foodType] || 0 : 0),
    start: (a, c) => startHunt(c.state, c.derived, c.bus, a),
    finish() {},
  },
  spat: {   // square up to a rival standing about nearby: mostly show, it leaves them both a bit stressed (badBlood: a real fight). a.spat: { with, on: they're at it }
    score: (a, c) => (offHours(c.state, c.s) || !pickFight(c.state, a) ? 0 : 45),
    start(a, c) {
      const g = c.state.grid, b = pickFight(c.state, a), at = tileOf(g, b), x = at % g.w, reach = Math.ceil((c.s.body[0] + SPECIES[b.sp].body[0]) / 2);
      coolOff(c.state, a);
      const ok = new Set(roomy(c.derived, a, standable(c.state, c.derived, a))), sides = [x - reach, x + reach].filter(n => n >= 0 && n < g.w).map(n => at - x + n).filter(i => ok.has(i));
      if (!sides.length || claim(c.state, c.derived, a, sides) !== true) return false;
      a.look = at; a.t = SOCIAL.spat.mins; a.spat = { with: b.id, on: false };
      coolOff(c.state, b); b.act = "spat"; b.spat = { with: a.id, on: false }; b.look = a.path.length ? a.path[a.path.length - 1] : tileOf(g, a);   // the other stands its ground
      b.t = a.path.length * 1.5 / (SPEED.animal * (c.s.speed || 1) * quirk(a, "walk")) + SOCIAL.spat.mins;
      return true;
    },
    arrived(a, c) {   // once they're both standing face to face
      const b = c.state.animals.find(b => b.id === a.spat.with);
      if (!b || b.crated || b.act !== "spat" || b.spat.with !== a.id) { a.t = 0; return; }   // the other has gone
      if (a.spat.on) { if (badBlood(a, b, feeling(c.state, a, b)) && a.t < SOCIAL.spat.mins / 2) scrap(c.state, a, b, "fight"); return; }
      if (!a.path.length && !b.path.length && Math.abs(a.x - b.x) <= (c.s.body[0] + SPECIES[b.sp].body[0]) / 2 + 1 && Math.abs(a.y - b.y) < 0.5) { a.spat.on = b.spat.on = true; a.t = b.t = SOCIAL.spat.mins; }
    },
    finish(a) { if (a.spat && a.spat.on) a.stress = Math.min(100, a.stress + SOCIAL.spat.stress); },
  },
  wait: { score: () => 0, finish() {} },   // standing by for a turn (standBy): it looks again every few minutes
};

// minds: how much it minds this weather anywhere; out: how much it's caught out in it just now. air: how it takes the cold (below 0) or heat anywhere; here: where it is.
// lamp: there's a heat lamp on in its pen; lit: it's by it, where snow doesn't bother it either. storm, snow: how much it minds those just now.
// harsh: how much it wants in out of the weather and the cold.
const ctxOf = (state, derived, bus, a, sky = skyNow(state), air = airFor(state, a)) => {
  const lamp = derived.eased.lamps.has(a.ex), lit = lamp && !indoors(a) && derived.eased.cold.has(tileOf(state.grid, a)), all = minds(a, sky), snow = sky.kind === "snow" ? Math.max(0, all) : 0, felt = lit && snow ? 0 : all;
  return { air, here: feels(state, derived, a, air), minds: felt, lamp, lit, snow, storm: all > 0 && !snow, harsh: Math.max(0, WEATHER.want * felt, lit ? 0 : HEAT.want * -air), out: Math.max(0, exposure(state, derived, a, sky)), state, derived, bus, s: SPECIES[a.sp], t: derived.ex.get(a.ex), ex: state.exhibits.find(e => e.id === a.ex) };
};

// Pick and start the action that best fixes the most urgent need.
function choose(c, a) {
  delete a.look; delete a.spat; delete a.hunt; delete a.from; delete a.toy; delete a.had; delete a.half; if (!indoors(a)) leaveDen(a);
  const options = Object.entries(ACTIONS).map(([k, act]) => [k, act.score(a, c)]).filter(([, n]) => n > 0);
  options.sort((p, q) => q[1] - p[1]);
  for (const [k] of options) {
    const went = ACTIONS[k].start(a, c);
    if (!went) continue;
    a.act = went === "wait" ? "wait" : k;
    if (a.act !== "wait") delete a.waits;
    return;
  }
  delete a.waits;
  a.act = "idle"; a.t = 10;
}

// Is there a basking rock in its pen? And one it fits on that hasn't got old? Or a wallow it fits in?
const fitsOn = (a, b) => { const def = BUILDINGS[b.type]; return lengthOn(a.sp, def) <= def.top[1] - def.top[0]; }, mudFor = (a, b) => mudSuits(a.sp, BUILDINGS[b.type]) && fitsOn(a, b);
const hasSlab = (c, ok = b => !BUILDINGS[b.type].mud) => { for (const [i, b] of c.derived.slabs) if (c.t && c.derived.exOf[i] === c.t.id && ok(b)) return true; return false; };
const freshSlab = (c, a) => hasSlab(c, b => !BUILDINGS[b.type].mud && fitsOn(a, b) && !tiredOf(a, b.type));

// Is it outside this species' waking hours right now?
const offHours = (state, s) => ((s.active || "day") === "day") !== isDay(state);

// Which way it faces as it swims: 1 forward, -1 for one that goes backward.
export const wayOn = s => (s.backward ? -1 : 1);

export function animalTick(state, derived, bus, dt) {
  const g = state.grid, sky = skyNow(state);
  for (const a of state.animals) {
    if (a.crated) continue;
    const s = SPECIES[a.sp];
    for (const k of needsOf(s)) {
      const rate = (100 / (ANIMAL.fullDays[k] * DAY_MIN)) * ((s.drain && s.drain[k]) || 1);
      a.need[k] = Math.min(100, a.need[k] + rate * dt);
    }
    playTick(a, dt, 1 + effect(state, "fresh")); mudTick(state, a, sky, dt);
    if (denTick(state, a, dt)) continue;
    if (huntTick(state, derived, a, dt) || ["idle", "wander", "hover", "test", "maul"].includes(a.act) && turnOn(state, derived, bus, a)) { delete a.kick; continue; }
    if (hidden(a) && a.act === "rest" && a.t > 12 && isOpen(state) && !minds(a, sky) && !airFor(state, a)) a.t = 2 + a.id % 10;   // up for the visitors
    if ((a.act === "rest" || a.act === "bask") && a.t > 12 && exposure(state, derived, a, sky) >= WEATHER.felt) a.t = 2 + a.id % 10;   // it gets up, each in its own time
    const pace = (s.speed || 1) * quirk(a, "walk");
    if (!(s.darts && s.darts.glide ? glide(g, a, s.darts, dt * pace, wayOn(s), !(s.cruise && a.act === "wander" && !a.escaped)) : s.darts ? dart(g, a, s.darts, dt * pace, wayOn(s), () => chance(state, s.darts.rests)) : walk(g, a, SPEED.animal * pace, dt, wayOn(s)))) { if (ACTIONS[a.act] && ACTIONS[a.act].clockMoving && ACTIONS[a.act].clockMoving(s)) a.t -= dt; continue; }
    if (a.look !== undefined) { const d = a.look % g.w - Math.floor(a.x); if (d) a.face = d > 0 ? 1 : -1; }   // turned to what it came for
    if (a.act === "test") testFence(state, derived, bus, a, dt);
    if (a.act === "maul" && a.fence !== undefined) g.cond[a.fence] = Math.max(0, g.cond[a.fence] - (WEAR.mauledPerHour * dt) / 60);
    if ((a.t -= dt) > 0) { if (ACTIONS[a.act] && ACTIONS[a.act].arrived) ACTIONS[a.act].arrived(a, ctxOf(state, derived, bus, a, sky)); continue; }
    const c = ctxOf(state, derived, bus, a, sky);
    if (ACTIONS[a.act]) ACTIONS[a.act].finish(a, c);
    choose(c, a);
  }
}

// An animal at its pen's weakest tile wears it down; after enough hours under its danger, the tile breaks.
function testFence(state, derived, bus, a, dt) {
  const t = derived.ex.get(a.ex), g = state.grid;
  if (!t || swims(a.sp) || t.weakest < 0 || t.security >= SPECIES[a.sp].danger) return;
  const f = t.weakest, h = (state.testing[f] = (state.testing[f] || 0) + dt / 60);
  g.cond[f] = Math.max(0, g.cond[f] - (WEAR.testedPerHour * dt) / 60);
  if (h >= WEAR.breakHours) {
    delete state.testing[f];
    bus.emit("breakFence", { tile: f, by: a.id });
  }
}

// Mark an animal bored or cramped. Said once for a species in a pen, and again only after they've all been cleared.
function warn(state, bus, a, what, on, off) {
  if (off) a[what] = false;
  if (!on || a[what]) return;
  const pen = !a.escaped && state.exhibits.find(e => e.id === a.ex);
  if (pen && !animalsIn(state, a.ex).some(b => b.sp === a.sp && b[what])) bus.emit("notify", { text: `${SPECIES[a.sp].name} in ${pen.name}: ${what}.`, urgent: true });
  a[what] = true;
}

// Hourly: stress eases toward what the needs, the habitat and being loose call for; health falls while a need
// sits at 100 or stress stays high, and heals when all is well; at 0 the animal dies. Happiness sums it up.
export function updateWellbeing(state, derived, bus) {
  const S = ANIMAL.stress, H = ANIMAL.health, sky = skyNow(state), messes = new Map();
  const messOf = id => { if (!messes.has(id)) messes.set(id, mess(state, derived, id)); return messes.get(id); };
  for (const a of state.animals) {
    if (a.crated) continue;
    const s = SPECIES[a.sp], keys = needsOf(s), t = !a.escaped && derived.ex.get(a.ex);
    const here = t ? animalsIn(state, a.ex).filter(b => b.sp === a.sp).length : 0;
    const hab = t ? habitatScore(state, a.sp, t, here).overall : 0;
    const wt = k => S.weights[k] ?? 1, needPart = keys.reduce((n, k) => n + wt(k) * Math.max(0, (a.need[k] - 70) / 30), 0) / keys.reduce((n, k) => n + wt(k), 0);
    // Short of its minimum room: 1 at half of it, and past that how many times over full the pen is.
    const share = t ? roomShare(state, a.sp, t, here) : 1, cramped = share < 1 ? Math.min(H.crampedMax, Math.max(2 * (1 - share), 1 / share - 1)) : 0;
    const w = waterFelt(state, t && state.exhibits.find(e => e.id === a.ex), a), dirty = t ? messOf(a.ex) : 0; a.view = w.view * (1 - DUNG.view * dirty);
    const calls = 100 * Math.min(1, w.stress + (t && lowWalls(state, t, a.sp) ? ANIMAL.sea.walls : 0) + S.needs * needPart + S.habitat * (1 - hab) + S.cramped * Math.min(1, cramped) + (a.escaped ? S.loose : 0));
    // Caught out in weather it minds. a.out: which, for the view.
    const felt = exposure(state, derived, a, sky), wet = felt >= WEATHER.felt ? felt : 0;
    a.out = wet ? sky.kind : "";
    // Too hot or too cold where it is. a.feel: which, for the view.
    const temp = feels(state, derived, a), bad = Math.abs(temp);
    a.feel = bad >= HEAT.shown ? (temp < 0 ? "cold" : "hot") : "";
    // Its nerves and its friends raise or lower that, but the weather, the heat or cold, being skittish or missing someone never by itself makes it ill.
    const pal = friendsOf(state, a).some(b => together(a, b));
    const target = Math.min(calls * quirk(a, "stress") * (pal ? SOCIAL.calm : 1) + (a.missing ? SOCIAL.grief : 0) + Math.max(WEATHER.stress * wet, HEAT.stress * bad), Math.max(calls, stressedAt(a.sp) - 1));
    a.stress += (target - a.stress) * S.ease;
    // Hunger and thirst past starveFrom cost health, faster the closer they get to 100.
    const starving = ["hunger", "thirst"].filter(k => keys.includes(k))
      .reduce((n, k) => n + Math.max(0, (a.need[k] - H.starveFrom) / (100 - H.starveFrom)), 0);
    // Small animals bored past starveFrom get sick, and so do swimmers (other big ones attack the fence instead).
    const sick = s.size < ANIMAL.big || swims(a.sp) ? Math.max(0, (a.need.enrich - H.starveFrom) / (100 - H.starveFrom)) : 0;
    // Disease from crowding takes some sooner than others (by id, 0.5 to 1.5), so a full pen thins out instead of dying at once.
    const frail = 0.5 + ((a.id * 0.618) % 1);
    const strained = a.stress < stressedAt(a.sp) ? 0 : swims(a.sp) ? ANIMAL.sea.stressed * (a.stress - ANIMAL.sea.from) / (100 - ANIMAL.sea.from) : H.stressed;
    if (starving || sick || cramped || w.hurt || strained) a.health -= w.hurt + starving * H.starve + sick * H.boredSick + cramped * frail * H.cramped + strained;
    else if (a.stress < H.stressFrom / 2) a.health += H.heal * (1 + effect(state, "heal"));
    a.health = Math.max(0, Math.min(100, a.health));
    if (a.health < H.weak && !a.weak) { a.weak = true; bus.emit("notify", { text: `${called(a)} is sickly.`, urgent: true }); }
    else if (a.health >= H.weak + 10) a.weak = false;
    warn(state, bus, a, "bored", a.need.enrich >= ANIMAL.boredAt, a.need.enrich < ANIMAL.bored);
    warn(state, bus, a, "cramped", share < 1, share >= 1);
    const met = 1 - keys.reduce((n, k) => n + a.need[k], 0) / (100 * keys.length);
    a.happy = Math.round(100 * (0.45 * hab + 0.35 * met + 0.2 * (1 - a.stress / 100)) + (pal ? SOCIAL.happy[0] : 0) + (a.missing ? SOCIAL.happy[1] : 0) + Math.min(WEATHER.happy * wet, HEAT.happy * bad) + (felt < 0 ? WEATHER.likes : 0) + w.happy - DUNG.happy * dirty);
    a.happy = Math.max(0, Math.min(100, a.happy));
    // Nothing makes up for an empty stomach, or for being ill.
    const M = ANIMAL.misery, worst = Math.max(a.need.hunger, keys.includes("thirst") ? a.need.thirst : 0);
    a.happy = Math.round(Math.min(a.happy, 100 - (100 - M.least) * Math.max(0, worst - M.from) / (100 - M.from), a.health + M.health));
    if (a.escaped) a.happy = Math.min(a.happy, 20);
  }
  for (const a of state.animals.filter(a => !a.crated && a.health <= 0)) bus.emit("animalDied", { animal: a.id });
}

// After the grid changes: an animal no longer standing in its exhibit has escaped. Swimmers can't leave the
// water, so they never escape: a tank that's opened is empty (water.js), and they're in crates where they were. In a pond, an open pen
// keeps them (it waits in openPens) until it closes again, and one that's gone for good puts them in a crate.
export function settleAnimals(state, derived, bus) {
  const g = state.grid, boxed = new Map(); checkDens(state);
  for (const a of state.animals) {
    if (a.crated) { if (!a.carried) a.ex = derived.exOf[tileOf(g, a)] || 0; continue; }
    const here = derived.exOf[tileOf(g, a)];
    if (!a.escaped && here !== a.ex) {
      const at = state.exhibits.find(e => e.id === here), was = (state.openPens || []).find(e => e.id === a.ex);
      if (swims(a.sp) && (isTank(was) || fitProblem(a.sp, at?.biome, at?.water?.sea))) {   // its tank is empty, or runs into one of other water
        boxed.set(a.ex, [...(boxed.get(a.ex) || []), a]); continue; }
      if (here && state.exhibits.some(e => e.id === here)) { a.ex = here; continue; }
      if (SPECIES[a.sp].moves === "swim") {
        a.path = []; a.act = "idle"; a.t = 0;
        if (!(state.openPens || []).some(e => e.id === a.ex)) { crateUp(state, derived, a); bus.emit("notify", { text: `${called(a)} is in a crate.` }); }
        continue;
      }
      a.home = a.ex; a.escaped = true; delete a.noHunt; a.ex = 0; a.path = []; a.act = "idle"; a.t = 0;
      bus.emit("notify", { text: `${called(a)} has escaped!`, urgent: true });
      bus.emit("escaped", { animal: a.id });
    }
  }
  for (const [id, them] of boxed) {
    const e = state.openPens.find(e => e.id === id);
    for (const a of them) { ownSpot(state, a); crateUp(state, derived, a); }
    bus.emit("notify", { text: `${e ? `${e.name} is empty. ` : ""}${them.length > 1 ? `${them.length} animals are in crates.` : `${called(them[0])} is in a crate.`}`, urgent: true });
  }
}
// The nearest open tile to where it is without a crate on it, inside the same walls.
function ownSpot(state, a) {
  const g = state.grid, seen = new Set([tileOf(g, a)]);
  for (const i of seen) {
    if (!g.struct[i] && !crateOn(state, i, a)) { if (i !== tileOf(g, a)) placeAt(g, a, i); return; }
    for (const j of neighbours(g, i)) if (g.struct[j] !== S_FENCE) seen.add(j);
  }
}
