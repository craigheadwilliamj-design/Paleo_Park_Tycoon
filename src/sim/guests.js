// Guests: arrive at the entrance, pay, walk the paths to exhibits they haven't seen, watch, eat, and leave.
// The gates keep hours (HOURS.open): most come around midday, and at closing everyone heads home.
// Same utility idea as animals: a pressing need first, then the most appealing unseen exhibit, then home.
import { seen, hidden } from "./dens.js";
import { SPEED, SHORE, SIGNS, GUESTS, HOURS, CROWD, SHOPS, SHOW, DAY_MIN, S_PATH } from "./config.js";
import { SPECIES, BUILDINGS, GRUMBLES } from "./data.js";
import { benches, freeSeats, benchOf } from "./seats.js";
import { ridesTick } from "./rides.js";
import { pathsBeside, visit, pickShop, buying, tidyLines, passing, tempted, hasUmbrella, eating } from "./shops.js";
import { route } from "./paths.js";
import { tileOf } from "./movers.js";
import { neighbours } from "./grid.js";
import { crowdMap, amble, goWatch, goTo, goStroll, fidget, picket } from "./crowd.js";
import { animalsIn } from "./animals.js";
import { isHiding } from "./shore.js";
import { panicFrom } from "./hunts.js";
import { rand, range } from "./rng.js";
import { blankGuest, newParty, parties, keepPace } from "./parties.js";
import { diverFor } from "./shows.js";
import { comfort } from "./prestige.js";
import { outraged, stillOn, wordOfMouth } from "./protests.js";
import { buzzing, fairTicket, funOf, watched, grumble, settled, wentHome, mix } from "./opinions.js";
import { guestStudies } from "./science.js";
import { readBoard, wayfinding, signFor, readingSpots, facing } from "./signs.js";
import { warmth, pouring } from "./weather.js";
import { binsNear, binIt, dropLitter, minding, slob } from "./litter.js";
import { gateRush, isOpen, minuteAt } from "./day.js";

export { pathsBeside };
// Where the gate lets people out into the park: straight ahead of the way through it, or anywhere along its front if there's no path there.
function gateSpots(state, ent) {
  const [from, n] = BUILDINGS[ent.type].gate, all = pathsBeside(state, ent), ahead = all.filter(i => { const k = i % state.grid.w - ent.x - from; return k >= 0 && k < n; });
  return ahead.length ? ahead : all;
}
// Through the gate, in or out: m.gate is { x, y: where to, out }. True once they're there.
function through(m, dt) {
  const dx = m.gate.x - m.x, dy = m.gate.y - m.y, d = Math.hypot(dx, dy), s = SPEED.guest * dt;
  m.going = true; m.fx = 0; m.fy = Math.sign(dy) || -1;
  if (d > s) { m.x += dx / d * s; m.y += dy / d * s; return false; }
  m.x = m.gate.x; m.y = m.gate.y; m.going = false; return true;
}
// Can guests walk from the entrance to this building's front?
export function guestsReach(state, b) {
  const ent = state.buildings.find(x => x.type === "entrance"), front = pathsBeside(state, b);
  return !!ent && pathsBeside(state, ent).some(i => route(state.grid, i, front, "guest"));
}

// How much an exhibit draws guests right now: its animals' appeal, scaled by how happy they are and how well a tank shows them (seen, dens.js: not at all in a shelter), more for those that have just been playing.
export function exhibitDraw(state, exId) {
  return animalsIn(state, exId).reduce((d, a) => d + SPECIES[a.sp].appeal * (0.4 + 0.6 * a.happy / 100) * (a.lively > 0 ? GUESTS.lively : 1) * seen(a), 0);
}
export const parkDraw = (state, derived) =>
  state.exhibits.reduce((d, e) => d + (derived.ex.get(e.id)?.viewing.length ? exhibitDraw(state, e.id) : 0), 0);

