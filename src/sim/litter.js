// Litter on the paths, bins that fill up and restrooms that get dirty, and what janitors do about it (the "sweep", "empty" and "wash" jobs, staff.js).
// A piece in state.trash: { x, y, k: which picture (view/carry.js) }. A building with `holds` (data.js) keeps b.full, the pieces in it; one that `soils` keeps b.grime, the
// visits since it was last cleaned, and b.shut, the minutes until a janitor at work in it is done (0: open).
import { LITTER, DAY_MIN } from "./config.js";
import { BUILDINGS } from "./data.js";
import { frontTiles, walkable } from "./grid.js";
import { flood } from "./paths.js";
import { tileOf } from "./movers.js";
import { isOpen } from "./day.js";
import { grumble, mix } from "./opinions.js";

const PATCH = LITTER.patch;
export const holds = b => BUILDINGS[b.type].holds || 0;
export const fillOf = b => (holds(b) ? (b.full || 0) / holds(b) : 0);
export const overflowing = b => fillOf(b) >= 1;
// How dirty a restroom is: 0 clean, 1 grubby, 2 dirty, 3 filthy.
export const grimeOf = b => (BUILDINGS[b.type].soils ? LITTER.grime.at.filter(n => (b.grime || 0) >= n).length : 0);
export const isShut = b => (b.shut || 0) > 0;

// ---- dropping it ----
const LOOKS = { hunger: [0, 2, 3], thirst: [1] };
function lay(state, derived, x, y, k) {
  const g = state.grid, ok = (x, y) => { const i = tileOf(g, { x, y }); return walkable(g, i, "staff") && !derived.exOf[i]; };
  if (!ok(x, y)) return;
  state.trash = [...state.trash, { x, y, k }].slice(-LITTER.most);
}
// A guest lets go of theirs where they stand, on ground a janitor can get to.
export function dropLitter(state, derived, m) {
  const looks = LOOKS[m.rub] || LOOKS.hunger, side = m.x + 0.35 * (m.face || 1), x = Math.floor(side) === Math.floor(m.x) ? side : m.x;
  lay(state, derived, x, Math.min(Math.floor(m.y) + 0.95, m.y + 0.05 + (mix(m.id, 29) % 100) / 400), looks[mix(m.id, 31) % looks.length]);
  m.litter = 0; state.litter = (state.litter || 0) + 1;
}
// Into the bin, or beside one that's full.
export function binIt(state, derived, m, b) {
  if (overflowing(b)) { dropLitter(state, derived, m); return; }
  b.full = (b.full || 0) + 1; m.litter = 0;
}
// Someone who never looks for a bin.
export const slob = m => mix(m.id, 91) % 1000 < LITTER.slob * 1000;
// The bins worth walking to from tile i: the ones within reach, and of those the ones with room if there are any.
export function binsNear(state, from) {
  const g = state.grid, bins = state.buildings.filter(holds); if (!bins.length) return [];
  const dist = flood(g, from, "guest"), near = bins.filter(b => frontTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot).some(i => dist[i] >= 0 && dist[i] <= LITTER.reach)), room = near.filter(b => !overflowing(b));
  return room.length ? room : near;
}
// Somebody was eaten: what they leave behind, if it's somewhere a janitor goes.
export function remains(state, derived, m) { [[-0.4, 0.1, 4], [0.35, 0.3, 4], [0.1, -0.25, 5]].forEach(([dx, dy, k]) => lay(state, derived, m.x + dx, m.y + dy, k)); }

// ---- minding it ----
const counts = new WeakMap();   // state.trash -> how many pieces lie on each tile
function onTiles(state) {
  let by = counts.get(state.trash);
  if (!by) { counts.set(state.trash, by = new Map()); for (const p of state.trash) { const i = tileOf(state.grid, p); by.set(i, (by.get(i) || 0) + 1); } }
  return by;
}
const around = (state, i) => { const by = onTiles(state), w = state.grid.w; let n = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) n += by.get(i + y * w + x) || 0; return n; };
// dt minutes among the litter for a guest: gst.grot adds up the pieces close by.
export function minding(state, m, dt) {
  if (!state.trash.length) return;
  const n = Math.min(LITTER.mind.most, around(state, tileOf(state.grid, m))); if (!n) return;
  m.grot = (m.grot || 0) + n * dt; if (m.grot > LITTER.mind.from) grumble(state, m, "mess");
}
// The stars it costs them.
export const grotStars = m => Math.max(0, Math.min(1, ((m.grot || 0) - LITTER.mind.from) / (LITTER.mind.full - LITTER.mind.from))) * LITTER.mind.stars;
// One more visit to a restroom, and what they thought of the state it was in.
export function soil(state, m, b) {
  const at = grimeOf(b); b.grime = (b.grime || 0) + 1;
  if (at >= 2) grumble(state, m, "grime");
  if (at >= 3) m.yuck = state.day * DAY_MIN + state.clock + LITTER.grime.haunts;
}
// Would they set foot in there?
export const braves = (m, b) => grimeOf(b) < 3 || (m.bladder || 0) >= LITTER.grime.desperate;

