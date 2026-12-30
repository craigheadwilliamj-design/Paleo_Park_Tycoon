// A Dunkleosteus that's had enough of its aquarist (sim/hunts.js, a scrap of kind "snatch" in a tank): they stop, looking the wrong way; it drifts up behind them with its mouth opening, and
// bites them across the middle. It just hangs there while they dangle, bites twice more, each time further in (the second bursts their air tank), and swallows them folded in half.
// The animal is its own clips, the person a rag doll (ragdoll.js) held by the waist, so both ends hang. Everything is in park pixels from where the animal's feet are, facing east; facing west is the
// whole scene mirrored. The sim moves the animal (data: snatch.steps, in shares of scrap.leap).
import { clipFrame } from "./art.js";
import { JOINTS as J, piecesOf, drawDoll, burst } from "./ragdoll.js";

const FRAME = [160, 80, 76], CELL = [44, 36], TILE = 16;   // the clips' frame (width, and its anchor), a diver's cell
// ---- the timeline, seconds ----
const OPEN = 1, LUNGE = 1.85, BITE = 2, HELD = 2.08, STOP = 2.45, BITES = [3.25, 3.9], GULP = 4.6, GONE = 5.08, END = 5.9;
const PARTS = [[0, OPEN, 0.18], [OPEN, LUNGE, 0.12], [LUNGE, BITE, 0.34], [HELD, STOP, 0.36]];   // from, to, and how much of the way it comes in that time; the last slows to a halt
export const crunchLasts = END, crunchGone = GONE, crunchParts = PARTS;
const WAITS = 74, TOP = -45, TEETH = [59, -26];   // their cell's left edge and top as it starts, and where its jaws close
export const crunchStart = [WAITS + CELL[0] / 2, TOP + 35];
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const comeBy = (t, far) => far * PARTS.reduce((n, [a, b, by], k) => n + by * (k === 3 ? 1 - (1 - part(t, a, b)) ** 2 : part(t, a, b)), 0);

// The animal: its clip and frame, and how far it's off its spot.
function animalAt(t) {
  if (t < OPEN) return ["walk", Math.floor(t * 11) % 16, 0, 0];
  if (t < LUNGE) return ["attack", Math.min(3, Math.floor(part(t, OPEN, LUNGE) * 5)), 0, 0];
  if (t < BITE) return ["attack", t < (LUNGE + BITE) / 2 ? 4 : 5, 0, 0];
  if (t < STOP) return ["attack", 7 + Math.min(2, Math.floor(part(t, HELD, STOP) * 4)), 0, 0];
  for (const c of BITES) {
    const s = t - c; if (s >= 0 && s < 0.12) return ["eat", 1, -2, -1];
    if (s >= 0.12 && s < 0.5) return ["eat", 5, 3 * Math.max(0, 1 - (s - 0.12) / 0.2), 5 * Math.exp(-s * 9) * Math.sin((s - 0.12) * 40)];
  }
  if (t >= GULP && t < GONE) return ["eat", t < GULP + 0.06 ? 1 : t < GONE - 0.08 ? 2 : 4, 3, 0];
  return ["eat", t < GONE ? 5 + Math.floor(t * 3) % 3 : t < GONE + 0.1 ? 5 : 6 + Math.min(7, Math.floor((t - GONE) * 9)), 0, 1.5 * Math.sin(t * 2) * part(END - t, 0, 0.3)];
}
const OUT = { 7: 12, 8: 10, 9: 6 };   // how far the lunge's own frames stick out
// Where it has them by the waist: further in with every bite.
function waistAt(t) {
  const [clip, n, dx, dy] = animalAt(t), deep = BITES.reduce((d, c) => d + 3.5 * ease((t - c) / 0.1) + 8 * (ease((t - c + 0.08) / 0.08) - ease((t - c - 0.12) / 0.2)), 0) + 9 * ease((t - GULP + 0.02) / 0.04) + 27 * ease((t - GULP - 0.04) / 0.42);
  return [TEETH[0] + dx + (clip === "attack" && OUT[n] || 0) - deep, TEETH[1] + dy];
}

