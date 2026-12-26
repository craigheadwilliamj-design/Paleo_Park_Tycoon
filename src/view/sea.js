// Sea pens as tanks full of water. Each frame a pen is put together on a sheet of its own, from the bottom up: the floor and
// the back wall, shadows, the animals, the water over them, light and ripples. The renderer lays it down in pieces,
// sorted with everything else, so whoever stands behind the tank is hidden by it.
import { TILE } from "./display.js";
import { drawWater } from "./ground.js";
import { hash } from "../sim/decor.js";
import { S_FENCE, W_NONE, W_DEEP } from "../sim/config.js";
import { BIOMES, FENCES } from "../sim/data.js";
import { fenceId } from "../sim/grid.js";

const RIM = 4;            // how far up behind the back rim the water starts, px over the tile's own height
const SHALLOW = 0.45;     // how deep shallow water counts, of 1
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const INK = [9, 38, 66];

const made = new WeakMap();   // world -> its sea pens, until the tiles change
export function seaPens(world) {
  let m = made.get(world);
  if (!m) { m = {}; made.set(world, m); world.bus.on("tilesChanged", () => { m.pens = null; }); }
  if (!m.pens || m.state !== world.state) { m.state = world.state; m.pens = world.state.exhibits.filter(e => BIOMES[e.biome].sea).map(e => layOut(world, e)).filter(Boolean).sort((a, b) => a.y - b.y); }
  return m.pens;
}

// The pieces of a pen's water, in map pixels: { x, y, w, h, key, floor }: key what they sort by, floor where the back wall meets the bottom. Under a wall the water runs on to its rim or window.
function layOut({ state: { grid: g }, derived: { exOf } }, e) {
  const wet = (x, y) => exOf[y * g.w + x] === e.id && g.struct[y * g.w + x] !== S_FENCE && g.water[y * g.w + x] !== W_NONE;
  const wall = (x, y) => (g.struct[y * g.w + x] === S_FENCE && FENCES[fenceId(g, y * g.w + x)].tank) || 0;
  const rects = [], add = (x, y, w, h, key, floor) => rects.push({ x, y, w, h, key, floor });
  for (let x = 0; x < g.w; x++) for (let y = 0; y < g.h; y++) {
    if (!wet(x, y)) continue;
    let n = 1; while (y + n < g.h && wet(x, y + n)) n++;
    const back = wall(x, y - 1), front = wall(x, y + n), key = back ? y - 0.45 : y - 0.4, X = x * TILE;
    const top = y * TILE - (back ? back - RIM : 0), end = (y + n) * TILE + (front ? 10 : 0);
    add(X, top, TILE, end - top, key, y * TILE);
    for (let r = 0; r < n; r++) for (const d of [-1, 1]) if (wall(x + d, y + r)) {
      const a = r ? (y + r) * TILE : top, b = r === n - 1 ? end : (y + r + 1) * TILE;
      add(d < 0 ? X - 8 : X + TILE, a, 8, b - a, key, y * TILE);
    }
    y += n;
  }
  if (!rects.length) return null;
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
  const pen = { id: e.id, wet, mine: (x, y) => exOf[y * g.w + x] === e.id, rects, x, y, w: Math.max(...rects.map(r => r.x + r.w)) - x, h: Math.max(...rects.map(r => r.y + r.h)) - y };
  pen.deep = rects.some(r => g.water[Math.floor((r.y + r.h / 2) / TILE) * g.w + Math.min(g.w - 1, Math.floor((r.x + r.w / 2) / TILE))] === W_DEEP);
  pen.water = BIOMES[e.biome].water.map(rgb); pen.floor = paintFloor(pen, g, rgb(BIOMES[e.biome].ground));
  return pen;
}

// Smooth noise from 0 to 1, `size` px a bump.
function noise(x, y, size) {
  const u = x / size, v = y / size, a = Math.floor(u), b = Math.floor(v), s = t => t * t * (3 - 2 * t), p = s(u - a), q = s(v - b);
  return (hash(a, b) * (1 - p) + hash(a + 1, b) * p) * (1 - q) + (hash(a, b + 1) * (1 - p) + hash(a + 1, b + 1) * p) * q;
}
// The bottom, seen through the water: sand near the surface, lost in blue where it's deep, in steps.
function paintFloor(pen, g, sand) {
  const c = document.createElement("canvas"); c.width = pen.w; c.height = pen.h;
  const q = c.getContext("2d"), im = q.createImageData(pen.w, pen.h);
  const depth = (x, y, own) => (g.struct[y * g.w + x] === S_FENCE || !pen.mine(x, y) ? own : !pen.wet(x, y) ? 0.1 : g.water[y * g.w + x] === W_DEEP ? 1 : SHALLOW);
  for (const r of pen.rects) for (let Y = r.y; Y < r.y + r.h; Y++) for (let X = r.x; X < r.x + r.w; X++) {
    const wallUp = r.floor - Y;
    const own = pen.deep ? 1 : SHALLOW, u = X / TILE - 0.5, v = Y / TILE - 0.5, a = Math.floor(u), b = Math.floor(v), p = u - a, w = v - b;
    let d = (depth(a, b, own) * (1 - p) + depth(a + 1, b, own) * p) * (1 - w) + (depth(a, b + 1, own) * (1 - p) + depth(a + 1, b + 1, own) * p) * w;
    d += (noise(X, Y * 1.5, 22) - 0.5) * 0.16; d = Math.max(0, Math.min(1, Math.round(d * 12) / 12));
    const lump = noise(X + 90, Y * 1.6, 13), ground = mix(sand, [120, 100, 78], lump > 0.68 ? 0.42 : lump < 0.3 ? -0.12 : 0);
    const blue = d < SHALLOW ? pen.water[0] : mix(pen.water[0], mix(pen.water[1], INK, 0.28), (d - SHALLOW) / (1 - SHALLOW));
    let col = mix(ground, blue, Math.min(0.92, 0.36 + d * 0.8));
    if (wallUp > 0) col = mix(mix(col, pen.water[0], 0.1 + 0.05 * Math.floor(wallUp / 4)), INK, wallUp < 3 ? 0.3 : 0.14);   // the back wall, going down to the floor
    const k = ((Y - pen.y) * pen.w + X - pen.x) * 4; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255;
  }
  q.putImageData(im, 0, 0); return c;
}

