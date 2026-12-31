// A loose Hyaenodon after somebody (sim/hunts.js): it runs them down with its head low and gets them by the ankle, and they go flat on their face. It drags them
// backward in three pulls while they claw at the ground, jerks them about till they're limp, throws them down, clamps its jaws on their head and swallows them in three.
// The animal is its own charge, walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when it bites, facing east; facing west is the whole scene mirrored.
import { PEOPLE, cellOf, flail, fold, oval } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, FRAME = [320, 112, 101, 0.5], TILE = 16, FLEES = SPEED.guest * CROWD.run * 2 * TILE, STRIDE = 46, AT = 44;   // their ground, the clips' frame (width, height, feet, scale), how fast they run (px a second), the animal's px a loop flat out, and where they are when it bites
// ---- the timeline: clip, frame, seconds. "charge" goes by distance, backward too ----
const PULL = [["charge", 0, 0.34], ["charge", 0, 0.16]], GULP = [["attack", 2, 0.07], ["attack", 3, 0.13], ["attack", 2, 0.05], ["attack", 1, 0.17]];
const PLAY = [["charge", 0, 0.42], ["charge", 0, 0.36], ["charge", 0, 0.3], ...PULL, ...PULL, ...PULL,
  ["attack", 11, 0.07], ["attack", 7, 0.06], ["attack", 6, 0.12], ["attack", 11, 0.13], ["attack", 7, 0.05], ["attack", 6, 0.12], ["attack", 11, 0.13], ["attack", 7, 0.05], ["attack", 6, 0.12],
  ["attack", 7, 0.12], ["walk", 0, 0.42], ["attack", 1, 0.08], ["attack", 2, 0.08], ["attack", 3, 0.2], ["attack", 4, 0.2], ["attack", 5, 0.13], ["eat", 2, 0.06],
  ["eat", 3, 0.3], ["eat", 5, 0.1], ["eat", 3, 0.28], ["eat", 5, 0.09], ["eat", 4, 0.3], ["eat", 11, 0.1], ["eat", 12, 0.08], ["walk", 0, 0.3], ["attack", 1, 0.1], ...GULP, ...GULP, ...GULP, ["attack", 12, 0.3], ["walk", 0, 0.8]];
const when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0), at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return i; };
const HIT = when(1), STOPS = when(2), PULLS = [3, 5, 7].map(when), SHAKES = when(9), THROWS = when(18), LEAPS = when(24), BITE = when(26), CRUNCH = [26, 28, 30].map(when), LIFTS = when(31), HELD = when(33), GULPS = [36, 40, 44].map(when), DONE = when(PLAY.length);
export const dragLasts = DONE, dragGone = GULPS[2] + 0.13;
// How far it has come: seconds from, to, tiles, and whether that slows to a halt.
export const dragSteps = [[0, HIT, 3.4], [HIT, STOPS, 1.2, true], ...PULLS.map(p => [p, p + PULL[0][2], -0.8, true]), [LEAPS, BITE, 1.6]];
const LUNGE = dragSteps[0][2] * TILE, Q = Math.PI / 2, RAD = Math.PI / 180;
const part = (t, from, d) => Math.min(1, Math.max(0, (t - from) / d)), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
const runs = t => dragSteps.reduce((n, [a, b, by, stops]) => { const u = part(t, a, b - a); return n + by * (stops ? 1 - (1 - u) ** 2 : u); }, 0) * TILE - LUNGE;
// The front of its mouth in each frame, where they come out of it.
const LIPS = { attack6: [244, 71], attack7: [235, 73], attack11: [236, 78], eat3: [238, 97], eat4: [236, 97], eat5: [236, 95], eat11: [236, 88], eat12: [236, 82], walk0: [236, 74], attack1: [225, 62], attack2: [204, 45], attack3: [196, 41] }, LOW = [236, 88];
// With its mouth open they're in between its jaws: the corner of the mouth, which nothing of them shows behind, and how low they may show before they're out past the lip.
const CORNER = { attack2: 192, attack3: 184 }, LOWER = { attack2: 55, attack3: 52 };
const OUT = [9, 1, -7, -40];   // how far their waist is past the lip, at first and after each gulp
// The way they swing by the ankle as it jerks its head: degrees below straight ahead.
const SWING = [[0, 24], [0.1, -20], [0.22, -52], [0.33, 18], [0.38, 26], [0.45, -24], [0.55, -56], [0.68, 18], [0.72, 26], [0.8, -26], [0.86, -46]];
const swing = s => { const i = SWING.findIndex(([at]) => at > s); if (i === 0) return SWING[0][1]; if (i < 0) return SWING.at(-1)[1]; const [a, u] = SWING[i - 1], [b, v] = SWING[i]; return mix(u, v, ease((s - a) / (b - a))); };
const ENDS = runs(BITE), LIES = ENDS + 49;   // where it stands from the last bite on, and where the middle of them comes down, head toward it

