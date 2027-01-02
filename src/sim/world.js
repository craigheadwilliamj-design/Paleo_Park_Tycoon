// The world: the saved state, the derived data rebuilt from it, the event bus, the commands that change it,
// and the fixed-step tick. The UI and the tests only ever go through these commands.
import { newRide, broken } from "./rides.js";
import { litterTick, litterNight, shutTick, remains } from "./litter.js";
import { NAME_MAX, MAP_W, MAP_H, DAY_MIN, STEP_MIN, START_MONEY, DEBT, S_PATH, S_STAFF, S_BUILDING, S_FENCE, W_NONE, W_SHALLOW, W_DEEP,
         F_GATE, F_CHUTE, WEAR, GUESTS, PRICE, REFUND, SCIENCE, SAVE_VERSION, ANIMAL, PLAY } from "./config.js";
import { FENCES, BIOMES, BUILDINGS, DECOR, SPECIES, SEAS, gaitOf } from "./data.js";
import { deliver, newStock } from "./stores.js";
import { fitProblem, riverSwimmer } from "./habitat.js";
import { CLEARED, decorCode, decorPrice, decorSpot, placedDecor, wildDecor } from "./decor.js";
import { newScience, scienceTick, scienceBill, scienceNight, effect, hasStars, needsStars, fenceProblem, buildProblem, researchProblem, buyTech, INTERVALS, tripProblem, sendTrip, clonePrice, canRepeat,
         cloneProblem, cloneMinutes, nextDronePrice, nowMin, crewOf, freeSlot, toolProblem } from "./science.js";
import { TECHS } from "./progress.js";
import { doorstep } from "./dens.js";
import { newGrid, inside, idx, xy, neighbours, setFence, clearTile, isFence, fenceId, walkable, bldSize, nextRot, bldTiles, turns, isGap, frontTiles, autoRot, stamp, lift } from "./grid.js";
import { flood } from "./paths.js";
import { findRegions } from "./exhibits.js";
import { newWater, fillWith, filterPen, keepTanks, setFilterTank, waterTick, isTank, fillTanks, soak, drain } from "./water.js";
import { newPrestige, prestigeHour, prestigeNight, prestigeUp, rate } from "./prestige.js";
import { upkeepOf } from "./upkeep.js";
import { climateTick, climateBill } from "./climate.js";
import { protestHour, fineEscape, fineDeath, finePerson } from "./protests.js";
import { newOpinion, opinionNight, sawKill } from "./opinions.js";
import { rebuildExhibits, worstFence } from "./exhibits.js";
import { newAnimal, dropIn, animalTick, updateWellbeing, settleAnimals, animalsIn, crateUp, penProblem, uncrateProblem, letOut, crateOn, freeCrates, ashore } from "./animals.js";
import { meltTick } from "./play.js";
import { dungTick, droneTick, dockPen } from "./dung.js";
import { planJobs, staffTick, hire, wages, reroute, postJob, setDown, recheck } from "./staff.js";
import { newHr, freshFaces, newFaces } from "./people.js";
import { guestTick, guestsReach } from "./guests.js";
import { showsTick } from "./shows.js";
import { sells, kindPrice, setPrice, setSync } from "./shops.js";
import { pick } from "./rng.js";
import { called } from "./quirks.js";
import { socialHour, gone } from "./social.js";
import { leavePile, pilesTick, scrapsTick } from "./hunts.js";
import { Bus } from "./events.js";
import { afford, charge, isClosed } from "./money.js";

const emptyBooks = () => ({ tickets: 0, shops: 0, food: 0, wages: 0, upkeep: 0, fines: 0, build: 0, sold: 0, science: 0, animals: 0, visitors: 0, deaths: 0, eaten: {} });

export function newState(seed = 12345, w = MAP_W, h = MAP_H) {
  return {
    version: SAVE_VERSION, seed, nextId: 1, day: 1, clock: 4 * 60, money: START_MONEY, debt: 0, closed: 0, prestige: newPrestige(), ticket: GUESTS.ticket,
    grid: newGrid(w, h), exhibits: [], openPens: [], buildings: [], animals: [], staff: [], guests: [], jobs: [],
    testing: {}, power: { on: true }, bell: [], books: { today: emptyBooks(), last: null }, science: newScience(), litter: 0, sandbox: false, opinion: newOpinion(), hr: newHr(seed), named: {}, bonds: {}, prices: {}, scraps: [], piles: [], spills: [], trash: [], dung: [],
  };
}

export class World {
  constructor(state) {
    this.state = state || newState();
    this.derived = {};
    this.bus = new Bus();
    this.bus.on("notify", n => this.note(n.text, n.urgent));
    this.bus.on("breakFence", ({ tile }) => { clearTile(this.state.grid, tile); this.changed(); });
    this.bus.on("caught", ({ animal }) => this.caught(animal));
    this.bus.on("rolled", ({ id }) => this.roll(id));
    this.bus.on("escaped", ({ animal }) => { const n = fineEscape(this.state, this.state.animals.find(a => a.id === animal)); if (n) this.note(`Fined $${n.toLocaleString("en-US")} for the escape.`, true); });
    this.bus.on("personDied", ({ id, by }) => this.personDied(id, by));
    this.bus.on("animalDied", ({ animal, by }) => this.died(animal, by));
    this.changed();
    freeCrates(this.state);
    if (this.state.prestige.stars < 0) { this.state.prestige.stars = 0; prestigeUp(this.state, this.derived); } else rate(this.state, this.derived);
    if (!this.state.hr.applicants.length) freshFaces(this.state);
  }