// Light through the surface: a net of bright lines that never sits still. A square that repeats, `n` frames round.
const NET = { size: 72, n: 24, s: 0.16, spots: 14 };
let nets = null;
function net(t) {
  if (!nets) nets = Array.from({ length: NET.n }, (_, f) => {
    const S = NET.size, c = document.createElement("canvas"); c.width = c.height = S; const q = c.getContext("2d"); q.fillStyle = "#e2fbff";
    const at = Array.from({ length: NET.spots }, (_, k) => { const a = f / NET.n * 6.2832 * (k % 2 ? 1 : -1) + hash(k, 5) * 6.28; return [hash(k, 1) * S + Math.cos(a) * 7, hash(k, 2) * S + Math.sin(a) * 6]; });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const w = 6.2832 / S, X = x + Math.sin(y * w * 3 + f * 6.2832 / NET.n) * 3 + Math.sin(y * w * 5) * 1.5, Y = y + Math.sin(x * w * 2 + 1) * 3 + Math.sin(x * w * 4 - f * 6.2832 / NET.n) * 2;
      let a = 1e9, b = 1e9;
      for (const [u, v] of at) { let i = Math.abs(X - u) % S, j = Math.abs(Y - v) % S; i = Math.min(i, S - i); j = Math.min(j, S - j) * 1.5; const d = Math.hypot(i, j); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      // Broken up, so it's glints and arcs and not a mesh.
      const lit = Math.sin((x + y) * w * 2 + f * 6.2832 / NET.n) + Math.sin((x * 3 - y * 2) * w + 2) + Math.sin(y * w * 4 + x * w - 1);
      if (b - a < 0.35 + lit * 0.75) q.fillRect(x, y, 1, 1);
    }
    return c;
  });
  return nets[Math.floor(t / NET.s) % NET.n];
}

