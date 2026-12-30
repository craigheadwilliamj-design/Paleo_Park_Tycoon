// A Mosasaurus that's had enough of its aquarist (sim/hunts.js, a scrap of kind "snatch" in a tank): it charges, has them by a leg at full speed, stops dead,
// thrashes them, swallows them feet first in two gulps, and spits out their air tank, which shoots off on what air it has left and sinks. Played straight: they're limp, whole, and there's no blood.
// The animal is its own clips with the inside of the mouth darkened. The person is a rag doll: their own swimming picture cut into pieces, on a chain of weights held by one flipper and dragged
// through the water. Everything is in park pixels from where the animal's feet are, facing east; facing west is the whole scene mirrored.
// The sim moves the animal (data: snatch.steps, in shares of scrap.leap) and goes on counting for the air tank once it's done with the scene (snatch.after).
import { clipFrame } from "./art.js";
import { hash } from "../sim/decor.js";

const FRAME = [240, 120, 84], CELL = [44, 36], TILE = 16;   // the clips' frame (width, and its anchor), a diver's cell
// ---- the timeline, seconds ----
const TURN = 0.3, CHARGE = 0.55, HIT = 1, BRAKE = 1.5, SHAKE = 1.6, HOLD = 2.9, GULPS = [3.25, 3.75], GONE = 3.92, SPIT = 4.75, END = 5.6, LAST = 10.4, PART = 0.55;   // PART: how much of the way it has come when it gets them
export const thrashLasts = END, thrashGone = GONE, thrashAfter = LAST - END, thrashSteps = [CHARGE, HIT, BRAKE], thrashPart = PART, thrashSpit = SPIT;
const WAITS = 94, TOP = -58, TEETH = [83, -37], MOUTH = [84, -37];   // their cell's left edge and top as it starts, where its teeth close, and where the air tank comes out
export const thrashStart = [WAITS + CELL[0] / 2, TOP + 35];
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const comeBy = (t, far) => far * (PART * part(t, CHARGE, HIT) + (1 - PART) * part(t, HIT, BRAKE));

// The animal: its clip and frame, and how far it's off its spot.
function animalAt(t) {
  if (t < CHARGE) return ["walk", Math.floor(t * 13) % 12, 0, 0];
  if (t < HIT) { const u = part(t, CHARGE, HIT); return ["attack", u < 0.3 ? 7 : u < 0.8 ? 8 : 9, 0, 0]; }
  if (t < SHAKE) return ["walk", Math.floor(t * 16) % 12, 5 * Math.sin(Math.PI * part(t, BRAKE, BRAKE + 0.3)), 0];
  if (t < HOLD) { const s = t - SHAKE, k = Math.min(1, s / 0.12) * Math.min(1, (HOLD - t) / 0.25); return ["walk", Math.floor(t * 22) % 12, 5 * Math.sin(Math.PI * part(t, BRAKE, BRAKE + 0.3)) + 9 * Math.sin(s * 7) * k, 2 * Math.sin(s * 7 + 1.1) * k]; }
  if (t < GONE) return GULPS.some(g => t >= g && t < g + 0.17) ? ["eat", 2, 3, 0] : ["idle", 0, 0, 0];
  if (t >= SPIT && t < SPIT + 0.3) return ["eat", t < SPIT + 0.2 ? 2 : 1, -3 * Math.sin(Math.PI * (t - SPIT) / 0.3), 0];
  return ["idle", 0, 0, 0];
}
// How far its head is thrown up (-) or down (+).
function nod(t) { if (t < SHAKE - 0.1 || t > HOLD + 0.1) return 0; const s = t - SHAKE + 0.1; return 11 * Math.sin(s * 15.5) * Math.min(1, s / 0.15) * Math.min(1, (HOLD + 0.1 - t) / 0.2); }
// Where the flipper it holds is.
function gripAt(t) { const [, , dx, dy] = animalAt(t), deep = 6 * ease((t - GULPS[0]) / 0.16) + 49 * ease((t - GULPS[1]) / 0.16); return [TEETH[0] + dx - deep, TEETH[1] + dy + nod(t) * 0.95]; }

