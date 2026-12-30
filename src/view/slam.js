// A mammoth that's had enough of someone (sim/hunts.js, a scrap of kind "snatch" by a species with a temper): up by the ankles, slammed into the ground
// four times, looked at, and once more. The mammoth is its own frames with the trunk cut away (tools/sprites/slam.py); the trunk is
// drawn here. It has one length and only bends, and it comes up between the tusks. The person is the rag doll of view/snatch.js.
// Everything is in the pixels of the mammoth's 192 x 104 frame facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, oval } from "./snatch.js";

export const SLAM = { path: "art/effects/mammoth-slam.png", w: 192, h: 104, anchor: [96, 92], floor: 92 };
const WHOLE = ["stand", "e1", "e2", "e3", "e4", "e5", "e6", "e14", "e15"], CUT = ["stand", "a2", "a4", "a7", "a8", "a10"], G = SLAM.floor;
// Where the trunk starts in each pose, and the way it leaves.
const ROOT = { stand: [126, 56, 1.044], a2: [127, 60, 1.161], a4: [123, 66, 1.265], a7: [140, 42, 0.203], a8: [140, 42, 0.203], a10: [138, 46, 0.436] };
const LONG = 42, CURL = 9, STANDS = 149;   // the trunk, how much of it goes round their ankles, and where they stand
// ---- the timeline: seconds, pose, the way the middle of the trunk points and its tip, the way the person points, and how much they flail ----
const GRAB = 0.95, HITS = [], KEYS = [];
let at = GRAB;
const key = (dt, ...k) => { at += dt; KEYS.push([at, ...k]); };
const look = [-1.05, 1.1], down = [0.25, 1.45];
key(0, "stand", 1.15, 1.15, 0, 0); key(0.12, "a10", 0.5, 0.2, 1.9, 0.8); key(0.16, "a7", -1.1, 0.9, 3.5, 1); key(0.18, "a7", -1.1, 1.1, 2.85, 1); key(0.2, "a7", -1.1, 1.1, 3.3, 0.9); key(0.64, "a8", -1.1, 1.1, 3.14, 0.8);
function slam(up, top, fall, rest) {
  key(up, "a7", -1.45, -1.75, -0.75, 0.7); key(top, "a7", -1.5, -1.9, -0.95, 0.5); key(fall * 0.55, "a10", -0.6, -0.3, 0.35, 0.4);
  key(fall * 0.45, "a4", ...down, Math.PI / 2, 0); HITS.push(at); key(rest, "a4", ...down, Math.PI / 2, 0);
}
slam(0.24, 0.12, 0.14, 0.2); slam(0.2, 0.03, 0.13, 0.13); slam(0.18, 0.02, 0.12, 0.12); slam(0.18, 0.02, 0.12, 0.3);
key(0.3, "a8", -1.1, 1.1, 3.4, 0.12); const LOOK = at; key(0.25, "a8", ...look, 3, 0.12); key(0.75, "a8", ...look, 3.14, 0.12); const LAST = at;
slam(0.26, 0.3, 0.13, 0.45); const FREE = at; key(0.2, "a2", 0.9, 1.5, 0, 0);
export const slamLasts = FREE + 2.6;
function keyAt(t) {
  const i = Math.max(1, KEYS.findIndex(k => k[0] > t)), a = KEYS[i - 1], b = KEYS[i], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const e = HITS.some(h => b[0] <= h + 1e-9 && h - b[0] < 0.09) ? u : u * u * (3 - 2 * u);   // down like a hammer, everything else eased
  return [u > 0.35 ? b[1] : a[1], ...[2, 3, 4, 5].map(n => a[n] + (b[n] - a[n]) * e)];
}

