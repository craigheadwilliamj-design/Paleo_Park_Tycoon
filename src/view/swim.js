// Animals in fresh water, half in and half out: the picture is lowered until the water crosses it at its own line (`float`,
// data.js), and what's under takes the water's color and bends. A species that only swims is all the way under.
// Looks only: the sim knows nothing of it. Sea pens have their own water (sea.js).
import { TILE } from "./display.js";
import { S_FENCE, W_NONE, W_DEEP } from "../sim/config.js";
import { BIOMES, SPECIES } from "../sim/data.js";
import { tileOf } from "../sim/movers.js";
import { spriteOf } from "./placeholder.js";

const SHALLOW = 11;   // how far down shallow water lets them, px: past the knees of a big one, and a small one floats
const AFLOAT = 0.6;   // this much of the way down to its line it swims; under it, it wades
const UNDER = 6;      // how far down a fish is drawn, px
const PAD = 48;       // room round it for what an animal does at a toy, px
const INK = [9, 38, 66], FOAM = [226, 244, 240];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;

const sinks = new WeakMap();   // animal -> { d: how far down it's drawn (map px), on: it's afloat, t }
const fish = a => SPECIES[a.sp].moves === "swim";
// How far down it's drawn when it floats, by what it's doing: its feet's row less the one the water crosses.
function floatAt(a, strip) {
  const sp = spriteOf(a.sp), b = sp.box.east, f = sp.float, half = (b[1] + b[3]) / 2;
  return (sp.anchor[1] - (!f ? half : strip === "swim" ? f.swim : strip === "rest" ? f.rest : f.still)) * (sp.scale || 1);
}
// Once a frame for each animal that's drawn, eased so it walks in off the bank. t: seconds on the view's clock.
export function settle(g, a, t, moving) {
  const level = g.water[tileOf(g, a)]; let s = sinks.get(a);
  if (level === W_NONE && !s) return;
  const still = floatAt(a, "still"), deep = level === W_DEEP || SHALLOW >= still * AFLOAT, strip = moving && s && s.on ? "swim" : a.act === "rest" && !moving ? "rest" : "still";
  const to = level === W_NONE ? 0 : fish(a) ? UNDER : deep ? floatAt(a, strip) : SHALLOW;
  if (!s) sinks.set(a, s = { d: to, t });
  s.d += (to - s.d) * Math.min(1, Math.max(0, t - s.t) * 5); s.t = t;
  s.on = to && deep ? s.d >= to * AFLOAT : !!s.on && s.d >= still * AFLOAT;
  if (!to && s.d < 0.5) sinks.delete(a);
}
export const sunkOf = a => (sinks.has(a) ? sinks.get(a).d : 0);
export const swimming = a => sinks.has(a) && (fish(a) || sinks.get(a).on);

