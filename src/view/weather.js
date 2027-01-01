// How rain, storms, snow and fog look. What the sky is doing, and when, is sim/weather.js.
import { TILE } from "./display.js";
import { BUILDINGS } from "../sim/data.js";
import { hash } from "../sim/decor.js";
import { weatherAt, forceWeather, wetSky } from "../sim/weather.js";
import { clutter } from "./ground.js";
import { S_PATH, S_STAFF, S_FENCE, W_NONE } from "../sim/config.js";

export { weatherAt, forceWeather };
// What it does to the daylight: a tint on top of the hour's, and how far the lamps come on.
const GLOOM = { rain: [[166, 180, 206], 0.5], storm: [[92, 104, 142], 0.8], snow: [[214, 222, 238], 0.3], fog: [[222, 228, 232], 0.4] };
export function gloom({ kind, amount }) {
  const g = GLOOM[kind];
  return g ? { tint: g[0].map(c => 255 + (c - 255) * amount), lit: g[1] * amount } : { tint: [255, 255, 255], lit: 0 };
}

// Lightning: how bright the flash is now, 0 to 1. Each stretch of BOLT.every seconds may hold one: a flicker, then the flash itself, fading.
const BOLT = { every: 6, odds: 0.7 };
export function flashAt({ kind, amount }, t) {
  const n = Math.floor(t / BOLT.every) % 9973;
  if (kind !== "storm" || amount < 0.5 || hash(n, 1217) > BOLT.odds) return 0;
  const s = t % BOLT.every - hash(n, 1511) * (BOLT.every - 1.2), power = 0.65 + hash(n, 1801) * 0.35;   // seconds since it struck
  return s < 0 || s > 0.75 ? 0 : power * (s < 0.08 ? 0.5 : s < 0.2 ? 0.12 : s < 0.3 ? 1 : 1 - (s - 0.3) / 0.45);
}

