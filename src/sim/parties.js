// Who guests come with: families, couples and friends, and some on their own. A party walks together, waits for its stragglers and
// goes where its neediest member has to. Everyone in it is still a guest of their own, with their own needs, taste and opinion.
// gst.party is the id of the one leading it; gst.kid is 1 for a big kid, 2 for a little one.
import { GUESTS, CROWD } from "./config.js";
import { rand } from "./rng.js";

// The next party through the gates: a list of what each is (0 grown up, 1 big kid, 2 little one).
export function newParty(state) {
  const all = GUESTS.parties.reduce((n, p) => n + p[0], 0);
  let at = rand(state) * all;
  return (GUESTS.parties.find(p => (at -= p[0]) < 0) || GUESTS.parties[0])[1];
}
// Everyone here by party, the leader first.
export function parties(state) {
  const by = new Map();
  for (const m of state.guests) { const id = m.party || m.id; if (by.has(id)) by.get(id).push(m); else by.set(id, [m]); }
  return by.values();
}
export const partyOf = (state, gst) => state.guests.filter(m => m !== gst && gst.party && m.party === gst.party);

// Keep together: whoever is ahead of the rest slows down, whoever is behind hurries.
export function keepPace(party) {
  if (party.length < 2) { party[0].hurry = 1; return; }
  const left = party.map(m => m.path.length), mean = left.reduce((a, b) => a + b, 0) / left.length;
  party.forEach((m, k) => { m.hurry = Math.max(CROWD.hurry[0], Math.min(CROWD.hurry[1], 1 + (left[k] - mean) * CROWD.gather)); });
}
