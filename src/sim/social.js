// Who gets on with whom: herds and their leaders, friends, rivals, and missing someone who's gone.
// Every pair of a kind that has shared a pen has a bond in state.bonds: { v: how they feel (-100 to 100), c: their chemistry
// (-1 to 1, drawn once), apart: hours since they last shared a pen }.
import { DAY_MIN, SOCIAL } from "./config.js";
import { SPECIES, ANIMAL_TRAITS } from "./data.js";
import { range, chance, pick } from "./rng.js";
import { quirk, called } from "./quirks.js";

const key = (a, b) => (a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`);
export const now = state => state.day * DAY_MIN + state.clock;
const settled = a => a.ex && !a.escaped && !a.crated;
export const together = (a, b) => settled(a) && settled(b) && a.ex === b.ex;
export const feeling = (state, a, b) => state.bonds[key(a, b)]?.v || 0;

const byFeeling = (state, a, ok) => state.animals.filter(b => b !== a && b.sp === a.sp && ok(feeling(state, a, b)))
  .sort((b, c) => Math.abs(feeling(state, a, c)) - Math.abs(feeling(state, a, b)));
// The strongest first, wherever they are now.
export const friendsOf = (state, a) => byFeeling(state, a, v => v >= SOCIAL.friend);
export const rivalsOf = (state, a) => byFeeling(state, a, v => v <= SOCIAL.rival);

// The first few days in a pen where others of its kind already lived.
export const isNew = (state, a) => now(state) - a.pen.at < SOCIAL.newDays * DAY_MIN
  && state.animals.some(b => b.sp === a.sp && b !== a && together(a, b) && a.pen.at - b.pen.at > DAY_MIN);
// A herd's leader: a bold one that knows the pen, else whoever has been there longest. None for loners or one on its own.
export function leaderOf(state, a) {
  if (!SPECIES[a.sp].herd || !settled(a)) return null;
  const herd = state.animals.filter(b => b.sp === a.sp && together(a, b));
  if (herd.length < 2) return null;
  const lead = b => quirk(b, "lead") - (isNew(state, b) ? 10 : 0);
  return herd.sort((b, c) => lead(c) - lead(b) || b.pen.at - c.pen.at || b.id - c.id)[0];
}
// Who it would like to be near just now, or null to go its own way: a friend, or its herd's leader (who follows nobody).
export function seeks(state, a) {
  const herd = SPECIES[a.sp].herd, lead = leaderOf(state, a);
  if (lead === a || chance(state, (herd ? SOCIAL.stray : SOCIAL.alone) * quirk(a, "stray"))) return null;
  const friends = friendsOf(state, a).filter(b => together(a, b));
  return friends.length && (!lead || chance(state, 0.5)) ? pick(state, friends) : lead;
}

// How well two are bound to get on: their chemistry, and how their traits suit each other.
function match(a, b, c) {
  const says = (x, y) => (x.traits || []).reduce((n, t) => { const T = ANIMAL_TRAITS[t], has = l => (l || []).some(k => y.traits.includes(k)); return n + (T.warm || 0) + (has(T.likes) ? SOCIAL.trait : 0) - (has(T.clash) ? SOCIAL.trait : 0); }, 0);
  return Math.max(-1, Math.min(1, c + (says(a, b) + says(b, a)) / 2));
}
const meet = (state, a, b) => {   // on its own seed, like traits: who gets on never shifts the park's luck
  const luck = { seed: (Math.imul(a.id, 2654435761) ^ Math.imul(b.id, 1597334677) ^ state.hr.seed) | 0 };
  return { v: 0, c: range(luck, ...SOCIAL.chemistry) - (SPECIES[a.sp].herd ? 0 : SOCIAL.loner), apart: 0 };
};

// Hourly: bonds grow between those who share a pen (faster side by side) and fade between those who don't; a.missing says who it misses.
export function socialHour(state, bus) {
  const list = state.animals, say = text => bus.emit("notify", { text });
  for (const a of list) if (settled(a) && a.pen.ex !== a.ex) a.pen = { ex: a.ex, at: now(state) };
  list.forEach((a, k) => {
    for (const b of list.slice(k + 1)) {
      if (a.sp !== b.sp) continue;
      let bond = state.bonds[key(a, b)];
      if (together(a, b)) {
        bond = bond || (state.bonds[key(a, b)] = meet(state, a, b));
        const near = Math.hypot(a.x - b.x, a.y - b.y) < SPECIES[a.sp].body[0] + SOCIAL.near, was = bond.v;
        bond.v += (100 * match(a, b, bond.c) - bond.v) * SOCIAL.grow[near ? 1 : 0]; bond.apart = 0;
        if (was < SOCIAL.friend && bond.v >= SOCIAL.friend && [a, b].some(x => friendsOf(state, x).length === 1)) say(`${a.name} and ${b.name} are friends.`);   // news when it's the first for either
      } else if (bond) {
        bond.apart++; bond.v *= 1 - SOCIAL.fade;
        if (bond.apart === SOCIAL.missAfter && bond.v >= SOCIAL.friend) say(`${a.name} and ${b.name} miss each other.`);
      }
    }
  });
  for (const a of list) {
    if (a.lost && a.lost.until <= now(state)) delete a.lost;
    const away = friendsOf(state, a).find(b => state.bonds[key(a, b)].apart >= SOCIAL.missAfter);
    a.missing = a.lost ? a.lost.name : away ? away.name : "";
  }
}
// It died or was sold: its friends grieve for a few days, and its bonds go with it.
export function gone(state, bus, a) {
  const friends = friendsOf(state, a).filter(b => b.id !== a.id);
  for (const b of friends) { b.lost = { name: a.name, until: now(state) + SOCIAL.griefDays * DAY_MIN }; b.missing = a.name; }
  if (friends.length) bus.emit("notify", { text: friends.length > 1 ? `${friends.length} friends miss ${called(a)}.` : `${friends[0].name} misses ${a.name}.` });
  for (const k of Object.keys(state.bonds)) if (k.split(":").includes(String(a.id))) delete state.bonds[k];
}

// ---- squabbles ----
// A rival close by, standing about with nothing better to do, if it's in the mood.
export function pickFight(state, a) {
  if ((a.cool || 0) > now(state) || !settled(a)) return null;
  return rivalsOf(state, a).find(b => together(a, b) && !(b.within > 0) && !b.path.length && ["wander", "idle", "wait", "hover"].includes(b.act)
    && Math.hypot(a.x - b.x, a.y - b.y) < SPECIES[a.sp].body[0] + SOCIAL.spat.reach) || null;
}
export const coolOff = (state, a) => { a.cool = now(state) + range(state, ...SOCIAL.spat.every); };