// How the ticket price moves the crowd: 1 at what the park is worth to them, a little more for a bargain, none at GUESTS.dear times it. The gate takes
// the most at the fair price.
export const ticketPull = state => Math.max(0, Math.min(GUESTS.bargain, (GUESTS.dear - state.ticket / fairTicket(state)) / (GUESTS.dear - 1)));

function arrivals(state, derived, dt) {
  const ent = state.buildings.find(b => b.type === "entrance");
  if (!ent) return;
  const draw = parkDraw(state, derived);
  if (!draw) return;   // nothing to see, nobody comes
  const [none, each] = GUESTS.fame, P = GUESTS.pull;
  const rate = GUESTS.baseRate * (none + each * state.prestige.stars) * (P.least + P.most * draw / (draw + P.half)) * ticketPull(state) * wordOfMouth(state);
  state.arrivalAcc = (state.arrivalAcc || 0) + rate * gateRush(state.clock) * dt;
  for (;;) {
    const party = state.nextParty = state.nextParty || newParty(state);   // they wait outside until they're all there
    if (state.arrivalAcc < party.length) return;
    state.arrivalAcc -= party.length; state.nextParty = null;
    const spots = gateSpots(state, ent);
    if (!spots.length) return;
    const at = spots[Math.floor(rand(state) * spots.length)], until = Math.min(state.clock + range(state, ...GUESTS.stay), minuteAt(HOURS.open[1]) - GUESTS.wrapUp), lead = state.nextId;
    for (const kid of party) {
      const id = state.nextId++;
      const gst = Object.assign(blankGuest(), { id, party: party.length > 1 ? lead : 0, kid, seed: Math.imul(id, 2654435761), x: 0, y: 0, face: 1, fx: 0, fy: 0, path: [], plan: "arrive", t: 0, fun: 0, hunger: range(state, 0, 40), thirst: 0,
                    bladder: range(state, 0, 30), tired: 0, litter: 0, gift: rand(state) < GUESTS.giftChance, seen: [], saw: [], miss: [], until, at: 0 });
      gst.x = at % state.grid.w + range(gst, 0.15, 0.85); gst.y = Math.floor(at / state.grid.w) + range(gst, 0.15, 0.85);
      gst.thirst = range(gst, 0, 30);
      const [from, n] = BUILDINGS[ent.type].gate, street = ent.y + BUILDINGS[ent.type].h - 0.05;
      gst.gate = { x: gst.x, y: gst.y, out: false }; gst.x = ent.x + from + range(gst, 0.4, n - 0.4); gst.y = street;   // in off the street
      state.guests.push(gst);
      state.money += state.ticket; state.books.today.tickets += state.ticket;
    }
  }
}

