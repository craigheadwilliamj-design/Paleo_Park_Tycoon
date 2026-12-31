// Animals in fresh water, half in and half out: the picture is lowered until the water crosses it at its own line (`float`,
// data.js), and what's under takes the water's color and bends. A species that only swims is all the way under.
// Looks only: the sim knows nothing of it. Sea pens have their own water (sea.js).
import { posed, mirrors } from "../sim/grid.js";
import { TILE } from "./display.js";
import { S_FENCE, W_NONE, W_DEEP } from "../sim/config.js";
import { BIOMES, BUILDINGS, SPECIES } from "../sim/data.js";
import { tileOf } from "../sim/movers.js";
import { spriteOf } from "./placeholder.js";

const SHALLOW = 11;   // how far down shallow water lets them, px: past the knees of a big one, and a small one floats
const AFLOAT = 0.6;   // this much of the way down to its line it swims; under it, it wades
const UNDER = 6;      // how far down a fish is drawn, px
const DIP = 5;        // how much lower one goes as it dives, px
const PAD = 48;       // room round it for what an animal does at a toy, px
const INK = [9, 38, 66], FOAM = [226, 244, 240];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;

const aloft = new WeakSet();   // those that have been up on a log, so they slide in off it
const sinks = new WeakMap();   // animal -> { d: how far down it's drawn (map px), on: it's afloat, u: how far under it is, 0 afloat to 1 with nothing showing, t }
const LEGS = 0.3;     // how much of a land animal's height shallow water covers at most
const fish = a => SPECIES[a.sp].moves === "swim";
// How far down it's drawn when it floats, by what it's doing: its feet's row less the one the water crosses.
function floatAt(a, strip) {
  const sp = spriteOf(a.sp), b = sp.box.east, f = sp.float, half = b[1] + (b[3] - b[1]) * (strip === "lurk" ? 0.3 : 0.5);
  return (sp.anchor[1] - (!f ? half : strip === "swim" ? f.swim : strip === "rest" ? f.rest : strip === "lurk" ? f.lurk : f.still)) * (sp.scale || 1);
}
const wadeAt = a => { const sp = spriteOf(a.sp), b = sp.box.east; return Math.min(SHALLOW, (sp.anchor[1] - b[1]) * (sp.scale || 1) * LEGS); };   // a land animal only ever wades
// Once a frame for each animal that's drawn, eased so it walks in off the bank. t: seconds on the view's clock.
// mud: how far into a wallow it is, 0 to 1 (mud.js). up: it's out of the water on a floating log. most: how far down the wallow lets it, px.
export function settle(g, a, t, moving, dives = false, mud = 0, up = false, most = Infinity) {
  const level = up ? W_NONE : g.water[tileOf(g, a)]; let s = sinks.get(a); if (up) aloft.add(a);
  if (level === W_NONE && !s && !mud) return;
  const walks = SPECIES[a.sp].moves === "land", still = floatAt(a, "still"), deep = !walks && (level === W_DEEP || SHALLOW >= still * AFLOAT), strip = moving && s && s.on ? "swim" : moving ? "still" : a.act === "rest" || a.act === "bask" ? "rest" : a.act === "lurk" || a.act === "refuge" ? "lurk" : "still";
  const to = level === W_NONE ? mud * Math.min(most, wadeAt(a)) : fish(a) ? UNDER : walks ? wadeAt(a) : deep ? floatAt(a, strip) : SHALLOW;
  if (!s) sinks.set(a, s = { d: aloft.delete(a) || mud ? 0 : to, u: fish(a) || dives ? 1 : 0, t });
  s.d += (to - s.d) * Math.min(1, Math.max(0, t - s.t) * (up ? 2.4 : 5)); s.u += Math.sign((fish(a) || dives ? 1 : 0) - s.u) * Math.min(Math.abs((fish(a) || dives ? 1 : 0) - s.u), Math.max(0, t - s.t) * 0.9); s.t = t;
  s.on = to && deep ? s.d >= to * AFLOAT : !!s.on && s.d >= still * AFLOAT;
  if (!to && s.d < 0.5) sinks.delete(a);
}
export const sunkOf = a => (sinks.has(a) ? sinks.get(a).d : 0);
export const swimming = a => sinks.has(a) && (fish(a) || sinks.get(a).on);

