// The cloud two animals vanish into when they fight or a hunt ends (sim/hunts.js), and the pile a dead one leaves.
import { SCRAP } from "../sim/config.js";
import { SPECIES } from "../sim/data.js";
import { TILE } from "./display.js";
import { pileStage } from "../sim/hunts.js";

// ---- piles ---- art/effects/piles.png (tools/sprites/piles.py): how much is left across; land by size, sea by size, crawlies down.
const PILE = { path: "art/effects/piles.png", w: 64, h: 40, foot: [32, 36], heap: [10, 14, 20] };
const pileSize = p => (p.size <= 2 ? 0 : p.size === 3 ? 1 : 2);
export function drawPile(ctx, img, p, fx, fy, z) {
  const im = img(PILE.path); if (!im) return;
  const row = p.shell ? 6 : (p.sea ? 3 : 0) + pileSize(p);
  ctx.drawImage(im, pileStage(p) * PILE.w, row * PILE.h, PILE.w, PILE.h, Math.round(fx - PILE.foot[0] * z), Math.round(fy - PILE.foot[1] * z), PILE.w * z, PILE.h * z);
}
// How wide and tall it is, for its shadow.
export const pileBox = p => { const h = PILE.heap[pileSize(p)]; return [h * 2, pileStage(p) === 2 ? h * 0.4 : h * 0.7]; };

// ---- the cloud ---- puffs that boil round an egg shape, drawn small on a sheet of their own as flat discs of five tones, so it stays pixel art.
const DUST = ["#4a3826", "#8f7450", "#b99c70", "#dcc498", "#f4e6c4"], SILT = ["#1c4a63", "#4d93ac", "#86bfcd", "#bfe2e4", "#ecfaf6"];
const N = 28;
let sheet = null;
const roll = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
function disc(q, x, y, r) { for (let v = -Math.floor(r); v <= r; v++) { const h = Math.round(Math.sqrt(r * r - v * v)); q.fillRect(Math.round(x) - h, Math.round(y) + v, 2 * h, 1); } }
const drawn = m => { const s = SPECIES[m.sp].sprite, b = s && s.box[m.face > 0 ? "east" : "west"], k = s && s.scale || 1; return b ? [(b[0] - s.anchor[0]) * k, (b[2] - s.anchor[0]) * k, (b[3] - b[1]) * k] : [-15, 15, 14]; };
// The cloud covers both of them where they stand: its middle (px from c.x), and half its width and height.
function measure(c, pair) {
  const all = pair.filter(Boolean).map(m => { const [l, r, h] = drawn(m), x = (m.x - c.x) * TILE; return [x + l, x + r, h]; });
  if (!all.length) return { x: 0, rx: 30, ry: 18 };
  const l = Math.min(...all.map(d => d[0])), r = Math.max(...all.map(d => d[1]));
  return { x: (l + r) / 2, rx: (r - l) / 2 + 3, ry: 7 + 0.5 * Math.max(...all.map(d => d[2])) };
}