// Attractions with `keen`, by what they serve: once a visit each.
const GOES = Object.values(BUILDINGS).filter(d => d.keen);
const goes = (gst, d, k) => gst.saw.length && !(gst.own && gst.own[d.keep]) && mix(gst.id, 73 + k) % 1000 < d.keen[gst.kid ? 0 : 1] * 1000 ? 71 : 0;
const smitten = gst => gst.saw.length > 0 && gst.saw[gst.saw.length - 1].how === "heart";
// How much a guest wants what a stand serves. A souvenir is a want, not a need: right after an animal they loved, or on the way home.
const wanting = (gst, serves, home) => GOES.some(d => d.serves === serves) ? goes(gst, GOES.find(d => d.serves === serves), GOES.findIndex(d => d.serves === serves)) : serves === "gift" ? (gst.gift && gst.fun > 0 && (home || smitten(gst)) ? 71 : 0) : serves === "dig" ? (gst.kid && gst.saw.length && !(gst.own && gst.own.fossil) ? 71 : 0) : serves === "ride" ? (gst.saw.length && !(gst.own && gst.own.rode) && (gst.kid || mix(gst.id, 71) % 1000 < GUESTS.rider * 1000) ? 71 : 0) : gst[serves] || 0;
// Send the whole party: the first one picks, the rest go along. send(m, by): off they go, "ok" (or true) if they can.
function together(party, plan, send) {
  const lead = party[0], first = send(lead);
  if (first !== true && first !== "ok") return first;
  for (const m of party) {
    if (m !== lead) { const way = send(m, lead); if (way !== true && way !== "ok") { m.path = []; m.spot = null; } }
    Object.assign(m, plan(m));
  }
  return "ok";
}
// What a party does next.
function decide(state, derived, party) {
  const open = isOpen(state), pen = party[0].outrage;
  if (pen) { for (const m of party) m.outrage = 0; if (open && outraged(state, derived, party, pen)) return; }
  for (const m of party) m.spot = null;
  if (open && errand(state, derived, party, ["hunger", "thirst", "bladder", "tired", "litter", "wet", "gift", "dig", "ride", ...GOES.map(d => d.serves)])) return;
  const lead = party[0], P = GUESTS.perch;
  if (open && (lead.tired || 0) > P.tired && benches(state, lead, 1, P.near).length && rand(lead) < P.odds && rest(state, party, Object.values(BUILDINGS).find(d => d.seats).stay, P.tired, P.near)) return;   // a free seat close by: why not
  if (open && state.clock < Math.max(...party.map(m => m.until))) {
    const options = state.exhibits.filter(e => party.every(m => !m.seen.includes(e.id)) && derived.ex.get(e.id)?.viewing.length && exhibitDraw(state, e.id) > 0)
      .map(e => { const here = animalsIn(state, e.id); return [e, party.reduce((n, m) => n + funOf(m.id, here), 0) * (0.6 + rand(state) * 0.8)]; }).sort((a, b) => b[1] - a[1]);
    let packed = false;
    for (const [e] of options) {
      const t = range(state, ...GUESTS.watchMin);
      const way = together(party, () => ({ plan: "watch", at: e.id, t, tries: 0, stayed: false }), (m, by) => goWatch(state, derived, m, e.id, by || (lead.tries || 0) >= CROWD.tries, by));
      if (way === "ok") return;
      if (way === "full") packed = true; else for (const m of party) m.seen.push(e.id);   // can't get there: don't keep trying
    }
    if (packed && (lead.tries || 0) + 1 >= CROWD.tries) for (const m of party) { m.crush = Math.max(m.crush || 0, 1.01); grumble(state, m, "crowd"); }
    if (packed) {   // no room anywhere they'd like to be: come back in a bit
      const tries = (lead.tries || 0) + 1;
      if (goStroll(state, lead)) {
        const end = [Math.floor(lead.spot[1]) * state.grid.w + Math.floor(lead.spot[0])];
        for (const m of party) { if (m !== lead) goTo(state, m, end, lead); m.plan = "stroll"; m.t = range(m, 2, 6); }
        lead.tries = tries;
      } else for (const m of party) { m.plan = "stroll"; m.t = 2; m.tries = CROWD.tries; }
      return;
    }
  }
  if (open && errand(state, derived, party, ["gift"], true)) return;   // something to take home
  for (const m of party) goHome(state, m, m !== lead && lead);
}
// Off to a stand if any of the party needs one: the worst need of anyone's first. True if they're on their way.
function errand(state, derived, party, kinds, home = false) {
  if (!home && party.some(m => buzzing(state, m))) {   // straight from a show: only a stand that's close by
    const buyers = party.filter(m => buzzing(state, m)), { b } = pickShop(state, party, buyers, "gift", SHOW.shop);
    if (b && !kinds.some(k => k !== "gift" && party.some(m => wanting(m, k, home) > 85))) { visit(state, derived, party, buyers, b); return true; }
  }
  const wants = kinds.map(k => [k, Math.max(...party.map(m => wanting(m, k, home)))]).filter(w => w[1] > 70).sort((a, b) => b[1] - a[1]);
  for (const [serves] of wants) {
    const stands = state.buildings.filter(b => BUILDINGS[b.type].serves === serves), def = Object.values(BUILDINGS).find(d => d.serves === serves);
    const there = stands.length > 0;
    if (def.lanes) {
      const buyers = party.filter(m => wanting(m, serves, home) > (GUESTS.also[serves] ?? 70)), { b, why } = pickShop(state, party, buyers, serves, def.sees ? Infinity : def.fun ? SHOPS.digWalk : serves === "gift" && !home ? SHOPS.loveWalk : Infinity);
      if (b) { visit(state, derived, party, buyers, b); return true; }
      if (!GRUMBLES[serves]) continue;   // nobody expects to find one
      if (why === "later" || serves === "gift" && !home) continue;
    } else if (def.seats) {
      if (rest(state, party, def.stay)) return true;
      if (stands.some(b => pathsBeside(state, b).length)) {   // all taken: walk on, till their feet give out
        for (const m of party) if ((m.tired || 0) > 95) grumble(state, m, serves);
        continue;
      }
    } else {
      for (const m of party) if (wanting(m, serves) > 70 && slob(m)) dropLitter(state, derived, m);
      if (!party.some(m => wanting(m, serves) > 70)) continue;
      const fronts = binsNear(state, tileOf(state.grid, party[0])).flatMap(b => pathsBeside(state, b));
      if (fronts.length && together(party, m => { const buys = wanting(m, serves) > (GUESTS.also[serves] ?? 70); return { plan: "use", use: serves, shop: 0, buys, look: null, t: buys ? def.stay ?? 4 : 0 }; }, (m, by) => goTo(state, m, fronts, by)) === "ok") return true;
    }
    for (const m of party) if (wanting(m, serves, home) > 70) {
      grumble(state, m, serves, there);
      if (serves === "gift") m.gift = false;   // no stand to reach: stop wanting one
      if (serves === "litter") dropLitter(state, derived, m);   // no bin close by: it goes on the path
    }
  }
  return false;
}
// Off to a bench: the most tired get the seats, the rest of the party stands by. True if there was one to go to.
function rest(state, party, stay, over = GUESTS.also.tired, near = Infinity) {
  const tired = party.filter(m => (m.tired || 0) > over).sort((a, b) => b.tired - a.tired || a.id - b.id);
  for (const b of benches(state, party[0], tired.length, near).slice(0, 4)) {
    const fronts = pathsBeside(state, b), free = freeSeats(state, b), aside = fronts.flatMap(i => neighbours(state.grid, i)).filter(i => !fronts.includes(i) && state.grid.struct[i] === S_PATH), got = new Map(tired.slice(0, free.length).map((m, k) => [m, free[k]]));
    const plan = m => ({ plan: "use", use: "tired", shop: 0, buys: got.has(m), look: null, t: got.has(m) ? stay : 0, sit: got.has(m) ? { b: b.id, k: got.get(m), at: 0 } : null });
    if (together(party, plan, (m, by) => goTo(state, m, got.has(m) || !aside.length ? fronts : aside, by)) === "ok") return true;   // out of the way of whoever's sitting
  }
  return false;
}
// At the gate: out through it to the street. False if they never got to it.
function outBy(state, m) {
  const ent = state.buildings.find(b => b.type === "entrance"); if (!ent || !pathsBeside(state, ent).includes(tileOf(state.grid, m))) return false;
  const def = BUILDINGS[ent.type], [from, n] = def.gate, x0 = ent.x + from;
  m.gate = { x: Math.max(x0 + 0.4, Math.min(x0 + n - 0.4, m.x)), y: ent.y + def.h - 0.05, out: true }; return true;
}
function goHome(state, gst, by) {
  const ent = state.buildings.find(b => b.type === "entrance");
  if (!ent || !goTo(state, gst, gateSpots(state, ent), by)) { gst.path = []; gst.spot = null; }
  gst.plan = "leave"; gst.t = 0;
}

