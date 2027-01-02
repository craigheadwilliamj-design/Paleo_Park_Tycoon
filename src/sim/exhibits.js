// Regions and exhibits. A region is a 4-connected patch of tiles that aren't fence; one that never reaches
// the map edge is an exhibit. Exhibits are rebuilt after every grid change, keeping their id (and so their name,
// biome and animals) by matching the most overlap with their old tiles.
import { byId } from "./byid.js";
import { W_SHALLOW, W_DEEP, S_PATH, S_BUILDING, COND, ANIMAL, HEAT } from "./config.js";
import { FENCES, BIOMES, BUILDINGS } from "./data.js";
import { neighbours, beside, fenceId, isFence, bldTiles, bldSize, gateTiles } from "./grid.js";
import { newWater } from "./water.js";
import { climateTick } from "./climate.js";

export function findRegions(g) {
  const n = g.w * g.h, region = new Int32Array(n).fill(-1), list = [], near = new Int32Array(4);
  for (let s = 0; s < n; s++) {
    if (region[s] !== -1 || isFence(g, s)) continue;
    const r = { id: list.length, tiles: [], edge: false };
    const stack = [s]; region[s] = r.id;
    while (stack.length) {
      const i = stack.pop(); r.tiles.push(i);
      const x = i % g.w, y = (i / g.w) | 0;
      if (x === 0 || y === 0 || x === g.w - 1 || y === g.h - 1) r.edge = true;
      for (let k = 0, n = beside(g, i, near); k < n; k++) { const j = near[k]; if (region[j] === -1 && !isFence(g, j)) { region[j] = r.id; stack.push(j); } }
    }
    list.push(r);
  }
  return { region, list };
}

// Rebuild state.exhibits and derived.exOf from the grid. The grid's ex layer remembers which exhibit each tile
// last belonged to, so a pen opened for a moment (a wall being replaced) keeps its exhibit when it closes again:
// until then the exhibit waits in state.openPens.
export function rebuildExhibits(state, derived) {
  derived.paved = new Map();   // tile -> the path that runs on under a building (its `under`)
  for (const b of state.buildings) for (const [i, kind] of Object.entries(b.under || {})) derived.paved.set(+i, kind);
  for (const b of state.buildings) if (BUILDINGS[b.type].gate) for (const i of gateTiles(state.grid, b)) derived.paved.set(i, S_PATH);
  derived.gaps = new Map(); derived.slabs = new Map(); derived.vines = new Map(); derived.shade = shadeIn(state);   // (shade: tiles by a tree) tile -> the biggest size that fits through there, and tile -> the basking rock or wallow it can lie on there; vines: tile -> the flat plants lying over it, which the grid knows nothing of
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type]; if (!def.gap && !def.open) continue;
    for (const i of bldTiles(state.grid, b.x, b.y, def, b.rot, true)) { derived.gaps.set(i, def.flat ? 9 : ANIMAL.gapSize); if (def.top) derived.slabs.set(i, b); else if (def.flat) derived.vines.set(i, [...derived.vines.get(i) || [], b]); }
  }
  const g = state.grid, { region, list } = findRegions(g), prev = g.ex, n = g.w * g.h;
  const old = new Map([...state.exhibits, ...(state.openPens || [])].map(e => [e.id, e])), claimed = new Set(), next = [];
  const exOf = new Int32Array(n);
  // Biggest regions pick first, so on a merge the bigger pen's exhibit (and biome) wins.
  const pens = list.filter(r => !r.edge).sort((a, b) => b.tiles.length - a.tiles.length);
  const sea = id => !!BIOMES[old.get(id)?.biome]?.sea, had = new Map(); if (prev) for (const id of prev) if (id) had.set(id, (had.get(id) || 0) + 1);
  for (const r of pens) {
    const votes = new Map();
    if (prev) for (const i of r.tiles) if (prev[i]) votes.set(prev[i], (votes.get(prev[i]) || 0) + 1);
    const ranked = [...votes].sort((a, b) => b[1] - a[1]).map(v => v[0]);
    // A tank opened into a land pen is part of that pen, and waits in openPens with its tiles still its own till its wall is back.
    const land = ranked.some(sea) ? ranked.find(id => !claimed.has(id) && old.has(id) && !sea(id) && votes.get(id) > had.get(id) / 2) : 0;
    const keep = land || ranked.find(id => !claimed.has(id) && old.has(id));
    let e;
    if (keep) { e = old.get(keep); claimed.add(keep); }
    else {
      const from = ranked.length ? old.get(ranked[0]) : null;   // a split half keeps the biome
      e = { id: state.nextId++, name: "Exhibit " + (state.exhibitSeq = (state.exhibitSeq || 0) + 1), biome: from ? from.biome : "none", food: {}, frail: false, water: newWater(from && from.water) };
    }
    for (const i of r.tiles) { exOf[i] = e.id; if (!land || !sea(prev[i])) prev[i] = e.id; }
    next.push(e);
  }
  const remembered = new Set(prev);
  state.openPens = [...old.values()].filter(e => !claimed.has(e.id) && !next.includes(e) && remembered.has(e.id));
  state.exhibits = next;
  derived.exOf = exOf; derived.comfort = undefined; climateTick(state, derived);
  derived.regionOf = region;
  derived.regions = list;
  derived.ex = new Map();
  const tiles = new Map(next.map(e => [e.id, []])); for (let i = 0; i < n; i++) if (exOf[i]) tiles.get(exOf[i]).push(i);   // one look over the map for them all
  for (const e of next) derived.ex.set(e.id, tally(state, derived, e, tiles.get(e.id)));
}

