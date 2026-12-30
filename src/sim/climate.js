// Heat lamps and misting fans (`climate`, data.js): what they reach, when they're on, and what they cost to run. weather.js says what an animal feels in reach of one.
import { BUILDINGS } from "./data.js";
import { DAY_MIN, WEATHER } from "./config.js";
import { bldSize } from "./grid.js";
import { effect } from "./science.js";
import { airFor, minds, skyNow } from "./weather.js";

const penOf = (state, derived, b) => derived.exOf[b.y * state.grid.w + b.x];
// The tiles of its pen one standing at x, y takes care of.
export function reachOf(state, derived, { type, x, y, rot }) {
  const def = BUILDINGS[type], g = state.grid, [w, h] = bldSize(def, rot), r = def.reach + effect(state, "climateReach"), pen = derived.exOf[y * g.w + x], out = [];
  for (let v = Math.max(0, y - r); v < Math.min(g.h, y + h + r); v++) for (let u = Math.max(0, x - r); u < Math.min(g.w, x + w + r); u++) {
    const dx = Math.max(x - u, 0, u - x - w + 1), dy = Math.max(y - v, 0, v - y - h + 1);
    if (Math.hypot(dx, dy) <= r + 0.4 && pen && derived.exOf[v * g.w + u] === pen) out.push(v * g.w + u);
  }
  return out;
}
// Turn each on or off for the animals in its pen, and mark what those that are on reach: derived.eased, { cold, hot }, sets of tiles, and lamps, the pens with a lamp on. A lamp is for snow too. mins: park minutes since the last time, to pay for.
export function climateTick(state, derived, mins = 0) {
  const eased = derived.eased = { cold: new Set(), hot: new Set(), lamps: new Set() }, need = new Map(), sky = skyNow(state);
  for (const b of state.buildings) {
    const { climate } = BUILDINGS[b.type]; if (!climate) continue;
    if (b.on) b.ran = (b.ran || 0) + mins;
    const pen = penOf(state, derived, b);
    if (!need.has(pen)) need.set(pen, state.animals.filter(a => a.ex === pen && !a.crated && !a.escaped).map(a => sky.kind === "snow" && minds(a, sky) >= WEATHER.felt ? Math.min(-1, airFor(state, a)) : airFor(state, a)));
    b.on = !!pen && state.power.on && need.get(pen).some(n => (climate === "cold" ? n < 0 : n > 0));
    if (b.on && climate === "cold") eased.lamps.add(pen);
    if (b.on) for (const i of reachOf(state, derived, b)) eased[climate].add(i);
  }
}
// $ it costs for a whole day on, what one has cost today, and all of them.
export const runCost = (state, type) => BUILDINGS[type].run * (1 - effect(state, "runCut"));
export const ranToday = (state, b) => runCost(state, b.type) * (b.ran || 0) / DAY_MIN;
export const climateBill = state => Math.round(state.buildings.reduce((n, b) => n + (BUILDINGS[b.type].climate ? ranToday(state, b) : 0), 0));
