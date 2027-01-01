// The light through the day: a tint over the whole park, lamps along the guest paths, lit buildings and fireflies.
// All of it is looks. Lamps stand where the paths are, nobody builds them, and the sim doesn't know they're there.
import { TILE } from "./display.js";
import { hash } from "../sim/decor.js";
import { hourOf } from "../sim/day.js";
import { spillTanks, spillKey, tanksIn } from "./sea.js";
import { weatherAt, gloom, flashAt } from "./weather.js";
import { S_NONE, S_PATH, W_NONE } from "../sim/config.js";
import { BUILDINGS } from "../sim/data.js";
import { bldSize, frontTiles } from "../sim/grid.js";

// [clock hour, the color everything is multiplied by, how much the lights show 0 to 1]. Between two, a blend.
const SKY = [
  [0, [104, 122, 186], 1], [4.5, [104, 122, 186], 1], [6, [206, 178, 190], 0.5], [7, [255, 222, 196], 0], [9, [255, 236, 214], 0], [11, [255, 255, 255], 0],
  [16.5, [255, 255, 255], 0], [18, [255, 232, 204], 0], [19.5, [255, 212, 176], 0.6], [20.5, [186, 160, 192], 0.9], [21.75, [104, 122, 186], 1], [24, [104, 122, 186], 1],
];
export function skyAt(clock) {
  const h = hourOf(clock) % 24, i = SKY.findIndex(k => k[0] > h), [h0, a, l0] = SKY[i - 1], [h1, b, l1] = SKY[i], t = (h - h0) / (h1 - h0);
  return { tint: a.map((c, k) => Math.round(c + (b[k] - c) * t)), lit: l0 + (l1 - l0) * t };
}

// The hour's light with the weather's on top: dull days are darker and bring the lamps on.
export function lightNow(state, sky = weatherAt(state)) {
  const { tint, lit } = skyAt(state.clock), g = gloom(sky);
  return { tint: tint.map((c, k) => Math.round(c * g.tint[k] / 255)), lit: Math.max(lit, g.lit) };
}

// ---- lamps ----
// One lamp to each block of LAMPS.every tiles that has a spot beside a guest path, so changing one path only moves the lamps
// next to it. A spot is bare park ground, clear of trees and of the buildings' fronts.
const LAMPS = { every: 6, apart: 4.5, reach: 74 };
const places = new WeakMap();   // world -> { lamps, dirty }
export function lampsOf(world) {
  let m = places.get(world);
  if (!m) { m = { dirty: true }; places.set(world, m); world.bus.on("tilesChanged", () => { m.dirty = true; }); }
  if (m.dirty || m.state !== world.state) { m.dirty = false; m.state = world.state; m.lamps = findLamps(world); }
  return m.lamps;
}
function findLamps({ state, derived }) {
  const g = state.grid, path = (x, y) => g.struct[y * g.w + x] === S_PATH || derived.paved.has(y * g.w + x), taken = new Set();
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type], [w, h] = bldSize(def, b.rot);
    if (!def.anySide && !def.plant) for (const i of frontTiles(g, b.x, b.y, def, b.rot)) taken.add(i);
    if (def.plant) for (let y = b.y - 7; y <= b.y + h; y++) for (let x = b.x - 2; x < b.x + w + 2; x++) if (x >= 0 && x < g.w) taken.add(y * g.w + x);
  }
  const best = new Map();
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    const i = y * g.w + x;
    if (g.struct[i] !== S_NONE || g.water[i] !== W_NONE || derived.exOf[i] || g.decor[i] > 1 || taken.has(i)) continue;
    const side = path(x, y + 1) ? 3 : path(x - 1, y) || path(x + 1, y) ? 2 : path(x, y - 1) ? 1 : 0;   // behind the path is best: it covers nobody
    if (!side) continue;
    const n = LAMPS.every, mid = Math.abs(x % n - n / 2) + Math.abs(y % n - n / 2), score = side * 2 - mid * 0.7 + hash(x, y) * 0.1, key = Math.floor(y / n) * 1000 + Math.floor(x / n);
    if (!best.has(key) || best.get(key).score < score) best.set(key, { x, y, score });
  }
  const out = [];
  for (const { x, y } of best.values()) if (!out.some(l => Math.hypot(l.x - x, l.y - y) < LAMPS.apart)) out.push({ x, y, on: 0.12 + hash(x + 5, y) * 0.35 });   // on: how lit the sky's lights are when it comes on
  return out;
}