// The tiles in the shade of a tree (`shade`, data.js): those round its foot.
function shadeIn(state) {
  const g = state.grid, r = HEAT.shade, out = new Set();
  for (const b of state.buildings) if (BUILDINGS[b.type].shade) {
    const [w, h] = bldSize(BUILDINGS[b.type], b.rot);
    for (let y = Math.max(0, b.y - r); y < Math.min(g.h, b.y + h + r); y++) for (let x = Math.max(0, b.x - r); x < Math.min(g.w, b.x + w + r); x++) out.add(y * g.w + x);
  }
  return out;
}

// What an exhibit holds, for habitat scores, security and viewing. Never saved.
// tiles: every tile of it, in order.
export function tally(state, derived, e, tiles) {
  const g = state.grid, t = { id: e.id, tiles, land: 0, shallow: 0, deep: 0, fences: [], gates: [], chutes: [], viewing: [], feeders: [], holds: 0, drinkers: [], props: [], shelters: [] };
  const fenceSet = new Set(), viewSet = new Set();
  for (const i of tiles) {
    if (g.water[i] === W_SHALLOW) t.shallow++; else if (g.water[i] === W_DEEP) t.deep++; else t.land++;
    if (g.struct[i] === S_BUILDING) { const b = byId(state.buildings, g.bld[i]); if (b) { const list = BUILDINGS[b.type].feeds ? t.feeders : BUILDINGS[b.type].drinks ? t.drinkers : BUILDINGS[b.type].enrich ? t.props : BUILDINGS[b.type].den ? t.shelters : null; if (list && !list.includes(b.id)) { list.push(b.id); t.holds += BUILDINGS[b.type].feeds || 0; } } }
    for (const j of neighbours(g, i)) if (isFence(g, j)) fenceSet.add(j);
  }
  for (const f of fenceSet) {
    t.fences.push(f);
    if (g.flags[f] & 1) t.gates.push(f);
    if (g.flags[f] & 2) t.chutes.push(f);
    for (const j of neighbours(g, f)) if (g.struct[j] === S_PATH && derived.exOf[j] !== e.id) viewSet.add(j);
  }
  t.viewing = [...viewSet];
  t.security = t.fences.length ? Math.min(...t.fences.map(f => tileTier(state, f))) : 0;
  t.weakest = t.fences.length ? t.fences.reduce((a, b) => (tileTier(state, b) < tileTier(state, a) ? b : a)) : -1;
  t.biome = BIOMES[e.biome] ? e.biome : "none";
  return t;
}

export const condition = c => (c < COND.damaged ? "damaged" : c < COND.worn ? "worn" : "good");

// The most worn fence tile of a pen that's damaged, or -1.
export function worstFence(state, derived, exId) {
  const { cond } = state.grid, t = derived.ex.get(exId);
  return t ? t.fences.reduce((w, i) => cond[i] < COND.damaged && (w < 0 || cond[i] < cond[w]) ? i : w, -1) : -1;
}

// A fence tile's security tier right now. Worn keeps the full tier; Damaged drops one.
// Electric: 6 with power, 2 without, 1 without and Worn. A Damaged electric tile has lost its power.
export function tileTier(state, i) {
  const g = state.grid, f = FENCES[fenceId(g, i)];
  if (!f) return 0;
  const c = condition(g.cond[i]);
  if (f.power) {
    if (c === "damaged" || !state.power.on) return c === "good" ? 2 : 1;
    return f.tier;
  }
  return c === "damaged" ? Math.max(1, f.tier - 1) : f.tier;
}
