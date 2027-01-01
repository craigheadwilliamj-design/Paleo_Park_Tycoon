// A Rhizodus that's had enough of its aquarist (sim/hunts.js, a scrap of kind "snatch" in a tank): it hangs there like a log while they look at it, shoots forward, has them by the arm, and spins
// round its own length like a crocodile, with them whirling about on the end of it. It stops, they sag, and it swallows them head first; the flippers go last, and the lump goes down its body.
// The animal is its own clips. To roll, its picture is wrapped round its body like a label round a bottle, with the fins standing off it. The person is a rag doll (ragdoll.js), worked out in depth too.
// Everything is in park pixels from where the animal's feet are, facing east; facing west is the whole scene mirrored. The sim moves the animal (data: snatch.steps, in shares of scrap.leap).
import { clipFrame } from "./art.js";
import { JOINTS as J, piecesOf, burst } from "./ragdoll.js";

const FRAME = [352, 176, 91], HALF = 0.5, CELL = [44, 36], TILE = 16;   // the clips' frame (width, and its anchor) at double size, a diver's cell
// ---- the timeline, seconds ----
const COIL = 0.72, LUNGE = 1, BITE = 1.22, STOP = 1.75, SPIN = 1.85, SPUN = 4.5, GULPS = [5.2, 5.7, 6.2], SLURP = 6.8, GONE = 6.95, END = 7.8, TURNS = 5;
const PARTS = [[LUNGE, BITE, 0.7], [BITE, STOP, 0.3]];   // from, to, and how much of the way it comes in that time; the last slows to a halt
export const rollLasts = END, rollGone = GONE, rollParts = PARTS;
const WAITS = 83, TOP = -31, LIPS = [62, -13], HAND = 14;   // their cell's left edge and top as it starts, where its jaws close, and how far into the cell their hand is
export const rollStart = [WAITS + CELL[0] / 2, TOP + 35];
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const comeBy = (t, far) => far * (PARTS[0][2] * part(t, LUNGE, BITE) + PARTS[1][2] * (1 - (1 - part(t, BITE, STOP)) ** 2));
// How far round it has gone, radians: it winds up, spins evenly and runs down, a little past upright and back.
const WIND = 0.28;
function angleAt(t) { const u = part(t, SPIN, SPUN), v = 1 / (1 - WIND), s = u < WIND ? v * u * u / 2 / WIND : u > 1 - WIND ? 1 - v * (1 - u) ** 2 / 2 / WIND : v * (u - WIND / 2); return 2 * Math.PI * TURNS * s + (t > SPUN ? 0.3 * Math.exp(-5 * (t - SPUN)) * Math.sin(9 * (t - SPUN)) : 0); }

// The animal: its clip and frame, and how far it's off its spot. NOSE: where its snout is in the frames that reach out, so that stays put.
const NOSE = { attack: [304, 302, 297, 292, 289, 296, 307, 313, 325, 336, 341], eat: [304, 304, 302, 300, 300, 303, 309] };
const level = (clip, n, dx = 0) => [clip, n, (304 - NOSE[clip][n]) * HALF + dx];
function animalAt(t) {
  if (t < COIL) return ["idle", 0, 0];
  if (t < LUNGE) return ["attack", Math.min(4, Math.floor(part(t, COIL, LUNGE) * 5)), 0];   // draws back
  if (t < BITE) return level("attack", 5 + Math.min(4, Math.floor(part(t, LUNGE, BITE) * 5)));
  if (t < BITE + 0.1) return level("attack", 10);
  for (const g of GULPS) { const s = t - g; if (s >= -0.1 && s < 0.16) return level("eat", s < -0.05 ? 2 : 4, 4 * ease((s + 0.02) / 0.1)); if (s >= 0.16 && s < 0.4) return ["idle", 0, 4 * (1 - ease((s - 0.16) / 0.24))]; }
  if (t >= SLURP && t < GONE) return level("eat", 2, 2);
  return ["idle", 0, 0];
}
// Where it has them by the hand: further in with every gulp.
function gripAt(t) {
  const deep = 15 * ease((t - GULPS[0]) / 0.14) + 13 * ease((t - GULPS[1]) / 0.14) + 9 * ease((t - GULPS[2]) / 0.14) + 16 * ease((t - SLURP) / (GONE - SLURP)), a = angleAt(t);
  const dx = t < LUNGE || t < BITE ? 0 : animalAt(t)[0] === "attack" ? 0 : animalAt(t)[0] === "idle" ? animalAt(t)[2] : 4 * (t < SLURP ? 1 : 0.5);
  return [LIPS[0] + dx - deep, LIPS[1] + 1.5 * Math.sin(a), 1.5 * Math.cos(a) - 1.5];
}