const waterAt = ({ state, derived }, i) => { const b = BIOMES[(state.exhibits.find(e => e.id === derived.exOf[i]) || {}).biome || "none"], deep = state.grid.water[i] === W_DEEP; return [rgb(b.water[deep ? 1 : 0]), deep]; };
let one = null, foam = null;
const sized = (c, w, h) => { c = c || document.createElement("canvas"); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; };
// Draw one that's in the water. fx, fy: its spot on screen. body(q, x, y): draws it with its feet there.
export function drawSwimmer(ctx, world, a, fx, fy, cam, t, moving, body) {
  const g = world.state.grid, z = cam.zoom, sp = spriteOf(a.sp), k = sp.scale || 1, [fw, fh] = Array.isArray(sp.frame) ? sp.frame : [sp.frame, sp.frame];
  const afloat = swimming(a), { u } = sinks.get(a), down = sunkOf(a) + DIP * u * (fish(a) ? 0 : 1) + (afloat ? Math.sin(t * 1.5 + a.id * 2.4) * 0.8 : 0);
  // Only as much of the sheet as it can fill: standing or swimming that's its box and a little over; at anything else, the whole frame.
  const calm = moving || a.act === "idle" || ["rest", "bask", "wander", "dive", "lurk", "refuge", "wade", "cool", "warm"].includes(a.act), pad = a.act === "play" ? PAD : 0, [b0, b1, b2, b3] = sp.box[(a.face || 1) > 0 ? "east" : "west"], e = 12 / k;
  const [l, u0, r, v] = calm ? [Math.max(0, b0 - e), Math.max(0, b1 - e), Math.min(fw, b2 + e), Math.min(fh, b3 + 2)] : [0, 0, fw, fh];
  const ax = Math.round((sp.anchor[0] - l) * k + pad) * z, ay = Math.round((sp.anchor[1] - u0) * k + pad) * z, w = ax + Math.ceil((r - sp.anchor[0]) * k + pad) * z, h = ay + Math.ceil((v - sp.anchor[1]) * k + Math.max(0, down) + 1 + pad) * z, left = fx - ax, top = fy - ay;
  one = sized(one, w, h); const o = one.getContext("2d"); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false;
  body(o, ax, ay + Math.round(down) * z);
  const line = Math.max(0, ay - Math.round(u * ((sp.anchor[1] - b1) * k - down + 3)) * z);   // the row of the surface: up its body and over it as it goes under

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

  const [water, deep] = waterAt(world, tileOf(g, a));
  ctx.save(); if (ashore || cut) ctx.clip(pool);
  if (line) ctx.drawImage(one, 0, 0, w, line, left, top, w, line);
  // The surface, wherever it crosses the body: that row of the picture on its own, in white.
  if (line) {
    foam = sized(foam, w, z); const f = foam.getContext("2d"); f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, w, z); f.imageSmoothingEnabled = false;
    for (const dx of [-z, z]) f.drawImage(one, 0, line, w, 1, dx, 0, w, z); f.globalCompositeOperation = "source-in"; f.fillStyle = css(mix(water, FOAM, 0.62)); f.fillRect(0, 0, w, z);
  }
  // What's under: more of the water's color the further down it is, its rows sliding a pixel either way.
  const low = Math.max(line, ay + Math.round(down) * z), tint = mix(water, INK, 0.12), grad = o.createLinearGradient(0, line, 0, low);
  grad.addColorStop(0, css(tint, (deep ? 0.5 : 0.38) + 0.14 * u)); grad.addColorStop(1, css(tint, (deep ? 0.88 : 0.62) - 0.12 * u));
  o.globalCompositeOperation = "source-atop"; o.fillStyle = grad; o.fillRect(0, line, w, h - line); o.globalCompositeOperation = "source-over";
  for (let v = line; v < h; v += 2 * z) {
    const n = Math.min(2 * z, h - v), bend = Math.round(Math.sin(v / z * 0.7 + t * 2.2 + a.id) * 0.8) * z;
    ctx.drawImage(one, 0, v, w, n, left + bend, top + v, w, n);
  }
  if (line && u < 1) {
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
  // Down there, a breath now and then from its nose.
  if (u === 1 && !fish(a)) for (let n = 0; n < 4; n++) {
    const T = t * 0.55 + a.id * 0.37 + n * 0.05, p = (T % 1) * 2.2; if (p >= 1) continue;
    const dir = (a.face || 1) > 0 ? 1 : -1, nose = ((dir > 0 ? b2 : b0) - sp.anchor[0]) * k - dir * 5, up = Math.round(p * (6 + n * 3)); ctx.globalAlpha = 0.85 * (1 - p); ctx.fillStyle = css(mix(water, FOAM, 0.75));
    ctx.fillRect(fx + Math.round(nose + Math.sin(T * 9 + n * 2) * 2 + n % 2 * 3) * z, fy + (Math.round(down - (sp.anchor[1] - (b1 + b3) / 2) * k) - up) * z, (n ? 1 : 2) * z, (n ? 1 : 2) * z);
  }
  ctx.restore();
}
// Something standing on the bottom of a pond, on tile i: its foot at fx, fy on screen, w by h px. Shallow water comes partway up it, deep covers it. paint(q, x, y): draws it with its foot there.
export function drawSunk(ctx, world, i, fx, fy, w, h, z, t, paint) {
  const [water, deep] = waterAt(world, i), W = w * z, H = h * z, X = W >> 1, line = deep ? 0 : H - SHALLOW * z; one = sized(one, W, H);
  const o = one.getContext("2d"); o.clearRect(0, 0, W, H); o.imageSmoothingEnabled = false; paint(o, X, H);
  o.globalCompositeOperation = "source-atop"; o.fillStyle = css(mix(water, INK, 0.12), deep ? 0.6 : 0.45); o.fillRect(0, line, W, H - line);
  if (!deep) { o.fillStyle = css(mix(water, FOAM, 0.62), 0.7 + 0.2 * Math.sin(t * 2.2 + i)); o.fillRect(0, line, W, z); }
  o.globalCompositeOperation = "source-over"; if (line) ctx.drawImage(one, 0, 0, W, line, fx - X, fy - H, W, line);
  for (let v = line; v < H; v += 2 * z) { const n = Math.min(2 * z, H - v); ctx.drawImage(one, 0, v, W, n, fx - X + Math.round(Math.sin(v / z * 0.7 + t * 1.9 + i) * 0.7) * z, fy - H + v, W, n); }
}

