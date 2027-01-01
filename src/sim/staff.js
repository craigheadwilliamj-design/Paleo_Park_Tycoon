// The job board and the staff who work it. Systems post jobs; staff of the matching role claim the best one
// for their distance, do it, and free it. Nobody else tells staff what to do. With no work they keep busy: a keeper
// goes to see an animal, a mechanic looks over the fences, a guard stands with the guests, a janitor waits near the food. A scientist has no jobs: they go from pen to pen and study.
// An aquarist does what has to be done inside a tank: up the ladder and into the water. Keepers stay out of tanks. Who they are is people.js.
import { takeOut, putBack } from "./stores.js";
import { effect, bestStudy, scientistStudies } from "./science.js";
import { SPEED, FOOD, COND, STAFF, PLAY, WATER, RIDES, CROWD, DUNG, S_PATH, S_STAFF, W_DEEP, DAY_MIN, LITTER } from "./config.js";
import { SPECIES, DANGEROUS, BUILDINGS, FENCES } from "./data.js";
import { neighbours, walkable, idx, isFence, fenceId, frontTiles } from "./grid.js";
import { route, flood } from "./paths.js";
import { rand, range, pick } from "./rng.js";
import { stars, trait, total, walkSpeed, workTime, carries, wageOf, replaceApplicant } from "./people.js";
import { canPlay, tiredOf } from "./play.js";
import { called } from "./quirks.js";
import { walk, tileOf, placeAt } from "./movers.js";
import { waterJobs, isTank, handClean } from "./water.js";
import { rideJobs } from "./rides.js";
import { dungJobs, dungIn, scoop, droned } from "./dung.js";
import { litterJobs, patch, sweep, holds } from "./litter.js";
import { banksOf } from "./shore.js";
import { charging, restless } from "./hunts.js";
import { animalsIn, crateUp, uncrateProblem, letOut, crateOn } from "./animals.js";

// ---- jobs ----
// A job: {id, key, kind, role, ex?, tile?, type?, animal?, pri, by (staff id or 0), why, at: when it was posted}. key stops duplicates.
// A haul job moves an animal (live in its pen, or already crated) to tile, in exhibit ex (0: outside, it stays a crate).
export function postJob(state, job) {
  if (state.jobs.some(j => j.key === job.key)) return;
  state.jobs.push({ id: state.nextId++, by: 0, why: "", at: state.day * DAY_MIN + state.clock, ...job });
}
const tankAt = (state, exId) => !!exId && isTank(state.exhibits.find(e => e.id === exId));
// Whose job a pen's feeding is, and how they get about: an aquarist swims.
const feederOf = (state, exId) => (tankAt(state, exId) ? "aquarist" : "keeper");
const gait = s => (s.role === "aquarist" ? "dive" : "staff");
// Jobs that take food from a shed to a pen.
export const bringsFood = job => job.kind === "feed" || job.kind === "hang";
const dropJob = (state, job) => { state.jobs = state.jobs.filter(j => j !== job); };

// One pen's feed jobs: a type its animals eat that's under half full (of a big feeder, as much as they need). Near empty with someone hungry, it can't wait.
function planFeed(state, derived, e) {
  const t = derived.ex.get(e.id), here = animalsIn(state, e.id), types = new Set(here.map(a => SPECIES[a.sp].foodType));
  for (const j of state.jobs.filter(j => j.kind === "feed" && j.ex === e.id && !j.by && !(t && t.feeders.length && types.has(j.type)))) dropJob(state, j);
  if (t && t.feeders.length) for (const type of types) {
    const eaters = here.filter(a => SPECIES[a.sp].foodType === type), have = e.food[type] || 0, key = `feed:${e.id}:${type}`;
    const daily = eaters.reduce((n, a) => n + SPECIES[a.sp].food, 0);
    if (have >= Math.min(t.holds * 0.5, Math.max(FOOD.refill.least, daily * FOOD.refill.days))) continue;
    const urgent = have < daily / 4 && eaters.some(a => a.need.hunger >= 50);
    postJob(state, { key, kind: "feed", role: feederOf(state, e.id), ex: e.id, type });
    const job = state.jobs.find(j => j.key === key); job.pri = urgent ? 4 : 2; if (!job.by) job.role = feederOf(state, e.id);   // the pen may have become a tank
  }
  // Hungry with nothing to eat, and nobody able to bring it: say why, once a day.
  const type = [...types].find(k => (e.food[k] || 0) < 1 && here.some(a => SPECIES[a.sp].foodType === k && a.need.hunger >= STAFF.hungryFrom));
  if (!type || e.warned === state.day) return "";
  const job = state.jobs.find(j => j.key === `feed:${e.id}:${type}`);
  const why = !t || !t.feeders.length ? "No feeder." : !state.staff.some(s => s.role === feederOf(state, e.id)) ? `No ${feederOf(state, e.id)}.` : job && !job.by ? job.why : "";
  if (why) e.warned = state.day;
  return why;
}

// The food put out for a pen to play with (BUILDINGS hangs), nearly gone: more of it, once they've been fed, while anyone in there still cares for it.
function planHangs(state, derived) {
  const low = b => { const h = BUILDINGS[b.type].hangs, ex = h && derived.exOf[idx(state.grid, b.x, b.y)]; return ex && (b.left || 0) <= h.n * PLAY.restock && animalsIn(state, ex).some(a => canPlay(a.sp, b.type) && !tiredOf(a, b.type)) ? ex : 0; };
  for (const j of state.jobs.filter(j => j.kind === "hang" && !j.by)) { const b = state.buildings.find(b => b.id === j.bld); if (!b || low(b) !== j.ex) dropJob(state, j); }
  for (const b of state.buildings) { const ex = low(b); if (ex) postJob(state, { key: `hang:${b.id}`, kind: "hang", role: feederOf(state, ex), ex, bld: b.id, type: BUILDINGS[b.type].hangs.type, pri: 1 }); }
}

