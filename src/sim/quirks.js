// Who an animal is: its name and its traits (ANIMAL_TRAITS, data.js), given once when it arrives.
import { ANIMAL } from "./config.js";
import { SPECIES, ANIMAL_TRAITS } from "./data.js";
import { pick, chance } from "./rng.js";

// A number of its own with every trait that touches it multiplied in, or added up.
export const quirk = (a, key) => (a.traits || []).reduce((m, t) => m * (ANIMAL_TRAITS[t][key] ?? 1), 1);
export const quirkSum = (a, key) => (a.traits || []).reduce((m, t) => m + (ANIMAL_TRAITS[t][key] ?? 0), 0);

// Its species and a number that's never used again, and one trait or two of different kinds. Drawn on its own seed (the park's
// and its id), so who it is never shifts the rest of the park's luck.
export function newSelf(state, a) {
  const luck = { seed: (Math.imul(a.id, 2654435761) ^ state.hr.seed) | 0 }, all = Object.keys(ANIMAL_TRAITS), first = pick(luck, all);
  const traits = [first];
  if (chance(luck, ANIMAL.secondTrait)) traits.push(pick(luck, all.filter(t => ANIMAL_TRAITS[t].kind !== ANIMAL_TRAITS[first].kind)));
  state.named[a.sp] = (state.named[a.sp] || 0) + 1;
  return { name: `${SPECIES[a.sp].name} ${state.named[a.sp]}`, traits };
}

// What a message calls it: a name of the player's own says what it is too ("Biscuit the Lystrosaurus").
export const called = a => a.name.includes(SPECIES[a.sp].name) ? a.name : `${a.name} the ${SPECIES[a.sp].name}`;