// ---- what falls ----
// Each layer is a square of drops that repeats over the park and slides along, so it stays with the ground when you pan.
const SIZE = 256, LEVELS = 5;
const RAIN = [{ n: 150, len: 7, color: "#b9d0e659", v: [-90, 360] }, { n: 110, len: 11, color: "#d6e6f58c", v: [-120, 480] }];   // v: map px a second; the slant follows it
const STORM = [{ n: 260, len: 10, color: "#a9c2de66", v: [-230, 520] }, { n: 210, len: 16, color: "#d6e6f58c", v: [-300, 680] }];
const SNOW = [{ n: 210, px: 1, color: "#e6eef8b0", v: [-7, 20], sway: 5 }, { n: 110, px: 2, color: "#ffffffe6", v: [-12, 34], sway: 8 }];
const sheets = new Map();
function sheet(key, size, make) {
  if (!sheets.has(key)) { const c = document.createElement("canvas"); c.width = size; c.height = size; make(c.getContext("2d")); sheets.set(key, c); }
  return sheets.get(key);
}
const dots = (q, n, seed, put) => {   // put draws one at x, y; those over an edge come back in on the other side
  for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, seed) * SIZE), y = Math.floor(hash(i + 7919, seed) * SIZE); for (const u of [0, SIZE]) for (const v of [0, SIZE]) put(q, x - u, y - v); }
};
// Cover the view with a sheet slid by dx, dy map pixels.
function slide(ctx, cam, c, size, dx, dy) {
  const z = cam.zoom, mod = v => ((Math.round(v) % size) + size) % size, W = ctx.canvas.width, H = ctx.canvas.height;
  const X = Math.floor((cam.x - mod(dx)) / size) * size + mod(dx), Y = Math.floor((cam.y - mod(dy)) / size) * size + mod(dy);
  for (let y = Y; (y - cam.y) * z < H; y += size) for (let x = X; (x - cam.x) * z < W; x += size) ctx.drawImage(c, Math.round((x - cam.x) * z), Math.round((y - cam.y) * z), size * z, size * z);
}
const FOG = { size: 512, layers: [[7, 2, 0.75], [-4, 1, 0.6]], steps: 7, color: [226, 233, 236] };   // [px a second across, down, how thick]
function fogSheet(k) {
  return sheet("fog" + k, FOG.size, q => {
    const S = FOG.size, im = q.createImageData(S, S), noise = smooth(S, [128, 64, 32], 31 + k * 17);
    for (let i = 0; i < S * S; i++) {
      const v = Math.round(Math.max(0, Math.min(1, (noise[i] - 0.32) * 2.4)) * FOG.steps) / FOG.steps;   // in steps, like the pools of light
      [im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2], im.data[i * 4 + 3]] = [...FOG.color, 14 + 176 * v];
    }
    q.putImageData(im, 0, 0);
  });
}
// Smooth random hills, 0 to 1, that repeat every `size`. cells: the widths of the bumps, biggest first, each half as strong.
function smooth(size, cells, seed) {
  const out = new Float32Array(size * size); let whole = 0;
  cells.forEach((cell, k) => {
    const n = size / cell, amp = 0.5 ** k, at = (x, y) => hash((x % n) + seed * 101, (y % n) + k * 53 + seed); whole += amp;
    for (let y = 0; y < size; y++) {
      const v = y / cell, v0 = Math.floor(v), b = (v - v0) ** 2 * (3 - 2 * (v - v0));
      for (let x = 0; x < size; x++) {
        const u = x / cell, u0 = Math.floor(u), a = (u - u0) ** 2 * (3 - 2 * (u - u0));
        const top = at(u0, v0) * (1 - a) + at(u0 + 1, v0) * a, low = at(u0, v0 + 1) * (1 - a) + at(u0 + 1, v0 + 1) * a;
        out[y * size + x] += amp * (top * (1 - b) + low * b);
      }
    }
  });
  return out.map(v => v / whole);
}
// The air: over everything standing, under the hour's light. t: seconds on the view's clock.
export function drawAir(ctx, cam, { kind, amount }, t) {
  if (!amount) return;
  const level = Math.ceil(amount * LEVELS) / LEVELS;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (wetSky(kind)) (kind === "storm" ? STORM : RAIN).forEach((l, k) => slide(ctx, cam, sheet(kind + k + level, SIZE, q => {
    q.fillStyle = l.color;
    dots(q, l.n * level, 100 + k, (q, x, y) => { for (let j = 0; j < l.len; j++) q.fillRect(x + Math.round(j * l.v[0] / l.v[1]), y + j, 1, 1); });
  }), SIZE, l.v[0] * t, l.v[1] * t));
  if (kind === "snow") SNOW.forEach((l, k) => slide(ctx, cam, sheet("snow" + k + level, SIZE, q => { dots(q, l.n * level, 200 + k, (q, x, y) => { q.fillStyle = "#8fa5c480"; q.fillRect(x, y + 1, l.px, l.px); q.fillStyle = l.color; q.fillRect(x, y, l.px, l.px); }); }),
    SIZE, l.v[0] * t + Math.sin(t * 0.8 + k * 2) * l.sway, l.v[1] * t));
  if (kind === "fog") FOG.layers.forEach(([u, v, thick], k) => { ctx.globalAlpha = amount * thick; slide(ctx, cam, fogSheet(k), FOG.size, u * t, v * t); });
  ctx.restore();
}
// Drops landing: a tick on the ground, a ring on water. Under everyone's feet.
const DROP = { cell: 22, beat: 0.42 };
// box: only those in this part of the map, { x, y, w, h } in map pixels; left out, the whole view.
export function drawSplashes(ctx, { state }, cam, { kind, amount }, t, box) {
  if (!wetSky(kind)) return;
  const g = state.grid, z = cam.zoom, n = DROP.cell, edge = box ? 4 : 0;   // a ring reaches that far out of its square
  const { x: X0, y: Y0, w, h } = box || { x: cam.x, y: cam.y, w: ctx.canvas.width / z, h: ctx.canvas.height / z }, X1 = X0 + w + edge, Y1 = Y0 + h + edge;
  for (let v = Math.floor((Y0 - edge) / n); v * n < Y1; v++) for (let u = Math.floor((X0 - edge) / n); u * n < X1; u++) {
    const run = t / DROP.beat + hash(u, v + 37), turn = Math.floor(run), f = Math.floor((run - turn) * 4), key = turn % 997;
    if (f > 2 || hash(u + key * 13, v + 911) > amount * (kind === "storm" ? 1 : 0.8)) continue;
    const x = Math.floor((u + hash(u + key, v)) * n), y = Math.floor((v + hash(u, v + key)) * n), i = Math.floor(y / TILE) * g.w + Math.floor(x / TILE);
    if (x < 0 || y < 0 || x >= g.w * TILE || y >= g.h * TILE) continue;
    const dot = (a, b, w) => ctx.fillRect(Math.round((x + a - cam.x) * z), Math.round((y + b - cam.y) * z), w * z, z);
    ctx.fillStyle = f === 2 ? "#d6e6f566" : "#e4f0faaa";
    if (g.water[i] !== W_NONE) { if (!f) dot(0, 0, 1); else { dot(-f + 1, -1, 2 * f - 1); dot(-f - 1, 0, 1); dot(f + 1, 0, 1); dot(-f + 1, 1, 2 * f - 1); } }
    else if (!f) dot(0, 0, 1); else { dot(-f, -f, 1); dot(f, -f, 1); }
  }
}

