// How guests move about: each at their own pace and on their own line, cutting corners, stepping round each other, and each
// standing on a spot of their own at a pen or a stand. Whatever is left to chance here comes from the guest's own seed
// (gst.seed), so how a crowd looks never shifts the rest of the park's luck.
import { CROWD } from "./config.js";
import { walkable, neighbours, isFence } from "./grid.js";
import { route, flood } from "./paths.js";
import { tileOf } from "./movers.js";
import { rand, range } from "./rng.js";

const open = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && walkable(g, Math.floor(y) * g.w + Math.floor(x), "guest");
// Is it path all the way from one point to another?
function clear(g, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2);
  for (let k = 1; k <= n; k++) if (!open(g, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false;
  return true;
}

// Who is where, by tile: made once a tick, so looking round for a neighbour stays cheap in a packed park. first[tile] is the first guest there,
// next[guest] the one after them on the same tile (places in `all`, -1 for nobody). The lists are used again every tick.
const seats = { first: new Int32Array(0), next: new Int32Array(0), tiles: [], all: [] };
export function crowdMap(state) {
  const g = state.grid, n = g.w * g.h, all = state.guests, c = seats;
  if (c.first.length !== n) c.first = new Int32Array(n).fill(-1); else for (const i of c.tiles) c.first[i] = -1;
  if (c.next.length < all.length) c.next = new Int32Array(all.length * 2);
  c.tiles.length = 0; c.all = all.slice();
  for (let k = all.length - 1; k >= 0; k--) { const i = tileOf(g, all[k]); if (!(i >= 0 && i < n)) continue; if (c.first[i] < 0) c.tiles.push(i); c.next[k] = c.first[i]; c.first[i] = k; }
  return c;
}
// How many are standing on each tile, or on their way to. One list, filled again at every call: use it before the next.
let spots = new Uint16Array(0), marked = [];
function taken(state, but) {
  const g = state.grid, n = g.w * g.h;
  if (spots.length !== n) spots = new Uint16Array(n); else for (const i of marked) spots[i] = 0;
  marked.length = 0;
  for (const m of state.guests) if (m !== but && m.spot) { const i = Math.floor(m.spot[1]) * g.w + Math.floor(m.spot[0]); spots[i]++; marked.push(i); }
  return spots;
}

// The way from here to a tile. Everyone likes a slightly different line, and nobody likes pushing through people standing about.
export function wayTo(state, gst, goals) {
  const g = state.grid, full = taken(state, gst), who = gst.party || gst.id, a = who * 1.7, b = who * 2.9;   // a party agrees on the way
  const across = Float64Array.from({ length: g.w }, (_, x) => Math.sin(x * 0.55 + a)), down = Float64Array.from({ length: g.h }, (_, y) => Math.sin(y * 0.55 + b));
  const cost = i => 1 + CROWD.wander * (2 + across[i % g.w] + down[(i / g.w) | 0]) + CROWD.push * Math.min(4, full[i]);
  return route(g, tileOf(g, gst), goals, "guest", null, true, cost);
}

// A point on tile i with the most room around it, near where they'd like to stand (dx, dy off the middle).
function roomOn(state, gst, i, dx, dy) {
  const g = state.grid, x = i % g.w, y = (i / g.w) | 0;
  const near = state.guests.filter(m => m !== gst && m.spot && Math.abs(m.spot[0] - x - 0.5) < 1.5 && Math.abs(m.spot[1] - y - 0.5) < 1.5);
  let best = null, most = -1;
  for (let k = 0; k < 6; k++) {
    const at = [x + 0.5 + (dx ?? range(gst, -0.38, 0.38)), y + 0.5 + (dy ?? range(gst, -0.3, 0.3))];
    const room = near.reduce((n, m) => Math.min(n, Math.hypot(m.spot[0] - at[0], m.spot[1] - at[1])), 1);
    if (room > most) { most = room; best = at; }
  }
  return best;
}

// Where people can stand to watch a pen: the path along its fence, and a row behind that where the path is wide enough.
// Each: { i, row, look: the way to the pen }. Kept with the pen's tally, which is redone whenever the ground changes.
export function standsOf(g, t, exId, exOf) {
  if (t.stands) return t.stands;
  const front = [], has = new Set();
  for (const i of t.viewing) {
    const x = i % g.w, y = (i / g.w) | 0;
    const look = [[0, -1], [1, 0], [-1, 0], [0, 1]].find(([dx, dy]) => {
      const X = x + dx, Y = y + dy, X2 = X + dx, Y2 = Y + dy;
      return X2 >= 0 && Y2 >= 0 && X2 < g.w && Y2 < g.h && isFence(g, Y * g.w + X) && exOf[Y2 * g.w + X2] === exId;
    });
    if (look) { front.push({ i, row: 0, look }); has.add(i); }
  }
  const back = [];
  for (const s of front) { const j = s.i - s.look[0] - s.look[1] * g.w; if (neighbours(g, s.i).includes(j) && walkable(g, j, "guest") && !has.has(j)) { back.push({ i: j, row: 1, look: s.look }); has.add(j); } }
  return t.stands = [...front, ...back];
}

// Pick a place to watch a pen from: somewhere with room, not too far along, at the front if they can. squeeze: take one even if it's packed.
// by: someone of their party who already has one, to stand near. Kids get to the front.
// Sets the guest walking there and says so: "ok", "full" or "no" (can't get to it).
export function goWatch(state, derived, gst, exId, squeeze, by) {
  const g = state.grid, stands = standsOf(g, derived.ex.get(exId), exId, derived.exOf), dist = flood(g, tileOf(g, gst), "guest"), full = taken(state, gst);
  let best = null, least = Infinity, reach = false;
  for (const s of stands) {
    if (dist[s.i] < 0) continue;
    reach = true;
    const n = full[s.i];
    if (n >= CROWD.tile && !squeeze) continue;
    const near = by && by.spot && Math.abs(s.i % g.w + 0.5 - by.spot[0]) + Math.abs(((s.i / g.w) | 0) + 0.5 - by.spot[1]);
    const c = (by && by.spot ? near * CROWD.beside + rand(gst) : dist[s.i] * CROWD.far + rand(gst) * CROWD.whim) + n * CROWD.packed + s.row * CROWD.behind * (gst.kid ? 2 : by ? 0.4 : 1);
    if (c < least) { least = c; best = s; }
  }
  if (!best) return reach ? "full" : "no";
  gst.path = wayTo(state, gst, [best.i]) || []; stand(state, gst, best);
  return "ok";
}
// Up against the fence, or in the row behind, anywhere along the tile.
function stand(state, gst, s) {
  const lean = (s.row ? 0.05 : 0.22) + range(gst, -0.08, 0.08), [lx, ly] = s.look;
  gst.spot = roomOn(state, gst, s.i, lx ? lx * lean : undefined, ly ? ly * lean : undefined); gst.look = s.look;
}
// Set off for one of these tiles (a stand's front, the way out), to a spot of their own on the emptiest of them. False if there's no way.
export function goTo(state, gst, tiles, by) {
  const g = state.grid, dist = flood(g, tileOf(g, gst), "guest"), full = taken(state, gst);
  const list = tiles.filter(i => dist[i] >= 0).map(i => [i, (by && by.spot ? Math.hypot(i % g.w + 0.5 - by.spot[0], ((i / g.w) | 0) + 0.5 - by.spot[1]) * CROWD.beside : dist[i] * 0.5) + full[i] * 3 + rand(gst)]).sort((a, b) => a[1] - b[1]);
  if (!list.length) return false;
  gst.path = wayTo(state, gst, [list[0][0]]) || []; gst.spot = roomOn(state, gst, list[0][0]); gst.look = null;
  return true;
}
// Nowhere to be for now: somewhere a little way off.
export function goStroll(state, gst) {
  const g = state.grid, dist = flood(g, tileOf(g, gst), "guest"), near = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] >= CROWD.stroll[0] && dist[i] <= CROWD.stroll[1]) near.push(i);
  return near.length > 0 && goTo(state, gst, [near[Math.floor(rand(gst) * near.length)]]);
}

