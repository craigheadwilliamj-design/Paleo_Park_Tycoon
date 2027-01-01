// Rides that take everybody round together (a building with `ride`). It uses the shops' line and turns (shops.js): whoever's turn it is climbs on
// and keeps their seat (b.desks). Once it's full, or they've waited `gather` minutes for more, it goes round for `run` minutes, and then all of
// them climb off. b.ride: { on: minutes into this run, 0 standing still; wait: minutes the first of them have sat there; turn: laps so far;
// cond: 100 to 0, less with every run; fail: the minute of this run it breaks down at, 0 if it won't; broken: it has, till a mechanic mends it;
// held: a mechanic is there, so nobody gets on }.
// A rider's m.t counts down from twice `climb` to it, stays there till the ride is over (m.rode), and then runs out.
import { byId } from "./byid.js";
import { BUILDINGS } from "./data.js";
import { RIDES, SPEED } from "./config.js";
import { rand } from "./rng.js";

const EASE = 5;   // minutes to get up to speed, and to slow down
export const newRide = () => ({ on: 0, wait: 0, turn: 0, cond: 100, fail: 0, broken: false, held: false });
export const running = b => !!(b.ride && b.ride.on);
export const broken = b => !!(b.ride && b.ride.broken);
export const boarding = b => !b.ride || !b.ride.on && !b.ride.broken && !b.ride.held;   // can the next in line get on?
export const breakChance = b => RIDES.breaks * (1 - b.ride.cond / 100) ** 2;   // for one run
// The most someone joining the end of the line would wait.
export function rideWait(b) {
  const d = BUILDINGS[b.type], r = d.ride, left = b.ride.on ? r.run - b.ride.on + r.climb : 0;
  return left + (b.ride.held ? RIDES.serviceMin : 0) + Math.floor((b.line.length + (b.ride.on ? 0 : b.desks.filter(Boolean).length)) / d.lanes) * d.stay;
}
export function ridesTick(state, bus, dt) {
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type], r = def.ride; if (!r) continue;
    const at = b.ride, on = b.desks.map(id => id && byId(state.guests, id)).filter(Boolean);
    at.held = state.jobs.some(j => j.kind === "service" && j.bld === b.id && state.staff.some(s => s.id === j.by && s.job === j.id && (s.stage === "wait" || s.stage === "work")));
    if (at.on) {
      const end = at.fail || r.run;
      at.on += dt; at.turn += dt / r.lap * Math.max(0.04, Math.min(1, at.on / EASE, (end - at.on) / EASE));
      if (at.on >= end) {
        at.on = at.wait = 0; at.cond = Math.max(0, at.cond - RIDES.wear); for (const m of on) m.rode = true;
        if (at.fail) { at.fail = 0; at.broken = true; bus.emit("notify", { text: `${def.name} broke down${state.staff.some(s => s.role === "mechanic") ? "." : ": no mechanic."}`, urgent: true }); }
      }
    } else if (on.length) {
      at.wait += dt;
      if (on.every(m => !m.rode && m.t <= r.climb) && (on.length === def.lanes || at.wait >= r.gather)) { at.on = dt; at.fail = rand(state) < breakChance(b) ? r.run * (0.3 + 0.5 * rand(state)) : 0; }
    } else at.wait = 0;
  }
}
// What mechanics have to do on the rides: mend what broke down, and service what's getting worn (staff.js posts them).
export const rideJobs = state => state.buildings.filter(b => b.ride && (b.ride.broken || b.ride.cond < RIDES.serviceAt))
  .map(b => ({ key: `service:${b.id}`, kind: "service", role: "mechanic", bld: b.id, pri: b.ride.broken ? 3 : 1 }));
// The middle of its deck, px from the left. The booth beside it is at the end guests come from: on the right facing south or east, else on the left.
// How far in from the near edge that stands, px, is `booth`, by b.rot.
export const boothLeft = b => b.rot === 1 || b.rot === 2;
export const midOf = b => { const { w, ride } = BUILDINGS[b.type]; return boothLeft(b) ? w * 16 - ride.mid : ride.mid; };
// Where a seat is, in tiles: { x, y, turn: 0 to 1 from the front, the way it's going round }. turn 0 heads east, a quarter north.
export function rideSeat(b, k) {
  const def = BUILDINGS[b.type], r = def.ride, turn = (b.ride.turn + k / def.lanes) % 1, a = Math.PI / 2 - 2 * Math.PI * turn;
  return { x: b.x + (midOf(b) + r.orbit * Math.cos(a)) / 16, y: b.y + def.h + (r.orbit * r.tilt * Math.sin(a) - r.up) / 16, turn };
}
// Whoever's turn it is, off the path in front and on their way to a seat, in it, or on the way back: { x, y, z, look, up: 0, ride, seat, on: in the
// seat, deck: up on the ride (it draws them itself), walk: how far they've come }.
export function rideOf(state, m) {
  if (m.stage !== "desk" || m.plan !== "use" || m.going || !m.spot || Math.hypot(m.spot[0] - m.x, m.spot[1] - m.y) > 0.3) return null;
  const b = byId(state.buildings, m.shop), def = b && BUILDINGS[b.type]; if (!def || !def.ride) return null;
  const k = b.desks.indexOf(m.id); if (k < 0) return null;
  // From the side, they go round in front of the booth: down the path to the corner first.
  const r = def.ride, s = rideSeat(b, k), turn = b.rot & 1 ? { x: m.x, y: Math.max(m.y, b.y + def.h - 0.6) } : m, first = Math.hypot(turn.x - m.x, turn.y - m.y);
  const far = first + Math.hypot(s.x - turn.x, s.y - turn.y), walk = Math.min(r.climb, far / SPEED.guest), by = Math.max(0, Math.min(1, (m.rode ? m.t : 2 * r.climb - m.t) / walk));
  const [p, q, u] = by * far < first ? [m, turn, by * far / first] : [turn, s, (by * far - first) / (far - first)], dx = q.x - p.x, dy = q.y - p.y, x = p.x + dx * u, y = p.y + dy * u, way = m.rode ? -1 : 1, spot = { x, y, z: y, up: 0, ride: b.id, seat: k };
  if (by >= 1) return { ...spot, y: y - 1.1, on: true, deck: true, look: [Math.cos(2 * Math.PI * s.turn) < 0 ? -1 : 1, 0] };
  const X = (x - b.x) * 16 - midOf(b), Y = (y - b.y - def.h) * 16 + r.up;
  return { ...spot, deck: X * X + (Y / r.tilt) ** 2 < r.rim ** 2, walk: far * (m.rode ? 2 - by : by), look: Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) * way, 0] : [0, Math.sign(dy) * way] };
}
