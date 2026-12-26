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

// The pieces of a pen's water, in map pixels: { x, y, w, h, key, floor, end }: key what they sort by, floor and end the rows its tiles start and stop at. Under a wall the water runs on to its rim or window.
function layOut({ state: { grid: g }, derived: { exOf } }, e) {
  const wet = (x, y) => exOf[y * g.w + x] === e.id && g.struct[y * g.w + x] !== S_FENCE && g.water[y * g.w + x] !== W_NONE;
  const wall = (x, y) => (g.struct[y * g.w + x] === S_FENCE && FENCES[fenceId(g, y * g.w + x)].tank) || 0;
  const rects = [], add = (x, y, w, h, key, floor, end) => rects.push({ x, y, w, h, key, floor, end });
  for (let x = 0; x < g.w; x++) for (let y = 0; y < g.h; y++) {
    if (!wet(x, y)) continue;
    let n = 1; while (y + n < g.h && wet(x, y + n)) n++;
    const back = wall(x, y - 1), front = wall(x, y + n), key = back ? y - 0.45 : y - 0.4, X = x * TILE;
    const top = y * TILE - (back ? back - RIM : 0), end = (y + n) * TILE + (front ? 10 : 0);
    add(X, top, TILE, end - top, key, y * TILE, (y + n) * TILE);
    for (const d of [-1, 1]) for (let r = 0; r < n; r++) {
      if (!wall(x + d, y + r)) continue;
      const from = r; while (r + 1 < n && wall(x + d, y + r + 1)) r++;
      const a = from ? (y + from) * TILE : top, b = r === n - 1 ? end : (y + r + 1) * TILE;
      add(d < 0 ? X - 8 : X + TILE, a, 8, b - a, key, y * TILE, (y + n) * TILE);
    }
    y += n;
  }
  if (!rects.length) return null;
  // Side by side and alike is one piece: a plain box of a tank draws much faster than its strips.
  rects.sort((a, b) => a.y - b.y || a.h - b.h || a.key - b.key || a.x - b.x);
  for (let k = rects.length - 1; k; k--) { const a = rects[k - 1], b = rects[k]; if (a.x + a.w === b.x && ["y", "h", "key", "floor", "end"].every(n => a[n] === b[n])) { a.w += b.w; rects.splice(k, 1); } }
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
  const pen = { id: e.id, wet, mine: (x, y) => exOf[y * g.w + x] === e.id, rects, x, y, w: Math.max(...rects.map(r => r.x + r.w)) - x, h: Math.max(...rects.map(r => r.y + r.h)) - y };
  pen.deep = rects.some(r => g.water[Math.floor((r.y + r.h / 2) / TILE) * g.w + Math.min(g.w - 1, Math.floor((r.x + r.w / 2) / TILE))] === W_DEEP);
  pen.water = BIOMES[e.biome].water.map(rgb); Object.assign(pen, paintFloor(pen, g, rgb(BIOMES[e.biome].ground)));
  return pen;
}

