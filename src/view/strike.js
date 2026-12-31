// A loose Kelenken after somebody (sim/hunts.js): it runs them down, leaps, and brings its beak down on their head like a pick, all the way to the ground. One blow is
// all it takes. Then a flurry of dust, and there's a shoe left.
// The animal is its own walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when it lands, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, oval, boot } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [320, 112, 101, 0.5], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 52, AT = 34;   // their ground, the clips' frame (width, height, feet, scale), how fast they run (px a second), the animal's px a loop flat out, and where they are when it lands
// ---- the timeline: clip, frame, seconds. "run" is the walk, by distance ----
const BITES = [["eat", 3, 0.1], ["eat", 4, 0.12], ["eat", 6, 0.09]];
const PLAY = [["run", 0, 0.2], ["attack", 2, 0.07], ["attack", 3, 0.15], ["attack", 10, 0.04], ["attack", 8, 0.04], ["eat", 4, 0.55], ["eat", 9, 0.08], ["walk", 0, 0.4],
  ["eat", 1, 0.06], ["eat", 2, 0.06], ...BITES, ...BITES, ...BITES, ["eat", 8, 0.1], ["eat", 9, 0.1], ["eat", 11, 0.12], ["walk", 0, 1]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const LEAPS = when(1), HIT = when(3), DOWN = when(5), EATS = when(10), DONE = when(20);
export const strikeLasts = when(PLAY.length), strikeGone = EATS + 0.3;
// How far it has come: seconds from, to, tiles.
export const strikeSteps = [[0, HIT, 3.4]];
const LUNGE = strikeSteps[0][2] * TILE, Q = Math.PI / 2;
const part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, css = c => `rgb(${c & 255},${c >> 8 & 255},${c >> 16 & 255})`;
const RAISED = [11, -39], TIP = [30, 1], LIES = 44;   // the tip of its beak drawn back and in the ground, and where the middle of them ends up, head toward it

export const strikeReady = name => clipFrame(name, "walk", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawStrike(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), X = gone * TILE - LUNGE, [W, , ay, k] = FRAME, ax = W / 2; let [clip, n] = PLAY[at(t)];
  if (clip === "run") { clip = "walk"; n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16; }
  const f = clipFrame(name, clip, n, false, W), s = t - DOWN;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LUNGE) * z) / z + LUNGE, 0);
  if (s >= 0 && s < 0.24) ctx.translate(0, Math.round(6 * (1 - s / 0.24)) * (Math.floor(s / 0.04) % 2 ? -1 : 1));
  const leap = part(t, LEAPS, HIT - LEAPS), up = t < LEAPS ? 1.5 * Math.abs(Math.sin(X / STRIDE * Math.PI * 2)) : 4 * 15 * leap * (1 - leap);
  const animal = () => { if (f) ctx.drawImage(f.im, ...f.src, Math.round(X) + (f.off[0] - ax) * k, (f.off[1] - ay) * k - Math.round(up), f.src[2] * k, f.src[3] * k); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); }, tint = j => j % 2 ? "#c6b488" : "#decea4";
  const clod = (from, x, dx, high, j) => { const s = t - from; if (s < 0) return; const y = G - 2 - high * s + 210 * s * s; if (y > G) return; ctx.fillStyle = ["#6b4a2c", "#8a6238", "#54381f"][j % 3]; const w = j % 4 ? 2 : 3; ctx.fillRect(Math.round(x + dx * s), Math.round(y), w, w); };
  if (t < HIT) {   // still running
    const x = AT - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7);
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); animal();
    for (let j = 0; j < 7; j++) { const from = j * 0.04; puff(from, from / HIT * LUNGE - LUNGE - 12, G - 1, -10, -5 - j % 3 * 2, 3.5, 0.35, tint(j)); }
    ctx.restore(); return;
  }
  if (t < EATS + 0.2) {   // their head goes down with the beak, their feet fly out from under them, and that's that
    const u = part(t, HIT, DOWN - HIT), v = part(s, 0, 0.14), w = part(s, 0.14, 0.16), high = 9 * (1 - (1 - v) ** 2) * (1 - w * w), x = mix(AT, LIES, u), ang = -Q * u - 0.55 * Math.sin(Math.PI * part(s, 0, 0.3));
    oval(ctx, x, G - 1, 8 + 6 * u); flail(ctx, cell, x, G - mix(13, 5, u) - high * 0.5, ang, t * 1.6, s < 0.3 ? 0.7 : 0.16 + 0.3 * (1 - part(s, 0.3, 0.2)));
  }
  if (s < 0.12) {   // the bang and the streak its beak leaves, both behind it
    if (s >= 0) { burst(ctx, TIP[0] + 3, G - 4, 23, "#face48"); burst(ctx, TIP[0] + 3, G - 4, 16, "#fffad2"); }
    const to = part(t, HIT, DOWN - HIT); for (let j = Math.round(Math.max(0, s) / 0.12 * 48); j <= 48 * Math.max(0.5, to); j++) { const u = j / 48, c = 1 - u; disc(ctx, c * c * RAISED[0] + 2 * c * u * 50 + u * u * TIP[0], c * c * RAISED[1] + 2 * c * u * -46 + u * u * TIP[1], 0.8 + 3 * u, u > 0.55 ? "#fffad2" : "#f1dfb4"); }
  }
  animal();
  for (let j = 0; j < 8; j++) puff(HIT + j * 0.012, j % 2 ? 9 : -13, G - 1, (j % 2 ? 9 : -9) - j, -4 - j % 3 * 3, 4, 0.4, tint(j));   // landing
  for (let j = 0; j < 14; j++) puff(DOWN + j % 3 * 0.015, TIP[0] + 4 + (j - 6.5) * 3, G - 1 - j * 5 % 4, (j - 6.5) * 7, -4 - j * 7 % 13, 4 + j * 3 % 4, 0.48, tint(j * 3 % 4));
  for (let j = 0; j < 13; j++) clod(DOWN, TIP[0] + 3, (j - 6) * 15, 50 + j * 17 % 46, j);
  // Down to it: dust, scraps, and a shoe.
  for (let j = 0; j < 32; j++) { const from = EATS - 0.05 + j * 0.03; puff(from, LIES - 15 + j * 7 % 31, G - 3 - j * 5 % 13, (j % 5 - 2) * 5, -5, 10 + j % 3 * 2, 0.42, ["#decea4", "#c6b488", "#efe3c4"][j % 3]); }
  const bits = [css(cell[20 * PEOPLE.w + 12]), css(cell[29 * PEOPLE.w + 10])];
  for (let j = 0; j < 14; j++) { const s = t - EATS - 0.1 - j * 0.055; if (s < 0) continue; const y = G - 12 - (60 + 13 * (j * 7 % 5)) * s + 190 * s * s; if (y > G - 1) continue; ctx.fillStyle = bits[j % 2]; ctx.fillRect(Math.round(LIES + (j * 5 % 12 - 5) * 9 * s), Math.round(y), 2, 2); }
  const b = t - DONE + 0.2; if (b >= 0) {
    const v = Math.min(1, b / 0.5), w = part(b, 0.5, 0.2), x = LIES + 20 * v + 6 * w, high = v < 1 ? 8 * (1 - v) + 80 * v * (1 - v) : 12 * w * (1 - w);
    ctx.globalAlpha = part(strikeLasts - t, 0, 0.3); oval(ctx, x, G - 1, 4); boot(ctx, cell, x, G - 1 - high, v < 1 ? v * 12.57 : 0); ctx.globalAlpha = 1;
  }
  ctx.restore();
}
