// Guests drawn somewhere other than where they stand: on a bench, or going in at a door.
// Sitting down. A building with `seats` (the bench) takes that many guests at a time. gst.sit { b, k, at }: which one, which seat, and
// when they sat (0 while still walking over). It counts only while they're there to rest. In the sim they stay on the path in front;
// seatOf says where to draw them.
import { BUILDINGS } from "./data.js";
import { DAY_MIN } from "./config.js";
import { bldSize } from "./grid.js";
import { pathsBeside } from "./shops.js";

const RISE = 0.7;   // park minutes to step over and sit, and to get up again
const holds = m => m.sit && m.plan === "use" && m.use === "tired" && !m.panic;
const takenAt = (state, b) => state.guests.filter(m => holds(m) && m.sit.b === b.id).map(m => m.sit.k);
// Whoever's turn it is in a building with `doors` (how far off its middle each is) steps in by the nearest and out again: { x, y, z, look, up: 0,
// gone: inside, out of sight }. Null: not in one.
function doorOf(state, m) {
  if (m.stage !== "desk" || m.plan !== "use" || m.going || !m.spot || Math.hypot(m.spot[0] - m.x, m.spot[1] - m.y) > 0.3) return null;
  const b = state.buildings.find(b => b.id === m.shop), def = b && BUILDINGS[b.type]; if (!def || !def.doors) return null;
  const r = b.rot & 3, [w, h] = bldSize(def, r), up = r === 0 || r === 2, mid = up ? b.x + w / 2 : b.y + h / 2, near = def.doors.map(d => mid + d).sort((p, q) => Math.abs(p - (up ? m.x : m.y)) - Math.abs(q - (up ? m.x : m.y)))[0];
  const [x, y] = up ? [near, r === 0 ? b.y + h + 0.02 : b.y - 0.1] : [r === 1 ? b.x + 0.1 : b.x + w - 0.1, near + 0.4], k = Math.min(1, Math.max(0, Math.min(def.stay - m.t, m.t) / RISE));
  return { x: m.x + (x - m.x) * k, y: m.y + (y - m.y) * k, z: up ? m.y + (y - m.y) * k : b.y - 0.01, look: m.t < RISE ? [[0, 1], [-1, 0], [0, -1], [1, 0]][r] : m.look, up: 0, gone: k >= 1 };
}
// Where to draw a guest who isn't simply where they stand, or null.
export const spotOf = (state, m) => seatOf(state, m) || doorOf(state, m);
export const freeSeats = (state, b) => { const taken = takenAt(state, b); return Array.from({ length: BUILDINGS[b.type].seats }, (_, k) => k).filter(k => !taken.includes(k)); };
// Benches with room, best first: a seat for each of the `n` who want one, then the nearest. near: no further than this.
export function benches(state, gst, n, near = Infinity) {
  const far = b => Math.hypot(b.x + 0.5 - gst.x, b.y + 0.5 - gst.y), room = b => Math.min(n, freeSeats(state, b).length);
  return state.buildings.filter(b => BUILDINGS[b.type].seats && far(b) <= near && room(b) && pathsBeside(state, b).length).sort((a, b) => room(b) - room(a) || far(a) - far(b));
}
export const benchOf = (state, m) => holds(m) && state.buildings.find(b => b.id === m.sit.b) || null;
// { x, y, z, look, up }: where they are in tiles, what they sort by, which way they face, and 0 to 1 how far onto the seat. Null: on their feet.
export function seatOf(state, m) {
  const b = m.sit && m.sit.at && benchOf(state, m); if (!b) return null;
  const r = b.rot & 3, [w] = bldSize(BUILDINGS[b.type], r), k = m.sit.k;
  const [x, y, z, look] = r === 0 ? [b.x + 0.62 + k * 0.76, b.y + 1.08, b.y + 1.08, [0, 1]] : r === 2 ? [b.x + 0.62 + k * 0.76, b.y + 0.55, b.y - 0.01, [0, -1]]
    : [b.x + (r === 1 ? 0.3 : w - 0.3), b.y + 0.95 + k * 0.8, b.y + 0.95 + k * 0.8, [r === 1 ? -1 : 1, 0]];
  const up = Math.max(0, Math.min(1, (state.day * DAY_MIN + state.clock - m.sit.at) / RISE, m.t / RISE));
  return { x: m.x + (x - m.x) * up, y: m.y + (y - m.y) * up, z: up > 0.5 ? z : m.y + (y - m.y) * up, look, up };
}