// ---- the rag doll ----
const J = { grip: [5, 21], hip: [15, 17], neck: [27, 14], top: [33, 11], hand: [18, 22], foot: [4, 14] };   // its joints, in the picture of them swimming
const BONES = [["grip", "hip"], ["hip", "neck"], ["neck", "top"], ["neck", "hand"], ["hip", "foot"]].map(([a, b]) => [a, b, Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1])]);
const APART = [["hip", "top", 13], ["grip", "neck", 13], ["foot", "neck", 13], ["hand", "top", 7]], ENDS = ["hand", "foot", "top"], FPS = 25, SUB = 10;   // APART: so they never fold up flat
const sims = new Map();
// Every joint at every 25th of a second from when it has them, from where the animal's spot was as it began. The same every time for the same leap.
function dollRuns(far) {
  if (sims.has(far)) return sims.get(far);
  const grip = t => { const [x, y] = gripAt(t); return [x + comeBy(t, far), y]; }, [gx, gy] = grip(HIT), pt = {}, old = {}, out = [], dt = 1 / FPS / SUB;
  for (const k in J) { pt[k] = [gx + J[k][0] - J.grip[0], gy + J[k][1] - J.grip[1]]; old[k] = [...pt[k]]; }
  for (let i = 0; i <= (GONE - HIT) * FPS + 1; i++) {
    out.push(Object.fromEntries(Object.entries(pt).map(([k, p]) => [k, [...p]])));
    for (let j = 1; j <= SUB; j++) {
      const t = HIT + (i + j / SUB) / FPS, at = grip(t), gulp = t >= HOLD - 0.05;
      for (const k in pt) {
        const p = pt[k], drag = k === "hand" ? 0.955 : k === "foot" ? 0.96 : gulp ? 0.95 : 0.984, vx = (p[0] - old[k][0]) * drag, vy = (p[1] - old[k][1]) * drag; old[k] = [...p];
        p[0] += vx + (gulp ? 1500 : t > BRAKE && p[0] < at[0] + 6 ? 900 : 60) * dt * dt; p[1] += vy + (gulp ? 0 : 90) * dt * dt;
      }
      for (let n = 0; n < 8; n++) {
        pt.grip[0] = at[0]; pt.grip[1] = at[1];
        for (const [a, b, len] of BONES) {
          const A = pt[a], B = pt[b], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, e = (d - len) / d, wb = a === "grip" ? 1 : ENDS.includes(b) ? 0.6 : 0.5, wa = a === "grip" ? 0 : 1 - wb;
          A[0] += dx * e * wa; A[1] += dy * e * wa; B[0] -= dx * e * wb; B[1] -= dy * e * wb;
        }
        for (const [a, b, least] of APART) { const A = pt[a], B = pt[b], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1; if (d < least) { const e = (d - least) / d / 2; A[0] += dx * e; A[1] += dy * e; B[0] -= dx * e; B[1] -= dy * e; } }
        if (gulp) for (const k in pt) if (pt[k][0] < comeBy(t, far) + 92) pt[k][1] = Math.min(TEETH[1] + 3, Math.max(TEETH[1] - 5, pt[k][1]));   // what's in the mouth lies along it
      }
    }
  }
  sims.set(far, out); return out;
}
// Their picture in pieces: a list of [x, y, color] for each.
const pieces = new Map();
function piecesOf(im, row) {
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
// Some of the doll's pieces, on its own small canvas, so its pixels stay square and the size of everyone else's.
const DOLL = [20, -100, 130, 120]; let small = null;
function doll(ctx, set, pt, X, which) {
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

// ---- pictures made once: its frames with the mouth dark inside, or with nothing inside, so whoever's in there goes between the jaws ----
const frames = new Map(), DARK = [74, 30, 30];
function frameOf(name, clip, n, open) {
  const key = `${name} ${clip} ${n} ${open}`; if (frames.has(key)) return frames.get(key);
  const f = clipFrame(name, clip, n, false, FRAME[0]); if (!f) return null;
  const [, , w, h] = f.src, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  if (clip === "eat" || clip === "attack") {
    const pic = q.getImageData(0, 0, w, h), px = pic.data;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] && px[i] > 95 && px[i + 1] < px[i] * 0.42) { if (open) px[i + 3] = 0; else [px[i], px[i + 1], px[i + 2]] = DARK; }
    q.putImageData(pic, 0, 0);
  }
  const out = { c, x: f.off[0] - FRAME[1], y: f.off[1] - FRAME[2] }; frames.set(key, out); return out;
}
// It, with its head thrown: the columns ahead of its shoulders slide, more toward the snout.
function drawBody(ctx, f, dx, dy, n) {
  const x = f.x + dx, y = f.y + dy; if (Math.abs(n) < 0.5) { ctx.drawImage(f.c, x, y); return; }
  const neck = 15 - f.x, w = f.c.width, h = f.c.height; ctx.drawImage(f.c, 0, 0, neck, h, x, y, neck, h);
  for (let u = neck; u < w; u++) ctx.drawImage(f.c, u, 0, 1, h, x + u, y + Math.round(n * Math.min(1, (u - neck) / 70) ** 1.5), 1, h);
}