  // ---- after any grid change ----
  changed() {
    const g = this.state.grid, before = g.ex.slice(), seas = new Set([...this.state.exhibits, ...(this.state.openPens || [])].filter(e => isTank(e) && !e.dry).map(e => e.id));
    rebuildExhibits(this.state, this.derived); if (fillTanks(this.state, this.derived, before, seas)) rebuildExhibits(this.state, this.derived);
    keepTanks(this.state, this.derived);
    // clutter goes for good where it can't be any more: built on, dug up, drained. Sea plants in an empty tank wait for its water
    const empty = new Set(this.state.openPens.filter(e => e.dry).map(e => e.id));
    const fits = i => { const own = placedDecor(g, i); return own ? (DECOR[own.type].water === "sea" && empty.has(g.ex[i]) ? !g.struct[i] : !decorSpot(g, own.type, i)) : !g.struct[i] && !g.water[i]; };
    for (let i = 0; i < g.decor.length; i++) if (g.decor[i] && !fits(i)) g.decor[i] = 0;
    this.derived.lines = this.derived.passing = this.derived.signs = null;
    for (const e of this.state.exhibits) e.food = e.food || {};
    settleAnimals(this.state, this.derived, this.bus);
    recheck(this.state);
    this.bus.emit("tilesChanged");
  }
  note(text, urgent) {
    const s = this.state;
    s.bell.unshift({ text, day: s.day, clock: s.clock, urgent: !!urgent });
    s.bell.length = Math.min(s.bell.length, 40);
  }
  spend(n, kind) {
    if (!afford(this.state, n)) return false;
    charge(this.state, n); this.state.books.today[kind] = (this.state.books.today[kind] || 0) + n; return true;
  }

  // ---- commands. Each returns "" when it worked, or a short reason when it was refused. ----

  // Paint a tool over a list of [x, y] tiles. Tools: path, staffpath (staff only), water:shallow, water:deep, water:none,
  // fence:<type>, gate, chute. Bulldoze takes things away.
  paint(tool, tiles) {
    const { ops, cost, why } = this.paintPlan(tool, tiles);
    if (!ops.size) return why || "Nothing to change.";
    if (!this.spend(cost, "build")) return "Not enough money.";
    for (const op of ops.values()) op();
    this.changed();
    this.replan(tiles.filter(([x, y]) => inside(this.state.grid, x, y)).map(([x, y]) => idx(this.state.grid, x, y)));
    return "";
  }
  // What painting these tiles would do. Read only, so the view can show it first. ops: tile -> what changes it; blocked: the tiles
  // it can't go on; why: the last reason one was. A tile that's already as asked is in neither.
  paintPlan(tool, tiles) {
    const g = this.state.grid, ops = new Map(), blocked = new Set();
    let cost = 0, why = "";
    const no = (i, text) => { why = text; blocked.add(i); }, none = text => ({ ops: new Map(), blocked: new Set(tiles.filter(([x, y]) => inside(g, x, y)).map(([x, y]) => idx(g, x, y))), cost: 0, why: text });
    for (const [x, y] of tiles) {
      if (!inside(g, x, y)) continue;
      const i = idx(g, x, y), s = g.struct[i];
      if (s === S_BUILDING || this.derived.slabs.has(i)) { no(i, "Something is built there."); continue; }
      if (tool === "path" || tool === "staffpath") {
        const kind = tool === "path" ? S_PATH : S_STAFF;
        if (g.water[i]) no(i, "Not on water.");
        else if (s === S_FENCE) no(i, "A fence is in the way.");   // left standing: a drag paves around it
        else if (s !== kind) { ops.set(i, () => { clearTile(g, i); g.struct[i] = kind; }); cost += PRICE[tool]; }
      }
      else if (tool.startsWith("water:")) {
        const w = { none: W_NONE, shallow: W_SHALLOW, deep: W_DEEP }[tool.slice(6)];
        if (s === 0) { ops.set(i, () => { g.water[i] = w; }); cost += w ? PRICE.water : 0; } else no(i, "Clear it first.");   // bare ground only
      }
      else if (tool.startsWith("fence:")) {
        const id = tool.slice(6), f = FENCES[id];
        if (!f) return none("No such fence.");
        const early = fenceProblem(this.state, id); if (early) return none(early);
        if (g.water[i]) { no(i, "Not on water."); continue; }
        if (!(s === S_FENCE && g.fence[i] - 1 === Object.keys(FENCES).indexOf(id))) { ops.set(i, () => setFence(g, i, id)); cost += f.price; }
      }
      else if (tool === "gate" || tool === "chute" || tool === "ladder") {
        const early = toolProblem(this.state, tool); if (early) return none(early);
        if (s !== S_FENCE) { no(i, tool === "ladder" ? "Ladders go on tank walls." : "Gates and chutes go on a fence."); continue; }
        const tank = !!FENCES[fenceId(g, i)]?.holds;   // the way over a tank wall is a ladder, and nothing goes through one
        if (tank !== (tool === "ladder")) { no(i, tank ? "Not on a tank wall." : "Ladders go on tank walls."); continue; }
        const bit = tool === "chute" ? F_CHUTE : F_GATE;
        if (g.flags[i] & bit) continue;
        ops.set(i, () => { g.flags[i] = (g.flags[i] & ~(F_GATE | F_CHUTE)) | bit; }); cost += PRICE[tool];
      }
      else return none("No such tool.");
    }
    return { ops, blocked, cost, why };
  }

