// Shops and restrooms: a few guests are served at a time (def.lanes) and the rest wait in a line that forms along the path.
// Each shop sells one thing at a price the player sets, for that shop or for every one of its kind (state.prices).
// A shop keeps b.line (guest ids, the next one first), b.desks (who is at each counter, 0 for nobody), b.till (what it made)
// and b.lost (who walked off today over the price or the line).
import { byId } from "./byid.js";
import { effect } from "./science.js";
import { hourOf } from "./day.js";
import { SHOPS, S_PATH, DAY_MIN, GUESTS, RIDES, LITTER } from "./config.js";
import { BUILDINGS, SPECIES, GRUMBLES } from "./data.js";
import { frontTiles } from "./grid.js";
import { flood } from "./paths.js";
import { tileOf } from "./movers.js";
import { rand } from "./rng.js";
import { amble, goTo, wayTo } from "./crowd.js";
import { warmth, pouring } from "./weather.js";
import { boarding, broken, rideWait } from "./rides.js";
import { braves, grimeOf, isShut, soil } from "./litter.js";
import { animalsIn } from "./animals.js";
import { buzzing, grumble, settled, mix, favorite, funOf } from "./opinions.js";

// Guest path tiles at a building's front (where guests queue or leave from). Staff paths don't count.
export function pathsBeside(state, b) {
  const g = state.grid;
  return frontTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot).filter(j => g.struct[j] === S_PATH);
}
const nowMin = state => state.day * DAY_MIN + state.clock;

// ---- prices ----
export const sells = def => !!def.lanes && def.sale > 0;
export const kindPrice = (state, type) => state.prices[type] || { sync: true, price: BUILDINGS[type].sale };
export const priceOf = (state, b) => { const k = kindPrice(state, b.type); return k.sync ? k.price : b.price ?? k.price; };
const clampPrice = p => Math.max(0, Math.min(SHOPS.most, Math.round(p)));
// One shop's price, or while its kind is synced everybody's.
export function setPrice(state, b, p) {
  const k = kindPrice(state, b.type);
  if (k.sync) state.prices[b.type] = { sync: true, price: clampPrice(p) }; else b.price = clampPrice(p);
}
// On: they all take this shop's price (b), or the kind's last one. Off: each keeps the one it has.
export function setSync(state, type, on, b) {
  const k = kindPrice(state, type), price = b ? priceOf(state, b) : k.price;
  if (!on) for (const x of state.buildings) if (x.type === type) x.price = priceOf(state, x);
  state.prices[type] = { sync: !!on, price };
}
// How much someone fancies what a shop sells right now: about 1, none at all 0. The weather, and whether it's for kids.
export function fancy(state, m, def, warm = warmth(state)) {
  if (def.rain && !pouring(state)) return 0;
  if (def.posh && m.id !== undefined && spender(m) < def.posh) return 0;
  const [a, b] = SHOPS.early, dawn = def.early ? def.early * Math.max(0, Math.min(1, (b - hourOf(state.clock)) / (b - a))) : 0;
  return Math.max(0, 1 + (def.warm || 0) * (warm - 0.5) * 2 + dawn) * ((m.kid ? def.kids : def.adults) ?? 1);
}
// How free they are with their money: times the usual price.
const spender = m => SHOPS.free[0] + (mix(m.id, 9) % 1000) / 1000 * (SHOPS.free[1] - SHOPS.free[0]);
// Fries go with burgers: a shop near one that sells what its own goes with does better.
export function pairs(state, b) {
  const goes = BUILDINGS[b.type].goes;
  return !!goes && state.buildings.some(x => goes.includes(x.type) && Math.hypot(x.x - b.x, x.y - b.y) <= SHOPS.near);
}
const drawn = (state, m, b) => fancy(state, m, BUILDINGS[b.type]) * (pairs(state, b) ? SHOPS.nearWorth : 1);
// What they're still eating or drinking, by the shop it's from: "" for nothing.
export const eating = (state, m) => (m.had && BUILDINGS[m.had.type].hand && m.had.until - nowMin(state) > SHOPS.had - GUESTS.eats ? m.had.type : "");
// Things they've bought and still have with them, or for an umbrella brought from home.
export const hasUmbrella = m => !!(m.own && m.own.umbrella) || mix(m.id, 17) % 1000 < GUESTS.brolly * 1000;
const hasOne = (m, def) => !!(def.keep && m.own && m.own[def.keep]);
const needs = (m, def) => m[def.serves] || 0;
// Would they have it at all? A slushie in the snow only if they're desperate.
const wouldHave = (state, m, def) => { const f = fancy(state, m, def); return f >= SHOPS.off || f > 0 && needs(m, def) >= SHOPS.desperate; };
// The most a guest would pay: some are freer with their money, the hungry pay more for food and anyone more for a souvenir of an animal
// they've just fallen for. Never under the usual price.
export function mostFor(state, m, def) {
  const keen = def.serves === "gift" ? (nowMin(state) - (m.loved ?? -1e9) < SHOPS.lovedFor ? SHOPS.lovedPays : 1) : (0.75 + needs(m, def) / 200) * Math.max(0.7, Math.min(1.4, fancy(state, m, def)));
  return def.sale * Math.max(1, spender(m) * keen);
}

