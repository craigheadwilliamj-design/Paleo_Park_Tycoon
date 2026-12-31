// A loose Andrewsarchus after somebody (sim/hunts.js): it runs them down with its jaws already open, takes them in head first to the waist and skids to a halt
// with their legs still running. It beats them on the ground like a dog with a toy, lets go, roars over them, and swallows them in three.
// The animal is its own charge, walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when it bites, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, fold, oval } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [320, 112, 101, 0.5], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 46, AT = 50;   // their ground, the clips' frame (width, height, feet, scale), how fast they run (px a second), the animal's px a loop flat out, and where they are when it bites
// ---- the timeline: clip, frame, seconds. "charge" goes by distance ----
const BEAT = [["eat", 13, 0.05], ["eat", 14, 0.04], ["attack", 1, 0.15], ["eat", 14, 0.04], ["eat", 13, 0.03], ["eat", 10, 0.13]], GULP = [["attack", 2, 0.07], ["attack", 3, 0.13], ["attack", 2, 0.05], ["attack", 1, 0.17]];
const PLAY = [["charge", 0, 0.3], ["attack", 6, 0.12], ["attack", 8, 0.34], ["attack", 9, 0.12], ["attack", 10, 0.42], ...BEAT, ...BEAT, ...BEAT,
  ["eat", 11, 0.12], ["eat", 13, 0.06], ["eat", 14, 0.06], ["walk", 0, 0.3], ["attack", 1, 0.07], ["attack", 2, 0.07], ...[1, 2, 3, 4, 5].flatMap(() => [["attack", 3, 0.12], ["attack", 4, 0.12]]), ["attack", 2, 0.07], ["attack", 1, 0.07],
  ["walk", 0, 0.12], ["eat", 1, 0.07], ["eat", 2, 0.1], ["eat", 10, 0.18], ["eat", 13, 0.06], ["eat", 14, 0.05], ["attack", 1, 0.3], ...GULP, ...GULP, ...GULP, ["attack", 12, 0.12], ["walk", 0, 0.8]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const HIT = when(2), STOPS = when(4), BEATS = when(5), SLAMS = [10, 16, 22].map(when), DROPS = when(23), ROARS = when(29), HUSH = when(39), GRABS = when(44), LIFTS = when(45), HELD = when(47), GULPS = [49, 53, 57].map(when);
export const threshLasts = when(PLAY.length), threshGone = GULPS[2] + 0.13;
// How far it has come: seconds from, to, tiles, and whether that slows to a halt.
export const threshSteps = [[0, HIT, 3.4], [HIT, STOPS, 1.6, true]];
const LUNGE = threshSteps[0][2] * TILE, Q = Math.PI / 2, RAD = Math.PI / 180;
const part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
// The front of its mouth in each frame, where they come out of it.
const LIPS = { attack8: [256, 65], attack9: [253, 66], attack10: [250, 69], attack1: [222, 51], attack2: [212, 42], attack3: [208, 40], eat10: [244, 94], eat13: [242, 87], eat14: [243, 75] };
// With its mouth open they're in between its jaws: the corner of the mouth, which nothing of them shows behind, and how low they may show before they're out past the lip.
const CORNER = { attack1: 205, attack2: 195, attack3: 191, attack6: 238 };
const LOWER = { attack1: 60, attack2: 54, attack3: 52, attack6: 74 };
const OUT = [8, 1, -7, -40];   // how far their waist is past the lip, at first and after each gulp
// Which way their feet point as it beats them on the ground (degrees below straight ahead): they trail behind as its head goes up, and whip over as it comes down.
const SWING = [[0, 0], [0.09, 55], [0.17, 62], [0.24, 20], [0.28, -48], [0.31, -30], [0.33, 0], [0.44, 0]];
const swing = s => { const i = SWING.findIndex(([at]) => at > s); if (i < 1) return 0; const [a, u] = SWING[i - 1], [b, v] = SWING[i]; return mix(u, v, (s - a) / (b - a)); };

// A frame with the inside of its mouth cut out, made once: it goes over them, so its teeth and lips are in front.
const jaws = new Map();
function mouthless(key, f) {
  if (jaws.has(key)) return jaws.get(key);
  const [, , w, h] = f.src, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  const pic = q.getImageData(0, 0, w, h), px = pic.data; for (let i = 0; i < px.length; i += 4) if (px[i] < 95 && px[i] > px[i + 1] * 2.2) px[i + 3] = 0;   // only the gum is that red
  q.putImageData(pic, 0, 0); jaws.set(key, c); return c;
}

export const threshReady = name => clipFrame(name, "charge", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawThresh(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), X = gone * TILE - LUNGE, [W, , ay, k] = FRAME, ax = W / 2, roar = t >= ROARS && t < HUSH; let [clip, n] = PLAY[at(t)];
  if (clip === "charge") n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16;
  const f = clipFrame(name, clip, n, false, W), key = clip + n;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LUNGE) * z) / z + LUNGE, 0);
  for (const [from, hard] of [[HIT, 3], ...SLAMS.map(s => [s, 4])]) { const s = t - from; if (s >= 0 && s < 0.18) ctx.translate(0, Math.round(hard * (1 - s / 0.18)) * (Math.floor(s / 0.04) % 2 ? -1 : 1)); }
  const up = t < HIT - 0.12 ? 1.5 * Math.abs(Math.sin(X / STRIDE * Math.PI * 2)) : t < HIT + 0.08 ? 5 * Math.sin(Math.PI * part(t, HIT - 0.12, 0.2)) : 0;
  const animal = () => { if (f) ctx.drawImage(f.im, ...f.src, Math.round(X) + (f.off[0] - ax) * k, (f.off[1] - ay) * k - Math.round(up), f.src[2] * k, f.src[3] * k); };
  const jaw = () => { if (f) ctx.drawImage(mouthless(key, f), Math.round(X) + (f.off[0] - ax) * k, (f.off[1] - ay) * k - Math.round(up), f.src[2] * k, f.src[3] * k); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); }, tint = j => j % 2 ? "#c6b488" : "#decea4";
  const clod = (from, x, dx, high, j) => { const s = t - from; if (s < 0) return; const y = G - 2 - high * s + 210 * s * s; if (y > G) return; ctx.fillStyle = ["#6b4a2c", "#8a6238", "#54381f"][j % 3]; const w = j % 4 ? 2 : 3; ctx.fillRect(Math.round(x + dx * s), Math.round(y), w, w); };
  if (t < HIT) {   // still running, and then in between its jaws
    const x = AT - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7); if (clip === "attack") animal();
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); if (clip === "attack") jaw(); else animal();
    for (let j = 0; j < 7; j++) { const from = j * 0.055; puff(from, from / HIT * LUNGE - LUNGE - 18, G - 1, -10, -5 - j % 3 * 2, 3.5, 0.35, tint(j)); }
    ctx.restore(); return;
  }
  const REST = threshSteps[1][2] * TILE, LIES = REST + (LIPS.eat10[0] - ax) * k + 6;   // where it stands from then on, and where it lets them drop
  const lip = LIPS[key], gulps = GULPS.filter(g => t >= g).length;
  if (t < DROPS || t >= GRABS && t < threshGone && lip) {   // in its mouth, down to the waist or further
    let body = 0, legs = 0, kick = 0, out = OUT[0];
    if (t < BEATS) { const s = t - HIT, tired = 1 - 0.75 * part(t, STOPS, BEATS - STOPS); kick = 0.75 * Math.sin(s * 30) * tired; body = mix(-14, 4, part(s, 0, 0.3)); legs = mix(-30, 24, ease(part(s, 0.05, 0.6))); }
    else if (t < DROPS) { const b = SLAMS.filter(s => t >= s + 0.13).length, s = t - (SLAMS[b] - 0.31); legs = swing(s); body = legs * 0.35; kick = 0.12 * Math.sin(t * 23) * (1 - b / 3); }
    else if (t < HELD) { const u = ease(part(t, LIFTS, HELD - LIFTS)); legs = 64 * u; body = 14 * u; }
    else {   // down in three: every time it opens wide they slide in further
      const s = t - HELD; body = 12; legs = 62 + 22 * Math.sin(s * 14) * Math.exp(-s * 6); if (gulps) { const g = t - GULPS[gulps - 1], u = ease(part(g, 0, 0.13)); out = mix(Math.min(2, OUT[gulps - 1]), OUT[gulps], u); body = clip === "attack" && n > 1 ? -8 : 6; legs = mix(62, [30, 12, 0][gulps - 1], u) + 14 * Math.sin(g * 18) * Math.exp(-g * 7); } else if (t > GULPS[0] - 0.07) { out = 2; body = 0; legs = 45; }
    }
    const lx = Math.round(X) + (lip[0] - ax) * k, ly = (lip[1] - ay) * k - Math.round(up), b = body * RAD, x = lx + out * Math.cos(b), y = ly + out * Math.sin(b), open = !!CORNER[key];
    oval(ctx, lx + 14, G - 1, t < BEATS ? 10 : 11);
    const doll = () => { ctx.save(); ctx.beginPath(); if (open) { const c = Math.round(X) + (CORNER[key] - ax) * k; ctx.rect(c, -90, lx + 2 - c, 90 + (LOWER[key] - ay) * k); ctx.rect(lx + 2, -90, 120, 120); } else ctx.rect(lx - 5, -90, 120, 120);
      ctx.clip(); if (open && n > 1) fold(ctx, cell, x - 6 * Math.cos(b), y - 6 * Math.sin(b), b - Q, 0, ["body"]); fold(ctx, cell, x, y, b - Q, legs * RAD - Q, ["legs", "body"], 0, kick); ctx.restore(); };
    if (open) { animal(); doll(); jaw(); } else { doll(); animal(); }
    if (t < HIT + 0.1) { burst(ctx, AT + 2, G - 20, 19, "#face48"); burst(ctx, AT + 2, G - 20, 13, "#fffad2"); }
  } else if (t < GRABS) {   // flat out, and it roars over them
    const s = t - DROPS, wind = roar ? 0.16 : 0, low = clip === "eat" && (n === 11 || n === 2 || n === 1), x = LIES + 5 * ease(part(t, ROARS, HUSH - ROARS));
    const lying = () => { oval(ctx, x, G - 1, 14); flail(ctx, cell, x, G - 5, -Q, roar ? t * 2.2 : 0.4, wind + 0.22); };
    if (low || s < 0.18) { lying(); animal(); } else { animal(); lying(); }
  } else animal();
  // Dirt: the skid, every time they hit the ground, and what the roar blows away.
  for (let j = 0; j < 12; j++) { const from = HIT + 0.04 + j * 0.032, x = REST * (1 - (1 - part(from, HIT, STOPS - HIT)) ** 2); puff(from, x + (j % 2 ? 24 : -26), G - 1, 12 + 2 * j % 9, -5 - j % 3 * 3, 5, 0.45, tint(j)); }
  SLAMS.forEach((s, a) => { const x = LIES + 8; for (let j = 0; j < 10; j++) puff(s + j % 3 * 0.015, x + (j - 4.5) * 4, G - 1 - j * 5 % 5, (j - 4.5) * 5, -5 - j * 7 % 12, 4 + (j * 3 + a) % 4, 0.38, tint(j * 3 % 4)); for (let j = 0; j < 7; j++) clod(s, x, (j - 3) * 19 + a * 5, 46 + (j * 17 + a * 9) % 34, j + a); });
  for (let j = 0; j < 34; j++) puff(ROARS + 0.04 + j * 0.032, LIES - 14 + j * 13 % 44, G - 1 + j % 3, 40 + j * 11 % 26, -3 - j * 5 % 10, 4 + j % 3, 0.5, tint(j));
  ctx.restore();
}
