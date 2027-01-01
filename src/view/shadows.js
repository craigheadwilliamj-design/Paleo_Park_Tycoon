// Shadows on the ground: every prop, building, wall, animal and person throws one to the lower right, shaped from its own
// picture. They all go on one see-through sheet between the ground and what stands on it, so two that cross don't get darker.
import { TILE } from "./display.js";
import { changedBox, groundLayers } from "./changes.js";
import { BIOMES, BUILDINGS, DECOR, FENCES } from "../sim/data.js";
import { S_FENCE, W_NONE, F_GATE } from "../sim/config.js";
import { bldSize, fenceId, posed } from "../sim/grid.js";
import { hash, placedDecor } from "../sim/decor.js";
import { doorway } from "../sim/dens.js";
import { filterWall, mirrored } from "../sim/water.js";
import { midOf, boothLeft } from "../sim/rides.js";
import { clutterOf, detailArt } from "./ground.js";
import { lampsOf, lampPicture } from "./light.js";

const SUN = { x: 0.42, y: 0.16, tall: 56, past: 0.45 };   // px right and down a shadow runs for each px of height; past `tall` px, height counts for less
const INK = "#141a2e", DARK = 0.32;
const PROP = 0.85;   // the same as past, for plants and rocks: a tall tree's crown lands clear of its trunk
const SQUASH = 0.5, TILT = 0.75;   // how flat a round thing's shadow lies; how deep a tile of a box looks
const reach = (h, past = SUN.past) => (h <= SUN.tall ? h : SUN.tall + (h - SUN.tall) * past);