// A frame with the inside of its mouth cut out, made once: it goes over them, so its teeth and lips are in front. The eye is as black, but small.
const jaws = new Map();
function mouthless(key, f) {
  if (jaws.has(key)) return jaws.get(key);
  const [, , w, h] = f.src, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  const pic = q.getImageData(0, 0, w, h), px = pic.data, seen = new Uint8Array(w * h), inside = i => px[i * 4 + 3] && (px[i * 4] < 20 || px[i * 4] === 74 && px[i * 4 + 1] === 30);
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !inside(i)) continue;
    const all = [i]; seen[i] = 1; for (const j of all) for (const k of [j - 1, j + 1, j - w, j + w]) if (k >= 0 && k < w * h && !seen[k] && inside(k)) { seen[k] = 1; all.push(k); }
    if (all.length > 14) for (const j of all) px[j * 4 + 3] = 0;
  }
  q.putImageData(pic, 0, 0); jaws.set(key, c); return c;
}

export const dragReady = name => clipFrame(name, "charge", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles, less again as it backs up).
export function drawDrag(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), X = gone * TILE - LUNGE, [W, , ay, k] = FRAME, ax = W / 2; let [clip, n] = PLAY[at(t)];
  if (clip === "charge") n = (Math.floor(X / STRIDE * 16) % 16 + 16) % 16;
  const f = clipFrame(name, clip, n, false, W), key = clip + n;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round((X + LUNGE) * z) / z + LUNGE, 0);
  for (const [from, hard] of [[HIT + 0.17, 3], [CRUNCH[0], 4], [CRUNCH[1], 3], [CRUNCH[2], 3]]) { const s = t - from; if (s >= 0 && s < 0.18) ctx.translate(0, Math.round(hard * (1 - s / 0.18)) * (Math.floor(s / 0.04) % 2 ? -1 : 1)); }
  const leap = part(t, LEAPS, BITE - LEAPS), up = t < HIT ? 1.5 * Math.abs(Math.sin(X / STRIDE * Math.PI * 2)) : 4 * 6 * leap * (1 - leap);
  const put = (im, src) => ctx.drawImage(im, ...src, Math.round(X) + (f.off[0] - ax) * k, (f.off[1] - ay) * k - Math.round(up), f.src[2] * k, f.src[3] * k), animal = () => { if (f) put(f.im, f.src); }, jaw = () => { if (f) put(mouthless(key, f), [0, 0, f.src[2], f.src[3]]); };
  const puff = (from, x, y, dx, dy, r, d = 0.45, color = "#decea4") => { const v = (t - from) / d; if (v >= 0 && v < 1) disc(ctx, x + dx * (1 - (1 - v) ** 2), y + dy * v, r * (1 - v) * Math.min(1, 0.4 + v * 4), color); }, tint = j => j % 2 ? "#c6b488" : "#decea4";
  const clod = (from, x, dx, high, j) => { const s = t - from; if (s < 0) return; const y = G - 2 - high * s + 210 * s * s; if (y > G) return; ctx.fillStyle = ["#6b4a2c", "#8a6238", "#54381f"][j % 3]; const w = j % 4 ? 2 : 3; ctx.fillRect(Math.round(x + dx * s), Math.round(y), w, w); };
  if (t < HIT) {   // still running
    const x = AT - (HIT - t) * FLEES; oval(ctx, x, G - 1, 7);
    ctx.drawImage(people, (1 + Math.floor(t / 0.06) % 8) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h); animal();
    for (let j = 0; j < 7; j++) { const from = j * 0.055; puff(from, from / HIT * LUNGE - LUNGE - 18, G - 1, -10, -5 - j % 3 * 2, 3.5, 0.35, tint(j)); }
    ctx.restore(); return;
  }
  const FAR = runs(STOPS) + 38, hand = x => x + 30, lip = clip === "charge" ? LOW : LIPS[key], lx = lip && Math.round(X) + (lip[0] - ax) * k, ly = lip && (lip[1] - ay) * k - Math.round(up);
  // What their fingers leave in the ground.
  if (t >= PULLS[0]) {
    const back = Math.min(...[0, 1, 2].map(i => runs(Math.min(t, PULLS[i] + PULL[0][2])))) + 38; ctx.globalAlpha = part(DONE - t, 0, 0.6);
    for (const [y, by] of [[G - 4, 0], [G, 3]]) for (let x = Math.round(hand(back)) + by; x < hand(FAR) + by; x += 2) { const w = Math.round(0.6 * (Math.sin(x * 0.31 + by) + Math.sin(x * 0.13))); ctx.fillStyle = "rgba(72,50,30,0.6)"; ctx.fillRect(x, y + w, 2, 1); if (x % 6 < 4) { ctx.fillStyle = "rgba(222,206,164,0.55)"; ctx.fillRect(x, y + w - 1, 2, 1); } }
    ctx.globalAlpha = 1;
  }
  if (t < THROWS) {   // by the ankle
    let wx, wy, top, slack, kick;
    if (t < SHAKES) {
      const u = part(t, HIT, 0.17), tired = 1 - 0.45 * part(t, STOPS, SHAKES - STOPS), tug = Math.max(0, ...PULLS.map(p => t >= p ? 1 - part(t, p, 0.3) : 0));
      wx = lx + 8; wy = mix(G - 11, G - 4, u * u); top = mix(0.1, Q + 0.04, u * u) - 0.1 * tug; slack = mix(-2.6, -1.75 + 0.5 * tired * Math.sin(t * 24) * (1 - tug), u); kick = 0.12 + 0.32 * tired * Math.sin(t * 19);
      oval(ctx, wx + 8, G - 1, 8 + 9 * u);
    } else {
      const s = t - SHAKES, a = swing(s) * RAD, b = (swing(s - 0.06) * 1.15) * RAD; wx = lx + 8 * Math.cos(a); wy = Math.min(G - 5, ly + 10 * Math.sin(a)); top = Q + Math.min(b, Math.asin(Math.min(1, Math.max(0, (G - 5 - wy) / 20)))); slack = top - Math.PI + 0.5 * Math.sin(s * 17); kick = 0.1 + 0.2 * Math.sin(s * 21);
      oval(ctx, wx + 8, G - 1, 13);
    }
    fold(ctx, cell, wx, wy, top, Math.atan2(wx - lx, ly - wy), ["legs", "top"], slack, kick);
    if (t >= HIT + 0.12 && t < SHAKES) {   // clawing at the ground, one hand and then the other, and both of them dug in while it pulls
      const tired = 1 - 0.4 * part(t, STOPS, SHAKES - STOPS), tug = Math.max(0, ...PULLS.map(p => t >= p ? 1 - part(t, p + 0.2, 0.14) : 0).map((v, i) => t < PULLS[i] + 0.34 ? v : 0)), s = Math.sin(t * 21) * tired * (1 - tug);
      for (const [arm, way] of [["armL", 1], ["armR", -1]]) fold(ctx, cell, wx + 4 + 2 * way * s, wy + (way > 0 ? 5 : 1), Q, 0, [arm], -Q + 0.12 - 0.55 * Math.max(0, way * s));
    }
    animal();
    if (t < HIT + 0.1) { burst(ctx, lx + 1, ly - 1, 15, "#face48"); burst(ctx, lx + 1, ly - 1, 10, "#fffad2"); }
  } else if (t < BITE) {   // thrown down, and lying there while it opens up over them
    const from = runs(THROWS) + (LIPS.attack6[0] - ax) * k + 14, u = part(t, THROWS, 0.36), v = part(t, THROWS + 0.36, 0.2), x = mix(from, LIES, 0.8 * u + 0.2 * (1 - (1 - v) ** 2)), high = 4 * 13 * u * (1 - u) + (1 - u) * 17 + 4 * 3 * v * (1 - v), ang = mix(Q - 0.8, -Q - Math.PI * 2, u);
    oval(ctx, x, G - 1, u < 1 ? 9 : 14); flail(ctx, cell, x, G - 5 - high, ang, t * 1.4, u < 1 ? 0.8 : 0.22 * (1 - v) + 0.14); animal();
  } else if (t < dragGone && lip) {   // its jaws round their head, and then down in three
    const gulps = GULPS.filter(g => t >= g).length, open = !!CORNER[key]; let out = OUT[0], body = 0, legs = 0, kick = 0;
    if (t < LIFTS) { const last = CRUNCH.filter(c => t >= c).length - 1, s = t - CRUNCH[last], hard = [1, 0.55, 0.3][last]; legs = -78 * hard * (s < 0.05 ? s / 0.05 : Math.max(0, 1 - ((s - 0.05) / 0.2) ** 2)); body = legs * 0.12; kick = 0.3 * hard * Math.sin(s * 40) * Math.exp(-s * 8); }
    else if (t < HELD) { const u = ease(part(t, LIFTS, HELD - LIFTS)); legs = 64 * u; body = 14 * u; }
    else {
      const s = t - HELD; body = 12; legs = 62 + 22 * Math.sin(s * 14) * Math.exp(-s * 6);
      if (gulps) { const g = t - GULPS[gulps - 1], u = ease(part(g, 0, 0.13)); out = mix(Math.min(2, OUT[gulps - 1]), OUT[gulps], u); body = open ? -8 : 6; legs = mix(62, [30, 12, 0][gulps - 1], u) + 14 * Math.sin(g * 18) * Math.exp(-g * 7); } else if (t > GULPS[0] - 0.07) { out = 2; body = 0; legs = 45; }
    }
    const b = body * RAD, x = lx + out * Math.cos(b), y = Math.min(ly, G - 5) + out * Math.sin(b); oval(ctx, lx + 12, G - 1, t < LIFTS ? 13 : 9);
    const doll = () => { ctx.save(); ctx.beginPath(); if (open) { const c = Math.round(X) + (CORNER[key] - ax) * k; ctx.rect(c, -90, lx + 2 - c, 90 + (LOWER[key] - ay) * k); ctx.rect(lx + 2, -90, 120, 120); } else ctx.rect(gulps ? lx - 1 : lx - 5, -90, 120, 120);
      ctx.clip(); if (open) fold(ctx, cell, x - 6 * Math.cos(b), y - 6 * Math.sin(b), b - Q, 0, ["body"]); fold(ctx, cell, x, y, b - Q, legs * RAD - Q, ["legs", "body"], 0, kick); ctx.restore(); };
    if (open) { animal(); doll(); jaw(); } else { doll(); animal(); }
    CRUNCH.forEach((c, i) => { if (t >= c && t < c + 0.1) { const r = [19, 14, 12][i]; burst(ctx, lx - 2, G - 9, r, "#face48"); burst(ctx, lx - 2, G - 9, r - 6, "#fffad2"); } });
  } else animal();
  // Dirt: the skid, the fall, every pull, and wherever they land.
  for (let j = 0; j < 10; j++) { const from = HIT + 0.03 + j * 0.03; puff(from, runs(from) + (j % 2 ? 18 : -24), G - 1, 12 + 2 * j % 9, -5 - j % 3 * 3, 4.5, 0.45, tint(j)); }
  const thud = (from, x, much) => { for (let j = 0; j < 9; j++) puff(from + j % 3 * 0.015, x + (j - 4) * 4, G - 1 - j * 5 % 5, (j - 4) * 5, -4 - j * 7 % 10, (3 + j * 3 % 4) * much, 0.4, tint(j * 3 % 4)); for (let j = 0; j < 5; j++) clod(from, x, (j - 2) * 19, (40 + j * 17 % 30) * much, j); };
  thud(HIT + 0.17, runs(HIT + 0.17) + 62, 1); thud(SHAKES + 0.36, runs(SHAKES) + 60, 0.7); thud(SHAKES + 0.7, runs(SHAKES) + 60, 0.7); thud(THROWS + 0.36, LIES - 3, 1); thud(CRUNCH[0], LIES - 12, 0.9);
  PULLS.forEach((p, a) => { for (let j = 0; j < 7; j++) { const from = p + j * 0.035, x = runs(from); puff(from, hand(x + 38) + j % 2 * 3, G - 1 - j % 3, 9 + j % 3 * 3, -4 - j % 3 * 3, 3.5, 0.4, tint(j + a)); if (j % 2) clod(from, hand(x + 38), 24 + j * 6, 34 + j * 5, j + a); puff(from, x + 14 - j % 2 * 30, G - 1, 8, -3 - j % 3 * 2, 3, 0.35, tint(j)); } });
  ctx.restore();
}