// ---- its picture, wrapped round its body ----
const AXIS = 62, INK = [33, 25, 22];
const NEAR = [[228, 92], [227, 82], [229, 74], [236, 70], [248, 68], [256, 70], [257, 74], [254, 80], [248, 86], [240, 93]];   // the near front fin, which the flank goes on behind
const inside = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const FINS = [[94, 117, 1, 82], [151, 171, 1, 72], [246, 269, 1, 118], [101, 146, -1, -90]];   // columns, below or above, and where round the body, degrees from the side towards us, down; the third is the far front one
let skin = null;
function peel(f) {
  if (skin) return skin;
  const c = document.createElement("canvas"); c.width = FRAME[0]; c.height = 128; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, ...f.off, f.src[2], f.src[3]);
  const px = q.getImageData(0, 0, FRAME[0], 128).data, at = (x, y) => { const i = (y * FRAME[0] + x) * 4; return px[i + 3] > 127 ? [px[i], px[i + 1], px[i + 2]] : null; };
  const top = [], low = [], ends = x => { let a = 0, b = 127; while (a < 128 && !at(x, a)) a++; while (b > 0 && !at(x, b)) b--; return [a, b]; };
  for (let x = 48; x < 304; x++) [top[x], low[x]] = ends(x);
  for (const [a, b, side] of FINS) { const edge = side > 0 ? low : top, u = edge[a - 1], v = edge[b]; for (let x = a; x < b; x++) edge[x] = Math.round(u + (v - u) * (x - a + 1) / (b - a + 1)); }
  const under = (x, y) => [-2, 0, 2].some(u => [-2, 0, 2].some(v => inside(NEAR, x + u, y + v)));   // the fin and its outline
  const body = (x, y) => {   // the flank behind a fin is the flank a little further back, as far up from the belly
    const k = under(x, y) ? 36 : x > 92 && x < 119 && y > low[x] - 6 ? 27 : x > 149 && x < 173 && y > low[x] - 6 ? 24 : x > 99 && x < 148 && y < top[x] + 5 ? -48 : 0;
    return k ? at(x - k, k > 0 ? low[x - k] - (low[x] - y) : top[x - k] + y - top[x]) : at(x, y);
  };
  const fins = FINS.map(([a, b, side, deg], k) => ({ a, b, deg, at: (x, y) => (side > 0 ? y >= low[x] - 1 : y <= top[x] + 1) && !(k === 2 && under(x, y)) ? at(x, y) : null }));
  fins.push({ a: 226, b: 258, deg: 58, at: (x, y) => inside(NEAR, x, y) ? at(x, y) : null });
  return skin = { top, low, body, fins };
}
let wrap = null;
// The whole of it, turned: turn(x) is how far round the body is there, lump(x) how much fatter it is than it was, sway(x) how far its middle is off the line.
function drawRound(ctx, f, turn, lump, sway) {
  const S = peel(f); wrap = wrap || Object.assign(document.createElement("canvas"), { width: FRAME[0], height: 160 });
  const q = wrap.getContext("2d"), pic = q.createImageData(FRAME[0], 160), put = (x, y, c) => { y += 16; if (y < 0 || y >= 160) return; const i = (y * FRAME[0] + x) * 4; pic.data[i] = c[0]; pic.data[i + 1] = c[1]; pic.data[i + 2] = c[2]; pic.data[i + 3] = 255; };
  const fin = front => { for (const p of S.fins) {
    const base = p.deg * Math.PI / 180, mid = Math.round((p.a + p.b) / 2), a = base + turn(mid); if ((Math.cos(a) > 0.01) !== front || front && Math.abs(Math.sin(a)) < 0.25) continue;   // one edge on to us is too thin to see
    const k = Math.sin(base) / (Math.abs(Math.sin(a)) < 0.12 ? 0.12 * Math.sign(Math.sin(a) || 1) : Math.sin(a)), reach = 36 * Math.abs(1 / k);
    for (let x = p.a; x < p.b; x++) for (let v = -Math.ceil(reach); v <= reach; v++) { const c = p.at(x, Math.round(AXIS + v * k)); if (c) put(x, Math.round(AXIS + sway(x)) + v, c); }
  } };
  fin(false);
  for (let x = 48; x < 304; x++) {
    const mid = (S.top[x] + S.low[x]) / 2, h = (S.low[x] - S.top[x]) / 2, a = turn(x), H = h * lump(x), off = (mid - AXIS) * Math.cos(a), y0 = Math.round(AXIS + off + sway(x) - H), y1 = Math.round(AXIS + off + sway(x) + H);   // where the body isn't round its line, that goes round too
    for (let y = y0; y <= y1; y++) {
      const v = Math.min(1, Math.max(-1, (y - (y0 + y1) / 2) / (H || 1))), s = Math.sin(Math.asin(v) - a), pick = by => S.body(x, Math.round(mid + s * Math.max(0, h - by))); let c = pick(2); for (let by = 3; c && by < 7 && Math.abs(s) > 0.7 && Math.max(...c) < 60; by++) c = pick(by);   // never the outline
      put(x, y, y === y0 || y === y1 || !c ? INK : c);
    }
  }
  fin(true);
  q.putImageData(pic, 0, 0); ctx.drawImage(wrap, -FRAME[1] * HALF, (-FRAME[2] - 16) * HALF, FRAME[0] * HALF, 160 * HALF);
}

