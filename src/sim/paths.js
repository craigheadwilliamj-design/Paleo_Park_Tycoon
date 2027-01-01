// Routing. Breadth-first search over the tiles a mover may stand on, to the nearest of a set of goal tiles.
// Maps are small (a few thousand tiles), so plain BFS is fast enough and finds the nearest goal for free.
// Animals (diag) also step diagonally: a Dijkstra search with diagonal steps costing about 1.4, so routes
// run straight and only go diagonal where it's shorter.
import { walkable, beside as around } from "./grid.js";

// Returns the tile list from start (exclusive) to the nearest goal (inclusive), [] if already there, or null.
// Goals must be tiles the mover can stand on (the tile beside a feeder, not the feeder).
// allow(i) can narrow the walkable tiles further (an animal stays in its exhibit, a keeper keeps out of a dangerous pen).
// cost(i), with diag: times the usual effort of stepping onto a tile, 1 or more.
export function route(g, start, goals, who, allow, diag = false, cost = null) {
  const goal = goals instanceof Set ? goals : new Set(goals);
  if (!goal.size) return null;
  if (goal.has(start)) return [];
  if (diag) return route8(g, start, goal, who, allow, cost);
  const from = new Int32Array(g.w * g.h).fill(-1), queue = [start], beside = new Int32Array(4);
  from[start] = start;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    for (let k = 0, n = around(g, i, beside); k < n; k++) {
      const j = beside[k];
      if (from[j] !== -1 || !walkable(g, j, who) || (allow && !allow(j))) continue;
      from[j] = i;
      if (goal.has(j)) {
        const path = [j];
        for (let k = i; k !== start; k = from[k]) path.push(k);
        return path.reverse();
      }
      queue.push(j);
    }
  }
  return null;
}
// Steps from start to every tile a mover can walk to, -1 where it can't: one search answers for many goals.
export function flood(g, start, who, allow) {
  const dist = new Int32Array(g.w * g.h).fill(-1), queue = [start], beside = new Int32Array(4);
  dist[start] = 0;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], next = dist[i] + 1;
    for (let k = 0, n = around(g, i, beside); k < n; k++) {
      const j = beside[k];
      if (dist[j] !== -1 || !walkable(g, j, who) || (allow && !allow(j))) continue;
      dist[j] = next; queue.push(j);
    }
  }
  return dist;
}

// Eight-way routing for animals. A diagonal step needs both tiles it passes between to be open too, so
// nothing cuts a fence corner or squeezes between two blocked tiles. Costs: 10 straight, 14 diagonal.
const DX = [-1, 1, 0, 0, -1, 1, -1, 1], DY = [0, 0, -1, 1, -1, -1, 1, 1], STEP = [10, 10, 10, 10, 14, 14, 14, 14];
function route8(g, start, goal, who, allow, effort) {
  const { w, h } = g, n = w * h, cost = new Float64Array(n).fill(-1), from = new Int32Array(n);
  const open = new Uint8Array(n);   // 0 not looked at yet, 1 open, 2 blocked
  const ok = i => (open[i] || (open[i] = walkable(g, i, who) && (!allow || allow(i)) ? 1 : 2)) === 1;
  // Binary min-heap on cost: what each entry costs, and its tile.
  const costs = [0], tiles = [start]; let size = 1;
  const push = (c, i) => {
    let k = size++;
    while (k) { const p = (k - 1) >> 1; if (costs[p] <= c) break; costs[k] = costs[p]; tiles[k] = tiles[p]; k = p; }
    costs[k] = c; tiles[k] = i;
  };
  const drop = () => {   // take the top off
    const c = costs[--size], i = tiles[size]; let k = 0;
    for (;;) {
      const l = 2 * k + 1, r = l + 1; let m = k, least = c;
      if (l < size && costs[l] < least) { m = l; least = costs[l]; }
      if (r < size && costs[r] < least) m = r;
      if (m === k) break;
      costs[k] = costs[m]; tiles[k] = tiles[m]; k = m;
    }
    costs[k] = c; tiles[k] = i;
  };
  cost[start] = 0; from[start] = start;
  while (size) {
    const c = costs[0], i = tiles[0]; drop();
    if (c > cost[i]) continue;
    if (goal.has(i)) {
      const path = [];
      for (let k = i; k !== start; k = from[k]) path.push(k);
      return path.reverse();
    }
    const x = i % w, y = (i / w) | 0;
    for (let d = 0; d < 8; d++) {
      const dx = DX[d], dy = DY[d], nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx, had = cost[j];
      if (!ok(j)) continue;
      if (had !== -1 && had <= c + STEP[d]) continue;   // effort only adds to it
      const nc = c + (effort ? STEP[d] * effort(j) : STEP[d]);
      if (had !== -1 && had <= nc) continue;
      if (dx && dy && (!ok(y * w + nx) || !ok(ny * w + x))) continue;
      cost[j] = nc; from[j] = i; push(nc, j);
    }
  }
  return null;
}