const POST = [11, 37];
let posts = null;
function lampArt() {
  if (posts) return posts;
  posts = [false, true].map(on => {
    const c = document.createElement("canvas"); [c.width, c.height] = POST;
    const q = c.getContext("2d");
    for (const [x, y, w, h, col] of [[3, 12, 4, 24, "#1c1512"], [4, 12, 2, 23, "#5a4a3e"], [1, 2, 8, 11, "#1c1512"], [2, 4, 6, 7, on ? "#fff0b0" : "#d8d0b4"],
      [4, 4, 1, 7, on ? "#fffbe0" : "#f0ead6"], [0, 1, 10, 3, "#1c1512"], [1, 2, 8, 1, "#6a5a4a"]]) { q.fillStyle = col; q.fillRect(x, y, w, h); }
    return c;
  });
  return posts;
}
export const lampPicture = () => lampArt()[0];   // for its shadow (shadows.js)
// A lamp on the tile whose top left corner is at px, py.
export function drawLamp(ctx, lamp, px, py, z, lit) { ctx.drawImage(lampArt()[lit > lamp.on ? 1 : 0], px + 3 * z, py - 22 * z, POST[0] * z, POST[1] * z); }

// ---- the light itself ----
// A pool of light in steps, like the rest of the art: its color, see-through toward the edge.
const pools = new Map();
export function pool(r, rgb, power) {
  const key = r + rgb.join() + power;
  if (pools.has(key)) return pools.get(key);
  const c = document.createElement("canvas"), h = Math.round(r / 1.35), im = new ImageData(2 * r, 2 * h);
  for (let y = 0; y < 2 * h; y++) for (let x = 0; x < 2 * r; x++) {
    const v = Math.min(1, Math.ceil(Math.pow(Math.max(0, 1 - Math.hypot((x - r + 0.5) / r, (y - h + 0.5) / h)), 0.8) * 11) / 11 * 1.1), k = (y * 2 * r + x) * 4;
    [im.data[k], im.data[k + 1], im.data[k + 2], im.data[k + 3]] = [...rgb, 255 * Math.pow(v, power)];
  }
  c.width = 2 * r; c.height = 2 * h; c.getContext("2d").putImageData(im, 0, 0);
  pools.set(key, c); return c;
}
const WARM = [255, 232, 190], GLOW = [52, 26, 2];