// ---- where the line goes ----
// { desks, slots: [x, y] each, looks: the way to face in each slot, face: the way to the counter, aside: tiles to hang about on }.
// Along the front and on past the end of it, whichever way has more room, then away from the building. Lines keep clear of each other's
// places and of every counter, and those waiting for someone keep clear of the lines. Worked out for the whole park when the ground changes.
export function lineOf(state, derived, b) {
  if (!derived.lines) {
    const all = derived.lines = new Map(), shops = state.buildings.filter(x => BUILDINGS[x.type].lanes), taken = [];
    for (const x of shops) all.set(x.id, counters(state, x));
    for (const x of shops) { const L = all.get(x.id); if (L) for (const p of L.desks) taken.push([p, x.id]); }
    for (const x of shops) { const L = all.get(x.id); if (L) { queueUp(state, x, L, taken.filter(t => t[1] !== x.id).map(t => t[0])); for (const p of L.slots) taken.push([p, x.id]); } }
    for (const x of shops) { const L = all.get(x.id); if (L) L.aside = BUILDINGS[x.type].fun ? L.run : room(state, L, taken.map(t => t[0])); }   // at the rim, to look on
  }
  return derived.lines.get(b.id) || null;
}
const near = (list, p, d) => list.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < d);
function counters(state, b) {
  const g = state.grid, def = BUILDINGS[b.type], out = [[0, 1], [-1, 0], [0, -1], [1, 0]][(b.rot || 0) & 3], along = out[0] ? [0, 1] : [1, 0], fronts = pathsBeside(state, b);
  // The longest stretch of path along the front.
  let run = [], cur = [];
  for (const i of fronts.slice().sort((a, b) => a - b)) { const step = along[0] || g.w; cur = cur.length && i - cur[cur.length - 1] === step ? [...cur, i] : [i]; if (cur.length > run.length) run = cur; }
  if (!run.length) return null;
  const at = (i, a, o) => [i % g.w + 0.5 + along[0] * a + out[0] * o, Math.floor(i / g.w) + 0.5 + along[1] * a + out[1] * o];
  const mid = (run.length - 1) / 2, gap = Math.min(0.9, (run.length - 0.2) / def.lanes), half = gap * (def.lanes - 1) / 2;
  const desks = Array.from({ length: def.lanes }, (_, k) => at(run[0], mid - half + gap * k, -0.2));
  return { desks, run, at, mid, half, along, out, face: [-out[0], -out[1]] };
}
function queueUp(state, b, L, others) {
  const g = state.grid, { run, at, mid, half, along, out, desks } = L;
  const isPath = ([x, y]) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.struct[Math.floor(y) * g.w + Math.floor(x)] === S_PATH && !near(others, [x, y], SHOPS.apart);
  const trail = (from, dirs) => {
    const list = []; let p = from, d = 0;
    if (!isPath(p)) return list;
    list.push(p);
    while (list.length < SHOPS.line && d < dirs.length) {
      const next = [p[0] + dirs[d][0] * SHOPS.gap, p[1] + dirs[d][1] * SHOPS.gap];
      if (isPath(next) && !list.some(q => Math.hypot(q[0] - next[0], q[1] - next[1]) < SHOPS.gap * 0.9)) { list.push(next); p = next; } else d++;
    }
    return list;
  };
  const side = s => trail(at(run[0], mid + s * (half + 0.8), -0.1), [[along[0] * s, along[1] * s], out, [-along[0] * s, -along[1] * s]]);
  const slots = [side(1), side(-1), trail(at(run[0], mid, 0.8), [out, along, [-along[0], -along[1]]])].sort((a, b) => b.length - a.length)[0];
  L.slots = slots;
  L.looks = slots.map((p, k) => { const q = k ? slots[k - 1] : desks[0], dx = q[0] - p[0], dy = q[1] - p[1]; return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; });
}
// Path tiles nearby that no line runs through.
function room(state, L, taken) {
  const g = state.grid, dist = flood(g, L.run[Math.floor(L.mid)], "guest"), free = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] >= 2 && dist[i] <= SHOPS.hang && !near(taken, [i % g.w + 0.5, Math.floor(i / g.w) + 0.5], 1.5)) free.push(i);
  return free.length ? free : L.run;
}
// The shops whose fronts each path tile passes.
export function passing(state, derived) {
  if (derived.passing) return derived.passing;
  const by = derived.passing = new Map(), g = state.grid;
  for (const b of state.buildings) if (sells(BUILDINGS[b.type])) for (const i of pathsBeside(state, b)) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const j = i + y * g.w + x, all = by.get(j); if (!all) by.set(j, [b]); else if (!all.includes(b)) all.push(b); }
  return by;
}