// ---- one picture's shadow ----
// Round things (plants, rocks, animals): each run of solid pixels in a row is a disc at that height, laid on the ground where
// the light throws it. deep: the most a disc's half width counts towards its depth, so a long animal isn't as deep as it's long.
// Returns { c, x, y }: a canvas, and where its corner goes from the picture's corner.
let pad = null;
// src: the part of the picture to read, then where it goes in the w x h, if not all over it.
function pixels(im, [sx, sy, sw, sh, dx = 0, dy = 0, dw, dh], w, h, flip) {
  pad = pad || document.createElement("canvas"); pad.width = w; pad.height = h;   // sizing it clears it
  const q = pad.getContext("2d", { willReadFrequently: true });
  if (flip) { q.translate(w, 0); q.scale(-1, 1); }
  q.drawImage(im, sx, sy, sw, sh, dx, dy, dw ?? w, dh ?? h);
  return q.getImageData(0, 0, w, h).data;
}
function runsOf(data, w, h) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = []; let from = -1, last = -9;
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 200) { if (x - last > 3) { if (from >= 0) row.push([from, last + 1]); from = x; } last = x; }
    if (from >= 0) row.push([from, last + 1]);
    rows.push(row);
  }
  return rows;
}
// prop: a plant or rock ("leafy" or "rock"), which stands where its body meets the ground, not on its lowest pebble or root tip.
function round(data, w, h, foot, deep, prop, long) {
  const rows = runsOf(data, w, h), spans = new Map(); let x0 = 1e9, x1 = -1e9;
  const wide = row => Math.max(0, ...row.map(([a, b]) => b - a)), low = rows.slice(Math.floor(h * (prop === "leafy" ? 0.94 : 0.8))), most = Math.max(...low.map(wide));
  if (prop) { foot = h; while (wide(rows[foot - 1]) < most * 0.5) foot--; }
  const base = rows[Math.min(h - 1, foot - 2)] || [], lift = Math.min(deep, (prop ? most : wide(base)) / 2) * SQUASH * (prop ? 1 : 0.6);   // the foot is the near edge; the middle stands behind it
  rows.forEach((row, y) => {
    const up = reach(Math.max(0, foot - 1 - y), prop ? PROP : SUN.past) * long, under = Math.max(0, y - foot + 1);
    for (const [a, b] of row) {
      const r = (b - a) / 2, cx = (a + b) / 2 + up * SUN.x, ry = Math.max(1, Math.min(r, deep) * SQUASH), cy = prop && under ? y + 1 - ry : foot - lift + up * SUN.y + under;
      for (let v = Math.round(cy - ry); v < Math.round(cy + ry); v++) {
        const half = r * Math.sqrt(Math.max(0, 1 - ((v + 0.5 - cy) / ry) ** 2)); if (half < 0.5) continue;
        const l = Math.round(cx - half), e = Math.round(cx + half);
        if (!spans.has(v)) spans.set(v, []); spans.get(v).push([l, e]); x0 = Math.min(x0, l); x1 = Math.max(x1, e);
      }
    }
  });
  if (prop) for (const [v, l, e] of lip(data, w, h, prop)) { if (!spans.has(v)) spans.set(v, []); spans.get(v).push([l, e]); x0 = Math.min(x0, l); x1 = Math.max(x1, e); }
  if (!spans.size) return { c: null, x: 0, y: 0 };
  const y0 = Math.min(...spans.keys()), c = document.createElement("canvas"); c.width = x1 - x0; c.height = Math.max(...spans.keys()) - y0 + 1;
  const q = c.getContext("2d"); q.fillStyle = INK;
  for (const [v, list] of spans) for (const [l, e] of list) q.fillRect(l - x0, v - y0, e - l, 1);
  return prop === "leafy" ? { c: clumps(c), x: x0 - CLUMP, y: y0 - CLUMP } : { c, x: x0, y: y0 };
}
// The shade along a prop's front edge: a few px below its lowest pixels, bridging the gaps between loose stones and roots.
// Returns [row, from, to] runs, a pixel wide.
const LIP = { gap: 11, px: 4, rock: { zone: 0.78, up: 9 }, leafy: { zone: 0.92, up: 0 } };   // zone: how far down the picture its foot starts; up: px it runs back up behind the edge
function lip(data, w, h, prop) {
  const { zone, up } = LIP[prop];
  const low = [], out = [];
  for (let x = 0; x < w; x++) { let y = h - 1; while (y >= h * zone && data[(y * w + x) * 4 + 3] <= 200) y--; low.push(y >= h * zone ? y : -1); }
  const line = low.map((_, x) => {   // the lowest straight bridge over this column
    let best = low[x];
    for (let a = 1; a <= LIP.gap; a++) for (let b = 1; b <= LIP.gap; b++) { const l = low[x - a] ?? -1, r = low[x + b] ?? -1; if (l >= 0 && r >= 0) best = Math.max(best, Math.round((l * b + r * a) / (a + b))); }
    return best;
  });
  for (let x = 0; x < w; x++) {
    if (line[x] < 0) continue;
    let l = x, r = x; while (l > 0 && line[l - 1] >= 0) l--; while (r < w - 1 && line[r + 1] >= 0) r++;
    const edge = Math.min(1, (Math.min(x - l, r - x) + 1) / 9), d = Math.round(LIP.px * Math.sqrt(1 - (1 - edge) ** 2));   // thins out at both ends
    if (prop === "leafy" && x - l < 5) continue;   // its leafy edge adds that much
    for (let y = line[x] - up; y <= line[x] + d; y++) out.push([y, x + 1, x + 2]);
  }
  return out;
}
// A leafy edge: round clumps set along the outline, so a crown's shadow isn't a smooth oval.
const CLUMP = 5;
function clumps(c) {
  const w = c.width, h = c.height, out = document.createElement("canvas"); out.width = w + 2 * CLUMP; out.height = h + 2 * CLUMP;
  const d = c.getContext("2d").getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, put = [];
  const q = out.getContext("2d"); q.fillStyle = INK; q.drawImage(c, CLUMP, CLUMP);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y) || (on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) continue;
    const r = 2 + Math.floor(hash(x, y) * 3);
    if (put.some(([u, v, s]) => Math.hypot(u - x, (v - y) * 1.5) < s + r + 1)) continue;
    put.push([x, y, r]);
    for (let v = -r; v <= r; v++) { const n = Math.round(Math.sqrt((r + 0.4) ** 2 - v * v)); if (Math.abs(v) < r) q.fillRect(x + CLUMP - n, y + CLUMP + v, 2 * n + 1, 1); }
  }
  return out;
}
const made = new Map();
function castOf(key, im, src, w, h, foot, deep, flip, prop, long = 1) {
  let s = made.get(key);
  if (!s) { if (made.size > 900) made.clear(); s = round(pixels(im, src, w, h, flip), w, h, foot, deep, prop, long); made.set(key, s); }
  return s;
}
const lay = (q, s, x, y, z) => { if (s.c) q.drawImage(s.c, x + s.x * z, y + s.y * z, s.c.width * z, s.c.height * z); };
// Boxes (buildings, shelters, walls): the ground they stand on, dragged the way the light goes.
function box(q, x, y, w, h, up) {
  q.fillStyle = INK;
  for (let k = 0, n = Math.ceil(reach(up) * SUN.x); k <= n; k++) q.fillRect(Math.round(x) + k, Math.round(y + k * SUN.y / SUN.x), Math.round(w), Math.round(h));
}

