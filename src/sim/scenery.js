// What animals do with the scenery in their pen. A species' `scenery` lists what it's up for, and a piece's `use` (DECOR and
// BUILDINGS, data.js) says what it's for: "hide" (hang about in it), "nose" (poke at it from one side, then the other), "thread" (swim through its gap).
import { ANIMAL, SCENERY } from "./config.js";
import { SPECIES, BUILDINGS, DECOR } from "./data.js";
import { bldTiles, bldSize, idx, inside } from "./grid.js";
import { placedDecor } from "./decor.js";
import { range } from "./rng.js";
import { now, together } from "./social.js";

// The pieces in its pen it's up for just now: { hide: tiles, nose: tiles, thread: buildings }, or null if there's nothing or it's seen enough for a while.
export function sights(state, derived, a) {
  const g = state.grid, t = derived.ex.get(a.ex), likes = SPECIES[a.sp].scenery;
  if (!likes || !t || a.escaped || (a.seen || 0) > now(state)) return null;
  const out = { hide: [], nose: [], thread: [] };
  for (const i of t.tiles) { const own = placedDecor(g, i), use = own && DECOR[own.type].use; if (likes.includes(use)) out[use].push(i); }
  if (likes.includes("thread") && SPECIES[a.sp].size <= ANIMAL.gapSize)
    out.thread = state.buildings.filter(b => BUILDINGS[b.type].use === "thread" && derived.exOf[idx(g, b.x, b.y)] === a.ex);
  return out.hide.length || out.nose.length || out.thread.length ? out : null;
}
export const seenIt = (state, a) => { a.seen = now(state) + range(state, ...SCENERY.every); };

// Those of its herd close by with nothing better to do, who come along.
export const schoolOf = (state, a) => (!SPECIES[a.sp].herd ? [] : state.animals.filter(b => b !== a && b.sp === a.sp && together(a, b) && !b.escaped
  && ["wander", "idle", "hover"].includes(b.act) && Math.hypot(a.x - b.x, a.y - b.y) <= SCENERY.school));

// The stops of a swim through b's gap at this column, from whichever side it's on: through, round the outside, and through again.
export function lapsOf(state, a, b, gap, open) {
  const g = state.grid, [w] = bldSize(BUILDINGS[b.type], b.rot), near = a.y < b.y + 0.5 ? -g.w : g.w, x = gap % g.w, y = (gap / g.w) | 0;
  const round = [b.x + w, b.x - 1].filter(u => inside(g, u, y) && open(idx(g, u, y))).sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0];
  const through = [gap + near, gap, gap - near];
  return round === undefined ? [...through, gap, gap + near] : [...through, idx(g, round, y), ...through];
}
export const gapsOf = (state, b) => bldTiles(state.grid, b.x, b.y, BUILDINGS[b.type], b.rot, true);
