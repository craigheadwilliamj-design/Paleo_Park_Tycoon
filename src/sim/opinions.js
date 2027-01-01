// What guests think: who each one is, how they liked what they saw, what they went without, and the stars and words that come of it.
// The park keeps the day's tally and the latest reviews in state.opinion.
import { seen } from "./dens.js";
import { grotStars } from "./litter.js";
import { GUESTS, PROTEST, DAY_MIN } from "./config.js";
import { SPECIES, NAMES, TASTES, GRUMBLES, SAYS, BUILDINGS } from "./data.js";
import { quirk } from "./quirks.js";

const emptyDay = () => ({ happy: 0, fine: 0, upset: 0, stars: 0, loved: {}, grumbles: {} });
export const newOpinion = () => ({ today: emptyDay(), last: null, reviews: [] });
export function opinionNight(state) { const o = state.opinion; o.last = o.today; o.today = emptyDay(); }

// A guest's name and taste follow from their id, so nothing about who they are is saved or drawn from the park's luck.
export const mix = (id, k) => { let h = Math.imul(id + k * 7919, 2654435761); h = Math.imul(h ^ (h >>> 15), 2246822519); return (h ^ (h >>> 13)) >>> 0; };
const from = (list, id, k) => list[mix(id, k) % list.length];
export const guestName = id => from(NAMES, id, 1);
export const tasteOf = id => from(Object.keys(TASTES), id, 2);
// Do a species' fields all fit? Numbers are a range, anything else a list.
export const matches = (sp, fits) => Object.entries(fits).every(([k, v]) => typeof v[0] === "number" ? SPECIES[sp][k] >= v[0] && SPECIES[sp][k] <= v[1] : v.includes(SPECIES[sp][k]));
// Is this species their thing?
export const suits = (id, sp) => matches(sp, TASTES[tasteOf(id)].fits);

// How much fun these animals are for this guest: appeal scaled by how happy the animal is, more for one that has just been playing and for what they came to see.
export const funOf = (id, animals) => animals.reduce((d, a) => d + SPECIES[a.sp].appeal * (0.4 + 0.6 * a.happy / 100) * (a.lively > 0 ? GUESTS.lively : 1) * seen(a) * quirk(a, "show") * GUESTS.taste[suits(id, a.sp) ? 0 : 1], 0);

// Fresh from a dive show (shows.js), and wanting something to show for it.
export const buzzing = (state, gst) => gst.buzz > state.day * DAY_MIN + state.clock && gst.saw.length > 0;
// A guest has watched a pen: remember what stood out there, and how it was (heart, happy or meh).
export function watched(state, gst, exId, animals) {
  if (!animals.length) return;
  const kinds = [...new Set(animals.map(a => a.sp))].map(sp => [sp, funOf(gst.id, animals.filter(a => a.sp === sp))]).sort((a, b) => suits(gst.id, b[0]) - suits(gst.id, a[0]) || b[1] - a[1]), [sp, fun] = kinds[0];   // their own kind of animal first
  const mood = animals.filter(a => a.sp === sp).reduce((n, a) => n + a.happy, 0) / animals.filter(a => a.sp === sp).length;
  const how = mood < GUESTS.sadUnder ? "meh" : suits(gst.id, sp) || fun >= GUESTS.wow ? "heart" : "happy";
  gst.saw.push({ ex: exId, sp, how });
  const day = state.opinion.today;
  if (how === "heart") gst.loved = state.day * DAY_MIN + state.clock;
  if (how === "heart") day.loved[sp] = (day.loved[sp] || 0) + 1;
  if (how === "meh") grumble(state, gst, "sad");
}
// One animal killed another in the pen they're watching. by, sp: the species that did it, and that it was done to. gst.kill keeps the worst or
// best of it: { how: "love", "gasp" or "hate", by, until: when it stops showing }.
export function sawKill(state, exId, by, sp) {
  const K = GUESTS.kill, until = state.day * DAY_MIN + state.clock + K.mins;
  for (const gst of state.guests) {
    if (gst.panic || gst.plan !== "watch" || gst.at !== exId || gst.path.length) continue;
    const how = TASTES[tasteOf(gst.id)].kill || "gasp";
    gst.fun = Math.max(0, gst.fun + K[how]); gst.kill = { how, by, until };
    if (how !== "hate") { gst.t += K.stay; continue; }
    grumble(state, gst, "kill"); gst.saw.push({ ex: exId, sp, how: "sad" });   // they've seen enough: off somewhere else
    gst.seen.push(exId); gst.plan = ""; gst.t = 0;
  }
}
// Something bugged them: counted once a guest. far: there is one, but they can't get to it.
export function grumble(state, gst, what, far = false) {
  const key = far ? what + " far" : what;
  if (gst.miss.includes(key)) return;
  gst.miss = [...gst.miss.filter(k => k.split(" ")[0] !== what), key];
  const day = state.opinion.today; day.grumbles[key] = (day.grumbles[key] || 0) + 1;
}
export const settled = (gst, what) => { gst.miss = gst.miss.filter(k => k.split(" ")[0] !== what); };
// A grumble as the boards show it.
export function grumbleInfo(key) { const [what, far] = key.split(" "), g = GRUMBLES[what], def = Object.values(BUILDINGS).find(b => b.serves === what); return { text: far ? g.far : g.text, icon: g.icon, art: def && def.sprite }; }

