// Animals that live both in the water and out of it (a species' `life`, data.js: how it splits its time between land, shallow and
// deep water). Where they spend it, and basking, diving and lurking. Big land animals (`wades`) cool off in the shallows. Tuned by SHORE (config.js).
import { SHORE, HEAT, STAFF, DAY_MIN, W_NONE, W_SHALLOW, W_DEEP } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { rand } from "./rng.js";
import { matches } from "./opinions.js";
import { tileOf } from "./movers.js";
import { walkable, posed, mirrors } from "./grid.js";
import { flood } from "./paths.js";
import { isDay } from "./day.js";
import { warmth, skyNow, airFor } from "./weather.js";

const LEVEL = { [W_NONE]: "land", [W_SHALLOW]: "shallow", [W_DEEP]: "deep" }, KINDS = ["land", "shallow", "deep"];
const now = state => state.day * DAY_MIN + state.clock;
const warmBy = (state, by) => 1 + by * (warmth(state) - 0.5) * 2;   // more in the heat, less in the cold

// Of these spots, those on the kind of ground it feels like being on: its `life` on a roll, more water in the heat. feeders: its pen's.
export function haunt(state, a, spots, feeders = []) {
  const life = !a.escaped && SPECIES[a.sp].life; if (!life || spots.length < 2) return spots;
  const by = { land: [], shallow: [], deep: [] }, wet = warmBy(state, SHORE.heat) * (1 + 2 * Math.abs(airFor(state, a)));   // the water is never too hot or cold for it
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

// Is this the wallow for its kind?
export const mudSuits = (sp, def) => !!def.mud && (!def.fits || matches(sp, def.fits));
// How much of its length has to be on a rock or in a wallow, tiles.
export const lengthOn = (sp, def) => Math.min(SPECIES[sp].body[0], def.lies || Infinity);
export const fitsOn = (sp, def) => lengthOn(sp, def) <= (def.across || def.top[1] - def.top[0]);   // def: posed
// Where it can lie up on a basking rock in its pen with its whole body on the top, or (mud) down in a wallow. spots: where it can stand.
export function perchOf(state, derived, a, spots, mud = false) {
  const g = state.grid;
  const rows = new Map(), next = (b, def) => {   // across one: the furthest row free, two in front of whoever's on it or on their way, so nobody has to climb over them
    if (!rows.has(b)) rows.set(b, Math.max(def.top[0], ...state.animals.map(o => { const i = o.path.length ? o.path[o.path.length - 1] : tileOf(g, o); return o !== a && !o.carried && !o.crated && derived.slabs.get(i) === b ? ((i / g.w) | 0) - b.y + 2 : 0; })));
    return rows.get(b);
  };
  return spots.filter(i => {
    const b = derived.slabs.get(i), def = b && posed(BUILDINGS[b.type], b.rot); if (!b || !!def.mud !== mud || mud && !mudSuits(a.sp, def)) return false;
    const row = ((i / g.w) | 0) - b.y; if (def.across) return fitsOn(a.sp, def) && row === next(b, def) && row < def.top[1];
    if (row !== (def.row || 1)) return false;
    const half = lengthOn(a.sp, def) / 2, x = i % g.w - b.x + 0.5, u = mirrors(def, b.rot) ? def.w - x : x;
    return u - half >= def.top[0] && u + half <= def.top[1];
  });
}

// How much it wants to, on a roll, and not again for a while (a.shore: when it last did each). Only those with a `life` roll at all.
const due = (state, a, what) => !((a.shore || {})[what] > now(state));
export const did = (state, a, what) => { (a.shore = a.shore || {})[what] = now(state) + SHORE.every[what] / (what === "bask" ? sunny(a.sp) : 1) * (0.7 + 0.6 * rand(state)); };
const sunny = sp => SPECIES[sp].basks || (SPECIES[sp].life ? SPECIES[sp].life.land : 0);   // how keen it is on basking
const roll = (state, want) => want + rand(state) * 20;
export function wantsBask(state, a, bored = 0) {   // bored: how much it wants something to do, if a rock would be that
  const keen = sunny(a.sp); if (!keen || a.escaped || !isDay(state) || !due(state, a, "bask")) return 0;
  const sky = skyNow(state); if (sky.kind && sky.kind !== "fog" && sky.amount > 0.2 || warmth(state) < SHORE.cold && airFor(state, a) >= 0) return 0;   // one that's cold wants the sun all the more
  return Math.max(bored, roll(state, SHORE.want.bask + 10 * keen));
}
export function wantsDive(state, a) {
  const life = SPECIES[a.sp].life; if (!life || !life.deep || a.escaped || !due(state, a, "dive") || !deepAt(state.grid, a.sp, tileOf(state.grid, a))) return 0;
  return roll(state, SHORE.want.dive + 10 * life.deep);
}
export function wantsLurk(state, a) {
  if (!SPECIES[a.sp].lurks || a.escaped || !due(state, a, "lurk") || state.grid.water[tileOf(state.grid, a)] === W_NONE) return 0;
  return roll(state, SHORE.want.lurk);
}

// The big plant eaters roll in the mud: on a warm day most of all, or for something to do (bored, as for a bask).
export function wantsWallow(state, a, bored = 0) {
  if (a.escaped || !isDay(state) || !due(state, a, "wallow") || warmth(state) < SHORE.cold) return 0;
  return Math.max(bored, roll(state, SHORE.want.wallow * warmBy(state, SHORE.hot) + HEAT.mud * Math.max(0, airFor(state, a))));
}
// The mud on it (a.mud, 0 to 1) dries and flakes off, sooner in the rain. Stepping into water washes it all off at once.
export function mudTick(state, a, sky, dt) {
  if (!a.mud) return;
  if (state.grid.water[tileOf(state.grid, a)] !== W_NONE) { a.mud = 0; return; }
  const C = SHORE.coat, wet = sky.kind === "rain" || sky.kind === "storm" ? 1 + (C.rain - 1) * sky.amount : 1;
  a.mud = Math.max(0, a.mud - wet * dt / C.lasts);
}

// ---- loose, and hiding in a pond ----
// Dry ground outside the pens within a dart's reach of tile i: where a guard can get one in the water from.
export function banksOf(state, derived, i) {
  const g = state.grid, r = STAFF.dartReach, cx = i % g.w, cy = (i / g.w) | 0, out = [];
  for (let y = Math.max(0, cy - r); y <= Math.min(g.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(g.w - 1, cx + r); x++) {
    const j = y * g.w + x;
    if (Math.hypot(x - cx, y - cy) <= r && !derived.exOf[j] && g.water[j] === W_NONE && walkable(g, j, "staff")) out.push(j);
  }
  return out;
}
// Where a loose one goes to ground: water outside the pens that takes its whole body, deep if there is any, in the nearest pond it can
// get to (its old pen's own water only if nothing else is near), and in reach of a bank.
export function refugeOf(state, derived, a, allow) {
  const g = state.grid, dist = flood(g, tileOf(g, a), "both", allow), n = reach(a.sp), near = [];
  const covers = i => { const x = i % g.w; if (x < n || x + n >= g.w) return false; for (let u = -n; u <= n; u++) if (g.water[i + u] === W_NONE || dist[i + u] < 0) return false; return true; };
  let least = Infinity;
  for (let i = 0; i < dist.length; i++) if (dist[i] >= 0 && g.water[i] !== W_NONE && !derived.exOf[i]) {
    const far = dist[i] + (a.home && g.ex[i] === a.home ? SHORE.refuge : 0);
    if (dist[i] <= SHORE.refuge && covers(i) && banksOf(state, derived, i).length) { near.push([far, i]); least = Math.min(least, far); }
  }
  const spots = near.filter(([d]) => d <= least + SHORE.cover).map(([, i]) => i), deep = spots.filter(i => deepAt(g, a.sp, i));
  return deep.length ? deep : spots;
}
export const wantsRefuge = (state, a) => (a.escaped && SPECIES[a.sp].life && due(state, a, "refuge") ? 90 : 0);
// Lying low in the water just now, out of sight.
export const isHiding = (state, a) => a.act === "refuge" && a.escaped && !a.path.length && state.grid.water[tileOf(state.grid, a)] !== W_NONE;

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