export function guestTick(state, derived, bus, dt) {
  arrivals(state, derived, dt);
  const gone = [], crowd = crowdMap(state), [cold, hot] = GUESTS.thirstHeat, dry = dt * 100 / GUESTS.thirst * (cold + (hot - cold) * warmth(state));
  const rain = pouring(state);
  if (state.spills.length) state.spills = state.spills.filter(p => state.day * DAY_MIN + state.clock - p.at < GUESTS.melts * (rain ? 0.2 : 1));
  tidyLines(state); ridesTick(state, bus, dt);
  const loose = state.animals.filter(a => a.escaped && SPECIES[a.sp].danger >= 3).map(a => [a, isHiding(state, a) ? SHORE.unseen : panicFrom(a)]);
  for (const party of parties(state)) {
    if (party.some(m => !m.panic) && (party.some(m => m.fright) || loose.some(([a, near]) => party.some(m => Math.hypot(a.x - m.x, a.y - m.y) < near))))
      for (const m of party) { m.panic = true; m.until = 0; goHome(state, m); }   // nobody gets left behind
    if (party[0].plan !== "protest") for (const m of party) {   // protesters brought sandwiches
      m.hunger = Math.min(100, m.hunger + dt * 100 / 300);
      m.thirst = Math.min(100, (m.thirst || 0) + dry);
      m.bladder = Math.min(100, (m.bladder || 0) + dt * 100 / 360 * (m.kid ? GUESTS.kidBladder : 1));
      m.wet = rain && !hasUmbrella(m) ? Math.min(100, (m.wet || 0) + dt * rain * 100 / GUESTS.soak) : Math.max(0, (m.wet || 0) - dt * 100 / GUESTS.dryOff);
      if (m.cup && state.day * DAY_MIN + state.clock >= m.cup) { m.cup = 0; m.litter = 71; m.rub = "thirst"; }
      minding(state, m, dt);
      m.tired = Math.min(100, (m.tired || 0) + dt * 100 / GUESTS.tiredMin * wayfinding(state, derived, m));
    }
    // One of them has to think again: so do the rest, once they've counted what they were just looking at.
    if (party.some(m => !m.plan) && !party.some(m => m.gate)) {
      for (const m of party) if (m.plan === "watch" && !m.path.length && !m.going) looked(state, derived, m);
      decide(state, derived, party);
    }
    glance(state, derived, party);
    keepPace(party);
    for (const m of party) {
      if (m.gate) { if (through(m, dt)) { if (m.gate.out) gone.push(m); m.gate = null; } continue; }
      if (m.plan === "wait" || !doing(state, derived, crowd, m, dt)) continue;
      if (m.plan !== "leave") m.plan = "wait"; else if (!outBy(state, m)) gone.push(m);
    }
    if (party.every(m => m.plan === "wait")) decide(state, derived, party);
  }
  for (const gst of gone) leave(state, gst);
}

