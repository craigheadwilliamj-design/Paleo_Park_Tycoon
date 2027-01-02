// Shelters (`den`, data.js): solid buildings with a doorway at one end. An animal walks up to the doorstep and in through it side on, and is out of
// sight till it comes out again the same way. It keeps its place on the map, the doorstep, all the while: a.den is the shelter it's heading
// for or in, a.within how far in it is (0 to 1, left out while it's outside) and a.gone how far that is from the doorstep when it's all the way in, tiles.
import { byId } from "./byid.js";
import { SPEED, DEN } from "./config.js";
import { SPECIES, BUILDINGS, gaitOf } from "./data.js";
import { idx, inside, walkable, bldSize, posed } from "./grid.js";
import { tileOf } from "./movers.js";
import { bodyTiles } from "./body.js";
import { rivalsOf } from "./social.js";
import { quirk } from "./quirks.js";

export const indoors = a => a.within > 0;       // on its way through the door, or in
export const hidden = a => a.within >= 1;       // out of sight
// How much of it guests can see, 0 to 1 (a.view: how well a tank shows it, water.js).
export const seen = a => (hidden(a) ? 0 : a.view ?? 1);

const denOf = (state, id) => { const b = byId(state.buildings, id); return b && BUILDINGS[b.type].den ? b : undefined; };
const fitsIn = (b, sp) => BUILDINGS[b.type].den.size >= (SPECIES[sp].den ?? SPECIES[sp].size);   // den: it's built low, and gets into a smaller one than its size says
const densIn = (state, t) => state.buildings.filter(b => t.shelters.includes(b.id));
// Is there a shelter in the pen that takes this species at all? And room in them all for n animals?
export const hasShelter = (state, t, sp) => densIn(state, t).some(b => fitsIn(b, sp));
export const roomFor = (state, t, n) => densIn(state, t).reduce((k, b) => k + BUILDINGS[b.type].den.holds, 0) >= n;

// Which side its animals come and go by: 1 east (rot 0, and 3 seen from its end), -1 west (2 and 1). End-on, the doorway itself is round that side. Animals are only ever side on, so nothing goes in from above or below. And where the dark of it begins, x in tiles: nothing shows past that.
export const doorway = b => (b.rot === 1 || b.rot === 2 ? -1 : 1);
const footRow = b => b.y + bldSize(BUILDINGS[b.type], b.rot)[1] - 1 - (posed(BUILDINGS[b.type], b.rot).den.up || 0);   // the row its doorstep is on (up: that many from the bottom)
export const doorLine = b => { const def = BUILDINGS[b.type], [w] = bldSize(def, b.rot), { den } = posed(def, b.rot); return doorway(b) > 0 ? b.x + w - den.door : b.x + den.door; };
// The tile just outside the doorway, or -1 off the map.
export function doorstep(g, b) { const u = doorway(b) > 0 ? b.x + bldSize(BUILDINGS[b.type], b.rot)[0] : b.x - 1, v = footRow(b); return inside(g, u, v) ? idx(g, u, v) : -1; }

// Where one stands to go in: straight out from the doorway, its nose at the wall if there's the room, else closer, and further back
// behind whoever's there already (crowd: how much of the others are on a tile), so they go in one after another. -1 if it can't get there.
function stepFor(state, derived, a, b, crowd) {
  const g = state.grid, dir = doorway(b), body = bodyTiles(derived.ex.get(a.ex), a.sp), far = Math.ceil(SPECIES[a.sp].body[0] / 2); let i = doorstep(g, b), any = -1, best = -1;
  if (i < 0) return -1;
  for (let k = 1; k <= far * (1 + DEN.queue) && derived.exOf[i] === a.ex && walkable(g, i, gaitOf(a.sp)); k++, i += dir) {
    if (k <= far) { any = i; if (body.has(i)) best = i; }
    if (k >= far && body.has(i) && !crowd(i)) return i;
  }
  return best >= 0 ? best : any;
}
const others = (state, a, b) => state.animals.filter(o => o !== a && !o.crated && o.den === b.id);
const takes = (state, a, b) => { const in_ = others(state, a, b); return in_.length < BUILDINGS[b.type].den.holds && !rivalsOf(state, a).some(r => in_.includes(r)); };
// The shelters it could go into just now: a Map, the tile to stand on -> the shelter.
export function densFor(state, derived, a, crowd) {
  const t = !a.escaped && derived.ex.get(a.ex), out = new Map(); if (!t) return out;
  for (const b of densIn(state, t)) if (fitsIn(b, a.sp) && takes(state, a, b)) { const i = stepFor(state, derived, a, b, crowd); if (i >= 0) out.set(i, b); }
  return out;
}

const STAYS = ["shelter", "rest", "cool"];   // what it can do in there; anything else and it comes out first
export function leaveDen(a) { delete a.den; delete a.within; delete a.gone; }
// Its shelter was sold, moved or turned, or the ground changed: it's standing outside.
export function checkDens(state) {
  const g = state.grid;
  for (const a of state.animals) if (a.den) {
    const b = denOf(state, a.den), off = b && (a.x - 0.5 - doorstep(g, b) % g.w) * doorway(b);
    if (!b || indoors(a) && (Math.floor(a.y) !== footRow(b) || off < 0)) leaveDen(a);
  }
}
// Through the doorway, in or out. True while that's all it's doing.
export function denTick(state, a, dt) {
  if (!a.den) return false;
  const stays = STAYS.includes(a.act) && !a.path.length && !a.escaped;
  if (!indoors(a)) {
    if (a.path.length) return false;
    const b = denOf(state, a.den);
    if (!stays || !b || !takes(state, a, b) || Math.floor(a.y) !== footRow(b)) { leaveDen(a); if (stays) a.t = 0; return false; }
    a.gone = doorLine(b) - doorway(b) * (SPECIES[a.sp].body[0] / 2 + 1) - a.x; a.within = 0;
  }
  if (stays && hidden(a)) return false;
  if (hidden(a) && others(state, a, { id: a.den }).some(o => indoors(o) && !hidden(o) && o.within > DEN.clear)) return true;   // after you
  const step = SPEED.animal * (SPECIES[a.sp].speed || 1) * quirk(a, "walk") * DEN.brisk * dt / Math.abs(a.gone);
  a.face = Math.sign(a.gone) * (stays ? 1 : -1); a.fx = a.face; a.fy = 0;
  a.within = Math.min(1, a.within + (stays ? step : -step));
  if (a.within > 0) return true;
  leaveDen(a); return false;
}
