// What animals leave on the ground of their pens, and how dirty that makes one. Keepers scoop it up (the "scoop" job, staff.js); what nobody
// gets to dries up by itself after a while. A pile in state.dung: { x, y, size: 0 to 2, look, at: when it was dropped }.
import { DUNG, DAY_MIN, S_NONE, W_NONE } from "./config.js";
import { SPECIES } from "./data.js";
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

// One pen's round for a keeper, when there's enough lying about.
export function dungJobs(state, derived) {
  const count = new Map();
  for (const p of state.dung) { const id = derived.exOf[tileOf(state.grid, p)]; count.set(id, (count.get(id) || 0) + 1); }
  return state.exhibits.filter(e => (count.get(e.id) || 0) >= DUNG.from && !isTank(e)).map(e => ({ key: `scoop:${e.id}`, kind: "scoop", role: "keeper", ex: e.id, pri: 1 }));
}

// Take up to n piles away: those on this tile, or, from the gate, any in the pen, the oldest first. How many it was.
export function scoop(state, derived, exId, n, tile = -1) {
  const took = new Set(dungIn(state, derived, exId).filter(p => tile < 0 || tileOf(state.grid, p) === tile).sort((p, q) => p.at - q.at).slice(0, n));
  state.dung = state.dung.filter(p => !took.has(p));
  return took.size;
}
