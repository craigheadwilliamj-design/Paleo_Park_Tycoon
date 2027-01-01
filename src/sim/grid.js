// The tile grid: a few flat typed-array layers, saved as they are. Only commands (world.js) write to it.
import { S_NONE, S_PATH, S_FENCE, S_BUILDING, S_STAFF, W_NONE, W_DEEP, F_GATE } from "./config.js";
import { FENCE_IDS, BUILDINGS } from "./data.js";

export function newGrid(w, h) {
  const n = w * h;
  return {
    w, h,
    water: new Uint8Array(n),     // W_NONE, W_SHALLOW, W_DEEP
    struct: new Uint8Array(n),    // S_NONE, S_PATH, S_FENCE, S_BUILDING, S_STAFF
    fence: new Uint8Array(n),     // fence type: index into FENCE_IDS, plus 1 (0 = none)
    cond: new Uint8Array(n),      // fence condition 0 to 100
    flags: new Uint8Array(n),     // F_GATE, F_CHUTE
    bld: new Int32Array(n),       // building id standing on the tile (0 = none)
    decor: new Uint16Array(n),    // ground clutter (decor.js)
    ex: new Int32Array(n),        // the exhibit the tile last belonged to (exhibits.js keeps it)
  };
}

export const inside = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h;
export const idx = (g, x, y) => y * g.w + x;
export const xy = (g, i) => [i % g.w, (i / g.w) | 0];
export const fenceId = (g, i) => (g.fence[i] ? FENCE_IDS[g.fence[i] - 1] : null);
export const isFence = (g, i) => g.struct[i] === S_FENCE;
export const isPath = (g, i) => g.struct[i] === S_PATH;
export const isGate = (g, i) => g.struct[i] === S_FENCE && (g.flags[i] & F_GATE) !== 0;

// The four neighbours of tile i, as tile indexes.
export function neighbours(g, i) {
  const x = i % g.w, y = (i / g.w) | 0, out = [];
  if (x > 0) out.push(i - 1);
  if (x < g.w - 1) out.push(i + 1);
  if (y > 0) out.push(i - g.w);
  if (y < g.h - 1) out.push(i + g.w);
  return out;
}

// The same without making a list, for searches over the whole map: fills `out` (4 long) and returns how many.
export function beside(g, i, out) {
  const x = i % g.w; let n = 0;
  if (x > 0) out[n++] = i - 1;
  if (x < g.w - 1) out[n++] = i + 1;
  if (i >= g.w) out[n++] = i - g.w;
  if (i < g.w * (g.h - 1)) out[n++] = i + g.w;
  return n;
}