// ---- the rag doll ----
const BONES = [["hip", "neck"], ["neck", "top"], ["neck", "hand"], ["hip", "foot"], ["hip", "grip"]].map(([a, b]) => [a, b, Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1])]);
const APART = [["hip", "top", 13], ["hand", "top", 7], ["foot", "grip", 3], ["neck", "foot", 9], ["neck", "grip", 9]], FPS = 25, SUB = 10;
const sims = new Map();
// Every joint at every 25th of a second from the bite, from where the animal's spot was as the scene began. The same every time for the same leap.
function dollRuns(far) {
  if (sims.has(far)) return sims.get(far);
  const waist = t => { const [x, y] = waistAt(t); return [x + comeBy(t, far), y]; }, [gx, gy] = waist(BITE), pt = {}, old = {}, out = [], dt = 1 / FPS / SUB;
  for (const k in J) { pt[k] = [gx + J[k][1] - J.hip[1], gy - J[k][0] + J.hip[0]]; old[k] = [pt[k][0] - 0.9, pt[k][1]]; }   // upright, with their back to it
  for (let i = 0; i <= (GONE - BITE) * FPS + 1; i++) {
    out.push(Object.fromEntries(Object.entries(pt).map(([k, p]) => [k, [...p]])));
    for (let j = 1; j <= SUB; j++) {
      const t = BITE + (i + j / SUB) / FPS, at = waist(t), gulp = t >= GULP, [clip, n] = animalAt(t), spot = comeBy(t, far), shut = !gulp && !BITES.some(c => t - c >= -0.04 && t - c < 0.14), snout = spot + 61 + (clip === "attack" && OUT[n] || 0);
      for (const k in pt) {
        const p = pt[k], vx = (p[0] - old[k][0]) * 0.985, vy = (p[1] - old[k][1]) * 0.985; old[k] = [...p];
        p[0] += vx + (p[0] < at[0] + 4 ? gulp ? 0 : 420 : k === "neck" || k === "top" ? 40 : 0) * dt * dt; p[1] += vy + (gulp ? 0 : 230) * dt * dt;
      }
      for (let m = 0; m < 8; m++) {
        pt.hip[0] = at[0]; pt.hip[1] = at[1];
        for (const [a, b, len] of BONES) {
          const A = pt[a], B = pt[b], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, e = (d - len) / d, wb = a === "hip" ? 1 : 0.6, wa = 1 - wb;
          A[0] += dx * e * wa; A[1] += dy * e * wa; B[0] -= dx * e * wb; B[1] -= dy * e * wb;
        }
        for (const [a, b, least] of APART) { const A = pt[a], B = pt[b], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, wa = a === "hip" ? 0 : 1; if (d < least) { const e = (d - least) / d / 2; A[0] += dx * e * wa; A[1] += dy * e * wa; B[0] -= dx * e * (2 - wa); B[1] -= dy * e * (2 - wa); } }
        for (const k in pt) {
          const p = pt[k]; if (shut && k !== "hip" && p[0] < snout) { p[0] += (snout - p[0]) / 2; old[k][0] += (p[0] - old[k][0]) * 0.3; }   // its face is in the way
          if (gulp && p[0] < spot + 59) p[1] = Math.min(-20, Math.max(-38, p[1]));   // what's in the mouth lies along it
        }
      }
    }
  }
  sims.set(far, out); return out;
}

