// Information Boards and Park Maps (`sign`, data.js), read from the path at their front. A board teaches whoever looks at an exhibit beside it: more research
// points from them. Guests who pass a map know the way for a while and tire slower. Two in one place are no better than one.
import { BUILDINGS } from "./data.js";
import { SIGNS, DAY_MIN, S_PATH } from "./config.js";
import { pathsBeside } from "./shops.js";
import { effect } from "./science.js";
import { tileOf } from "./movers.js";

const near = (g, i, j, r) => Math.hypot(i % g.w - j % g.w, ((i / g.w) | 0) - ((j / g.w) | 0)) <= r + 0.4;
// The exhibits a board here is beside: those with a place to watch from within reach of its front.
export function boardPens(state, derived, b) {
  const front = pathsBeside(state, b);
  return state.exhibits.filter(e => derived.ex.get(e.id)?.viewing.some(i => front.some(j => near(state.grid, i, j, SIGNS.board.reach)))).map(e => e.id);
}
// The path tiles a map here can be read from.
export function mapTiles(state, b) {
  const g = state.grid, r = SIGNS.map.reach, out = new Set();
  for (const j of pathsBeside(state, b)) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const X = j % g.w + x, Y = ((j / g.w) | 0) + y, i = Y * g.w + X;
    if (X >= 0 && Y >= 0 && X < g.w && Y < g.h && g.struct[i] === S_PATH && near(g, i, j, r)) out.add(i);
  }
  return [...out];
}
// { pens: exhibit -> its board, tiles: path tile -> its map }: made once, until the ground changes (world.changed).
function signs(state, derived) {
  if (derived.signs) return derived.signs;
  const pens = new Map(), tiles = new Map();
  for (const b of state.buildings) {
    const { sign } = BUILDINGS[b.type];
    if (sign === "board") for (const id of boardPens(state, derived, b)) { if (!pens.has(id)) pens.set(id, b); }
    if (sign === "map") for (const i of mapTiles(state, b)) if (!tiles.has(i)) tiles.set(i, b);
  }
  return derived.signs = { pens, tiles };
}
// A guest has looked at this exhibit: how much more they learned from the board beside it, as a share. 0 without one.
export function readBoard(state, derived, exId) {
  const b = signs(state, derived).pens.get(exId); if (!b) return 0;
  b.uses.today++;
  return SIGNS.board.learn + effect(state, "learn");
}
// How fast a guest tires, times the usual. m.way: until when they know the way.
export function wayfinding(state, derived, m) {
  const now = state.day * DAY_MIN + state.clock, b = signs(state, derived).tiles.get(tileOf(state.grid, m));
  if (b && !m.gate) { if (!(m.way > now)) b.uses.today++; m.way = now + SIGNS.map.mins; }
  return m.way > now ? 1 - SIGNS.map.tiredCut : 1;
}
