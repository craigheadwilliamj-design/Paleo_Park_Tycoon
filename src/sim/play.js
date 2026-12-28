// Enrichment: what an animal gets out of the things to play with in its pen. Every kind of item gets old: each go wears its novelty off for
// that animal (a.stale, by item type, 0 fresh to 1 worn out) and it comes back with time, so different things beat more of the same.
import { DAY_MIN, PLAY } from "./config.js";
import { SPECIES, BUILDINGS } from "./data.js";
import { seasonOn } from "./weather.js";
import { matches } from "./opinions.js";

export const loves = (sp, type) => (SPECIES[sp].toys || []).includes(type);
// Could this species use this kind of item at all?
export function canPlay(sp, type) {
  const def = BUILDINGS[type];
  return !!def.enrich && (!def.fits || matches(sp, def.fits)) && (!def.hangs || SPECIES[sp].foodType === def.hangs.type);
}
const novelty = (a, type) => 1 - (a.stale[type] || 0);
export const tiredOf = (a, type) => novelty(a, type) < PLAY.from;
// How good a go on this one would be just now: 0 if it can't, it's sick of it, or there's nothing left on it.
export function treat(a, b) {
  if (!canPlay(a.sp, b.type) || tiredOf(a, b.type) || (BUILDINGS[b.type].hangs && !(b.left > 0))) return 0;
  return novelty(a, b.type) * (loves(a.sp, b.type) ? PLAY.love : 1);
}
// It has had its go: less bored by a share of how bored it was, a bit sicker of it, and worth watching for a while.
export function hadGo(state, a, b) {
  const good = treat(a, b), hangs = BUILDINGS[b.type].hangs, s = SPECIES[a.sp];
  if (!good) return false;
  a.need.enrich *= 1 - Math.min(PLAY.most, PLAY.fun * good);
  a.stale[b.type] = Math.min(1, (a.stale[b.type] || 0) + PLAY.wears);
  a.lively = PLAY.lively * (BUILDINGS[b.type].show || 1);
  if (hangs) {   // and a bite with it
    const bite = hangs.whole ? b.left : Math.min(b.left, s.food * (hangs.bite || PLAY.bite)), eaten = state.books.today.eaten;
    b.left -= bite; eaten[hangs.type] = (eaten[hangs.type] || 0) + bite;
    return bite;
  }
  return true;
}
// A lie on a basking rock (`eases`, data.js: the share of its boredom one takes off when new). It gets old like a toy, but isn't a show.
export function hadBask(a, type) {
  if (tiredOf(a, type)) return;
  a.need.enrich *= 1 - BUILDINGS[type].eases * novelty(a, type);
  a.stale[type] = Math.min(1, (a.stale[type] || 0) + PLAY.wears);
}
// Things get interesting again while it leaves them alone.
export function playTick(a, dt, back = 1) {   // back: how much sooner than usual
  if (a.lively > 0) a.lively = Math.max(0, a.lively - dt);
  for (const k in a.stale) if ((a.stale[k] -= back * dt / (PLAY.back * DAY_MIN)) <= 0) delete a.stale[k];
}
// Ice dwindles, faster in a warm season.
export function meltTick(state, dt) {
  const thaw = seasonOn(state.day).melt * PLAY.melt * dt / (DAY_MIN / 24);
  for (const b of state.buildings) { const h = BUILDINGS[b.type].hangs; if (h && h.melts && b.left > 0) b.left = Math.max(0, b.left - h.n * thaw); }
}
