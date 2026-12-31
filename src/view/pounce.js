// A loose Utahraptor after somebody (sim/hunts.js): it runs them down, leaps and kicks them in the back with both feet, snaps them up by the ankles while they're
// still sliding, shakes them like a terrier with a rat, beats them on the ground on either side of it and trots off with them. A flurry of dust, and there's a shoe left.
// The animal is its own leap, walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when the kick lands, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, oval, boot } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [320, 160, 101, 0.5], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 28.8;   // their ground, the clips' frame (width, feet, scale), how fast they run (px a second), and the animal's px a walk loop
// ---- the timeline: clip, frame, seconds, which way it faces. "trot" is the walk by distance ----
const PLAY = [["leap", 0, 0.05], ["leap", 1, 0.09], ["leap", 2, 0.06], ["leap", 3, 0.08], ["leap", 4, 0.2],
  ["leap", 5, 0.14], ["leap", 6, 0.08], ["leap", 7, 0.1], ["leap", 1, 0.08], ["leap", 0, 0.05], ["trot", 0, 0.26], ["eat", 1, 0.05], ["eat", 2, 0.07],
  ["eat", 4, 0.1], ["eat", 11, 0.05], ["attack", 1, 0.1],
  ["attack", 13, 0.1], ["attack", 1, 0.1], ["attack", 13, 0.1], ["attack", 1, 0.1], ["attack", 13, 0.1], ["attack", 1, 0.12],
  ["attack", 1, 0.09, -1], ["eat", 11, 0.04, -1], ["eat", 4, 0.17, -1], ["eat", 11, 0.05, -1], ["attack", 1, 0.09, -1],
  ["attack", 1, 0.09], ["eat", 11, 0.04], ["eat", 4, 0.24], ["eat", 11, 0.08], ["eat", 13, 0.1],
  ["stand", 0, 0.75], ["trot", 0, 1.5], ["stand", 0, 0.14], ["eat", 12, 0.05], ["eat", 11, 0.05], ["eat", 10, 0.05], ["eat", 4, 0.1],
  ["eat", 6, 0.1], ["eat", 3, 0.1], ["eat", 4, 0.08], ["eat", 6, 0.1], ["eat", 3, 0.1], ["eat", 4, 0.08], ["eat", 6, 0.1], ["eat", 3, 0.12],
  ["eat", 10, 0.1], ["eat", 12, 0.1], ["eat", 13, 0.1], ["stand", 0, 0.9]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const HIT = when(5), OFF = HIT + 0.07, LANDS = when(7), BITE = when(13), YANK = when(14), SHAKE = when(16), OVER = when(22), SLAMS = [when(24), when(29)], BACK = when(25), LIMP = when(32), TROT = when(33), HALT = when(34), EATS = when(38), DONE = when(46);
export const pounceLasts = when(PLAY.length), pounceGone = EATS + 0.3;
// How far it has come: seconds from, to, tiles. The last is as far as there's room (snatch.onward).
export const pounceSteps = [[0, HIT, 4.2], [OFF, LANDS + 0.1, 1.2], [LANDS + 0.1, BITE, 4.6], [TROT, HALT, 7]];
const LEAP = pounceSteps[0][2] * TILE;
const ease = u => u * u * (3 - 2 * u), part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, css = c => `rgb(${c & 255},${c >> 8 & 255},${c >> 16 & 255})`;
const runs = t => pounceSteps.reduce((n, [a, b, by]) => n + by * part(t, a, b - a), 0) * TILE - LEAP;
// The end of its snout in each frame it holds them in: from its feet.
const SNOUT = { stand: [[255, 55]], eat: { 1: [256, 74], 2: [253, 89], 3: [253, 93], 4: [251, 91], 6: [254, 76], 10: [254, 84], 11: [256, 77], 12: [256, 67], 13: [255, 61] }, attack: { 1: [243, 47], 13: [257, 60] } };
// Its mouth line in the ones they hang in: from the corner to the tip. In the walk it goes up and down with the head.
const LIP = { eat: { 4: [234, 87, 249, 98], 10: [236, 79, 255, 85], 11: [237, 73, 256, 79], 12: [239, 65, 257, 70], 13: [238, 59, 256, 63] }, attack: { 1: [226, 44, 244, 48], 13: [240, 58, 258, 62] } };
const WALKS = [55, 54, 54, 53, 52, 53, 54, 54, 55, 55, 54, 53, 52, 53, 53, 54];
// Kicked off its feet: seconds, how far, how high, and which way up they come down (clockwise).
const AT = 53, HOPS = [[0.34, 46, 17, Math.PI * 2.4], [0.2, 24, 7, Math.PI * 4.4], [BITE - OFF - 0.54, 0, 0, Math.PI * 4.5]];
HOPS[2][1] = runs(BITE) + 46 + 14 - AT - 70;   // to where it bites them
function flight(t) {
  let from = OFF, x = AT, ang = 0.5;
  for (const [d, far, high, turn] of HOPS) { const u = Math.min(1, (t - from) / d); if (u < 1) return [x + far * (high ? u : 1 - (1 - u) ** 2), 4 * high * u * (1 - u), ang + (turn - ang) * u]; from += d; x += far; ang = turn; }
  return [x, 0, ang];
}
const rest = ang => 5 + 10 * Math.abs(Math.cos(ang));   // how far their middle is off the ground when they touch it turned this way
// Which way they point from its jaws, held by the ankles: 0 straight up, a quarter turn is flat out in front, half is hanging.
const Q = Math.PI / 2;
function swing(t) {
  if (t < YANK) return Q; if (t < SHAKE) return mix(Q, Q * 2.7, ease(part(t, YANK, SHAKE - YANK)));
  if (t < OVER) { const k = (t - SHAKE) / 0.1; return Q * (2 + 0.7 * Math.cos(k * Math.PI)); }
  if (t < SLAMS[0]) { const u = part(t, OVER, SLAMS[0] - OVER); return Q * (u < 0.6 ? mix(2.7, 3.7, u / 0.6) : mix(3.7, 3, (u - 0.6) / 0.4)); }
  if (t < BACK) return -Q; if (t < SLAMS[1]) return mix(-Q, Q, part(t, BACK, SLAMS[1] - BACK) ** 1.5);
  if (t < when(30)) return Q; if (t < LIMP) return mix(Q, Q * 2.25, ease(part(t, when(30), LIMP - when(30))));
  if (t < TROT) return Q * (2 + 0.25 * Math.cos((t - LIMP) * 7) * Math.exp(-(t - LIMP) * 2.2) + 0.24 * part(t, LIMP + 0.5, 0.25));
  if (t < HALT) return Q * (2.24 + 0.09 * Math.sin((t - TROT) * 11));   // it swings with the trot
  return Q * mix(2.24, 1, ease(part(t, HALT, 0.32)));   // and on forward when it stops, till it's laid out in front
}

export const pounceReady = name => clipFrame(name, "leap", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawPounce(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), i = at(t), X = gone * TILE - LEAP, [, ax, ay, k] = FRAME, way = PLAY[i][3] || 1; let [clip, n] = PLAY[i];
  if (clip === "trot") n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16;
  const f = clipFrame(name, clip === "stand" || clip === "trot" ? "walk" : clip, n, false, FRAME[0]);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LEAP) * z) / z + LEAP, 0);
  for (const [from, hard] of [[HIT, 3], [SLAMS[0], 3], [SLAMS[1], 4]]) { const s = t - from; if (s >= 0 && s < 0.18) ctx.translate(0, Math.round(hard * (1 - s / 0.18)) * (Math.floor(s / 0.04) % 2 ? -1 : 1)); }
  const u = part(t, 0.12, LANDS - 0.12 - 0.07 * part(t, HIT, 0.07)), up = t < 0.12 ? 0 : 4 * 9 * u * (1 - u);
  const animal = () => { if (!f) return; ctx.save(); ctx.translate(Math.round(X), -Math.round(up)); ctx.scale(way, 1); ctx.drawImage(f.im, ...f.src, (f.off[0] - ax) * k, (f.off[1] - ay) * k, f.src[2] * k, f.src[3] * k); ctx.restore(); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); };
  const trots = runs(TROT), room = t > TROT ? (X - trots) / (runs(t) - trots) : 1;   // how much of its trot there was room for
  const tint = j => j % 2 ? "#c6b488" : "#decea4";
  if (t < HIT) {   // still running
    const x = AT - 2 - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7);
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); animal(); ctx.restore(); return;
  }
  for (let j = 0; j < 4; j++) puff(LANDS, runs(LANDS) + 4 + j * 9, G - 2, (j - 1.5) * 8, -4, 4, 0.35, tint(j));
  [OFF + 0.34, OFF + 0.54].forEach((from, a) => { for (let j = 0; j < 4; j++) puff(from, AT + 46 + a * 24, G - 2, -14 + j * 8, -5 - j % 2 * 4, 4.5 - a, 0.4, tint(j)); });
  if (t < BITE) {
    animal();
    if (t < OFF) { burst(ctx, AT - 4, G - 21, 17, "#face48"); burst(ctx, AT - 4, G - 21, 11, "#fffad2"); flail(ctx, cell, AT + 2, G - 17, 0.5, t, 0.9); }
    else { const [x, high, ang] = flight(t); oval(ctx, x, G - 1, 10); flail(ctx, cell, x, G - rest(ang) - high, ang, t * 1.4, high ? 1 : 0.5); }
    ctx.restore(); return;
  }
  SLAMS.forEach((from, a) => { const s = a ? 1 : -1, x = runs(from); for (let j = 0; j < 8; j++) puff(from, x + s * (52 + j * 4), G - 2, s * (j - 3) * 6, -7 - j % 3 * 5, 6, 0.5, tint(j)); });
  if (t < EATS + 0.1) {
    const [sx, sy] = clip === "trot" ? [255, WALKS[n]] : SNOUT[clip][n], a = swing(t), limp = t >= LIMP, [dx, dy] = [Math.sin(a), -Math.cos(a)], down = Math.max(0, dy);
    const lip = clip === "trot" || clip === "stand" ? [236, WALKS[n] - 2, 254, WALKS[n] + 2] : LIP[clip][n], hangs = down > 0.4 && lip, [cx, cy, tx, ty] = lip || [];
    const mx = X + way * ((hangs ? (cx + tx) / 2 + 1 - ax : sx - ax - 2) * k), my = hangs ? ((cy + ty) / 2 - ay) * k : (sy - ay) * k + 1, grip = limp ? 11 : 13, x = mx + grip * dx, y = limp && t < HALT ? my + grip * dy : Math.min(my + grip * dy, G - rest(a) + (limp ? 2 : 0));   // it has them by the shins
    const doll = () => flail(ctx, cell, x, y, a, t * (limp ? 0.55 : 1.8), limp ? 0.22 : 0.75, limp ? 0 : 0.15);
    oval(ctx, x, G - 1, 9 + 5 * Math.abs(dx));
    if (!hangs) { doll(); animal(); }   // flung out: one foot's behind its snout, the other's loose
    else {   // hanging: their feet are in its mouth, and their legs come out over its lower jaw
      animal(); ctx.save(); ctx.beginPath();
      const to = (x, y) => ctx.lineTo(X + way * (x - ax) * k, (y - ay) * k); to(cx - 90, cy + 7); to(cx, cy + 7); for (let u = cx; u < tx; u += 2) { const v = 2 * Math.round((cy + (ty - cy) * (u - cx) / (tx - cx)) / 2); to(u, v); to(u + 2, v); } const end = tx + (a > Q * 2 ? 2 : 90); to(end, ty); to(end, ty + 160); to(cx - 90, ty + 160);
      ctx.clip(); doll(); ctx.restore();
    }
  } else animal();
  for (let j = 0; j < 9; j++) { const from = TROT + 0.1 + j * 0.15; if (room > 0.2) puff(from, trots + (runs(from) - trots) * room + 34, G - 1, -9, -4 - j % 2 * 2, 3, 0.4, tint(j)); }
  // Down to it: dust, scraps, and a shoe.
  const E = X + 50;
  for (let j = 0; j < 26; j++) { const from = EATS - 0.05 + j * 0.03; puff(from, E - 12 + j * 7 % 27, G - 3 - j * 5 % 12, (j % 5 - 2) * 5, -5, 9 + j % 3 * 2, 0.42, ["#decea4", "#c6b488", "#efe3c4"][j % 3]); }
  const bits = [css(cell[20 * PEOPLE.w + 12]), css(cell[29 * PEOPLE.w + 10])];
  for (let j = 0; j < 12; j++) { const s = t - EATS - 0.1 - j * 0.05; if (s < 0) continue; const y = G - 12 - (60 + 13 * (j * 7 % 5)) * s + 190 * s * s; if (y > G - 1) continue; ctx.fillStyle = bits[j % 2]; ctx.fillRect(Math.round(E + (j * 5 % 12 - 5) * 9 * s), Math.round(y), 2, 2); }
  const s = t - DONE + 0.3; if (s >= 0) {
    const land = 0.5, v = Math.min(1, s / land), w = part(s, land, 0.2), x = E + 26 * v + 6 * w, high = v < 1 ? 8 * (1 - v) + 80 * v * (1 - v) : 12 * w * (1 - w);
    ctx.globalAlpha = part(pounceLasts - t, 0, 0.3); oval(ctx, x, G - 1, 4); boot(ctx, cell, x, G - 1 - high, v < 1 ? v * 12.57 : 0); ctx.globalAlpha = 1;
  }
  ctx.restore();
}
