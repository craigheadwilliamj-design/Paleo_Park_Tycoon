// What animals leave on the ground of their pens, and how dirty that makes one. Keepers scoop it up (the "scoop" job, staff.js), or a drone from a dock (`drone`, data.js); what nobody
// gets to dries up by itself after a while. A pile in state.dung: { x, y, size: 0 to 2, look, at: when it was dropped }.
import { DUNG, DAY_MIN, S_NONE, W_NONE } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { neighbours, isFence, bldTiles, bldSize } from "./grid.js";
import { animalsIn } from "./animals.js";
import { isTank } from "./water.js";
import { tileOf } from "./movers.js";

const now = state => state.day * DAY_MIN + state.clock;
const sizeOf = sp => (SPECIES[sp].size >= 5 ? 2 : SPECIES[sp].size >= 3 ? 1 : 0);
// Its own chance, from the animal and the hour, so the park's randomness never shifts.
const chance = (a, at, k) => { const h = Math.sin(a.id * 12.9898 + at * 0.7313 + k * 78.233) * 43758.5453; return h - Math.floor(h); };
const openGround = (g, i) => g.struct[i] === S_NONE && g.water[i] === W_NONE;

// A pen's piles, and how dirty they make it, 0 to 1.
export const dungIn = (state, derived, exId) => state.dung.filter(p => derived.exOf[tileOf(state.grid, p)] === exId);
export function mess(state, derived, exId) {
  const t = derived.ex.get(exId);
  return t ? Math.min(1, dungIn(state, derived, exId).reduce((n, p) => n + DUNG.weight[p.size], 0) / (DUNG.full * Math.max(1, t.tiles.length))) : 0;
}
export const filthy = (state, derived, exId) => mess(state, derived, exId) >= DUNG.filthy;

// dt park minutes for every pen. Whoever is in the water, indoors or busy holds it until they're back on open ground.
export function dungTick(state, derived, dt) {
  const g = state.grid, at = now(state), tanks = new Set(state.exhibits.filter(isTank).map(e => e.id));
  state.dung = state.dung.filter(p => { const i = tileOf(g, p); return at - p.at < DUNG.lasts * DAY_MIN && derived.exOf[i] && openGround(g, i); });
  for (const a of state.animals) {
    if (a.crated || a.escaped || !a.ex || tanks.has(a.ex)) continue;
    a.gut = Math.min(1, (a.gut || 0) + DUNG.aDay * dt / DAY_MIN);
    const i = tileOf(g, a);
    if (a.gut < 1 || a.act === "scrap" || a.act === "snatch" || !openGround(g, i)) continue;
    a.gut = chance(a, at, 0) * DUNG.early;
    const behind = a.x - (a.face || 1) * 0.35, x = Math.floor(behind) === Math.floor(a.x) ? behind : a.x;
    state.dung.push({ x, y: Math.floor(a.y) + 0.35 + 0.5 * chance(a, at, 1), size: sizeOf(a.sp), look: Math.floor(chance(a, at, 2) * 2), at });
  }
}

// One pen's round for a keeper, when there's enough lying about and no drone to do it.
export function dungJobs(state, derived) {
  const count = new Map(), drones = droned(state, derived);
  for (const p of state.dung) { const id = derived.exOf[tileOf(state.grid, p)]; count.set(id, (count.get(id) || 0) + 1); }
  return state.exhibits.filter(e => (count.get(e.id) || 0) >= DUNG.from && !isTank(e) && !drones.has(e.id)).map(e => ({ key: `scoop:${e.id}`, kind: "scoop", role: "keeper", ex: e.id, pri: 1 }));
}

// Take up to n piles off this tile. How many it was.
export function scoop(state, derived, exId, n, tile) {
  const took = new Set(dungIn(state, derived, exId).filter(p => tileOf(state.grid, p) === tile).slice(0, n));
  state.dung = state.dung.filter(p => !took.has(p));
  return took.size;
}

// ---- drones ----
// The land pen on the other side of the fence a dock at b's place stands against, or 0.
export function dockPen(state, derived, b) {
  const g = state.grid;
  for (const i of bldTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot)) for (const f of neighbours(g, i)) if (isFence(g, f)) {
    const id = neighbours(g, f).map(j => derived.exOf[j]).find(id => id && !isTank(state.exhibits.find(e => e.id === id)));
    if (id) return id;
  }
  return 0;
}
// The pens a drone is looking after right now: keepers leave those to it.
export const droned = (state, derived) => new Set(state.power.on ? state.buildings.filter(b => BUILDINGS[b.type].drone).map(b => dockPen(state, derived, b)) : []);
export const padOf = b => { const [w, h] = bldSize(BUILDINGS[b.type], b.rot); return { x: b.x + w / 2, y: b.y + h - 0.6 }; };

// A dock's drone, b.drone: { x, y, stage: "home", "out" to a pile, "suck" over it or "back", to: { x, y } the pile it's after, got: how many are in it,
// t: minutes left over a pile or on the pad, total: all it ever took }. It flies straight over everything. With the power out it comes home and stays.
export function droneTick(state, derived, dt) {
  const D = DUNG.drone, docks = state.buildings.filter(b => BUILDINGS[b.type].drone);
  for (const b of docks) {
    const pad = padOf(b), d = b.drone || (b.drone = { ...pad, stage: "home", to: null, got: 0, t: 0, total: 0 });
    const pile = d.to && state.dung.find(p => p.x === d.to.x && p.y === d.to.y);
    const next = () => {   // the nearest one no other drone is after, if there's room for it
      const taken = p => docks.some(o => o !== b && o.drone && o.drone.to && o.drone.to.x === p.x && o.drone.to.y === p.y), far = p => Math.hypot(p.x - d.x, p.y - d.y);
      const p = state.power.on && d.got < D.holds && dungIn(state, derived, dockPen(state, derived, b)).filter(p => !taken(p)).sort((p, q) => far(p) - far(q))[0];
      d.to = p ? { x: p.x, y: p.y } : null; d.stage = p ? "out" : "back";
    };
    if (d.stage === "home") {
      Object.assign(d, pad); d.t = Math.max(0, d.t - (state.power.on ? dt : 0));
      if (!d.t && state.power.on && dungIn(state, derived, dockPen(state, derived, b)).length >= D.from) next();
      if (d.stage === "back") d.stage = "home";
      continue;
    }
    if (d.stage === "suck") {
      if (pile && state.power.on && (d.t -= dt) > 0) continue;
      if (pile && state.power.on) { state.dung = state.dung.filter(p => p !== pile); d.got++; d.total++; }
      next(); continue;
    }
    if (d.stage === "out" && (!pile || !state.power.on)) next();
    const to = d.stage === "out" ? d.to : pad, far = Math.hypot(to.x - d.x, to.y - d.y), step = D.speed * dt;
    if (far > step) { d.x += (to.x - d.x) * step / far; d.y += (to.y - d.y) * step / far; continue; }
    d.x = to.x; d.y = to.y;
    if (d.stage === "out") { d.stage = "suck"; d.t = D.mins; } else { d.stage = "home"; d.t = d.got ? D.rest : 0; d.got = 0; }
  }
}