// How thick the cloud is just now: 0 none, 1 full.
export function cloudIs(c) { return c.stage === "strike" ? 0 : c.stage === "cloud" ? Math.min(1, 0.35 + (SCRAP.cloud - c.t) / 1.2) : Math.max(0, c.t / SCRAP.settle); }
// Both have vanished into it.
export const closed = c => c.stage === "cloud" && cloudIs(c) >= 1;
// What shows while they fight: now and then a head or a tail pushes out of one side and pulls back in, never the middle of anybody. Every beat
// each side draws who it is and which end. Returns { m, face, side, out: 0 to 1 } for each that shows.
export function glimpses(c, pair, t) {
  return [-1, 1].flatMap(side => {
    const at = t / 0.7 + (side > 0 ? 0.5 : 0), n = Math.floor(at), p = at - n, m = pair[roll(n, side + 3) > 0.5 ? 1 : 0], head = roll(n, side + 5) > 0.35;
    if (!m || roll(n, side + 7) < 0.15) return [];
    return [{ m, side, face: head ? side : -side, head, out: Math.sin(Math.PI * p) }];
  });
}
// Where each one's end is, in map px from the foot of the cloud: the tip's x, the line behind which it's never drawn, and the height to hold it at.
export function reach(c, pair, g) {
  const s = sizeOf(c, pair), [l, r] = drawn(g.m), long = Math.min((r - l) * 0.2, 32), edge = s.rx * 0.68 + s.ry * 0.8;
  return { tip: s.x + g.side * (edge - 8 + (8 + long) * g.out), cut: s.x + g.side * s.rx * 0.7, mid: -s.ry * 0.85 };
}
// fx, fy: the foot of the cloud on screen. pair: the animals in it. t: the view's clock, in seconds. sea: silt and bubbles instead of dust.
export function drawCloud(ctx, c, pair, fx, fy, z, t, sea) {
  const k = cloudIs(c); if (k <= 0) return;
  const { x: mid, rx, ry } = sizeOf(c, pair), thin = c.stage === "settle", grow = thin ? 1 + (1 - k) * 0.5 : k, tone = sea ? SILT : DUST;
  const W = Math.ceil(rx * 2 + ry * 2 + 40), H = Math.ceil(ry * 3 + 50), ox = W >> 1, oy = H - Math.ceil(ry * 0.8) - 4;
  sheet = sheet || document.createElement("canvas"); sheet.width = W; sheet.height = H;
  const q = sheet.getContext("2d"), puffs = [];
  for (let i = 0; i < N; i++) {   // each boils up, swells, shrinks away and starts again somewhere else
    const life = t * (0.9 + roll(i, 1) * 0.7) + roll(i, 2), n = Math.floor(life), p = life - n, ang = roll(i + n * 31, 3) * Math.PI * 2, out = 0.45 + 0.55 * roll(i + n * 31, 4);
    const r = (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, p * 0.9 + 0.12))) * ry * (0.42 + 0.3 * roll(i, 5)) * (thin ? k : 1);
    if (r < 1.5) continue;
    puffs.push([ox + Math.cos(ang) * rx * out * grow * (0.85 + p * 0.3), oy - ry * 0.75 - Math.sin(ang) * ry * 0.7 * out * grow - p * 5, r]);
  }
  puffs.sort((a, b) => a[1] - b[1]);
  // A solid heart, so nothing shows through between the puffs.
  if (!thin) for (let i = 0, n = Math.max(3, Math.ceil(rx / ry * 2) + 1); i < n; i++) { const u = i / (n - 1) * 2 - 1; puffs.unshift([ox + u * rx * 0.68 * grow, oy - ry * 0.85, ry * (0.9 - 0.12 * Math.abs(u)) * grow]); }
  const lay = (list, color, k, up) => { q.fillStyle = color; for (const [x, y, r] of list) disc(q, x - r * up * 0.6, y - r * up, r * k); };
  q.fillStyle = tone[0]; for (const [x, y, r] of puffs) disc(q, x, y, r + 1);
  // A row at a time from the back, each tone over the whole row before the next, so the puffs run together into billows.
  const rows = 3, per = Math.ceil(puffs.length / rows);
  for (let n = 0; n < rows; n++) { const row = puffs.slice(n * per, (n + 1) * per); lay(row, tone[1], 1, 0); lay(row, tone[2], 0.85, 0.16); lay(row, tone[3], 0.58, 0.34); lay(row.filter(p => p[2] > 6), tone[4], 0.22, 0.62); }
  for (let i = 0; i < 9; i++) {   // grit flying out, or bubbles going up
    const life = t * 1.5 + roll(i, 7), n = Math.floor(life), p = life - n, dir = roll(i + n * 17, 8) * 2 - 1;
    const x = ox + dir * rx * (sea ? 0.8 : 0.7 + p * 0.7), y = oy - ry * (sea ? 0.8 + p * 1.7 : 0.6 + 2.2 * p * (1 - p) + roll(i, 9) * 0.6);
    if (sea) { q.fillStyle = tone[0]; disc(q, x, y, 2.4); q.fillStyle = tone[4]; disc(q, x, y, 1.4); } else { q.fillStyle = tone[0]; q.fillRect(Math.round(x), Math.round(y), 2, 2); }
  }
  ctx.drawImage(sheet, Math.round(fx + (mid - ox) * z), Math.round(fy - oy * z), W * z, H * z);
}
const sizes = new WeakMap();   // how big each cloud is, for when the prey is no longer there to measure
const sizeOf = (c, pair) => { if (c.stage === "cloud" && pair.every(Boolean) || !sizes.has(c)) sizes.set(c, measure(c, pair)); return sizes.get(c); };