// A shelter's, a column at a time: a curved roof throws less where it's low. Only what stands on the ground: not the eaves.
function denShade(q, im, x, foot, deep, flip) {
  const w = im.naturalWidth, h = im.naturalHeight, d = pixels(im, [0, 0, w, h], w, h, flip), solid = (u, v) => d[(v * w + u) * 4 + 3] > 127;
  for (let u = 0; u < w; u++) {
    if (!solid(u, h - 3)) continue;
    let top = 0; while (!solid(u, top)) top++;
    const high = h - top, back = Math.min(deep, Math.round(high * 0.6)); box(q, x + u, foot - back, 1, back, Math.max(5, high - back));
  }
}

// ---- what never moves ----
// Painted once onto a sheet the size of the map, and again when the tiles change or a picture arrives.
const sheets = new WeakMap(), widths = new Map();
// The columns a building's walls stand on: what's solid near its foot.
function stand(path, im, sw) {
  if (!widths.has(path)) {
    const h = im.naturalHeight, d = pixels(im, [0, 0, sw, h], sw, h), low = runsOf(d, sw, h).slice(-6).flat();
    widths.set(path, low.length ? [Math.min(...low.map(r => r[0])), Math.max(...low.map(r => r[1]))] : [0, sw]);
  }
  return widths.get(path);
}
// The columns a wall running down the map stands on, from its cell in the sheet (tools/sprites/fences.py).
function thick(path, im) {
  if (!widths.has(path)) { const runs = runsOf(pixels(im, [5 * TILE, 28, TILE, 8], TILE, 8), TILE, 8).flat(); widths.set(path, runs.length ? [Math.min(...runs.map(r => r[0])), Math.max(...runs.map(r => r[1]))] : [5, 11]); }
  return widths.get(path);
}
// Has anything that throws one of these shadows changed since the last look?
function moved(m, world) {
  const { state, derived } = world, g = state.grid;
  const now = state.buildings.map(b => [b.id, b.type, b.x, b.y, b.rot, BUILDINGS[b.type].cleans ? JSON.stringify(filterWall(state, derived, b)) : ""].join()).join(";") + "|" + lampsOf(world).map(l => l.x + "," + l.y).join(";");
  const box = changedBox(m, g, [...groundLayers(world), g.fence, g.flags]), same = now === m.now; m.now = now;
  return !!box || !same;
}
function paintSheet(m, world, img, skip) {
  const { state } = world, g = state.grid, c = m.c; m.missing = false;
  c.width = g.w * TILE; c.height = g.h * TILE;
  const q = c.getContext("2d"), get = path => { const im = img(path); if (!im) m.missing = true; return im; };
  const plant = (path, x, foot, wide, flip, long) => {
    const im = get(path); if (!im) return;
    const w = im.naturalWidth, h = im.naturalHeight, rock = path.includes("/rocks/");
    lay(q, castOf(path + flip, im, [0, 0, w, h], w, h, h, rock ? 26 : 44, flip, rock ? "rock" : "leafy", long), Math.round(x + wide * TILE / 2 - w / 2), foot - h, 1);
  };
  const art = detailArt();
  if (!art) m.missing = true;
  else for (const { x, y, row, col, low } of clutterOf(world)) {
    const n = art.cell, X = x * TILE + (TILE - n) / 2, Y = y * TILE + TILE - 2 - n;
    if (low) for (let k = 1; k <= low; k++) q.drawImage(inked(`detail${row},${col}`, art.im, [col * n, row * n, n, n]), X + k, Y + Math.ceil(k / 2));   // it lies flat: its own shape, slid out from under it
    else lay(q, castOf(`detail${row},${col}`, art.im, [col * n, row * n, n, n], n, n, n, 8, false), X, Y, 1);
    q.globalCompositeOperation = "destination-out"; q.drawImage(art.im, col * n, row * n, n, n, X, Y, n, n); q.globalCompositeOperation = "source-over";   // it's painted on the ground, under this sheet: keep it lit
  }
  walls(q, world, true, get);
  // A sea wall holds its water up at the rim, so nothing falls on it.
  const sea = new Set(state.exhibits.filter(e => BIOMES[e.biome].sea).map(e => e.id));
  if (sea.size) for (let i = 0; i < g.struct.length; i++) if (sea.has(world.derived.exOf[i]) && g.struct[i] !== S_FENCE) q.clearRect(i % g.w * TILE - 5, Math.floor(i / g.w) * TILE - 5, TILE + 10, TILE + 10);   // and the water's edge under the wall
  walls(q, world, false, get);
  const lamp = lampPicture();
  for (const l of lampsOf(world)) lay(q, castOf("lamp", lamp, [0, 0, lamp.width, lamp.height], lamp.width, lamp.height, lamp.height - 1, 6, false), l.x * TILE + 3, l.y * TILE - 22, 1);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    const own = placedDecor(g, i), d = own && DECOR[own.type];
    if (!d || !d.sprites) continue;
    const path = d.sprites[own.look % d.sprites.length], flip = own.look >= d.sprites.length;
    if (!d.flat) { if (g.water[i] === W_NONE || d.water === "edge") plant(path, x * TILE, (y + 1) * TILE - 2, 1, flip); continue; }
    const im = get(path); if (!im) continue;   // floating: its own outline, a little to the lower right
    const w = im.naturalWidth, h = im.naturalHeight;
    q.save(); q.translate(Math.round(x * TILE + 8 - w / 2) + 2, Math.round(y * TILE + 8 - h / 2) + 2); if (flip) { q.translate(w, 0); q.scale(-1, 1); }
    q.drawImage(inked(path, im), 0, 0); q.restore();
  }
  for (const b of state.buildings) {
    if (b.id === skip) continue;
    const def = BUILDINGS[b.type], rot = def.still ? 0 : b.rot || 0, [bw, bh] = bldSize(def, rot), X = b.x * TILE, foot = (b.y + bh) * TILE;
    if (def.water === "sea" || def.feeds && def.water) continue;   // under water: sea.js draws the shadow of what's in a tank
    if (def.flat || def.floats) continue;
    if (def.plant && !def.den) { plant(def.sprite, X, foot - 2, def.w, !!(rot & 1), def.long); continue; }
    if (def.tall || def.cleans) { const end = def.hung && rot & 1; plant(end ? def.spriteSide : def.cleans ? posed(def, rot).sprite : def.sprite, X, foot, end || def.cleans ? bw : def.w, !!def.cleans && mirrored(filterWall(state, world.derived, b), rot)); continue; }
    if (def.bubbles) continue;   // on the bottom
    if (def.half || def.smashed) continue;   // drawn with what moves: it shrinks
    if (def.rolls) continue;   // drawn with what moves
    const path = def.den ? posed(def, rot).sprite : rot === 0 ? def.sprite : rot === 2 ? def.spriteBack : def.spriteSide, im = path && get(path); if (!im) continue;
    const sw = im.naturalWidth / (def.frames || 1), deep = Math.round(bh * TILE * TILT);
    let [l, r] = stand(path, im, sw); if (rot === 3 && !def.den) [l, r] = [sw - r, sw - l];
    if (def.ride) { const { up, rim, tilt, booth } = def.ride, mid = X + midOf(b); q.beginPath(); q.ellipse(mid + 5, foot - up + 11, rim, rim * tilt, 0, 0, 7); q.fill(); box(q, mid + rim * 0.3, foot - up - 4, rim * 0.7, 14, 40); box(q, boothLeft(b) ? mid - 86 : mid + 62, foot - 13 - booth[rot], 26, 12, 40); continue; }   // the deck's, and what stands on it
    if (def.round) { const [rx, ry] = def.round; q.beginPath(); q.ellipse(X + bw * TILE / 2 + 6, foot - ry + 2, rx, ry, 0, 0, 7); q.fill(); continue; }
    if (def.pits || def.spots) { box(q, X + 2, foot - bh * TILE + 6, bw * TILE - 4, bh * TILE - 7, 7); continue; }   // only its rim
    if (def.gate) {   // the sun gets through it
      const [from, n] = def.gate; for (const x of [0, from + n]) box(q, X + x * TILE + 1, foot - deep - 1, from * TILE - 2, deep, 30); continue;
    }
    if (def.den) { denShade(q, im, X + (bw * TILE - sw) / 2, foot - 3, deep, doorway(b) < 0); continue; }
    box(q, X + (bw * TILE - sw) / 2 + l, foot - deep - 1, r - l, deep, Math.max(5, im.naturalHeight - deep));
  }
}
// The solid walls: tanks (sea walls) or the rest. Glass and wire only keep the thin line in their own art.
function walls(q, { state: { grid: g } }, tanks, img) {
  const on = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.struct[y * g.w + x] === S_FENCE;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x; if (g.struct[i] !== S_FENCE || g.flags[i] & F_GATE && !FENCES[fenceId(g, i)].holds) continue;
    const f = FENCES[fenceId(g, i)]; if (!f.casts || !!f.tank !== tanks) continue;
    const im = img(f.sprite), [a, b] = im ? thick(f.sprite, im) : [2, 14], l = on(x - 1, y) ? 0 : a, r = on(x + 1, y) ? TILE : b;
    box(q, x * TILE + l, y * TILE, r - l, TILE - (on(x, y + 1) ? 0 : 2), f.casts);
  }
}
const inks = new Map();
function inked(path, im, [sx, sy, w, h] = [0, 0, im.naturalWidth, im.naturalHeight]) {
  if (!inks.has(path)) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const q = c.getContext("2d"); q.drawImage(im, sx, sy, w, h, 0, 0, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = INK; q.fillRect(0, 0, c.width, c.height);
    inks.set(path, c);
  }
  return inks.get(path);
}