// ---- the trunk ----
const N = 128, X0 = 84, Y0 = -20, INK = 0xff10183c, HI = 0xff2e6eec, MID = 0xff2654d4, LOW = 0xff203aa6, DARK = 0xff1c2a80;   // its colors, as ABGR
let trunkPic = null, curlPic = null;
function middle(pose, mid, tip, held) {
  const [x0, y0, way] = ROOT[pose], n = (LONG - CURL) * 2, ease = u => u * u * (3 - 2 * u), P = [[x0, y0]];
  let x = x0, y = y0;
  for (let i = 0; i < n; i++) { const u = i / n, h = u < 0.35 ? way + (mid - way) * ease(u / 0.35) : mid + (tip - mid) * ease((u - 0.35) / 0.65); x += Math.cos(h) / 2; y += Math.sin(h) / 2; P.push([x, y]); }
  const over = y - (G - 3); if (over > 0) P.forEach((p, i) => p[1] -= over * (i / n) ** 2);   // not into the ground
  const end = P[n].slice();
  if (held) { const [ax, ay] = P[n - 5], h = Math.atan2(end[1] - ay, end[0] - ax), cx = end[0] - Math.sin(h) * 3, cy = end[1] + Math.cos(h) * 3; for (let q = 0.3; q < 3.1; q += 0.3) P.push([cx + 3 * Math.sin(h + q), cy - 3 * Math.cos(h + q)]); }
  return { P, end };
}
function paintTrunk(P) {
  if (!trunkPic) for (const c of [trunkPic = document.createElement("canvas"), curlPic = document.createElement("canvas")]) c.width = c.height = N;
  const near = new Float32Array(N * N).fill(9), side = new Float32Array(N * N), along = new Float32Array(N * N), far = [0];
  for (let i = 1; i < P.length; i++) far.push(far[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const all = far[far.length - 1];
  P.forEach(([x, y], i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = 5.6 - 3.1 * Math.min(1, far[i] / Math.max(30, all * 0.92)), lit = ny < 0 || ny === 0 && nx < 0 ? 1 : -1;
    for (let v = Math.floor(y - 8); v <= y + 8; v++) for (let u = Math.floor(x - 8); u <= x + 8; u++) {
      const px = u - X0, py = v - Y0, k = py * N + px, q = Math.hypot(u - x, v - y) - r;
      if (px < 0 || py < 0 || px >= N || py >= N || q >= 1.1 || q >= near[k]) continue;
      near[k] = q; side[k] = ((u - x) * nx + (v - y) * ny) / r * lit; along[k] = far[i];
    }
  });
  const one = trunkPic.getContext("2d"), two = curlPic.getContext("2d"), A = one.createImageData(N, N), B = two.createImageData(N, N), pa = new Uint32Array(A.data.buffer), pb = new Uint32Array(B.data.buffer);
  for (let k = 0; k < N * N; k++) {
    if (near[k] > 8) continue;
    const s = side[k], d = along[k], c = near[k] > 0 ? (d > 5 ? INK : 0) : d > 9 && d % 6 < 0.9 && s < 0.35 ? DARK : s > 0.35 ? HI : s < -0.35 ? LOW : MID;
    pa[k] = c; if (d > all - CURL - 1) pb[k] = c;
  }
  one.putImageData(A, 0, 0); two.putImageData(B, 0, 0);
}

// ---- dust and stars ----
function disc(q, x, y, r, color) { q.fillStyle = color; for (let v = -Math.ceil(r); v <= r; v++) { const h = Math.sqrt(r * r - v * v); if (h > 0) q.fillRect(Math.round(x - h), Math.round(y + v), Math.max(1, Math.round(2 * h)), 1); } }
function dust(q, u, x, big) {
  if (u < 0 || u >= 1) return;
  for (let i = 0; i < 9; i++) {
    const a = i / 4 - 1, r = (5.5 - Math.abs(a) * 2) * (1 - u) * big;
    if (r > 1) disc(q, x + (a >= 0 ? 1 : -1) * (17 + Math.abs(a) * (6 + 30 * big * (1 - (1 - u) ** 2))), G - 1 - Math.abs(Math.sin(i * 2.4)) * 9 * u * big, r, i % 2 ? "#decea4" : "#c6b488");
  }
}
function stars(q, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + i * 2.1, u = Math.round(x + 11 * Math.cos(a)), v = Math.round(y + 3 * Math.sin(a));
    q.fillStyle = "#face48"; q.fillRect(u - 1, v, 3, 1); q.fillRect(u, v - 1, 1, 3); q.fillStyle = "#fffad2"; q.fillRect(u, v, 1, 1);
  }
}

// The scene t seconds in: the same things drawSnatch takes.
const LIES = Math.round(middle("a4", ...down, true).end[0]) + 15;
export function drawSlam(ctx, name, t, im, people, posed, row, fx, fy, z, east) {
  const cell = cellOf(people, row), hit = HITS.filter(h => h <= t).pop(), done = HITS.filter(h => h <= t).length, since = hit === undefined ? 9 : t - hit, swings = t >= GRAB && t < FREE + 0.2, held = t >= GRAB && t < FREE;
  const f = (x, y, ang, spin, wild) => flail(ctx, cell, x, y, ang, t * spin, wild);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-SLAM.anchor[0], -SLAM.anchor[1]);
  if (since < 0.16) ctx.translate(0, Math.round((done === 1 || done === 5 ? 4 : 3) * (1 - since / 0.16)) * (Math.floor(since / 0.04) % 2 ? -1 : 1));
  const fade = Math.min(1, Math.max(0, (slamLasts - t) / 0.5)); ctx.globalAlpha = fade;
  if (done) { oval(ctx, LIES + 1, G - 1, 14 + done * 2); oval(ctx, LIES + 1, G - 1, 10 + done * 2); }   // the dent they're making
  ctx.globalAlpha = 1;
  const frame = (n, r) => ctx.drawImage(im, n * SLAM.w, r * SLAM.h, SLAM.w, SLAM.h, 0, 0, SLAM.w, SLAM.h);
  let tip = null, person = null;
  if (t < GRAB) {
    const pic = posed || people, shake = t < 0.5 ? Math.round(Math.sin(t * 40)) : 0;
    person = () => { oval(ctx, STANDS, G - 1, 7); ctx.drawImage(pic, (posed ? PEOPLE.cheer : PEOPLE.front) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, STANDS - 12 + shake, G - 33, PEOPLE.w, PEOPLE.h); };
    frame(WHOLE.indexOf(["stand", "stand", "e1", "e2", "e2", "e3", "e3", "e4"][Math.min(7, Math.floor(t / 0.12))]), 2);
  } else if (swings) {
    const [pose, mid, end, ang, kick] = keyAt(t), n = CUT.indexOf(pose), T = middle(pose, mid, end, held); tip = T.end;
    paintTrunk(T.P); frame(n, 0); ctx.drawImage(trunkPic, X0, Y0); frame(n, 1);
    if (held) person = () => {
      const x = tip[0] + 15 * Math.sin(ang), y = Math.min(G - 5, tip[1] + 2 - 15 * Math.cos(ang)); if (tip[1] < G - 25) oval(ctx, x, G - 1, 6);
      const flat = since < 0.09 ? 0.42 : since < 0.14 ? 0.7 : 1; ctx.save();
      if (flat < 1) { ctx.translate(LIES, G + 2); ctx.scale(1.3, flat); ctx.translate(-LIES, -G - 2); }   // like a pancake
      f(x, y, ang, kick > 0.2 ? 1 : 0.3, kick); ctx.restore();
    };
  } else frame(WHOLE.indexOf(["e5", "e6", "e14", "e15", "stand"][Math.min(4, Math.floor((t - FREE - 0.2) / 0.13))]), 2);
  if (t >= FREE) person = () => {   // one leg twitches, and that's that
    const u = t - FREE; f(LIES, G - 5, Math.PI / 2, 0, u > 1.15 && u < 1.55 ? 0.5 * Math.max(0, Math.sin((u - 1.15) * 26)) : 0);
  };
  ctx.globalAlpha = fade;
  person(); ctx.globalAlpha = 1;
  if (held) ctx.drawImage(curlPic, X0, Y0);
  HITS.forEach((h, i) => dust(ctx, (t - h) / 0.55, LIES, i === 0 || i === 4 ? 1.25 : 0.9));
  if (t > LOOK - 0.1 && t < LAST) stars(ctx, tip[0], tip[1] + 37, t); else if (t > FREE + 0.2 && t < FREE + 1.55) stars(ctx, LIES + 13, G - 14, t);
  ctx.restore();
}