  // What bulldozing these tiles would take, and what it gives back. Read only, so the view can show it first.
  // A single tile on a gate, chute or water plant takes just that, and leaves the fence or water; otherwise everything on the tiles goes,
  // whole buildings included, but for a tank's water when a wall or building goes. ask is set when it needs a yes first: a pen with animals would open, or a building asks.
  bulldozePlan(tiles) {
    const g = this.state.grid, plan = { clear: [], flags: [], water: [], decor: [], blds: [], under: [], refund: 0, ask: "", why: "" };
    const blds = new Set(), tank = [];   // tank: water in a tank
    for (const [x, y] of tiles) {
      if (!inside(g, x, y)) continue;
      const i = idx(g, x, y), s = g.struct[i], lies = this.derived.slabs.get(i), own = placedDecor(g, i), fl = g.flags[i] & (F_GATE | F_CHUTE);
      if (own) { plan.decor.push(i); plan.refund += decorPrice(own.type); if (tiles.length === 1) continue; }   // one tap leaves the water under it
      const vines = this.derived.vines.get(i);
      if (vines) { for (const b of vines) blds.add(b); if (tiles.length === 1) continue; }   // and whatever a vine lies over
      if (s === S_BUILDING) {
        const b = this.state.buildings.find(b => b.id === g.bld[i]);
        if (b && BUILDINGS[b.type].fixed) plan.why = "Can't remove that."; else if (b) { blds.add(b); if (b.under && b.under[i] && tiles.length > 1) { plan.under.push(i); plan.refund += PRICE.path; } }   // one tap leaves the path it stands on
      } else if (lies) blds.add(lies);   // on the open part of a basking rock or a wallow
      else if (s === S_FENCE && fl && tiles.length === 1) { plan.flags.push(i); plan.refund += PRICE[fl & F_GATE ? "gate" : "chute"]; }
      else if (s === S_FENCE) { plan.clear.push(i); plan.refund += (FENCES[fenceId(g, i)]?.price || 0) + (fl ? PRICE[fl & F_GATE ? "gate" : "chute"] : 0); }
      else if (s === S_PATH) { plan.clear.push(i); plan.refund += PRICE.path; }
      else if (s === S_STAFF) { plan.clear.push(i); plan.refund += PRICE.staffpath; }
      else if (g.water[i]) { if (isTank(this.state.exhibits.find(e => e.id === this.derived.exOf[i]))) tank.push(i); else { plan.water.push(i); plan.refund += PRICE.water; } }   // a tank fills for free
      else if (wildDecor(g, this.derived.exOf, i) >= 0) plan.decor.push(i);   // grew there by itself: nothing back
    }
    plan.blds = [...blds];
    if (!plan.clear.length && !plan.blds.length) plan.water.push(...tank);   // a box over a tank's wall or a building in it leaves the water: only one over water alone makes a beach
    for (const b of plan.blds) plan.refund += BUILDINGS[b.type].price;
    plan.refund = Math.round(plan.refund * REFUND);
    const opens = this.opensPens(plan.clear);
    const names = tank => opens.filter(e => isTank(e) === tank).map(e => e.name).join(", ");
    if (opens.length) plan.ask = [names(true) && `Drain ${names(true)}?`, names(false) && `Open a gap in ${names(false)}?`].filter(Boolean).join(" ");
    else { const b = plan.blds.find(b => BUILDINGS[b.type].ask); if (b) plan.ask = `Bulldoze ${BUILDINGS[b.type].name}?`; }
    return plan;
  }
  // The building on tile i, if any, the open part of a basking rock or a wallow included, and a vine lying there.
  buildingOn(i) { const id = this.state.grid.bld[i]; return id ? this.state.buildings.find(b => b.id === id) : this.derived.slabs.get(i) || this.derived.vines.get(i)?.at(-1); }
  // Every tile a plan takes, for the view to mark.
  planTiles(plan) {
    const g = this.state.grid, out = [...plan.clear, ...plan.flags, ...plan.water, ...plan.decor.filter(i => !plan.water.includes(i))];
    for (const b of plan.blds) { const def = BUILDINGS[b.type]; out.push(...bldTiles(g, b.x, b.y, def, b.rot)); if (def.top || def.flat) out.push(...bldTiles(g, b.x, b.y, def, b.rot, true)); }
    return out.map(i => xy(g, i));
  }
  // The exhibits holding animals that would open to the park if these fence tiles went.
  opensPens(fenceTiles) {
    if (!fenceTiles.length) return [];
    const g = this.state.grid, struct = g.struct.slice();
    for (const i of fenceTiles) struct[i] = 0;
    const { region, list } = findRegions({ w: g.w, h: g.h, struct });
    const land = r => r.tiles.some(i => { const id = this.derived.exOf[i]; return id && !isTank(this.state.exhibits.find(e => e.id === id)); });   // a tank opened into a land pen empties too
    return this.state.exhibits.filter(e => this.state.animals.some(a => { const r = a.ex === e.id && !a.escaped && !a.crated && list[region[Math.floor(a.y) * g.w + Math.floor(a.x)]]; return r && (r.edge || isTank(e) && land(r)); }));
  }
  bulldoze(tiles) {
    const g = this.state.grid, plan = this.bulldozePlan(tiles);
    if (!plan.clear.length && !plan.flags.length && !plan.water.length && !plan.decor.length && !plan.blds.length) return plan.why || "Nothing to bulldoze.";
    for (const i of plan.clear) { clearTile(g, i); g.ex[i] = 0; delete this.state.testing[i]; }
    for (const i of plan.flags) g.flags[i] &= ~(F_GATE | F_CHUTE);
    for (const i of plan.water) g.water[i] = W_NONE;
    for (const i of plan.decor) g.decor[i] = CLEARED;
    for (const b of plan.blds) lift(g, b);
    for (const i of plan.under) clearTile(g, i);
    this.state.buildings = this.state.buildings.filter(b => !plan.blds.includes(b));
    this.state.jobs = this.state.jobs.filter(j => !(j.kind === "repair" && plan.clear.includes(j.tile)));
    this.state.money += plan.refund; this.state.books.today.sold += plan.refund;
    this.changed();
    this.replan(this.planTiles(plan).map(([x, y]) => idx(g, x, y)));
    return "";
  }
  // Tiles changed under walkers: anyone whose route crosses one, or who can't stand where they are, picks again.
  replan(changed) {
    const s = this.state, g = s.grid, hit = new Set(changed);
    const stale = (m, who) => m.path && m.path.some(i => hit.has(i) && !walkable(g, i, who));
    for (const gst of s.guests) if (stale(gst, "guest")) { gst.path = []; gst.plan = ""; gst.t = 0; }
    for (const a of s.animals) if (!a.crated && stale(a, gaitOf(a.sp))) { a.path = []; a.act = "idle"; a.t = 0; }
    for (const st of s.staff) if (stale(st, "staff")) reroute(s, this.derived, st);
  }

  // Put a piece of ground clutter on a tile, in place of any there. look: which of its pictures.
  decorate(type, x, y, look = 0) {
    const why = this.decorProblem(type, x, y, look), g = this.state.grid;
    if (why) return why;
    if (!this.spend(decorPrice(type), "build")) return "Not enough money.";
    g.decor[idx(g, x, y)] = decorCode(type, look);
    this.bus.emit("tilesChanged");
    return "";
  }
  // Read only: why decorate() would be refused, or "".
  decorProblem(type, x, y, look = 0) {
    const g = this.state.grid;
    if (!Object.hasOwn(DECOR, type) || !(look in DECOR[type].looks)) return "No such clutter.";
    if (!inside(g, x, y)) return "Off the map.";
    const i = idx(g, x, y);
    if (this.derived.slabs.has(i)) return "Something is built there.";
    const tank = this.state.exhibits.find(e => e.id === this.derived.exOf[i] && isTank(e)), why = decorSpot(g, type, i, !!tank);
    if (why) return why;
    if (DECOR[type].salt && SEAS[tank.water.sea].fresh) return "Needs salt water.";
    if (DECOR[type].fresh && !SEAS[tank.water.sea].fresh) return "Needs fresh water.";
    if (g.decor[i] === decorCode(type, look)) return "Already there.";
    return afford(this.state, decorPrice(type)) ? "" : "Not enough money.";
  }

