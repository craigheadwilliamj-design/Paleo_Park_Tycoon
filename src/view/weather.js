// Rain, storms, snow and fog. All of it is looks: the sim never knows. What the sky does follows from the day and the hour alone,
// so nothing is saved and a park shows the same weather after a reload.
import { TILE } from "./display.js";
import { hash } from "../sim/decor.js";
import { hourOf } from "../sim/day.js";
import { clutter } from "./ground.js";
import { S_PATH, S_STAFF, S_FENCE, W_NONE } from "../sim/config.js";

// ---- what the sky is doing ----
// The day is cut into three stretches of 8 hours from 4 AM, and each may hold one spell. odds: the share of stretches with
// one. Fog only comes with the first, so it burns off through the morning.
const SEASON_DAYS = 4, STRETCH = 8, FROM = 4, RAMP = 1;   // days, then clock hours
const SEASONS = [
  { name: "Spring", rain: 0.34, storm: 0.3, snow: 0, fog: 0.15, melt: 0.2 },
  { name: "Summer", rain: 0.16, storm: 0.6, snow: 0, fog: 0.05, melt: 0.3 },
  { name: "Fall", rain: 0.22, storm: 0.25, snow: 0, fog: 0.4, melt: 0.2 },
  { name: "Winter", rain: 0.05, storm: 0, snow: 0.45, fog: 0.15, melt: 0.035 },   // melt: how much of a full cover goes in an hour. storm: the share of rains that are storms
];
const SETTLE = 0.2, WASH = 0.25;   // how much snow an hour of heavy snowfall lays, and an hour of heavy rain takes
const seasonOn = day => SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];

function spellIn(n) {   // the spell in stretch n of the park's life: { kind, from, to, peak } in hours, or null
  if (n < 3) return null;   // a new park opens dry
  const day = Math.floor((n * STRETCH + FROM) / 24) + 1, s = seasonOn(day), roll = hash(n * 7 + 13, 4099), fog = n % 3 ? 0 : s.fog;
  const kind = roll < s.rain ? (hash(n, 313) < s.storm ? "storm" : "rain") : roll < s.rain + s.snow ? "snow" : roll < s.rain + s.snow + fog ? "fog" : "";
  return kind && { kind, from: n * STRETCH + hash(n, 811) * 2, to: (n + 1) * STRETCH - hash(n, 977) * 2, peak: kind === "storm" ? 0.85 + hash(n, 577) * 0.15 : 0.45 + hash(n, 577) * 0.55 };
}
const wetSky = kind => kind === "rain" || kind === "storm";
function skyOver(t) {   // t: clock hours since 4 AM on day 1
  const n = Math.floor(t / STRETCH), s = spellIn(n);
  if (!s) return { kind: "", amount: 0 };
  return { kind: s.kind, amount: s.peak * Math.max(0, Math.min(1, (t - s.from) / RAMP, (s.to - t) / RAMP)) };
}
let laid = { hour: -1, now: 0, next: 0 };
function coverAt(t) {   // how much snow lies, 0 to 1: the last few days' snowfall less what melted
  const hour = Math.floor(t);
  if (laid.hour !== hour) {
    let c = 0, now = 0;
    for (let h = Math.max(0, hour - 120); h <= hour; h++) {
      now = c;
      const { kind, amount } = skyOver(h), melt = seasonOn(Math.floor((h + FROM) / 24) + 1).melt;
      c = Math.max(0, Math.min(1, c + (kind === "snow" ? SETTLE * amount : -melt - (wetSky(kind) ? WASH * amount : 0))));
    }
    laid = { hour, now, next: c };
  }
  return laid.now + (laid.next - laid.now) * (t - hour);
}