// Smooth noise from 0 to 1, `size` px a bump.
function noise(x, y, size) {
  const u = x / size, v = y / size, a = Math.floor(u), b = Math.floor(v), s = t => t * t * (3 - 2 * t), p = s(u - a), q = s(v - b);
  return (hash(a, b) * (1 - p) + hash(a + 1, b) * p) * (1 - q) + (hash(a, b + 1) * (1 - p) + hash(a + 1, b + 1) * p) * q;
}
// How far a spot is from the pen's dry land, px, rounded off in the corners. `land`: its dry tiles. Far away is far enough.
const FAR = 48, ROUND = 3;
function shoreAt(land, X, Y) {
  let sum = 0;
  for (const [x, y] of land) {
    const u = Math.max(x * TILE - X, 0, X - (x + 1) * TILE), v = Math.max(y * TILE - Y, 0, Y - (y + 1) * TILE);
    if (u < FAR && v < FAR) sum += Math.exp(-Math.hypot(u, v) / ROUND);
  }
  return sum ? Math.min(FAR, -ROUND * Math.log(sum)) : FAR;
}
// The bottom, seen through the water: sand near the surface, lost in blue where it's deep, in steps. Clear where the beach is dry, so
// it's also the water's outline. With a beach, shore: the damp sand along it (and dry sand up the walls) and the foam, `n` pictures round.
const EDGE = { at: 5, wave: 5, damp: 3, slope: [16, 34] }, FOAM = { n: 16, s: 0.22 };   // at, wave: where the water stops, px in from the land; slope: px down to the full depth, shallow and deep
function paintFloor(pen, g, sand) {
  const pic = () => { const c = document.createElement("canvas"); c.width = pen.w; c.height = pen.h; const q = c.getContext("2d"); return { c, q, im: q.createImageData(pen.w, pen.h) }; };
  const put = (o, X, Y, col, a = 255) => { const k = ((Y - pen.y) * pen.w + X - pen.x) * 4, d = o.im.data; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = a; };
  const floor = pic(), land = [], own = pen.deep ? 1 : SHALLOW;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (pen.mine(x, y) && g.struct[y * g.w + x] !== S_FENCE && !pen.wet(x, y)) land.push([x, y]);
  const foam = land.length ? Array.from({ length: FOAM.n }, pic) : [];
  const depth = (x, y) => (!pen.wet(x, y) ? own : g.water[y * g.w + x] === W_DEEP ? 1 : SHALLOW);
  for (const r of pen.rects) {
    const near = land.filter(([x, y]) => (x + 1) * TILE > r.x - FAR && x * TILE < r.x + r.w + FAR && (y + 1) * TILE > r.y - FAR && y * TILE < r.y + r.h + FAR);
    for (let Y = r.y; Y < r.y + r.h; Y++) for (let X = r.x; X < r.x + r.w; X++) {
      const wallUp = r.floor - Y, on = Math.max(r.floor, Math.min(r.end - 1, Y));   // up a wall the edge runs straight on
      const shore = near.length ? shoreAt(near, X + 0.5, on + 0.5) - EDGE.at - (noise(X, Y, 11) - 0.5) * EDGE.wave : FAR;
      if (shore < 0) {
        const damp = shore > -EDGE.damp;
        if (wallUp > 0 || Y >= r.end) foam.forEach(o => put(o, X, Y, damp ? mix(sand, [120, 100, 78], 0.35) : sand)); else if (damp) foam.forEach(o => put(o, X, Y, [96, 74, 48], 90));
        continue;
      }
      const u = X / TILE - 0.5, v = Y / TILE - 0.5, a = Math.floor(u), b = Math.floor(v), p = u - a, w = v - b;
      const full = (depth(a, b) * (1 - p) + depth(a + 1, b) * p) * (1 - w) + (depth(a, b + 1) * (1 - p) + depth(a + 1, b + 1) * p) * w;
      const down = Math.min(1, shore / EDGE.slope[full > (1 + SHALLOW) / 2 ? 1 : 0]);
      let d = (full + (noise(X, Y * 1.5, 22) - 0.5) * 0.16) * down; d = Math.max(0, Math.min(1, Math.round(d * 12) / 12));
      const lump = noise(X + 90, Y * 1.6, 13), ground = mix(sand, [120, 100, 78], lump > 0.68 ? 0.42 : lump < 0.3 ? -0.12 : 0);
      const blue = d < SHALLOW ? pen.water[0] : mix(pen.water[0], mix(pen.water[1], INK, 0.28), (d - SHALLOW) / (1 - SHALLOW));
      let col = mix(ground, blue, Math.min(0.92, 0.36 + d * 0.8));
      if (wallUp > 0) col = mix(mix(col, pen.water[0], 0.1 + 0.05 * Math.floor(wallUp / 4)), INK, wallUp < 3 ? 0.3 : 0.14);   // the back wall, going down to the floor
      put(floor, X, Y, col);
      if (shore < 6) foam.forEach((o, f) => {
        const line = 1.4 + 1.4 * Math.sin(f / FOAM.n * 6.2832 + noise(X, Y, 26) * 9);
        if (shore >= line && shore < line + 1.1) put(o, X, Y, [236, 252, 250], noise(X + 40, Y + 7, 6) > 0.3 ? 200 : 80);
      });
    }
  }
  const done = o => { o.q.putImageData(o.im, 0, 0); return o.c; };
  return { floor: done(floor), shore: land.length ? foam.map(done) : null };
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
// Build the pens in view. swimmers: a pen's animals, { a, box } (box: their picture's edges in map px). low(q, id, sink): draws what lies on the bottom; sink(x, y, half, paint) draws a piece of it tinted by the water.
// shade(q, a, x, y) and body(q, a, x, y) draw an animal's shadow and the animal, its feet at a screen spot. rain(q): drops landing. Returns pieces for the walkers' pass.
export function fillTanks(ctx, world, cam, t, { swimmers, low, rain, shade, body, selected }) {
  const z = cam.zoom, W = ctx.canvas.width, H = ctx.canvas.height, sx = X => Math.round((X - cam.x) * z), sy = Y => Math.round((Y - cam.y) * z), out = []; now.clear();
  const pens = seaPens(world).filter(p => sx(p.x) < W && sy(p.y) < H && sx(p.x + p.w) > 0 && sy(p.y + p.h) > 0); if (!pens.length) return out;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement("canvas"); sheet.width = W; sheet.height = H; }
  const q = sheet.getContext("2d"); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false;
  for (const p of pens) {
    q.save(); q.beginPath();
    for (const r of p.rects) { const x = sx(r.x), y = sy(r.y); q.rect(x, y, sx(r.x + r.w) - x, sy(r.y + r.h) - y); }
    q.clip();
    q.drawImage(p.floor, sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z));
    const tint = mix(p.water[p.deep ? 1 : 0], INK, p.deep ? 0.1 : 0), css = `rgb(${tint.map(Math.round)})`;
    // What lies on the bottom, with all the water over it: `half` px each way from its foot at x, y is room enough, k how much of the water's color it takes.
    low(q, p.id, (x, y, half, paint, k = 1) => {
      const n = Math.ceil(2 * half * z); one = sized(one, n, n);
      const o = one.getContext("2d"); o.clearRect(0, 0, n, n); o.imageSmoothingEnabled = false; paint(o, n >> 1, n >> 1);
      o.globalCompositeOperation = "source-atop"; o.globalAlpha = (p.deep ? 0.6 : 0.42) * k; o.fillStyle = css; o.fillRect(0, 0, n, n); o.globalAlpha = 1; o.globalCompositeOperation = "source-over";
      q.drawImage(one, 0, 0, n, n, sx(x * TILE) - (n >> 1), sy(y * TILE) - (n >> 1), n, n);
    });
    const here = swimmers(p.id).map(({ a, box: raw }) => {   // up and down in the water, slowly, each in its own time; never out through the surface at the back
      const tall = raw[3] - raw[1], rise = 0.5 + 0.5 * Math.sin(t * 0.35 + a.id * 2.4), slide = slideOf(p, a, raw, t);
      const lift = Math.round(Math.min((p.deep ? 9 : 4) * rise, raw[1] - (topAt(p, a.x * TILE, a.y * TILE) + 2)));
      drifts.set(a, { x: slide, y: -lift, t }); now.add(a);
      return { a, x: a.x * TILE + slide, box: [raw[0] + slide, raw[1], raw[2] + slide, raw[3]], tall, rise, lift };
    }).sort((m, n) => m.a.y - n.a.y);
    for (const s of here) { q.globalAlpha = 0.3 - 0.1 * s.rise; shade(q, s.a, sx(s.x), sy(s.a.y * TILE + (p.deep ? 7 : 3) + Math.max(0, -s.lift))); }
    q.globalAlpha = 1;
    for (const s of here) {
      const pad = s.a.act === "play" ? 64 : 24, w = Math.ceil((s.box[2] - s.box[0] + 2 * pad) * z), h = Math.ceil((s.tall + 2 * pad) * z); one = sized(one, w, h);
      const o = one.getContext("2d"); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false;
      const X = sx(s.x), Y = sy(s.a.y * TILE), left = X - Math.round((s.x - s.box[0] + pad) * z), top = Y - Math.round((s.a.y * TILE - s.box[1] + pad) * z);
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
    drawWater(q, world, t, { x: cam.x, y: cam.y, w: W / z, h: H / z }, sx, sy, z);
    rain(q);
    // Nothing of the water shows past its edge; then the shore itself: damp sand, and foam that creeps in and out.
    if (p.shore) { q.globalCompositeOperation = "destination-in"; q.drawImage(p.floor, sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z)); q.globalCompositeOperation = "source-over"; }
    if (p.shore) q.drawImage(p.shore[Math.floor(t / FOAM.s) % FOAM.n], sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z));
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
// How far each swimmer is drawn from where the sim has it, map px: what taps and bubbles go by too.
const drifts = new WeakMap(), now = new Set();
export function driftOf(a) { const d = now.has(a) && drifts.get(a); return d ? [d.x, d.y] : [0, 0]; }
// Sideways, so its nose or tail doesn't run into the beach or a wall: the sim only keeps its middle in the water. Eased.
function slideOf(p, a, box, t) {
  const x = Math.floor(a.x), rows = [Math.floor(a.y), Math.floor((box[1] + box[3]) / 2 / TILE)].filter((y, i) => !i || p.wet(x, y)); let l = -1e9, e = 1e9;
  for (const y of rows) {
    let u = x, v = x; while (p.wet(u - 1, y)) u--; while (p.wet(v + 1, y)) v++;
    l = Math.max(l, u * TILE + (p.mine(u - 1, y) ? EDGE.at + 3 : -3)); e = Math.min(e, (v + 1) * TILE - (p.mine(v + 1, y) ? EDGE.at + 3 : -3));
  }
  const want = box[2] - box[0] > e - l ? (l + e - box[0] - box[2]) / 2 : box[0] < l ? l - box[0] : box[2] > e ? e - box[2] : 0, was = drifts.get(a);
  if (!was) return Math.round(want);
  const k = Math.min(1, Math.max(0, t - was.t) * 4), next = was.x + (want - was.x) * k;
  return Math.abs(want - next) < 0.5 ? want : next;
}
// Where the water starts over a spot in it.
function topAt(p, X, Y) { const r = p.rects.find(r => X >= r.x && X < r.x + r.w && Y >= r.y && Y < r.y + r.h); return r ? r.y + (r.y === r.floor ? EDGE.at : 0) : p.y; }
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