// ---- snow on the ground ----
// Snow grows in patches over open ground, thinning toward paths and water, which stay clear. Painted a chunk at a time as chunks
// come into view, and again when the tiles change or the cover moves a step. The clutter goes back on top of it.
const CHUNK = 256, STEPS = 8, BARE = 3;   // map px, steps from none to full, px always clear beside a path
const WHITE = [240, 245, 252], DAPPLE = [224, 233, 246], EDGE = [186, 203, 226], RIM = [104, 124, 158];
const covers = new WeakMap();
let hills = null;
// Painting a chunk, or snow onto a sprite, takes a few ms, and a step changes all of them at once: so each frame only does a few, and the rest keep the last step's until their turn.
const SPEND = 3;   // ms a frame
let spent = 0;
const costing = make => { const t = performance.now(), got = make(); spent += performance.now() - t; return got; };
export function drawSnow(ctx, world, cam, cover) {
  spent = 0;
  const step = Math.round(cover * STEPS); if (!step) return;
  let m = covers.get(world);
  if (!m) { m = { chunks: new Map() }; covers.set(world, m); world.bus.on("tilesChanged", () => { for (const c of m.chunks.values()) c.look = true; }); }
  if (m.state !== world.state) { m.state = world.state; m.chunks.clear(); }
  const g = world.state.grid, z = cam.zoom, X1 = Math.min(g.w * TILE, cam.x + ctx.canvas.width / z), Y1 = Math.min(g.h * TILE, cam.y + ctx.canvas.height / z);
  for (let y = Math.max(0, Math.floor(cam.y / CHUNK)); y * CHUNK < Y1; y++) for (let x = Math.max(0, Math.floor(cam.x / CHUNK)); x * CHUNK < X1; x++) {
    const key = y * 1000 + x;
    let c = m.chunks.get(key);
    if (c && c.look) { c.look = false; if (c.on !== groundIn(world, x, y)) c = null; }   // the ground there changed: now. Only elsewhere: it's still good
    if (c ? c.step !== step && spent < SPEND : step > 1 || spent < SPEND) { c = { step, on: groundIn(world, x, y), im: costing(() => chunk(world, x * CHUNK, y * CHUNK, step / STEPS)) }; m.chunks.set(key, c); }
    if (c) ctx.drawImage(c.im, Math.round((x * CHUNK - cam.x) * z), Math.round((y * CHUNK - cam.y) * z), CHUNK * z, CHUNK * z);
  }
}
// All of the ground a chunk's picture depends on, as one string: its tiles and two past each edge.
function groundIn({ state, derived: { exOf, paved } }, cx, cy) {
  const g = state.grid, n = CHUNK / TILE, biome = new Map(state.exhibits.map(e => [e.id, e.biome])); let out = "";
  for (let y = Math.max(0, cy * n - 2); y < Math.min(g.h, (cy + 1) * n + 3); y++) for (let x = Math.max(0, cx * n - 2); x < Math.min(g.w, (cx + 1) * n + 3); x++) {
    const i = y * g.w + x; out += `${g.struct[i]}${g.water[i]}${paved.has(i) ? "p" : ""}${g.decor[i]}${biome.get(exOf[i]) || ""},`;
  }
  return out;
}
function chunk(world, X0, Y0, cover) {
  hills = hills || smooth(CHUNK, [64, 16, 4], 5);
  const { state: { grid: g }, derived: { exOf, paved } } = world, S = CHUNK + 1, on = new Uint8Array(S * S);   // a row more, to find the lower edges
  const wet = i => g.water[i] !== W_NONE, clear = (x, y) => {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return false;
    const i = y * g.w + x;
    return g.struct[i] === S_PATH || g.struct[i] === S_STAFF || paved.has(i) || wet(i) || (g.struct[i] === S_FENCE && ((x && wet(i - 1)) || (x < g.w - 1 && wet(i + 1)) || (y && wet(i - g.w)) || (y < g.h - 1 && wet(i + g.w))));
  };
  for (let ty = 0; ty <= CHUNK / TILE; ty++) for (let tx = 0; tx <= CHUNK / TILE; tx++) {
    const x = X0 / TILE + tx, y = Y0 / TILE + ty;
    if (x >= g.w || y >= g.h || clear(x, y)) continue;
    const near = []; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if ((u || v) && clear(x + u, y + v)) near.push([u, v]);
    const full = 0.22 + cover * (exOf[y * g.w + x] ? 0.5 : 0.62);   // pens keep more of their own ground showing
    for (let b = 0; b < TILE && ty * TILE + b < S; b++) for (let a = 0; a < TILE && tx * TILE + a < S; a++) {
      let d = 9;
      for (const [u, v] of near) d = Math.min(d, Math.hypot(u < 0 ? a + 1 : u ? TILE - a : 0, v < 0 ? b + 1 : v ? TILE - b : 0));
      const px = tx * TILE + a, py = ty * TILE + b;
      if (d > BARE && hills[(py % CHUNK) * CHUNK + px % CHUNK] < full - (9 - d) * 0.05) on[py * S + px] = 1;
    }
  }
  const c = document.createElement("canvas"); c.width = c.height = CHUNK;
  const q = c.getContext("2d"), im = q.createImageData(CHUNK, CHUNK);
  for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) {
    if (!on[y * S + x]) continue;
    const k = (y * CHUNK + x) * 4, col = !on[(y + 1) * S + x] ? EDGE : hills[((y * 2 + 90) % CHUNK) * CHUNK + (x + 40) % CHUNK] > 0.6 ? DAPPLE : WHITE;
    im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255;
  }
  q.putImageData(im, 0, 0);
  clutter(q, world, X0, Y0, CHUNK);
  return c;
}

