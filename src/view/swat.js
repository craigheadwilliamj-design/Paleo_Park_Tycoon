// An Ankylosaurus that's had enough of someone (sim/hunts.js, a species with a temper): nose to nose, a long look, then it spins round, its
// club coiled all the way to the front, holds it there like a batter, and lets go. They go off sideways, low and flat, bounce twice, skid, and lie there.
// The animal is its own attack clip. The person is the rag doll of view/snatch.js. Everything is in park pixels from the animal's feet, facing east with
// the person in front of it; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, oval } from "./snatch.js";
import { clipFrame } from "./art.js";

const STANDS = 64, G = 3, FRAME = [320, 160, 101, 0.5];   // where they stand, their ground, and the clip's frame: width, feet, scale
// ---- the timeline: clip, frame, seconds. It faces them for the first FACES of these, and has its back to them after that ----
const FACES = 5, PLAY = [["attack", 0, 0.8], ["attack", 2, 0.1], ["attack", 3, 0.12], ["attack", 4, 0.07], ["attack", 5, 0.09], ["attack", 5, 0.09], ["attack", 6, 0.08], ["attack", 7, 0.85],
  ["attack", 8, 0.05], ["attack", 9, 0.05], ["attack", 10, 0.04], ["attack", 11, 0.16], ["attack", 3, 0.34], ["attack", 2, 0.12], ["attack", 1, 0.12], ["attack", 0, 1.35],
  ["eat", 1, 0.14], ["eat", 2, 0.2], ["eat", 1, 0.12], ["attack", 0, 0.7]];   // and a nod: that's that
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), TURN = when(FACES), HELD = when(7), LETS_GO = when(8), HIT = when(11), OFF = HIT + 0.12;
export const swatLasts = when(PLAY.length), swatHits = HIT;
const frameAt = t => { for (const [c, n, d] of PLAY) { if (t < d - 1e-9) return [c, n]; t -= d; } return ["attack", 0]; };
// Off sideways, low over the ground, in hops: seconds, how far, how high, and which way up they come down (clockwise). The last one's a skid.
const HOPS = [[0.52, 100, 24, Math.PI * 3 + 0.3], [0.27, 32, 9, Math.PI * 4 + 0.5], [0.16, 14, 3, Math.PI * 4.5], [0.4, 20, 0, Math.PI * 4.5]];
const LANDS = HOPS.map((h, i) => HOPS.slice(0, i + 1).reduce((n, p) => n + p[0], OFF)), STILL = LANDS[3];
// Where they are at t: along the ground, how far up off it, and turned how far.
function flight(t) {
  let from = OFF, x = STANDS + 6, ang = 0.5;
  for (const [d, far, high, turn] of HOPS) {
    const u = Math.min(1, (t - from) / d); if (u < 1) return [x + far * (high ? u : 1 - (1 - u) ** 2), 4 * high * u * (1 - u), ang + (turn - ang) * u];
    from += d; x += far; ang = turn;
  }
  return [x, 0, ang];
}
const middle = ang => 5 + 10 * Math.abs(Math.cos(ang));   // how far their middle is off the ground when they touch it turned this way

export function disc(q, x, y, r, color) { q.fillStyle = color; for (let v = -Math.ceil(r); v <= r; v++) { const h = Math.sqrt(Math.max(0, r * r - v * v)); if (h > 0) q.fillRect(Math.round(x - h), Math.round(y + v), Math.max(1, Math.round(2 * h)), 1); } }
export function burst(q, x, y, r, color) {   // a comic book star: eight points, every other one short
  q.fillStyle = color;
  for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
    const a = Math.atan2(v, u) + 0.2, k = Math.abs(((a / Math.PI * 4) % 1 + 1) % 1 - 0.5) * 2; if (Math.hypot(u, v) <= r * (0.42 + 0.58 * k ** 1.6)) q.fillRect(Math.round(x + u), Math.round(y + v), 1, 1);
  }
}
export function stars(q, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + i * 2.1, u = Math.round(x + 9 * Math.cos(a)), v = Math.round(y + 3 * Math.sin(a));
    q.fillStyle = "#face48"; q.fillRect(u - 1, v, 3, 1); q.fillRect(u, v - 1, 1, 3); q.fillStyle = "#fffad2"; q.fillRect(u, v, 1, 1);
  }
}

