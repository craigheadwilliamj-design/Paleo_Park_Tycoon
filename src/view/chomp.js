// A Megalodon that's had enough of its aquarist (sim/hunts.js, a scrap of kind "snatch" in a tank): they look round, lose their breath and swim for it,
// it gets them by the legs, shakes them, and takes them down in three gulps, never letting go. Then it burps up a flipper.
// The animal is its own eating clip (the mouth is dark in that one), the person their own swimming pictures. Everything is in park pixels from where the animal's
// feet are, facing east; facing west is the whole scene mirrored. The sim moves the animal (data: snatch.steps), further when there's room for it (scrap.leap, tiles).
import { clipFrame } from "./art.js";
import { hash } from "../sim/decor.js";

const FRAME = [240, 120, 112], CELL = [44, 36], TILE = 16, THROAT = 59;   // the clip's frame (width, feet), a diver's cell, and how far back in the mouth they still show
// ---- the timeline, seconds ----
const FLEE = 0.65, LUNGE = 1.15, SNAP = 1.5, GULPS = [2.6, 3.1, 3.7], DEEP = [0, 11, 21, 48], GONE = 3.85, BURP = 5, END = 7.4;
export const chompLasts = END, chompGone = GONE, chompSteps = [LUNGE, SNAP];
const WAITS = 94, HELD = 71, HIGH = -66, MOUTH = -54;   // their cell's left edge as it starts and in its teeth, and its top then
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const gulpAt = t => { let k = 0; while (k < 2 && t >= GULPS[k + 1]) k++; return [k, t - GULPS[k]]; };

// The animal's frame, and how far it's shaken from its spot.
function animalAt(t) {
  if (t < LUNGE - 0.05) return [0, 0, 0];
  if (t < LUNGE) return [1, 0, 0];
  if (t < SNAP) return [t < LUNGE + 0.09 ? 5 : 6, 0, 0];
  if (t < GULPS[0]) { const s = t - SNAP, k = Math.min(1, s / 0.12) * Math.min(1, Math.max(0, (0.95 - s) / 0.15)); return [s < 0.06 ? 12 : 1, 6 * Math.sin(s * 24) * k, 2 * Math.sin(s * 24 + 1) * k]; }
  if (t < GONE) { const [k, s] = gulpAt(t); return [k === 2 || s < 0.16 ? 5 : 1, 3 * Math.sin(Math.PI * Math.min(1, s / 0.16)), 0]; }
  if (t < GONE + 0.28) return [7, 0, 0];
  if (t < BURP) { const up = (t - GONE) % 0.4 < 0.2; return [up ? 8 : 7, 0, up ? -1 : 0]; }
  const s = t - BURP; return [s < 0.07 ? 1 : s < 0.4 ? 5 : 12 + Math.min(3, Math.floor((s - 0.4) / 0.12)), -3 * Math.min(1, s * 3) * Math.min(1, (END - t) / 0.3), 0];
}
// The person's cell, its left edge and top, and whether they face the animal. X: how far it has come, px; far: how far it comes in all. None once they're gone.
function personAt(t, X, far, dx, dy) {
  if (t < FLEE) return [24, WAITS - X + (t > 0.15 && Math.floor(t * 25) % 2), HIGH, true];
  if (t < SNAP) { const s = t - FLEE; return [Math.floor(t * 28) % 8, WAITS - X + (far - 15) * ease(s / 0.75), HIGH + 12 * ease(s / 0.5), false]; }
  if (t < GULPS[0]) return [Math.floor(t * 22) % 8, HELD + dx, MOUTH + dy, false];
  if (t < GONE) { const [k, s] = gulpAt(t); return [Math.floor(t * 30) % 8, HELD + dx - DEEP[k] - (DEEP[k + 1] - DEEP[k]) * ease(s / 0.15), MOUTH, false]; }
  return null;
}

// ---- pictures made once: the frames without the inside of the mouth, so whoever's in there goes between the jaws ----
const jaws = new Map(), INSIDE = { 0: [182, 72], 1: [182, 72], 5: [184, 74], 6: [184, 74], 12: [182, 72] };
function mouthless(name, n, f) {
  if (jaws.has(name + n)) return jaws.get(name + n);
  const [, , w, h] = f.src, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  const pic = q.getImageData(0, 0, w, h), px = pic.data, todo = INSIDE[n] ? [INSIDE[n]] : [];
  while (todo.length) {
    const [x, y] = todo.pop(), i = ((y - f.off[1]) * w + x - f.off[0]) * 4;
    if (x < 174 || x > 204 || y < 60 || y > 93 || !px[i + 3] || px[i] >= 60 || px[i] <= px[i + 1] * 1.35) continue;
    px[i + 3] = 0; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  q.putImageData(pic, 0, 0); jaws.set(name + n, c); return c;
}
// Their flipper, in the color of theirs.
const FLIPPER = ["....oooooo.", "oooohhhhhho", "oiiohhhhhlo", "oooollhlhlo", "....oollllo", "......oooo."], fins = new Map();
function finOf(im, row) {
  if (fins.has(row)) return fins.get(row);
  const c = document.createElement("canvas"); c.width = 6; c.height = CELL[1]; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, row * CELL[1], 6, CELL[1], 0, 0, 6, CELL[1]);
  const px = q.getImageData(0, 0, 6, CELL[1]).data; let best = [232, 138, 50], most = 0;
  for (let i = 0; i < px.length; i += 4) { const v = [px[i], px[i + 1], px[i + 2]], s = Math.max(...v) + Math.max(...v) - Math.min(...v); if (px[i + 3] > 127 && s > most) { most = s; best = v; } }
  const pal = { o: "#1c1512", i: "#0c0908", h: `rgb(${best})`, l: `rgb(${best.map(v => Math.round(v * 0.76))})` }; fins.set(row, pal); return pal;
}

