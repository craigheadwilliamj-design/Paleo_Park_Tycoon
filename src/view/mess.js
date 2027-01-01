// Full bins, dirty restrooms, and what's in a janitor's hands at work (sim/litter.js). Small pictures made in code, like the litter (carry.js).
import { BUILDINGS } from "../sim/data.js";
import { bldSize } from "../sim/grid.js";
import { fillOf, grimeOf } from "../sim/litter.js";
import { hash } from "../sim/decor.js";
import { TILE } from "./display.js";

const INK = "#1c1512", WOOD = "#d8a860";
// Painters that count from x, y in map pixels: one rectangle, and a picture as rows of letters with its middle at the bottom on u, v.
const dots = (q, x, y, z, side = 1) => (u, v, w, h, c) => { q.fillStyle = c; q.fillRect(x + (side > 0 ? u : -u - w) * z, y + v * z, w * z, h * z); };
const stamp = (dot, rows, pal, u, v) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") dot(u + i - (r.length >> 1), v + j - rows.length, 1, 1, pal[c]); }));
const flies = (q, x, y, z, t, n, wide, seed) => { q.fillStyle = "#1c1a18"; for (let k = 0; k < n; k++) { const a = t * (2.1 + k * 0.5) + seed + k * 2.1; q.fillRect(x + Math.round(Math.cos(a) * wide + Math.sin(a * 2.7) * 2) * z, y + Math.round(Math.sin(a * 1.6) * 5 - k % 3 * 3) * z, z, z); } };

// A pole through the hands down to u, v, straight, one row at a time.
function pole(dot, u, v) {
  const hx = 7, hy = -15, at = y => Math.round(hx + (u - hx) * (y - hy) / (v - hy)), run = f => { for (let y = hy - 3; y <= v; y++) f(Math.min(at(y), at(y - 1) + 1), y); };
  run((x, y) => dot(x - 1, y, 3, 1, INK)); run((x, y) => dot(x, y, 1, 1, WOOD));
}
const HEADS = {
  broom: [[".orro.", "oyyYyo", "oyYyYo", "oYyYyo", ".oooo."], { o: INK, r: "#b0584a", y: "#e8c24a", Y: "#b8862c" }],
  mop: [["..oo..", ".owwo.", "owwWwo", "wWwwWw", "w.wW.w"], { o: INK, w: "#f4efe2", W: "#c3cdd2" }],
};
// Sweeping: pushed out, and lifted back, with a little dust ahead of it.
export function drawSweep(q, m, x, y, z, t) {
  const k = (t * 0.9 + m.id * 0.37) % 1, out = k < 0.55 ? k / 0.55 : 1 - (k - 0.55) / 0.45, up = k < 0.55 ? 0 : Math.round(Math.sin((k - 0.55) / 0.45 * Math.PI) * 3), dot = dots(q, x, y, z, (m.face || 1)), u = Math.round(7 + 9 * out);
  pole(dot, u, -5 - up); stamp(dot, ...HEADS.broom, u, -up);
  if (k > 0.2 && k < 0.8) { q.save(); q.globalAlpha = 0.7 * (1 - Math.abs(k - 0.5) / 0.3); for (let i = 0; i < 5; i++) dot(Math.round(u + 4 + hash(i, m.id) * 7 * k), Math.round(-1 - hash(i, 4) * 6 * k), i % 2 ? 2 : 1, 1, i % 2 ? "#e9dcb8" : "#b9a878"); q.restore(); }
}
const SIGN = [["....oo....", "...oyyo...", "...oyYo...", "..oyyyYo..", "..oyoyYo..", "..oyoyYo..", ".oyyyyyYo.", ".oyyoyyYo.", ".oyyyyyYo.", "oyyyyyyyYo", "oyo....oYo", "oo......oo"], { o: INK, y: "#f6d23a", Y: "#c99a22" }];
const BUCKET = [[".oooooo.", "oCccccCo", "obbbbbBo", ".obbbBo.", ".obbbBo.", "..oooo.."], { o: INK, c: "#a9e4ee", C: "#5fa9bd", b: "#d9553f", B: "#a33a2c" }];
// The wet floor sign and the bucket, out for as long as the restroom is shut, and the mop going to and fro in the janitor's hands while they work.
export function drawMop(q, m, x, y, z, t, busy) {
  const dot = dots(q, x, y, z, (m.face || 1)), s = Math.sin(t * 4.2 + m.id), u = Math.round(12 + 5 * s);
  if (busy) { q.save(); q.globalAlpha = 0.45; dot(6, -1, 14, 2, "#a9e4ee"); dot(8, 1, 9, 1, "#a9e4ee"); dot(Math.round(9 + 3 * s), -1, 3, 1, "#ffffff"); q.restore(); }
  stamp(dot, ...SIGN, -21, 1); stamp(dot, ...BUCKET, -11, 1);
  if (!busy) return;
  pole(dot, u, -5); stamp(dot, ...HEADS.mop, u, 1);
}
// A new bag for the bin: the old one comes out, fuller the longer they're at it. left: minutes to go, of how many.
export function drawBag(q, m, x, y, z, t, share) {
  const dot = dots(q, x, y, z, (m.face || 1)), w = Math.round(4 + 7 * share), h = Math.round(5 + 9 * share), sway = Math.round(Math.sin(t * 5 + m.id) * (1 - share)), u = 9 - (w >> 1) + sway, v = -17 + 3;
  dot(7 + sway, v - 3, 3, 3, INK); dot(8 + sway, v - 3, 1, 2, "#6c7480");
  dot(u, v - 1, w, h + 2, INK); dot(u - 1, v, w + 2, h, INK); dot(u, v, w, h, "#3b414c"); dot(u + 1, v + 1, Math.max(1, w >> 2), Math.max(1, h >> 1), "#6c7480"); dot(u + 1, v + h - 2, w - 1, 1, "#2a2f38");
}