// Look over the park and post what needs doing. Runs every quarter of a park hour.
export function planJobs(state, derived, bus) {
  const g = state.grid;
  for (const j of state.jobs) if (j.by && !state.staff.some(s => s.id === j.by && s.job === j.id)) j.by = 0;   // nobody's really on it
  for (const j of state.jobs.filter(j => j.kind === "feed" && !j.by && !state.exhibits.some(e => e.id === j.ex))) dropJob(state, j);
  for (const e of state.exhibits) { const why = planFeed(state, derived, e); if (why && bus) bus.emit("notify", { text: `Hungry in ${e.name}: ${why}`, urgent: true }); }
  planHangs(state, derived);
  const due = [...waterJobs(state, derived), ...rideJobs(state), ...dungJobs(state, derived).filter(j => !dangerousPen(state, j.ex) || byChute(state, derived, j.ex) && !edgy(state, j.ex)), ...litterJobs(state, derived)];   // without a chute, dangerous ones are scooped while they're in there feeding (scoopToo)
  for (const j of state.jobs.filter(j => ["unclog", "scrub", "clean", "service", "scoop", "sweep", "empty", "wash"].includes(j.kind) && !j.by && !due.some(k => k.key === j.key))) dropJob(state, j);
  for (const j of due) { postJob(state, j); state.jobs.find(k => k.key === j.key).pri = j.pri; }
  for (const a of state.animals) if (a.escaped && !a.crated)
    postJob(state, { key: `catch:${a.id}`, kind: "catch", role: "guard", animal: a.id, pri: 5 });
  for (let i = 0; i < g.cond.length; i++)
    if (isFence(g, i) && g.cond[i] < COND.worn) postJob(state, { key: `fix:${i}`, kind: "repair", role: "mechanic", tile: i, pri: g.cond[i] < COND.damaged ? 3 : 1 });
}
// Something was built or cleared: jobs nobody could do are worth another look right away.
export function recheck(state) { for (const j of state.jobs) j.wait = 0; }

const dangerousPen = (state, exId) => animalsIn(state, exId).some(a => SPECIES[a.sp].danger >= DANGEROUS);

// Work from the gate, or the ladder, when the animal or its tile makes walking into the pen unsafe.
const haulFromGate = (state, exId, a, tile) => exId && (SPECIES[a.sp].danger >= DANGEROUS
  || SPECIES[a.sp].moves === "swim" || dangerousPen(state, exId) || !walkable(state.grid, tile, "staff"));

// A dangerous pen with a chute is fed through it. Without one a keeper takes the food in on foot, whatever's in there (hunts.js).
const byChute = (state, derived, exId) => !!derived.ex.get(exId)?.chutes.length && dangerousPen(state, exId);
const goesInto = (state, derived, stage, job) => (job.role === "aquarist" ? (job.kind !== "haul" && stage !== "fetch" ? job.ex : 0) : (job.kind === "scoop" || bringsFood(job) && stage === "deliver" && !byChute(state, derived, job.ex)) && dangerousPen(state, job.ex) ? job.ex : 0);

// Where staff may walk: anywhere outside, and inside pens that hold nothing dangerous. One already in such a pen may walk out of it.
// into: a dangerous pen they're feeding on foot, or the tank an aquarist is off to: they swim nowhere else.
function staffAllow(state, derived, s, into = 0) {
  const here = derived.exOf[tileOf(state.grid, s)], bad = new Set(state.exhibits.filter(e => e.id !== here && e.id !== into && dangerousPen(state, e.id)).map(e => e.id));
  const tanks = s.role === "aquarist" && new Set(state.exhibits.filter(isTank).map(e => e.id));
  if (tanks) return i => { const ex = derived.exOf[i] || 0; return tanks.has(ex) ? ex === here || ex === into : !bad.has(ex) && state.grid.water[i] !== W_DEEP; };
  return i => !bad.has(derived.exOf[i]);
}

// Standable tiles at a building's front (any side for feeders and props), for staff.
function besideBuilding(state, b, who = "staff") {
  const g = state.grid;
  return frontTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot).filter(j => walkable(g, j, who));
}

// A few tiles spread over a tank for a job that's all over it, other ones each time. list: which tiles it could be.
const spread = (list, job) => (list.length ? Array.from({ length: 6 }, (_, k) => list[(job.id * 7919 + Math.floor(k * list.length / 6)) % list.length]) : []);

// Standable tiles just outside an exhibit's gates or ladders.
function outsideGates(state, derived, exId) {
  const g = state.grid, t = derived.ex.get(exId);
  return t ? t.gates.flatMap(i => neighbours(g, i).filter(j => derived.exOf[j] !== exId && walkable(g, j, "staff"))) : [];
}

