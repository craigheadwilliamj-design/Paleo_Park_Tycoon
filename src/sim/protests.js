// Protests: guests who find animals in a bad way stay at the pen with a sign until something is done about it (or the gates close; more join the
// next day). Whoever comes to see that pen thinks less of the park, and some go home. Word gets round, so fewer come. And the fines for animals that get out or die.
// An exhibit keeps { bad, well: hours in a row its animals have been in a bad way, or all right; protest: { since: the day, about } or null }.
import { PROTEST, ANIMAL, FINES } from "./config.js";
import { SPECIES } from "./data.js";
import { animalsIn } from "./animals.js";
import { grumble } from "./opinions.js";
import { charge } from "./money.js";
import { rand } from "./rng.js";

// The kind of animal in this pen that's worst off: { sp, well: 0 to 100, all }, or null with nobody there.
export function worstOff(state, exId) {
  const by = new Map();
  for (const a of animalsIn(state, exId)) { if (!by.has(a.sp)) by.set(a.sp, []); by.get(a.sp).push(a); }
  return [...by].map(([sp, all]) => ({ sp, all, well: all.reduce((n, a) => n + Math.min(a.happy, a.health), 0) / all.length })).sort((a, b) => a.well - b.well)[0] || null;
}
// What the signs are about: hunger, thirst, room, play, sick, or just sad.
function cause(all) {
  const most = f => all.filter(f).length * 2 >= all.length, H = ANIMAL.health;
  return most(a => a.need.hunger >= PROTEST.want) ? "hunger" : most(a => SPECIES[a.sp].moves !== "swim" && a.need.thirst >= PROTEST.want) ? "thirst" : most(a => a.cramped) ? "room"
    : most(a => a.need.enrich >= ANIMAL.boredAt) ? "play" : most(a => a.health < H.weak + 20) ? "sick" : "sad";
}
export const picketing = (state, exId) => state.guests.filter(m => m.plan === "protest" && m.at === exId);
// How many would stand there at most: more every day it goes on, but never so many that nobody else gets a look.
const roomFor = (state, derived, e) => Math.min(PROTEST.size[0] + PROTEST.size[1] * (state.day - e.protest.since), PROTEST.size[2], Math.ceil((derived.ex.get(e.id)?.viewing.length || 0) * PROTEST.share));

export function protestHour(state, derived, bus) {
  for (const e of state.exhibits) {
    const w = worstOff(state, e.id);
    if (!w) { e.bad = e.well = 0; e.protest = null; continue; }
    if (w.well < PROTEST.under) { e.bad = (e.bad || 0) + 1; e.well = 0; } else if (w.well >= PROTEST.over) { e.well = (e.well || 0) + 1; e.bad = 0; }
    if (e.protest) {
      if (e.well >= PROTEST.calm) { e.protest = null; bus.emit("notify", { text: `The protest at ${e.name} is over.` }); }
      else if (!e.well) e.protest.about = cause(w.all);
    } else if (e.bad >= PROTEST.after && derived.ex.get(e.id)?.viewing.length) {   // nobody protests what they can't see
      e.protest = { since: state.day, about: cause(w.all) };
      bus.emit("notify", { text: `Protest at ${e.name}: ${SPECIES[w.sp].name}.`, urgent: true });
    }
  }
}

// A party that has just seen this pen. True if they're staying to protest.
export function outraged(state, derived, party, exId) {
  const e = state.exhibits.find(e => e.id === exId), lead = party[0];
  if (!e || !e.protest) return false;
  const there = picketing(state, exId).length;
  if (there + party.length <= Math.max(party.length, roomFor(state, derived, e)) && (!there || rand(lead) < PROTEST.joins)) {
    for (const m of party) {
      Object.assign(m, { plan: "protest", at: exId, protested: true, path: [], t: 0, kill: null }); m.look = m.look && m.look.map(n => -n);   // facing whoever's coming
      grumble(state, m, "sad");
    }
    return true;
  }
  if (there) {
    for (const m of party) grumble(state, m, "protest");
    if (rand(lead) < PROTEST.leaves) for (const m of party) m.until = 0;
  }
  return false;
}
export const stillOn = (state, gst) => state.exhibits.some(e => e.id === gst.at && e.protest);

// What protests leave of the crowd at the gate: 1 with none, down to PROTEST.keeps with one at every pen. One bad pen in a big park costs less than in a small one.
export function wordOfMouth(state) {
  const pens = state.exhibits.filter(e => animalsIn(state, e.id).length), n = pens.filter(e => e.protest).length;
  return n ? 1 - (1 - PROTEST.keeps) * Math.sqrt(n / pens.length) : 1;
}

// ---- fines ----
// An animal got out: once a pen a day, by how dangerous it is. One died, and not in a fight: a share of its price. Returns what it came to.
export function fineEscape(state, a) {
  const day = state.books.today, at = day.out = day.out || {}, due = FINES.escape * SPECIES[a.sp].danger - (at[a.home] || 0);
  if (due <= 0) return 0;
  at[a.home] = (at[a.home] || 0) + due; return fine(state, due);
}
export const fineDeath = (state, a) => fine(state, Math.min(FINES.deathMost, Math.round(SPECIES[a.sp].price * FINES.death / 50) * 50));
export const finePerson = state => fine(state, FINES.person);
function fine(state, n) { charge(state, n); state.books.today.fines = (state.books.today.fines || 0) + n; return n; }
