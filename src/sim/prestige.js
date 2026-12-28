// The park's stars: how much its animals appeal, and what guests think of their visit (opinions.js), added up to a score from 0 to 100. Everything else
// counts through those two: a sad animal appeals less, and hungry, tired or crowded guests rate their visit lower. The numbers are PRESTIGE (config.js).
// state.prestige: { stars, best: the most it has ever had (what unlocks go by), log: how guests rated the days before today }.
import { PRESTIGE, GUESTS, S_PATH } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { animalsIn } from "./animals.js";
import { pathsBeside } from "./shops.js";
import { standsOf } from "./crowd.js";
import { grumbleInfo } from "./opinions.js";
import { flood } from "./paths.js";
import { isFound, starsFor as findStars } from "./science.js";

export const newPrestige = () => ({ stars: 0, best: 0, log: [] });
const clamp = n => Math.max(0, Math.min(1, n)), between = (n, [from, full]) => clamp((n - from) / (full - from)), mean = list => list.reduce((n, x) => n + x, 0) / (list.length || 1);

// Every guest path tile there's a way to from the entrance.
function reached(state) {
  const ent = state.buildings.find(b => b.type === "entrance"), at = new Set();
  if (ent) for (const from of pathsBeside(state, ent)) if (!at.has(from)) flood(state.grid, from, "guest").forEach((d, i) => { if (d >= 0) at.add(i); });
  return at;
}
// How many guests the park holds in comfort: places to watch from, room on the paths, and places at the shops and on the benches.
export function comfort(state, derived) {
  if (derived.comfort !== undefined) return derived.comfort;
  const C = GUESTS.comfort, g = state.grid, at = reached(state);
  let n = 0;
  for (const i of at) if (g.struct[i] === S_PATH) n += C.path;
  for (const e of state.exhibits) if (animalsIn(state, e.id).length) n += standsOf(g, derived.ex.get(e.id), e.id, derived.exOf).filter(s => at.has(s.i)).length * C.watch;
  for (const b of state.buildings) { const d = BUILDINGS[b.type]; if ((d.lanes || d.seats) && pathsBeside(state, b).some(i => at.has(i))) n += (d.lanes || 0) * C.lane + (d.seats || 0); }
  return derived.comfort = Math.max(1, n);
}

// ---- the two parts ----
// Animals of one kind living together, and how the lot of them are doing.
function groups(state) {
  const by = new Map();
  for (const a of state.animals) if (!a.crated) { const k = `${a.ex}:${a.sp}`; if (!by.has(k)) by.set(k, { sp: a.sp, ex: a.ex, all: [] }); by.get(k).all.push(Math.min(a.happy, a.health)); }
  return [...by.values()].map(g => ({ ...g, well: mean(g.all) }));
}
// What these animals add up to: each one's appeal by how well it's doing, the best of a kind first and each next one for less, so more of the same never doubles it.
export function appealOf(animals) {
  const A = PRESTIGE.appeal, by = new Map();
  for (const a of animals) by.set(a.sp, [...(by.get(a.sp) || []), between(Math.min(a.happy, a.health), A.well)]);
  return [...by].reduce((n, [sp, all]) => n + SPECIES[sp].appeal * all.sort((a, b) => b - a).reduce((m, w, k) => m + w * Math.pow(A.again, k), 0), 0);
}
// The last few days' visits, today included, added up.
function lately(state) {
  const sum = { visits: 0, stars: 0, grumbles: {} };
  for (const d of [...state.prestige.log, visits(state.opinion.today)]) {
    for (const k of ["visits", "stars"]) sum[k] += d[k] || 0;
    for (const [k, n] of Object.entries(d.grumbles || {})) { const what = k.split(" ")[0]; sum.grumbles[what] = (sum.grumbles[what] || 0) + n; }
  }
  return sum;
}
const visits = o => ({ visits: o.happy + o.fine + o.upset, stars: o.stars || 0, grumbles: { ...o.grumbles } });
// How guests have rated their visits lately, 0.5 to 5, or null before anyone has.
export const satisfaction = state => { const d = lately(state); return d.visits ? d.stars / d.visits : null; };