// ---- bubbles: seconds, from where, how many, how widely, the biggest, and how far it had come by then (they stay where they came out) ----
const BURSTS = [[TURN, 116, -56, 8, 4, 2], [HIT, 98, -38, 34, 13, 3], ...[0, 1, 2, 3, 4].map(k => [HIT + 0.08 + k * 0.09, 78, -40, 6, 8, 2]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => [SHAKE + k * 0.14, 84, -40, 6, 14, 2]),
  [GULPS[0] + 0.05, 88, -40, 5, 5, 2], [GONE, 92, -40, 10, 5, 2]];
function bubble(q, x, y, s) {
  q.fillStyle = "#d8f6fb"; if (s < 3) { q.fillRect(x, y, s, s); return; }
  q.fillRect(x + 1, y, s - 1, 1); q.fillRect(x + 1, y + s, s - 1, 1); q.fillRect(x, y + 1, 1, s - 1); q.fillRect(x + s, y + 1, 1, s - 1); q.fillStyle = "#ffffff"; q.fillRect(x + 1, y + 1, 1, 1);
}
function burst(q, t, seed, [from, x, y, n, wide, big]) {
  if (t < from || t > from + 1.7) return;
  for (let i = 0; i < n; i++) {
    const r = k => hash(seed * 97 + i, k + 40), age = t - from - r(1) * 0.15; if (age < 0 || age > 0.7 + 0.7 * r(2)) continue;
    bubble(q, Math.round(x + (r(4) * 2 - 1) * wide + 2 * Math.sin(age * 5 + r(5) * 6)), Math.round(y + (r(6) - 0.5) * wide - (24 + 20 * r(7)) * age), r(3) < 0.5 ? 1 : r(3) < 0.75 ? 2 : big);
  }
}

export const thrashReady = name => clipFrame(name, "eat", 0, false, FRAME[0]);
// The scene t seconds in; the arguments are drawChomp's (chomp.js).
export function drawThrash(ctx, name, t, divers, row, fx, fy, z, east, gone, leap, from = [0, 0]) {
  const X = gone * TILE, far = leap * TILE, [clip, n, ax, ay] = animalAt(t), f = frameOf(name, clip, n, false); if (!f) return;
  const dx = Math.round(ax), dy = Math.round(ay);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  if (t < HIT) {   // a look back, then they swim for it, to where its teeth close on them
    drawBody(ctx, f, dx, dy, 0);
    const k = 1 - ease(t / TURN), back = t < TURN, u = Math.round(WAITS - X + (far * PART + TEETH[0] - J.grip[0] - WAITS) * part(t, TURN, HIT) + from[0] * k), v = Math.round(TOP + from[1] * k);
    ctx.save(); ctx.translate(back ? u + CELL[0] : u, v); if (back) ctx.scale(-1, 1); ctx.drawImage(divers, (back ? 24 : Math.floor(t * 26) % 8) * CELL[0], row * CELL[1], ...CELL, 0, 0, ...CELL); ctx.restore();
  } else if (t < GONE) {
    const run = dollRuns(far), pt = run[Math.min(run.length - 1, Math.round((t - HIT) * FPS))], set = piecesOf(divers, row), at = comeBy(t, far);
    if (t < GULPS[0]) { doll(ctx, set, pt, at, ["held"]); drawBody(ctx, f, dx, dy, nod(t)); doll(ctx, set, pt, at, ["loose", "body", "head", "arm"]); }
    else {
      drawBody(ctx, f, dx, dy, 0); ctx.save(); ctx.beginPath(); ctx.rect((clip === "eat" ? 64 : 89) + dx, -200, 400, 400); ctx.clip(); doll(ctx, set, pt, at, ["held", "loose", "body", "head", "arm"]); ctx.restore();
      if (clip === "eat") drawBody(ctx, frameOf(name, clip, n, true), dx, dy, 0);
    }
  } else drawBody(ctx, f, dx, dy, 0);
  BURSTS.forEach((b, i) => burst(ctx, t, i, [b[0], b[1] + comeBy(b[0], far) - X, ...b.slice(2)]));
  ctx.restore();
}