// Goal tiles for each stage of a job. Returns [] when there is nowhere to go (the job gets a why).
function goals(state, derived, stage, job) {
  const g = state.grid;
  if (bringsFood(job) && stage === "fetch")
    return state.buildings.filter(b => b.type === "shed" && (b.stock[job.type] || 0) > 0).flatMap(b => besideBuilding(state, b));
  if (bringsFood(job) && stage === "deliver") {
    const t = derived.ex.get(job.ex);
    if (!t) return [];
    if (job.role === "aquarist") return state.buildings.filter(b => (job.bld ? b.id === job.bld : t.feeders.includes(b.id))).flatMap(b => besideBuilding(state, b, "dive")).filter(j => derived.exOf[j] === job.ex);   // swims over to it
    if (byChute(state, derived, job.ex))   // a chute: stand outside the pen, beside the chute
      return t.chutes.flatMap(c => neighbours(g, c).filter(j => derived.exOf[j] !== job.ex && walkable(g, j, "staff")));
    const to = state.buildings.filter(b => (job.bld ? b.id === job.bld : t.feeders.includes(b.id))), afloat = to.find(b => g.water[idx(g, b.x, b.y)]);
    const beside = to.filter(b => !g.water[idx(g, b.x, b.y)]).flatMap(b => besideBuilding(state, b)).filter(j => derived.exOf[j] === job.ex);
    if (afloat) {   // out in the water: tossed in from the nearest bank, or the gate
      const bank = [...t.tiles, ...t.gates].filter(j => walkable(g, j, "staff")), off = j => Math.hypot(j % g.w - afloat.x, Math.floor(j / g.w) - afloat.y), near = Math.min(...bank.map(off));
      return bank.filter(j => off(j) < near + 2);
    }
    return beside;
  }
  if (["unclog", "service", "empty", "wash"].includes(job.kind)) { const b = state.buildings.find(b => b.id === job.bld); return b ? besideBuilding(state, b).filter(j => !derived.exOf[j]) : []; }
  if (job.kind === "scrub" || job.kind === "clean") {   // the glass from the inside, or all through the water
    const t = derived.ex.get(job.ex), open = t ? t.tiles.filter(i => walkable(g, i, "dive")) : [];
    return spread(job.kind === "clean" ? open : open.filter(i => neighbours(g, i).some(j => isFence(g, j))), job);
  }
  if (job.kind === "scoop")   // pile to pile
    return dungIn(state, derived, job.ex).map(p => tileOf(g, p)).filter(i => walkable(g, i, "staff"));
  if (job.kind === "sweep") return patch(state, derived, job.cell).map(p => tileOf(g, p));   // piece to piece
  if (job.kind === "repair") return neighbours(g, job.tile).filter(j => walkable(g, j, "staff"));
  if (job.kind === "haul") {
    const a = state.animals.find(a => a.id === job.animal);
    if (!a || a.escaped) return [];
    const near = i => [i, ...neighbours(g, i)].filter(j => walkable(g, j, "staff"));
    if (stage === "fetch") {   // to the animal or its crate; a dangerous pen is worked from outside its gate
      if (haulFromGate(state, a.ex, a, tileOf(g, a))) return outsideGates(state, derived, a.ex);
      return near(tileOf(g, a)).filter(j => !a.ex || derived.exOf[j] === a.ex);
    }
    if (haulFromGate(state, job.ex, a, job.tile)) return outsideGates(state, derived, job.ex);
    return near(job.tile).filter(j => derived.exOf[j] === job.ex);
  }
  if (job.kind === "catch") {
    const a = state.animals.find(a => a.id === job.animal);
    if (!a || !a.escaped) return [];
    const i = tileOf(g, a);
    if (g.water[i]) return banksOf(state, derived, i);   // in the water: darted from the bank
    return [i, ...neighbours(g, i)].filter(j => walkable(g, j, "staff"));
  }
  return [];
}

// A wall nobody can stand beside (on the map's edge, between two tanks or two dangerous pens, behind a moat) is mended from a way off:
// the nearest tiles they can walk to (dist, from flood), going out from the wall over fences, water and the pens.
function reachOver(g, derived, tile, dist) {
  const seen = new Set([tile]);
  let edge = [tile];
  while (edge.length) {
    const next = [];
    for (const i of edge) for (const j of neighbours(g, i)) if (!seen.has(j)) { seen.add(j); next.push(j); }
    const stand = next.filter(j => dist[j] >= 0);
    if (stand.length) return stand;
    edge = next.filter(j => g.water[j] || isFence(g, j) || derived.exOf[j]);
  }
  return [];
}

const noWay = (state, ex) => (tankAt(state, ex) ? "No ladder." : "No keeper gate.");
function whyNot(state, derived, stage, job) {
  if (bringsFood(job) && stage === "fetch") {
    const sheds = state.buildings.filter(b => b.type === "shed");
    return !sheds.length ? "No food shed." : sheds.some(b => (b.stock[job.type] || 0) > 0) ? "Can't reach the shed." : "Out of " + job.type + ".";
  }
  if (bringsFood(job)) {
    const t = derived.ex.get(job.ex);
    if (!job.bld && t && !t.feeders.length) return "No feeder.";
    if (byChute(state, derived, job.ex)) return "Can't reach the chute.";
    return t && t.gates.length ? (job.bld ? `Can't reach the ${BUILDINGS[state.buildings.find(b => b.id === job.bld)?.type]?.name || "spot"}.` : "Can't reach the feeder.") : noWay(state, job.ex);
  }
  if (job.kind === "haul") {
    const a = state.animals.find(a => a.id === job.animal), ex = stage === "fetch" ? a && a.ex : job.ex, t = ex && derived.ex.get(ex);
    if (t && !t.gates.length) return noWay(state, ex);
    return stage === "fetch" ? (a && a.crated ? "Can't reach the crate." : "Can't reach it.") : "Can't reach the spot.";
  }
  if ((job.kind === "scrub" || job.kind === "clean" || job.kind === "scoop") && !derived.ex.get(job.ex)?.gates.length) return noWay(state, job.ex);
  return "Can't reach it.";
}