// ---- snow on what stands ----
// A copy of a sprite with snow on whatever faces up: its top edges and, on plants, the tops of its clumps, which the art lights.
const capped = [null, new Map(), new Map()];   // by how deep it lies: path -> picture
export const SNOWS_ON = /^art\/(plants|rocks|fences|buildings)\/(?!ball|jet|crates|cart|feeder|water-|snowy|wallow|shelter-rock-l)/;   // the Snow Cave has its own
const WALLS = new Map(Object.values(BUILDINGS).filter(d => d.views?.side?.wall).map(d => [d.views.side.sprite, d.views.side]));   // a shelter end-on: all of it above its wall (px) is roof, whatever that's made of; on rock (ledges) it thins out down the face to the palest ledges
export function snowOn(path, im, cover) {
  const deep = cover > 0.6 ? 2 : cover > 0.25 ? 1 : 0; if (!deep) return im;
  const had = capped[deep].get(path); if (had) return had;
  if (spent >= SPEND) return capped[3 - deep].get(path) || im;   // its turn comes
  const c = costing(() => capIt(path, im, deep)); capped[deep].set(path, c); return c;
}
function capIt(path, im, deep) {
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = c.naturalWidth = w; c.height = c.naturalHeight = h;
  const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, 0);
  const pic = q.getImageData(0, 0, w, h), src = pic.data.slice(), out = pic.data, solid = (x, y) => y >= 0 && y < h && src[(y * w + x) * 4 + 3] > 127, any = (x, y) => y >= 0 && src[(y * w + x) * 4 + 3] > 12;   // any: something there, if only glass
  const lum = (x, y) => { const k = (y * w + x) * 4; return src[k] * 0.3 + src[k + 1] * 0.59 + src[k + 2] * 0.11; };
  const put = (x, y, col) => { if (solid(x, y)) { const k = (y * w + x) * 4; out[k] = col[0]; out[k + 1] = col[1]; out[k + 2] = col[2]; } };
  // Then what faces up inside the outline: a plant's brightest leaves, a rock's brightest stone, a building's green roof.
  const kind = path.split("/")[1], greenish = (x, y) => { const k = (y * w + x) * 4; return src[k + 1] > src[k] + 4 || src[k + 2] > src[k] + 4; };
  const wall = WALLS.get(path), takes = (x, y) => wall ? (wall.ledges ? lum(x, y) > Math.min(168, 168 + (y - h + wall.wall) * 1.6) : y < h - wall.wall) : eaves && y >= eaves[x] ? false : kind === "rocks" ? y < h * 0.7 : kind !== "fences" && greenish(x, y) && y < h * (kind === "plants" ? 0.86 : 0.62), lums = [];
  // A shelter's roof stops at the first bit of wall under it (black outline isn't wall): steel and vents further down stay bare.
  const eaves = path.includes("/shelter-") ? Array.from({ length: w }, (_, x) => { let y = 0, wall = 0; while (y < h && wall < 3) { if (!solid(x, y) || greenish(x, y)) wall = 0; else if (lum(x, y) > 45) wall++; y++; } return y; }) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && takes(x, y)) lums.push(lum(x, y));
  lums.sort((a, b) => a - b);
  const part = v => lums[Math.floor((lums.length - 1) * v)], roof = kind === "buildings", bright = part(roof ? 0.12 : deep > 1 ? 0.66 : 0.84), top = part(0.9);
  hills = hills || smooth(CHUNK, [64, 16, 4], 5);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    if (!solid(x, y)) continue;
    if (!any(x, y - 1) && solid(x, y + 2)) {   // a top edge thick enough to hold some
      const n = deep + (hash(x >> 1, y) < 0.5 ? 1 : 0);
      put(x, y, RIM);   // keeps its outline against the white behind it
      for (let j = 1; j <= n; j++) put(x, y + j, WHITE);
      put(x, y + n + 1, EDGE);
    } else if (lums.length && takes(x, y) && lum(x, y) > bright && (!roof || hills[(y * 2 % CHUNK) * CHUNK + x % CHUNK] < (deep > 1 ? 0.62 : 0.42)))
      put(x, y, lum(x, y) >= top ? WHITE : roof && lum(x, y) < part(0.4) ? EDGE : DAPPLE);
  }
  q.putImageData(pic, 0, 0);
  return c;
}

// ---- umbrellas ----
// Whether this guest has put theirs up: some don't mind a drizzle.
export const brollyUp = (id, { kind, amount }) => wetSky(kind) && amount >= 0.15 + hash(id, 71) * 0.25;