// ---- its open-mouthed frames without the black inside the mouth, so whoever's in there goes between the jaws. Only the thick of the black goes: the outlines are as dark ----
const hollows = new Map();
function hollow(name, n, f) {
  if (hollows.has(name + n)) return hollows.get(name + n);
  const [, , w, h] = f.src, [l, top] = f.off, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  const pic = q.getImageData(0, 0, w, h), px = pic.data.slice(), NEAR = [-1, 0, 1], dark = (x, y) => { const i = ((y - top) * w + x - l) * 4; return x >= l && y >= top && x < l + w && y < top + h && px[i + 3] > 0 && Math.max(px[i], px[i + 1], px[i + 2]) < 40; };
  const thick = (x, y) => NEAR.every(u => NEAR.every(v => dark(x + u, y + v))), todo = [], seen = new Set();
  for (let y = 36; y < 54 && !todo.length; y++) for (let x = 134; x > 112 && !todo.length; x--) if (thick(x, y)) todo.push([x, y]);
  while (todo.length) {
    const [x, y] = todo.pop(); if (seen.has(y * 160 + x) || x < 108 || !thick(x, y)) continue; seen.add(y * 160 + x); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    for (const u of NEAR) for (const v of NEAR) pic.data[((y + v - top) * w + x + u - l) * 4 + 3] = 0;
  }
  q.putImageData(pic, 0, 0); hollows.set(name + n, c); return c;
}

// Bubbles: seconds, from where, how many, how widely, the biggest, and how far they're blown ahead.
const BURSTS = [[0.1, 100, -44, 4, 4, 2], [1.2, 100, -44, 4, 4, 2], [BITE, 63, -26, 36, 13, 3], [BITES[0] + 0.12, 59, -26, 9, 6, 2, 10], [BITES[1] + 0.12, 59, -30, 60, 12, 4, 60],
  ...[0, 1, 2, 3, 4, 5].map(k => [BITES[1] + 0.2 + k * 0.07, 63, -30, 10, 7, 3, 45]), [GONE, 61, -26, 8, 5, 2]];

export const crunchReady = name => clipFrame(name, "eat", 0, false, FRAME[0]);
// The scene t seconds in; the arguments are drawChomp's (chomp.js).
export function drawCrunch(ctx, name, t, divers, row, fx, fy, z, east, gone, leap, from = [0, 0]) {
  const X = gone * TILE, far = leap * TILE, [clip, n, ax, ay] = animalAt(t), f = clipFrame(name, clip, n, false, FRAME[0]); if (!f) return;
  const dx = Math.round(ax), dy = Math.round(ay), at = [f.off[0] - FRAME[1] + dx, f.off[1] - FRAME[2] + dy], animal = () => ctx.drawImage(f.im, ...f.src, ...at, f.src[2], f.src[3]);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  if (t < BITE) {   // they drift along, catching their breath, to where its jaws meet
    animal(); const k = 1 - ease(t / 0.4), there = comeBy(BITE, far) + TEETH[0] - CELL[0] / 2;
    ctx.drawImage(divers, (24 + Math.floor(t * 4) % 4) * CELL[0], row * CELL[1], ...CELL, Math.round(WAITS + (there - WAITS) * ease(t / BITE) - X + from[0] * k), Math.round(TOP + from[1] * k + 1.2 * Math.sin(t * 3)), ...CELL);
  } else if (t < GONE) {
    const run = dollRuns(far), pt = run[Math.min(run.length - 1, Math.round((t - BITE) * FPS))], open = clip === "eat" && (n === 1 || n === 2 || n === 4); if (open) animal();
    ctx.save(); ctx.beginPath(); if (open) ctx.rect(32 + dx, -200, 400, 400); else { ctx.rect(57 + dx, -200, 400, 180); ctx.rect(44 + dx, -20, 400, 200); } ctx.clip(); drawDoll(ctx, piecesOf(divers, row), pt, comeBy(t, far), ["held", "loose", "body", "head", "arm"]); ctx.restore();
    if (open) ctx.drawImage(hollow(name, n, f), ...at); else animal();
  } else animal();
  BURSTS.forEach((b, i) => burst(ctx, t, i + 20, [b[0], b[1] + comeBy(b[0], far) - X, ...b.slice(2)]));
  ctx.restore();
}