const AT_WORK = ["fill", "pour", "work", "load", "unload", "dart", "wait"];   // stages done standing still, for s.t minutes (wait: till a ride is empty)
const legs = job => (bringsFood(job) || job.kind === "haul" ? ["fetch", "deliver"] : ["go"]);
// Nobody can do this now: say why, and look again in a while. The one on it puts down what they carry.
function giveUp(state, derived, s, job, why) {
  job.why = why; job.by = 0; job.wait = 30;
  if (s.job === job.id) { s.job = 0; s.stage = ""; s.path = []; setDown(state, derived, s); }
}

function startStage(state, derived, s, job) {
  const g = state.grid, here = tileOf(g, s), allow = staffAllow(state, derived, s, goesInto(state, derived, s.stage, job));
  let p = route(g, here, goals(state, derived, s.stage, job), gait(s), allow);
  if (!p && job.kind === "repair") p = route(g, here, reachOver(g, derived, job.tile, flood(g, here, gait(s), allow)), gait(s), allow);
  if (!p) { giveUp(state, derived, s, job, whyNot(state, derived, s.stage, job)); return false; }
  job.why = ""; s.path = p; return true;
}

// Take the best open job: the most pressing for the walk, with a soft spot for a favorite animal. Every leg of it has to be
// reachable before anyone sets off, so food never leaves the shed for a pen with no way in.
function claim(state, derived, s) {
  const g = state.grid, open = state.jobs.filter(j => j.role === s.role && !j.by && !(j.wait > 0));
  if (!open.length) return false;
  const floods = new Map(), reach = into => floods.get(into) || floods.set(into, flood(g, tileOf(g, s), gait(s), staffAllow(state, derived, s, into))).get(into);
  let best = null, most = -Infinity;
  for (const job of open) {
    let walk = -1, bad = "";
    for (const leg of legs(job)) {
      const dist = reach(goesInto(state, derived, leg, job));
      const nearest = list => list.reduce((n, i) => (dist[i] >= 0 && dist[i] < n ? dist[i] : n), Infinity);
      let near = nearest(goals(state, derived, leg, job));
      if (near === Infinity && job.kind === "repair") near = nearest(reachOver(g, derived, job.tile, dist));
      if (near === Infinity) { bad = leg; continue; }   // the last one wins: no gate matters more than an empty shed
      if (walk < 0) walk = near;
    }
    if (bad) { giveUp(state, derived, s, job, whyNot(state, derived, bad, job)); continue; }
    const score = job.pri * STAFF.priTiles - walk + (lovesJob(state, s, job) ? STAFF.loveTiles : 0);
    if (score > most) { most = score; best = job; }
  }
  if (!best) return false;
  s.job = best.id; best.by = s.id; s.mind = null; s.t = 0; s.stage = legs(best)[0];
  return startStage(state, derived, s, best);
}

// ---- who they are, at work ----
const penOf = (state, job) => job.ex ? animalsIn(state, job.ex) : [];
const animalsOf = (state, job) => job.animal ? state.animals.filter(a => a.id === job.animal) : penOf(state, job);
const lovesJob = (state, s, job) => !!s.loves && animalsOf(state, job).some(a => a.sp === s.loves);
// How long this one takes over something that takes most people min minutes.
function takes(state, s, job, min) {
  const danger = animalsOf(state, job).some(a => SPECIES[a.sp].danger >= DANGEROUS);
  return min * (job.role === "mechanic" ? 1 - effect(state, "fixCut") : 1) * workTime(s) * (danger ? trait(s, "danger") : 1) * (lovesJob(state, s, job) ? STAFF.loveWork : 1);
}
const soothe = (list, n) => { for (const a of list) a.stress = Math.max(0, a.stress - n); };
// A job well done: off the board, onto their record.
function finish(state, bus, s, job) {
  const had = stars(s);
  s.job = 0; s.stage = ""; s.think = 0; dropJob(state, job);
  s.done[job.kind] = (s.done[job.kind] || 0) + 1; s.xp += STAFF.xp[job.kind] * trait(s, "learn");
  if (stars(s) > had) bus.emit("notify", { text: `${s.name} earned a star: ${stars(s)} of 5.` });
}

