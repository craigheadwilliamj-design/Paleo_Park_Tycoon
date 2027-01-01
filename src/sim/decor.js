// Ground clutter: tufts, stones, leaves. Looks only, and nothing walks around it. The grid's decor layer says what a tile
// has: 0 = whatever grows there by itself, CLEARED = bulldozed bare, else a piece the player placed (decorCode).
import { DECOR, DECOR_IDS } from "./data.js";
import { PRICE, S_FENCE, W_NONE, W_DEEP } from "./config.js";

export const CLEARED = 1, LOOKS = 12;   // LOOKS: pictures a biome has in art/ground/details.png
const SPREAD = [[3, 2], [1, 1]];   // a piece growing by itself keeps this many tiles across and down clear of others: park, pens
// A stable per-tile number, so what grows by itself never moves between frames or loads.
export const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export const decorCode = (type, look) => (DECOR_IDS.indexOf(type) + 1) * 16 + look;
// The piece the player placed on tile i: { type, look }, or null.
export function placedDecor(g, i) {
  const type = DECOR_IDS[(g.decor[i] >> 4) - 1];
  return type ? { type, look: (g.decor[i] & 15) % DECOR[type].looks.length } : null;
}
export const decorPrice = type => DECOR[type].price ?? PRICE.decor;
// Why this type can't be on tile i, or "". sea: the tile is in a sea exhibit.
export function decorSpot(g, type, i, sea = true) {
  const x = i % g.w, y = (i / g.w) | 0, want = DECOR[type].water;
  if (g.struct[i]) return "Something is in the way.";
  if (want === "open") {
    if (g.water[i] === W_NONE) return "Goes on water.";
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++)
      if (x + u < 0 || y + v < 0 || x + u >= g.w || y + v >= g.h || g.water[i + v * g.w + u] === W_NONE) return "Too close to the bank.";
    return "";
  }
  if (want === "sea") {   // the water stops short of a beach beside it
    if (!sea) return "Goes in an aquatic exhibit.";
    if (g.water[i] === W_NONE) return "Goes on water.";
    return [i - 1, i + 1, i + g.w].some(j => g.water[j] === W_NONE && g.struct[j] !== S_FENCE) ? "Too close to the bank." : "";
  }
  if (want === "edge") return g.water[i] === W_DEEP ? "Too deep." : "";
  return g.water[i] === W_NONE ? "" : "Not on water.";
}
// Which of its biome's pictures grows on tile i by itself, or -1. Only on open ground, clear of anything beside, above or
// below, where the tile's number is the highest around: that spaces them out evenly.
export function wildDecor(g, exOf, i) {
  const x = i % g.w, y = (i / g.w) | 0;
  if (g.decor[i] || x < 1 || y < 1 || x >= g.w - 1 || y >= g.h - 1) return -1;
  for (const j of [i, i - 1, i + 1, i - g.w, i + g.w]) if (g.struct[j] || g.water[j] || exOf[j] !== exOf[i]) return -1;
  const [rx, ry] = SPREAD[exOf[i] ? 1 : 0], n = hash(x + 911, y);
  for (let v = -ry; v <= ry; v++) for (let u = -rx; u <= rx; u++) if (hash(x + u + 911, y + v) > n) return -1;
  return Math.floor(hash(x * 31 + 7, y * 17 + 577) * LOOKS);
}