// ---- janitors ----
const cellOf = p => `${Math.floor(p.x / PATCH)},${Math.floor(p.y / PATCH)}`;
const inPatch = (state, key) => p => cellOf(p) === key;
// What's lying about in a patch, dropped ice creams included, on ground they can stand on.
export const patch = (state, derived, key) => [...state.trash, ...state.spills].filter(inPatch(state, key)).filter(p => { const i = tileOf(state.grid, p); return walkable(state.grid, i, "staff") && !derived.exOf[i]; });
export function litterJobs(state, derived) {
  const late = !isOpen(state), out = [], tally = new Map(), P = LITTER.pri;
  for (const p of state.trash) tally.set(cellOf(p), (tally.get(cellOf(p)) || 0) + 1);
  for (const p of state.spills) tally.set(cellOf(p), (tally.get(cellOf(p)) || 0) + LITTER.from);
  for (const [cell, n] of tally) if (n >= (late ? 1 : LITTER.from)) out.push({ key: `sweep:${cell}`, kind: "sweep", role: "janitor", cell, pri: P.sweep });
  for (const b of state.buildings) {
    if (holds(b) && fillOf(b) >= (late ? LITTER.bin.late : LITTER.bin.from)) out.push({ key: `empty:${b.id}`, kind: "empty", role: "janitor", bld: b.id, pri: overflowing(b) ? P.overflow : P.early });
    const at = grimeOf(b); if (!BUILDINGS[b.type].soils || !(at || late && (b.grime || 0) >= LITTER.grime.late)) continue;
    const busy = (b.line || []).length || (b.desks || []).filter(Boolean).length > 1;
    if (at < 3 && !late && busy) continue;   // it waits for a quiet moment, unless it's filthy
    out.push({ key: `wash:${b.id}`, kind: "wash", role: "janitor", bld: b.id, pri: at >= 3 ? P.filthy : at === 2 ? P.dirty : P.early });
  }
  return out;
}
// Sweep up what's within a broom's reach of x, y, n pieces at most. How many it was.
export function sweep(state, x, y, n) {
  const near = p => Math.hypot(p.x - x, p.y - y) <= LITTER.broom, took = new Set([...state.trash, ...state.spills].filter(near).slice(0, n));
  if (took.size) { state.trash = state.trash.filter(p => !took.has(p)); state.spills = state.spills.filter(p => !took.has(p)); }
  return took.size;
}
// Who's shut in each restroom with a mop, every tick: nobody else goes in until they're done.
export function shutTick(state) {
  for (const b of state.buildings) if (BUILDINGS[b.type].soils) {
    const j = state.jobs.find(j => j.kind === "wash" && j.bld === b.id && j.by), s = j && state.staff.find(s => s.id === j.by && s.job === j.id);
    b.shut = s && !s.fled && (s.stage === "wait" || s.stage === "work") ? (s.stage === "work" ? Math.max(0.01, s.t) : LITTER.grime.mins) : 0;
  }
}
// Every quarter of an hour: nothing lies where something was built, and a park with no janitor hears about it once a day.
export function litterTick(state, derived, bus) {
  const g = state.grid, ok = state.trash.filter(p => { const i = tileOf(g, p); return walkable(g, i, "staff") && !derived.exOf[i]; });
  if (ok.length !== state.trash.length) state.trash = ok;
  if (state.grotDay === state.day || state.staff.some(s => s.role === "janitor")) return;
  const why = state.buildings.some(b => grimeOf(b) >= 3) ? "Filthy restroom" : state.buildings.some(overflowing) ? "Overflowing bin" : state.trash.length >= LITTER.news ? "Litter everywhere" : "";
  if (why) { state.grotDay = state.day; bus.emit("notify", { text: `${why}: no janitor.`, urgent: true }); }
}
// Overnight some of it blows away.
export function litterNight(state) {
  state.litter = 0;
  state.trash = state.trash.filter((p, k) => { const h = Math.sin(p.x * 12.9898 + p.y * 78.233 + k * 0.731 + state.day) * 43758.5453; return h - Math.floor(h) >= LITTER.blows; });
}
