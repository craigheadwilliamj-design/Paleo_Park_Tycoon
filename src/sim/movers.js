// Shared walking for animals, staff and guests: each has x, y (tile units, the tile's center at +0.5) and a path of tile indexes.
import { xy } from "./grid.js";

export const tileOf = (g, m) => Math.floor(m.y) * g.w + Math.floor(m.x);

export function placeAt(g, m, i) { const [x, y] = xy(g, i); m.x = x + 0.5; m.y = y + 0.5; }

// Moves m along its path by speed * dt tiles, facing the way it goes (turn 1) or away from it (turn -1). Returns true when it has arrived (no path left).
// Facing: face is -1 west or 1 east (kept through steps straight up or down); fx and fy are the current step's
// direction, -1, 0 or 1 each (a diagonal step has both).
// How far along its path a whole way is, in tiles.
function wayLeft(g, m) {
  let n = 0, x = m.x, y = m.y;
  for (const i of m.path) { const [tx, ty] = xy(g, i); n += Math.hypot(tx + 0.5 - x, ty + 0.5 - y); x = tx + 0.5; y = ty + 0.5; }
  return n;
}
// The share of a kick covered (0 to 1) after t park minutes of it, and the other way round. D: a species' darts (data.js).
export function kickShare(D, t) { const u = Math.min(1, Math.max(0, t / D.mins)) * (D.share.length - 1), i = Math.min(D.share.length - 2, Math.floor(u)); return D.share[i] + (D.share[i + 1] - D.share[i]) * (u - i); }
export function kickTime(D, share) { const i = Math.max(1, D.share.findIndex(s => s > share)), a = D.share[i - 1], b = D.share[i]; return (i - 1 + (share - a) / (b - a || 1)) / (D.share.length - 1) * D.mins; }

// For a swimmer that goes by kicks: dart, float, settle, and now and then a rest on the bottom before the next one. Like walk(), true when it
// has arrived and settled. The way is split into equal kicks, so the last one runs out just where it was going.
// m.kick: t, park minutes into the kick (below 0: resting first), and len, the tiles it covers.
export function dart(g, m, D, dt, turn, rests) {
  const on = () => m.path && m.path.length > 0;
  for (let left = dt; left > 1e-9;) {
    if (!m.kick) { if (!on()) return true; m.kick = { t: 0, len: 0 }; }
    const k = m.kick;
    if (k.t < 0) { if (!on()) { delete m.kick; return true; } const n = Math.min(left, -k.t); k.t += n; left -= n; if (k.t > -1e-9) k.t = 0; continue; }
    if (k.t === 0) { if (!on()) { delete m.kick; return true; } const way = wayLeft(g, m); k.len = way / Math.ceil(way / D.tiles - 1e-6) || 0; }
    const n = Math.min(left, D.mins - k.t), go = k.len * (kickShare(D, k.t + n) - kickShare(D, k.t));
    k.t += n; left -= n;
    if (on() && go > 0) walk(g, m, go + 1e-9, 1, turn);
    if (k.t >= D.mins - 1e-9) { if (on()) m.kick = { t: rests() ? -D.rest : 0, len: 0 }; else { delete m.kick; return true; } }
  }
  return false;
}

// For a swimmer that strokes and glides (darts with glide): its speed goes up and down with the stroke but never to nothing, and the stroke runs on from one way to
// the next. stops: it means to stay where this way ends, so it slows down toward it. m.kick: t, park minutes into the stroke, and up, how far it has got going (0 to 1).
export function glide(g, m, D, dt, turn, stops) {
  for (let left = dt; left > 1e-9;) {
    if (!m.path || !m.path.length) { if (stops) delete m.kick; return true; }
    const k = m.kick || (m.kick = { t: D.from, up: 0 }), n = Math.min(left, 0.2, D.mins - k.t); k.up = Math.min(1, k.up + n / 1.5);
    let go = D.tiles * (kickShare(D, k.t + n) - kickShare(D, k.t)) * k.up;
    if (stops) go = Math.min(go, n * (0.05 + 0.35 * wayLeft(g, m)));
    k.t += n; left -= n; if (k.t >= D.mins - 1e-9) k.t = 0;
    walk(g, m, go, 1, turn);
  }
  if (m.path.length) return false;
  if (stops) delete m.kick; return true;
}

export function walk(g, m, speed, dt, turn = 1) {
  let left = speed * dt;
  while (left > 0 && m.path && m.path.length) {
    const [tx, ty] = xy(g, m.path[0]), gx = tx + 0.5, gy = ty + 0.5;
    const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
    if (d <= left) { m.x = gx; m.y = gy; m.path.shift(); left -= d; }
    else {
      m.x += (dx / d) * left; m.y += (dy / d) * left; left = 0;
      const e = 1e-6;
      m.fx = dx < -e ? -1 : dx > e ? 1 : 0; m.fy = dy < -e ? -1 : dy > e ? 1 : 0;
      if (m.fx) m.face = m.fx * turn;
    }
  }
  return !m.path || !m.path.length;
}