// ---- the air tank ----
const TANK = [".oooooooooo..", "oywwyymyywyom", "oyyyyymyyyyom", "oYYYYYmYYYYom", ".oooooooooo.."], TINTS = { o: "#1c1512", y: "#e8c24a", w: "#fff0aa", Y: "#b8862c", m: "#8b9298" };
const DRY = 0.85, REST = 5, flights = new Map();   // when it runs out of air, and where it comes to lie, from the animal's feet
// Where it is and which way it points, every 25th of a second, from the mouth: pushed along by its own air, then sinking. room: the water ahead of the mouth and above it, px; short of what it wants it turns sooner, up and back over the animal, but never right round.
function flightIn(ahead, above) {
  const key = `${ahead} ${above}`; if (flights.has(key)) return flights.get(key);
  const fly = (turn, kx, ky) => {
    const out = [], n = 10, dt = 1 / FPS / n; let x = 0, y = 0, h = -0.05, a = h, vx = 230, vy = -8, w = 0;
    for (let i = 0; i <= (LAST - SPIT) * FPS + 1; i++) {
      out.push([x, y, a]);
      for (let j = 0; j < n; j++) {
        const s = (i + j / n) / FPS;
        if (s < DRY) { h = Math.max(-2.75, h - (turn * (1 + 2.6 * s) + 2.2 * Math.sin(s * 21)) * dt); const push = 560 * (1 - 0.55 * s / DRY); vx += push * Math.cos(h) * dt; vy += push * Math.sin(h) * dt; a = Math.atan2(Math.sin(h) * ky, Math.cos(h) * kx); w = -2.4; }
        else { vy += 60 * dt; w *= 1 - 0.6 * dt; a += w * dt; }
        const drag = s < DRY ? 4.6 : 2; vx -= vx * drag * dt; vy -= vy * drag * dt; x += vx * kx * dt; y += vy * (s < DRY || vy < 0 ? ky : 1) * dt;
        if (y > REST - MOUTH[1]) { y = REST - MOUTH[1]; vx = vy = w = 0; a = Math.round(a / Math.PI) * Math.PI; }
      }
    }
    return out;
  };
  const most = (path, f) => Math.max(1, ...path.map(f)); let turn = 1; if (most(fly(1, 1, 1), p => p[0]) > ahead) for (turn = 4; turn < 9 && most(fly(turn, 1, 1), p => p[0]) > ahead;) turn += 0.5;
  const free = fly(turn, 1, 1), out = fly(turn, Math.min(1, ahead / most(free, p => p[0])), Math.min(1, above / most(free, p => -p[1]))); flights.set(key, out); return out;
}
// It s seconds after it was spat out. fx, fy: the animal's feet as it did that, on screen; ahead, above: water from there, px.
export function drawAirTank(ctx, s, fx, fy, z, east, ahead, above) {
  const path = flightIn(Math.max(8, ahead - MOUTH[0] - 10), Math.max(8, above + MOUTH[1] - 10)), at = u => path[Math.min(path.length - 1, Math.max(0, Math.round(u * FPS)))], [x, y, a] = at(s), c = Math.cos(a), n = Math.sin(a), X = Math.round(MOUTH[0] + x), Y = Math.round(MOUTH[1] + y);
  ctx.save(); ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  burst(ctx, s, 60, [0, 90, -38, 14, 5, 3]);
  for (let k = 0; k < DRY * FPS * 2; k++) { const u = k / FPS / 2, p = at(u); burst(ctx, s, 61 + k, [u, MOUTH[0] + p[0] - 7 * Math.cos(p[2]), MOUTH[1] + p[1] - 7 * Math.sin(p[2]), 2, 2, 2]); }
  for (let k = 0; k < 4; k++) { const u = DRY + 0.1 + k * 0.22, p = at(u); burst(ctx, s, 120 + k, [u, MOUTH[0] + p[0], MOUTH[1] + p[1], 1, 2, 2]); }
  ctx.globalAlpha = Math.min(1, Math.max(0, (LAST - SPIT - s) / 0.7)); if (s < 0.12) { ctx.beginPath(); ctx.rect(70, -200, 400, 400); ctx.clip(); }
  for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {   // it flies bottom first, its valve behind
    const k = (TANK[Math.round(2 - (v * c - u * n))] || "")[Math.round(6 - (u * c + v * n))]; if (k && k !== ".") { ctx.fillStyle = TINTS[k]; ctx.fillRect(X + u, Y + v, 1, 1); }
  }
  ctx.restore();
}