// ---- bins ----
const RUBBISH = ["#f4efe2", "#d8382c", "#5fa0e0", "#f6d26a", "#cfc6b4"];
// What shows of a bin's rubbish: some of it at the mouth, and once it's full a heap on the lid and down its sides, with flies. x, y: its top left corner on screen.
export function drawFull(q, b, x, y, z, t) {
  const f = fillOf(b); if (f < 0.6) return;
  const dot = dots(q, x, y, z), bit = (k, u, v) => { const c = RUBBISH[Math.floor(hash(b.id * 3 + k, 11) * 5)]; dot(u - 1, v - 1, 5, 4, "#4a3d30"); dot(u, v, 3, 2, c); dot(u + 2, v + 1, 1, 1, "#00000030"); };
  if (!b.rot) for (let k = 0; k < (f >= 1 ? 4 : 2); k++) bit(k, 4 + k * 2, -2 + k % 2 * 2);
  if (f < 1) return;
  stamp(dot, ["......oo....", ".ooo.obbo...", "obbboobBbo..", "obBbbobbbbo.", "obbbbbobbbbo", "obbbbbobbbbo"], { o: INK, b: "#3b414c", B: "#6c7480" }, 9, -6);   // bags on the lid, and what wouldn't go in them
  bit(9, 1, -8); bit(10, 11, -7); bit(11, 6, -9);
  bit(13, -3, 11); bit(14, 15, 12); bit(15, -1, 14); bit(16, 13, 14); bit(17, 5, 15); bit(18, 9, 13);
  flies(q, x + 8 * z, y - 14 * z, z, t, 4, 10, b.id);
}

// ---- restrooms ----
const MUCK = ["#5b4a22", "#6d5a2a", "#4d5a24"];
// The dirt on a restroom: smears on its walls that spread, then paper trailing out of a door, flies and a green stink. x, y: its top left corner on screen.
export function drawGrime(q, b, x, y, z, t) {
  const at = grimeOf(b); if (!at) return;
  const def = BUILDINGS[b.type], [w, h] = bldSize(def, b.rot), foot = h * TILE, dot = dots(q, x, y, z);
  q.save(); q.globalAlpha = 0.75;
  for (let k = 0; k < [0, 7, 16, 28][at]; k++) {
    const u = Math.round(7 + hash(b.id + k * 5, 3) * (w * TILE - 19)), v = Math.round(foot - 4 - hash(b.id + k * 7, 9) ** 1.5 * 24), c = MUCK[k % 3], n = 2 + Math.floor(hash(k, 21) * 4);
    dot(u, v, n, 1, c); dot(u + 1, v + 1, n - 1, 1, c); if (k % 3 === 0) dot(u + 1, v + 2, 1, 2 + at, c);   // some of it runs
  }
  q.restore();
  if (at < 2) return;
  if (!b.rot) { for (let i = 0; i < (at > 2 ? 17 : 9); i++) { const u = 25 + i, v = foot - 2 + Math.round(Math.sin(i * 0.7) * 1.4 + i * 0.25); dot(u, v, 1, 4, INK); dot(u, v + 1, 1, 2, i % 4 === 3 ? "#cfc6b4" : "#f4efe2"); } }
  flies(q, x + w * TILE / 2 * z, y + (foot - 30) * z, z, t, at > 2 ? 9 : 4, 24, b.id);
  if (at < 3) return;
  q.save();
  for (let k = 0; k < 5; k++) {
    const p = (t * 0.22 + k * 0.37) % 1, u0 = 8 + k * (w * TILE - 16) / 4;
    for (let i = 0; i < 18; i++) { const a = Math.sin(Math.PI * i / 17) * Math.sin(Math.PI * p); if (a < 0.1) continue; q.globalAlpha = a * 0.9; const u = Math.round(u0 + Math.sin(i * 0.5 + t * 2 + k) * 3); dot(u, Math.round(foot - 30 - p * 30) - i, 3, 1, "#a6cf3f"); dot(u + 2, Math.round(foot - 30 - p * 30) - i, 1, 1, "#d8f07a"); }
  }
  q.restore();
}
