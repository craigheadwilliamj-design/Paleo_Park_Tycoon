// Who the staff are: names, looks, traits, a favorite animal, and the stars they earn by working. Applicants are the same kind
// of person before they're hired. Everything random here draws on state.hr.seed, so hiring never shifts the rest of the park.
import { STAFF } from "./config.js";
import { SPECIES, TRAITS, NAMES } from "./data.js";
import { isFound, hasTech } from "./science.js";
import { rand, pick, chance } from "./rng.js";

export const newHr = seed => ({ seed: (seed ^ 0x51f15e) | 0, applicants: [] });

export const stars = p => STAFF.stars.filter(n => p.xp >= n).length;
// How far along to the next star, 0 to 1; 1 at five stars.
export const nextStar = p => { const n = stars(p), a = STAFF.stars[n - 1], b = STAFF.stars[n]; return b === undefined ? 1 : (p.xp - a) / (b - a); };
// A number of theirs with every trait that touches it multiplied in.
export const trait = (p, key) => p.traits.reduce((m, t) => m * (TRAITS[t][key] ?? 1), 1);
export const total = (p, key) => p.traits.reduce((m, t) => m + (TRAITS[t][key] ?? 0), 0);
export const walkSpeed = p => trait(p, "walk") * (1 + STAFF.starWalk * (stars(p) - 1));
export const workTime = p => trait(p, "work") * (1 - STAFF.starWork * (stars(p) - 1));
export const carries = (p, n) => Math.round(n * trait(p, "carry") * (1 + STAFF.starCarry * (stars(p) - 1)));
export const wageOf = p => Math.round(STAFF.wage[p.role] * (1 + STAFF.starWage * (stars(p) - 1)) / 5) * 5;

// Name, look, traits and favorite for someone of this role. Nobody in the park shares a name, and faces repeat only when they run out.
export function newPerson(state, role) {
  const hr = state.hr, others = [...state.staff, ...hr.applicants], free = NAMES.filter(n => !others.some(o => o.name === n));
  const looks = Array.from({ length: STAFF.looks }, (_, i) => i), fresh = looks.filter(i => !others.some(o => o.role === role && o.look === i));
  const can = Object.keys(TRAITS).filter(t => !TRAITS[t].roles || TRAITS[t].roles.includes(role)), good = can.filter(t => !TRAITS[t].flaw), bad = can.filter(t => TRAITS[t].flaw);
  const traits = [pick(hr, good)];
  if (chance(hr, STAFF.flawChance)) traits[chance(hr, 0.5) ? 0 : 1] = pick(hr, bad);
  else if (chance(hr, STAFF.secondTrait)) traits.push(pick(hr, good.filter(t => t !== traits[0])));
  // A favorite: likelier than not an animal that lives here.
  const here = [...new Set(state.animals.map(a => a.sp))], known = Object.keys(SPECIES).filter(sp => isFound(state, sp)), at = role === "aquarist", mine = list => list.filter(sp => !!SPECIES[sp].sea === at);   // aquarists love a sea animal, keepers any other
  const loves = role === "keeper" || at ? pick(hr, mine(here).length && chance(hr, 0.6) ? mine(here) : mine(known)) || "" : "";
  return { role, name: free.length ? pick(hr, free) : `${pick(hr, NAMES)} ${others.length}`, look: pick(hr, fresh.length ? fresh : looks), traits, loves,
           xp: STAFF.stars[pick(hr, STAFF.startStars) - 1], done: {} };
}

const applicant = (state, role) => {
  const p = newPerson(state, role), cost = STAFF.hire[role] * p.traits.reduce((m, t) => m * TRAITS[t].cost, 1) * (1 + STAFF.starHire * (stars(p) - 1));
  return { id: state.nextId++, ...p, cost: Math.round(cost / 50) * 50 };
};
// Each morning: three new people for every job.
export function freshFaces(state) {
  state.hr.applicants = []; newFaces(state);
}
// Jobs nobody is up for yet but could be, as when research opens one.
export const roleOpen = (state, role) => !STAFF.needs[role] || !!state.sandbox || hasTech(state, STAFF.needs[role]);
export function newFaces(state) {
  for (const role of Object.keys(STAFF.hire)) if (roleOpen(state, role) && !state.hr.applicants.some(a => a.role === role)) for (let i = 0; i < STAFF.applicants; i++) state.hr.applicants.push(applicant(state, role));
}
// Someone was hired: another comes to stand in their place.
export function replaceApplicant(state, id) {
  const list = state.hr.applicants, i = list.findIndex(a => a.id === id);
  if (i >= 0) list[i] = applicant(state, list[i].role);
}