// ---- nothing to do ----
// Tiles beside these fences, outside the pens.
const alongside = (state, derived, fences) => fences.flatMap(f => neighbours(state.grid, f).filter(j => !derived.exOf[j] && walkable(state.grid, j, "staff") && !isFence(state.grid, j)));
function idle(state, derived, s) {
  const g = state.grid, hr = state.hr, here = tileOf(g, s);
  let dist = flood(g, here, gait(s), staffAllow(state, derived, s));
  if ((derived.exOf[here] || g.water[here] === W_DEEP) && !derived.exOf.some((ex, i) => !ex && dist[i] >= 0 && !isFence(g, i))) {   // walled in: over the fence
    const out = alongside(state, derived, derived.ex.get(derived.exOf[here])?.fences || []);
    if (out.length) { placeAt(g, s, out[0]); dist = flood(g, out[0], gait(s), staffAllow(state, derived, s)); }
  }
  const taken = new Set(state.staff.filter(o => o !== s).map(o => (o.path && o.path.length ? o.path.at(-1) : tileOf(g, o))));
  const ok = list => list.filter(i => dist[i] >= 0 && !taken.has(i) && !(g.water[i] > 0));
  const full = state.exhibits.filter(e => animalsIn(state, e.id).length), mine = full.filter(e => animalsIn(state, e.id).some(a => a.sp === s.loves));
  let spots = [], mind = null;
  if ((s.role === "keeper" || s.role === "aquarist") && full.length) {
    const e = pick(hr, mine.length && rand(hr) < 0.75 ? mine : full); spots = ok(alongside(state, derived, derived.ex.get(e.id)?.fences || [])); mind = { do: "watch", ex: e.id };
  } else if (s.role === "mechanic" && state.exhibits.length) {
    const e = pick(hr, state.exhibits); spots = ok(alongside(state, derived, derived.ex.get(e.id)?.fences || [])); mind = { do: "check", ex: e.id };
  } else if (s.role === "scientist" && full.length) {   // wherever there's most to learn, more or less
    const e = full.map(e => [e, bestStudy(state, animalsIn(state, e.id)).worth * (0.6 + rand(hr) * 0.8)]).sort((a, b) => b[1] - a[1]).map(x => x[0]).find(e => (spots = ok(alongside(state, derived, derived.ex.get(e.id)?.fences || []))).length);
    if (e) mind = { do: "study", ex: e.id };
  } else if (s.role === "guard" && state.guests.length) {
    const i = tileOf(g, pick(hr, state.guests)); spots = ok([i, ...neighbours(g, i)]); mind = { do: "guests" };
  }
  if (s.role === "janitor") {   // near whoever's eating
    const at = state.buildings.filter(b => holds(b) || BUILDINGS[b.type].hand); if (at.length) { spots = ok(besideBuilding(state, pick(hr, at)).flatMap(i => neighbours(g, i)).filter(i => walkable(g, i, "staff") && !derived.exOf[i])); mind = { do: "tidy" }; }
  }
  if (!spots.length) { mind = { do: "stroll" }; for (let i = 0; i < dist.length; i++) if (dist[i] > 1 && dist[i] < 14 && (g.struct[i] === S_PATH || g.struct[i] === S_STAFF) && !taken.has(i)) spots.push(i); }
  s.t = mind.do === "study" ? range(hr, ...STAFF.studyMin) * workTime(s) * (1 - effect(state, "studyCut")) : range(hr, ...STAFF.idleMin); s.mind = mind;
  const p = spots.length ? route(g, tileOf(g, s), [pick(hr, spots)], gait(s), staffAllow(state, derived, s)) : null;
  s.path = p || [];
}
// A scientist has watched a pen for long enough: what they learned, if there was anything there to see.
function studied(state, derived, bus, s) {
  const g = state.grid, fences = derived.ex.get(s.mind.ex)?.fences || [];
  if (!neighbours(g, tileOf(g, s)).some(i => fences.includes(i)) || !scientistStudies(state, animalsIn(state, s.mind.ex))) return;
  const had = stars(s); s.done.study = (s.done.study || 0) + 1; s.xp += STAFF.xp.study * trait(s, "learn");
  if (stars(s) > had) bus.emit("notify", { text: `${s.name} earned a star: ${stars(s)} of 5.` });
}
// Standing at a spot: turn to what they came to see, and be good company.
function lookOn(state, derived, s, dt) {
  const g = state.grid, here = tileOf(g, s), m = s.mind;
  if (!m) return;
  if (m.ex) {
    const f = neighbours(g, here).find(j => isFence(g, j) && derived.ex.get(m.ex)?.fences.includes(j));
    if (f !== undefined) { s.fx = f % g.w - here % g.w; s.fy = Math.sign(((f / g.w) | 0) - ((here / g.w) | 0)); if (s.fx) s.face = s.fx; }
    const calm = m.do === "watch" && total(s, "calm"); if (calm) soothe(animalsIn(state, m.ex), calm * dt / 60);
  }
}

// Is something in there in a mood to go for a person? With a chute nobody has to go in to feed them, so they go in to scoop only when nothing is.
const edgy = (state, ex, soon = DUNG.wary) => animalsIn(state, ex).some(a => restless(a, soon));
// Without a chute nobody goes into a dangerous pen just to scoop it. But a keeper who's in there with the food gets some of it before they leave: a good load if all is calm.
function scoopToo(state, derived, s, ex) {
  if (s.role !== "keeper" || !dangerousPen(state, ex) || derived.exOf[tileOf(state.grid, s)] !== ex || !dungIn(state, derived, ex).length || droned(state, derived).has(ex)) return;
  const key = `scoop:${ex}`; if (state.jobs.some(j => j.key === key)) return;
  postJob(state, { key, kind: "scoop", role: "keeper", ex, pri: 1, got: DUNG.bucket - (edgy(state, ex, 0) ? DUNG.visit : DUNG.calm), trip: true });
  const job = state.jobs.at(-1); job.by = s.id; s.job = job.id; s.stage = "go";
  if (!startStage(state, derived, s, job)) dropJob(state, job);
}