let one = null, foam = null;
const sized = (c, w, h) => { c = c || document.createElement("canvas"); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; };
// Draw one that's in the water. fx, fy: its spot on screen. body(q, x, y): draws it with its feet there.
export function drawSwimmer(ctx, world, a, fx, fy, cam, t, moving, body) {
  const { state, derived } = world, g = state.grid, z = cam.zoom, sp = spriteOf(a.sp), k = sp.scale || 1, [fw, fh] = Array.isArray(sp.frame) ? sp.frame : [sp.frame, sp.frame];
  const afloat = swimming(a), under = fish(a), down = sunkOf(a) + (afloat ? Math.sin(t * 1.5 + a.id * 2.4) * 0.8 : 0);
  // Only as much of the sheet as it can fill: standing or swimming that's its box and a little over; at anything else, the whole frame.
  const calm = moving || a.act === "idle" || a.act === "rest" || a.act === "wander", pad = a.act === "play" ? PAD : 0, [b0, b1, b2, b3] = sp.box[(a.face || 1) > 0 ? "east" : "west"], e = 12 / k;
  const [l, u0, r, v] = calm ? [Math.max(0, b0 - e), Math.max(0, b1 - e), Math.min(fw, b2 + e), Math.min(fh, b3 + 2)] : [0, 0, fw, fh];
  const ax = Math.round((sp.anchor[0] - l) * k + pad) * z, ay = Math.round((sp.anchor[1] - u0) * k + pad) * z, w = ax + Math.ceil((r - sp.anchor[0]) * k + pad) * z, h = ay + Math.ceil((v - sp.anchor[1]) * k + Math.max(0, down) + 1 + pad) * z, left = fx - ax, top = fy - ay;
  one = sized(one, w, h); const o = one.getContext("2d"); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false;
  body(o, ax, ay + Math.round(down) * z);
  const line = under ? 0 : ay;   // the row of the surface

  // Which columns have water under them (the rest of it is still on the bank), and how far toward us the water goes there.
  const row = Math.floor(a.y), x0 = Math.floor((left / z + cam.x) / TILE), x1 = Math.floor(((left + w) / z + cam.x) / TILE), sx = x => Math.round((x * TILE - cam.x) * z), sy = y => Math.round((y * TILE - cam.y) * z);
  const at = (x, y) => (x < 0 || y < 0 || x >= g.w || y >= g.h ? -1 : y * g.w + x), wet = (x, y) => { const i = at(x, y); return i >= 0 && (g.struct[i] === S_FENCE || g.water[i] !== W_NONE); };
  const pool = new Path2D(), bank = new Path2D(); let ashore = false, cut = false;
  for (let x = x0; x <= x1; x++) {
    const X = sx(x), wide = sx(x + 1) - X; if (!wet(x, row)) { bank.rect(X, top, wide, h); ashore = true; continue; }
    let y = row; while (sy(y + 1) < top + h && wet(x, y + 1)) y++;
    if (sy(y + 1) < top + h) cut = true;
    pool.rect(X, top, wide, sy(y + 1) - top);
  }
  if (ashore) { ctx.save(); ctx.clip(bank); ctx.drawImage(one, 0, 0, w, h, left, top, w, h); ctx.restore(); }

  const biome = BIOMES[(state.exhibits.find(e => e.id === derived.exOf[tileOf(g, a)]) || {}).biome || "none"], deep = g.water[tileOf(g, a)] === W_DEEP, water = rgb(biome.water[deep ? 1 : 0]);
  ctx.save(); if (ashore || cut) ctx.clip(pool);
  if (line) ctx.drawImage(one, 0, 0, w, line, left, top, w, line);
  // The surface, wherever it crosses the body: that row of the picture on its own, in white.
  if (line) {
    foam = sized(foam, w, z); const f = foam.getContext("2d"); f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, w, z); f.imageSmoothingEnabled = false;
    for (const dx of [-z, z]) f.drawImage(one, 0, line, w, 1, dx, 0, w, z); f.globalCompositeOperation = "source-in"; f.fillStyle = css(mix(water, FOAM, 0.62)); f.fillRect(0, 0, w, z);
  }
  // What's under: more of the water's color the further down it is, its rows sliding a pixel either way.
  const low = Math.max(line, ay + Math.round(down) * z), tint = mix(water, INK, 0.12), grad = o.createLinearGradient(0, line, 0, low);
  grad.addColorStop(0, css(tint, deep ? 0.5 : 0.38)); grad.addColorStop(1, css(tint, deep ? 0.88 : 0.62));
  o.globalCompositeOperation = "source-atop"; o.fillStyle = grad; o.fillRect(0, line, w, h - line); o.globalCompositeOperation = "source-over";
  for (let v = line; v < h; v += 2 * z) {
    const n = Math.min(2 * z, h - v), bend = Math.round(Math.sin(v / z * 0.7 + t * 2.2 + a.id) * 0.8) * z;
    ctx.drawImage(one, 0, v, w, n, left + bend, top + v, w, n);
  }
  if (line) {
    const bit = 7 * z;   // in short pieces that rise, fall and fade on their own, so it laps
    for (let u = 0, n = 0; u < w; u += bit, n++) {
      const lap = Math.sin(n * 1.6 + t * 2.2 + a.id) + Math.sin(n * 4 - t * 1.4), wide = Math.min(bit, w - u), y = top + line + (lap > 0.9 ? -z : lap < -1.1 ? z : 0);
      ctx.globalAlpha = 0.62 + 0.18 * lap; ctx.drawImage(foam, u, 0, wide, z, left + u, y, wide, z);
      if (lap > 0.4) { ctx.globalAlpha = 0.3; ctx.drawImage(foam, u, 0, wide, z, left + u, y + 2 * z, wide, z); }
    }
    // Swimming, it leaves a wake: dashes that part and fade behind it.
    if (moving && afloat) {
      const dir = (a.face || 1) > 0 ? 1 : -1, b = sp.box[dir > 0 ? "east" : "west"], len = (b[2] - b[0]) * k, tail = ((dir > 0 ? b[0] : b[2]) - sp.anchor[0]) * k + dir * len * 0.18;
      ctx.fillStyle = css(mix(water, FOAM, 0.5));
      for (let n = 0; n < 8; n++) {
        const p = (t * 0.7 + n / 8) % 1, side = n % 2 ? 1 : -1, long = 3 + Math.round(p * 3); ctx.globalAlpha = 0.8 * (1 - p);
        ctx.fillRect(fx + Math.round(tail - dir * p * (10 + len * 0.18) - long / 2) * z, fy + (side > 0 ? 2 : 0) * z + side * Math.round(p * 5) * z, long * z, z);
      }
    }
  }
  ctx.restore();
}