// ---- going there ----
// How long someone joining now would wait, in minutes.
export const waitAt = b => { const d = BUILDINGS[b.type]; return d.ride ? rideWait(b) : Math.floor(((b.line || []).length + (b.desks || []).filter(Boolean).length) / d.lanes) * d.stay + (b.shut || 0); };
const patience = m => (SHOPS.patience[0] + (mix(m.id, 11) % 1000) / 1000 * (SHOPS.patience[1] - SHOPS.patience[0])) * (m.kid ? 0.8 : 1) * (m.use === "bladder" && m.bladder > 85 ? 1.6 : 1) * (m.use === "ride" ? SHOPS.rideWait : 1);
const shuns = (state, m, b) => !!m.shun && m.shun[b.id] > nowMin(state);
const shun = (state, m, b) => { m.shun = { ...m.shun, [b.id]: nowMin(state) + SHOPS.shun }; };
function huff(state, m, b, why) {
  const what = BUILDINGS[b.type].serves;
  if (GRUMBLES[what] && !(what === "gift" && !m.gift)) grumble(state, m, why === "price" ? "costly" : "line");   // over a need, not a balloon or a whim after a show
  shun(state, m, b);
  b.lost = b.lost || { price: 0, line: 0 }; b.lost[why]++;
}

// Which shop of these a party would go to for its buyers: near, a short line and a fair price. { b } or { why }: "none" (there isn't one),
// "far" (no way there), "later" (there is, but not now).
export function pickShop(state, party, buyers, serves, within = Infinity) {
  const g = state.grid, shops = state.buildings.filter(b => BUILDINGS[b.type].serves === serves), dist = shops.length && flood(g, tileOf(g, party[0]), "guest");
  let best = null, least = Infinity, reach = false; const swamped = [], foul = [];
  for (const b of shops) {
    const far = Math.min(...pathsBeside(state, b).map(i => dist[i] < 0 ? Infinity : dist[i])), def = BUILDINGS[b.type];
    if (far === Infinity) continue;
    reach = true;
    if (far > within || broken(b)) continue;
    const keen = buyers.filter(m => !shuns(state, m, b) && !hasOne(m, def) && wouldHave(state, m, def)), able = keen.filter(m => braves(m, b)); if (!able.length) { foul.push(...keen); continue; }
    const coming = state.guests.filter(m => m.plan === "use" && m.shop === b.id && m.buys && m.stage === "go").length, wait = waitAt(b) + coming / def.lanes * def.stay;
    if (able.every(m => wait > patience({ ...m, use: serves }))) { swamped.push([b, able]); continue; }   // one look at that line
    const c = far + LITTER.grime.shy[grimeOf(b)] + wait * SHOPS.waitWorth + (def.sale ? (priceOf(state, b) / def.sale - 1) * SHOPS.priceWorth : 0) + (100 - (def.fills ?? 100) - (party.length > 1 ? def.share || 0 : 0)) * SHOPS.fillWorth
      + able.reduce((n, m) => n - Math.min(2, drawn(state, m, b)) * SHOPS.fancyWorth + (m.had && m.had.type === b.type && m.had.until > nowMin(state) ? SHOPS.again : 0), 0) / able.length;
    if (c < least) { least = c; best = b; }
  }
  if (!best) for (const [b, able] of swamped) for (const m of able) huff(state, m, b, "line");
  if (!best) for (const m of foul) grumble(state, m, "grime");   // they took one look
  return best ? { b: best } : { why: !shops.length ? "none" : !reach ? "far" : "later" };
}
// Off to it: the buyers to the end of the line, the rest to hang about nearby.
export function visit(state, derived, party, buyers, b) {
  const L = lineOf(state, derived, b), use = BUILDINGS[b.type].serves; let first = null;
  for (const m of party) {
    m.plan = "use"; m.use = use; m.shop = b.id; m.buys = buyers.includes(m); m.t = 0; m.look = null; m.stage = "go"; m.waited = 0;
    if (m.buys) toTail(state, m, b, L); else { goTo(state, m, L.aside, first); first = first || m; }
  }
}
function toTail(state, m, b, L) {
  const g = state.grid, n = (b.line || []).length, p = n || (b.desks || []).every(Boolean) && L.slots.length ? L.slots[Math.min(n, L.slots.length - 1)] : L.desks[m.id % L.desks.length], to = p || L.desks[0];
  m.path = wayTo(state, m, [Math.floor(to[1]) * g.w + Math.floor(to[0])]) || []; m.spot = to;
}

