// The ground: lawn, biome fills with their details, water with its banks, and paths. Painted once at one pixel a pixel onto
// a canvas the size of the map, and again only after the tiles change. Sheets from tools/sprites/ground.py, which has the layout.
import { TILE } from "./display.js";
import { S_PATH, S_STAFF, S_FENCE, W_NONE, W_DEEP } from "../sim/config.js";
import { BIOMES, PARK_GROUND, PARK_WATER } from "../sim/data.js";

const KINDS = [{ ground: PARK_GROUND, water: PARK_WATER }, ...Object.values(BIOMES)], KIND = Object.fromEntries(Object.keys(BIOMES).map((b, i) => [b, i + 1]));
const HALF = TILE / 2, DETAILS = 12, CELL = 32, PATCHES = 256;
const SPREAD = [[3, 2], [1, 1]];   // a detail keeps this many tiles across and down clear of others: park, pens
const PATH_ROW = [[S_PATH, 0, "#dcc798"], [S_STAFF, 1, "#b9b7aa"]];
// A stable per-tile number, so ground detail never moves between frames or loads.
export const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const load = name => { const im = new Image(); im.onload = () => { im.ready = true; version++; }; im.src = `art/ground/${name}.png`; return im; };
let version = 0, art = null;
const maps = new WeakMap();   // world -> its painted ground

export function groundCanvas(world) {
  art = art || { terrain: load("terrain"), details: load("details"), patches: load("patches"), shore: load("shore") };
  let m = maps.get(world);
  if (!m) { m = { canvas: document.createElement("canvas"), version: -1 }; maps.set(world, m); world.bus.on("tilesChanged", () => { m.version = -1; }); }
  if (m.version !== version) { m.version = version; paint(m, world); }
  return m.canvas;
}

// What a fence tile's quarter shows: the pen beside it on that side, or itself (the park).
function owner(g, exOf, x, y, dx, dy) {
  if (g.struct[y * g.w + x] !== S_FENCE) return y * g.w + x;
  for (const [u, v] of [[x + dx, y], [x, y + dy], [x + dx, y + dy]]) {
    const i = v * g.w + u;
    if (u >= 0 && v >= 0 && u < g.w && v < g.h && exOf[i] && g.struct[i] !== S_FENCE) return i;
  }
  return y * g.w + x;
}

function paint(m, world) {
  const canvas = m.canvas; m.shore = []; m.open = [];
  const { state, derived: { exOf } } = world, g = state.grid, { terrain, details, patches } = art;
  canvas.width = g.w * TILE; canvas.height = g.h * TILE;
  const ctx = canvas.getContext("2d"), kindOf = new Map([[0, 0], ...state.exhibits.map(e => [e.id, KIND[e.biome]])]);
  const at = (x, y) => Math.max(0, Math.min(g.h - 1, y)) * g.w + Math.max(0, Math.min(g.w - 1, x));
  ctx.fillStyle = PARK_GROUND; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0000000a"; for (let y = 2; y < g.h; y += 4) ctx.fillRect(0, y * TILE, canvas.width, 2 * TILE);   // mowed stripes
  // Is this tile water at least `deep`, for exhibit `ex`? A fence beside its water counts, so the water runs in under it.
  const wet = (i, ex, deep) => {
    const ok = j => exOf[j] === ex && g.struct[j] !== S_FENCE && (deep ? g.water[j] === W_DEEP : g.water[j] !== W_NONE);
    if (g.struct[i] !== S_FENCE) return ok(i);
    const x = i % g.w, y = (i / g.w) | 0;
    const beside = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
    if (beside.some(ok)) return true;
    return !beside.some(j => exOf[j] === ex && g.struct[j] !== S_FENCE)   // a corner post only meets its pen diagonally
      && [at(x - 1, y - 1), at(x + 1, y - 1), at(x - 1, y + 1), at(x + 1, y + 1)].some(ok);
  };
  // Pens and water, a quarter tile at a time. A quarter lies in the 16 px cell centred on its own corner of the tile.
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) for (let q = 0; q < 4; q++) {
    const right = q & 1, low = q >> 1, i = owner(g, exOf, x, y, right ? 1 : -1, low ? 1 : -1), ex = exOf[i], kind = kindOf.get(ex) || 0;
    const X = x * TILE + right * HALF, Y = y * TILE + low * HALF, cx = x - 1 + right, cy = y - 1 + low;   // the cell's top left tile
    if (kind) {
      ctx.fillStyle = KINDS[kind].ground; ctx.fillRect(X, Y, HALF, HALF);
      if (patches.ready) ctx.drawImage(patches, X % PATCHES, Y % PATCHES, HALF, HALF, X, Y, HALF, HALF);
    }
    const corners = [at(cx, cy), at(cx + 1, cy), at(cx, cy + 1), at(cx + 1, cy + 1)];
    for (const deep of [0, 1]) {
      const n = corners.reduce((n, j) => n * 2 + (wet(j, ex, deep) ? 0 : 1), 0);
      if (n === 15) break;
      if (!deep && n && g.struct[y * g.w + x] !== S_FENCE) m.shore.push({ X, Y, sx: n * TILE + (right ? 0 : HALF), sy: low ? 0 : HALF, kind, off: hash(cx * 7 + 3, cy * 13 + 5) });
      if (terrain.ready) ctx.drawImage(terrain, n * TILE + (right ? 0 : HALF), (2 + 2 * kind + deep) * TILE + (low ? 0 : HALF), HALF, HALF, X, Y, HALF, HALF);
      else if (wet(i, ex, deep)) { ctx.fillStyle = KINDS[kind].water[deep]; ctx.fillRect(X, Y, HALF, HALF); }
    }
  }
  // Water with water on both sides has room for a ripple.
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    if (g.water[i] !== W_NONE && g.water[at(x - 1, y)] !== W_NONE && g.water[at(x + 1, y)] !== W_NONE) m.open.push({ x, y, kind: kindOf.get(exOf[i]) || 0, deep: g.water[i] === W_DEEP ? 1 : 0 });
  }
  // Details stand on open ground, clear of anything beside, above or below them. A tile has one when its number is the
  // highest around, which spaces them out evenly.
  const top = (x, y, [rx, ry]) => { const n = hash(x + 911, y); for (let v = -ry; v <= ry; v++) for (let u = -rx; u <= rx; u++) if (hash(x + u + 911, y + v) > n) return false; return true; };
  if (details.ready) for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    const i = y * g.w + x, kind = kindOf.get(exOf[i]) || 0, open = j => !g.struct[j] && !g.water[j] && exOf[j] === exOf[i];
    if (![i, i - 1, i + 1, i - g.w, i + g.w].every(open) || !top(x, y, SPREAD[kind ? 1 : 0])) continue;
    ctx.drawImage(details, Math.floor(hash(x * 31 + 7, y * 17 + 577) * DETAILS) * CELL, kind * CELL, CELL, CELL, x * TILE + HALF - CELL / 2, y * TILE + TILE - 2 - CELL, CELL, CELL);
  }
  // Paths go on last: their kerbs lie a little outside their tiles.
  for (const [struct, row, flat] of PATH_ROW) for (let y = -1; y < g.h; y++) for (let x = -1; x < g.w; x++) {
    const n = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)].reduce((n, j) => n * 2 + (g.struct[j] === struct ? 1 : 0), 0);
    if (n && terrain.ready) ctx.drawImage(terrain, n * TILE, row * TILE, TILE, TILE, x * TILE + HALF, y * TILE + HALF, TILE, TILE);
    else if (n & 8 && x >= 0 && y >= 0) { ctx.fillStyle = flat; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); }
  }
}