// Buildings turn in quarter turns, clockwise: rot 0 has its front on the south edge (the way the art is drawn), 1 west, 2 north, 3 east.
// A turned building swaps its width and height; a turned plant only flips. People use it only from the tiles just past its front edge, unless its type has anySide.
export const FACING = ["south", "west", "north", "east"];
// Whether turning a type changes anything: not one that's used from any side and has only the one picture (a dish, a lamp, a ball).
export const turns = def => !def.fixed && (!def.anySide || !!def.plant || !def.still && def.spriteSide !== def.sprite);
// The next way round for a type (dir -1: the other way). A shelter with no picture of its end only flips.
export const nextRot = (def, rot = 0, dir = 1) => (rot + (def.den && !def.views ? 2 : dir < 0 ? 3 : 1)) & 3;
// A shelter's end is a size of its own (`views.side`): wider than its front is deep.
export const bldSize = (def, rot = 0) => (def.den ? rot & 1 && def.views ? [def.views.side.w, def.views.side.h] : [def.w, def.h] : rot & 1 && !def.plant && !def.still && !def.broad ? [def.h, def.w] : [def.w, def.h]);
// What a type is like at a turn: what's in its `views` for the side or the back in place of what it's like from the front, mirrored facing east.
const poses = new Map();
export function posed(def, rot = 0) {
  const r = rot & 3; if (!def.views || !r) return def;
  if (!poses.has(def)) {
    const side = { ...def, ...def.views.side }, W = def.w * 16, across = p => [W - p[0], ...p.slice(1)], look = f => Array.isArray(f) ? [-f[0], f[1]] : -f;
    const spots = l => l && l.map(([x, y, f, ...more]) => [W - x, y, look(f), ...more]), e = { ...side, spots: spots(side.spots), pits: spots(side.pits) };
    if (e.laps) e.laps = { ...e.laps, way: e.laps.way.map(across) };
    if (e.gear) e.gear = { ...e.gear, swings: e.gear.swings.map(across), seesaw: across(e.gear.seesaw) };
    poses.set(def, [def, side, { ...def, ...def.views.back }, e]);
  }
  return poses.get(def)[r];
}
// Is column u of its footprint a gap (def.gap)? A flipped one's gaps are flipped too.
// v: the row, counted from the back: the back wall (def.back rows) has none.
export const isGap = (def, rot, u, v = 0) => def.open ? def.open[v][rot & 1 ? def.w - 1 - u : u] === "." : !!def.gap && v >= (def.back || 0) && def.gap.includes(rot & 1 ? def.w - 1 - u : u);
// The tiles a building stands on, without its gaps, or (gaps) just those.
export function bldTiles(g, x, y, def, rot = 0, gaps = false) {
  const [w, h] = bldSize(def, rot), out = [];
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inside(g, xx, yy) && isGap(def, rot, xx - x, yy - y) === gaps) out.push(idx(g, xx, yy));
  return out;
}
// The way through a building with a `gate` (the entrance, which always faces north).
export function gateTiles(g, b) {
  const def = BUILDINGS[b.type], [from, n] = def.gate, out = [];
  for (let y = b.y; y < b.y + def.h; y++) for (let x = b.x + from; x < b.x + from + n; x++) if (g.bld[idx(g, x, y)] === b.id) out.push(idx(g, x, y));
  return out;
}
export function frontTiles(g, x, y, def, rot = 0) {
  const [w, h] = bldSize(def, rot), out = [];
  if (def.anySide) {
    const own = new Set(bldTiles(g, x, y, def, rot));
    for (const i of own) for (const j of neighbours(g, i)) if (!own.has(j) && !out.includes(j)) out.push(j);
    return out;
  }
  const r = rot & 3;
  if (r === 0 || r === 2) { const yy = r === 0 ? y + h : y - 1; for (let xx = x; xx < x + w; xx++) if (inside(g, xx, yy)) out.push(idx(g, xx, yy)); }
  else { const xx = r === 3 ? x + w : x - 1; for (let yy = y; yy < y + h; yy++) if (inside(g, xx, yy)) out.push(idx(g, xx, yy)); }
  return out;
}
// The way a building at x, y should face when nobody chose: toward a guest path for a building guests use (or the entrance),
// else toward any tile staff can stand on. Only turns that keep its footprint; south first, then the sides, north last.
export function autoRot(g, x, y, def) {
  if (def.plant) return 0;
  const turns = (def.w === def.h || def.broad ? [0, 1, 3, 2] : [0, 2]);
  const wants = def.serves || def.fixed ? (i => g.struct[i] === S_PATH) : (i => walkable(g, i, "staff"));
  return turns.find(r => frontTiles(g, x, y, def, r).some(wants)) ?? 0;
}

// A building goes down on its tiles, or comes off them. b.under: { tile: path kind } for the path it stands on, which is there again when it goes.
export function stamp(g, b, def) {
  delete b.under;
  for (const i of bldTiles(g, b.x, b.y, def, b.rot)) {
    if (def.onPath && g.struct[i] === S_PATH) (b.under = b.under || {})[i] = S_PATH;
    clearTile(g, i); g.struct[i] = S_BUILDING; g.bld[i] = b.id;
  }
}
export function lift(g, b) {
  const was = [];
  for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === b.id) { g.bld[i] = 0; g.struct[i] = (b.under && b.under[i]) || S_NONE; was.push(i); }
  return was;
}

export function setFence(g, i, id) {
  g.struct[i] = S_FENCE; g.fence[i] = FENCE_IDS.indexOf(id) + 1; g.cond[i] = 100; g.flags[i] = 0; g.water[i] = W_NONE; g.ex[i] = 0;
}
export function clearTile(g, i) {
  g.struct[i] = S_NONE; g.fence[i] = 0; g.cond[i] = 0; g.flags[i] = 0;
}

// Who may stand on a tile. Fences block everyone (staff pass gates, and climb the ladder on a tank wall: a gate that goes over it); buildings block everyone. Guests keep to guest paths;
// staff walk staff paths, guest paths and open ground.
export function walkable(g, i, who) {
  const s = g.struct[i];
  if (s === S_BUILDING) return false;
  if (s === S_FENCE) return (who === "staff" || who === "dive") && isGate(g, i);
  if (who === "dive") return true;   // an aquarist, wet or dry (staff.js keeps them to the tanks)
  if (who === "guest") return s === S_PATH;
  if (who === "staff") return g.water[i] !== W_DEEP;
  if (who === "swim") return g.water[i] !== W_NONE;
  if (who === "both") return true;
  if (who === "wade") return g.water[i] !== W_DEEP;   // a land animal big enough to walk through the shallows
  return g.water[i] === W_NONE;   // "land"
}
export { S_NONE, S_PATH, S_FENCE, S_BUILDING, S_STAFF };