// ---- the rag doll, in depth ----
const ARM = 12, PLACE = { hand: [0, 0], neck: [ARM, -2], top: [ARM - 1, -9], hip: [ARM + 2, 10], foot: [ARM + 1, 21], grip: [ARM + 4, 20] };   // upright, facing it, with a hand out
const BONES = [["hand", "neck", ARM], ...[["neck", "top"], ["neck", "hip"], ["hip", "foot"], ["hip", "grip"]].map(([a, b]) => [a, b, Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1])])];
const APART = [["hip", "top", 15], ["foot", "grip", 5], ["neck", "foot", 15], ["neck", "grip", 15], ["hand", "hip", 15]], FPS = 30, SUB = 10;
const sims = new Map();
// Every joint at every 30th of a second from the bite, from where the animal's spot was as the scene began. The same every time for the same leap.
function dollRuns(far) {
  if (sims.has(far)) return sims.get(far);
  const grip = t => { const [x, y, z] = gripAt(t); return [x + comeBy(t, far), y, z]; }, g0 = grip(BITE), pt = {}, old = {}, out = [], dt = 1 / FPS / SUB;
  for (const k in PLACE) { pt[k] = [g0[0] + PLACE[k][0], g0[1] + PLACE[k][1], k === "foot" ? 2 : k === "grip" ? -2 : 0]; old[k] = [...pt[k]]; }
  for (let i = 0; i <= (GONE - BITE) * FPS + 1; i++) {
    out.push(Object.fromEntries(Object.entries(pt).map(([k, p]) => [k, [...p]])));
    for (let j = 1; j <= SUB; j++) {
      const t = BITE + (i + j / SUB) / FPS, at = grip(t), gulp = t >= GULPS[0] - 0.12, a = angleAt(t) + 0.9, spin = Math.min(1, part(t, SPIN, SPIN + 0.35), 1 - part(t, SPUN - 0.35, SPUN)), snout = comeBy(t, far) + 64;
      for (const k in pt) {
        const p = pt[k], drag = gulp ? 0.95 : spin ? 0.988 : 0.98, v = p.map((n, m) => (n - old[k][m]) * drag); old[k] = [...p];
        p[0] += v[0] + (gulp ? 1400 : p[0] < snout + 2 ? 420 : 30) * dt * dt; p[1] += v[1] + (gulp ? 0 : 150 * (1 - spin)) * dt * dt; p[2] += v[2] - (gulp ? 30 * p[2] : 0) * dt * dt;
      }
      const pull = 0.16 * spin, arm = [at[0] + ARM * 0.6, at[1] + ARM * 0.8 * Math.sin(a), at[2] + ARM * 0.8 * Math.cos(a)];   // the arm goes round with the jaws that have it; the rest has to follow
      pt.neck = pt.neck.map((n, m) => n + (arm[m] - n) * pull);
      for (let n = 0; n < 8; n++) {
        pt.hand = [...at];
        for (const [a, b, len] of BONES) {
          const A = pt[a], B = pt[b], d = Math.hypot(...A.map((n, m) => B[m] - n)) || 1, e = (d - len) / d, wb = a === "hand" ? 1 : a === "neck" && b === "hip" ? 0.5 : 0.65, wa = 1 - wb;
          for (let m = 0; m < 3; m++) { const u = B[m] - A[m]; A[m] += u * e * wa; B[m] -= u * e * wb; }
        }
        for (const [a, b, least] of APART) { const A = pt[a], B = pt[b], d = Math.hypot(...A.map((n, m) => B[m] - n)) || 1, wa = a === "hand" ? 0 : 1; if (d < least) { const e = (d - least) / d / 2; for (let m = 0; m < 3; m++) { const u = B[m] - A[m]; A[m] += u * e * wa; B[m] -= u * e * (2 - wa); } } }
        if (gulp) for (const k in pt) if (pt[k][0] < snout + 3) pt[k][1] = Math.min(LIPS[1] + 2, Math.max(LIPS[1] - 2, pt[k][1]));   // what's in the mouth lies along it
        if (!gulp) for (const k in pt) if (k !== "hand" && pt[k][0] < snout + 1) pt[k][0] += (snout + 1 - pt[k][0]) / 2;   // its face is in the way
      }
    }
  }
  sims.set(far, out); return out;
}
// The doll, mirrored (it faces the animal), each piece as short as it looks when it points towards us or away. X: taken off every x.
const BOX = [20, -90, 140, 150]; let small = null;
function drawLimp(ctx, set, pt, X) {
  small = small || Object.assign(document.createElement("canvas"), { width: BOX[2], height: BOX[3] });
  const q = small.getContext("2d"), pic = q.createImageData(BOX[2], BOX[3]), at = k => [pt[k][0] - X - BOX[0], pt[k][1] - BOX[1]], put = (x, y, c) => { if (x < 0 || y < 0 || x >= BOX[2] || y >= BOX[3]) return; const i = (y * BOX[2] + x) * 4; pic.data[i] = c[0]; pic.data[i + 1] = c[1]; pic.data[i + 2] = c[2]; pic.data[i + 3] = 255; };
  const piece = (from, to, name, p, r) => {
    const A = at(from), B = at(to), L = Math.hypot(r[0] - p[0], r[1] - p[1]), d = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.max(name === "head" ? 0.8 : 0.4, Math.min(1, d / Math.hypot(...pt[from].map((n, m) => pt[to][m] - n)))), c = d < 0.5 ? 0 : (B[0] - A[0]) / d, s = d < 0.5 ? 1 : (B[1] - A[1]) / d, e = [(r[0] - p[0]) / L, (r[1] - p[1]) / L], ox = Math.round(A[0]), oy = Math.round(A[1]);
    for (let v = -22; v <= 22; v++) for (let u = -22; u <= 22; u++) { const l = (u * c + v * s) / k, m = u * s - v * c, sx = Math.round(p[0] + l * e[0] - m * e[1]), rgb = sx >= 0 && sx < CELL[0] && set[name].get(Math.round(p[1] + l * e[1] + m * e[0]) * CELL[0] + sx); if (rgb) put(ox + u, oy + v, rgb); }
  };
  const sleeve = () => {   // the arm it has them by, at full stretch
    const A = at("neck"), B = at("hand"), n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])), suit = set.body.get(17 * CELL[0] + 20) || [52, 66, 110];
    for (const [r, c] of [[2, INK], [1, suit]]) for (let i = 0; i <= n; i++) { const x = Math.round(A[0] + (B[0] - A[0]) * i / (n || 1)), y = Math.round(A[1] + (B[1] - A[1]) * i / (n || 1)); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (Math.abs(u) + Math.abs(v) <= r) put(x + u, y + v, c); }
  };
  const mean = (a, b) => (pt[a][2] + pt[b][2]) / 2;
  [[mean("hip", "foot"), () => piece("hip", "foot", "leg", J.hip, J.foot)], [mean("hip", "grip"), () => piece("hip", "grip", "leg", J.hip, J.foot)], [mean("neck", "hip"), () => piece("hip", "neck", "body", J.hip, J.neck)],
    [mean("neck", "top") + 1, () => piece("neck", "top", "head", J.neck, J.top)], [mean("neck", "hand") + 0.5, sleeve]].sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  q.putImageData(pic, 0, 0); ctx.drawImage(small, BOX[0], BOX[1]);
}