// ---- what moves ----
// An animal's: from the very frame it shows. frame: { key, im, src, off, w, h (its whole frame), anchor, scale }, its feet at fx, fy.
export function castAnimal(q, { key, im, src, off, w, h, anchor, scale }, fx, fy, z) {
  const W = Math.round(w * scale), H = Math.round(h * scale), ax = Math.round(anchor[0] * scale), foot = Math.round(anchor[1] * scale), kx = W / w, ky = H / h;
  lay(q, castOf(key, im, [...src, off[0] * kx, off[1] * ky, src[2] * kx, src[3] * ky], W, H, foot, 13, false), fx - ax * z, fy - foot * z, z);
}
const PERSON = [[-5, -2, 10], [-6, -1, 14], [-6, 0, 18], [-5, 1, 20], [-2, 2, 18], [4, 3, 11]];   // [x, y, width] a row
const people = [null, null];   // a grown up's and a kid's, each one picture
function personShade(kid) {
  const c = document.createElement("canvas"); c.width = 22; c.height = 6; const q = c.getContext("2d"); q.fillStyle = INK;
  for (const [x, y, w] of PERSON) q.fillRect(x + 6, y + 2, Math.round(w * (kid ? 0.75 : 1)), 1);
  return c;
}
export function castPerson(q, fx, fy, z, kid = 0) { const k = kid ? 1 : 0, c = people[k] || (people[k] = personShade(k)); q.drawImage(c, fx - 6 * z, fy - 2 * z, 22 * z, 6 * z); }
// A ball: a plain oval. Its picture's corner at x, y.
export function castBall(q, path, im, x, y, z) { const w = im.naturalWidth, h = im.naturalHeight; lay(q, castOf(path, im, [0, 0, w, h], w, h, h, 44, false), x, y, z); }
// A crate or cart w px wide and h tall.
export function castBox(q, fx, fy, w, h, z) {
  q.fillStyle = INK; const n = Math.round(h * SUN.x);
  for (let k = 0; k <= n; k++) q.fillRect(Math.round(fx + (k - w / 2) * z), Math.round(fy + (Math.round(k * SUN.y / SUN.x) - 4) * z), Math.round(w * z), 5 * z);
}