function arrive(state, derived, bus, s, job) {
  const g = state.grid;
  if (bringsFood(job) && (s.stage === "fetch" || s.stage === "fill")) {
    const here = tileOf(g, s);
    const shed = state.buildings.find(b => b.type === "shed" && (b.stock[job.type] || 0) > 0 && besideBuilding(state, b).includes(here));
    if (!shed) { s.stage = "fetch"; return startStage(state, derived, s, job); }
    if (s.stage === "fetch") { s.stage = "fill"; s.t = takes(state, s, job, STAFF.fillMin); return; }
    const b = job.kind === "hang" && state.buildings.find(b => b.id === job.bld), room = b ? BUILDINGS[b.type].hangs.n - (b.left || 0) : Infinity;   // no more than fits on it
    const n = Math.min(carries(s, FOOD.carry * (1 + effect(state, "foodTrip"))), shed.stock[job.type], room);
    takeOut(shed, job.type, n); s.carry = { type: job.type, n }; s.stage = "deliver";
    return startStage(state, derived, s, job);
  }
  if (job.kind === "hang") {
    const b = state.buildings.find(b => b.id === job.bld);
    if (!b || !s.carry) { giveUp(state, derived, s, job, ""); return; }
    if (s.stage === "deliver") { s.stage = "pour"; s.t = takes(state, s, job, STAFF.pourMin); return; }
    b.left = Math.min(BUILDINGS[b.type].hangs.n, (b.left || 0) + s.carry.n); s.carry.n = 0; setDown(state, derived, s);
    finish(state, bus, s, job); return;
  }
  if (job.kind === "feed") {
    const e = state.exhibits.find(e => e.id === job.ex), t = derived.ex.get(job.ex);
    if (!e || !t || !t.feeders.length || !s.carry) { giveUp(state, derived, s, job, "No feeder."); return; }
    if (s.stage === "deliver") { s.stage = "pour"; s.t = takes(state, s, job, STAFF.pourMin); return; }
    const have = e.food[job.type] || 0, n = Math.min(s.carry.n, Math.max(0, t.holds - have));
    e.food[job.type] = have + n; s.carry.n -= n; setDown(state, derived, s);
    const calm = total(s, "calm") * 5; if (calm) soothe(penOf(state, job), calm);
    if (s.loves) soothe(penOf(state, job).filter(a => a.sp === s.loves), STAFF.loveCalm);
    finish(state, bus, s, job); planFeed(state, derived, e); scoopToo(state, derived, s, job.ex); return;   // still low: there's another trip in it
  }
  if (job.kind === "catch") {
    const a = state.animals.find(a => a.id === job.animal);
    if (!a || !a.escaped) { s.job = 0; dropJob(state, job); return; }
    if (g.water[tileOf(g, a)] ? !banksOf(state, derived, tileOf(g, a)).includes(tileOf(g, s)) : Math.hypot(a.x - s.x, a.y - s.y) > 1.6) { s.stage = "go"; return startStage(state, derived, s, job); }   // it moved: follow
    if (s.stage !== "dart") { s.stage = "dart"; s.t = takes(state, s, job, STAFF.dartMin); a.act = "held"; a.t = s.t + 1; a.path = []; return; }
    bus.emit("caught", { animal: a.id }); finish(state, bus, s, job); return;
  }
  if (job.kind === "unclog" || job.kind === "scrub" || job.kind === "clean") {
    const b = state.buildings.find(b => b.id === job.bld), e = state.exhibits.find(e => e.id === job.ex);
    if (job.kind === "unclog" ? !b : !e) { s.job = 0; dropJob(state, job); return; }
    if (s.stage === "go") { s.stage = "work"; s.t = takes(state, s, job, job.kind === "unclog" ? WATER.unclogMin : job.kind === "clean" ? WATER.hand.mins : WATER.scrubMin); return; }
    if (job.kind === "unclog") b.clog = 0; else if (job.kind === "clean") handClean(state, derived, e); else e.water.slime = 0;
    finish(state, bus, s, job); return;
  }
  if (job.kind === "scoop") {
    const e = state.exhibits.find(e => e.id === job.ex), here = tileOf(g, s), left = DUNG.bucket - (job.got || 0);
    if (!e) { s.job = 0; dropJob(state, job); return; }
    const there = dungIn(state, derived, job.ex).filter(p => tileOf(g, p) === here).length;
    if (s.stage === "go" && there) { s.stage = "work"; s.t = takes(state, s, job, DUNG.mins * Math.min(left, there)); return; }
    job.got = (job.got || 0) + (s.stage === "work" ? scoop(state, derived, job.ex, left, here) : 0);
    if (job.got < DUNG.bucket && (job.trip || !edgy(state, job.ex))) {   // on to the next one, if there's a way to it and nothing has started eyeing them
      s.stage = "go"; const p = route(g, here, goals(state, derived, "go", job), gait(s), staffAllow(state, derived, s, goesInto(state, derived, "go", job)));
      if (p) { s.path = p; return; }
    }
    finish(state, bus, s, job); return;
  }
  if (job.kind === "sweep") {
    const near = patch(state, derived, job.cell).filter(p => Math.hypot(p.x - s.x, p.y - s.y) <= LITTER.broom).length, left = LITTER.pan - (job.got || 0);
    if (s.stage === "go" && near) { s.stage = "work"; s.t = takes(state, s, job, LITTER.mins * Math.min(left, near)); return; }
    if (s.stage === "work") job.got = (job.got || 0) + sweep(state, s.x, s.y, left);
    const p = (job.got || 0) < LITTER.pan && route(g, tileOf(g, s), goals(state, derived, "go", job), gait(s), staffAllow(state, derived, s));
    if (p && (p.length || s.stage === "work")) { s.stage = "go"; s.path = p; return; }
    finish(state, bus, s, job); return;
  }
  if (job.kind === "empty" || job.kind === "wash") {
    const b = state.buildings.find(b => b.id === job.bld);
    if (!b) { s.job = 0; dropJob(state, job); return; }
    if (job.kind === "wash" && s.stage === "go") { s.stage = "wait"; s.t = 0; return; }   // nobody else goes in from now (shutTick, litter.js)
    if (s.stage === "wait" && b.desks.some(Boolean)) { s.t = 0; return; }
    if (s.stage !== "work") { s.stage = "work"; s.t = takes(state, s, job, job.kind === "wash" ? LITTER.grime.mins : LITTER.bin.mins); return; }
    if (job.kind === "wash") b.grime = 0; else { b.full = 0; sweep(state, b.x + 0.5, b.y + 0.5, LITTER.pan); }   // and what's piled up round it
    finish(state, bus, s, job); return;
  }
  if (job.kind === "service") {
    const b = state.buildings.find(b => b.id === job.bld);
    if (!b) { s.job = 0; dropJob(state, job); return; }
    if (s.stage === "go") { s.stage = "wait"; s.t = 0; return; }   // nobody else gets on from now (rides.js)
    if (s.stage === "wait") { if (b.ride.on || b.desks.some(Boolean)) { s.t = 0; return; } s.stage = "work"; s.t = takes(state, s, job, b.ride.broken ? RIDES.mendMin : RIDES.serviceMin); return; }
    if (b.ride.broken) bus.emit("notify", { text: `${BUILDINGS[b.type].name} is running again.` });
    b.ride.cond = 100; b.ride.broken = false;
    finish(state, bus, s, job); return;
  }
  if (job.kind === "haul") return haul(state, derived, bus, s, job);
  if (job.kind === "repair") {
    if (s.stage === "go") { s.stage = "work"; s.t = takes(state, s, job, STAFF.fixMin); return; }
    if (isFence(g, job.tile)) { g.cond[job.tile] = 100; bus.emit("repaired", { tile: job.tile }); finish(state, bus, s, job); return; }
    s.job = 0; dropJob(state, job);
  }
}