export const swatReady = name => clipFrame(name, "attack", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes.
export function drawSwat(ctx, name, t, im, people, posed, row, fx, fy, z, east) {
  const cell = cellOf(people, row), since = t - HIT, [clip, n] = frameAt(t), f = clipFrame(name, clip, n, false, FRAME[0]), [, ax, ay, k] = FRAME;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z);
  if (since >= 0 && since < 0.2) ctx.translate(0, Math.round(3 * (1 - since / 0.2)) * (Math.floor(since / 0.04) % 2 ? -1 : 1));
  const animal = () => { const shake = t > HELD + 0.2 && t < LETS_GO ? (Math.floor(t * 22) % 2 ? 0.5 : 0) : 0; if (!f) return;
    const hop = Math.abs(t - TURN) < 0.13 ? Math.round(5 * (1 - ((t - TURN) / 0.13) ** 2)) : 0;   // it hops round
    ctx.save(); if (t >= TURN) ctx.scale(-1, 1); ctx.drawImage(f.im, ...f.src, (f.off[0] - ax) * k + shake, (f.off[1] - ay) * k - hop, f.src[2] * k, f.src[3] * k); ctx.restore();
    const land = (t - TURN - 0.13) / 0.35; if (land >= 0 && land < 1) for (const [x, s] of [[-34, -1], [-16, -1], [18, 1], [34, 1]]) disc(ctx, x + s * 9 * land, G - 3 - 4 * land, 3.6 * (1 - land), "#dcd4be"); };
  if (t < OFF) {
    animal(); oval(ctx, STANDS, G - 1, 7);
    if (since < 0) {   // hands up; then its back is turned, and maybe that's the end of it; then not
      const up = t < TURN + 0.3 || t > LETS_GO - 0.3, pic = up && posed || people, shake = up ? Math.round(Math.sin(t * 40)) : 0;
      ctx.drawImage(pic, (pic === posed ? PEOPLE.cheer : PEOPLE.front) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, STANDS - 12 + shake, G - 33, PEOPLE.w, PEOPLE.h);
    } else {   // folded round the club for a moment
      burst(ctx, STANDS - 5, G - 14, 19, "#face48"); burst(ctx, STANDS - 5, G - 14, 13, "#fffad2");
      ctx.save(); ctx.translate(STANDS + 3, G - 15); ctx.scale(0.72, 1.08); flail(ctx, cell, 0, 0, 0.5, 0.2, 0.9); ctx.restore();
    }
  } else {
    animal();
    for (let i = 0; i < 6; i++) {   // the air they leave behind
      const at = OFF + 0.02 + i * 0.065, age = (t - at) / 0.4; if (age < 0 || age >= 1) continue;
      const [x, up, ang] = flight(at); disc(ctx, x, G - middle(ang) - up, 3.6 * (1 - age), i % 2 ? "#f4efe0" : "#dcd4be");
    }
    const [x, up, ang] = flight(t), lying = t - STILL, kick = lying < 0 ? 1 - 0.7 * Math.max(0, (t - LANDS[1]) / (STILL - LANDS[1])) : lying > 0.6 && lying < 1 ? 0.5 * Math.max(0, Math.sin((lying - 0.6) * 26)) : 0;
    ctx.globalAlpha = Math.min(1, Math.max(0, (swatLasts - t) / 0.4));
    oval(ctx, x, G - 1, lying < 0 && up > 3 ? 7 : 12); flail(ctx, cell, Math.round(x), G - middle(ang) - up, ang, t, kick); ctx.globalAlpha = 1;
    LANDS.slice(0, 3).forEach((at, i) => {   // dust where they come down
      const u = (t - at) / 0.45, [x] = flight(at); if (u < 0 || u >= 1) return;
      for (let k = 0; k < 6; k++) { const side = k % 2 ? 1 : -1; disc(ctx, x + side * (5 + k * 2 + 13 * (1 - (1 - u) ** 2)), G - 2 - (k % 3) * 3 * u, [4.6, 3.4, 2.4][i] * (1 - u), k % 3 ? "#decea4" : "#c6b488"); }
    });
    for (let i = 0; i < 5; i++) { const at = LANDS[2] + i * 0.06, u = (t - at) / 0.4; if (u >= 0 && u < 1) disc(ctx, flight(at)[0] - 12, G - 2 - 5 * u, 3 * (1 - u), i % 2 ? "#decea4" : "#c6b488"); }   // and along the skid
    if (lying > 0 && lying < 1.4) stars(ctx, x + 13, G - 14, t);
  }
  ctx.restore();
}