  // rot: which way it faces (grid.js FACING); left out, it faces a path beside it (autoRot).
  place(type, x, y, rot) {
    const why = this.placeProblem(type, x, y, rot);
    if (why) return why;
    const def = BUILDINGS[type];
    if (!this.spend(def.price, "build")) return "Not enough money.";
    const b = this.putBuilding(type, x, y, rot), sc = this.state.science;
    if (def.lab === "genetics" && !crewOf(this.state, "geneticist").length) sc.crew.push({ id: this.state.nextId++, role: "geneticist" });   // comes with one
    this.changed();
    if (b.under) this.stepAside(b);
    return "";
  }
  // Read only: why place(type, x, y) would be refused, or "". The view's placement ghost turns red on it.
  placeProblem(type, x, y, rot) {
    const def = BUILDINGS[type];
    if (!def || def.fixed || def.retired) return "Can't build that.";
    const early = buildProblem(this.state, type, def); if (early) return early;
    if (def.unique && this.state.buildings.some(b => b.type === type)) return "Only one a park.";
    return this.spotProblem(type, x, y, 0, rot) || (!afford(this.state, def.price) ? "Not enough money." : "");
  }
  // Something came down on a path: whoever stood there steps off it, and anyone headed there thinks again.
  stepAside(b) {
    const s = this.state, g = s.grid, on = new Set(Object.keys(b.under).map(Number)), at = ([x, y]) => Math.floor(y) * g.w + Math.floor(x);
    for (const [list, who] of [[s.guests, "guest"], [s.staff, "staff"]]) for (const m of list) {
      const i = at([m.x, m.y]), here = on.has(i);
      if (here) {
        const seen = new Set([i]); let to = -1;
        for (const j of seen) { if (walkable(g, j, who)) { to = j; break; } for (const k of neighbours(g, j)) if (seen.size < 400) seen.add(k); }
        if (to < 0) continue;
        const [x, y] = xy(g, to); m.x = Math.max(x + 0.2, Math.min(x + 0.8, m.x)); m.y = Math.max(y + 0.2, Math.min(y + 0.8, m.y));
      }
      if (who === "staff") { if (here || m.path.some(k => on.has(k))) reroute(s, this.derived, m); }
      else if (here || m.path.some(k => on.has(k)) || m.spot && on.has(at(m.spot))) { m.path = []; m.spot = null; m.sit = null; m.plan = ""; m.t = 0; }
    }
  }
  // Would these tiles, covered over, cut one piece of guest path into two, or shut the entrance? skip: a building being moved off its own.
  cutsPath(tiles, skip = 0) {
    const g = this.state.grid, struct = g.struct.slice(), was = skip && this.state.buildings.find(b => b.id === skip);
    if (was && was.under) for (const [i, kind] of Object.entries(was.under)) struct[i] = kind;
    const covers = tiles.filter(i => struct[i] === S_PATH); if (!covers.length) return false;
    const before = { ...g, struct }, after = { ...g, struct: struct.slice() }; for (const i of tiles) after.struct[i] = S_BUILDING;
    const doors = this.state.buildings.filter(b => b.type === "entrance").flatMap(b => frontTiles(g, b.x, b.y, BUILDINGS.entrance, b.rot)).filter(i => struct[i] === S_PATH);
    if (doors.length && doors.every(i => tiles.includes(i))) return true;
    let rim = [...new Set(covers.flatMap(i => neighbours(g, i)))].filter(i => after.struct[i] === S_PATH);
    while (rim.length > 1) {
      const a = flood(before, rim[0], "guest"), b = flood(after, rim[0], "guest");
      if (rim.some(i => a[i] >= 0 && b[i] < 0)) return true;
      rim = rim.filter(i => a[i] < 0);
    }
    return false;
  }
  // The way a building placed at x, y would face if rot is left out.
  facing(type, x, y, rot) { return rot === undefined ? autoRot(this.state.grid, x, y, BUILDINGS[type]) : rot & 3; }
  // Read only: what's wrong at a building's front, or "" (it still goes down). Guests need a guest path there; anyone else a tile staff can stand on.
  frontProblem(type, x, y, rot) {
    const def = BUILDINGS[type], g = this.state.grid;
    if (def && def.den) { const i = doorstep(g, { type, x, y, rot: this.facing(type, x, y, rot) }); return i >= 0 && walkable(g, i, "land") ? "" : "Doorway is blocked."; }
    if (!def || def.anySide) return "";
    const front = frontTiles(g, x, y, def, this.facing(type, x, y, rot));
    if (def.serves) return front.some(i => g.struct[i] === S_PATH) ? "" : "No path at the front.";
    return front.some(i => walkable(g, i, "staff")) ? "" : "Front is blocked.";
  }
  // Read only: why a standing building isn't doing its job, or "".
  buildingProblem(b) {
    return this.frontProblem(b.type, b.x, b.y, b.rot) || (BUILDINGS[b.type].serves && !guestsReach(this.state, b) ? "No path from the entrance." : "")
      || (broken(b) ? "Broken down." : "");
  }
  // Why a building of this type can't stand with its top left corner at x, y, or "". skip: a building to ignore (the one being moved).
  spotProblem(type, x, y, skip = 0, rot) {
    const def = BUILDINGS[type], g = this.state.grid, d = this.derived;
    const [w, h] = bldSize(def, this.facing(type, x, y, rot)), wet = def.water && inside(g, x, y) && g.water[idx(g, x, y)] > 0;   // one that goes on either is all in or all out
    let ex = null;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      if (!inside(g, xx, yy)) return "Off the map.";
      const i = idx(g, xx, yy), own = skip && g.bld[i] === skip;
      const paved = def.onPath && g.struct[i] === S_PATH;   // people on it step aside
      const gap = !def.top && isGap(def, this.facing(type, x, y, rot), xx - x, yy - y) && g.struct[i] !== S_BUILDING && g.struct[i] !== S_FENCE;   // a path or water can run through a gap
      if (!own && !gap && !paved && g.struct[i] !== 0) return "Something is in the way.";
      if (d.slabs.has(i) && d.slabs.get(i).id !== skip || def.top && g.struct[i] === 0 && placedDecor(g, i)) return "Something is in the way.";
      if (def.water === "edge") {   // its roots can straddle the bank
        if (g.water[i] === W_DEEP) return "Too deep.";
        if (g.water[i] && BIOMES[this.state.exhibits.find(e => e.id === d.exOf[i])?.biome]?.sea) return "Not in a tank.";
      } else if (def.water && def.water !== "any" && !g.water[i]) return "Needs water.";
      else if (def.water ? (g.water[i] > 0) !== wet : !own && !gap && g.water[i]) return "Something is in the way.";
      if ([...this.state.animals, ...(paved ? [] : [...this.state.staff, ...this.state.guests])].some(m => !m.carried && Math.floor(m.x) === xx && Math.floor(m.y) === yy)) return "Someone is standing there.";
      const e = d.exOf[i] || 0;
      if (ex === null) ex = e; else if (ex !== e) return "Something is in the way.";
    }
    if (def.inside && !ex) return `${def.name}${/(x|ch|sh)$/.test(def.name) ? "es" : "s"} go inside an exhibit.`;
    if (def.fresh && BIOMES[this.state.exhibits.find(e => e.id === ex)?.biome]?.sea) return "Not in a tank.";
    if (def.water === "sea" && !BIOMES[this.state.exhibits.find(e => e.id === ex)?.biome]?.sea) return "Goes in an aquatic exhibit.";
    if (def.river && !SEAS[this.state.exhibits.find(e => e.id === ex)?.water?.sea]?.fresh) return "Needs fresh water.";
    if (!def.inside && !def.anywhere && ex) return "Not inside an exhibit.";
    if (def.against === "tank" && !filterPen(this.state, d, { type, x, y, rot: this.facing(type, x, y, rot) })) return "Not against a tank.";
    if (def.against === "pen" && !dockPen(this.state, d, { type, x, y, rot: this.facing(type, x, y, rot) })) return "Not against an exhibit.";
    if (def.onPath && this.cutsPath(bldTiles(g, x, y, def, this.facing(type, x, y, rot)), skip)) return "Blocks the path.";
    return "";
  }
  // Move a building so its top left corner is at x, y, facing rot (left out: the way it faces now). Free, and it keeps everything it holds.
  moveBuilding(id, x, y, rot) {
    const b = this.state.buildings.find(b => b.id === id), g = this.state.grid;
    if (!b) return "Nothing to move.";
    const def = BUILDINGS[b.type];
    if (def.fixed) return "Can't move that.";
    const r = rot === undefined ? b.rot || 0 : rot & 3;
    if (b.x === x && b.y === y && (b.rot || 0) === r) return "";
    const why = this.spotProblem(b.type, x, y, id, r);
    if (why) return why;
    const before = lift(g, b);
    b.x = x; b.y = y; b.rot = r;
    stamp(g, b, def); before.push(...bldTiles(g, x, y, def, r));
    this.changed();
    this.replan(before); if (b.under) this.stepAside(b);
    if (def.serves) for (const gst of this.state.guests) if (gst.plan === "use") { gst.path = []; gst.plan = ""; gst.t = 0; }   // heading for the old spot
    for (const st of this.state.staff) if (st.job) reroute(this.state, this.derived, st);   // its front may have moved
    return "";
  }
  // A ball that's been played with comes to rest a few tiles off: on open ground (or water, if it's floating) with room to walk all round it,
  // so it never blocks a gate or a feeder, and not on clutter. Nowhere like that: it stays.
  roll(id) {
    const s = this.state, g = s.grid, b = s.buildings.find(b => b.id === id); if (!b) return;
    const def = BUILDINGS[b.type], from = idx(g, b.x, b.y), ex = this.derived.exOf[from], wet = g.water[from] > 0;
    const mine = i => this.derived.exOf[i] === ex && (!g.struct[i] || g.bld[i] === id), open = i => mine(i) && (g.water[i] > 0) === wet;
    const steps = new Map([[from, 0]]), spots = [];
    for (const [i, n] of steps) if (n < PLAY.roll) for (const j of neighbours(g, i)) if (!steps.has(j) && open(j)) steps.set(j, n + 1);
    for (const i of steps.keys()) {
      const [x, y] = xy(g, i), own = bldTiles(g, x, y, def, b.rot);
      if (i === from || own.some(j => g.decor[j] || crateOn(s, j)) || this.spotProblem(b.type, x, y, id, b.rot)) continue;
      const [w, h] = bldSize(def, b.rot); let clear = true;
      for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (!inside(g, xx, yy) || !mine(idx(g, xx, yy))) clear = false;
      if (clear) spots.push([x, y]);
    }
    if (spots.length) this.moveBuilding(id, ...pick(s, spots));
  }
  // Turn a building a quarter turn clockwise (dir 1) or back (-1) where it stands, about its middle.
  rotateBuilding(id, dir = 1) {
    const b = this.state.buildings.find(b => b.id === id);
    if (!b) return "Nothing to turn.";
    const def = BUILDINGS[b.type], r0 = b.rot || 0, r = nextRot(def, r0, dir);
    const [w0, h0] = bldSize(def, r0), [w, h] = bldSize(def, r);
    if (!turns(def)) return "Can't turn that.";
    // Round each half-size separately so opposite turns undo each other on the tile grid.
    const x = b.x + Math.floor(w0 / 2) - Math.floor(w / 2), y = b.y + Math.floor(h0 / 2) - Math.floor(h / 2);
    return this.moveBuilding(id, x, y, r);
  }
  putBuilding(type, x, y, rot) {
    const def = BUILDINGS[type], g = this.state.grid;
    const b = { id: this.state.nextId++, type, x, y, rot: this.facing(type, x, y, rot) };
    if (def.serves) b.uses = { today: 0, last: 0 };   // guests served
    if (def.holds) b.full = 0;
    if (def.soils) { b.grime = 0; b.shut = 0; }
    if (def.ride) b.ride = newRide();
    if (def.lanes) Object.assign(b, { line: [], desks: Array(def.lanes).fill(0), till: { today: 0, last: 0 }, lost: { price: 0, line: 0 } });
    if (sells(def)) b.price = kindPrice(this.state, type).price;
    if (type === "shed") Object.assign(b, newStock());
    if (def.hangs) b.left = def.hangs.n;
    if (def.lab === "timetravel" && !this.state.science.drones) this.state.science.drones = 1;   // comes with one drone
    stamp(g, b, def);
    this.state.buildings.push(b);
    return b;
  }
  setBiome(exId, biome) {
    const e = this.state.exhibits.find(e => e.id === exId);
    if (!e || !BIOMES[biome]) return "No such exhibit.";
    if (e.biome === biome) return "";
    const here = animalsIn(this.state, exId), sea = here.length && here.every(a => riverSwimmer(a.sp)) ? "fresh" : "modern";
    if (isTank(e) && here.length) return "Aquatic animals live here.";   // it would drain
    if (here.some(a => fitProblem(a.sp, biome, sea))) return "Land animals live here.";
    const cost = e.biome === "none" ? 0 : 5 * (this.derived.ex.get(exId)?.tiles.length || 0);
    if (!this.spend(cost, "build")) return "Not enough money.";
    const { tiles } = this.derived.ex.get(exId), was = isTank(e);
    e.biome = biome; e.water = newWater({ sea, was: sea });
    if (isTank(e)) soak(this.state, tiles); else if (was) drain(this.state, tiles);
    this.changed(); this.replan(tiles); return "";
  }
  // Fill a tank with other water (SEAS).
  setSea(exId, sea) {
    const e = this.state.exhibits.find(e => e.id === exId), why = fillWith(this.state, this.derived, e, sea, cost => this.spend(cost, "build"));
    if (!why) this.bus.emit("seaChanged", { ex: exId });
    return why;
  }
  // Which of the tanks beside it a filter cleans.
  setFilterTank(id, ex) { return setFilterTank(this.state, this.derived, this.state.buildings.find(b => b.id === id), ex); }
  // An exhibit or an animal: ids are never shared.
  rename(id, name) {
    const e = [...this.state.exhibits, ...this.state.animals].find(e => e.id === id), n = String(name).replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();
    if (!e) return "Nothing there.";
    if (!n) return "No name.";
    e.name = n; return "";
  }

  // Partner parks sell the starter species; the rest come from the Genetics Lab.
  buyAnimal(sp, exId) {
    const s = SPECIES[sp], e = this.state.exhibits.find(e => e.id === exId);
    if (!s) return "No such animal.";
    if (!s.starter) return "Clone it at the Genetics Lab.";
    if (!hasStars(this.state, s.stars)) return needsStars(s.stars);
    if (!e) return "Not in an exhibit.";
    const misfit = penProblem(this.state, this.derived, sp, exId);
    if (misfit) return misfit;
    if (!this.spend(s.price, "animals")) return "Not enough money.";
    this.spawn(sp, exId);
    return "";
  }
  // An animal straight into an exhibit, free (buyAnimal charges first).
  spawn(sp, exId) {
    const a = newAnimal(this.state, sp, exId);
    dropIn(this.state, this.derived, a); this.state.animals.push(a); return a;
  }

  // ---- the labs (science.js) ----
  hireCrew(role) {
    const c = SCIENCE.crew[role];
    if (!c) return "No such job.";
    if (!this.state.buildings.some(b => BUILDINGS[b.type].lab === c.lab)) return `No ${Object.values(BUILDINGS).find(d => d.lab === c.lab).name}.`;
    if (!this.spend(c.hire, "wages")) return "Not enough money.";
    this.state.science.crew.push({ id: this.state.nextId++, role });
    return "";
  }
  // Let one go, but never a geneticist whose incubator is busy.
  fireCrew(role) {
    const sc = this.state.science, list = crewOf(this.state, role);
    if (!list.length) return "Nobody to let go.";
    if (role === "geneticist" && sc.clones.length >= list.length) return "Every incubator is busy.";
    sc.crew = sc.crew.filter(x => x !== list[list.length - 1]);
    return "";
  }
  // Spend research points on a technology: it works from this moment on.
  research(id) {
    const why = researchProblem(this.state, id);
    if (why) return why;
    buyTech(this.state, id); newFaces(this.state); climateTick(this.state, this.derived);
    this.note(TECHS[id].opens ? `The Time Travel Lab can reach the ${TECHS[id].opens}.` : `Researched: ${TECHS[id].name}.`); return "";
  }
  buyDrone() {
    const sc = this.state.science;
    if (!this.state.buildings.some(b => BUILDINGS[b.type].lab === "timetravel")) return "No Time Travel Lab.";
    if (sc.drones >= SCIENCE.drones.max) return "Drone bay full.";
    if (!this.spend(nextDronePrice(this.state), "build")) return "Not enough money.";
    sc.drones++; return "";
  }
  // Send a drone to a period, epoch or age (INTERVALS), for whatever turns up or after one animal (Signature Lock).
  expedition(when, target = "") {
    const iv = Object.hasOwn(INTERVALS, when) && INTERVALS[when], why = tripProblem(this.state, iv, target);
    if (why) return why;
    sendTrip(this.state, iv, target); this.instant(); return "";
  }
  clone(sp) {
    const why = cloneProblem(this.state, sp);
    if (why) return why;
    this.spend(clonePrice(this.state, sp), "animals");
    const start = nowMin(this.state);
    const { clones } = this.state.science;
    clones.push({ id: this.state.nextId++, sp, slot: freeSlot(clones), start, end: start + cloneMinutes(this.state, sp) });
    this.instant(); return "";
  }
  // Whether the drone on this trip goes back once it lands.
  repeatTrip(id, on) {
    const t = this.state.science.trips.find(t => t.id === id);
    if (!t) return "No such trip.";
    if (on && !canRepeat(this.state)) return `Needs ${TECHS.autopilot.name}.`;
    t.again = !!on; return "";
  }
  // Sandbox: land the trip or hatch the clone now, even while paused.
  instant() { if (this.state.sandbox) scienceTick(this.state, this.bus); }
  dismissReport(id) {
    const sc = this.state.science;
    if (!sc.reports.some(r => r.id === id)) return "No such report.";
    sc.reports = sc.reports.filter(r => r.id !== id); return "";
  }

  // A darted animal goes into a crate where it was caught (or on the bank), to wait until it's sent somewhere.
  caught(id) {
    const a = this.state.animals.find(a => a.id === id);
    if (!a) return;
    ashore(this.state, a); crateUp(this.state, this.derived, a);
    this.note(`${called(a)} is in a crate.`);
  }
  // An animal whose health ran out, or that another (by) killed: gone, with any job about it, leaving a pile.
  died(id, by) {
    const s = this.state, a = s.animals.find(a => a.id === id);
    if (!a) return;
    s.animals = s.animals.filter(b => b !== a);
    s.jobs = s.jobs.filter(j => j.animal !== id);
    s.books.today.deaths = (s.books.today.deaths || 0) + 1;
    const killer = by && s.animals.find(b => b.id === by);
    this.note(killer ? `${called(killer)} killed ${called(a)}.` : `${called(a)} has died. Fined $${fineDeath(s, a).toLocaleString("en-US")}.`, true);
    if (killer && a.ex) sawKill(s, a.ex, killer.sp, a.sp);
    leavePile(s, a);
    gone(s, this.bus, a);
  }

  // A loose animal (by) killed a guest or one of the staff: they're gone, and so is a fine.
  personDied(id, by) {
    const s = this.state, st = s.staff.find(m => m.id === id), killer = s.animals.find(a => a.id === by), who = st || s.guests.find(m => m.id === id);
    if (who) remains(s, this.derived, who);
    if (st) this.fire(id); else s.guests = s.guests.filter(m => m.id !== id);
    s.books.today.killed = (s.books.today.killed || 0) + 1;
    this.note(`${called(killer)} killed ${st ? st.name : "a guest"}. Fined $${finePerson(s).toLocaleString("en-US")}.`, true);
  }

  // ---- crates, moving and selling animals ----
  // An animal in an exhibit goes into a crate where it stands, and waits there.
  crate(id) {
    const s = this.state, a = s.animals.find(a => a.id === id);
    if (!a) return "No such animal.";
    if (a.escaped) return "Catch it first.";
    if (a.crated) return "Already crated.";
    crateUp(s, this.derived, a);
    s.jobs = s.jobs.filter(j => j.animal !== id);
    return "";
  }
  // A crate sitting in an exhibit opens, and the animal comes out where it is.
  uncrate(id) {
    const a = this.state.animals.find(a => a.id === id);
    const why = uncrateProblem(this.state, this.derived, a);
    if (why) return why;
    this.cancelMove(id);
    letOut(this.state, this.derived, a);
    return "";
  }
  // Read only: why a keeper couldn't take this animal (in its pen, or crated) to tile x, y, or "". The view's crate
  // ghost turns red on it. Inside an exhibit the animal comes out there, so it must fit and be able to stand there;
  // outside one the crate just waits.
  dropProblem(id, x, y) {
    const s = this.state, g = s.grid, d = this.derived, a = s.animals.find(a => a.id === id);
    if (!a) return "No such animal.";
    if (a.escaped) return "Catch it first.";
    if (a.carried) return "It's on its way.";
    if (!inside(g, x, y)) return "Off the map.";
    const i = idx(g, x, y), ex = d.exOf[i] || 0;
    if (g.struct[i] === S_BUILDING || g.struct[i] === S_FENCE || (g.water[i] === W_DEEP && !ex)) return "Can't put it there.";
    if (crateOn(s, i, a)) return "A crate is there.";
    const shut = id => !d.ex.get(id)?.gates.length && (isTank(s.exhibits.find(e => e.id === id)) ? "No ladder." : "No keeper gate.");
    if (a.ex && shut(a.ex)) return shut(a.ex);
    if (!ex) return "";
    if (!a.crated && ex === a.ex) return "Already lives here.";
    if (shut(ex)) return shut(ex);
    const misfit = penProblem(s, d, a.sp, ex);
    if (misfit) return misfit;
    if (!walkable(g, i, gaitOf(a.sp))) return SPECIES[a.sp].moves === "swim" ? "Needs water." : "Can't stand there.";
    return "";
  }
  // Send a keeper to take it to tile x, y. A new spot replaces an order not yet picked up.
  moveAnimal(id, x, y) {
    const why = this.dropProblem(id, x, y);
    if (why) return why;
    const s = this.state, a = s.animals.find(a => a.id === id), i = idx(s.grid, x, y), ex = this.derived.exOf[i] || 0;
    const job = s.jobs.find(j => j.kind === "haul" && j.animal === id);
    const role = [a.ex, ex].some(id => id && isTank(s.exhibits.find(e => e.id === id))) ? "aquarist" : "keeper";   // in or out of a tank
    if (job && !job.by) job.role = role;
    if (job) { job.ex = ex; job.tile = i; job.why = ""; job.wait = 0; return ""; }
    postJob(s, { key: `haul:${id}`, kind: "haul", role, animal: id, ex, tile: i, pri: 3 });
    return "";
  }
  // Call off a move the keeper hasn't picked up yet.
  cancelMove(id) {
    const s = this.state, a = s.animals.find(a => a.id === id), job = s.jobs.find(j => j.kind === "haul" && j.animal === id);
    if (!job) return "No move ordered.";
    if (a && a.carried) return "It's on its way.";
    this.dropJob(job);
    if (a && a.act === "held") a.t = 0;
    return "";
  }
  // Take a job off the board, and off whoever was doing it.
  dropJob(job) {
    const st = job.by && this.state.staff.find(x => x.id === job.by);
    if (st && st.job === job.id) { st.job = 0; st.path = []; st.stage = ""; st.t = 0; }
    this.state.jobs = this.state.jobs.filter(j => j !== job);
  }
  // Sell an animal (or its crate) to a partner park for a share of what it cost.
  sellAnimal(id) {
    const s = this.state, a = s.animals.find(a => a.id === id);
    if (!a) return "No such animal.";
    if (a.escaped) return "Catch it first.";
    if (a.carried) return "It's on its way.";
    const got = sellPrice(a);
    for (const j of s.jobs.filter(j => j.animal === id)) this.dropJob(j);
    s.animals = s.animals.filter(b => b !== a);
    s.money += got; s.books.today.sold += got;
    this.note(`Sold ${called(a)} for $${got.toLocaleString("en-US")}.`);
    gone(s, this.bus, a);
    return "";
  }
  // who: an applicant's id, or a role for the first one waiting for that job.
  hire(who) {
    const a = this.state.hr.applicants.find(a => a.id === who || a.role === who);
    if (!a) return "They've gone.";
    if (!this.spend(a.cost, "wages")) return "Not enough money.";
    hire(this.state, this.derived, a); return "";
  }
  fire(id) {
    const st = this.state.staff.find(s => s.id === id);
    if (st) setDown(this.state, this.derived, st);   // a carried crate stays where the keeper stood
    this.state.staff = this.state.staff.filter(s => s.id !== id); this.state.jobs.forEach(j => { if (j.by === id) j.by = 0; });
  }
  setTicket(p) { this.state.ticket = Math.max(0, Math.min(200, Math.round(p))); }
  // A shop's price: every shop of its kind's while they're synced. setKindPrice does it from the price list.
  setPrice(id, p) { const b = this.state.buildings.find(b => b.id === id); if (!b || !sells(BUILDINGS[b.type])) return "Nothing to sell."; setPrice(this.state, b, p); return ""; }
  setKindPrice(type, p) { if (!kindPrice(this.state, type).sync) return "Prices differ."; const b = this.state.buildings.find(b => b.type === type); return b ? this.setPrice(b.id, p) : "Nothing to sell."; }
  syncPrices(type, on, id = 0) { setSync(this.state, type, on, this.state.buildings.find(b => b.id === id)); return ""; }
  setPower(on) { this.state.power.on = !!on; this.changed(); }
  // Sandbox: unlimited money for testing. The bank stays where it was while it's on.
  setSandbox(on) { this.state.sandbox = !!on; newFaces(this.state); this.note(on ? "Sandbox on: money is unlimited." : "Sandbox off."); return ""; }

  // ---- time ----
  // Advance by minutes of park time in fixed steps.
  advance(minutes) {
    const s = this.state;
    if (isClosed(s)) return;
    for (let left = minutes; left > 1e-9; left -= STEP_MIN) {
      const dt = Math.min(STEP_MIN, left);
      const hourBefore = Math.floor(s.clock / 60), quarter = Math.floor(s.clock / 15);
      s.clock += dt;
      animalTick(s, this.derived, this.bus, dt);
      scrapsTick(s, this.bus, dt); pilesTick(s);
      staffTick(s, this.derived, this.bus, dt); droneTick(s, this.derived, dt);
      showsTick(s, this.derived, this.bus); shutTick(s);
      meltTick(s, dt);
      guestTick(s, this.derived, this.bus, dt);
      scienceTick(s, this.bus);
      if (Math.floor(s.clock / 60) !== hourBefore) this.hourly();
      if (Math.floor(s.clock / 15) !== quarter) { climateTick(s, this.derived, 15); waterTick(s, this.derived, this.bus, 15); dungTick(s, this.derived, 15); litterTick(s, this.derived, this.bus); planJobs(s, this.derived, this.bus); }
      if (s.clock >= DAY_MIN) { s.clock -= DAY_MIN; this.night(); if (isClosed(s)) return; }
    }
  }
  hourly() {
    rebuildExhibits(this.state, this.derived);   // fences wear and get tested, so security is rechecked each hour
    socialHour(this.state, this.bus);
    updateWellbeing(this.state, this.derived, this.bus);
    protestHour(this.state, this.derived, this.bus);
    this.checkFences();
    prestigeHour(this.state, this.derived, this.bus);
  }
  // Say when a pen's fence gets damaged: once a pen, and again only after it has all been mended.
  checkFences() {
    const s = this.state;
    for (const e of s.exhibits) {
      const bad = worstFence(s, this.derived, e.id) >= 0;
      if (bad && !e.frail) this.note(`Damaged fence in ${e.name}${s.staff.some(m => m.role === "mechanic") ? "." : ": no mechanic."}`, true);
      e.frail = bad;
    }
  }
  // A night that ends in debt counts toward the bank closing the park; one out of it starts the count over.
  checkDebt() {
    const s = this.state; if (s.sandbox) return;
    if (s.money >= 0) { if (s.debt) this.note("The park is out of debt."); s.debt = 0; return; }
    const left = DEBT.days - s.debt++;
    if (left > 0) this.note(`In debt. The bank closes the park in ${left} ${left === 1 ? "day" : "days"}.`, true);
    else { s.closed = s.day; this.note("The bank closed the park.", true); }
  }
  // The day rolls over: wages, the nightly food delivery, fence wear, the books.
  night() {
    const s = this.state, g = s.grid, b = s.books.today;
    const pay = wages(s) + scienceBill(s); charge(s, pay); b.wages += pay;
    b.upkeep = upkeepOf(s); charge(s, b.upkeep);
    if (b.upkeep && !s.upkept) { s.upkept = true; this.note(`The park is big enough to need upkeep: $${b.upkeep.toLocaleString("en-US")} today.`); }
    const ran = climateBill(s); charge(s, ran); b.upkeep += ran; for (const x of s.buildings) if (x.ran) x.ran = 0;
    const food = deliver(s, b.eaten); b.food += food.cost;
    if (food.cut) this.note("Food delivery short: not enough money.", true);
    for (let i = 0; i < g.cond.length; i++) if (isFence(g, i)) {
      const f = FENCES[Object.keys(FENCES)[g.fence[i] - 1]];
      g.cond[i] = Math.max(0, g.cond[i] - WEAR.perDay * (f ? f.wear : 1) * (1 - effect(s, "wearCut")));
    }
    for (const x of s.buildings) { if (x.uses) x.uses = { today: 0, last: x.uses.today }; if (x.till) { x.till = { today: 0, last: x.till.today }; x.lost = { price: 0, line: 0 }; } }
    prestigeNight(s, this.derived, this.bus);
    this.checkDebt();
    litterNight(s);
    s.books.last = b; s.books.today = emptyBooks(); opinionNight(s); scienceNight(s); s.day++;
    freshFaces(s);
    this.changed();
    this.bus.emit("dayEnded", { day: s.day });
  }
}

// What selling an animal pays.
export const sellPrice = a => Math.round(SPECIES[a.sp].price * ANIMAL.sell);

// A fresh park: an entrance at the bottom middle, facing north, with a short path into the park.
export function newPark(seed, width, height) {
  const w = new World(newState(seed, width, height)), g = w.state.grid;
  const ex = Math.floor(g.w / 2) - 3, ey = g.h - 2;
  w.putBuilding("entrance", ex, ey, 2);
  for (let y = ey - 1; y > ey - 6; y--) g.struct[idx(g, ex + 3, y)] = S_PATH;
  w.changed();
  return w;
}
