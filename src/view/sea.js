// Sea pens as tanks full of water. Each frame a pen is put together on a sheet of its own, from the bottom up: the floor and
// the back wall, shadows, the animals, the water over them, light and ripples. The renderer lays it down in pieces,
// sorted with everything else, so whoever stands behind the tank is hidden by it.
import { TILE } from "./display.js";
import { drawWater } from "./ground.js";
import { hash } from "../sim/decor.js";
import { S_FENCE, W_NONE, W_DEEP, DAY_MIN, WATER } from "../sim/config.js";
import { BIOMES, FENCES, SEAS, SPECIES } from "../sim/data.js";
import { blooming } from "../sim/water.js";
import { fenceId } from "../sim/grid.js";

const RIM = 4;            // how far up behind the back rim the water starts, px over the tile's own height
const SHALLOW = 0.45;     // how deep shallow water counts, of 1
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const INK = [9, 38, 66];

const made = new WeakMap();   // world -> its sea pens, until the tiles change
export function seaPens(world) {
  let m = made.get(world);
  if (!m) { m = { pens: [] }; made.set(world, m); world.bus.on("tilesChanged", () => { m.dirty = true; }); }
  if (m.dirty || m.state !== world.state) {
    const old = m.state === world.state ? new Map(m.pens.map(p => [p.id, p])) : new Map(); m.dirty = false; m.state = world.state;
    m.pens = world.state.exhibits.filter(e => BIOMES[e.biome].sea).map(e => {   // one whose own tiles are as they were stays as it is: its floor takes long to paint
      const p = old.get(e.id), plan = planOf(world, e); if (!p || p.plan !== plan) return layOut(world, e, plan);
      p.e = e; panes.delete(p); return p;
    }).filter(Boolean).sort((a, b) => a.y - b.y);
  }
  m.pens.forEach((p, k) => { if (p.look !== lookOf(p.e)) m.pens[k] = layOut(world, p.e, p.plan); });
  return m.pens;
}
// The colors a pen's water is painted in: its sea's, or on the way there from the last one, in STEPS steps.
const STEPS = 6;
const turned = w => Math.round((1 - w.turn / (WATER.turnDays * DAY_MIN)) * STEPS) / STEPS;
const lookOf = e => [e.water.was, e.water.sea, turned(e.water)].join();
const colorsOf = ({ water: w }) => SEAS[w.was].water.map((c, k) => mix(rgb(c), rgb(SEAS[w.sea].water[k]), turned(w)));