// What guests think a ticket here is worth: more the more stars the park has.
export const fairTicket = state => GUESTS.fair[0] + GUESTS.fair[1] * state.prestige.stars;
// Fun had against what the ticket cost makes up to 5 stars, and what went wrong comes off that: 0.5 to 5. gst.crush: how full the park was, 1 as full as is comfortable.
const worth = (state, gst) => gst.fun / Math.max(10, state.ticket * 0.8);
export function visitStars(state, gst) {
  if (gst.panic) return 0.5;
  if (gst.protested) return Math.min(PROTEST.stars, 1 + worth(state, gst));
  const O = GUESTS.off, bugged = k => gst.miss.some(x => x.split(" ")[0] === k), off = k => (gst[k] || 0) > 80 || bugged(k) ? O.need : 0, kill = gst.miss.includes("kill") ? GUESTS.kill.stars : 0;
  return Math.max(0.5, Math.min(5, 1 + worth(state, gst) * 2.5) - ["hunger", "thirst", "bladder", "tired"].reduce((n, k) => n + off(k), 0) - (bugged("line") ? O.line : 0) - (bugged("protest") ? O.protest : 0) - (bugged("litter") ? O.bin : 0) - (bugged("grime") ? O.grime : 0)
    - (gst.crush > 1 ? Math.min(O.crush, O.crowd + gst.crush - 1) : 0) - kill - grotStars(gst));
}
export const moodOf = stars => stars >= 4 ? "happy" : stars >= 2.5 ? "fine" : "upset";
const bestSaw = gst => gst.saw.find(x => x.how === "heart" && suits(gst.id, x.sp)) || gst.saw.find(x => x.how === "heart") || gst.saw.find(x => x.how === "happy") || gst.saw[0];
export const favorite = gst => bestSaw(gst) || null;

// What they'd say: a low score names what went wrong, a good one what they loved. A review keeps { id, kid, stars, about, sp }.
export function review(state, gst) { return { ...told(state, gst), kid: gst.kid || 0 }; }
function told(state, gst) {
  const stars = visitStars(state, gst), best = bestSaw(gst), bad = gst.fright ? (gst.fright === true ? "death" : gst.fright) : gst.panic ? "loose" : gst.miss.includes("sad") ? "sad" : gst.miss[0];
  if (!gst.panic && gst.miss.includes("kill")) return { id: gst.id, stars, about: "kill", sp: best ? best.sp : "" };   // nothing else about the day comes close
  if (!gst.panic && gst.kill && gst.kill.how === "love") return { id: gst.id, stars, about: "hunt", sp: gst.kill.by };
  const about = bad && (stars < 3 || !best || best.how !== "heart") ? bad : best && best.how !== "meh" ? (best.how === "heart" ? "loved" : "liked") : gst.saw.length ? "fine" : gst.kill ? "gasp" : "new";
  return { id: gst.id, stars, about, sp: best ? best.sp : "" };
}
export const words = r => from(SAYS[r.about] || GRUMBLES[r.about.split(" ")[0]].say, r.id, 3).replace("{a}", r.sp ? SPECIES[r.sp].name : "");

// Going home: count them, and now and then keep what they said.
export function wentHome(state, gst) {
  const w = worth(state, gst), o = state.opinion;
  if (!gst.panic && w < GUESTS.poorValue) grumble(state, gst, state.ticket > fairTicket(state) * 1.2 ? "price" : "few");
  const r = review(state, gst), now = state.day * DAY_MIN + state.clock;
  o.today[moodOf(r.stars)]++; o.today.stars = (o.today.stars || 0) + r.stars;
  if (!o.reviews.length || now - o.reviews[0].at >= GUESTS.reviewEvery) { o.reviews.unshift({ ...r, at: now }); o.reviews.length = Math.min(o.reviews.length, 6); }
}