// Watching isn't standing still: now and then they turn after an animal, or shuffle along to where there's more to see.
export function fidget(state, derived, gst, animals, dt) {
  if (!gst.look || (gst.fidget = (gst.fidget ?? range(gst, ...CROWD.fidget)) - dt) > 0 || !animals.length) return;
  gst.fidget = range(gst, ...CROWD.fidget);
  const g = state.grid, t = derived.ex.get(gst.at), here = t && standsOf(g, t, gst.at, derived.exOf).find(s => s.i === tileOf(g, gst));
  if (!here) return;
  const a = animals[Math.floor(rand(gst) * animals.length)], dx = a.x - gst.x, dy = a.y - gst.y, [lx, ly] = here.look;
  // Off to one side: turn that way. Else face the pen.
  gst.look = ly && Math.abs(dx) > Math.abs(dy) * 1.5 ? [Math.sign(dx), 0] : lx && Math.abs(dy) > Math.abs(dx) * 1.5 ? [0, Math.sign(dy)] : here.look;
  if (rand(gst) > CROWD.shuffle) return;
  const side = ly ? Math.sign(dx) : Math.sign(dy) * g.w, next = t.stands.find(s => s.i === here.i + side && s.row === here.row);
  if (next && clear(g, gst.x, gst.y, next.i % g.w + 0.5, ((next.i / g.w) | 0) + 0.5) && taken(state, gst)[next.i] < CROWD.tile) { const look = gst.look; stand(state, gst, next); gst.look = look; }
}

