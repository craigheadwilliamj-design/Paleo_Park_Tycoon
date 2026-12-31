// A mud wallow (`mud`, data.js): an animal in one sinks in and what's under is hidden, it comes out wearing a coat of mud that dries
// and flakes off (a.mud), and shakes itself. And a little life in the mud when nobody's there. Looks only.
import { TILE } from "./display.js";
import { BUILDINGS } from "../sim/data.js";
import { SHORE } from "../sim/config.js";
import { tileOf } from "../sim/movers.js";
import { spriteOf } from "./placeholder.js";
import { CUTS } from "./sheets.js";

const WET = [92, 44, 28], DRY = [168, 104, 70], MUD = "#5f2d1e", RIM = "#824530", SHINE = "#c98a74", DARK = "#3e1a10";
const css = c => `rgb(${c.map(Math.round)})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rnd = n => { const h = Math.sin(n * 12.9898) * 43758.5453; return h - Math.floor(h); };

// The wallow it's on, and the wet part across it in map px; null off one.
export function mudAt({ state, derived }, a) {
  const b = derived.slabs.get(tileOf(state.grid, a)), def = b && BUILDINGS[b.type]; if (!def || !def.mud || Math.floor(a.y) !== b.y + def.row) return null;
  const wide = def.w * TILE, [l, r] = b.rot & 1 ? [wide - def.mud[1], wide - def.mud[0]] : def.mud; return [b.x * TILE + l, b.x * TILE + r];
}
// How much of its length is over the wet part, 0 to 1: it sinks by that as it walks in from the end.
export function inMud(world, a) {
  const m = mudAt(world, a); if (!m) return 0;
  const sp = spriteOf(a.sp), k = sp.scale || 1, b = sp.box[(a.face || 1) > 0 ? "east" : "west"], l = a.x * TILE + (b[0] - sp.anchor[0]) * k, r = a.x * TILE + (b[2] - sp.anchor[0]) * k;
  return Math.max(0, Math.min(1, (Math.min(r, m[1]) - Math.max(l, m[0])) / (r - l) * 1.25));
}
// The furthest down it goes in the wallow it's on, px: in a shallow one a small animal less, so its face stays out when it lies down. A sprite's `lies`: no deeper than that lying down, for one that lies with its chin on the ground.
const SHARE = 0.11;   // of its height
export function mudDepth({ state, derived }, a) {
  const b = derived.slabs.get(tileOf(state.grid, a)), sp = spriteOf(a.sp), low = sp.lies && a.act === "wallow" && !a.path.length && !shaking(a) ? sp.lies : Infinity, most = b && BUILDINGS[b.type].sinks; if (!most) return low;
  return Math.min(most, (sp.anchor[1] - sp.box.east[1]) * (sp.scale || 1) * SHARE);
}
export const shaking = a => a.act === "wallow" && !a.path.length && a.t < SHORE.shake;

let one = null, edge = null;
const sized = (c, w, h) => { c = c || document.createElement("canvas"); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; };
// Draw one that's down in it by `down` px. fx, fy: its spot on screen. body(q, x, y): draws it with its feet there.
export function drawInMud(ctx, world, a, fx, fy, cam, t, down, body) {
  const z = cam.zoom, sp = spriteOf(a.sp), k = sp.scale || 1, [fw, fh] = Array.isArray(sp.frame) ? sp.frame : [sp.frame, sp.frame], PAD = 4;
  const ax = Math.round(sp.anchor[0] * k + PAD) * z, ay = Math.round(sp.anchor[1] * k + PAD) * z, w = Math.ceil(fw * k + 2 * PAD) * z, h = Math.ceil(fh * k + 2 * PAD + down) * z, left = fx - ax, top = fy - ay;
  one = sized(one, w, h); const o = one.getContext("2d"); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false; body(o, ax, ay + Math.round(down) * z);
  const [m0, m1] = mudAt(world, a).map(x => Math.round((x - cam.x) * z)), x0 = Math.max(left, m0), x1 = Math.min(left + w, m1);
  ctx.save(); ctx.beginPath(); ctx.rect(left, top, x0 - left, h); ctx.rect(x1, top, left + w - x1, h); ctx.rect(left, top, w, ay); ctx.clip(); ctx.drawImage(one, 0, 0, w, h, left, top, w, h); ctx.restore();
  if (x1 <= x0) return;
  // Where it goes in: its own row there, spread a little, as a lip of pushed-up mud with a dark line under it, in lumps that shift as it moves.
  edge = sized(edge, w, z); const e = edge.getContext("2d"), stir = a.path.length ? t * 3 : t * 0.5;
  const strip = color => { e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, w, z); e.imageSmoothingEnabled = false; for (const dx of [-2 * z, 0, 2 * z]) e.drawImage(one, 0, ay - z, w, 1, dx, 0, w, z); e.globalCompositeOperation = "source-in"; e.fillStyle = color; e.fillRect(0, 0, w, z); };
  ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, h + 8 * z); ctx.clip();
  // tall(n): how far up its body lump n comes, px (below 0: none), dy: from how far under the line.
  const lumps = (dy, tall) => { for (let u = 0, n = 0; u < w; u += 3 * z, n++) { const high = tall(n), wide = Math.min(3 * z, w - u); if (high > 0) ctx.drawImage(edge, u, 0, wide, z, left + u, top + ay + (dy - high) * z, wide, high * z); } };
  const rise = n => 1 + Math.round(1.3 + Math.sin(n * 1.1 + a.id + stir * 0.6) + 0.8 * Math.sin(n * 2.7 - stir * 0.4)), up = new Map(), at = n => up.get(n) ?? (up.set(n, rise(n)), up.get(n));
  strip(DARK); lumps(2, n => (n % 5 && at(n) > 1 ? 2 : 1)); strip(MUD); lumps(1, n => at(n) + 1); strip(RIM);
  for (let u = 0, n = 0; u < w; u += 3 * z, n++) if (at(n) > 1) ctx.drawImage(edge, u, 0, Math.min(3 * z, w - u), z, left + u, top + ay - at(n) * z, Math.min(3 * z, w - u), z);
  if (a.path.length) {   // rings spreading off its legs
    const b = sp.box[(a.face || 1) > 0 ? "east" : "west"], mid = ((b[0] + b[2]) / 2 - sp.anchor[0]) * k, half = (b[2] - b[0]) * k / 2;
    for (let n = 0; n < 3; n++) { const p = (t * 0.6 + n / 3) % 1; ctx.globalAlpha = 0.7 * (1 - p); ctx.fillStyle = RIM; for (const s of [-1, 1]) for (let q = 0; q < 3; q++) ctx.fillRect(fx + Math.round(mid + s * half * (0.25 + q * 0.28)) * z - 3 * z, fy + Math.round(3 + p * 7 - q * p * 1.5) * z, 6 * z, z); }
  }
  ctx.restore();
}

// ---- the coat ----
// Its picture with mud on it: all over its legs and belly, then in splotches, fewer the higher up; it goes pale and patchy as it dries.
const masks = new Map(), STEPS = 14, GRAIN = 6;
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, at = (p, q) => rnd(p * 7.13 + q * 31.7 + 3), s = f => f * f * (3 - 2 * f); return (at(i, j) * (1 - s(u)) + at(i + 1, j) * s(u)) * (1 - s(v)) + (at(i, j + 1) * (1 - s(u)) + at(i + 1, j + 1) * s(u)) * s(v); };
function maskOf(sp, dir, step, wet, up5 = 5) {   // wet: still lying in it. up5: how far up it is on its legs, 0 lying to 5 (for one with `lies`)
  const key = sp.name + dir + step + wet + up5; if (masks.has(key)) return masks.get(key);
  const [w, h] = Array.isArray(sp.frame) ? sp.frame : [sp.frame, sp.frame], k = sp.scale || 1, c = document.createElement("canvas"); c.width = w; c.height = h;
  const q = c.getContext("2d"), amount = step / STEPS, tall = sp.anchor[1] - sp.box.east[1], line = Math.min(tall * 0.42, 22 / k) * (0.1 + 0.9 * up5 / 5), color = mix(DRY, WET, wet ? 1 : Math.max(0, amount * 1.6 - 0.6));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x - sp.anchor[0]) * dir, up = sp.anchor[1] - y, lump = noise(u * k / GRAIN + 50, up * k / GRAIN), past = (up - line - (noise(u * k / 9 + 9, 4) - 0.5) * 12 / k) / Math.max(1, tall - line);
    const most = past < 0 ? 1.1 : 0.47 - 0.25 * past; if (lump > most * Math.min(1, 0.25 + amount * 0.9) || amount < 0.35 && lump > amount * 1.6) continue;
    q.fillStyle = css(color.map(v => v + (lump < 0.2 ? 14 : 0))); q.fillRect(x, y, 1, 1);
  }
  masks.set(key, c); return c;
}
let coat = null;
// im: the sheet, and where this frame is in it (src) and in the whole frame (off). down: how far down it's lying, 0 to 1. Returns a canvas with that frame, muddied, at 0, 0.
export function muddied(a, sp, im, [u, v, w, h], [ox, oy], facing, down = 0) {
  const step = Math.ceil(a.mud * STEPS); if (!step) return null;
  const wet = a.act === "wallow", up5 = sp.lies ? Math.round(5 - 5 * down) : 5;   // lying down its face is as low as its belly was: the mud that covers all comes less far up, or there'd be no face
  coat = sized(coat, w, h); const q = coat.getContext("2d"); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.clearRect(0, 0, coat.width, coat.height); q.drawImage(im, u, v, w, h, 0, 0, w, h);
  q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.78; q.drawImage(maskOf(sp, facing.includes("west") ? -1 : 1, step, wet, up5), ox, oy, w, h, 0, 0, w, h); q.globalAlpha = 1;
  return coat;
}

// Mud coming off one that's shaking: drops thrown out of its back to both sides, that fall and are gone. x, y: its feet; high, half: its height and half its length, px.
export function drawSpray(ctx, id, x, y, z, t, half, high) {
  const LIFE = 0.8;
  for (let k = 0; k < 90; k++) {
    const T = t / LIFE + rnd(k + id), n = Math.floor(T), age = T - n, r = j => rnd(k * 3.7 + n * 17 + j * 5.3 + id), side = r(1) < 0.5 ? -1 : 1;
    const u = (r(2) * 2 - 1) * half * 0.8 + side * (10 + r(3) * 34) * age, v = high * (0.55 + 0.4 * r(4)) + (14 + 16 * r(5)) * age - 62 * age * age; if (v < 0) continue;
    ctx.fillStyle = k % 3 ? css(WET) : RIM; const s = k % 3 ? 2 : 1; ctx.fillRect(x + Math.round(u) * z, y - Math.round(v) * z, s * z, (age > 0.5 ? s + 1 : s) * z);
  }
}

// The mud on its own: the shine on it glints, and a bubble swells and pops. px, py: its top left corner on screen.
const GLINTS = [[107, 28, 9], [74, 41, 10], [148, 36, 6], [116, 53, 7], [132, 53, 7]], SPOTS = [[80, 36], [62, 50], [96, 48], [124, 40], [140, 46], [108, 38]];
export function drawMudLife(ctx, b, px, py, z, t) {
  const wide = BUILDINGS[b.type].w * TILE, def = BUILDINGS[b.type], [w, h] = CUTS[def.sprite].slice(3), spot = x => Math.round(wide / 2 + (x - 96) * w / 188), at = x => px + (b.rot & 1 ? wide - spot(x) : spot(x)) * z, row = y => py + Math.round(def.h * TILE - 2 - (78 - y) * h / 70) * z;   // the spots are where they'd be on the big one, 188 x 70
  GLINTS.forEach(([x, y, w], n) => { const p = (t / 5 + n * 0.37 + b.id * 0.1) % 1, on = p < 0.16 ? Math.sin(p / 0.16 * Math.PI) : 0; if (!on) return; ctx.globalAlpha = 0.75 * on; ctx.fillStyle = "#f0c4b2"; const u = Math.round(p / 0.16 * (w - 3)); ctx.fillRect(at(x + u) - (b.rot & 1 ? 3 * z : 0), row(y), 3 * z, z); ctx.globalAlpha = 1; });
  for (let n = 0; n < 2; n++) {
    const T = t / 3.4 + n * 0.55 + b.id * 0.3, i = Math.floor(T), p = (T - i) * 3.4; if (p > 1.5) continue;
    const [x, y] = SPOTS[Math.floor(rnd(i * 3.1 + n * 7 + b.id) * SPOTS.length)], X = at(x), Y = row(y);
    if (p < 1.1) { const s = p < 0.35 ? 1 : p < 0.7 ? 2 : 3; ctx.fillStyle = DARK; ctx.fillRect(X - (s - 1) * z, Y + z, (2 * s) * z, z); ctx.fillStyle = RIM; ctx.fillRect(X - (s - 1) * z, Y - (s - 1) * z, 2 * s * z, s * z); ctx.fillStyle = SHINE; ctx.fillRect(X - (s > 1 ? z : 0), Y - (s - 1) * z, z, z); }
    else { const r = 3 + Math.round((p - 1.1) * 10); ctx.globalAlpha = 1 - (p - 1.1) / 0.4; ctx.fillStyle = RIM; ctx.fillRect(X - r * z, Y, 2 * z, z); ctx.fillRect(X + (r - 1) * z, Y, 2 * z, z); ctx.fillRect(X - 2 * z, Y - Math.round(r / 3) * z, 4 * z, z); ctx.fillRect(X - 2 * z, Y + Math.round(r / 3) * z, 4 * z, z); ctx.globalAlpha = 1; }
  }
}
