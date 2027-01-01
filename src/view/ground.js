// The ground: lawn, biome fills with their details, water with its banks, and paths. Painted once at one pixel a pixel onto
// a canvas the size of the map, and again only where the tiles change. Sheets from tools/sprites/ground.py, which has the layout.
import { TILE } from "./display.js";
import { changedBox, groundLayers } from "./changes.js";
import { S_PATH, S_STAFF, S_FENCE, W_NONE, W_DEEP } from "../sim/config.js";
import { BIOMES, DECOR, PARK_GROUND, PARK_WATER } from "../sim/data.js";
import { hash, placedDecor, wildDecor } from "../sim/decor.js";

const KINDS = [{ ground: PARK_GROUND, water: PARK_WATER }, ...Object.values(BIOMES)], KIND = Object.fromEntries(Object.keys(BIOMES).map((b, i) => [b, i + 1]));
const HALF = TILE / 2, CELL = 32, PATCHES = 256;
const PATH_ROW = [[S_PATH, 0, "#dcc798"], [S_STAFF, 1, "#b9b7aa"]];

const load = name => { const im = new Image(); im.onload = () => { im.ready = true; version++; }; im.src = `art/ground/${name}.png`; return im; };
let version = 0, art = null;
const maps = new WeakMap();   // world -> its painted ground

export function groundCanvas(world) {
  art = art || { terrain: load("terrain"), details: load("details"), patches: load("patches"), shore: load("shore") };
  let m = maps.get(world);
  if (!m) { m = { canvas: document.createElement("canvas"), version: -1, shore: [], open: [] }; maps.set(world, m); world.bus.on("tilesChanged", () => { m.dirty = true; }); }
  if (m.version !== version || m.dirty) {
    if (m.version !== version) m.seen = null;   // a sheet arrived: all of it
    m.version = version; m.dirty = false;
    const box = changedBox(m, world.state.grid, groundLayers(world)); if (box) paint(m, world, box);
  }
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

// Paint the box of tiles that changed, and as far past it as a tile's look reaches: three for the water's edge round a fence, two for clutter.
const REACH = 3;
function paint(m, world, box) {
  const canvas = m.canvas;
  const { state, derived: { exOf } } = world, g = state.grid, { terrain, patches } = art;
  const x0 = Math.max(0, box.x0 - REACH), y0 = Math.max(0, box.y0 - REACH), x1 = Math.min(g.w, box.x1 + REACH), y1 = Math.min(g.h, box.y1 + REACH), kept = s => s.x < x0 || s.y < y0 || s.x >= x1 || s.y >= y1;
  if (canvas.width !== g.w * TILE || canvas.height !== g.h * TILE) { canvas.width = g.w * TILE; canvas.height = g.h * TILE; }
  m.shore = m.shore.filter(kept); m.open = m.open.filter(kept);
  const ctx = canvas.getContext("2d"), kindOf = new Map([[0, 0], ...state.exhibits.map(e => [e.id, KIND[e.biome]])]);
  const at = (x, y) => Math.max(0, Math.min(g.h - 1, y)) * g.w + Math.max(0, Math.min(g.w - 1, x));
  ctx.save(); ctx.beginPath(); ctx.rect(x0 * TILE, y0 * TILE, (x1 - x0) * TILE, (y1 - y0) * TILE); ctx.clip();
  ctx.fillStyle = PARK_GROUND; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0000000a"; for (let y = 2; y < g.h; y += 4) ctx.fillRect(0, y * TILE, canvas.width, 2 * TILE);   // mowed stripes
  // Is this tile water at least `deep`, for exhibit `ex`? A fence beside its water counts, so the water runs in under it.
  // Sea pens are left dry here: their water is a tank of its own (sea.js).
  const seas = new Set(state.exhibits.filter(e => BIOMES[e.biome].sea).map(e => e.id));
  const wet = (i, ex, deep) => {
    if (seas.has(ex)) return false;
    const ok = j => exOf[j] === ex && g.struct[j] !== S_FENCE && (deep ? g.water[j] === W_DEEP : g.water[j] !== W_NONE);
    if (g.struct[i] !== S_FENCE) return ok(i);
    const x = i % g.w, y = (i / g.w) | 0;
    const beside = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
    if (beside.some(ok)) return true;
    return !beside.some(j => exOf[j] === ex && g.struct[j] !== S_FENCE)   // a corner post only meets its pen diagonally
      && [at(x - 1, y - 1), at(x + 1, y - 1), at(x - 1, y + 1), at(x + 1, y + 1)].some(ok);
  };
  // Pens and water, a quarter tile at a time. A quarter lies in the 16 px cell centred on its own corner of the tile.
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let q = 0; q < 4; q++) {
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
      if (!deep && n && g.struct[y * g.w + x] !== S_FENCE) m.shore.push({ x, y, X, Y, sx: n * TILE + (right ? 0 : HALF), sy: low ? 0 : HALF, kind, off: hash(cx * 7 + 3, cy * 13 + 5) });
      if (terrain.ready) ctx.drawImage(terrain, n * TILE + (right ? 0 : HALF), (2 + 2 * kind + deep) * TILE + (low ? 0 : HALF), HALF, HALF, X, Y, HALF, HALF);
      else if (wet(i, ex, deep)) { ctx.fillStyle = KINDS[kind].water[deep]; ctx.fillRect(X, Y, HALF, HALF); }
    }
  }
  // Water with water on both sides has room for a ripple.
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * g.w + x;
    if (g.water[i] !== W_NONE && g.water[at(x - 1, y)] !== W_NONE && g.water[at(x + 1, y)] !== W_NONE) m.open.push({ x, y, kind: kindOf.get(exOf[i]) || 0, deep: g.water[i] === W_DEEP ? 1 : 0 });
  }
  // Clutter: what the player placed, and what grows by itself elsewhere.
  if (art.details.ready) for (const { x, y, row, col } of clutterOf(world, Math.max(0, x0 - 2), Math.max(0, y0 - 2), Math.min(g.w, x1 + 2), Math.min(g.h, y1 + 2))) drawDetail(ctx, row, col, x * TILE, y * TILE, 1);
  // Paths go on last: their kerbs lie a little outside their tiles.
  for (const [struct, row, flat] of PATH_ROW) for (let y = y0 - 1; y < y1; y++) for (let x = x0 - 1; x < x1; x++) {
    const n = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)].reduce((n, j) => n * 2 + ((world.derived.paved.get(j) || g.struct[j]) === struct ? 1 : 0), 0);
    if (n && terrain.ready) ctx.drawImage(terrain, n * TILE, row * TILE, TILE, TILE, x * TILE + HALF, y * TILE + HALF, TILE, TILE);
    else if (n & 8 && x >= 0 && y >= 0) { ctx.fillStyle = flat; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); }
  }
  ctx.restore();
}

