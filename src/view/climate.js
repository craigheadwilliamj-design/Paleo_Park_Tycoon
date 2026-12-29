// Heat lamps and misting fans at work: the warm light on the ground, the glowing bulb, the turning blades and the drifting mist. Looks only.
import { TILE } from "./display.js";
import { pool } from "./light.js";

const beat = (id, t) => 0.88 + 0.08 * Math.sin(t * 2.1 + id) + 0.04 * Math.sin(t * 5.3 + id * 3);   // a slow swell, not a flicker
const at = k => { const h = Math.sin(k * 12.9898) * 43758.5453; return h - Math.floor(h); };
// The light a lamp throws on the ground, before anything standing in it. x, y: its foot. lit: how dark it is out (light.js), when its own light over everything does most of it.
export function drawWarmth(ctx, b, x, y, z, t, reach, lit) {
  const p = pool((reach + 1) * TILE, [255, 136, 48], 1.1);
  ctx.save(); ctx.globalAlpha = (0.42 - 0.3 * lit) * beat(b.id, t);
  ctx.drawImage(p, x - p.width / 2 * z, y - p.height / 2 * z, p.width * z, p.height * z); ctx.restore();
}
// Its bulb, up px off the ground.
export function drawBulb(ctx, b, x, y, z, t, up) {
  const p = pool(20, [255, 150, 50], 1.2);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6 * beat(b.id, t);
  ctx.drawImage(p, x - p.width / 2 * z, y - (up + p.height / 2) * z, p.width * z, p.height * z); ctx.restore();
}
export const spinAt = (b, n, t) => Math.floor(t * 14 + b.id) % n;
// The mist off a fan, up px off the ground, sinking over what it reaches: soft puffs and a few bright drops. One part's whole way takes a few seconds.
export function drawMist(ctx, b, x, y, z, t, up, reach) {
  const far = reach * TILE;
  ctx.save();
  for (let k = 0; k < 64; k++) {
    const go = t / (2.6 + at(k) * 1.4) + at(k + 50), n = Math.floor(go), age = go - n, r = j => at(k * 7 + n * 13 + b.id * 3 + j), puff = k < 30;
    const turn = r(1) * 6.283, wide = Math.sqrt(r(2)) * far, u = Math.cos(turn) * wide, v = Math.sin(turn) * wide / 1.35, out = 1 - (1 - age) ** 2;
    const X = Math.round((r(3) - 0.5) * 22 * (1 - age) + u * out), Y = Math.round(-(up + (r(4) - 0.5) * 20) * (1 - out) + v * out), show = Math.min(1, age * 5, (1 - age) * 2.5);
    if (puff) {
      const R = 3 + Math.round(age * 6); ctx.globalAlpha = 0.24 * show; ctx.fillStyle = "#d3ecf8";
      const h = Math.round(R * 0.7); for (let q = -h; q <= h; q++) { const w = Math.round(Math.sqrt(1 - (q / (h + 0.5)) ** 2) * R * 1.6); ctx.fillRect(x + (X - w) * z, y + (Y + q) * z, 2 * w * z, z); }
    } else { ctx.globalAlpha = 0.85 * show; ctx.fillStyle = k % 3 ? "#a9d8ee" : "#ffffff"; ctx.fillRect(x + X * z, y + Y * z, z, (k % 2 ? 2 : 1) * z); }
  }
  ctx.restore();
}
