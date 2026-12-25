// The room an animal's body takes. Its x, y is the middle of its feet; it's drawn side on, so its length always runs east to west.
import { SPECIES } from "./data.js";
import { inside, idx } from "./grid.js";

const half = len => Math.floor(len / 2);
// How far ahead of its feet its head comes down, in tiles.
const reach = len => (len < 3 ? 1 : half(len) + 1);

// A pen's tiles in runs, west to east: [first tile, length].
function runs(t) {
  const have = new Set(t.tiles), out = [];
  for (const i of t.tiles) if (!have.has(i - 1)) { let n = 1; while (have.has(i + n)) n++; out.push([i, n]); }
  return out;
}
// Is the pen long enough for it anywhere?
export const longEnough = (t, sp) => runs(t).some(([, n]) => n >= SPECIES[sp].body[0]);

// The pen's tiles its feet can be on with its whole body inside the fence. A pen with no such tile gives the middles of its longest rows.
// Kept on the tally t, which is built again whenever the pen changes.
export function bodyTiles(t, sp) {
  const len = SPECIES[sp].body[0], kept = (t.body = t.body || {});
  if (kept[len]) return kept[len];
  const r = half(len), all = runs(t), longest = Math.max(...all.map(([, n]) => n)), out = new Set();
  for (const [i, n] of all) {
    if (n > 2 * r) for (let k = r; k < n - r; k++) out.add(i + k);
    else if (n >= len || (longest < len && n === longest)) out.add(i + half(n));
  }
  return (kept[len] = out);
}

// Where it can stand so its head comes to a target tile: level with it, or a row above or below. A Map, feet tile -> target.
export function headSpots(g, sp, targets) {
  const d = reach(SPECIES[sp].body[0]), out = new Map();
  for (const t of targets) {
    const x = t % g.w, y = (t / g.w) | 0;
    for (const dir of [-1, 1]) for (const [u, v] of [[d, 0], [d - 1, -1], [d - 1, 1]])
      if (inside(g, x + dir * u, y + v)) { const i = idx(g, x + dir * u, y + v); if (!out.has(i)) out.set(i, t); }
  }
  return out;
}

// How many tiles two animals' bodies share with their feet on tiles i and j (0: clear of each other).
export function overlap(g, sp, i, sp2, j) {
  const [l, d] = SPECIES[sp].body, [l2, d2] = SPECIES[sp2].body, x = (l + l2) / 2 - Math.abs(i % g.w - j % g.w), y = (d + d2) / 2 - Math.abs(((i / g.w) | 0) - ((j / g.w) | 0));
  return x > 0 && y > 0 ? x * y : 0;
}