// Protesters walk up and down a little, always facing whoever is coming.
export function picket(state, derived, gst, dt) {
  if ((gst.fidget = (gst.fidget ?? range(gst, ...CROWD.picket)) - dt) > 0) return;
  gst.fidget = range(gst, ...CROWD.picket);
  const g = state.grid, t = derived.ex.get(gst.at), here = t && standsOf(g, t, gst.at, derived.exOf).find(s => s.i === tileOf(g, gst));
  if (!here) return;
  const step = here.look[1] ? 1 : g.w, side = rand(gst) < 0.5 ? step : -step, next = t.stands.find(s => s.i === here.i + side && s.row === here.row) || t.stands.find(s => s.i === here.i - side && s.row === here.row);
  if (next && clear(g, gst.x, gst.y, next.i % g.w + 0.5, ((next.i / g.w) | 0) + 0.5) && taken(state, gst)[next.i] < CROWD.tile) stand(state, gst, next);
  gst.look = here.look.map(n => -n);
}

const paceOf = (gst, now) => (gst.hurry ?? 1) * (gst.kid ? 1 + CROWD.skip * Math.sin(now * 2.3 + gst.id) : 1) * (1 + ((((gst.party || gst.id) * 37) % 21) / 20 - 0.5) * CROWD.pace) * (gst.panic ? CROWD.run : 1 - CROWD.weary * Math.max(0, (gst.tired - 50) / 50));

