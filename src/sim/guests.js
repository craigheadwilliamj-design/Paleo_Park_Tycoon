// Guests: arrive at the entrance, pay, walk the paths to exhibits they haven't seen, watch, eat, and leave.
// The gates keep hours (HOURS.open): most come around midday, and at closing everyone heads home.
// Same utility idea as animals: a pressing need first, then the most appealing unseen exhibit, then home.
import { SPEED, GUESTS, HOURS, S_PATH, STAFF, CROWD } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { frontTiles } from "./grid.js";
import { route } from "./paths.js";
import { tileOf } from "./movers.js";
import { crowdMap, amble, goWatch, goTo, goStroll, fidget } from "./crowd.js";
import { animalsIn } from "./animals.js";
import { rand, range } from "./rng.js";
import { funOf, watched, grumble, settled, wentHome } from "./opinions.js";
import { gateRush, isOpen, minuteAt } from "./day.js";

// Guest path tiles at a building's front (where guests queue or leave from). Staff paths don't count.
export function pathsBeside(state, b) {
  const g = state.grid;
  return frontTiles(g, b.x, b.y, BUILDINGS[b.type], b.rot).filter(j => g.struct[j] === S_PATH);
}

// Can guests walk from the entrance to this building's front?
export function guestsReach(state, b) {
  const ent = state.buildings.find(x => x.type === "entrance"), front = pathsBeside(state, b);
  return !!ent && pathsBeside(state, ent).some(i => route(state.grid, i, front, "guest"));
}

// How much an exhibit draws guests right now: its animals' appeal, scaled by how happy they are and how well a tank shows them (a.view, water.js), more for those that have just been playing.
export function exhibitDraw(state, exId) {
  return animalsIn(state, exId).reduce((d, a) => d + SPECIES[a.sp].appeal * (0.4 + 0.6 * a.happy / 100) * (a.lively > 0 ? GUESTS.lively : 1) * (a.view ?? 1), 0);
}
export const parkDraw = (state, derived) =>
  state.exhibits.reduce((d, e) => d + (derived.ex.get(e.id)?.viewing.length ? exhibitDraw(state, e.id) : 0), 0);

function arrivals(state, derived, dt) {
  const ent = state.buildings.find(b => b.type === "entrance");
  if (!ent) return;
  const draw = parkDraw(state, derived);
  if (!draw) return;   // nothing to see, nobody comes
  const price = Math.max(0.2, 1.4 - state.ticket / (GUESTS.ticket * 2.5));
  const rate = GUESTS.baseRate * (0.3 + state.rating / 4) * Math.min(2.5, 0.15 + draw / 25) * price;
  state.arrivalAcc = (state.arrivalAcc || 0) + rate * gateRush(state.clock) * dt;
  while (state.arrivalAcc >= 1) {
    state.arrivalAcc -= 1;
    const spots = pathsBeside(state, ent);
    if (!spots.length) return;
    const id = state.nextId++, at = spots[Math.floor(rand(state) * spots.length)];
    const gst = { id, seed: Math.imul(id, 2654435761), x: 0, y: 0, face: 1, fx: 0, fy: 0, path: [], plan: "arrive", t: 0, fun: 0, hunger: range(state, 0, 40),
                  bladder: range(state, 0, 30), tired: 0, litter: 0, gift: rand(state) < GUESTS.giftChance, seen: [], saw: [], miss: [], until: Math.min(state.clock + range(state, ...GUESTS.stay), minuteAt(HOURS.open[1]) - GUESTS.wrapUp), at: 0 };
    gst.x = at % state.grid.w + range(gst, 0.15, 0.85); gst.y = Math.floor(at / state.grid.w) + range(gst, 0.15, 0.85);
    state.guests.push(gst);
    state.money += state.ticket; state.books.today.tickets += state.ticket;
  }
}