// Bubbles: seconds, from where, how many, how widely, the biggest. The spin throws a string of them round and round.
const BURSTS = [[0.15, 94, -32, 4, 4, 2], [0.8, 94, -32, 4, 4, 2], [LUNGE + 0.05, 20, -14, 10, 10, 2], [LUNGE + 0.12, 50, -14, 12, 10, 2], [BITE, 68, -16, 34, 13, 3],
  ...Array.from({ length: 26 }, (_, k) => { const t = SPIN + 0.2 + k * 0.09, a = angleAt(t) + 0.9; return [t, 78 + 8 * Math.sin(k), LIPS[1] + 20 * Math.sin(a), 6, 7, 3]; }), ...Array.from({ length: 12 }, (_, k) => [SPIN + 0.3 + k * 0.18, 50 - (k % 6) * 20, -15 + (k % 2 ? 9 : -9), 3, 8, 2]),
  ...[0, 1, 2, 3].map(k => [SPUN + 0.1 + k * 0.17, 76, -20, 3, 4, 2]), ...GULPS.map(g => [g + 0.05, 68, -16, 6, 5, 2]), [GONE, 64, -15, 9, 5, 3], [GONE + 0.25, 36, -16, 7, 4, 2]];

export const rollReady = name => clipFrame(name, "eat", 0, false, FRAME[0]);
// The scene t seconds in; the arguments are drawChomp's (chomp.js).
export function drawRoll(ctx, name, t, divers, row, fx, fy, z, east, gone, leap, from = [0, 0]) {
  const X = gone * TILE, far = leap * TILE, [clip, n, dx] = animalAt(t), f = clipFrame(name, clip, n, false, FRAME[0]); if (!f) return;
  const plain = () => ctx.drawImage(f.im, ...f.src, (f.off[0] - FRAME[1]) * HALF + Math.round(dx), (f.off[1] - FRAME[2]) * HALF, f.src[2] * HALF, f.src[3] * HALF);
  const spins = t >= SPIN && t < GULPS[0] - 0.1, fat = t > GULPS[1] + 0.16 && clip === "idle", lumpAt = 262 - 150 * ease((t - GONE + 0.2) / (END - GONE + 0.2)), swell = 0.34 * part(t, GULPS[1], GULPS[2]) * (1 - ease(part(t, GONE + 0.2, END)));
  const busy = Math.min(1, part(t, SPIN, SPIN + 0.5), 1 - part(t, SPUN - 0.5, SPUN)), turn = x => angleAt(t - 0.11 * (304 - x) / 256);   // the head leads and the tail comes after, so it twists
  const animal = () => { if (!spins && !fat) return plain(); ctx.save(); ctx.translate(Math.round(dx), 0); drawRound(ctx, clipFrame(name, "idle", 0, false, FRAME[0]), spins ? turn : () => 0, x => 1 + (fat ? swell * Math.exp(-(((x - lumpAt) / 17) ** 2)) : 0), x => busy * 4 * ((304 - x) / 256) * Math.sin(turn(x) + 1)); ctx.restore(); };
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  if (t < BITE) {   // they turn to look at it, a hand out, and drift to where its jaws will meet
    const k = 1 - ease(t / 0.35), there = comeBy(BITE, far) + LIPS[0] - HAND, u = Math.round(WAITS + (there - WAITS) * ease(t / BITE) - X + from[0] * k), v = Math.round(TOP + from[1] * k + 1.2 * Math.sin(t * 3));
    ctx.save(); ctx.translate(u + CELL[0], v); ctx.scale(-1, 1); ctx.drawImage(divers, (24 + Math.floor(t * 4) % 4) * CELL[0], row * CELL[1], ...CELL, 0, 0, ...CELL); ctx.restore(); animal();
  } else if (t < GONE) {
    const run = dollRuns(far), pt = run[Math.min(run.length - 1, Math.round((t - BITE) * FPS))], open = clip === "eat", behind = open || pt.neck[2] < -2, lips = (open ? 52 : 61) + Math.round(dx);
    if (!behind) animal();
    ctx.save(); ctx.beginPath(); ctx.rect(lips, -200, 400, 400); ctx.clip(); drawLimp(ctx, piecesOf(divers, row), pt, comeBy(t, far)); ctx.restore();
    if (behind) animal();
  } else animal();
  BURSTS.forEach((b, i) => burst(ctx, t, i + 150, [b[0], b[1] + comeBy(b[0], far) - X, ...b.slice(2)]));
  ctx.restore();
}
