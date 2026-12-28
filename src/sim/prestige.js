// Zoo prestige: how good a park this is, from 0 to 100, and the stars that makes. Apart from what guests think of their visit (opinions.js),
// which is one part of it. The numbers are PRESTIGE (config.js).
// state.prestige: { stars, best: the most it has ever had (what unlocks go by), today: this day's hourly samples, log: the days before it }.
import { PRESTIGE, GUESTS, S_PATH, DAY_MIN } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { animalsIn } from "./animals.js";
import { pathsBeside } from "./shops.js";
import { standsOf } from "./crowd.js";
import { placedDecor } from "./decor.js";
import { grumbleInfo } from "./opinions.js";
import { flood } from "./paths.js";
import { isFound, starsFor as findStars } from "./science.js";

const emptySamples = () => ({ hours: 0, welfare: 0, staffed: 0 });
export const newPrestige = () => ({ stars: 0, best: 0, today: emptySamples(), log: [] });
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

// ---- the five parts, 0 to 1 each ----
// Animals of one kind living together count as one group, so a big herd doesn't drown out a neglected pen.
function groups(state) {
  const by = new Map();
  for (const a of state.animals) if (!a.crated) { const k = `${a.ex}:${a.sp}`; if (!by.has(k)) by.set(k, { sp: a.sp, ex: a.ex, all: [] }); by.get(k).all.push(Math.min(a.happy, a.health)); }
  return [...by.values()].map(g => ({ ...g, well: mean(g.all) })).sort((a, b) => a.well - b.well);
}
function welfareNow(list) {
  const W = PRESTIGE.welfare, each = list.map(g => between(g.well, W.marks));
  return each.length ? (1 - W.worstShare) * mean(each) + W.worstShare * mean(each.slice(0, Math.ceil(each.length * W.worst))) : 0;
}
const lateJobs = state => { const now = state.day * DAY_MIN + state.clock; return state.jobs.filter(j => !j.by && now - (j.at ?? now) > PRESTIGE.staff.late).length; };
const staffedNow = (state, pens) => 1 - clamp(lateJobs(state) / (PRESTIGE.staff.spare + pens * PRESTIGE.staff.perPen));
// Plants and rocks someone put within sight of the guests' paths: the share of the path that has some, less for a park with only a few kinds.
function greenery(state, at) {
  const g = state.grid, L = PRESTIGE.looks, kinds = new Set(), seen = new Set(), near = [];
  const by = (i, kind) => { const x = i % g.w, y = (i / g.w) | 0; let any = false;
    for (let v = -L.near; v <= L.near; v++) for (let u = -L.near; u <= L.near; u++) { const j = (y + v) * g.w + x + u; if (x + u >= 0 && x + u < g.w && at.has(j)) { seen.add(j); any = true; } }
    if (any) kinds.add(kind); };
  for (let i = 0; i < g.decor.length; i++) { const d = g.decor[i] && placedDecor(g, i); if (d) near.push([i, d.type]); }
  for (const b of state.buildings) if (L.menus.includes(BUILDINGS[b.type].menu)) near.push([b.y * g.w + b.x, b.type]);
  for (const [i, kind] of near) by(i, kind);
  return { share: at.size ? clamp(seen.size / at.size / L.lined) : 0, variety: clamp(Math.sqrt(kinds.size / L.kinds)) };
}
// The last few days, today included, added up.
function lately(state) {
  const P = state.prestige, o = state.opinion.today, all = [...P.log, { ...P.today, ...visits(o), litter: state.litter || 0 }], sum = { hours: 0, welfare: 0, staffed: 0, visits: 0, stars: 0, litter: 0, grumbles: {} };
  for (const d of all) {
    for (const k of ["hours", "welfare", "staffed", "visits", "stars", "litter"]) sum[k] += d[k] || 0;
    for (const [k, n] of Object.entries(d.grumbles || {})) { const what = k.split(" ")[0]; sum.grumbles[what] = (sum.grumbles[what] || 0) + n; }
  }
  return sum;
}
const visits = o => ({ visits: o.happy + o.fine + o.upset, stars: o.stars || 0, grumbles: { ...o.grumbles } });
// How guests have rated their visits lately, 0.5 to 5, or null before anyone has.
export const satisfaction = state => { const d = lately(state); return d.visits ? d.stars / d.visits : null; };

