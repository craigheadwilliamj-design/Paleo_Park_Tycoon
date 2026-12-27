// What the food sheds hold: one space shared by every food, filled by the nightly delivery. No DOM.
import { FOOD } from "./config.js";
import { BUILDINGS, FOOD_TYPES, SPECIES } from "./data.js";
import { bldSize } from "./grid.js";
import { effect } from "./science.js";
import { charge } from "./money.js";

export const shedsOf = state => state.buildings.filter(b => b.type === "shed");
export const shedRoom = state => Math.round(FOOD.shedRoom * (1 + effect(state, "shedRoom")));
export const heldIn = shed => FOOD_TYPES.reduce((n, t) => n + (shed.stock[t] || 0), 0);
export const newStock = () => ({ stock: Object.fromEntries(FOOD_TYPES.map(t => [t, FOOD.firstDelivery])), took: {} });

export function takeOut(shed, type, n) { shed.stock[type] -= n; shed.took[type] = (shed.took[type] || 0) + n; }

// Food nobody used goes back to the nearest sheds with room. With every shed full, the rest is thrown out.
export function putBack(state, x, y, type, n) {
  const far = b => { const [w, h] = bldSize(BUILDINGS[b.type], b.rot); return Math.hypot(b.x + w / 2 - x, b.y + h / 2 - y); };
  for (const b of shedsOf(state).sort((p, q) => far(p) - far(q))) {
    const fits = Math.min(n, Math.max(0, shedRoom(state) - heldIn(b)));
    b.stock[type] = (b.stock[type] || 0) + fits; b.took[type] = Math.max(0, (b.took[type] || 0) - fits); n -= fits;
    if (n <= 0) return;
  }
}

// How much of each line to buy when the budget (space or money) may not cover it all: every food is brought up to the
// same share of its goal, so none is skipped. cost(line) is what a unit takes out of the budget.
function shareOut(lines, budget, cost = () => 1) {
  const upTo = f => lines.map(l => Math.max(0, Math.min(l.goal, f * l.goal) - l.have));
  const total = buys => buys.reduce((n, k, i) => n + k * cost(lines[i]), 0);
  let lo = 0, hi = 1;
  if (total(upTo(1)) <= budget) lo = 1;
  else for (let i = 0; i < 40; i++) { const f = (lo + hi) / 2; if (total(upTo(f)) <= budget) lo = f; else hi = f; }
  return upTo(lo).map(k => Math.floor(k + 1e-6));
}

// The nightly delivery. Each food's order covers FOOD.order days of what was eaten or what the animals need, whichever is
// more (ordering by meals alone starves a park that ran short), and goes to the sheds by what keepers took from each today.
// What doesn't fit in one shed goes to another with room, and food past its goal makes way when the space is needed.
// Returns what it cost, and whether money cut it short.
export function deliver(state, eaten) {
  const sheds = shedsOf(state), room = shedRoom(state), needs = {};
  for (const a of state.animals) if (a.ex && !a.crated) { const { foodType: t, food } = SPECIES[a.sp]; needs[t] = (needs[t] || 0) + food; }
  const total = t => sheds.reduce((n, b) => n + (b.took[t] || 0), 0);
  const share = (b, t) => total(t) > 0 ? FOOD.even / sheds.length + (1 - FOOD.even) * (b.took[t] || 0) / total(t) : 1 / sheds.length;
  const loads = sheds.map(shed => ({ shed, lines: FOOD_TYPES.map(t => ({ t, have: shed.stock[t] || 0, buy: 0,
    goal: Math.ceil(Math.max(eaten[t] || 0, needs[t] || 0) * FOOD.order * share(shed, t)) + FOOD.spare })) }));
  const free = l => Math.max(0, room - l.lines.reduce((n, x) => n + Math.min(x.have, x.goal) + x.buy, 0));
  for (const l of loads) { const buys = shareOut(l.lines, free(l)); l.lines.forEach((x, i) => { x.buy = buys[i]; }); }

  // What didn't fit, to the other sheds.
  const lineOf = (l, t) => l.lines.find(x => x.t === t), short = FOOD_TYPES.map(t => loads.reduce((n, l) => { const x = lineOf(l, t); return n + Math.max(0, x.goal - x.have - x.buy); }, 0));
  const over = short.reduce((n, k) => n + k, 0), spare = loads.reduce((n, l) => n + free(l), 0), part = over ? Math.min(1, spare / over) : 0;
  FOOD_TYPES.forEach((t, i) => {
    let left = Math.floor(short[i] * part);
    for (const l of [...loads].sort((p, q) => free(q) - free(p))) {
      const x = lineOf(l, t), n = Math.min(left, Math.floor(free(l))), there = Math.min(n, Math.max(0, Math.floor(x.have - x.goal)));
      x.goal += n; x.buy += n - there; left -= n;   // some of it may be on the shelves already
    }
  });

  // What the park can pay for.
  const order = FOOD_TYPES.map(t => { const xs = loads.map(l => lineOf(l, t)), have = xs.reduce((n, x) => n + x.have, 0), buy = xs.reduce((n, x) => n + x.buy, 0); return { t, have, buy, goal: have + buy }; });
  const paid = shareOut(order, state.sandbox ? Infinity : Math.max(0, state.money), l => FOOD.price[l.t]);
  let cost = 0, cut = false;
  order.forEach((o, i) => {
    if (paid[i] >= o.buy) return;
    cut = true;
    for (const l of loads) { const x = lineOf(l, o.t); x.buy = Math.floor(x.buy * paid[i] / o.buy); }
  });

  for (const { shed, lines } of loads) {
    let out = lines.reduce((n, x) => n + x.have + x.buy, 0) - room;
    for (const x of lines) {
      const gone = Math.max(0, Math.min(out, x.have - x.goal)); out -= gone;
      shed.stock[x.t] = x.have + x.buy - gone; cost += x.buy * FOOD.price[x.t];
    }
    shed.took = {};
  }
  charge(state, cost);
  return { cost, cut };
}
