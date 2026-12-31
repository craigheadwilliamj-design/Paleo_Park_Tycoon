// The cleaning drone of a Drone Dock (sim/dung.js): on its pad, flying, and sucking up a pile. Small pictures made in code; the dock is tools/sprites/dronedock.py.
import { TILE } from "./display.js";
import { DUNG } from "../sim/config.js";
import { padOf } from "../sim/dung.js";
const BODY = ["...k...........k...", "...kkkkkkkkkkkkk...", "....kwwwwwwwwwk....", "...kwwlllllllwgk...", "...kwbbkllkbbggk...", "...kggggggggggdk...", "....kddddddddkk....", "...k..koook....k...", "..kk...kkk.....kk.."];
const COLORS = { k: "#1c2026", w: "#f1f3f0", l: "#d3dadd", g: "#a7b3ba", d: "#75838c", b: "#5fd0e8", o: "#f2a33c" };
const HIGH = 30, LOW = 15;   // px off the ground on its way, and over a pile
const ease = k => k * k * (3 - 2 * k);

export const parked = b => !b.drone || b.drone.stage === "home";
// How high it is: up off the pad in the first tile and a half, down over a pile and up again.
function heightOf(b) {
  const d = b.drone, pad = padOf(b), up = HIGH * ease(Math.min(1, Math.hypot(d.x - pad.x, d.y - pad.y) / 1.5)); if (d.stage !== "suck") return up;
  const k = 1 - d.t / DUNG.drone.mins, dip = Math.min(1, k / 0.25, (1 - k) / 0.2);
  return up - Math.max(0, up - LOW) * ease(Math.max(0, dip));
}
export function drawDroneShadow(q, b, cam, z) {
  const d = b.drone, x = Math.round((d.x * TILE - cam.x) * z), y = Math.round((d.y * TILE - cam.y) * z);
  q.save(); q.globalAlpha = 0.28; q.fillStyle = "#10140c"; for (const [v, w] of [[-2, 5], [-1, 8], [0, 9], [1, 8], [2, 5]]) q.fillRect(x - w * z, y + v * z, 2 * w * z, z); q.restore();
}
// b: its dock. Its place is the ground under it.
export function drawDrone(q, b, cam, z, t) {
  const home = parked(b), d = home ? { ...padOf(b), stage: "home" } : b.drone, high = home ? 0 : heightOf(b), air = high > 1, bob = air ? Math.round(Math.sin(t * 5 + b.id) * 1.2) : 0;
  const x = Math.round((d.x * TILE - cam.x) * z), foot = Math.round((d.y * TILE - cam.y) * z), y = foot - Math.round(high + bob) * z, dot = (u, v, w, h, c) => { q.fillStyle = c; q.fillRect(x + u * z, y + v * z, w * z, h * z); };
  const down = Math.round(high + bob), k = d.stage === "suck" ? 1 - d.t / DUNG.drone.mins : 0;
  if (k > 0.2 && k < 0.85) {   // the hose, and what comes up it
    for (let v = 0; v < down - 2; v++) { const u = Math.round(Math.sin(v * 0.5 + t * 14) * 0.8); dot(u - 2, v, 4, 1, COLORS.k); dot(u - 1, v, 2, 1, v % 3 ? "#59636b" : "#8b979f"); }
    dot(-4, down - 3, 8, 2, COLORS.k); dot(-3, down - 3, 6, 1, COLORS.o);
    for (let n = 0; n < 5; n++) { const a = (t * 2.2 + n / 5) % 1, side = n % 2 ? 1 : -1; dot(Math.round(side * (1 - a) * (6 + n)), Math.round(down + 1 - a * 4), n % 3 ? 1 : 2, 1, n % 2 ? "#855a33" : "#3a2616"); }
    const lump = Math.round(down * (1 - (t * 1.7) % 1)); if (lump < down - 3) dot(-2, lump, 4, 2, "#6b4526");
  }
  BODY.forEach((r, v) => [...r].forEach((c, u) => { if (c !== ".") dot(u - 9, v - 9, 1, 1, COLORS[c]); }));
  for (const at of [-6, 6]) {   // the rotors: a blur in the air, still on the pad
    if (!air) { dot(at - 3, -10, 7, 1, COLORS.k); continue; }
    const w = [4, 2, 1, 3][Math.floor(t * 24 + (at > 0 ? 2 : 0)) % 4]; q.globalAlpha = 0.45; dot(at - 5, -10, 11, 1, "#e8eef0"); q.globalAlpha = 1; dot(at - w, -10, 2 * w + 1, 1, COLORS.k);
  }
  if (Math.floor(t * 2 + b.id) % 2) dot(0, -8, 1, 1, air ? "#ff5a48" : "#7cf08a");
}