// Paths not laid yet (on: a set of tiles) as they'd look, joined to what's there. sx, sy: map pixels to screen.
export function sketchPath(ctx, world, struct, on, sx, sy, z) {
  const g = world.state.grid, [, row, flat] = PATH_ROW.find(r => r[0] === struct), terrain = art && art.terrain, cells = new Set();
  for (const i of on) for (const v of [-1, 0]) for (const u of [-1, 0]) cells.add(`${i % g.w + u},${((i / g.w) | 0) + v}`);
  const paved = (x, y) => { if (x < 0 || y < 0 || x >= g.w || y >= g.h) return false; const i = y * g.w + x; return on.has(i) || (world.derived.paved.get(i) || g.struct[i]) === struct; };
  if (!terrain || !terrain.ready) { ctx.fillStyle = flat; for (const i of on) ctx.fillRect(sx((i % g.w) * TILE), sy(((i / g.w) | 0) * TILE), TILE * z, TILE * z); return; }
  for (const c of cells) {
    const [x, y] = c.split(",").map(Number), n = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].reduce((n, p) => n * 2 + (paved(...p) ? 1 : 0), 0);
    ctx.drawImage(terrain, n * TILE, row * TILE, TILE, TILE, sx(x * TILE + HALF), sy(y * TILE + HALF), TILE * z, TILE * z);
  }
}

// The clutter in a square of the map: its top left corner and size in map pixels. Also what the snow puts back on top (weather.js).
export function clutter(ctx, world, X0, Y0, size) {
  if (!art || !art.details.ready) return;
  const g = world.state.grid;
  const from = v => Math.max(0, v / TILE - 1), to = (v, n) => Math.min(n, (v + size) / TILE + 2);   // pieces are bigger than their tile
  for (const { x, y, row, col } of clutterOf(world, from(X0), from(Y0), to(X0, g.w), to(Y0, g.h))) drawDetail(ctx, row, col, x * TILE - X0, y * TILE - Y0, 1);
}
// What's washed up on a beach lies any way round: a row of the sheet a turn, the first its ground's own and the rest after all the grounds' (tools/sprites/ground.py).
// low: how many px high it lies, by its column, for a shadow that hugs it. Ordinary clutter stands up and has none.
const TURNS = 8, TURNED = { [KIND.coastal]: { from: Object.keys(KIND).length + 1, low: [2, 2, 2, 1, 1, 1, 3, 3, 3, 1, 1, 1] } };
function lying(row, col, x, y) {
  const d = TURNED[row]; if (!d) return { row };
  const t = Math.floor(hash(x * 13 + 401, y * 29 + 83) * TURNS);
  return { row: t ? d.from + t - 1 : row, low: d.low[col] };
}
// The clutter lying in a box of tiles, by its row and column in the sheet: what the player placed, and what grows by itself.
export function clutterOf({ state, derived: { exOf } }, x0 = 0, y0 = 0, x1 = state.grid.w, y1 = state.grid.h) {
  const g = state.grid, kindOf = new Map(state.exhibits.map(e => [e.id, KIND[e.biome]])), out = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * g.w + x, own = placedDecor(g, i);
    if (g.struct[i] || g.water[i]) continue;
    if (own) { const d = DECOR[own.type]; if (d.from) out.push({ x, y, row: KIND[d.from] || 0, col: d.looks[own.look] }); continue; }   // the rest stand up (renderer.js)
    const look = wildDecor(g, exOf, i);
    if (look >= 0) out.push({ x, y, col: look, ...lying(kindOf.get(exOf[i]) || 0, look, x, y) });
  }
  return out;
}
export const detailArt = () => (art && art.details.ready ? { im: art.details, cell: CELL } : null);

// A piece of clutter on the tile whose top left corner is at px, py: by its row and column in the sheet, or by its type and look.
const drawDetail = (ctx, row, col, px, py, z) => { if (art && art.details.ready) ctx.drawImage(art.details, col * CELL, row * CELL, CELL, CELL, px + (HALF - CELL / 2) * z, py + (TILE - 2 - CELL) * z, CELL * z, CELL * z); };
export const drawDecor = (ctx, type, look, px, py, z) => drawDetail(ctx, KIND[DECOR[type].from] || 0, DECOR[type].looks[look], px, py, z);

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
