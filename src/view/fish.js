// A loose Spinosaurus after somebody (sim/hunts.js): it runs them down, hooks them flat with its claws like a bear at a salmon run and skids along on top of them. It picks
// them up crosswise, and they flop like a fish till they've no flop left. Then, as crocodiles and herons do, it flips them round head first and swallows them in three.
// The animal is its own walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when its claws land, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, fold, oval } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [256, 112, 100], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 84, AT = 82;   // their ground, the clips' frame (width, height, feet), how fast they run (px a second), the animal's px a loop flat out, and where they are when its claws land
// ---- the timeline: clip, frame, seconds. "run" is the walk, by distance ----
const GULP = [["attack", 1, 0.05], ["attack", 2, 0.08], ["attack", 3, 0.13], ["attack", 2, 0.05], ["attack", 1, 0.2]];
const PLAY = [["run", 0, 0.44], ["attack", 2, 0.05], ["attack", 3, 0.05], ["attack", 6, 0.1], ["attack", 8, 0.42], ["attack", 9, 0.62], ["attack", 12, 0.1], ["attack", 13, 0.3],
  ["eat", 3, 0.12], ["eat", 7, 0.2], ["eat", 8, 0.16], ["eat", 13, 0.07], ["eat", 14, 0.07], ["eat", 15, 0.07], ["stand", 0, 1.7], ["eat", 15, 0.09], ["eat", 14, 0.13], ["attack", 1, 0.05], ["attack", 2, 0.05], ["attack", 3, 0.1], ["attack", 4, 0.3], ["attack", 6, 0.12],
  ["attack", 2, 0.05], ["attack", 1, 0.45], ...GULP, ...GULP, ...GULP, ["stand", 0, 0.5], ["eat", 2, 0.12], ["stand", 0, 0.08], ["eat", 2, 0.12], ["stand", 0, 0.6]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const HIT = when(4), STOPS = when(5), FREES = when(6), BITES = when(10), HIGH = when(14), DIPS = when(15), FLIPS = when(19), LANDS = when(21), SHUT = when(23), GULPS = [25, 30, 35].map(when);
export const fishLasts = when(PLAY.length), fishGone = GULPS[2] + 0.21;
// How far it has come: seconds from, to, tiles, and whether that slows to a halt.
export const fishSteps = [[0, HIT, 4.8], [HIT, STOPS, 1.5, true]];
const LUNGE = fishSteps[0][2] * TILE, Q = Math.PI / 2;
const part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
// The middle of its bite in each frame, where it holds them crosswise.
const GRIP = { eat8: [216, 87], eat13: [217, 84], eat14: [216, 79], eat15: [214, 74], stand0: [213, 57], attack1: [208, 56], attack2: [198, 53], attack3: [190, 46] };
// The tip of its snout with its mouth shut; and open: the hinge, and the tips of both jaws. They show between those and past them, and nowhere else.
const TIP = { stand0: [224, 59], attack1: [220, 57] };
const JAWS = { attack2: [[178, 45], [210, 47], [202, 62]], attack3: [[166, 38], [200, 44], [192, 57]], attack4: [[161, 37], [194, 47], [185, 54]], attack6: [[172, 42], [205, 42], [192, 63]] };
const OUT = [3, -9, -20, -48];   // how far past the tip of its snout their hips are once it has them lengthwise, and after each gulp

export const fishReady = name => clipFrame(name, "walk", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawFish(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), X = gone * TILE - LUNGE, [W, , ay] = FRAME, ax = W / 2; let [clip, n] = PLAY[at(t)]; const key = clip + n;
  if (clip === "run") { clip = "walk"; n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16; } else if (clip === "stand") { clip = "attack"; n = 0; }
  const f = clipFrame(name, clip, n, false, W), x0 = Math.round(X) - ax, s = t - HIT;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LUNGE) * z) / z + LUNGE, 0);
  if (s >= 0 && s < 0.22) ctx.translate(0, Math.round(5 * (1 - s / 0.22)) * (Math.floor(s / 0.04) % 2 ? -1 : 1));
  const up = t < HIT - 0.2 ? 2 * Math.abs(Math.sin(X / STRIDE * Math.PI * 2)) : t < HIT ? 6 * Math.sin(Math.PI * part(t, HIT - 0.2, 0.2)) : 0;
  const animal = () => { if (f) ctx.drawImage(f.im, ...f.src, x0 + f.off[0], f.off[1] - ay - Math.round(up), f.src[2], f.src[3]); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); }, tint = j => j % 2 ? "#c6b488" : "#decea4";
  const clod = (from, x, dx, high, j) => { const s = t - from; if (s < 0) return; const y = G - 2 - high * s + 210 * s * s; if (y > G) return; ctx.fillStyle = ["#6b4a2c", "#8a6238", "#54381f"][j % 3]; const w = j % 4 ? 2 : 3; ctx.fillRect(Math.round(x + dx * s), Math.round(y), w, w); };
  const slid = from => fishSteps[1][2] * TILE * (1 - (1 - part(from, HIT, STOPS - HIT)) ** 2);
  if (t < HIT) {   // still running
    const x = AT - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7);
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); animal();
    for (let j = 0; j < 9; j++) { const from = j * 0.06; puff(from, from / HIT * LUNGE - LUNGE - 14, G - 1, -12, -6 - j % 3 * 2, 5, 0.4, tint(j)); }
    ctx.restore(); return;
  }
  const mouth = ([x, y]) => [x0 + x, y - ay];
  if (t < BITES) {   // flat under its claws, arms and legs going; it lets go of them, and they get about a yard
    const u = part(s, 0, 0.09), v = part(t, FREES + 0.05, BITES - FREES - 0.2), x = X + AT - 8 * u + 19 * (v + 0.05 * Math.sin(v * 18.8)), kick = s < STOPS - HIT ? 0.55 : 0.55 + 0.2 * Math.sin(t * 9);
    oval(ctx, x, G - 1, 8 + 7 * u); flail(ctx, cell, x, G - mix(14, 5, u), Q * u, t * 1.5, kick * 0.7);
    if (s < 0.1) { burst(ctx, AT - 2, G - 12, 24, "#face48"); burst(ctx, AT - 2, G - 12, 17, "#fffad2"); }
    animal();
  } else if (t < FLIPS) {   // crosswise, head over its snout and legs under it, bending to and fro like a fish; then they go limp, and hang
    const [gx, gy] = mouth(GRIP[key]), h = t - HIGH, lie = Q * (1 - ease(part(t, BITES + 0.16, HIGH - BITES - 0.16))), tired = h < 0 ? 0.5 : 1 - ease(part(h, 0.85, 0.45)), bend = h < 0 ? 0.2 : tired * Math.sin(h * 25) * 0.72, limp = ease(part(h, 1.05, 0.35));
    const whip = t > DIPS ? 0.5 * part(t, DIPS, 0.2) : 0, top = lie + bend * 0.9 + 2.5 * limp + 0.12 * limp * Math.sin(h * 9) - whip, legs = lie - bend + 0.1 * Math.sin(h * 8) * limp + whip;
    oval(ctx, gx, G - 1, 9); fold(ctx, cell, gx, gy + 1 + 9 * lie / Q, top, legs, ["legs", "top"], top + tired * Math.sin(h * 25 + 1) * 1.1, 0.2 * tired); animal();
  } else if (t < SHUT) {   // let go of, round once, and in head first
    const u = part(t, FLIPS, LANDS - FLIPS), jaws = JAWS[key], [hx, hy] = mouth([206, 50]), ang = mix(2.2, Q * 3 + 0.15, u);
    if (u < 1) { const x = mix(hx - 2, hx + 9, u) - 4 * Math.sin(Math.PI * u), y = hy - 4 * 27 * u * (1 - u); oval(ctx, x, G - 1, 9 - 3 * Math.sin(Math.PI * u)); animal(); flail(ctx, cell, x, y, ang, t, 0.45); }
    else { const v = part(t, LANDS, 0.1), x = mix(hx + 9, hx - 6, v), y = hy + 3 * v; oval(ctx, x, G - 1, 9); between(ctx, jaws && jaws.map(mouth), () => flail(ctx, cell, x, y, ang, t, 0.35)); animal(); }
  } else if (t < fishGone) {   // down in three: every time it opens they slide in further, legs going like a tail
    const g = GULPS.filter(g => t >= g).length, u = g ? ease(part(t, GULPS[g - 1], 0.21)) : 1, out = mix(OUT[Math.max(0, g - 1)], OUT[g], u), jaws = JAWS[key], [lx, ly] = mouth(jaws ? [(jaws[1][0] + jaws[2][0]) / 2, (jaws[1][1] + jaws[2][1]) / 2] : TIP[key]);
    const since = t - (g ? GULPS[g - 1] + 0.21 : SHUT), wag = 0.45 * Math.sin(t * 24) * Math.max(0.25, 1 - Math.max(0, since) * 2), slope = jaws ? Math.atan2(ly - mouth(jaws[0])[1], lx - mouth(jaws[0])[0]) : 0.1, x = lx + out * Math.cos(slope), y = ly + out * Math.sin(slope);
    oval(ctx, lx + out / 2, G - 1, 8);
    const doll = which => fold(ctx, cell, x, y, slope - Q, slope - Q + wag, which, slope - Q);
    if (jaws) between(ctx, jaws.map(mouth), () => doll(["top", "legs"])); else { ctx.save(); ctx.beginPath(); ctx.rect(lx - 4, -120, 80, 130); ctx.clip(); doll(["body", "legs"]); ctx.restore(); }
    animal();
  } else animal();
  // Dirt: under its claws, along the skid, and where they come up off the ground.
  for (let j = 0; j < 14; j++) puff(HIT + j % 3 * 0.015, AT - 8 + (j - 6.5) * 4, G - 1 - j * 5 % 4, (j - 6.5) * 7, -4 - j * 7 % 13, 5 + j * 3 % 4, 0.48, tint(j * 3 % 4));
  for (let j = 0; j < 12; j++) clod(HIT, AT - 4, (j - 4) * 16, 50 + j * 17 % 46, j);
  for (let j = 0; j < 13; j++) { const from = HIT + 0.03 + j * 0.03; puff(from, slid(from) + (j % 3 ? AT + 26 : 4), G - 1, 14 + j * 5 % 9, -6 - j % 3 * 3, 6, 0.45, tint(j)); }
  for (let j = 0; j < 6; j++) puff(BITES + j * 0.02, slid(STOPS) + AT - 8 + j * 6, G - 1, (j - 2.5) * 5, -5, 4, 0.4, tint(j));
  ctx.restore();
}
// What's drawn shows only between its open jaws and out past the tips of them.
function between(q, jaws, draw) {
  if (!jaws) { draw(); return; }
  const [[hx, hy], [ux, uy], [lx, ly]] = jaws; q.save(); q.beginPath(); q.moveTo(hx, hy); q.lineTo(ux, uy); q.lineTo(ux, uy - 60); q.lineTo(ux + 90, uy - 60); q.lineTo(lx + 100, ly + 60); q.lineTo(lx, ly + 60); q.lineTo(lx, ly); q.closePath(); q.clip(); draw(); q.restore();
}