// Haul: walk to the animal, crate it (or pick up its crate), carry it to the spot and set it down. Into an
// exhibit, it comes out there; outside one, the crate waits where it was put.
function haul(state, derived, bus, s, job) {
  const g = state.grid, a = state.animals.find(a => a.id === job.animal);
  if (!a || a.escaped) { setDown(state, derived, s); s.job = 0; dropJob(state, job); return; }
  if (s.stage === "fetch") {
    const fromGate = haulFromGate(state, a.ex, a, tileOf(g, a));
    if (!fromGate && Math.hypot(a.x - s.x, a.y - s.y) > 1.6) return startStage(state, derived, s, job);   // it moved: follow
    s.stage = "load"; s.t = takes(state, s, job, STAFF.loadMin);
    if (!a.crated) { a.act = "held"; a.t = s.t + 1; a.path = []; }
    return;
  }
  if (s.stage === "load") {
    if (!a.crated) { crateUp(state, derived, a); state.jobs = state.jobs.filter(j => j === job || j.animal !== a.id); }
    a.carried = s.id; a.ex = 0; s.carry = { crate: a.id }; s.stage = "deliver";
    return startStage(state, derived, s, job);
  }
  if (s.stage === "deliver") { s.stage = "unload"; s.t = takes(state, s, job, STAFF.loadMin); return; }
  // The keeper's footing and the animal's destination are different: swimmers can go into deep water.
  // Recheck the destination after the journey. If it changed, leave a crate with the keeper, never release it there.
  const target = { ...a, x: job.tile % g.w + 0.5, y: ((job.tile / g.w) | 0) + 0.5, carried: 0 };
  const why = derived.exOf[job.tile] !== job.ex ? "The exhibit changed."
    : crateOn(state, job.tile, a) ? "A crate is there."
    : job.ex ? uncrateProblem(state, derived, target)
    : !walkable(g, job.tile, "staff") || isFence(g, job.tile) ? "Can't put it there." : "";
  setDown(state, derived, s, why ? -1 : job.tile);
  if (why) { s.job = 0; dropJob(state, job); bus.emit("notify", { text: `${called(a)} is in a crate. ${why}` }); return; }
  finish(state, bus, s, job);
  if (!job.ex) return;
  letOut(state, derived, a);
}

// Put down what they carry: a crate on tile, or where they stand; food goes back to the nearest shed with room.
export function setDown(state, derived, s, tile = -1) {
  if (s.carry && s.carry.n > 0) putBack(state, s.x, s.y, s.carry.type, s.carry.n);
  const a = s.carry && s.carry.crate && state.animals.find(a => a.id === s.carry.crate);
  s.carry = null;
  if (!a) return;
  a.carried = 0;
  placeAt(state.grid, a, tile >= 0 ? tile : tileOf(state.grid, s));
  a.ex = derived.exOf[tileOf(state.grid, a)] || 0;
}

// The way ahead changed: plan the current stage again (it drops the job if there's no way now).
export function reroute(state, derived, s) {
  const job = s.job && state.jobs.find(j => j.id === s.job);
  if (job && AT_WORK.includes(s.stage)) return;
  s.path = [];
  if (job) startStage(state, derived, s, job);
}

