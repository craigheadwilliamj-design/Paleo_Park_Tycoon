// A diver gone limp: their own swimming picture cut into pieces, drawn on whatever joints a scene has worked out for them (thrash.js, crunch.js). And those scenes' bubbles.
// The joints: grip and foot (their two flippers), hip, neck, top (of the head), hand.
import { hash } from "../sim/decor.js";

const CELL = [44, 36];   // a diver's cell in art/people/divers.png
export const JOINTS = { grip: [5, 21], hip: [15, 17], neck: [27, 14], top: [33, 11], hand: [18, 22], foot: [4, 14] };   // its joints, in the picture of them swimming
const J = JOINTS;
// Their picture in pieces: a list of [x, y, color] for each.
const pieces = new Map();
export function piecesOf(im, row) {
  if (pieces.has(row)) return pieces.get(row);
  const c = document.createElement("canvas"); [c.width, c.height] = CELL; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, row * CELL[1], ...CELL, 0, 0, ...CELL);
  const px = q.getImageData(0, 0, ...CELL).data, out = { leg: new Map(), body: new Map(), arm: new Map(), head: new Map() };
  for (let y = 0; y < CELL[1]; y++) for (let x = 0; x < CELL[0]; x++) {
    const i = (y * CELL[0] + x) * 4; if (px[i + 3] < 128) continue; const put = k => out[k].set(y * CELL[0] + x, [px[i], px[i + 1], px[i + 2]]);
    if (x < 15 && y > 10) { if (y < 19 && !(x === 14 && y < 14)) put("leg"); continue; }   // the near leg isn't used: both are drawn from the far one, which is all there
    if (x >= 26 && y <= 15 || y < 10) { put("head"); continue; }
    if (y <= 19) put("body"); if (y >= 18 && x < 25) put("arm");
  }
  pieces.set(row, out); return out;
}
// Some of the doll's pieces, its joints at pt (X: taken off every x), on its own small canvas, so its pixels stay square and the size of everyone else's.
const DOLL = [20, -100, 130, 120]; let small = null;
export function drawDoll(ctx, set, pt, X, which) {
  small = small || Object.assign(document.createElement("canvas"), { width: DOLL[2], height: DOLL[3] });
  const q = small.getContext("2d"), pic = q.createImageData(DOLL[2], DOLL[3]), at = k => [pt[k][0] - X, pt[k][1]], turn = (a, b, p, r) => Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(r[1] - p[1], r[0] - p[0]);
  for (const what of which) {
    const [from, to, name, p, r] = { held: ["hip", "grip", "leg", J.hip, J.foot], loose: ["hip", "foot", "leg", J.hip, J.foot], body: ["hip", "neck", "body", J.hip, J.neck], head: ["neck", "top", "head", J.neck, J.top], arm: ["neck", "hand", "arm", [22, 18], J.hand] }[what];
    let O = at(from); const E = at(to);
    if (what === "arm") { const h = at("hip"), w = turn(h, O, J.hip, J.neck), c = Math.cos(w), s = Math.sin(w), dx = p[0] - J.hip[0], dy = p[1] - J.hip[1]; O = [h[0] + dx * c - dy * s, h[1] + dx * s + dy * c]; }   // hung from the shoulder, which goes where the body goes
    const w = turn(O, E, p, r), c = Math.cos(w), s = Math.sin(w), ox = Math.round(O[0]) - DOLL[0], oy = Math.round(O[1]) - DOLL[1];
    for (let v = -24; v < 25; v++) for (let u = -24; u < 25; u++) {
      const x = ox + u, y = oy + v, sx = Math.round(u * c + v * s + p[0]), sy = Math.round(v * c - u * s + p[1]); if (x < 0 || x >= DOLL[2] || y < 0 || y >= DOLL[3] || sx < 0 || sx >= CELL[0]) continue;
      const rgb = set[name].get(sy * CELL[0] + sx); if (rgb) { const i = (y * DOLL[2] + x) * 4; pic.data[i] = rgb[0]; pic.data[i + 1] = rgb[1]; pic.data[i + 2] = rgb[2]; pic.data[i + 3] = 255; }
    }
  }
  q.putImageData(pic, 0, 0); ctx.drawImage(small, DOLL[0], DOLL[1]);
}

// ---- bubbles ----
function bubble(q, x, y, s) {
  q.fillStyle = "#d8f6fb"; if (s < 3) { q.fillRect(x, y, s, s); return; }
  q.fillRect(x + 1, y, s - 1, 1); q.fillRect(x + 1, y + s, s - 1, 1); q.fillRect(x, y + 1, 1, s - 1); q.fillRect(x + s, y + 1, 1, s - 1); q.fillStyle = "#ffffff"; q.fillRect(x + 1, y + 1, 1, 1);
}
// A burst of them, t seconds in: [when it came, where, how many, how widely, the biggest, and how far ahead they're blown].
export function burst(q, t, seed, [from, x, y, n, wide, big, blown = 0]) {
  if (t < from || t > from + 1.7) return;
  for (let i = 0; i < n; i++) {
    const r = k => hash(seed * 97 + i, k + 40), age = t - from - r(1) * 0.15; if (age < 0 || age > 0.7 + 0.7 * r(2)) continue;
    bubble(q, Math.round(x + (r(4) * 2 - 1) * wide + 2 * Math.sin(age * 5 + r(5) * 6) + blown * r(8) * (1 - Math.exp(-4 * age))), Math.round(y + (r(6) - 0.5) * wide - (24 + 20 * r(7)) * age), r(3) < 0.5 ? 1 : r(3) < 0.75 ? 2 : big);
  }
}