let shine = null, lastMap = "";   // the lamps' own glow added on top, one pixel a map pixel too; and what both were last made for
let map = null, night = null;   // the light over the view, one pixel a map pixel; the same at the screen's size, with the tanks' glow on it
// Tint what's been drawn so far. t: seconds on the view's clock, for the fireflies and lightning; running: that clock isn't paused. glow: the light seen in the tanks (glowSheet, sea.js), or null.
export function drawLight(ctx, world, cam, t, running = true, glow = null) {
  const { state } = world, sky = weatherAt(state), light = lightNow(state, sky), lit = light.lit, z = cam.zoom;
  const flash = running ? flashAt(sky, t) : 0, tint = light.tint.map((c, k) => Math.round(c + ([232, 240, 255][k] - c) * flash));   // none while paused, or it would stick
  if (!lit && tint.every(c => c === 255)) return;
  const X0 = Math.floor(cam.x), Y0 = Math.floor(cam.y), W = Math.ceil(ctx.canvas.width / z) + 2, H = Math.ceil(ctx.canvas.height / z) + 2;
  const at = [Math.round((X0 - cam.x) * z), Math.round((Y0 - cam.y) * z), W * z, H * z];
  map = map || document.createElement("canvas");
  shine = shine || document.createElement("canvas");
  if (map.width !== W || map.height !== H) { map.width = shine.width = W; map.height = shine.height = H; }
  const q = map.getContext("2d"), s = shine.getContext("2d");
  const lights = [];
  if (lit) {
    for (const l of lampsOf(world)) if (lit > l.on) lights.push([l.x * TILE + 8, l.y * TILE + 4, LAMPS.reach]);
    for (const b of state.buildings) {
      const def = BUILDINGS[b.type]; if (def.climate === "cold" && b.on) { lights.push([(b.x + def.w / 2) * TILE, (b.y + 0.5) * TILE, 100, 0.6]); continue; } if (!def.lit) continue;
      const [w, h] = bldSize(def, b.rot), [fx, fy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][def.still ? 0 : b.rot || 0];   // at its front
      lights.push([(b.x + w / 2 + fx * (w / 2 - 0.5)) * TILE, (b.y + h / 2 + fy * (h / 2 - 0.5)) * TILE, 48 + 5 * w]);
    }
  }
  const seen = lights.filter(([x, y, r]) => x + r > X0 && x - r < X0 + W && y + r > Y0 && y - r < Y0 + H);
  const each = (c, color, power) => {
    for (const [x, y, r, k = 1] of seen) { c.globalAlpha = lit * k; const p = pool(r, color, power); c.drawImage(p, Math.round(x) - r - X0, (Math.round(y) - p.height / 2 | 0) - Y0); }
    c.globalAlpha = 1;
  };
  const now = [X0, Y0, W, H, tint, lit, seen, lit ? spillKey(world) : ""].join();
  if (now !== lastMap) {   // the same light as last frame, mostly
    lastMap = now;
    q.globalAlpha = 1; q.fillStyle = `rgb(${tint})`; q.fillRect(0, 0, W, H);
    each(q, WARM, 1);
    if (lit) spillTanks(q, world, lit, X0, Y0, W, H);
    s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, W, H); s.globalCompositeOperation = "lighter"; each(s, GLOW, 2);
  }
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (glow) {   // over the tanks, a copy of the map with their glow on it (added to a little, so they shine); round them, just the map
    const [bx, by, bw, bh] = tanksIn(world, cam, glow.width, glow.height);
    night = night || document.createElement("canvas"); if (night.width !== glow.width || night.height !== glow.height) { night.width = glow.width; night.height = glow.height; }
    const n = night.getContext("2d"), box = [bx, by, bw, bh, bx, by, bw, bh]; n.save(); n.beginPath(); n.rect(bx, by, bw, bh); n.clip();
    n.imageSmoothingEnabled = false; n.globalAlpha = 1; n.drawImage(map, ...at); n.globalAlpha = lit; n.drawImage(glow, ...box); n.restore();
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.12 * lit; ctx.drawImage(glow, ...box); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "multiply"; ctx.drawImage(night, ...box);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, glow.width, glow.height); ctx.rect(bx, by, bw, bh); ctx.clip("evenodd"); ctx.drawImage(map, ...at); ctx.restore();
  } else { ctx.globalCompositeOperation = "multiply"; ctx.drawImage(map, ...at); }
  ctx.globalCompositeOperation = "lighter"; if (seen.length) ctx.drawImage(shine, ...at);
  if (flash) { ctx.fillStyle = `rgba(150, 175, 230, ${flash * 0.3})`; ctx.fillRect(...at); }
  ctx.restore();
  if (lit > 0.85 && !sky.kind && !sky.cover) fireflies(ctx, world, t, (lit - 0.85) / 0.15, X0, Y0, W, H, (x, y) => [Math.round((x - cam.x) * z), Math.round((y - cam.y) * z)], z);
}

// Fireflies drift over bare grass, each blinking on its own beat.
function fireflies(ctx, { state, derived }, t, share, X0, Y0, W, H, to, z) {
  const g = state.grid;
  for (let y = Math.max(0, Math.floor(Y0 / TILE)); y < Math.min(g.h, (Y0 + H) / TILE); y++) for (let x = Math.max(0, Math.floor(X0 / TILE)); x < Math.min(g.w, (X0 + W) / TILE); x++) {
    const i = y * g.w + x, n = hash(x + 303, y + 71);
    if (n > 0.045 || g.struct[i] || g.water[i] || derived.exOf[i]) continue;
    const off = n * 2000, blink = Math.sin(t * (0.9 + (off % 1) * 0.6) + off);
    if (blink < 0.1) continue;
    const [px, py] = to(Math.round(x * TILE + 8 + Math.sin(t * 0.31 + off) * 12), Math.round(y * TILE + 6 + Math.sin(t * 0.47 + off * 1.7) * 7));
    ctx.globalAlpha = share * Math.min(1, blink * 0.5); ctx.fillStyle = "#cfe86a"; ctx.fillRect(px - z, py, 3 * z, z); ctx.fillRect(px, py - z, z, 3 * z);
    ctx.globalAlpha = share * Math.min(1, blink * 2); ctx.fillStyle = "#f8ffc0"; ctx.fillRect(px, py, z, z);
  }
  ctx.globalAlpha = 1;
}