// Moving water, drawn over the painted ground: ripples that open, drift and fade, and light lapping along the banks. Each
// spot runs on its own beat. t: seconds on the view's clock. at: map pixels to screen. Only what's in view is drawn.
const BEAT = 0.2, ROUND = 24;   // seconds a step, steps between a spot's ripples
const RIPPLE = [[[2, 0, 2]], [[1, 0, 4]], [[1, 0, 4], [0, 1, 1], [5, 1, 1]], [[0, 0, 6], [-1, 1, 1], [6, 1, 1]], [[-1, 0, 3], [4, 0, 3], [-2, 1, 1], [7, 1, 1]], [[-2, 1, 2], [6, 1, 2]]];   // [x, y, width] runs a step
const LAP = [0, 0, 1, 1, 2, 2, 3];
export function drawWater(ctx, world, t, view, sx, sy, z) {
  const m = maps.get(world), step = Math.floor(t / BEAT), im = art.shore;
  const seen = (X, Y) => X > view.x - TILE && X < view.x + view.w && Y > view.y - TILE && Y < view.y + view.h;
  if (im.ready) for (const s of m.shore) {
    const f = LAP[(step + Math.floor(s.off * ROUND)) % ROUND];
    if (f !== undefined && seen(s.X, s.Y)) ctx.drawImage(im, s.sx, (s.kind * 4 + f) * TILE + s.sy, HALF, HALF, sx(s.X), sy(s.Y), HALF * z, HALF * z);
  }
  for (const { x, y, kind, deep } of m.open) {
    if (!seen(x * TILE, y * TILE)) continue;
    const s = step + Math.floor(hash(x * 5 + 1, y * 3 + 2) * ROUND), f = Math.floor((s % ROUND) / 2), turn = Math.floor(s / ROUND) % 3;
    if (f >= RIPPLE.length || hash(x + turn * 41, y + turn * 67) > 0.3) continue;
    ctx.fillStyle = LIT[kind][deep];
    const X = x * TILE + 3 + Math.floor(hash(x, y + turn) * 5) + (f >> 1), Y = y * TILE + 3 + Math.floor(hash(x + turn, y + 9) * 9);
    for (const [u, v, w] of RIPPLE[f]) ctx.fillRect(sx(X + u), sy(Y + v), w * z, z);
  }
}
const light = h => "#" + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v + (255 - v) * 0.24).toString(16).padStart(2, "0"); }).join("");
const LIT = KINDS.map(k => k.water.map(light));

// A sea wall holds its pen's floor up at the wall's height: fill a strip with it. floor: { biome, level: 0 ground, 1 shallow,
// 2 deep }; x, y, w, h in map pixels, drawn at px, py times z.
export function drawFloor(ctx, floor, x, y, w, h, px, py, z) {
  const kind = KIND[floor.biome], k = KINDS[kind], im = art && art.terrain;
  ctx.fillStyle = floor.level ? k.water[floor.level - 1] : k.ground; ctx.fillRect(px, py, Math.round(w * z), Math.round(h * z));
  if (!floor.level || !im || !im.ready) return;
  for (let v = y; v < y + h;) {   // in step with the water beside it, whose cells start half a tile in
    const sy = (((v + HALF) % TILE) + TILE) % TILE, n = Math.min(TILE - sy, y + h - v);
    ctx.drawImage(im, (x + HALF) % TILE, (1 + 2 * kind + floor.level) * TILE + sy, w, n, px, py + Math.round((v - y) * z), Math.round(w * z), Math.round(n * z));
    v += n;
  }
}
