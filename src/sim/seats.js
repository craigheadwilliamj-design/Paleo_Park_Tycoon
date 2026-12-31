// Guests drawn somewhere other than where they stand: on a bench, going in at a door, down in the fossil dig, or on a ride.
// Sitting down. A building with `seats` (the bench) takes that many guests at a time. gst.sit { b, k, at }: which one, which seat, and
// when they sat (0 while still walking over). It counts only while they're there to rest. In the sim they stay on the path in front;
// seatOf says where to draw them.
import { BUILDINGS } from "./data.js";
import { DAY_MIN, SPEED } from "./config.js";
import { bldSize, posed } from "./grid.js";
import { pathsBeside } from "./shops.js";
import { rideOf } from "./rides.js";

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
// The way from the path to a spot: straight there, or round the rim of a pool (`round`) that's in between, as short as it goes.
const RIM = 1.08;   // how close to the pool they pass: its rim is 1 from the middle
function wayIn(b, def, from, to) {
  if (!def.round) return [from, to];
  const rx = def.round[0], ry = def.round[1] + def.wall / 2, cx = b.x + def.w / 2, cy = b.y + def.h - ry / 16, flat = p => [(p.x - cx) * 16 / rx, (p.y - cy) * 16 / ry];
  const clear = (p, q) => { const [ax, ay] = flat(p), [bx, by] = flat(q), dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * u, ay + dy * u) >= RIM; };
  if (clear(from, to)) return [from, to];
  const [ax, ay] = flat(from), [bx, by] = flat(to), a = Math.atan2(ay, ax), d = Math.atan2(by, bx) - a, turn = Math.atan2(Math.sin(d), Math.cos(d)), n = Math.ceil(Math.abs(turn) / 0.2);
  const rim = Array.from({ length: n + 1 }, (_, i) => { const w = a + turn * i / n; return { x: cx + 1.14 * rx * Math.cos(w) / 16, y: cy + 1.14 * ry * Math.sin(w) / 16 }; });
  const on = Math.max(0, rim.findLastIndex(p => clear(from, p))), off = rim.findIndex((p, i) => i >= on && clear(p, to));
  return [from, ...rim.slice(on, off < 0 ? n + 1 : off + 1), to];
}
// Whoever's turn it is in one with `pits` climbs in, digs, holds up what they found and climbs out: { x, y, z, look, up: 0, pit, walk: how far
// they've come while on the move, dig: 0 to 1 how far down they are, found }.
const HOLDS = 1.6;   // park minutes they show it off
function pitOf(state, m) {
  if (m.stage !== "desk" || m.plan !== "use" || m.going || !m.spot || Math.hypot(m.spot[0] - m.x, m.spot[1] - m.y) > 0.3) return null;
  const b = state.buildings.find(b => b.id === m.shop), def = b && posed(BUILDINGS[b.type], b.rot); if (!def || !(def.pits || def.spots)) return null;
  const pit = b.desks.indexOf(m.id); if (pit < 0) return null;
  const [px, py, face] = (def.pits || def.spots)[pit], way = wayIn(b, def, m, { x: b.x + px / 16, y: b.y + py / 16 }), legs = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.y - way[i].y)), far = legs.reduce((n, l) => n + l, 0), walk = Math.min(def.stay / 3, far / SPEED.guest), since = def.stay - m.t;
  const k = Math.max(0, Math.min(1, since / walk, m.t / walk)), out = m.t < walk, to = out ? -1 : 1; let on = far * k, n = 0; while (n < legs.length - 1 && on > legs[n]) on -= legs[n++];
  const p = way[n], dx = way[n + 1].x - p.x, dy = way[n + 1].y - p.y, u = legs[n] ? on / legs[n] : 1, at = { x: p.x + dx * u, y: p.y + dy * u, z: p.y + dy * u, up: 0, ...def.pits ? { pit } : { spot: pit } };
  if (k < 1) return { ...at, walk: far * (out ? 2 - k : k), look: Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) * to, 0] : [0, Math.sign(dy) * to] };
  const plays = def.spots && def.spots[pit][3];
  if (plays === "slide") return { ...at, ...lapOf(def.laps, (since - walk) / (def.stay - 2 * walk), def.stay - 2 * walk, b) };
  if (def.spots) return { ...at, look: face, plays };
  const left = m.t - walk; return left < HOLDS ? { ...at, look: [0, 1], found: true, dig: 1 } : { ...at, look: [face, 0], dig: (since - walk) / (def.stay - 2 * walk - HOLDS) };
}
// Up the slide, down it and round again (`laps`): whole ones, so they finish where they started. k: 0 to 1 through their turn, long: how long that is.
function lapOf({ long, way }, k, turn, b) {
  const all = way.reduce((n, p) => n + (p[2] || 0), 0); let t = (Math.max(0, Math.min(0.9999, k)) * Math.max(1, Math.round(turn / long)) % 1) * all, n = 0;
  while (t > way[n][2]) t -= way[n++][2];
  const [x0, y0, long1, how] = way[n], [x1, y1] = way[n + 1], f = how === "slide" && n && way[n - 1][3] !== "slide" ? (t / long1) ** 1.6 : t / long1, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
  const on = how === "sit" || how === "slide";
  return { x: b.x + x / 16, y: b.y + y / 16, z: b.y + y / 16, look: x1 === x0 ? [0, Math.sign(y1 - y0)] : [x1 < x0 ? -1 : 1, 0], ...on ? { plays: "slide" } : { walk: Math.hypot(x - x0, y - y0) / 16, hid: how === "hid" } };
}
// A building with `spots` works the same, but they only stand there, facing its way: { ..., spot } in place of pit.
// Where to draw a guest who isn't simply where they stand, or null.
export const spotOf = (state, m) => seatOf(state, m) || doorOf(state, m) || pitOf(state, m) || rideOf(state, m);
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