function decide(state, derived, gst) {
  // A pressing need first, the worst one that has a stand it can reach. A souvenir is a want, not a need: only after seeing something.
  const open = isOpen(state), wants = !open ? [] : [["hunger", gst.hunger], ["bladder", gst.bladder], ["tired", gst.tired], ["litter", gst.litter], ["gift", gst.gift && gst.fun > 0 ? 71 : 0]].filter(w => w[1] > 70).sort((a, b) => b[1] - a[1]);
  for (const [serves] of wants) {
    const stands = state.buildings.filter(b => BUILDINGS[b.type].serves === serves);
    if (stands.length && goTo(state, gst, stands.flatMap(b => pathsBeside(state, b)))) { gst.plan = "use"; gst.use = serves; gst.t = Object.values(BUILDINGS).find(d => d.serves === serves).stay ?? 4; return; }
    grumble(state, gst, serves, stands.length > 0);
    if (serves === "gift") gst.gift = false;   // no stand to reach: stop wanting one
    if (serves === "litter") { gst.litter = 0; state.litter = (state.litter || 0) + 1; }   // no bin to reach: it goes on the path
  }
  if (open && state.clock < gst.until) {
    const options = state.exhibits.filter(e => !gst.seen.includes(e.id) && derived.ex.get(e.id)?.viewing.length && exhibitDraw(state, e.id) > 0)
      .map(e => [e, funOf(gst.id, animalsIn(state, e.id)) * (0.6 + rand(state) * 0.8)]).sort((a, b) => b[1] - a[1]);
    let packed = false;
    for (const [e] of options) {
      const way = goWatch(state, derived, gst, e.id, (gst.tries || 0) >= CROWD.tries);
      if (way === "ok") { gst.plan = "watch"; gst.at = e.id; gst.t = range(state, ...GUESTS.watchMin); gst.tries = 0; gst.stayed = false; return; }
      if (way === "full") packed = true; else gst.seen.push(e.id);   // can't get there: don't keep trying
    }
    if (packed) {   // no room anywhere they'd like to be: come back in a bit
      gst.tries = (gst.tries || 0) + 1;
      if (goStroll(state, gst)) { gst.plan = "stroll"; gst.t = range(gst, 2, 6); return; }
      gst.tries = CROWD.tries; gst.plan = "stroll"; gst.t = 2; return;
    }
  }
  goHome(state, gst);
}
function goHome(state, gst) {
  const ent = state.buildings.find(b => b.type === "entrance");
  if (!ent || !goTo(state, gst, pathsBeside(state, ent))) { gst.path = []; gst.spot = null; }
  gst.plan = "leave"; gst.t = 0;
}

export function guestTick(state, derived, bus, dt) {
  arrivals(state, derived, dt);
  const g = state.grid, gone = [], crowd = crowdMap(state);
  const loose = state.animals.filter(a => a.escaped && SPECIES[a.sp].danger >= 3);
  for (const gst of state.guests) {
    if (!gst.panic && loose.some(a => Math.hypot(a.x - gst.x, a.y - gst.y) < STAFF.panicTiles)) {
      gst.panic = true; gst.until = 0; gst.t = 0;
      goHome(state, gst);
    }
    gst.hunger = Math.min(100, gst.hunger + dt * 100 / 300);
    gst.bladder = Math.min(100, (gst.bladder || 0) + dt * 100 / 360);
    gst.tired = Math.min(100, (gst.tired || 0) + dt * 100 / GUESTS.tiredMin);
    if (!gst.plan) gst.spot = null;   // about to think again: wherever they were off to doesn't matter
    if (!amble(state, crowd, gst, SPEED.guest, dt)) continue;
    if (gst.plan === "watch") fidget(state, derived, gst, animalsIn(state, gst.at), dt);
    if ((gst.t -= dt) > 0) continue;
    if (gst.plan === "watch") {
      const here = animalsIn(state, gst.at);
      if (!gst.stayed && here.some(a => a.lively > 0)) { gst.stayed = true; gst.t = CROWD.linger; continue; }   // too good to walk away from yet
      gst.fun += funOf(gst.id, here); gst.seen.push(gst.at); watched(state, gst, gst.at, here);
    } else if (gst.plan === "use") {
      const def = Object.values(BUILDINGS).find(d => d.serves === gst.use), net = def.sale - def.cost;
      if (gst.use === "gift") gst.gift = false; else gst[gst.use] = 0;
      settled(gst, gst.use);
      state.money += net; state.books.today.shops += net;
      const at = tileOf(g, gst), b = state.buildings.find(b => BUILDINGS[b.type] === def && pathsBeside(state, b).includes(at));
      if (b) b.uses.today++;
      if (gst.use === "hunger") gst.litter = 71;   // a wrapper to get rid of
    } else if (gst.plan === "leave") { gone.push(gst); continue; }
    decide(state, derived, gst);
  }
  for (const gst of gone) leave(state, gst);
}

// A guest going home rates the visit (opinions.js).
function leave(state, gst) {
  const stars = wentHome(state, gst);
  state.rating = state.rating * 0.97 + stars * 0.03;
  state.books.today.visitors++;
  state.guests = state.guests.filter(x => x !== gst);
}
