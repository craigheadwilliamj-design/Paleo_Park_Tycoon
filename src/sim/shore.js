// Animals that live both in the water and out of it (a species' `life`, data.js: how it splits its time between land, shallow and
// deep water). Where they spend it, and basking, diving and lurking. Big land animals (`wades`) cool off in the shallows. Tuned by SHORE (config.js).
import { SHORE, DAY_MIN, W_NONE, W_SHALLOW, W_DEEP } from "./config.js";
import { SPECIES } from "./data.js";
import { rand } from "./rng.js";
import { tileOf } from "./movers.js";
import { isDay } from "./day.js";
import { warmth, skyNow } from "./weather.js";

const LEVEL = { [W_NONE]: "land", [W_SHALLOW]: "shallow", [W_DEEP]: "deep" }, KINDS = ["land", "shallow", "deep"];
const now = state => state.day * DAY_MIN + state.clock;
const warmBy = (state, by) => 1 + by * (warmth(state) - 0.5) * 2;   // more in the heat, less in the cold

// Of these spots, those on the kind of ground it feels like being on: its `life` on a roll, more water in the heat. feeders: its pen's.
export function haunt(state, a, spots, feeders = []) {
  const life = !a.escaped && SPECIES[a.sp].life; if (!life || spots.length < 2) return spots;
  const by = { land: [], shallow: [], deep: [] }, wet = warmBy(state, SHORE.heat);
  const ashore = SHORE.ashore[state.buildings.some(b => feeders.includes(b.id) && state.grid.water[b.y * state.grid.w + b.x] === W_NONE) ? 0 : 1];
  for (const i of spots) by[LEVEL[state.grid.water[i]]].push(i);
  const want = KINDS.map(k => (by[k].length ? life[k] * (k === "land" ? ashore : wet) : 0));
  let roll = rand(state) * want.reduce((n, v) => n + v, 0);
  for (const [n, k] of KINDS.entries()) if (want[n] && (roll -= want[n]) <= 0) return by[k];
  return spots;
}

// Is it deep under it from nose to tail, or near enough, with its middle on tile i?
const reach = sp => Math.floor(SPECIES[sp].body[0] * 0.35);
function deepAt(g, sp, i, level = W_DEEP, n = reach(sp)) {
  const x = i % g.w; if (x < n || x + n >= g.w) return false;
  for (let u = -n; u <= n; u++) if (g.water[i + u] !== level) return false;
  return true;
}
export const deepOf = (state, a, spots) => spots.filter(i => deepAt(state.grid, a.sp, i));
// All the way under just now, diving or eating off the bottom: for the view.
export const isUnder = (state, a) => (a.act === "dive" && a.t > 0 || a.act === "eat" && !a.path.length && !!SPECIES[a.sp].life) && !a.escaped && deepAt(state.grid, a.sp, tileOf(state.grid, a));

// Land within a couple of tiles of the water.
export function bankOf(state, spots) {
  const g = state.grid, r = SHORE.bank, wet = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.water[y * g.w + x] !== W_NONE;
  return spots.filter(i => {
    if (g.water[i] !== W_NONE) return false;
    const x = i % g.w, y = (i / g.w) | 0;
    for (let d = 1; d <= r; d++) if (wet(x - d, y) || wet(x + d, y) || wet(x, y - d) || wet(x, y + d)) return true;
    return false;
  });
}

// How much it wants to, on a roll, and not again for a while (a.shore: when it last did each). Only those with a `life` roll at all.
const due = (state, a, what) => !((a.shore || {})[what] > now(state));
export const did = (state, a, what) => { (a.shore = a.shore || {})[what] = now(state) + SHORE.every[what] / (what === "bask" ? SPECIES[a.sp].life.land : 1) * (0.7 + 0.6 * rand(state)); };
const roll = (state, want) => want + rand(state) * 20;
export function wantsBask(state, a) {
  const life = SPECIES[a.sp].life; if (!life || !life.land || a.escaped || !isDay(state) || !due(state, a, "bask")) return 0;
  const sky = skyNow(state); if (sky.kind && sky.kind !== "fog" && sky.amount > 0.2 || warmth(state) < SHORE.cold) return 0;
  return roll(state, SHORE.want.bask + 10 * life.land);
}
export function wantsDive(state, a) {
  const life = SPECIES[a.sp].life; if (!life || !life.deep || a.escaped || !due(state, a, "dive") || !deepAt(state.grid, a.sp, tileOf(state.grid, a))) return 0;
  return roll(state, SHORE.want.dive + 10 * life.deep);
}
export function wantsLurk(state, a) {
  if (!SPECIES[a.sp].lurks || a.escaped || !due(state, a, "lurk") || state.grid.water[tileOf(state.grid, a)] === W_NONE) return 0;
  return roll(state, SHORE.want.lurk);
}

// ---- land animals in the shallows ----
// Where it stops with nothing to do there: a land animal that wades keeps to dry ground.
export function dryOf(state, a, spots) {
  if (!SPECIES[a.sp].wades) return spots;
  const dry = spots.filter(i => state.grid.water[i] === W_NONE); return dry.length ? dry : spots;
}
// Where it can stand in shallow water with all of its body in it, or near enough, or at least its feet.
export function fordOf(state, a, spots) {
  const at = n => spots.filter(i => deepAt(state.grid, a.sp, i, W_SHALLOW, n)), all = at(reach(a.sp));
  return all.length ? all : at(Math.floor(SPECIES[a.sp].body[0] * 0.2));
}
export function wantsWade(state, a) {
  if (!SPECIES[a.sp].wades || a.escaped || !due(state, a, "wade") || warmth(state) < SHORE.cold) return 0;
  return roll(state, SHORE.want.wade * warmBy(state, SHORE.hot));
}