// Anyone but a guard runs from an animal that's charging at them, and picks their work up again after.
function running(state, derived, s, dt) {
  const a = s.role !== "guard" && state.animals.find(a => charging(a) && a.hunt.who === s.id);
  if (!a) { if (s.fled) { delete s.fled; if (s.stage === "pour") s.stage = "deliver"; if (s.stage === "fill") s.stage = "fetch"; if (s.stage === "work" && ["aquarist", "keeper", "janitor"].includes(s.role) || s.stage === "wait" && s.role === "janitor") s.stage = "go"; reroute(state, derived, s); } return false; }
  if (!s.fled) {
    s.fled = true; s.path = [];
    const job = state.jobs.find(j => j.id === s.job); if (job && job.kind === "scoop") { s.job = 0; s.stage = ""; dropJob(state, job); }   // not worth going back in for
  }
  const g = state.grid, wet = tankAt(state, derived.exOf[tileOf(g, s)]);
  if (wet && !s.path.length) s.path = route(g, tileOf(g, s), outsideGates(state, derived, a.ex), gait(s), staffAllow(state, derived, s)) || [];   // out of the water
  if (!s.path.length) {
    const dist = flood(g, tileOf(g, s), gait(s), staffAllow(state, derived, s)); let best = -1, most = 0;
    dist.forEach((d, i) => { if (d > 0 && d <= 14) { const far = Math.hypot(i % g.w + 0.5 - a.x, ((i / g.w) | 0) + 0.5 - a.y); if (far > most) { most = far; best = i; } } });
    if (best >= 0) s.path = route(g, tileOf(g, s), [best], gait(s), staffAllow(state, derived, s)) || [];
  }
  walk(g, s, SPEED.guest * CROWD.run * (g.water[tileOf(g, s)] === W_DEEP ? STAFF.flee : 1), dt);
  return true;
}
// On the ladder over a tank wall, for the view too.
export const climbing = (state, s) => { const g = state.grid, i = tileOf(g, s); return isFence(g, i) && !!FENCES[fenceId(g, i)]?.holds; };
const speedOf = (state, s) => SPEED.staff * walkSpeed(s) * (1 + effect(state, "staffWalk")) * (climbing(state, s) ? STAFF.climb : state.grid.water[tileOf(state.grid, s)] === W_DEEP ? STAFF.swim : 1);
export function staffTick(state, derived, bus, dt) {
  const g = state.grid;
  for (const j of state.jobs) if (j.wait > 0) j.wait -= dt;
  for (const s of state.staff) {
    const cheer = total(s, "cheer") * dt / 60;
    if (cheer) for (const gst of state.guests) if (Math.hypot(gst.x - s.x, gst.y - s.y) < 4) gst.fun += cheer;
    if (s.caught || running(state, derived, s, dt)) continue;
    const job = s.job && state.jobs.find(j => j.id === s.job);
    if (!job) {   // free, on the way somewhere or standing about: keep an eye on the board
      if (s.job) { s.job = 0; s.stage = ""; s.path = []; s.t = 0; setDown(state, derived, s); }
      if ((s.think -= dt) <= 0) { s.think = STAFF.thinkMin; if (claim(state, derived, s)) continue; }
      if (!walk(g, s, speedOf(state, s), dt)) continue;
      lookOn(state, derived, s, dt);
      if ((s.t -= dt) > 0) continue;
      if (s.mind && s.mind.do === "study") studied(state, derived, bus, s);
      idle(state, derived, s);
      continue;
    }
    const done = walk(g, s, speedOf(state, s), dt);
    if (s.carry && s.carry.crate) { const a = state.animals.find(a => a.id === s.carry.crate); if (a) { a.x = s.x; a.y = s.y; } }
    if (!done || (s.t -= dt) > 0) continue;
    arrive(state, derived, bus, s, job);
  }
}

// A new hire comes in at the middle of the entrance's front and walks up the path to a tile clear of the gate that no other
// staff has, so nobody waits hidden behind it.
const CLEAR = 5;
function walkIn(state, s, spots) {
  const g = state.grid, onPath = i => g.struct[i] === S_PATH || g.struct[i] === S_STAFF;
  const start = spots.find(onPath) ?? spots[spots.length >> 1], taken = new Set(state.staff.map(o => (o.path && o.path.length ? o.path.at(-1) : tileOf(g, o))));
  placeAt(g, s, start);
  for (const ok of [onPath, i => walkable(g, i, "staff") && !isFence(g, i)]) {   // along paths, or over open ground where there are none
    const from = new Map([[start, null]]), queue = [[start, 0]];
    for (const [i, d] of queue) {
      if (d >= CLEAR && !taken.has(i)) { const path = []; for (let k = i; k !== start; k = from.get(k)) path.unshift(k); s.path = path; return; }
      for (const j of neighbours(g, i)) if (!from.has(j) && ok(j)) { from.set(j, i); queue.push([j, d + 1]); }
    }
  }
}

// Take on an applicant (hr.applicants), who comes in at the entrance.
export function hire(state, derived, who) {
  const { cost, ...person } = who, ent = state.buildings.find(b => b.type === "entrance");
  const s = { ...person, x: 0, y: 0, face: 1, fx: 0, fy: 0, path: [], job: 0, stage: "", carry: null, t: 10, think: 0, mind: null, since: state.day };
  if (ent) { const spots = besideBuilding(state, ent); if (spots.length) walkIn(state, s, spots); }
  state.staff.push(s);
  replaceApplicant(state, who.id);
  return s;
}
export const wages = state => state.staff.reduce((m, s) => m + wageOf(s), 0);