// Everything the board shows: { score, parts, appeal, satisfaction, species, exhibits, wrong: [{ text, icon }] }. Kept as derived.prestige, redone every hour.
export function rate(state, derived) {
  const P = PRESTIGE, at = reached(state), d = lately(state);
  const lived = state.exhibits.filter(e => animalsIn(state, e.id).length), shown = lived.filter(e => derived.ex.get(e.id).viewing.some(i => at.has(i)));
  const well = e => animalsIn(state, e.id).filter(a => a.health >= P.sickly && !a.cramped), open = shown.filter(e => well(e).length), all = open.flatMap(well);
  const appeal = appealOf(all), stars = d.visits ? d.stars / d.visits : null;
  const parts = { appeal: P.weights.appeal * Math.sqrt(clamp(appeal / P.appeal.full)), guests: stars === null ? 0 : P.weights.guests * between(stars, P.guests) };
  // What costs the most, worst first.
  const wrong = [];
  for (const g of groups(state)) if (g.well < P.unhappy) wrong.push({ cost: 5 * (1 - g.well / 100), icon: "sad", text: `${g.ex ? "Unhappy" : "Loose"} ${SPECIES[g.sp].name}.` });
  for (const [k, n] of Object.entries(d.grumbles)) if (d.visits && n / d.visits >= P.common) { const info = grumbleInfo(k); wrong.push({ cost: 4 * clamp(n / d.visits), icon: info.icon, text: info.text }); }
  for (const e of lived) if (e.protest) wrong.push({ cost: 6, icon: "alert", text: `Protest at ${e.name}.` });
  if (shown.length < lived.length) wrong.push({ cost: 4, icon: "path", text: "Animals guests can't see." });
  wrong.sort((a, b) => b.cost - a.cost);
  const text = new Set();
  return derived.prestige = { score: parts.appeal + parts.guests, parts, appeal, satisfaction: stars, species: new Set(all.map(a => a.sp)).size, exhibits: open.length, wrong: wrong.filter(w => !text.has(w.text) && text.add(w.text)).slice(0, 5) };
}
// The stars a score earns, in a park with this many exhibits to see: none without one.
export function starsFor(score, exhibits) {
  let got = 0;
  if (exhibits) for (const t of PRESTIGE.stars) if (score >= t.score) got = t.stars;
  return got;
}
export const nextStars = state => PRESTIGE.stars.find(t => t.stars > state.prestige.stars) || null;

// Stars go up as soon as they're earned.
export function prestigeUp(state, derived, bus) {
  const p = state.prestige, r = rate(state, derived), got = starsFor(r.score, r.exhibits);
  if (got <= p.stars) return;
  p.stars = got;
  if (got > p.best) {
    const open = Object.values(BUILDINGS).filter(d => d.stars > p.best && d.stars <= got).map(d => d.name);   // what they open
    const more = Object.keys(SPECIES).filter(sp => !SPECIES[sp].starter && !isFound(state, sp) && findStars(state, sp) > p.best && findStars(state, sp) <= got).length;   // and what drones can find now
    p.best = got; if (bus) bus.emit("notify", { text: `The park has ${got} ${got === 1 ? "star" : "stars"}.${open.length ? ` New to build: ${open.join(", ")}.` : ""}${more ? ` ${more} more ${more === 1 ? "animal" : "animals"} to discover.` : ""}` });
  }
}
export const prestigeHour = prestigeUp;   // looked at every hour
// They only go down overnight, and only once the score is well under. Runs before the day's tallies are cleared.
export function prestigeNight(state, derived, bus) {
  const p = state.prestige, r = rate(state, derived), keep = starsFor(r.score + PRESTIGE.slack, r.exhibits);
  if (keep < p.stars) { p.stars = keep; bus.emit("notify", { text: `The park is down to ${keep} ${keep === 1 ? "star" : "stars"}.`, urgent: true }); }
  p.log = [...p.log, visits(state.opinion.today)].slice(1 - PRESTIGE.days);
}
