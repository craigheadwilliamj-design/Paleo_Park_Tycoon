// What's different about the map since a picture of it was last painted. The tiles "change" every dawn and at every fence that gives
// way, mostly in one spot or not at all, and a picture the size of the map is too slow to paint over for that.
import { BIOMES } from "../sim/data.js";

const BIOME = Object.keys(BIOMES);
// Everything the ground's look goes by, a list a tile.
export function groundLayers({ state, derived: { exOf, paved } }) {
  const g = state.grid, kinds = new Map(state.exhibits.map(e => [e.id, BIOME.indexOf(e.biome) + 1])), kind = new Uint8Array(exOf.length), pave = new Uint8Array(exOf.length);
  for (let i = 0; i < kind.length; i++) if (exOf[i]) kind[i] = kinds.get(exOf[i]) || 0;
  for (const [i, struct] of paved) pave[i] = struct;
  return [g.struct, g.water, g.decor, exOf, kind, pave];
}
// The box of tiles that differ from the last look at them: { x0, y0, x1, y1 } (x1, y1 just past it), or null if none do. m.seen: that last look.
export function changedBox(m, g, layers) {
  const old = m.seen; m.seen = { w: g.w, h: g.h, layers: layers.map(l => l.slice()) };
  if (!old || old.w !== g.w || old.h !== g.h) return { x0: 0, y0: 0, x1: g.w, y1: g.h };
  let x0 = g.w, y0 = g.h, x1 = 0, y1 = 0;
  layers.forEach((l, k) => {
    const was = old.layers[k];
    for (let i = 0; i < l.length; i++) if (l[i] !== was[i]) {
      const x = i % g.w, y = (i / g.w) | 0;
      if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1;
    }
  });
  return x1 ? { x0, y0, x1, y1 } : null;
}