// Everything the board shows: { score, parts, satisfaction, species, exhibits, wrong: [{ text, icon }] }. Kept as derived.prestige, redone every hour.
export function rate(state, derived) {
  const P = PRESTIGE, at = reached(state), d = lately(state), herd = groups(state);
  const lived = state.exhibits.filter(e => animalsIn(state, e.id).length), shown = lived.filter(e => derived.ex.get(e.id).viewing.some(i => at.has(i)));
  const well = e => animalsIn(state, e.id).filter(a => a.health >= P.sickly && !a.cramped), open = shown.filter(e => well(e).length), species = new Set(open.flatMap(e => well(e).map(a => a.sp))).size;
  const C = P.collection, unmet = P.needs.map(k => [k, d.visits ? clamp((d.grumbles[k] || 0) / d.visits) : 1]), met = d.visits ? clamp(mean(unmet.map(u => 1 - u[1])) / P.served) : 0;
  const view = lived.length ? shown.length / lived.length : 0, staffed = lived.length ? (d.hours ? d.staffed / d.hours : staffedNow(state, lived.length)) : 0;
  const stars = d.visits ? d.stars / d.visits : null, tidy = d.visits ? 1 - clamp(d.litter / d.visits / P.looks.litter) : 0, green = greenery(state, at), I = P.infrastructure;
  const share = {
    collection: C.species * clamp(species / C.fullSpecies) + (1 - C.species) * clamp(open.length / C.fullExhibits),
    welfare: herd.length ? (d.hours ? d.welfare / d.hours : welfareNow(herd)) : 0,
    guests: stars === null ? 0 : between(stars, P.guests),
    infrastructure: I.met * met + I.view * view + I.staff * staffed,
    looks: P.looks.tidy * tidy + (1 - P.looks.tidy) * green.share * green.variety,
  };
  const parts = Object.fromEntries(Object.entries(P.weights).map(([k, w]) => [k, w * clamp(share[k])]));
  // What costs the most, worst first.
  const wrong = [];
  for (const g of herd) if (g.well < P.unhappy) wrong.push({ cost: 5 * (1 - g.well / 100), icon: "sad", text: `${g.ex ? "Unhappy" : "Loose"} ${SPECIES[g.sp].name}.` });
  for (const [k, n] of Object.entries(d.grumbles)) if (d.visits && n / d.visits >= P.common) { const info = grumbleInfo(k); wrong.push({ cost: 4 * clamp(n / d.visits), icon: info.icon, text: info.text }); }
  for (const e of lived) if (e.protest) wrong.push({ cost: 6, icon: "alert", text: `Protest at ${e.name}.` });
  if (view < 1 && lived.length) wrong.push({ cost: 4, icon: "path", text: "Animals guests can't see." });
  if (lived.length && staffed < P.common * 5) wrong.push({ cost: 3, icon: "hammer", text: "Jobs left waiting." });
  if (lived.length && green.share < 0.5) wrong.push({ cost: 1.5, icon: "leaf", text: "Bare paths." }); else if (lived.length && green.variety < 0.6) wrong.push({ cost: 1, icon: "leaf", text: "The same few plants." });
  wrong.sort((a, b) => b.cost - a.cost);
  const text = new Set();
  return derived.prestige = { score: Object.values(parts).reduce((n, x) => n + x, 0), parts, satisfaction: stars, species, exhibits: open.length, wrong: wrong.filter(w => !text.has(w.text) && text.add(w.text)).slice(0, 5) };
}
// The stars a score, that many species and that many exhibits earn. All three have to be there, on every step on the way up.
export function starsFor(score, species, exhibits) {
  let got = 0;
  for (const t of PRESTIGE.stars) { if (score < t.score || species < t.species || exhibits < t.exhibits) break; got = t.stars; }
  return got;
}
export const nextStars = state => PRESTIGE.stars.find(t => t.stars > state.prestige.stars) || null;

// Stars go up as soon as they're earned.
export function prestigeUp(state, derived, bus) {
  const p = state.prestige, r = rate(state, derived), got = starsFor(r.score, r.species, r.exhibits);
  if (got <= p.stars) return;
  p.stars = got;
  if (got > p.best) {
    const open = Object.values(BUILDINGS).filter(d => d.stars > p.best && d.stars <= got).map(d => d.name);   // what they open
    const more = Object.keys(SPECIES).filter(sp => !SPECIES[sp].starter && !isFound(state, sp) && findStars(state, sp) > p.best && findStars(state, sp) <= got).length;   // and what drones can find now
    p.best = got; if (bus) bus.emit("notify", { text: `The park has ${got} ${got === 1 ? "star" : "stars"}.${open.length ? ` New to build: ${open.join(", ")}.` : ""}${more ? ` ${more} more ${more === 1 ? "animal" : "animals"} to discover.` : ""}` });
  }
}
export function prestigeHour(state, derived, bus) {
  const p = state.prestige, herd = groups(state);
  if (herd.length) { p.today.hours++; p.today.welfare += welfareNow(herd); p.today.staffed += staffedNow(state, state.exhibits.filter(e => animalsIn(state, e.id).length).length); }
  prestigeUp(state, derived, bus);
}
// They only go down overnight, and only once the score is well under. Runs before the day's tallies are cleared.
export function prestigeNight(state, derived, bus) {
  const p = state.prestige, r = rate(state, derived), keep = starsFor(r.score + PRESTIGE.slack, r.species, r.exhibits);
  if (keep < p.stars) { p.stars = keep; bus.emit("notify", { text: `The park is down to ${keep} ${keep === 1 ? "star" : "stars"}.`, urgent: true }); }
  p.log = [...p.log, { ...p.today, ...visits(state.opinion.today), litter: state.litter || 0 }].slice(1 - PRESTIGE.days);
  p.today = emptySamples();
}