// Bits thrown up by an animal rooting about in something: a handful every so often, up and out and down again. x, y: where its nose is.
const TOSS = 0.9, BITS = 12;   // seconds from one handful to the next, and bits in it
export function drawCrumbs(ctx, colors, id, x, y, z, t) {
  const at = t / TOSS + id * 0.37, n = Math.floor(at), rnd = k => { const h = Math.sin((n * 31 + id * 17 + k) * 12.9898) * 43758.5453; return h - Math.floor(h); };
  for (let k = 0; k < BITS; k++) {
    const age = (at - n - rnd(k) * 0.25) / 0.7; if (age < 0 || age > 1) continue;
    const wide = (rnd(k + 20) - 0.5) * 34, high = 13 + rnd(k + 40) * 12, u = Math.round(wide * age), v = Math.round(-high * 4 * age * (1 - age) + 3 * age);
    const c = colors[Math.floor(rnd(k + 60) * colors.length)], leaf = k % 2 === 0;
    ctx.fillStyle = c; ctx.fillRect(x + u * z, y + v * z, 2 * z, (leaf ? 1 : 2) * z);
    if (leaf && Math.floor(age * 6) % 2) ctx.fillRect(x + u * z, y + (v - 1) * z, z, z);   // it flutters
  }
}

// Something bursting: bits thrown out from x, y in every direction, that bounce once and lie there a moment. age: seconds since. drop: how far down the ground is.
export const BURST = 1.6;
export function drawBurst(ctx, colors, id, x, y, z, age, drop) {
  const rnd = k => { const h = Math.sin((k * 23 + id * 41) * 12.9898) * 43758.5453; return h - Math.floor(h); };
  if (age < 0.12) { ctx.fillStyle = "#ffd9cf"; for (let k = 0; k < 12; k++) { const a = k * 0.5236, r = 8 + age * 90; ctx.fillRect(x + Math.round(Math.cos(a) * r) * z, y + Math.round(Math.sin(a) * r * 0.7) * z, 2 * z, 2 * z); } }
  for (let k = 0; k < 46; k++) {
    const go = (rnd(k) - 0.5) * 95, up = 50 + rnd(k + 60) * 85, low = drop + (rnd(k + 120) - 0.4) * 12, g = 300;
    const land = (up + Math.sqrt(up * up + 2 * g * low)) / g, hop = 0.18, t = Math.min(age, land + hop), past = Math.max(0, t - land);
    if (age > land + 0.35 + rnd(k + 180) * 0.7) continue;
    const u = go * (Math.min(t, land) + past * 0.4), v = past ? low - Math.sin(Math.PI * past / hop) * 4 : -up * t + g * t * t / 2, big = k % 4 === 0 ? 3 : k % 4 === 3 ? 1 : 2;
    ctx.fillStyle = colors[Math.floor(rnd(k + 240) * colors.length)]; ctx.fillRect(x + Math.round(u) * z, y + Math.round(v) * z, big * z, Math.min(2, big) * z);
  }
}
// The puddle under melting ice (gone: how much of it has), x, y: the middle of its foot; and the drips off its sides (wide: half its width), quicker the warmer it is.
export function drawPuddle(ctx, id, x, y, z, gone) {
  const rx = 9 + 14 * Math.sqrt(gone), ry = rx * 0.3; if (gone <= 0.02) return;
  for (let v = -Math.round(ry); v <= ry; v++) {
    const u = Math.round(rx * Math.sqrt(Math.max(0, 1 - (v / ry) ** 2)) + Math.sin(v * 2.1 + id) * 1.5);
    ctx.fillStyle = "#5fa6d6"; ctx.globalAlpha = 0.55; ctx.fillRect(x - u * z, y + v * z, 2 * u * z, z); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#d3f0ff"; ctx.fillRect(x - Math.round(rx * 0.55) * z, y + Math.round(ry * 0.5) * z, Math.round(rx * 0.4) * z, z); ctx.fillRect(x + Math.round(rx * 0.35) * z, y + Math.round(ry * 0.2) * z, Math.round(rx * 0.2) * z, z);
}
export function drawDrips(ctx, id, x, y, z, t, wide, tall, thaw) {
  for (let k = 0; k < 4; k++) {
    const at = t * thaw * 2.6 + id * 0.31 + k * 0.27, n = Math.floor(at), age = at - n; if (age > 0.6) continue;
    const h = Math.sin((n * 13 + k * 7 + id) * 12.9898) * 43758.5453, u = Math.round(((h - Math.floor(h)) * 2 - 1) * (wide - 2)), fall = Math.round(tall * (0.5 - 0.5 * (age / 0.6) ** 2));
    ctx.fillStyle = "#d3f0ff"; ctx.fillRect(x + u * z, y - (fall + 2) * z, z, 2 * z);
  }
}

// Bubbles from a jet on the bottom, x, y: its mouth. They wobble up, swell and break in a patch of foam; more and higher while someone's (busy) in them.
const BUBBLE = [["11", "11"], ["010", "121", "010"], ["0110", "1002", "1002", "0110"], ["01110", "10021", "10001", "10001", "01110"]];   // 1: its skin, 2: its shine
export function drawBubbles(ctx, id, x, y, z, t, busy) {
  const rnd = k => { const h = Math.sin((k * 17 + id * 31) * 12.9898) * 43758.5453; return h - Math.floor(h); }, high = busy ? 38 : 26, count = busy ? 26 : 12, wide = busy ? 13 : 8;
  const beat = Math.floor(t / 0.12);
  for (let k = 0; k < (busy ? 22 : 12); k++) {   // the foam it breaks in
    const turn = rnd(k + 90) * 6.28, far = Math.sqrt(rnd(k + 120)), on = (beat + Math.floor(rnd(k + 150) * 9)) % 9; if (on > 5) continue;
    ctx.fillStyle = on < 2 ? "#eefbfb" : "#a9dbe2"; ctx.fillRect(x + Math.round(Math.cos(turn) * far * (wide + 4)) * z, y - (high - Math.round(Math.sin(turn) * far * 4)) * z, (on < 4 ? 2 : 1) * z, z);
  }
  for (let k = 0; k < count; k++) {
    const age = (t / (1.1 + rnd(k) * 0.7) + rnd(k + 30)) % 1, side = (rnd(k + 60) - 0.5) * 2, u = Math.round(side * (4 + wide * age) + Math.sin(t * 5 + k) * 1.2), v = Math.round(high * age);
    const art = BUBBLE[Math.min(3, Math.floor(age * 2 + rnd(k + 200) * 2.4))], half = art.length >> 1;
    art.forEach((row, r) => [...row].forEach((c, n) => { if (c !== "0") { ctx.fillStyle = c === "2" ? "#ffffff" : "#b9e6ec"; ctx.fillRect(x + (u + n - half) * z, y - (v + half - r) * z, z, z); } }));
  }
}