// Move a guest along their path to their spot. Returns true once they're there. gst.path is still a list of tiles.
export function amble(state, crowd, gst, speed, dt) {
  const g = state.grid;
  let left = speed * paceOf(gst, state.clock) * dt, aside = null;
  gst.going = false;
  if (!gst.path.length && !gst.spot) return true;
  while (left > 1e-9) {
    const s = Math.min(left, 0.15); left -= s;
    // Steer for the farthest point ahead they can see, up to a couple of tiles off: that's what cuts the corners.
    while (!gst.tight && gst.path.length > 1 && far(g, gst, 0) < CROWD.ahead && clear(g, gst.x, gst.y, ...aim(g, gst, 1))) gst.path.shift();
    const last = gst.path.length < 2, [ax, ay] = aim(g, gst, 0), dx = ax - gst.x, dy = ay - gst.y, d = Math.hypot(dx, dy);
    if (d <= s) { gst.x = ax; gst.y = ay; if (gst.path.length) gst.path.shift(); if (gst.tight) gst.tight--; if (last) { gst.tight = 0; return true; } continue; }
    let hx = dx / d, hy = dy / d;
    if (!gst.tight && (!last || d > 1)) {   // round whoever is in the way, and no sharp turns
      const [px, py] = aside || (aside = stepAside(g, crowd, gst, hx, hy));
      const p = Math.hypot(px, py), k = p > 0.8 ? 0.8 / p : 1, turn = gst.hx === undefined ? 0 : CROWD.turn;
      hx = (hx + px * k) * (1 - turn) + (gst.hx || 0) * turn; hy = (hy + py * k) * (1 - turn) + (gst.hy || 0) * turn;
      const n = Math.hypot(hx, hy);
      if (n < 0.2 || !open(g, gst.x + hx / n * s, gst.y + hy / n * s)) { hx = dx / d; hy = dy / d; } else { hx /= n; hy /= n; }
    }
    if (!open(g, gst.x + hx * s, gst.y + hy * s)) {
      // Up against a corner they can't cut: find the way again from this tile and take the first steps of it from middle to middle, which is always open.
      const i = tileOf(g, gst), end = gst.spot ? Math.floor(gst.spot[1]) * g.w + Math.floor(gst.spot[0]) : gst.path[gst.path.length - 1], way = gst.tight || !open(g, gst.x, gst.y) ? null : route(g, i, [end], "guest");
      if (!way) { gst.path = []; gst.spot = null; gst.plan = ""; gst.t = 0; gst.tight = 0; return true; }   // the ground changed under them: think again
      gst.path = [i, ...way]; gst.tight = 3; continue;
    } else { gst.x += hx * s; gst.y += hy * s; }
    gst.hx = hx; gst.hy = hy; gst.going = true; face(gst, hx, hy);
  }
  return false;
}
// Which way to lean to get round whoever is in front, heading hx, hy.
function stepAside(g, crowd, gst, hx, hy) {
  let px = 0, py = 0;
  const X = Math.floor(gst.x), Y = Math.floor(gst.y);
  for (let y = Y - 1; y <= Y + 1; y++) for (let x = X - 1; x <= X + 1; x++) {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
    for (let n = crowd.first[y * g.w + x]; n >= 0; n = crowd.next[n]) {
      const m = crowd.all[n];
      const ox = gst.x - m.x, oy = gst.y - m.y, rr = ox * ox + oy * oy, room = gst.party && m.party === gst.party ? CROWD.room * 0.6 : CROWD.room;
      if (rr > room * room || m === gst || ox * hx + oy * hy > 0.1) continue;   // behind them: not in the way
      const side = ox * -hy + oy * hx || (gst.id > m.id ? 1 : -1), k = Math.sign(side) * (1 - Math.sqrt(rr) / room);
      px -= hy * k; py += hx * k;
    }
  }
  return [px, py];
}
// Where each of a party walks, off the middle of it: apart whichever way they're heading.
const ABREAST = [[-0.35, -0.3], [0.35, 0.3], [0.55, -0.45], [-0.6, 0.4], [0, 0.75]];
// Where they mean to pass through tile k of their path: their own side of it, or their spot at the end.
function aim(g, gst, k) {
  const i = gst.path[k];
  if (gst.spot && k >= gst.path.length - 1) return gst.spot;
  const x = i % g.w + 0.5, y = ((i / g.w) | 0) + 0.5;
  if (gst.tight) return [x, y];
  if (gst.party) {   // side by side where there's room for it
    const [px, py] = ABREAST[(gst.id - gst.party) % ABREAST.length], who = gst.party, X = x + px + ((who * 13 % 17) / 16 - 0.5) * 0.4, Y = y + py + ((who * 29 % 19) / 18 - 0.5) * 0.4;
    if (open(g, X, Y)) return [X, Y];
  }
  return [x + ((gst.id * 13 % 17) / 16 - 0.5) * CROWD.lane, y + ((gst.id * 29 % 19) / 18 - 0.5) * CROWD.lane];
}
const far = (g, gst, k) => { const [x, y] = aim(g, gst, k); return Math.hypot(x - gst.x, y - gst.y); };
// People are drawn from the side, front or back. Near a diagonal they keep the one they had, so nobody flickers.
function face(gst, hx, hy) {
  const ax = Math.abs(hx), ay = Math.abs(hy), side = gst.fx ? ax * 1.5 > ay : ax > ay * 1.5;
  gst.fx = side ? Math.sign(hx) : 0; gst.fy = side ? 0 : Math.sign(hy);
  if (gst.fx) gst.face = gst.fx;
}