// Drop anyone who has left from the lines. Once a tick, before the guests move.
export function tidyLines(state) {
  const by = new Map(state.guests.map(m => [m.id, m]));
  for (const b of state.buildings) if (b.line) {
    const here = (id, stage) => { const m = by.get(id); return !!m && m.plan === "use" && m.shop === b.id && m.stage === stage; };
    if (b.line.length) b.line = b.line.filter(id => here(id, "line"));
    b.desks = b.desks.map(id => id && here(id, "desk") ? id : 0);
  }
}
// One buyer's turn: up to the line, along it, at the counter, out of the way. True once they're done here.
export function buying(state, derived, crowd, m, speed, dt) {
  const b = byId(state.buildings, m.shop), L = b && lineOf(state, derived, b), def = b && BUILDINGS[b.type];
  if (!L) { m.plan = ""; m.path = []; m.t = 0; return false; }
  const there = amble(state, crowd, m, speed, dt); if (!m.plan) return false;
  if (broken(b) && (m.stage === "go" || m.stage === "line")) { b.line = b.line.filter(id => id !== m.id); shun(state, m, b); return aside(state, m, L); }   // it broke down: nothing to wait for
  if (m.stage === "go") {
    if (!there) return false;
    const tail = L.slots[Math.min(b.line.length, L.slots.length - 1)], spare = !b.line.length && boarding(b) && b.desks.includes(0);
    if (!spare && tail && Math.hypot(tail[0] - m.x, tail[1] - m.y) > 1.5 && (m.sought = (m.sought || 0) + 1) < 4) { toTail(state, m, b, L); return false; }   // it grew, or moved up
    m.sought = 0;
    if (sells(def) && priceOf(state, b) > mostFor(state, m, def)) { huff(state, m, b, "price"); return aside(state, m, L); }
    if (b.line.length >= Math.max(4, L.slots.length)) {   // no room to stand in it: try somewhere else
      if (state.buildings.some(x => x !== b && BUILDINGS[x.type].serves === def.serves && !shuns(state, m, x))) { shun(state, m, b); b.lost.line++; } else huff(state, m, b, "line");
      return aside(state, m, L);
    }
    b.line.push(m.id); m.stage = "line"; m.waited = 0;
  }
  if (m.stage === "line") {
    const k = b.line.indexOf(m.id), free = boarding(b) && !isShut(b) ? b.desks.indexOf(0) : -1;
    if (k < 0) { m.stage = "go"; return false; }
    if (k === 0 && free >= 0) { b.line.shift(); b.desks[free] = m.id; m.stage = "desk"; m.path = []; m.spot = L.desks[free]; m.look = L.face; m.rode = false; m.t = def.ride ? 2 * def.ride.climb : def.stay * (1 - effect(state, "serveCut")); return false; }
    const n = Math.min(k, L.slots.length - 1);
    if (n >= 0) { m.spot = L.slots[n]; m.look = L.looks[n]; }
    if ((m.waited += dt) > patience(m) && k >= def.lanes) {   // had enough, unless they're nearly there: and whoever they came with
      for (const x of state.guests) if (x === m || m.party && x.party === m.party && x.stage === "line" && x.shop === b.id && x.plan === "use") { huff(state, x, b, "line"); b.line = b.line.filter(id => id !== x.id); if (x !== m) aside(state, x, L); }
      return aside(state, m, L);
    }
    return false;
  }
  if (m.stage === "desk") {
    if (!there) return false;
    if (def.ride && !m.rode) { m.t = Math.max(def.ride.climb, m.t - dt); return false; }   // on it till it stops (rides.js)
    if ((m.t -= dt) > 0) return false;
    if (broken(b)) { m.fun = Math.max(0, m.fun - RIDES.stuck); shun(state, m, b); } else sell(state, derived, m, b, def);   // it stopped halfway round: no charge
    b.desks = b.desks.map(id => id === m.id ? 0 : id);
    return aside(state, m, L);
  }
  return there;   // out of the way
}
// Done here: straight on if they're alone, else out of the way until the others are too.
function aside(state, m, L) {
  m.stage = "done"; m.look = null;
  if (!m.party || !state.guests.some(x => x !== m && x.party === m.party && x.plan === "use")) return true;
  goTo(state, m, L.aside); return false;
}
// The pens with animals that can be seen from the top of a tower.
export function inSight(state, derived, b) {
  const g = state.grid, def = BUILDINGS[b.type], x = b.x + def.w / 2, y = b.y + def.h / 2;
  return state.exhibits.filter(e => animalsIn(state, e.id).length && (derived.ex.get(e.id)?.tiles || []).some(i => Math.hypot(i % g.w + 0.5 - x, Math.floor(i / g.w) + 0.5 - y) <= def.sees));
}
function sell(state, derived, m, b, def) {
  const net = sells(def) ? priceOf(state, b) - def.cost : def.sale - def.cost;
  if (m.use === "gift") { m.gift = false; m.buzz = undefined; } else if (m[m.use]) m[m.use] = Math.max(0, needs(m, def) - (def.fills ?? 100));
  for (const [k, n] of Object.entries(def.gives || {})) m[k] = Math.max(0, Math.min(100, (m[k] || 0) + n));
  if (def.share && m.party) for (const x of state.guests) if (x !== m && x.party === m.party) x[def.serves] = Math.max(0, needs(x, def) - def.share);
  if (def.keep) m.own = { ...m.own, [def.keep]: def.keep === "plush" ? (favorite(m) || {}).sp || state.animals.find(a => !a.crated)?.sp || Object.keys(SPECIES)[0] : 1 };
  if (def.fun) for (const x of state.guests) if (x === m) x.fun += def.fun[0]; else if (m.party && x.party === m.party) x.fun += def.fun[1];
  if (def.sees) { const [share, most] = GUESTS.tower; m.fun += Math.min(most, share * inSight(state, derived, b).reduce((n, e) => n + funOf(m.id, animalsIn(state, e.id)), 0)); }
  if (def.rests && m.party) for (const x of state.guests) if (x !== m && x.party === m.party && !x.kid) x.tired = Math.max(0, (x.tired || 0) - def.rests);
  if (sells(def) && !def.fun) m.had = { type: b.type, until: nowMin(state) + SHOPS.had };
  for (const k of [m.use, "line", "costly"]) settled(m, k);
  state.money += net; state.books.today.shops += net; b.uses.today++; b.till = b.till || { today: 0, last: 0 }; b.till.today += net;
  if (def.soils) soil(state, m, b);
  if (def.hand && m.use === "hunger") { m.litter = 71; m.rub = "hunger"; }   // a wrapper to get rid of
  else if (def.hand) m.cup = nowMin(state) + GUESTS.eats;   // a cup, once they've finished what's in it
}

// Walking by a shop: who fancies what it sells, though it isn't what they came for.
export function tempted(state, party, b) {
  const def = BUILDINGS[b.type];
  if (broken(b) || waitAt(b) > SHOPS.impulseWait) return [];
  const now = nowMin(state), over = def.treat ? SHOPS.treat : SHOPS.peckish;
  return party.filter(m => !shuns(state, m, b) && !hasOne(m, def) && !(m.had && m.had.until > now) && (def.serves === "gift" ? (m.gift || buzzing(state, m)) && m.fun > 0 : def.serves === "whim" || def.fun || needs(m, def) > over && wouldHave(state, m, def)) && rand(m) < SHOPS.impulse * (def.treat || 1) * drawn(state, m, b) && priceOf(state, b) <= mostFor(state, m, def));
}