// Bubbles, in bursts: seconds, from where (on it, or where they began), how many, how widely, and the biggest.
const BURSTS = [[0.02, 0, 106, -66, 16, 5, 3], [FLEE, 0, 104, -56, 10, 8, 2], [SNAP, 1, 94, -42, 34, 14, 3], ...[0, 1, 2, 3, 4].map(k => [SNAP + 0.15 + k * 0.18, 1, 114, -48, 5, 6, 2]),
  ...GULPS.map(t => [t + 0.1, 1, 102, -44, 9, 7, 2]), [GONE, 1, 96, -40, 26, 9, 3], ...[0, 1, 2, 3].map(k => [BURP + 0.07 + k * 0.07, 1, 94 + 3 * k, -40, 9, 5, 4])];
function bubbles(q, t, X, far) {
  BURSTS.forEach(([from, on, x, y, n, wide, big], b) => {
    if (t < from || t > from + 1.8) return;
    for (let i = 0; i < n; i++) {
      const r = k => hash(b * 97 + i, k), age = t - from - r(1) * 0.18; if (age < 0 || age > 0.8 + 0.8 * r(2)) continue;
      const s = r(3) < 0.5 ? 1 : r(3) < 0.75 ? 2 : big, u = Math.round(x + (on ? far : 0) - X + (r(4) * 2 - 1) * wide + 2 * Math.sin(age * 5 + r(5) * 6)), v = Math.round(y + (r(6) - 0.5) * wide - (26 + 20 * r(7)) * age);
      q.fillStyle = "#d8f6fb"; if (s < 3) { q.fillRect(u, v, s, s); continue; }
      q.fillRect(u + 1, v, s - 1, 1); q.fillRect(u + 1, v + s, s - 1, 1); q.fillRect(u, v + 1, 1, s - 1); q.fillRect(u + s, v + 1, 1, s - 1); q.fillStyle = "#ffffff"; q.fillRect(u + 1, v + 1, 1, 1);
    }
  });
}
// Burped up, and rocking down to the bottom.
function flipper(q, t, pal) {
  const s = t - BURP - 0.1; if (s < 0) return;
  const x = Math.round(82 + 34 * (1 - Math.exp(-3 * s)) + 5 * Math.sin(s * 2.6)), y = Math.round(Math.min(-39 + 13 * s ** 1.3 - 6 * Math.sin(Math.min(Math.PI, s * 4)), 6)), ang = 0.6 * Math.sin(s * 2.6 + 1), cos = Math.cos(ang), sin = Math.sin(ang);
  q.globalAlpha = Math.min(1, Math.max(0, (END - t) / 0.5));
  for (let v = -8; v < 8; v++) for (let u = -8; u < 8; u++) { const c = (FLIPPER[Math.floor(v * cos - u * sin + 3)] || "")[Math.floor(u * cos + v * sin + 5.5)]; if (c && c !== ".") { q.fillStyle = pal[c]; q.fillRect(x + u, y + v, 1, 1); } }
  q.globalAlpha = 1;
}

export const chompReady = name => clipFrame(name, "eat", 0, false, FRAME[0]);
// The scene t seconds in. fx, fy: the animal's feet on screen, divers: art/people/divers.png and their row in it. gone: how far it has come, tiles, of leap in all.
// from: how far they were from where the scene has them when it began, px, made up while they stare.
export function drawChomp(ctx, name, t, divers, row, fx, fy, z, east, gone, leap, from = [0, 0]) {
  const X = gone * TILE, far = leap * TILE, [n, dx, dy] = animalAt(t), f = clipFrame(name, "eat", n, false, FRAME[0]); if (!f) return;
  const x = Math.round(dx), y = Math.round(dy + (t >= SNAP && t < SNAP + 0.16 ? (Math.floor(t * 25) % 2 ? 2 : -2) : 0)), at = [x - FRAME[1] + f.off[0], y - FRAME[2] + f.off[1]], who = personAt(t, X, far, x, y);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  ctx.drawImage(f.im, ...f.src, ...at, f.src[2], f.src[3]);
  if (who) {
    const [cell, l, top, back] = who, k = 1 - ease(t / FLEE), u = Math.round(l + from[0] * k), v = Math.round(top + from[1] * k), held = t >= SNAP;
    ctx.save(); if (held) { ctx.beginPath(); ctx.rect(THROAT + x, -200, 400, 400); ctx.clip(); }
    ctx.translate(back ? u + CELL[0] : u, v); if (back) ctx.scale(-1, 1); ctx.drawImage(divers, cell * CELL[0], row * CELL[1], ...CELL, 0, 0, ...CELL); ctx.restore();
    if (held) ctx.drawImage(mouthless(name, n, f), ...at);
  }
  flipper(ctx, t, finOf(divers, row)); bubbles(ctx, t, X, far);
  ctx.restore();
}
// Where the middle of their cell's foot is as it starts, from the animal's feet, facing east: what `from` is measured from.
export const chompStart = [WAITS + CELL[0] / 2, HIGH + 35];