let sheet = null, one = null;
const sized = (c, w, h) => { c = c || document.createElement("canvas"); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; };
// Build the pens in view. swimmers: a pen's animals, { a, box, tall } (box: their picture's edges in map px). low(q, id): what lies on the bottom.
// shade(q, a, x, y) and body(q, a, x, y) draw an animal's shadow and the animal, its feet at a screen spot. Returns pieces for the walkers' pass.
export function fillTanks(ctx, world, cam, t, { swimmers, low, shade, body, selected }) {
  const z = cam.zoom, W = ctx.canvas.width, H = ctx.canvas.height, sx = X => Math.round((X - cam.x) * z), sy = Y => Math.round((Y - cam.y) * z), out = [];
  const pens = seaPens(world).filter(p => sx(p.x) < W && sy(p.y) < H && sx(p.x + p.w) > 0 && sy(p.y + p.h) > 0); if (!pens.length) return out;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement("canvas"); sheet.width = W; sheet.height = H; }
  const q = sheet.getContext("2d"); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false;
  for (const p of pens) {
    q.save(); q.beginPath();
    for (const r of p.rects) { const x = sx(r.x), y = sy(r.y); q.rect(x, y, sx(r.x + r.w) - x, sy(r.y + r.h) - y); }
    q.clip();
    q.drawImage(p.floor, sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z));
    low(q, p.id);
    const tint = mix(p.water[p.deep ? 1 : 0], INK, p.deep ? 0.1 : 0), css = `rgb(${tint.map(Math.round)})`;
    const here = swimmers(p.id).map(s => {   // up and down in the water, slowly, each in its own time; never out through the surface at the back
      const tall = s.box[3] - s.box[1], rise = 0.5 + 0.5 * Math.sin(t * 0.35 + s.a.id * 2.4), lift = Math.min((p.deep ? 9 : 4) * rise, s.box[1] - (topAt(p, s.a.x * TILE, s.a.y * TILE) + 2));
      return { ...s, tall, rise, lift: Math.round(lift) };
    }).sort((m, n) => m.a.y - n.a.y);
    for (const s of here) { q.globalAlpha = 0.3 - 0.1 * s.rise; shade(q, s.a, sx(s.a.x * TILE), sy(s.a.y * TILE + (p.deep ? 7 : 3) + Math.max(0, -s.lift))); }
    q.globalAlpha = 1;
    for (const s of here) {
      const pad = 48, w = Math.ceil((s.box[2] - s.box[0] + 2 * pad) * z), h = Math.ceil((s.tall + 2 * pad) * z); one = sized(one, w, h);
      const o = one.getContext("2d"); o.clearRect(0, 0, one.width, one.height); o.imageSmoothingEnabled = false;
      const X = sx(s.a.x * TILE), Y = sy(s.a.y * TILE), left = X - Math.round((s.a.x * TILE - s.box[0] + pad) * z), top = Y - Math.round((s.a.y * TILE - s.box[1] + pad) * z);
      body(o, s.a, X - left, Y - top);
      // Water between it and us: bluer the deeper it is, and more towards its belly.
      const thick = (p.deep ? 0.44 : 0.3) - (p.deep ? 0.14 : 0.08) * s.rise, grad = o.createLinearGradient(0, pad * z, 0, h - pad * z);
      grad.addColorStop(0, css.replace(")", `,${thick})`).replace("rgb", "rgba")); grad.addColorStop(1, css.replace(")", `,${thick + 0.26})`).replace("rgb", "rgba"));
      o.globalCompositeOperation = "source-atop"; o.fillStyle = grad; o.fillRect(0, 0, w, h); o.globalCompositeOperation = "source-over";
      // The moving surface bends it: rows slide a pixel either way.
      const row = Math.max(1, Math.round(2 * z)), up = s.lift * z;
      for (let v = 0; v < h; v += row) { const n = Math.min(row, h - v), bend = Math.round(Math.sin((v + top + cam.y * z) / z * 0.33 + t * 1.9) * 0.8) * z; q.drawImage(one, 0, v, w, n, left + bend, Math.round(top - up) + v, w, n); }
      if (selected === s.a) { q.strokeStyle = "#ffffff"; q.lineWidth = 1; q.strokeRect(sx(s.box[0]) - 2, sy(s.box[1] - s.lift) - 2, (s.box[2] - s.box[0]) * z + 4, s.tall * z + 4); }
      breath(q, s, sx, sy, z, t);
    }
    // The light falls on the floor and on their backs alike.
    q.globalAlpha = p.deep ? 0.16 : 0.3; const im = net(t), S = NET.size;
    for (let y = Math.floor(p.y / S) * S; y < p.y + p.h; y += S) for (let x = Math.floor(p.x / S) * S; x < p.x + p.w; x += S) if (sx(x + S) > 0 && sx(x) < W && sy(y + S) > 0 && sy(y) < H) q.drawImage(im, sx(x), sy(y), S * z, S * z);
    q.globalAlpha = 1;
    drawWater(q, world, t, { x: cam.x, y: cam.y, w: W / z, h: H / z }, sx, sy, z, false);
    q.restore();
    for (const r of p.rects) out.push({ k: "w", m: { x: r.x / TILE, y: r.key }, r });
  }
  return out;
}
// Lay one piece down.
export function drawPiece(ctx, r, cam) {
  const z = cam.zoom, x = Math.max(0, Math.round((r.x - cam.x) * z)), y = Math.max(0, Math.round((r.y - cam.y) * z)), w = Math.min(sheet.width, Math.round((r.x + r.w - cam.x) * z)) - x, h = Math.min(sheet.height, Math.round((r.y + r.h - cam.y) * z)) - y;
  if (w > 0 && h > 0) ctx.drawImage(sheet, x, y, w, h, x, y, w, h);
}
// Where the water starts over a spot in it.
function topAt(p, X, Y) { const r = p.rects.find(r => X >= r.x && X < r.x + r.w && Y >= r.y && Y < r.y + r.h); return r ? r.y : p.y; }
// Every so often a few bubbles leave its mouth and wobble up.
function breath(q, { a, box, tall, lift }, sx, sy, z, t) {
  const every = 7 + a.id % 4, run = (t + a.id * 1.7) % every, big = tall > 20;
  for (let k = 0; k < (big ? 6 : 3); k++) {
    const age = run - k * 0.22; if (age < 0 || age > 1.7) continue;
    const n = big && k % 2 ? 2 : 1, x = (a.face || 1) > 0 ? box[2] - 3 : box[0] + 3, u = Math.round(Math.sin(age * 5 + k * 2) * 2), v = Math.round(age * (big ? 22 : 11));
    q.globalAlpha = Math.min(0.85, (1.7 - age) * 1.5); q.fillStyle = "#d8f6fb"; q.fillRect(sx(Math.round(x) + u), sy(Math.round(box[1] + tall * 0.55 - lift) - v), n * z, n * z);
  }
  q.globalAlpha = 1;
}
