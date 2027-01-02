// A Helicoprion that's had enough of its aquarist (sim/hunts.js, a scrap of kind "snatch" in a tank): they're looking the wrong way, it glides up behind them, has them by a flipper as they swim for it,
// and its whorl of teeth drags them in a notch with every bite however hard they swim. Their air tank catches on its snout and pops off, and the last bite pulls them right out of their mask.
// Nothing in the whorl turns: the jaw shuts, and the teeth sweep up and back. Everything is in park pixels from where the animal's feet are, facing east; facing west is the whole scene mirrored.
// The sim moves the animal (data: snatch.steps, in shares of scrap.leap).
import { clipFrame } from "./art.js";
import { JOINTS as J, piecesOf, drawDoll, burst } from "./ragdoll.js";

const FRAME = [320, 160, 99], K = 0.5, CELL = [44, 36], TILE = 16;
const LOOK = 0.8, SWIM = 1.1, GAPE = 1.35, HIT = 1.7, STOP = 2.1, BITES = [2.75, 3.65, 4.5], SNAP = 0.14, GONE = BITES[2] + SNAP + 0.12, END = 7;
const PARTS = [[0, SWIM, 0.25], [SWIM, HIT, 0.65], [HIT, STOP, 0.1]];
export const hookLasts = END, hookGone = GONE, hookParts = PARTS;
const WAITS = 72, TOP = -33, GRIP = [47, -12], DEEP = [9, 11, 30], SNOUT = 57;   // DEEP: how much further in each bite has them; SNOUT: where their air tank catches
export const hookStart = [WAITS + CELL[0] / 2, TOP + 35];
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const comeBy = (t, far) => far * PARTS.reduce((n, [a, b, by], k) => n + by * (k === 2 ? 1 - (1 - part(t, a, b)) ** 2 : part(t, a, b)), 0);

// The animal: its clip and frame, and how far it's off its spot. It reaches forward over them with its mouth open, and hauls back as it shuts.
function animalAt(t) {
  if (t < GAPE) return ["walk", Math.floor(t * (t < SWIM ? 9 : 15)) % 16, 0, 0];
  if (t < HIT) return ["eat", t < GAPE + 0.1 ? 2 : 1, 0, 0];
  for (const c of BITES) {
    const s = t - c; if (s >= 0 && s < SNAP) return ["eat", s < 0.04 ? 2 : 1, 5 * ease(s / 0.1), -1];
    if (s >= SNAP && s < 0.6) return ["eat", c === BITES[2] ? 12 : 13, 5 - 9 * ease((s - SNAP) / 0.1) + 4 * ease((s - 0.3) / 0.3), 2 * Math.exp(-(s - SNAP) * 8) * Math.cos((s - SNAP) * 38)];
  }
  if (t < GONE) return ["eat", 13, 0.8 * Math.sin(t * 17), 0.8 * Math.sin(t * 11)];
  const s = t - GONE, bob = 1.2 * Math.sin(s * 2.4);
  if (s < 1.25) return ["eat", [12, 11, 10, 11][Math.floor(s * 6) % 4], 0, bob];   // swallowing
  return s < 1.5 ? ["eat", s < 1.33 ? 13 : s < 1.42 ? 14 : 15, 0, bob] : ["idle", Math.floor((s - 1.5) * 4) % 16, 0, bob * part(END - t, 0, 0.3)];
}
// The flipper it has: in world terms it stays put while the mouth opens, then goes back with the teeth. Between bites they win back a pixel or two.
function gripAt(t) {
  const [, , dx, dy] = animalAt(t); let deep = 0, x = 0;
  BITES.forEach((c, k) => { deep += DEEP[k] * ease((t - c - SNAP) / 0.09); });
  const opening = BITES.some(c => t >= c && t < c + SNAP), last = [HIT, ...BITES.map(c => c + SNAP)].filter(c => t >= c).pop() || HIT; x = opening ? 0 : dx;
  return [GRIP[0] + x - deep + 2 * ease((t - last - 0.2) / 0.4) * (opening ? 1 - (t - BITES.find(c => t < c + SNAP)) / SNAP : 1), GRIP[1] + dy * 0.8];
}
// Every joint, swimming for all they're worth.
function jointsAt(t, was) {
  const [gx, gy] = gripAt(t), s = t - HIT, tug = 0.07 * Math.sin(s * 15), pt = { grip: [gx, gy] }, to = (from, len, a) => [from[0] + len * Math.cos(a), from[1] + len * Math.sin(a)];
  pt.hip = to(pt.grip, 10.8, tug); pt.neck = to(pt.hip, 12.4, -tug * 1.5 - 0.06); pt.top = to(pt.neck, 6.7, -0.42 + 0.16 * Math.sin(s * 9));
  const kick = pt.hip[0] > SNOUT - 4 ? 0.45 + 0.5 * Math.sin(s * 24) : 0; pt.foot = to(pt.hip, 11.4, Math.PI - kick);
  const sh = to(pt.hip, 9, 0), end = t > BITES[1] + SNAP; pt.hand = to(sh, 9, end ? 0.15 + 0.55 * Math.sin(s * 21) : s * 13); pt.other = to(sh, 9, end ? -0.35 + 0.5 * Math.sin(s * 21 + 2.4) : s * 13 + Math.PI);
  const u = ease(s / 0.14); if (was && u < 1) for (const k in pt) { const j = J[k === "other" ? "hand" : k], p = [was + j[0], TOP + j[1]]; pt[k] = [p[0] + (pt[k][0] - p[0]) * u, p[1] + (pt[k][1] - p[1]) * u]; }
  return pt;
}