// ---- a floating log (`floats`, data.js) ----
// It bobs, sits lower with someone on it, and rocks when they get on or off. How far down it is just now, map px.
const logs = new WeakMap(), LOG = { bob: 0.8, dip: 2.5, spring: 34, drag: 2.2 };
export function logOf({ state, derived }, a) { const b = derived.slabs.get(tileOf(state.grid, a)); return b && BUILDINGS[b.type].floats ? b : null; }
export function logTick(world, b, t) {
  const on = world.state.animals.some(a => !a.crated && !a.carried && logOf(world, a) === b) ? LOG.dip : 0; let s = logs.get(b);
  if (!s) logs.set(b, s = { x: on, v: 0, t });
  for (let dt = Math.min(0.25, Math.max(0, t - s.t)); dt > 0; dt -= 0.02) { const h = Math.min(dt, 0.02); s.v += ((on - s.x) * LOG.spring - s.v * LOG.drag) * h; s.x += s.v * h; }
  s.t = t;
}
export const logDown = (b, t) => Math.round((logs.get(b)?.x || 0) + Math.sin(t * 1.3 + b.id) * LOG.bob);
// px, py: the top left of its picture on screen when it's still. The surface stays put while it moves.
export function drawLog(ctx, world, b, im, px, py, z, t) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, def = posed(BUILDINGS[b.type], b.rot), down = logDown(b, t), line = def.floats - down, [water] = waterAt(world, b.y * world.state.grid.w + b.x), flip = mirrors(def, b.rot), stir = Math.min(1, Math.abs(logs.get(b)?.v || 0) / 7);
  one = sized(one, w + 2, h + 2); const o = one.getContext("2d"); o.clearRect(0, 0, one.width, one.height); o.save(); if (flip) { o.translate(w, 0); o.scale(-1, 1); } o.drawImage(im, 0, 0, w, h); o.restore();
  if (def.across) lapSides(ctx, b, w, line, px, py + down * z, z, t, mix(water, FOAM, 0.62), stir);
  ctx.drawImage(one, 0, 0, w, line, px, py + down * z, w * z, line * z);
  o.globalCompositeOperation = "source-atop"; o.fillStyle = css(mix(water, INK, 0.12), 0.62); o.fillRect(0, line, w, h - line); o.globalCompositeOperation = "source-over";
  for (let v = line; v < h; v++) ctx.drawImage(one, 0, v, w, 1, px + Math.round(Math.sin(v * 0.7 + t * 1.9 + b.id) * 0.7) * z, py + (v + down) * z, w * z, z);
  // The surface against its side, lapping, and rings off it, more of them when it's rocked.
  foam = sized(foam, w, 1); const f = foam.getContext("2d"); f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, foam.width, foam.height); f.drawImage(one, 0, line, w, 1, 0, 0, w, 1); f.globalCompositeOperation = "source-in"; f.fillStyle = css(mix(water, FOAM, 0.62)); f.fillRect(0, 0, w, 1);
  const y = py + def.floats * z;
  for (let u = 0, n = 0; u < w; u += 7, n++) { const lap = Math.sin(n * 1.6 + t * 2.2 + b.id) + Math.sin(n * 4 - t * 1.4), wide = Math.min(7, w - u); ctx.globalAlpha = 0.6 + 0.18 * lap; ctx.drawImage(foam, u, 0, wide, 1, px + u * z, y + (lap > 0.9 ? -z : lap < -1.1 ? z : 0), wide * z, z); }
  ctx.fillStyle = css(mix(water, FOAM, 0.45));
  for (let n = 0; n < 2 && !def.across; n++) {
    const p = (t * 0.32 + n / 2 + b.id * 0.1) % 1; ctx.globalAlpha = (0.22 + 0.5 * stir) * (1 - p);
    for (let u = 4; u < w - 8; u += 13) ctx.fillRect(px + Math.round(u + Math.sin(u + n) * 3) * z, y + Math.round(3 + p * 9 + Math.sin(u * 0.05 + n) * 1.5) * z, 6 * z, z);
    for (const s of [-1, 1]) ctx.fillRect(px + (s < 0 ? Math.round(-2 - p * 7) : Math.round(w + p * 7)) * z, y - z, 2 * z, 2 * z);
  }
  ctx.globalAlpha = 1;
}
// One seen from its end: the water along both its sides, lapping at them, and ripples going off to the left and right.
let rim = null; const edges = new Map();   // edges: picture, flipped or not -> how far it reaches left and right, for every 6 rows
function edgesOf(path, w, h) {
  if (!edges.has(path)) {
    const px = one.getContext("2d").getImageData(0, 0, w, h).data, out = [];
    for (let v = 0; v < h; v += 6) { let l = w, r = -1; for (let y = v; y < Math.min(h, v + 6); y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x); } out.push(r < 0 ? null : [l, r]); }
    edges.set(path, out);
  }
  return edges.get(path);
}
function lapSides(ctx, b, w, h, px, py, z, t, color, stir) {
  const def = BUILDINGS[b.type], ends = edgesOf(posed(def, b.rot).sprite + mirrors(def, b.rot), w, h);
  rim = sized(rim, w, h); const q = rim.getContext("2d"); q.globalCompositeOperation = "copy"; q.drawImage(one, 0, 0, w, h, 0, 0, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = css(color); q.fillRect(0, 0, w, h);
  for (const side of [-1, 1]) for (let v = 0, n = 0; v < h; v += 6, n++) {
    const high = Math.min(6, h - v), lap = Math.sin(n * 1.6 + t * 2.2 + b.id + side) + Math.sin(n * 4 - t * 1.4);
    ctx.globalAlpha = 0.6 + 0.18 * lap; ctx.drawImage(rim, 0, v, w, high, px + side * (lap > 0.9 ? 2 : 1) * z, py + v * z, w * z, high * z);
    for (let k = 0; k < 2; k++) {
      const p = (t * 0.32 + k / 2 + b.id * 0.1) % 1, e = ends[n]; if (!e || (n + k) % 3 === 0) continue;
      ctx.globalAlpha = (0.22 + 0.5 * stir) * (1 - p); ctx.fillStyle = css(color); ctx.fillRect(px + ((side < 0 ? e[0] : e[1]) + side * Math.round(3 + p * 9 + Math.sin(n + k) * 1.5)) * z, py + (v + 1) * z, z, 5 * z);
    }
  }
  ctx.globalAlpha = 1;
}
// One lying across a log that's end-on goes limp once it's down: its head and tail hang over the sides. How limp, 0 to 1, eased.
const limp = new WeakMap(), SAG = { from: 10, over: 24, most: 6 };   // px off its middle where it starts to hang, px more till it hangs all the way, and how far that is
export function slump(a, t) {
  const to = a.act === "bask" && !a.path.length ? 1 : 0, s = limp.get(a) || { v: to, t }; s.v += (to - s.v) * Math.min(1, Math.max(0, t - s.t) * 2); s.t = t; limp.set(a, s); return s.v;
}
let lying = null;
export function drawSlumped(ctx, fx, fy, z, lax, body) {
  const w = 160 * z, h = 90 * z, X = w / 2, Y = 80 * z; lying = sized(lying, w, h); const q = lying.getContext("2d"); q.clearRect(0, 0, lying.width, lying.height); q.imageSmoothingEnabled = false; body(q, X, Y);
  const sag = u => Math.round(SAG.most * lax * Math.min(1, Math.max(0, (Math.abs(u) - SAG.from) / SAG.over)) ** 1.4);
  for (let u = -80, to; u < 80; u = to) { to = u + 1; while (to < 80 && sag(to) === sag(u)) to++; ctx.drawImage(lying, X + u * z, 0, (to - u) * z, h, fx + u * z, fy - Y + sag(u) * z, (to - u) * z, h); }
}
// Hauling itself out: rising up in front of the log, wet to the surface. at: the surface, on screen.
export function drawClimber(ctx, a, fx, fy, z, at, body) {
  const down = Math.round(sunkOf(a)) * z;
  for (const [y, h, alpha] of [[at - 400 * z, 400 * z, 1], [at, 60 * z, 0.3]]) { ctx.save(); ctx.beginPath(); ctx.rect(fx - 200 * z, y, 400 * z, h); ctx.clip(); ctx.globalAlpha = alpha; body(ctx, fx, fy + down); ctx.restore(); }
}
