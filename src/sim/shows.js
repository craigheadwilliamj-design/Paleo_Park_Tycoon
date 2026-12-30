// Dive shows: an aquarist going into a tank with food is something to see. Guests walking near come over as soon as the diver's on the
// ladder, even ones who have seen the tank, so they're there for the splash, and everyone at the glass stays till the diver is out. Whoever saw it through goes away happier, once a tank. A stressed animal draws the same
// crowd: if it goes for the diver and they get out, everyone watching is shaken. If they don't, see killPerson (hunts.js).
// An aquarist putting one on keeps s.show { ex, food: a feeding dive, wet: in the water, eyed: something circles them, bad: it went for them }; a guest keeps shows, the tanks they've had theirs at,
// buzz (when they stop wanting a
// souvenir of it), and wow { how: the bubble it gives them, until }.
import { DAY_MIN, SHOW, GUESTS } from "./config.js";
import { tileOf } from "./movers.js";
import { flood } from "./paths.js";
import { range } from "./rng.js";
import { isOpen } from "./day.js";
import { hidden } from "./dens.js";
import { called } from "./quirks.js";
import { animalsIn } from "./animals.js";
import { isTank } from "./water.js";
import { bringsFood, climbing } from "./staff.js";
import { goWatch, standsOf } from "./crowd.js";
import { funOf, grumble, mix } from "./opinions.js";
import { parties } from "./parties.js";

const now = state => state.day * DAY_MIN + state.clock;
const atGlass = (state, ex) => state.guests.filter(m => !m.panic && m.plan === "watch" && m.at === ex && !m.path.length);
const stir = (state, m, how, mins = SHOW.mins) => { m.wow = { how, until: now(state) + mins }; };
const hadOne = (m, ex) => !!m.shows && m.shows.includes(ex);

// The diver this guest is watching, if there's a show on that they'd stay for.
export const diverFor = (state, m) => state.staff.find(s => s.show && s.show.ex === m.at && (s.show.bad || s.show.food && !hadOne(m, m.at)));

export function showsTick(state, derived, bus) {
  for (const s of state.staff) {
    if (s.role !== "aquarist" || s.caught) continue;
    const ex = derived.exOf[tileOf(state.grid, s)] || 0, wet = ex && isTank(state.exhibits.find(e => e.id === ex)) ? ex : 0, job = s.job && state.jobs.find(j => j.id === s.job);
    const after = wet && state.animals.find(a => a.act === "hunt" && a.hunt && a.hunt.who === s.id);
    const food = !!job && bringsFood(job) && s.stage !== "fetch" && s.stage !== "fill";
    if (food && !s.show && climbing(state, s)) { s.show = { ex: job.ex, food: true, wet: false }; gather(state, derived, s); }
    if (s.show && !s.show.wet && wet === s.show.ex) { s.show.wet = true; for (const m of atGlass(state, wet)) if (!hadOne(m, wet)) stir(state, m, "heart"); }   // splash
    if (after && !after.hunt.run && !(s.show && s.show.eyed)) {   // it's circling them
      s.show = { ...(s.show || { ex: wet, food: false, wet: true }), eyed: true };
      for (const m of atGlass(state, wet)) stir(state, m, "alert");
    }
    if (after && after.hunt.run && !(s.show && s.show.bad)) {
      s.show = { ...(s.show || { ex: wet, food: false, wet: true }), bad: true };
      for (const m of atGlass(state, wet)) stir(state, m, "alert", SHOW.mins * 3);
      bus.emit("notify", { text: `${called(after)} is attacking ${s.name}.`, urgent: true });
    }
    if (s.show && (s.show.bad ? !after : !s.show.wet ? !food : wet !== s.show.ex || !after && job && !food)) {
      if (s.show.bad) shaken(state, s.show.ex); else if (s.show.food && s.show.wet) enjoyed(state, s.show.ex);
      delete s.show;
    }
  }
}

// Up they go: those at the glass turn to look, and those walking near enough come over, a party at a time.
function gather(state, derived, s) {
  const ex = s.show.ex, t = derived.ex.get(ex), g = state.grid;
  for (const m of atGlass(state, ex)) m.fidget = 0;
  if (!isOpen(state) || !t || !t.viewing.length) return;
  const by = { spot: [s.x, s.y] }, stands = standsOf(g, t, ex, derived.exOf);
  for (const party of parties(state)) {
    const lead = party[0], free = m => !m.panic && !m.gate && !m.caught && !(m.sob > now(state)) && ["watch", "stroll", "wait"].includes(m.plan) && !hadOne(m, ex);
    if (!party.every(free) || !party.some(m => m.path.length) || party.some(m => m.plan === "watch" && m.at === ex) || state.clock >= Math.max(...party.map(m => m.until))) continue;
    if (Math.hypot(lead.x - s.x, lead.y - s.y) > SHOW.walk + Math.max(g.w, g.h) / 4) continue;
    const dist = flood(g, tileOf(g, lead), "guest");
    if (!stands.some(p => dist[p.i] >= 0 && dist[p.i] <= SHOW.walk) || goWatch(state, derived, lead, ex, false, by) !== "ok") continue;
    const t = lead.seen.includes(ex) ? 1 : range(lead, ...GUESTS.watchMin);
    for (const m of party) {
      if (m !== lead && goWatch(state, derived, m, ex, true, lead) !== "ok") { m.path = []; m.spot = null; }
      Object.assign(m, { plan: "watch", at: ex, t, tries: 0, stayed: false, fidget: 0 });
    }
  }
}
// The diver's out: the better the animals in there, the better the show.
function enjoyed(state, ex) {
  const here = animalsIn(state, ex).filter(a => !hidden(a));
  for (const m of atGlass(state, ex)) if (!hadOne(m, ex)) {
    m.fun += SHOW.fun * funOf(m.id, here); m.shows = [...(m.shows || []), ex]; stir(state, m, "heart");
    m.loved = now(state); if (m.gift || mix(m.id, 83) % 1000 < SHOW.buy * 1000) m.buzz = now(state) + SHOW.buzz;   // something to remember it by
  }
}
// They got away from it, and nobody liked that: off somewhere else.
function shaken(state, ex) {
  for (const m of atGlass(state, ex)) {
    m.fun = Math.max(0, m.fun - SHOW.scare); grumble(state, m, "attack"); stir(state, m, "alert");
    m.shows = [...(m.shows || []), ex]; if (!m.seen.includes(ex)) m.seen.push(ex);
    m.plan = ""; m.t = 0;
  }
}