// Has seen a pen: what they thought of it.
function looked(state, derived, m) {
  if (m.seen.includes(m.at)) return;   // back for a show
  const here = animalsIn(state, m.at).filter(a => !hidden(a)), crush = state.guests.length / comfort(state, derived);
  if (crush > 1) { m.crush = Math.max(m.crush || 0, crush); grumble(state, m, "crowd"); }
  m.fun += funOf(m.id, here); m.seen.push(m.at); watched(state, m, m.at, here); guestStudies(state, m, here, readBoard(state, derived, m.at));
  m.outrage = m.at;
}
// Walking past a shop, some fancy something they hadn't set out for.
function glance(state, derived, party) {
  const lead = party[0];
  if (lead.panic || !lead.path.length || !["watch", "stroll", "leave"].includes(lead.plan) || !isOpen(state)) return;
  if (lead.plan !== "leave" && !party.some(m => m.gate || m.sob > state.day * DAY_MIN + state.clock) && stopToRead(state, derived, party)) return;
  const near = passing(state, derived).get(tileOf(state.grid, lead)) || [], been = lead.passed || [];
  if (!near.length && been.length) lead.passed = [];
  for (const b of near) if (!been.includes(b.id)) {   // one look at each, till they're clear of them
    lead.passed = [...(lead.passed || []), b.id].slice(-6);
    const buyers = tempted(state, party, b);
    if (buyers.length) { visit(state, derived, party, buyers, b); return; }
  }
}
// Over to a sign they're walking past, to read it together (signs.js). True if they've stopped for one. Afterwards they think again.
function stopToRead(state, derived, party) {
  const b = signFor(state, derived, party); if (!b) return false;
  const t = range(party[0], ...SIGNS.read.mins), front = pathsBeside(state, b), spots = readingSpots(state, b);
  return together(party, () => ({ plan: "read", at: b.id, look: facing(b), t }), (m, by) => goTo(state, m, by ? spots : front, by)) === "ok";
}
// Get on with what they're up to. True once it's done.
function doing(state, derived, crowd, m, dt) {
  if (m.caught) { m.going = false; return false; }
  const now = state.day * DAY_MIN + state.clock, food = m.kid && m.going && !m.panic && BUILDINGS[eating(state, m)];
  if (m.sob > now && !m.panic) { m.going = false; return false; }   // standing there in tears
  if (food && food.drops && rand(m) < GUESTS.oops * food.drops * dt) {   // oh no
    state.spills = [...state.spills, { x: m.x + 0.6 * (m.face || 1), y: m.y + 0.1, kind: m.had.type, at: now }].slice(-40);
    m.had = null; m.sob = now + GUESTS.sob; m.going = false; return false;
  }
  if (m.plan === "use" && m.shop && m.buys) return buying(state, derived, crowd, m, SPEED.guest, dt);
  if (!amble(state, crowd, m, SPEED.guest, dt)) return false;
  if (m.plan === "protest") {
    if (isOpen(state) && stillOn(state, m)) { picket(state, derived, m, dt); return false; }
    m.until = 0; return true;   // off home
  }
  if (!m.plan) return false;   // the ground changed under them: think again next time round
  const diver = m.plan === "watch" && diverFor(state, m);
  if (m.plan === "watch") fidget(state, derived, m, diver ? [diver] : animalsIn(state, m.at).filter(a => !hidden(a)), dt);
  if (diver && isOpen(state)) return false;   // nobody walks out on that
  if (m.sit && m.plan === "use") {
    const b = benchOf(state, m);
    if (!b || !pathsBeside(state, b).includes(tileOf(state.grid, m))) { m.sit = null; m.t = 0; return true; }   // it's gone, or moved off: no rest
    m.sit.at = m.sit.at || now;
  }
  if ((m.t -= dt) > 0) return false;
  if (m.plan === "watch") {
    if (!m.stayed && animalsIn(state, m.at).some(a => a.lively > 0)) { m.stayed = true; m.t = CROWD.linger; return false; }   // too good to walk away from yet
    looked(state, derived, m);
  } else if (m.plan === "use" && m.buys) {   // a bench or a bin
    m[m.use] = 0; settled(m, m.use);
    const at = tileOf(state.grid, m), b = m.sit ? benchOf(state, m) : state.buildings.find(b => BUILDINGS[b.type].serves === m.use && pathsBeside(state, b).includes(at));
    if (b) b.uses.today++;
    if (m.use === "litter" && b) binIt(state, derived, m, b);
    m.sit = null;
  }
  return true;
}

// A guest going home rates the visit (opinions.js).
function leave(state, gst) {
  wentHome(state, gst);
  state.books.today.visitors++;
  state.guests = state.guests.filter(x => x !== gst);
}