// ---- their gear ----
const TANK = [".oooooooooo..", "oywwyymyywyom", "oyyyyymyyyyom", "oYYYYYmYYYYom", ".oooooooooo.."], MASK = ["dd...oooo.", "odd.oddddo", ".oddogghdo", "..oddgghdo", "....odddo."];
const TINTS = { o: "#1c1512", y: "#e8c24a", w: "#fff0aa", Y: "#b8862c", m: "#8b9298", d: "#f08a2c", g: "#a9e4ee", h: "#5fa9bd" }, FLOOR = 4;
function thing(q, rows, x, y, a, tints = TINTS) {
  const c = Math.cos(a), n = Math.sin(a), mx = (rows[0].length - 1) / 2, my = (rows.length - 1) / 2; x = Math.round(x); y = Math.round(y);
  for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) { const k = (rows[Math.round(my + v * c - u * n)] || "")[Math.round(mx + u * c + v * n)]; if (k && k !== ".") { q.fillStyle = tints[k]; q.fillRect(x + u, y + v, 1, 1); } }
}
// Their own mask's colors, off their face.
const maskOf = (divers, row) => { const head = piecesOf(divers, row).head, at = (x, y) => `rgb(${head.get(y * CELL[0] + x)})`; return { ...TINTS, d: at(28, 11), g: at(31, 11), h: at(33, 11) }; };
const POP = BITES[1] + SNAP + 0.03, without = new Map();
const bare = (divers, row) => { if (!without.has(row)) { const set = piecesOf(divers, row); without.set(row, { ...set, body: new Map([...set.body].filter(([k]) => k >= 14 * CELL[0])) }); } return without.get(row); };
// The air tank: on their back until the snout stops it, then shoved up to their neck, then off, on its own last air.
function tankAt(t, pt) {
  if (t < POP) { const back = pt.hip[0] + 5, x = Math.max(back, SNOUT + 6.5 + animalAt(t)[2] * 0.4), rode = Math.min(1, (x - back) / 8); return [x, (pt.hip[1] + pt.neck[1]) / 2 - 4 - 6 * rode, -0.25 * rode + 0.05 * Math.sin(t * 30) * rode]; }
  const s = t - POP, y = -22 - 13 * (1 - Math.exp(-4.5 * s)) + 15 * Math.max(0, s - 0.35) * part(s, 0.35, 0.9); return [64 + 27 * (1 - Math.exp(-2.6 * s)), Math.min(FLOOR - 2, y), y > FLOOR - 2 ? Math.PI * 2 : Math.PI * 2 * ease(s / 2.5) - 0.25 * (1 - s / 2.5 > 0 ? 1 - s / 2.5 : 0)];
}
function maskAt(t) { const s = t - GONE, f = Math.max(0, s - 0.45), y = -13 + 13 * f * part(f, 0, 0.5); return [60 + 3 * (1 - Math.exp(-6 * s)) + (y < FLOOR - 2 ? 3 * Math.sin(f * 3.4) : 3 * Math.sin(3.4 * 1.45)), Math.min(FLOOR - 1, y), y < FLOOR - 1 ? 0.35 * Math.sin(f * 3.4 + 1) : 0]; }