// All of the tiles a pen's water goes by, as one string: its own and the ring round them.
function planOf({ state: { grid: g }, derived: { exOf } }, e) {
  let x0 = g.w, y0 = g.h, x1 = -1, y1 = -1, out = e.biome;
  for (let i = 0; i < exOf.length; i++) if (exOf[i] === e.id) { const x = i % g.w, y = (i / g.w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  out += [x0, y0, x1, y1];
  for (let y = Math.max(0, y0 - 1); y <= Math.min(g.h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(g.w - 1, x1 + 1); x++) {
    const i = y * g.w + x; out += `,${exOf[i] === e.id ? 1 : 0}${g.water[i]}${g.struct[i] === S_FENCE ? g.fence[i] : ""}`;
  }
  return out;
}
// The pieces of a pen's water, in map pixels: { x, y, w, h, key, floor, end, glass }: key what they sort by, floor and end the rows its tiles start and stop at, glass how tall the window in front of it is (0: none). Under a wall the water runs on to its rim or window.
function layOut({ state: { grid: g }, derived }, e, plan) {
  const wet = (x, y) => derived.exOf[y * g.w + x] === e.id && g.struct[y * g.w + x] !== S_FENCE && g.water[y * g.w + x] !== W_NONE;
  const wall = (x, y) => (g.struct[y * g.w + x] === S_FENCE && FENCES[fenceId(g, y * g.w + x)].tank) || 0;
  const rects = [], add = (x, y, w, h, key, floor, end, glass) => rects.push({ x, y, w, h, key, floor, end, glass });
  for (let x = 0; x < g.w; x++) for (let y = 0; y < g.h; y++) {
    if (!wet(x, y)) continue;
    let n = 1; while (y + n < g.h && wet(x, y + n)) n++;
    const back = wall(x, y - 1), front = wall(x, y + n), key = back ? y - 0.45 : y - 0.4, X = x * TILE;
    const top = y * TILE - (back ? back - RIM : 0), end = (y + n) * TILE + (front ? 10 : 0);
    add(X, top, TILE, end - top, key, y * TILE, (y + n) * TILE, front);
    for (const d of [-1, 1]) for (let r = 0; r < n; r++) {
      if (!wall(x + d, y + r)) continue;
      const from = r; while (r + 1 < n && wall(x + d, y + r + 1)) r++;
      const a = from ? (y + from) * TILE : top, b = r === n - 1 ? end : (y + r + 1) * TILE;
      add(d < 0 ? X - 8 : X + TILE, a, 8, b - a, key, y * TILE, (y + n) * TILE, front);
    }
    y += n;
  }
  if (!rects.length) return null;
  // Side by side and alike is one piece: a plain box of a tank draws much faster than its strips.
  rects.sort((a, b) => a.y - b.y || a.h - b.h || a.key - b.key || a.x - b.x);
  for (let k = rects.length - 1; k; k--) { const a = rects[k - 1], b = rects[k]; if (a.x + a.w === b.x && ["y", "h", "key", "floor", "end", "glass"].every(n => a[n] === b[n])) { a.w += b.w; rects.splice(k, 1); } }
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
  const pen = { id: e.id, e, plan, look: lookOf(e), wet, mine: (x, y) => derived.exOf[y * g.w + x] === e.id, rects, x, y, w: Math.max(...rects.map(r => r.x + r.w)) - x, h: Math.max(...rects.map(r => r.y + r.h)) - y };
  pen.deep = rects.some(r => g.water[Math.floor((r.y + r.h / 2) / TILE) * g.w + Math.min(g.w - 1, Math.floor((r.x + r.w / 2) / TILE))] === W_DEEP);
  pen.water = colorsOf(e); Object.assign(pen, paintFloor(pen, g, rgb(BIOMES[e.biome].ground)));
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
// A diver (an aquarist) is one of them too: { a, box, up: 0 to 1, how near the surface the ladder has them, top: how high the wall is }. clear: how far the water has cleared for a scene (chomp.js), 0 to 1.
// plants: a pen's plants on the bottom, { x, y (tile), w (tiles wide, 1 if left out), im, flip, sways, gaps (a rock's or tree's open tiles) }, drawn among the animals.
// shade(q, a, x, y) and body(q, a, x, y) draw an animal's shadow and the animal, its feet at a screen spot. rain(q, box): drops landing in a box of the map. Returns pieces for the walkers' pass.
// loose(q, id): draws what floats free in front of them all.
export function fillTanks(ctx, world, cam, t, { swimmers, plants, low, rain, shade, body, selected, loose }) {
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
    const here = swimmers(p.id).map(({ a, box: raw, up = 0, top = 0, diver, clear = 0, off = 0 }) => {   // up and down in the water, slowly, each in its own time (a crawler stays on the bottom, its shadow right under it); never out through the surface at the back
      const tall = raw[3] - raw[1], bed = !diver && !!SPECIES[a.sp].seabed, rise = bed ? 0 : 0.5 + 0.5 * Math.sin(t * 0.35 + a.id * 2.4), slide = slideOf(p, a, raw, t);
      const float = Math.min((p.deep ? 9 : 4) * rise, raw[1] - (topAt(p, a.x * TILE, a.y * TILE) + 2)), [near, foot] = byGlass(p, a.x * TILE, a.y * TILE), low = float + (raw[3] - foot + float * 0.3 - float) * near, lift = Math.round(low + (Math.min(top, raw[1] - topAt(p, a.x * TILE, a.y * TILE)) - low) * up);   // at the front it swims past the window
      drifts.set(a, { x: slide, y: -lift, t }); now.add(a);
      return { a, x: a.x * TILE + slide, box: [raw[0] + slide, raw[1], raw[2] + slide, raw[3]], at: a.y + Math.max(0, -lift) / TILE, tall, bed, off: bed ? off : 1, rise, lift, up, diver, clear, floor: near ? foot + 3 : 1e9 };
    });
    for (const w of plants(p.id)) if (w.gaps) for (const s of here) goUnder(world.state.grid, s, w);
    here.sort((m, n) => m.at - n.at);   // at: the row it's drawn at, so one down at the window is in front of the plants it has come past
    for (const s of here) { q.globalAlpha = (0.3 - 0.1 * s.rise) * (1 - 0.6 * s.up); shade(q, s.a, sx(s.x), sy(Math.min(s.floor, s.a.y * TILE + (s.bed ? 0 : p.deep ? 7 : 3) + Math.max(0, -s.lift)))); }
    q.globalAlpha = 1;
    const grown = plants(p.id).sort((m, n) => m.y - n.y); let next = 0;
    const grow = to => { for (; next < grown.length && grown[next].y + 0.8 < to; next++) drawWeed(q, p, grown[next], sx, sy, z, t); };
    for (const s of here) {
      grow(s.at);
      const pad = s.a.act === "snatch" ? 130 : s.a.act === "play" ? 64 : 24, w = Math.ceil((s.box[2] - s.box[0] + 2 * pad) * z), h = Math.ceil((s.tall + 2 * pad) * z); one = sized(one, w, h);
      const o = one.getContext("2d"); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false;
      const X = sx(s.x), Y = sy(s.a.y * TILE), left = X - Math.round((s.x - s.box[0] + pad) * z), top = Y - Math.round((s.a.y * TILE - s.box[1] + pad) * z);
      body(o, s.a, X - left, Y - top);
      // Water between it and us: bluer the deeper it is, and more towards its belly. On the bottom, about what the plants there get, so its colors still show, and more as it floats up off it; a diver's dark suit less.
      const swim = (p.deep ? 0.44 : 0.3) - (p.deep ? 0.14 : 0.08) * Math.max(s.rise, s.up), low = p.deep ? 0.3 : 0.16, deep = s.diver ? (p.deep ? 0.2 : 0.14) * (1 - 0.6 * s.up) : low + (swim - low) * s.off, thick = deep + (0.12 - deep) * s.clear, grad = o.createLinearGradient(0, pad * z, 0, h - pad * z);
      grad.addColorStop(0, css.replace(")", `,${thick})`).replace("rgb", "rgba")); grad.addColorStop(1, css.replace(")", `,${thick + ((s.diver ? 0.12 : 0.12 + 0.14 * s.off) * (1 - 0.7 * s.clear))})`).replace("rgb", "rgba"));
      o.globalCompositeOperation = "source-atop"; o.fillStyle = grad; o.fillRect(0, 0, w, h); o.globalCompositeOperation = "source-over";
      // The moving surface bends a swimmer: rows slide a pixel either way.
      const row = Math.max(1, Math.round(2 * z)), up = s.lift * z;
      for (let v = 0; v < h; v += row) { const n = Math.min(row, h - v), bend = Math.round(Math.sin((v + top + cam.y * z) / z * 0.33 + t * 1.9) * 0.8 * s.off) * z; q.drawImage(one, 0, v, w, n, left + bend, Math.round(top - up) + v, w, n); }
      if (selected === s.a && !s.diver) { q.strokeStyle = "#ffffff"; q.lineWidth = 1; q.strokeRect(sx(s.box[0]) - 2, sy(s.box[1] - s.lift) - 2, (s.box[2] - s.box[0]) * z + 4, s.tall * z + 4); }
      if (!s.bed) breath(q, s, sx, sy, z, t);
    }
    grow(1e9); loose(q, p.id);
    // The light falls on the floor and on their backs alike.
    q.globalAlpha = p.deep ? 0.16 : 0.3; const im = net(t), S = NET.size;
    for (let y = Math.floor(p.y / S) * S; y < p.y + p.h; y += S) for (let x = Math.floor(p.x / S) * S; x < p.x + p.w; x += S) if (sx(x + S) > 0 && sx(x) < W && sy(y + S) > 0 && sy(y) < H) q.drawImage(im, sx(x), sy(y), S * z, S * z);
    q.globalAlpha = 1;
    cloud(q, p, sx, sy, z, t);
    const l = Math.max(cam.x, p.x), u = Math.max(cam.y, p.y), box = { x: l, y: u, w: Math.min(cam.x + W / z, p.x + p.w) - l, h: Math.min(cam.y + H / z, p.y + p.h) - u };   // only as much of it as shows
    drawWater(q, world, t, box, sx, sy, z);
    rain(q, box);
    // Nothing of the water shows past its edge; then the shore itself: damp sand, and foam that creeps in and out.
    if (p.shore) { q.globalCompositeOperation = "destination-in"; q.drawImage(p.floor, sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z)); q.globalCompositeOperation = "source-over"; }
    if (p.shore) q.drawImage(p.shore[Math.floor(t / FOAM.s) % FOAM.n], sx(p.x), sy(p.y), Math.round(p.w * z), Math.round(p.h * z));
    q.restore();
    for (const r of p.rects) out.push({ k: "w", m: { x: r.x / TILE, y: r.key }, r, p });
  }
  return out;
}
// A plant on the bottom, swaying: a loop of pictures with the water's color already in them, bluer toward the foot. One too near the back
// wall to stand under the surface is shorter: rows of it are left out.
const SWAY = { n: 24, s: 0.2, pad: 5 }, swaying = new Map();
function drawWeed(q, p, { x, y, w: across = 1, im, flip, sways }, sx, sy, z, t) {
  const X = (x + across / 2) * TILE, foot = (y + 1) * TILE - 1, H = im.naturalHeight, tall = Math.max(H >> 1, Math.min(H, foot - topAt(p, X, foot - 1) - 2, behind(p, X, foot, H, sways))), key = [im.src, flip, sways, tall, p.deep, p.water[p.deep ? 1 : 0]].join();
  let loop = swaying.get(key);
  if (!loop) {
    const w = im.naturalWidth, W = w + 2 * SWAY.pad, css = mix(p.water[p.deep ? 1 : 0], INK, p.deep ? 0.1 : 0).map(Math.round).join();
    loop = Array.from({ length: sways ? SWAY.n : 1 }, (_, f) => {
      const c = document.createElement("canvas"); c.width = W; c.height = tall; const o = c.getContext("2d");
      for (let v = 0; v < tall; v++) {   // v: rows up from the foot
        const u = Math.floor(v * H / tall), k = Math.max(0, v / tall - 0.12) / 0.88, a = f / SWAY.n * 6.2832, off = Math.round((Math.sin(a - k * 2.2) + 0.35 * Math.sin(2 * a - k * 4)) * sways * Math.pow(k, 1.2));
        o.save(); if (flip) { o.translate(W, 0); o.scale(-1, 1); } o.drawImage(im, 0, H - 1 - u, w, 1, SWAY.pad + (flip ? -off : off), tall - 1 - v, w, 1); o.restore();
      }
      const g = o.createLinearGradient(0, 0, 0, tall); g.addColorStop(0, `rgba(${css},${p.deep ? 0.36 : 0.26})`); g.addColorStop(1, `rgba(${css},${p.deep ? 0.54 : 0.4})`);
      o.globalCompositeOperation = "source-atop"; o.fillStyle = g; o.fillRect(0, 0, W, tall); return c;
    });
    if (swaying.size > 80) swaying.clear();   // seas changing color leave old ones behind
    loop.feet = feetOf(im, flip); swaying.set(key, loop);
  }
  const c = loop[Math.floor(t / SWAY.s + hash(x, y) * SWAY.n) % loop.length], left = Math.round(X - c.width / 2);
  q.fillStyle = "rgba(6,24,44,.22)"; for (const [a, b] of loop.feet) { q.fillRect(sx(left + SWAY.pad + a - 1), sy(foot - 2), (b - a + 3) * z, 3 * z); q.fillRect(sx(left + SWAY.pad + a + 2), sy(foot + 1), (b - a) * z, z); }
  q.drawImage(c, sx(left), sy(foot - tall), c.width * z, tall * z);
}
// How tall a plant right behind a front window can be and stay below the rail; one further back, or one that would lose too much, is left alone.
function behind(p, X, foot, H, sways) {
  const r = sways && p.rects.find(r => r.glass && X >= r.x && X < r.x + r.w && foot > r.y && foot <= r.end), room = r ? foot - (r.end + TILE - r.glass + 7) : 0;
  return room > H * 0.65 ? room : H;
}
// Where a picture touches the ground: runs of columns [from, to) in its bottom rows, small breaks closed.
function feetOf(im, flip) {
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = 4; const o = c.getContext("2d");
  if (flip) { o.translate(w, 0); o.scale(-1, 1); } o.drawImage(im, 0, 4 - h);
  const d = o.getImageData(0, 0, w, 4).data, runs = [];
  for (let u = 0; u < w; u++) if ([0, 1, 2, 3].some(v => d[(v * w + u) * 4 + 3])) { const r = runs.at(-1); if (r && u - r[1] < 5) r[1] = u + 1; else runs.push([u, u + 1]); }
  return runs;
}
// What's wrong with the water, over everything in it: murk with bits adrift, a milky bloom, the dark of a crash; and slime on the inside of the windows.
const DIRTY = { from: 15, murk: [98, 106, 48], bits: [54, 58, 24], bloom: [236, 246, 240], crash: [8, 12, 30], slime: [[74, 122, 44], [102, 150, 58]] };
function cloud(q, p, sx, sy, z, t) {
  const w = p.e.water, x = sx(p.x), y = sy(p.y), W = Math.round(p.w * z), H = Math.round(p.h * z), fill = ([r, g, b], a) => { if (a > 0.01) { q.fillStyle = `rgba(${r},${g},${b},${a})`; q.fillRect(x, y, W, H); } };
  const on = blooming(p.e) ? 1 : 0, dt = Math.max(0, Math.min(1, t - (p.at ?? t))); p.milk = p.milk === undefined ? on : p.milk + (on - p.milk) * Math.min(1, dt); p.at = t;   // a bloom comes and goes in a few seconds
  const dirt = Math.max(0, w.murk - DIRTY.from) / (100 - DIRTY.from);
  fill(DIRTY.crash, 0.42 * (1 - w.air / 100)); fill(DIRTY.bloom, 0.62 * p.milk); fill(DIRTY.murk, 0.66 * dirt);
  const n = Math.round(dirt * p.w * p.h / 260); q.fillStyle = `rgb(${DIRTY.bits})`; q.globalAlpha = 0.6;
  for (let k = 0; k < n; k++) { const X = p.x + (hash(k, 3) * p.w + t * (1 + hash(k, 5) * 2)) % p.w, Y = p.y + (hash(k, 7) * p.h + t * 0.7 + Math.sin(t * 0.5 + k) * 2 + 2 * p.h) % p.h, s = k % 4 ? 1 : 2; q.fillRect(sx(Math.round(X)), sy(Math.round(Y)), s * z, s * z); }
  q.globalAlpha = 1;
  const step = Math.ceil(w.slime / 8); if (!step) return;
  if (p.slimed !== step) { p.slimed = step; p.slime = slimeOf(p, step * 8 / 100); }
  q.drawImage(p.slime, x, y, W, H);
}
// Slime k (0 to 1) of the way over a pen's front windows: up from the bottom, in blotches.
function slimeOf(p, k) {
  const c = document.createElement("canvas"); c.width = p.w; c.height = p.h; const o = c.getContext("2d");
  for (const r of p.rects) if (r.glass) for (let Y = Math.max(r.y, r.end + TILE - r.glass + 7); Y < r.y + r.h; Y++) for (let X = r.x; X < r.x + r.w; X++) {
    const up = (r.y + r.h - Y) / r.glass, n = noise(X, Y, 9) * 0.7 + noise(X + 50, Y, 4) * 0.3, thick = k * 1.15 - up * 0.45 - n * 0.6;
    if (thick < 0) continue;
    o.fillStyle = `rgba(${DIRTY.slime[noise(X, Y + 30, 3) > 0.55 ? 1 : 0]},${thick < 0.08 ? 0.5 : 0.82})`; o.fillRect(X - p.x, Y - p.y, 1, 1);
  }
  return c;
}
// Lay one piece down.
export function drawPiece(ctx, r, cam) {
  const z = cam.zoom, x = Math.max(0, Math.round((r.x - cam.x) * z)), y = Math.max(0, Math.round((r.y - cam.y) * z)), w = Math.min(sheet.width, Math.round((r.x + r.w - cam.x) * z)) - x, h = Math.min(sheet.height, Math.round((r.y + r.h - cam.y) * z)) - y;
  if (w > 0 && h > 0) ctx.drawImage(sheet, x, y, w, h, x, y, w, h);
}
// How far each swimmer is drawn from where the sim has it, map px: what taps and bubbles go by too.
const drifts = new WeakMap(), now = new Set();
export function driftOf(a) { const d = now.has(a) && drifts.get(a); return d ? [d.x, d.y] : [0, 0]; }
// On its way through the gap in a rock or a sunken tree, it's drawn behind it and down by the bottom, so it shows through the gap and not across the front.
// Only one that's going through: one swimming past in front stays in front. near: tiles behind the gap's row and in front of it where that holds; ease: tiles it sinks over.
const UNDER = { back: 1.2, front: 2.2, ease: 0.7, soon: 4 }, through = new WeakMap();   // animal -> the first gap tile of the piece it's been in
function goUnder(g, s, { gaps, y }) {
  const { a } = s, dy = a.y - Math.floor(gaps[0] / g.w) - 0.5, x = Math.floor(a.x), c = gaps.map(i => i % g.w);
  if (dy < -UNDER.back || dy > UNDER.front || x < c[0] || x > c.at(-1)) { if (through.get(a) === gaps[0]) through.delete(a); return; }
  if (gaps.includes(Math.floor(a.y) * g.w + x)) through.set(a, gaps[0]);
  if (through.get(a) !== gaps[0] && !(a.path || []).slice(0, UNDER.soon).some(i => gaps.includes(i))) return;
  const k = Math.min(1, (dy < 0 ? dy + UNDER.back : UNDER.front - dy) / UNDER.ease);
  s.at = Math.min(s.at, y + 0.7); if (s.lift > 0) { s.lift = Math.round(s.lift * (1 - k)); drifts.get(a).y = -s.lift; }
}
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
// How near a spot is to the front window, 0 to 1, and where a swimmer's belly is when it's right at it.
const GLASS = { from: 1.5, full: -0.5 };   // tiles further off than the window is tall
function byGlass(p, X, Y) {
  const r = p.rects.find(r => X >= r.x && X < r.x + r.w && Y >= r.y && Y < r.y + r.h); if (!r || !r.glass) return [0, 0];
  const k = Math.max(0, Math.min(1, (GLASS.from - (r.end - Y - r.glass) / TILE) / (GLASS.from - GLASS.full)));
  return [k * k * (3 - 2 * k), r.end + 3];
}
// Where the water starts over a spot in it.
function topAt(p, X, Y) { const r = p.rects.find(r => X >= r.x && X < r.x + r.w && Y >= r.y && Y < r.y + r.h); return r ? r.y + (r.y === r.floor ? EDGE.at : 0) : p.y; }
// Every so often a few bubbles leave its mouth and wobble up.
function breath(q, { a, box, tall, lift, diver }, sx, sy, z, t) {
  const every = diver ? 2.6 : 7 + a.id % 4, run = (t + a.id * 1.7) % every, big = tall > 20 || diver;
  for (let k = 0; k < (big ? 6 : 3); k++) {
    const age = run - k * 0.22; if (age < 0 || age > 1.7) continue;
    const n = big && k % 2 ? 2 : 1, x = diver ? (box[0] + box[2]) / 2 + (a.fx || 0) * ((box[2] - box[0]) / 2 - 4) : (a.face || 1) > 0 ? box[2] - 3 : box[0] + 3, u = Math.round(Math.sin(age * 5 + k * 2) * 2), v = Math.round(age * (big ? 22 : 11));
    q.globalAlpha = Math.min(0.85, (1.7 - age) * 1.5); q.fillStyle = "#d8f6fb"; q.fillRect(sx(Math.round(x) + u), sy(Math.round(box[1] + (diver ? 6 : tall * 0.55) - lift) - v), n * z, n * z);
  }
  q.globalAlpha = 1;
}

// ---- tanks after dark ----
// Lights stand on the bottom every few tiles (LAMP.every), and the water glows round them, in steps. All in the colors of light that light.js
// multiplies the picture by: `dim` between the lights, `full` at one, shallow and deep; glass: the front windows; spill: what falls on the ground outside.
const LAMP = { every: [6, 4], reach: 62, dim: [[136, 196, 216], [104, 168, 214]], full: [[232, 255, 250], [216, 255, 255]], glass: [[214, 255, 250], [150, 222, 245]], spill: [128, 200, 255], out: 30 };
let glows = null;
// A clean sheet the size of the view.
export function glowSheet(ctx) {
  const { width: W, height: H } = ctx.canvas;
  if (!glows || glows.width !== W || glows.height !== H) { glows = document.createElement("canvas"); glows.width = W; glows.height = H; }
  const q = glows.getContext("2d"); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false; return q;
}
// A pen's glow, painted once: only where there's water.
function glowOf(p) {
  if (p.glow) return p.glow;
  const c = document.createElement("canvas"); c.width = p.w; c.height = p.h;
  const q = c.getContext("2d"), im = q.createImageData(p.w, p.h), at = [], [ex, ey] = LAMP.every, k = p.deep ? 1 : 0, nx = Math.max(1, Math.round(p.w / TILE / ex)), ny = Math.max(1, Math.round(p.h / TILE / ey));
  for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) { const x = p.x + p.w * (u + 0.5) / nx, y = p.y + p.h * (v + 0.6) / ny; if (p.wet(Math.floor(x / TILE), Math.floor(y / TILE))) at.push([x - p.x, y - p.y]); }
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    let v = 0; for (const [a, b] of at) v = Math.max(v, 1 - Math.hypot(x - a, (y - b) * 1.35) / LAMP.reach);
    const col = mix(LAMP.dim[k], LAMP.full[k], Math.round((v + (noise(x, y, 9) - 0.5) * 0.08) * 9) / 9), n = (y * p.w + x) * 4; im.data[n] = col[0]; im.data[n + 1] = col[1]; im.data[n + 2] = col[2]; im.data[n + 3] = 255;
  }
  q.putImageData(im, 0, 0); q.globalCompositeOperation = "destination-in"; q.drawImage(p.floor, 0, 0);
  return (p.glow = c);
}
// One piece of water's share of it.
export function glowPiece(q, { r, p }, cam) {
  const z = cam.zoom, x = Math.round((r.x - cam.x) * z), y = Math.round((r.y - cam.y) * z);
  q.drawImage(glowOf(p), r.x - p.x, r.y - p.y, r.w, r.h, x, y, Math.round((r.x + r.w - cam.x) * z) - x, Math.round((r.y + r.h - cam.y) * z) - y);
}
// The part of the screen with tanks on it, windows and all: x, y, w, h.
export function tanksIn(world, cam, W, H) {
  let a = W, b = H, c = 0, d = 0; const z = cam.zoom;
  for (const p of seaPens(world)) {
    const l = Math.max(0, Math.floor((p.x - TILE - cam.x) * z)), t = Math.max(0, Math.floor((p.y - cam.y) * z)), r = Math.min(W, Math.ceil((p.x + p.w + TILE - cam.x) * z)), e = Math.min(H, Math.ceil((p.y + p.h + TILE - cam.y) * z));
    if (r > l && e > t) { a = Math.min(a, l); b = Math.min(b, t); c = Math.max(c, r); d = Math.max(d, e); }
  }
  return [a, b, Math.max(1, c - a), Math.max(1, d - b)];
}
// The sea pens in view.
export const tanksShown = (world, cam, W, H) => { const z = cam.zoom; return seaPens(world).filter(p => p.x < cam.x + W / z && p.y < cam.y + H / z && p.x + p.w > cam.x && p.y + p.h > cam.y); };
// Could something standing at m, up to `tall` tiles high and `wide` either way, be in front of one of these tanks?
export const coversTank = (pens, m, tall, wide) => pens.some(p => m.x > p.x / TILE - wide && m.x < (p.x + p.w) / TILE + wide && m.y > p.y / TILE - 1 && m.y < (p.y + p.h) / TILE + tall);
// The window in a tile of front wall. paint(q) draws the wall on a tile's cell (16 x 72): its glass is what can be seen through.
const panes = new WeakMap();
export function glowGlass(q, world, x, y, px, py, z, paint) {
  const p = seaPens(world).find(p => p.wet(x, y - 1) || !p.mine(x, y - 1) && (p.wet(x - 1, y - 1) || p.wet(x + 1, y - 1))); if (!p) return;
  let mine = panes.get(p); if (!mine) panes.set(p, mine = new Map());
  const key = x + "," + y; let c = mine.get(key);
  if (!c) {
    c = document.createElement("canvas"); c.width = 16; c.height = 72; const o = c.getContext("2d", { willReadFrequently: true }); paint(o);
    const d = o.getImageData(0, 0, 16, 72), col = LAMP.glass[p.deep ? 1 : 0], seen = (u, v) => { const n = (v * 16 + u) * 4; return d.data[n + 3] > 15 && d.data[n + 3] < 250; }, out = o.createImageData(16, 72);
    for (let u = 0; u < 16; u++) { let on = false; for (let v = 0; v < 66; v++) { on = on || seen(u, v); if (on) out.data.set([...col, 255], (v * 16 + u) * 4); } }
    o.putImageData(out, 0, 0); mine.set(key, c);
  }
  q.drawImage(c, px, py - 56 * z, 16 * z, 72 * z);
}
// The light that falls out through the front windows and over the rim, for the map of lights: q draws in map pixels from X0, Y0.
export function spillTanks(q, world, alpha, X0, Y0, W, H) {
  for (const p of seaPens(world)) {
    const n = LAMP.out, x = p.x - n, y = p.y - n;
    if (x > X0 + W || y > Y0 + H || x + p.w + 2 * n < X0 || y + p.h + 2 * n < Y0) continue;
    q.globalAlpha = alpha; q.drawImage(spillOf(p), x - X0, y - Y0); q.globalAlpha = 1;
  }
}
// Changes when they do: a pen's shape is laid out anew (and with it its spill) whenever the tiles change.
let laid = 0;
export const spillKey = world => seaPens(world).map(p => (p.no ??= ++laid)).join("-");
function spillOf(p) {
  if (p.spill) return p.spill;
  const n = LAMP.out, c = document.createElement("canvas"), w = c.width = p.w + 2 * n, h = c.height = p.h + 2 * n, q = c.getContext("2d"), im = q.createImageData(w, h);
  // Its front windows' feet, and the rest of its edge, as boxes.
  const fronts = p.rects.filter(r => r.y + r.h > r.end).map(r => [r.x, r.x + r.w, r.end + TILE]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = p.x - n + i, Y = p.y - n + j; let v = 0;
    for (const r of p.rects) { const dx = Math.max(r.x - X, 0, X - r.x - r.w), dy = Math.max(r.y - Y, 0, Y - r.y - r.h); if (dx < 24 && dy < 24) v = Math.max(v, 0.4 * (1 - Math.hypot(dx, dy) / 24)); }
    for (const [a, b, y] of fronts) { const dx = Math.max(a - X, 0, X - b), dy = Y > y ? Y - y : (y - Y) * 1.6; if (dx < n && dy < n) v = Math.max(v, 0.85 * (1 - Math.hypot(dx, dy) / n)); }
    if (v > 0) im.data.set([...LAMP.spill, 255 * Math.ceil(v * 10) / 10], (j * w + i) * 4);
  }
  q.putImageData(im, 0, 0); return (p.spill = c);
}