let forced = null;
export const forceWeather = w => { forced = w; };   // for tests and pictures: { kind, amount, cover }, or null for the real thing
// The weather now: { kind: "" | "rain" | "storm" | "snow" | "fog", amount, cover, season }. amount and cover run from 0 to 1.
export function weatherAt(state) {
  const season = seasonOn(state.day).name;
  if (forced) return { kind: "", amount: 0, cover: 0, season, ...forced };
  const t = Math.max(0, (state.day - 1) * 24 + hourOf(state.clock) - FROM), sky = skyOver(t);
  return { kind: sky.amount ? sky.kind : "", amount: sky.amount, cover: coverAt(t), season };
}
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
export function drawSplashes(ctx, { state }, cam, { kind, amount }, t) {
  if (!wetSky(kind)) return;
  const g = state.grid, z = cam.zoom, n = DROP.cell, X1 = cam.x + ctx.canvas.width / z, Y1 = cam.y + ctx.canvas.height / z;
  for (let v = Math.floor(cam.y / n); v * n < Y1; v++) for (let u = Math.floor(cam.x / n); u * n < X1; u++) {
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
export function drawSnow(ctx, world, cam, cover) {
  const step = Math.round(cover * STEPS); if (!step) return;
  let m = covers.get(world);
  if (!m) { m = { chunks: new Map() }; covers.set(world, m); world.bus.on("tilesChanged", () => m.chunks.clear()); }
  if (m.step !== step || m.state !== world.state) { m.step = step; m.state = world.state; m.chunks.clear(); }
  const g = world.state.grid, z = cam.zoom, X1 = Math.min(g.w * TILE, cam.x + ctx.canvas.width / z), Y1 = Math.min(g.h * TILE, cam.y + ctx.canvas.height / z);
  for (let y = Math.max(0, Math.floor(cam.y / CHUNK)); y * CHUNK < Y1; y++) for (let x = Math.max(0, Math.floor(cam.x / CHUNK)); x * CHUNK < X1; x++) {
    const key = y * 1000 + x;
    if (!m.chunks.has(key)) m.chunks.set(key, chunk(world, x * CHUNK, y * CHUNK, step / STEPS));
    ctx.drawImage(m.chunks.get(key), Math.round((x * CHUNK - cam.x) * z), Math.round((y * CHUNK - cam.y) * z), CHUNK * z, CHUNK * z);
  }
}
function chunk(world, X0, Y0, cover) {
  hills = hills || smooth(CHUNK, [64, 16, 4], 5);
  const { state: { grid: g }, derived: { exOf } } = world, S = CHUNK + 1, on = new Uint8Array(S * S);   // a row more, to find the lower edges
  const wet = i => g.water[i] !== W_NONE, clear = (x, y) => {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return false;
    const i = y * g.w + x;
    return g.struct[i] === S_PATH || g.struct[i] === S_STAFF || wet(i) || (g.struct[i] === S_FENCE && ((x && wet(i - 1)) || (x < g.w - 1 && wet(i + 1)) || (y && wet(i - g.w)) || (y < g.h - 1 && wet(i + g.w))));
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
const capped = new Map();
export const SNOWS_ON = /^art\/(plants|rocks|fences|buildings)\/(?!crates|cart|feeder|snowy)/;
export function snowOn(path, im, cover) {
  const deep = cover > 0.6 ? 2 : cover > 0.25 ? 1 : 0; if (!deep) return im;
  const key = path + deep;
  if (capped.has(key)) return capped.get(key);
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = c.naturalWidth = w; c.height = c.naturalHeight = h;
  const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, 0);
  const pic = q.getImageData(0, 0, w, h), src = pic.data.slice(), out = pic.data, solid = (x, y) => y >= 0 && y < h && src[(y * w + x) * 4 + 3] > 127;
  const lum = (x, y) => { const k = (y * w + x) * 4; return src[k] * 0.3 + src[k + 1] * 0.59 + src[k + 2] * 0.11; };
  const put = (x, y, col) => { if (solid(x, y)) { const k = (y * w + x) * 4; out[k] = col[0]; out[k + 1] = col[1]; out[k + 2] = col[2]; } };
  // Then what faces up inside the outline: a plant's brightest leaves, a rock's brightest stone, a building's green roof.
  const kind = path.split("/")[1], greenish = (x, y) => { const k = (y * w + x) * 4; return src[k + 1] > src[k] + 4 || src[k + 2] > src[k] + 4; };
  const takes = (x, y) => kind === "rocks" ? y < h * 0.7 : kind !== "fences" && greenish(x, y) && y < h * (kind === "plants" ? 0.86 : 0.62), lums = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && takes(x, y)) lums.push(lum(x, y));
  lums.sort((a, b) => a - b);
  const part = v => lums[Math.floor((lums.length - 1) * v)], roof = kind === "buildings", bright = part(roof ? 0.12 : deep > 1 ? 0.66 : 0.84), top = part(0.9);
  hills = hills || smooth(CHUNK, [64, 16, 4], 5);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    if (!solid(x, y)) continue;
    if (!solid(x, y - 1) && solid(x, y + 2)) {   // a top edge thick enough to hold some
      const n = deep + (hash(x >> 1, y) < 0.5 ? 1 : 0);
      put(x, y, RIM);   // keeps its outline against the white behind it
      for (let j = 1; j <= n; j++) put(x, y + j, WHITE);
      put(x, y + n + 1, EDGE);
    } else if (lums.length && takes(x, y) && lum(x, y) > bright && (!roof || hills[(y * 2 % CHUNK) * CHUNK + x % CHUNK] < (deep > 1 ? 0.62 : 0.42)))
      put(x, y, lum(x, y) >= top ? WHITE : roof && lum(x, y) < part(0.4) ? EDGE : DAPPLE);
  }
  q.putImageData(pic, 0, 0);
  capped.set(key, c); return c;
}

// ---- umbrellas ----
const UMBRELLAS = [["#d9553f", "#a33a2c"], ["#f2c14e", "#c98a2b"], ["#5bb5d6", "#3585ab"], ["#7cb75a", "#4c8540"], ["#3f4a5e", "#2a3242"], ["#e88fb0", "#b8597f"]];
const CANOPY = [[5, 5], [3, 9], [1, 13], [0, 15], [0, 15]];   // [from the left, width] a row
// Over a guest whose feet are at fx, fy, unless this one doesn't mind getting wet.
export function drawUmbrella(ctx, id, fx, fy, z, { kind, amount }) {
  if (!wetSky(kind) || amount < 0.15 + hash(id, 71) * 0.25 || hash(id, 5) > 0.8) return;
  const [top, low] = UMBRELLAS[Math.floor(hash(id, 9) * UMBRELLAS.length)], x = fx - Math.round(7.5 * z), y = fy - 35 * z, box = (a, b, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + a * z, y + b * z, w * z, h * z); };
  box(7, -2, 1, 1, "#2a1d16");
  CANOPY.forEach(([a, w], r) => { box(a - 1, r - (r < 3 ? 1 : 0), w + 2, 1, "#2a1d16"); });
  CANOPY.forEach(([a, w], r) => { box(a, r, w, 1, r > 2 ? low : top); });
  for (const [a, w] of [[0, 1], [4, 1], [7, 1], [10, 1], [14, 1]]) box(a, 5, w, 1, "#2a1d16");
  box(4, 1, 2, 1, "#ffffff80"); box(7, 2, 1, 3, low);
}