const BURSTS = [[0.25, 99, -24, 3, 3, 2], [LOOK, 91, -24, 9, 5, 3], [HIT, 54, -14, 22, 9, 3], [BITES[0] + SNAP, 56, -14, 16, 8, 3, 8], [BITES[1] + SNAP, 58, -18, 22, 9, 3, 14], ...[0, 1, 2, 3, 4, 5].map(k => [POP + k * 0.08, 62 + k * 4, -24 - k * 2, 6, 3, 2]),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => [HIT + 0.3 + k * 0.33, 72 - k * 2, -18, 3, 3, 2]), [BITES[2] + SNAP, 60, -14, 20, 7, 3, 6], [GONE + 1.3, 52, -18, 5, 3, 2]];
export const hookReady = name => clipFrame(name, "eat", 0, false, FRAME[0]);
// The scene t seconds in; the arguments are drawChomp's (chomp.js).
export function drawHook(ctx, name, t, divers, row, fx, fy, z, east, gone, leap, from = [0, 0]) {
  const X = gone * TILE, far = leap * TILE, [clip, n, ax, ay] = animalAt(t), f = clipFrame(name, clip, n, false, FRAME[0]); if (!f) return;
  const dx = Math.round(ax), dy = Math.round(ay), animal = () => { ctx.imageSmoothingEnabled = true; ctx.drawImage(f.im, ...f.src, (f.off[0] - FRAME[1]) * K + dx, (f.off[1] - FRAME[2]) * K + dy, f.src[2] * K, f.src[3] * K); ctx.imageSmoothingEnabled = false; };
  const caught = comeBy(HIT, far) + GRIP[0] - J.grip[0];
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  if (t < HIT) {
    animal(); const k = 1 - ease(t / 0.4), back = t >= LOOK && t < SWIM, u = Math.round(WAITS - X + (caught - WAITS) * part(t, SWIM, HIT) ** 1.2 + from[0] * k), v = Math.round(TOP + from[1] * k + (t < SWIM ? 1.2 * Math.sin(t * 3) * (1 - part(t, LOOK, SWIM)) : 0));
    ctx.save(); ctx.translate(back ? u + CELL[0] : u, v); if (back) ctx.scale(-1, 1); ctx.drawImage(divers, (t < SWIM ? 24 + Math.floor(t * 4) % 4 : Math.floor(t * 26) % 8) * CELL[0], row * CELL[1], ...CELL, 0, 0, ...CELL); ctx.restore();
  } else {
    if (t < GONE) {
      const pt = jointsAt(t, GRIP[0] - J.grip[0]), set = bare(divers, row);
      ctx.save(); ctx.beginPath(); ctx.rect(43 + dx, -200, 400, 400); ctx.clip(); drawDoll(ctx, set, { ...pt, hand: pt.other }, 0, ["arm"]); if (t < POP) thing(ctx, TANK, ...tankAt(t, pt)); drawDoll(ctx, set, pt, 0, ["loose", "held", "body", "head", "arm"]); ctx.restore();
    }
    animal();
    ctx.globalAlpha = part(END - t, 0, 0.5); if (t >= POP) thing(ctx, TANK, ...tankAt(t)); if (t >= GONE) thing(ctx, MASK, ...maskAt(t), maskOf(divers, row)); ctx.globalAlpha = 1;
  }
  BURSTS.forEach((b, i) => burst(ctx, t, i + 140, [b[0], b[1] + comeBy(b[0], far) - X, ...b.slice(2)]));
  ctx.restore();
}
