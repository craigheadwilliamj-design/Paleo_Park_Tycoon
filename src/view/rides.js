// The Dino Carousel going round (tools/sprites/carousel.py draws the pieces): the deck, then what's on it from the back to the front, then the
// roof. art/rides/dinos.png has a row a dinosaur (the gold one off the roof last) and a column a heading, 24 of them turning from east
// to north: the whole of it, and further right only what's in front of its rider. art/rides/parts.png: eight steps of the deck and of the roof, twice.
import { BUILDINGS } from "../sim/data.js";
import { rideSeat, midOf, boothLeft } from "../sim/rides.js";

const W = 116, H = 134, MX = 58, MY = 106, DECK = [84, 50], ROOF = [0, 74], DRUM = [36, 76];   // [from, how high] in the whole picture; its middle at MX, MY
const BOOTH = [32, 60];
const CW = 52, CH = 50, CX = 26, CY = 40, TURNS = 24, SADDLE = 14, EAVE = 62, PEAK = 26, STEPS = 8, STRIPES = 8;   // STRIPES: pairs of them round the roof
const HIP = [8, 6, 5], tops = new Map();   // px from their feet up to their seat, by m.kid

function own(parts, n, at, snow) {   // a picture of its own, so snow can lie on it. at: [x, y, w, h] in the parts
  if (!tops.has(n)) { const [x, y, w, h] = at, c = document.createElement("canvas"); c.width = c.naturalWidth = w; c.height = c.naturalHeight = h; c.getContext("2d").drawImage(parts, x, y, w, h, 0, 0, w, h); tops.set(n, c); }
  return snow(`art/buildings/ride-${n}`, tops.get(n));
}
// on: [{ m, at: rideOf }] of those on its deck. person(p, x, y, look) draws one with their feet at x, y. False while the pictures load.
export function drawRide(ctx, b, px, py, z, t, on, img, snow, open, person) {
  const def = BUILDINGS[b.type], parts = img("art/rides/parts.png"), dinos = img("art/rides/dinos.png"); if (!parts || !dinos) return false;
  const x0 = px + (midOf(b) - MX) * z, y0 = py + (def.h * 16 - H) * z, step = Math.floor(b.ride.turn * STRIPES * STEPS) % STEPS, glow = b.ride.on ? Math.floor(t * 3) % 2 : 0;
  const part = (sx, sy, y, h) => ctx.drawImage(parts, sx, sy, W, h, x0, y0 + y * z, W * z, h * z), box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w * z, h * z); };
  const dino = (k, col, x, y) => ctx.drawImage(dinos, col * CW, k * CH, CW, CH, x - CX * z, y - CY * z, CW * z, CH * z);
  part(step * W, 0, ...DECK);
  const list = [{ y: MY, drum: true }, ...on.filter(p => !p.at.on).map(p => ({ p, x: Math.round((p.at.x - b.x) * 16) * z + px, y: MY + (p.at.y - b.y - def.h) * 16 + def.ride.up }))];
  for (let k = 0; k < def.lanes; k++) { const s = rideSeat(b, k); list.push({ k, turn: s.turn, x: px + Math.round((s.x - b.x) * 16) * z, y: MY + (s.y - b.y - def.h) * 16 + def.ride.up, p: on.find(p => p.at.on && p.at.seat === k) }); }
  for (const { k, turn, x, y, p, drum } of list.sort((a, b) => a.y - b.y)) {
    if (drum) { part(0, DECK[1] + 2 * ROOF[1], ...DRUM); continue; }
    const Y = y0 + Math.round(y) * z;
    if (k === undefined) { person(p, x, Y, p.at.look); continue; }
    const col = Math.round(turn * TURNS) % TURNS, a = 2 * Math.PI * col / TURNS, [east, north] = [Math.cos(a), Math.sin(a)], lift = Math.round(3 + 3 * Math.sin(2 * Math.PI * (b.ride.turn * 4 + k / 2))), fx = Math.round(4 * east), fy = Math.round(-4 * north * def.ride.tilt);
    ctx.globalAlpha = 0.25; box("#1c1512", x - 6 * z, Y, 13, 1); box("#1c1512", x - 4 * z, Y - z, 9, 3); ctx.globalAlpha = 1;
    const pole = h => { const X = x + fx * z, top = Y - EAVE * z; box("#8a5a1c", X - z, top, 1, h); box("#ffe07c", X, top, 1, h); box("#6c4414", X + z, top, 1, h); for (let j = 3; j < h; j += 6) box("#c89030", X, top + j * z, 1, 1); };
    pole(EAVE + fy); dino(k, col, x, Y - lift * z);
    if (p) {
      const look = Math.abs(east) > 0.6 ? [Math.sign(east), 0] : [0, north > 0 ? -1 : 1], kid = p.m.kid || 0, seat = Y - (SADDLE + lift) * z;
      ctx.save(); if (look[1]) { ctx.beginPath(); ctx.rect(x - 14 * z, seat - 40 * z, 28 * z, 43 * z); ctx.clip(); }   // their legs are down its far and near sides
      person(p, x, seat + (HIP[kid] - 1) * z, look); ctx.restore();
      if (look[1] > 0) pole(EAVE - SADDLE - lift - 2);
    }
    dino(k, TURNS + col, x, Y - lift * z);
  }
  ctx.drawImage(own(parts, step + glow * STEPS, [step * W, DECK[1] + glow * ROOF[1], W, ROOF[1]], snow), x0, y0, W * z, ROOF[1] * z);
  // The operator, minding the riders while it goes and the line while it doesn't: bent to the lever as it starts and stops.
  // It opens to the side guests come from; from behind there's only its door.
  const r = def.ride, rot = b.rot & 3, sideways = rot & 1, X = boothLeft(b) ? x0 - BOOTH[0] * z : x0 + W * z, Y = py + (def.h * 16 - BOOTH[1] - r.booth[rot]) * z, hut = (n, name) => ctx.drawImage(own(parts, name, [W + n * BOOTH[0], DECK[1] + 2 * ROOF[1], ...BOOTH], snow), X, Y, BOOTH[0] * z, BOOTH[1] * z);
  const topper = () => dino(def.lanes, Math.round(b.ride.turn * TURNS) % TURNS, x0 + MX * z, y0 + (MY - EAVE - PEAK + 3) * z);
  if (rot === 2) { hut(2, "booth-back"); topper(); return true; }
  const going = b.ride.on, pull = going && (going < 1.5 || r.run - going < 1.5), side = sideways || going || Math.sin(t * 0.7 + b.id) > 0.6, away = sideways && going, faces = img("art/people/vendors.png");
  ctx.save(); if (rot === 3) { ctx.translate(2 * X + BOOTH[0] * z, 0); ctx.scale(-1, 1); }   // drawn facing left
  box("#3a2018", X + 6 * z, Y + 23 * z, 20, 17);
  if (faces && open) { ctx.save(); ctx.translate(X + (pull ? 14 : 16) * z, Y + (pull ? 21 : 20) * z); if (side && !away) ctx.scale(-1, 1); ctx.drawImage(faces, side ? 0 : 24, b.id * 7 % (faces.naturalHeight / 36) * 36, 24, 21, -12 * z, 0, 24 * z, 21 * z); ctx.restore(); }
  if (sideways) hut(1, "booth-side"); else hut(0, "booth");
  const tip = going ? 4 : 10;   // the lever on the counter: over to the left while it's going
  for (let k = 0; k < 5; k++) box(k < 3 ? "#d8dcdc" : "#d8402f", X + Math.round(7 + (tip - 7) * k / 4) * z, Y + (38 - k) * z, k < 3 ? 1 : 2, 1);
  box("#1c1512", X + 21 * z, Y + 35 * z, 4, 4); box(going ? "#6cdc5c" : "#f0503c", X + 22 * z, Y + 36 * z, 2, 2);   // green: going round
  ctx.restore(); topper();
  return true;
}
