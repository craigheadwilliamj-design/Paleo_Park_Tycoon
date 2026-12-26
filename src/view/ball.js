// A ball that rolls (BUILDINGS rolls): the sim moves it from one spot to the next at once, and here it rolls or floats over there.
// Its light stays put while its marks (what its picture has that its plain one doesn't) turn round it. Nothing here is saved.
import { TILE } from "./display.js";

const N = 32, C = (N - 1) / 2, R = N / 2;
const UP = [0, 0.66, 0.75], SOUTH = [0, -0.75, 0.66];   // the park's up and south as the camera sees them: x right, y up, z out of the screen
const BACK = 9;   // marks above this row (the valve) are on one side only; the rest show on the far side too
const seen = new Map(), heard = new WeakSet(), rolling = new Set();
let art = null;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Turn a rotation (three rows) further, by angle about axis.
function turned(m, axis, angle) {
  const len = Math.hypot(...axis) || 1, [x, y, z] = axis.map(v => v / len), c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  const r = [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
  return r.map(row => [0, 1, 2].map(k => row[0] * m[0][k] + row[1] * m[1][k] + row[2] * m[2][k]));
}
function load(im, plain) {
  const read = i => { const c = document.createElement("canvas"); c.width = c.height = N; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(i, 0, 0); return q.getImageData(0, 0, N, N).data; };
  const a = read(im), b = read(plain), marks = new Array(N * N).fill(null);
  for (let i = 0; i < N * N; i++) if (b[i * 4 + 3] && [0, 1, 2].some(k => a[i * 4 + k] !== b[i * 4 + k])) marks[i] = [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]];
  return { plain: b, marks };
}
// Its picture turned by m.
function paint(c, m) {
  const q = c.getContext("2d"), out = q.createImageData(N, N), d = out.data; d.set(art.plain);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x - C) / R, v = (C - y) / R, w2 = 1 - u * u - v * v, i = (y * N + x) * 4;
    if (w2 <= 0.08 || !d[i + 3]) continue;   // the rim is outline
    const n = [u, v, Math.sqrt(w2)], p = [0, 1, 2].map(k => n[0] * m[0][k] + n[1] * m[1][k] + n[2] * m[2][k]), far = p[2] < 0 ? -1 : 1;
    const X = Math.round(p[0] * far * R + C), Y = Math.round(C - p[1] * far * R), mark = art.marks[Y * N + X];
    if (mark && (far > 0 || Y > BACK)) { d[i] = mark[0]; d[i + 1] = mark[1]; d[i + 2] = mark[2]; }
  }
  q.putImageData(out, 0, 0);
}

const ease = t => 1 - (1 - t) ** 2.2;
// Where a ball is just now and how it's turned: { x, y (its corner, in tiles), c (its picture), going }. t: the view's clock.
export function ballAt(world, b, t, im, plain, wet) {
  if (!heard.has(world)) { heard.add(world); world.bus.on("rolled", ({ id }) => rolling.add(id)); }
  art = art || load(im, plain);
  let s = seen.get(b);
  if (!s) { const c = document.createElement("canvas"); c.width = c.height = N; s = { x: b.x, y: b.y, bx: b.x, by: b.y, m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], c, done: 0, len: 0 }; paint(c, s.m); seen.set(b, s); }
  if (b.x !== s.bx || b.y !== s.by) {
    if (rolling.has(b.id)) { s.from = [s.x, s.y]; s.t0 = t; s.done = 0; s.len = Math.hypot(b.x - s.x, b.y - s.y); s.took = wet ? 1.2 + 0.9 * s.len : 0.5 + 0.4 * s.len; }
    else { s.from = null; s.x = b.x; s.y = b.y; }   // the player moved it
    s.bx = b.x; s.by = b.y;
  }
  rolling.delete(b.id);
  if (s.from) {
    const k = Math.min(1, (t - s.t0) / s.took), e = ease(k), dx = b.x - s.from[0], dy = b.y - s.from[1];
    s.x = s.from[0] + dx * e; s.y = s.from[1] + dy * e;
    const way = [dx, SOUTH[1] * dy, SOUTH[2] * dy], go = s.len * e;   // a ball a tile in radius: a radian a tile, less when it only drifts
    s.m = turned(s.m, cross(UP, way), (go - s.done) * (wet ? 0.45 : 1)); s.done = go; paint(s.c, s.m);
    if (k >= 1) s.from = null;
  }
  return { x: s.x, y: s.y, c: s.c, going: !!s.from };
}

// On the ground it's all there; afloat it floats (drawAfloat). px, py: its corner on the screen.
export function drawBall(ctx, ball, id, px, py, z, t, wet) {
  if (!wet) { ctx.drawImage(ball.c, px, py, N * z, N * z); return; }
  drawAfloat(ctx, ball.c, id, px, py, z, t, { line: 21, dip: 5, spread: ball.going ? 9 : 6 });
}
// Something floating: it bobs, its bottom shows through the water, and rings spread from it. line: the row the water comes to at its sides, dip rows lower in front.
export function drawAfloat(ctx, im, id, px, py, z, t, { line: at, dip, spread = 6 }) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, mid = (W - 1) / 2;
  const beat = Math.floor((t + id * 0.7) / 0.2), bob = Math.round(Math.sin(beat * 0.2 * 2.4)), y = py + bob * z, line = at - bob;   // the water's surface stays put while it bobs
  const front = x => { const u = (x - mid) / (W / 2 - 1.5); return Math.abs(u) >= 1 ? -1 : Math.round(line + dip * Math.sqrt(1 - u * u)); };
  for (let k = 0; k < 2; k++) {   // rings, one after the other
    const age = ((beat + k * 7) % 14) / 14, rx = W / 2 - 1 + age * spread, ry = rx * 0.42;
    ctx.fillStyle = `rgba(190,225,230,${(0.5 * (1 - age)).toFixed(2)})`;
    for (let x = -Math.floor(rx); x <= rx; x++) {
      const v = Math.round(ry * Math.sqrt(1 - (x / rx) ** 2)); if ((x + 64) % 9 > 6) continue;   // broken up a little
      for (const s of [-1, 1]) ctx.fillRect(px + (Math.round(mid) + x) * z, py + (at + s * v) * z, z, z);
    }
  }
  for (let x = 0; x < W; x++) {
    const f = front(x), top = f < 0 ? line : f;
    ctx.drawImage(im, x, 0, 1, top, px + x * z, y, z, top * z);
    ctx.globalAlpha = 0.3; ctx.drawImage(im, x, top, 1, H - top, px + x * z, y + top * z, z, (H - top) * z); ctx.globalAlpha = 1;
    if (f >= 0 && (x + beat) % 7 > 1) { ctx.fillStyle = "#b8dfe4"; ctx.fillRect(px + x * z, y + top * z, z, z); }
  }
}