// How dark they are: softer after dark and under a dull sky.
export const strength = (lit, sky) => DARK * (1 - 0.5 * lit) * (sky.kind ? 1 - 0.55 * sky.amount : 1);

// The whole sheet over the view. movers(q) adds what moves; skip: the building in the player's hand.
let view = null;
export function drawShadows(ctx, world, cam, img, dark, skip, movers) {
  let m = sheets.get(world);
  if (!m) { m = { c: document.createElement("canvas"), dirty: true }; sheets.set(world, m); world.bus.on("tilesChanged", () => { m.dirty = true; }); }
  const again = m.missing && performance.now() - m.at > 300 || m.skip !== skip;
  if (m.dirty || again || m.state !== world.state) {
    m.dirty = false; m.state = world.state; m.skip = skip;
    if (moved(m, world) || again) { paintSheet(m, world, img, skip); m.at = performance.now(); }
  }
  const W = ctx.canvas.width, H = ctx.canvas.height, z = cam.zoom;
  view = view || document.createElement("canvas");
  if (view.width !== W || view.height !== H) { view.width = W; view.height = H; }
  const q = view.getContext("2d"); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false;
  const x = Math.max(0, Math.floor(cam.x)), y = Math.max(0, Math.floor(cam.y)), w = Math.min(m.c.width - x, Math.ceil(W / z) + 2), h = Math.min(m.c.height - y, Math.ceil(H / z) + 2);
  if (w > 0 && h > 0) q.drawImage(m.c, x, y, w, h, Math.round((x - cam.x) * z), Math.round((y - cam.y) * z), w * z, h * z);
  movers(q);
  ctx.globalAlpha = dark; ctx.drawImage(view, 0, 0); ctx.globalAlpha = 1;
}
