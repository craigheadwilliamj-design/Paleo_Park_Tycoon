// A loose Daeodon after somebody (sim/hunts.js): the hell pig runs them down with its snout to the ground, plows them along through the dirt without slowing,
// slings them on ahead, lands on them jaws first, crunches them up crosswise and swallows. A shoe has dropped out. It goes back for the shoe.
// The animal is its own charge, walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when it hits them, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, fold, oval } from "./snatch.js";
import { SHOE as PIXELS, LEATHER } from "./butt.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [320, 128, 117, 0.5], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 46;   // their ground, the clips' frame (width, height, feet, scale), how fast they run (px a second), and the animal's px a loop flat out
// ---- the timeline: clip, frame, seconds. "charge" goes by distance ----
const CHEW = [["eat", 1, 0.11], ["walk", 0, 0.13]], GULP = [["attack", 2, 0.07], ["attack", 3, 0.12], ["attack", 2, 0.05], ["walk", 0, 0.15]];
const PLAY = [["charge", 0, 0.42], ["charge", 0, 0.72], ["attack", 2, 0.08], ["attack", 3, 0.14], ["attack", 6, 0.12], ["attack", 7, 0.14], ["eat", 4, 0.05], ["eat", 6, 0.2],
  ["eat", 11, 0.05], ["eat", 13, 0.05], ["walk", 0, 0.2], ...CHEW, ...CHEW, ...CHEW, ...GULP, ...GULP, ...GULP,
  ["walk", 0, 0.45], ["eat", 1, 0.06], ["eat", 2, 0.06], ["eat", 4, 0.09], ["eat", 6, 0.12], ["eat", 11, 0.07], ["eat", 13, 0.07], ["walk", 0, 0.1], ...CHEW, ...CHEW, ["walk", 0, 0.7]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const HIT = when(1), SLING = when(2), LEAPS = when(4), BITE = when(6), LIFTS = when(8), HELD = when(10), CRUNCH = [12, 14, 16].map(when), GULPS = [18, 22, 26].map(i => when(i + 2)), SHOE = when(33), DONE = when(PLAY.length);
export const plowLasts = DONE, plowGone = GULPS[2];
// How far it has come: seconds from, to, tiles, and whether that slows to a halt.
export const plowSteps = [[0, HIT, 3.4], [HIT, SLING, 5], [SLING, LEAPS, 0.8, true], [LEAPS, BITE, 2.2]];
const LUNGE = plowSteps[0][2] * TILE, AT = 42;
const part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, Q = Math.PI / 2;
const runs = t => plowSteps.reduce((n, [a, b, by, stops]) => { const u = part(t, a, b - a); return n + by * (stops ? 1 - (1 - u) ** 2 : u); }, 0) * TILE - LUNGE;
const rest = ang => 5 + 10 * Math.abs(Math.cos(ang));   // how far their middle is off the ground when they touch it turned this way
// Where it has them by the waist in each frame, and its lower lip there, from the corner to the tip: what hangs down on this side comes out over that line.
const BITES = { eat6: [213, 107, 200, 104, 224, 112], eat11: [214, 92, 202, 88, 226, 97], eat13: [214, 74, 203, 70, 224, 78], walk0: [218, 54, 206, 51, 228, 56], eat1: [218, 60, 205, 57, 226, 63], attack2: [200, 53, 188, 55, 208, 58], attack3: [186, 51, 172, 56, 194, 60] };
const OPEN = { attack2: 41, attack3: 33 };   // with its mouth wide open they show between the jaws as well, from the roof of it down
const DEEP = [0, 7, 15, 40];   // how much of them has gone down after each gulp
// Slung on ahead: seconds, how far, how high, and which way up they come down.
const FROM = runs(SLING) + AT, TO = runs(BITE) + 27, HOPS = [[0.3, 0.68, 13, Q * 9], [0.15, 0.22, 4, Q * 13], [BITE - SLING - 0.45, 0.1, 0, Q * 13]];
const roll = t => 0.5 + (t - HIT) * 15;
function flight(t) {
  const first = roll(SLING); let from = SLING, x = FROM, ang = first;
  for (const [d, far, high, turn] of HOPS) { const by = far * (TO - FROM), end = turn + Math.PI * 2 * Math.round((first - Q) / (Math.PI * 2)), u = part(t, from, d); if (u < 1) return [x + by * (high ? u : 1 - (1 - u) ** 2), 4 * high * u * (1 - u), mix(ang, end, u)]; from += d; x += by; ang = end; }
  return [x, 0, ang];
}

export const plowReady = name => clipFrame(name, "charge", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawPlow(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), i = at(t), X = gone * TILE - LUNGE, [, , ay, k] = FRAME, ax = FRAME[0] / 2; let [clip, n] = PLAY[i];
  if (clip === "charge") n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16;
  const f = clipFrame(name, clip, n, false, FRAME[0]);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LUNGE) * z) / z + LUNGE, 0);
  for (const [from, hard] of [[HIT, 3], [BITE, 4], ...CRUNCH.map(c => [c, 2])]) { const s = t - from; if (s >= 0 && s < 0.18) ctx.translate(0, Math.round(hard * (1 - s / 0.18)) * (Math.floor(s / 0.04) % 2 ? -1 : 1)); }
  const u = part(t, LEAPS, BITE - LEAPS), up = clip === "charge" ? 1.5 * Math.abs(Math.sin(X / STRIDE * Math.PI * 2)) : 4 * 9 * u * (1 - u);
  const animal = () => { if (f) ctx.drawImage(f.im, ...f.src, Math.round(X) + (f.off[0] - ax) * k, (f.off[1] - ay) * k - Math.round(up), f.src[2] * k, f.src[3] * k); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); };
  const tint = j => j % 2 ? "#c6b488" : "#decea4";
  const clod = (from, x, dx, high, j) => { const s = t - from; if (s < 0) return; const y = G - 2 - high * s + 210 * s * s; if (y > G) return; ctx.fillStyle = ["#6b4a2c", "#8a6238", "#54381f"][j % 3]; const w = j % 4 ? 2 : 3; ctx.fillRect(Math.round(x + dx * s), Math.round(y), w, w); };
  if (t < HIT) {   // still running
    const x = AT - 2 - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7);
    for (let j = 0; j < 8; j++) { const from = j * 0.055; puff(from, runs(from) - 14, G - 1, -10, -5 - j % 3 * 2, 3.5, 0.35, tint(j)); }
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); animal(); ctx.restore(); return;
  }
  // The furrow it leaves.
  const end = Math.min(FROM, runs(Math.min(t, SLING)) + AT); ctx.globalAlpha = part(DONE - t, 0, 0.6);
  for (let x = AT; x < end; x += 2) { const w = Math.sin(x * 0.31) + Math.sin(x * 0.13); ctx.fillStyle = "rgba(72,50,30,0.55)"; ctx.fillRect(x, G - 2 + Math.round(w * 0.6), 2, 3); if (x % 6 < 4) { ctx.fillStyle = "rgba(222,206,164,0.6)"; ctx.fillRect(x, G - 3 + Math.round(w * 0.6), 2, 1); } }
  ctx.globalAlpha = 1;
  const dirt = () => {
    for (let j = 0; j < 30; j++) { const from = HIT + 0.02 + j * 0.024, x = runs(from) + AT; if (from > SLING) break; puff(from, x - 6, G - 2, -8 - j % 4 * 4, -9 - j % 3 * 5, 6 + j % 3 * 1.5, 0.5, tint(j)); clod(from, x + 6, 95 + j * 37 % 70, 45 + j * 23 % 45, j); }
    for (let j = 0; j < 10; j++) puff(BITE + j % 3 * 0.02, TO + (j - 4.5) * 4, G - 1 - j * 5 % 7, (j - 4.5) * 6, -5 - j * 7 % 13, 4 + j * 3 % 5, 0.42, tint(j * 3 % 4));
    for (let j = 0; j < 9; j++) clod(BITE, TO, (j - 4) * 16, 50 + j * 17 % 30, j);
    [0.3, 0.45].forEach((d, a) => { const x = flight(SLING + d)[0]; for (let j = 0; j < 5; j++) puff(SLING + d, x, G - 2, (j - 2) * 6, -5 - j % 2 * 4, 4.5 - a, 0.4, tint(j)); });
  };
  if (t < BITE) {
    if (t < SLING) {   // over and over in front of its snout
      const ang = roll(t), x = X + AT + 2 * Math.sin(t * 31), y = G - rest(ang) - 3 * Math.abs(Math.sin(t * 19)); oval(ctx, x, G - 1, 10); animal(); if (t < HIT + 0.09) { burst(ctx, AT - 4, G - 14, 18, "#face48"); burst(ctx, AT - 4, G - 14, 12, "#fffad2"); }
      flail(ctx, cell, x, y, ang, t * 1.8, 0.95);
    } else { const [x, high, ang] = flight(t); oval(ctx, x, G - 1, high > 3 ? 8 : 12); flail(ctx, cell, x, G - rest(ang) - high, ang, t * 1.4, high ? 1 : 0.35); animal(); }
    dirt(); ctx.restore(); return;
  }
  const down = GULPS.filter(g => t >= g - 0.15).length, grip = BITES[clip + n];
  if (t < LIFTS) { oval(ctx, TO, G - 1, 13); flail(ctx, cell, TO, G - 5, Q, t * 2, t < BITE + 0.1 ? 1 : 0.3); animal(); }   // flat out under its jaws
  else if (down < 3 && grip) {   // crosswise in its mouth: one half hangs down behind the jaw, the other over the lip on this side
    const [gx, gy, cx, cy, tx, ty] = grip, x = X + (gx - ax) * k, y = (gy - ay) * k - DEEP[down], last = [LIFTS, ...CRUNCH].filter(c => t >= c).at(-1), s = t - last, sway = (last === LIFTS ? 0.75 : 0.45) * Math.cos(s * 15) * Math.exp(-s * 4.5);
    const flop = part(t, LIFTS, HELD - LIFTS + 0.08), top = mix(Q, Math.PI - 0.42, flop) + sway, legs = mix(Q, 0.32, flop) + sway * 0.8;
    oval(ctx, x, G - 1, 10 - 3 * down); ctx.save(); ctx.beginPath(); ctx.rect(x - 60, ((OPEN[clip + n] || cy) - ay) * k, 120, 80); ctx.clip(); fold(ctx, cell, x + 1, y, top, legs, ["top"], sway * 1.4); ctx.restore(); animal();
    ctx.save(); ctx.beginPath(); const to = (u, v) => ctx.lineTo(X + (u - ax) * k, (v - ay) * k);
    to(cx - 60, cy); to(cx, cy); for (let u = cx; u < tx; u += 2) { const v = 2 * Math.round((cy + (ty - cy) * (u - cx) / (tx - cx)) / 2); to(u, v); to(u + 2, v); } to(tx + 60, ty); to(tx + 60, ty + 140); to(cx - 60, ty + 140);
    ctx.clip(); fold(ctx, cell, x, y, top, legs, ["legs"]); ctx.restore();
  } else animal();
  // The shoe.
  const s = t - CRUNCH[1]; if (s >= 0 && t < SHOE) { const x0 = X + 28, fall = 0.36, v = part(s, 0, fall), w = part(s, fall, 0.18); const sx = Math.round(x0 + 4 * v - 2 * w), sy = Math.round(G - 3 - 20 * (1 - v * v) - 14 * w * (1 - w)), q = v < 1 ? Math.floor(v * 4) : 0;
    oval(ctx, sx, G - 1, 5); PIXELS.forEach((line, b) => [...line].forEach((c, a) => { if (c === ".") return; let [u, h] = [a - 4, b - 2]; for (let r = 0; r < q; r++) [u, h] = [-h, u]; ctx.fillStyle = LEATHER[c]; ctx.fillRect(sx + u, sy + h, 1, 1); })); }
  dirt();
  for (let j = 0; j < 6; j++) puff(SHOE + j % 2 * 0.03, X + 28 + (j - 2.5) * 3, G - 1 - j * 5 % 4, (j - 2.5) * 5, -3 - j * 7 % 8, 2.5 + j * 3 % 3, 0.35, tint(j));
  ctx.restore();
}
