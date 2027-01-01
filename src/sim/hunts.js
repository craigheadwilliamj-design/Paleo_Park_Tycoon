// Hunts, fights and what they leave. A hunter stalks its prey, runs it down, strikes, and the two vanish into a cloud of dust: a scrap in
// state.scraps { id, a, b, x, y, t, kind: "hunt" or "fight", stage: "strike", "cloud" or "settle" }. Bitter rivals end up in one too (social.js).
// A hunter goes after people the same way (HUNT.people), whoever's near when it's loose and a keeper on foot when it's in its pen (or, for a stressed swimmer, an aquarist in its water): its hunt and its scrap keep `who`, the person's id, in place of the prey's.
// Every dead animal leaves a pile in state.piles { id, x, y, size, sea, shell, n: meat left, full, until: when it rots }, food for whoever eats meat or fish.
import { DAY_MIN, HUNT, SCRAP, PILE, SPEED, STAFF, CROWD } from "./config.js";
import { SPECIES, gaitOf } from "./data.js";
import { idx, walkable } from "./grid.js";
import { walk, tileOf } from "./movers.js";
import { wayTo, standable, animalsIn, wayOn, swims, stressedAt } from "./animals.js";
import { range, rand, pick } from "./rng.js";
import { quirk, called } from "./quirks.js";

const now = state => state.day * DAY_MIN + state.clock;
export const eatsMeat = sp => ["meat", "fish"].includes(SPECIES[sp].foodType);
// Would this species hunt that one? Anything a size class smaller, and whatever else its data says it hunts.
export const preysOn = (sp, on) => eatsMeat(sp) && (SPECIES[on].size < SPECIES[sp].size || (SPECIES[sp].hunts || []).includes(on));

const names = kinds => kinds.map(k => SPECIES[k].name).join(", ").replace(/, ([^,]*)$/, " and $1");
export const preyFor = (sp, by) => `${SPECIES[sp].name} is prey for ${names(by)}.`;
// What putting this species in with those living in an exhibit, or on their way to it, would set off: who'd hunt it, and whom it would hunt. "" if
// nothing. fresh: nobody of its kind is in there yet, so the player hasn't been told.
export function preyWarning(state, sp, exId) {
  const coming = state.jobs.filter(j => j.kind === "haul" && j.ex === exId).map(j => state.animals.find(a => a.id === j.animal)).filter(Boolean);
  const kinds = [...new Set([...animalsIn(state, exId), ...coming].map(a => a.sp))], by = kinds.filter(k => k !== sp && preysOn(k, sp)), eats = kinds.filter(k => k !== sp && preysOn(sp, k));
  const text = [by.length && preyFor(sp, by), eats.length && `${names(eats)} ${eats.length > 1 ? "are" : "is"} prey for ${SPECIES[sp].name}.`].filter(Boolean).join(" ");
  return { text, fresh: !!text && !kinds.includes(sp) };
}

// ---- piles ----
export function leavePile(state, a) {
  const s = SPECIES[a.sp], n = PILE.meat[s.size];
  state.piles.push({ id: state.nextId++, x: a.x, y: a.y, size: s.size, sea: s.moves === "swim", shell: s.legs === "many", n, full: n, until: now(state) + PILE.rots * DAY_MIN });
}
// How much is left to see: 0 meaty, 1 picked at, 2 bones.
export const pileStage = p => (p.n <= 0 ? 2 : p.n > p.full * PILE.picked ? 0 : 1);
export const pilesIn = (state, derived, exId) => state.piles.filter(p => p.n > 0 && derived.exOf[tileOf(state.grid, p)] === exId);
// A bite out of one. Bones lie about a while longer.
export function eatPile(state, id, want) {
  const p = state.piles.find(p => p.id === id); if (!p) return 0;
  const meal = Math.min(p.n, want); p.n -= meal;
  if (p.n <= 0) p.until = now(state) + PILE.bones * DAY_MIN;
  return meal;
}
// Meat rots to bones, and bones crumble. One that's been built on is gone.
export function pilesTick(state) {
  if (!state.piles.length) return;
  for (const p of state.piles) if (p.n > 0 && p.until <= now(state)) { p.n = 0; p.until = now(state) + PILE.bones * DAY_MIN; }
  state.piles = state.piles.filter(p => p.until > now(state) && !state.grid.struct[tileOf(state.grid, p)]);
}

// ---- hunting ----
const free = b => !b.sp ? edible(b) : !b.crated && !(b.within > 0) && !b.escaped && b.act !== "scrap" && b.act !== "held";
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const preyOf = (state, a) => state.animals.filter(b => b !== a && b.ex === a.ex && free(b) && preysOn(a.sp, b.sp));
// Hunger and boredom together: a fed, busy hunter leaves its pen-mates alone.
export const desire = a => a.need.hunger * HUNT.hunger + a.need.enrich * (1 - HUNT.hunger);
export function huntScore(state, derived, a, food, from = HUNT.from) {
  if (a.escaped || a.ex && peopleNear(state, derived, a).length) return restless(a) && !((a.noHunt || 0) > now(state)) && peopleNear(state, derived, a).length ? HUNT.want + (cross(a) || sour(a) ? a.stress : desire(a)) / 2 : 0;
  if (!a.ex || !eatsMeat(a.sp) || desire(a) < from || (a.noHunt || 0) > now(state)) return 0;
  if (food > 0 && a.need.hunger >= a.need.enrich) return 0;   // plain hungry with a full feeder: it eats
  if (!preyOf(state, a).length || pilesIn(state, derived, a.ex).length) return 0;
  return HUNT.want + desire(a) / 2;
}
// Pen tiles from which it can get its teeth into b.
const lunge = (a, b) => Math.floor((SPECIES[a.sp].body[0] + (b.sp ? SPECIES[b.sp].body[0] : 1)) / 2);
const caught = (a, b, state, derived) => b.sp === undefined && SPECIES[a.sp].snatch?.run && Math.abs(a.x - b.x) >= SPECIES[a.sp].snatch.reach / 2 && Math.abs(a.x - b.x) <= SPECIES[a.sp].snatch.reach + SPECIES[a.sp].snatch.run && Math.abs(a.y - b.y) <= 1.25 && !!spotFor(state, derived, a, b) || !(b.sp === undefined && SPECIES[a.sp].snatch && !SPECIES[a.sp].snatch.leaps && a.hunt.wind > HUNT.wind / 2 && Math.abs(a.x - b.x) < SPECIES[a.sp].snatch.reach / 2) && Math.abs(a.x - b.x) <= lunge(a, b) + 0.25 && Math.abs(a.y - b.y) <= 1.25;
function wayAt(state, derived, a, b) {
  const g = state.grid, gait = a.escaped ? (SPECIES[a.sp].life ? "both" : "land") : gaitOf(a.sp), r = lunge(a, b), x = Math.floor(b.x), y = Math.floor(b.y), at = [];
  for (let v = -1; v <= 1; v++) for (let u = -r; u <= r; u++) {
    if (x + u < 0 || x + u >= g.w || y + v < 0 || y + v >= g.h) continue;
    const i = idx(g, x + u, y + v); if (derived.exOf[i] === a.ex && walkable(g, i, gait)) at.push(i);
  }
  return at.length ? wayTo(state, derived, a, at) : null;
}
// The next stretch of a circle around b, as near to it as the pen allows.
function wayRound(state, derived, a, b) {
  const g = state.grid, S = HUNT.sour, r = lunge(a, b) + S.wide, at = Math.atan2(a.y - b.y, a.x - b.x) + (a.id % 2 ? 1 : -1) * S.turn, x = b.x + r * Math.cos(at), y = b.y + r * Math.sin(at);
  const off = i => Math.hypot(i % g.w + 0.5 - x, ((i / g.w) | 0) + 0.5 - y), here = tileOf(g, a), to = standable(state, derived, a).filter(i => i !== here).sort((i, j) => off(i) - off(j))[0];
  return to === undefined ? [] : wayTo(state, derived, a, [to]) || [];
}
// ---- people ----
// The pen whose people it can get at: its own, or 0, everywhere outside, once it's loose. Someone in a gateway is outside.
const groundOf = a => (a.escaped ? 0 : a.ex), onGround = (state, derived, a, m) => (derived.exOf[tileOf(state.grid, m)] || 0) === groundOf(a);
const manhunter = a => SPECIES[a.sp].danger >= HUNT.people.danger && eatsMeat(a.sp) && SPECIES[a.sp].moves !== "swim";
// One that's not after food: it's had enough, and somebody's too near.
const hasTemper = a => !!(SPECIES[a.sp].snatch && SPECIES[a.sp].snatch.temper), cross = a => hasTemper(a) && a.stress >= HUNT.temper.stress;
// A swimmer leaves an aquarist in its water alone until it's stressed.
export const sour = a => !a.escaped && swims(a.sp) && SPECIES[a.sp].danger >= HUNT.people.danger && a.stress >= stressedAt(a.sp);
// Fair game: grown-ups out in the open. Not the kids, nor anyone on a ride, at a counter or on their way through the gate.
const edible = m => !m.kid && !m.gate && !m.caught && !(m.stage === "desk" && !m.panic);
// In a mood to go for a person, if there's one to get at. soon: or this close to it (points of desire).
export const restless = (a, soon = 0) => cross(a) || sour(a) || manhunter(a) && desire(a) >= HUNT.people.from - soon;
const personOf = (state, id) => state.guests.find(m => m.id === id) || state.staff.find(m => m.id === id);
function peopleNear(state, derived, a) {
  return [...state.guests, ...state.staff].filter(m => edible(m) && gap(a, m) < (hasTemper(a) ? HUNT.temper : HUNT.people).reach && onGround(state, derived, a, m));
}
// One wandering about or working on its fence drops that for a keeper who's walked in. True when it's off after them.
export function turnOn(state, derived, bus, a) {
  if (a.escaped || !a.ex || !state.staff.some(m => onGround(state, derived, a, m)) || !huntScore(state, derived, a, 0) || !startManhunt(state, derived, bus, a)) return false;
  a.act = "hunt"; delete a.fence; return true;
}
// within: as for startHunt.
function startManhunt(state, derived, bus, a, within = 0) {
  const near = peopleNear(state, derived, a).filter(m => !within || gap(a, m) <= lunge(a, m) + within).sort((p, q) => gap(a, p) - gap(a, q)).slice(0, 12);
  const ease = m => gap(a, m) - (near.some(o => o !== m && gap(o, m) < HUNT.people.alone) ? 0 : HUNT.easy);
  for (const m of near.sort((p, q) => ease(p) - ease(q)).slice(0, 4)) {
    const path = wayAt(state, derived, a, m); if (!path) continue;
    a.path = path; a.t = HUNT.stalk; const mad = hasTemper(a); a.hunt = { who: m.id, run: mad || within > 0, wind: mad ? HUNT.temper.wind : HUNT.wind, look: mad ? 0 : HUNT.look }; if (sour(a) && !mad && !within) { a.hunt.circle = HUNT.sour.circle; a.path = []; if (m.x !== a.x) a.face = m.x > a.x ? 1 : -1; }
    bus.emit("notify", { text: `${called(a)} is ${mad ? "charging" : a.hunt.circle ? "circling" : sour(a) ? "attacking" : "hunting"} ${m.role ? m.name : mad ? "a guest" : "guests"}.`, urgent: true });
    return true;
  }
  return false;
}
// Is this one charging at somebody, and how near does it have to be before people run from it?
export const charging = a => !!(a.act === "hunt" && a.hunt && a.hunt.who && a.hunt.run);
export const panicFrom = a => STAFF.panicTiles + (charging(a) ? lunge(a, {}) : 0);
// Got them. Everyone who saw it runs.
function killPerson(state, bus, a, m, sight = true) {
  const P = HUNT.people, S = HUNT.sour, mad = hasTemper(a), upset = !a.escaped && swims(a.sp);
  a.act = "idle"; a.t = HUNT.pant / 4; a.noHunt = now(state) + range(state, ...(mad ? HUNT.temper : upset ? S : P).every);
  if (upset) a.stress = Math.max(0, a.stress - S.calm);
  if (mad) a.stress = Math.max(0, a.stress - HUNT.temper.calm); else a.need.hunger = Math.max(0, a.need.hunger - 100 * P.meat / SPECIES[a.sp].food); a.need.enrich = Math.max(0, a.need.enrich - P.fun);
  for (const o of state.guests) if (o !== m && (gap(o, m) < P.seen || upset && o.plan === "watch" && o.at === a.ex && !o.path.length)) o.fright = sight;   // all along the glass
  bus.emit("personDied", { id: m.id, by: a.id });
}

// Off after the easiest one it can get to: near, sick or on its own. within: only one that close, tiles, and it's running from the start.
export function startHunt(state, derived, bus, a, within = 0) {
  if (a.escaped || a.ex && peopleNear(state, derived, a).length && (cross(a) || sour(a) || manhunter(a))) { if (startManhunt(state, derived, bus, a, within)) return true; if (a.escaped) return false; }
  const all = preyOf(state, a).filter(b => !within || gap(a, b) <= lunge(a, b) + within), alone = b => (animalsIn(state, b.ex).some(o => o !== b && o.sp === b.sp && gap(o, b) < HUNT.alone) ? 0 : HUNT.easy);
  const ease = b => gap(a, b) + b.health / 100 * HUNT.easy - alone(b);
  for (const b of all.map(b => [ease(b), b]).sort((p, q) => p[0] - q[0]).map(p => p[1])) {
    const path = wayAt(state, derived, a, b); if (!path) continue;
    a.path = path; a.t = HUNT.stalk; a.hunt = { prey: b.id, run: within > 0, wind: HUNT.wind, look: HUNT.look };
    bus.emit("notify", { text: `${called(a)} is hunting ${called(b)}.`, urgent: true });
    return true;
  }
  return false;
}
const give = (state, a, rest) => { a.path = []; a.act = "idle"; a.t = rest; a.noHunt = now(state) + range(state, ...(a.hunt && a.hunt.who ? swims(a.sp) ? HUNT.sour : HUNT.people : HUNT).every); delete a.hunt; };
const pace = a => SPEED.animal * (SPECIES[a.sp].speed || 1) * quirk(a, "walk");
// A step of the hunt, or of running from one. Returns true while it has the animal busy.
export function huntTick(state, derived, a, dt) {
  if (a.act === "scrap" || a.act === "snatch") return true;
  if (a.act === "flee") return fleeTick(state, derived, a, dt);
  if (a.act !== "hunt") return false;
  const h = a.hunt, b = h && (h.who ? personOf(state, h.who) : state.animals.find(b => b.id === h.prey)), P = h && h.who && HUNT.people;
  if (P && a.ex && !a.escaped && b && !onGround(state, derived, a, b)) { give(state, a, 1); a.noHunt = now(state) + range(state, ...(swims(a.sp) ? HUNT.sour : P).dodged); return true; }   // the keeper made it out of the gate
  if (!b || !free(b) || (P ? !onGround(state, derived, a, b) : b.ex !== a.ex || a.escaped)) { a.path = []; a.act = "idle"; a.t = 1; delete a.hunt; return true; }   // sold, crated, or another got it first
  const near = P && h.run && !caught(a, b, state, derived) && [...state.guests, ...state.staff].find(m => edible(m) && caught(a, m, state, derived) && onGround(state, derived, a, m));   // whoever gets in the way of a charge will do
  if (near && seize(state, derived, a, near)) return true;
  if (h.circle > 0) {   // round and round them, before it goes in
    if ((h.circle -= dt) <= 0) { h.look = 0; a.path = []; } else { if (!a.path.length) a.path = wayRound(state, derived, a, b); walk(state.grid, a, pace(a) * P.stalk, dt); return true; }
  }
  if (caught(a, b, state, derived)) { if (!P) scrap(state, a, b, "hunt"); else if (!seize(state, derived, a, b)) give(state, a, HUNT.pant); return true; }
  if (!h.run && gap(a, b) < lunge(a, b) + HUNT.rush) { h.run = true; h.look = 0; }
  if (h.run && !P) scare(state, a, b);
  if (h.run ? (h.wind -= dt) <= 0 : (a.t -= dt) <= 0) { give(state, a, HUNT.pant); return true; }   // out of breath: it got away
  if ((h.look -= dt) <= 0 || !a.path.length) {
    const path = wayAt(state, derived, a, b); if (!path) { give(state, a, HUNT.pant); return true; }
    a.path = path; h.look = h.run ? 1 : HUNT.look;
  }
  walk(state.grid, a, P ? (h.run ? Math.max(pace(a) * HUNT.sprint, SPEED.guest * CROWD.run * P.sprint) : pace(a) * P.stalk) : pace(a) * (h.run ? HUNT.sprint : 1), dt);
  return true;
}
// The prey bolts, and so does anyone near who'd be next.
function scare(state, a, b) {
  for (const c of preyOf(state, a)) if (c === b || gap(a, c) < lunge(a, c) + HUNT.scare) {
    if (c.act !== "flee") { c.act = "flee"; c.path = []; delete c.look; delete c.waits; delete c.fence; delete c.spat; delete c.hunt; }
    c.from = a.id; c.t = HUNT.calm;
  }
}
function fleeTick(state, derived, a, dt) {
  const from = state.animals.find(b => b.id === a.from);
  if ((a.t -= dt) <= 0 || !from || a.escaped) { a.path = []; delete a.from; a.act = "idle"; a.t = 0; return true; }
  if (!a.path.length) {   // of a few spots, the one furthest from the hunter that isn't past it
    const g = state.grid, spots = standable(state, derived, a), look = Array.from({ length: Math.min(spots.length, 14) }, () => pick(state, spots));
    const worth = i => { const x = i % g.w + 0.5 - a.x, y = ((i / g.w) | 0) + 0.5 - a.y, d = Math.hypot(x, y) || 1, fx = from.x - a.x, fy = from.y - a.y, f = Math.hypot(fx, fy) || 1;
      return Math.hypot(x - fx, y - fy) - 12 * Math.max(0, (x * fx + y * fy) / (d * f)) - (d < 3 ? 6 : 0); };
    const to = look.sort((i, j) => worth(j) - worth(i))[0];
    if (to !== undefined) a.path = wayTo(state, derived, a, [to]) || [];
  }
  walk(state.grid, a, pace(a) * HUNT.flee, dt, wayOn(SPECIES[a.sp]));
  return true;
}

// ---- scraps ----
export function scrap(state, a, b, kind) {
  for (const [p, q] of [[a, b], [b, a]]) {
    p.act = "scrap"; p.path = []; p.t = 0; if (q.x !== p.x) p.face = q.x > p.x ? 1 : -1;
    for (const k of ["hunt", "from", "spat", "look", "waits", "fence"]) delete p[k];
  }
  state.scraps.push({ id: state.nextId++, a: a.id, b: b.id, x: a.x + (b.x - a.x) * (kind === "hunt" ? 0.65 : 0.5), y: Math.max(a.y, b.y), kind, stage: "strike", t: SCRAP.strike });
}
// The same with a person, who can't get away once it has them.
function seize(state, derived, a, m) {
  if (m.x !== a.x) a.face = m.x > a.x ? 1 : -1;
  const to = SPECIES[a.sp].snatch && spotFor(state, derived, a, m); if (!to && hasTemper(a)) return false;   // no room to swing
  a.act = to ? "snatch" : "scrap"; a.path = []; a.t = 0; delete a.hunt; if (to) a.face = to[2];
  m.caught = a.id; m.path = []; m.going = false;
  const c = { id: state.nextId++, a: a.id, b: 0, who: m.id, x: a.x + (m.x - a.x) * 0.65, y: Math.max(a.y, m.y), kind: to ? "snatch" : "person", stage: "strike", t: to ? SCRAP.lineUp : SCRAP.strike };
  if (to) { c.to = to; if (to[4]) c.t = to[4]; if (to[3]) { c.back = to[3]; if (to[5]) { c.leap = to[5]; c.row = to[6]; c.sp = a.sp; } if (to[7] !== undefined) c.last = to[7]; m.fx = to[4] ? to[2] : -to[2]; if (to[4]) m.face = to[2]; m.fy = 0; m.backs = 1; } }
  state.scraps.push(c); return true;
}
// Where it has to stand to pick them up the way its scene shows, and facing which way, if there's room there. With shoo, one who's too close
// backs away to where it wants them (the last item) sooner than it steps back itself.
function spotFor(state, derived, a, m) {
  const S = SPECIES[a.sp].snatch, g = state.grid, y = m.y - 0.25, way = a.face || 1;
  const tile = (x, y) => x >= 0 && x < g.w && y >= 0 ? idx(g, Math.floor(x), Math.floor(y)) : -1, clear = i => i >= 0 && (derived.exOf[i] || 0) === groundOf(a) && walkable(g, i, "land");
  const toward = Math.sign(m.x - a.x) || way, far = a.x + toward * S.reach;
  if (S.run) {   // on the run, both of them: they make off straight ahead of it, and it puts on speed till its first step in the scene lands on them. The last item is how long that takes
    const v = SPEED.guest * CROWD.run, [, lunge, leap] = S.steps[0], short = Math.abs(m.x - a.x) - (S.reach + leap - v * lunge);
    const mins = short > 0 ? Math.max(0.4, short / (S.surge - v)) : Math.min(1.2, Math.max(0.4, -short)), by = v * mins * (short > 0 ? 1 : HUNT.people.sprint) + Math.max(0, short), x = a.x + toward * by, goes = m.x + toward * (by - short);   // one who's too near bolts, so it never has to slow down
    const spare = S.onward ? S.steps.at(-1)[2] : 0, need = x + toward * (S.steps.reduce((n, [, , by]) => n + by, 0) - spare + (S.ahead || S.reach));   // all of it clear, as far as where they land
    const open = u => clear(tile(u, y)) && clear(tile(u, m.y));
    for (let u = a.x; toward * (need - u) > 0; u += toward * 0.5) if (!open(u)) return null;
    if (!spare) return [x, y, toward, goes, mins];
    let on = 0; while (on < spare && open(need + toward * (on + 0.5))) on += 0.5;
    return [x, y, toward, goes, mins, 0, 0, Math.min(1, on / spare)];
  }
  if (S.leaps) return m.role === "aquarist" ? leapFor(g, derived, a, m, S, toward) : null;   // those scenes are of a diver; anyone wading in a pond gets the cloud
  if (S.shoo && toward * (far - m.x) > 0 && clear(tile(a.x, y))) {
    let ok = true; for (let x = m.x; ok && toward * (far - x) > 0; x += toward * 0.5) ok = clear(tile(x, m.y));
    if (ok && clear(tile(far, m.y))) return [a.x, y, toward, far];
  }
  for (const face of S.temper ? [way, -way] : [way]) {
    const x = m.x - face * S.reach;
    if (clear(tile(x, y))) return [x, y, face];
  }
  return null;
}
// In a tank: they swim on ahead of it, out into the open if that's anywhere near (S.open tiles from the front wall, or half that, whose rail would hide the best of it), as far as the scene starts from,
// with room in front for the longest of its leaps that fits, and S.room more beyond it if a good leap leaves that. The last two items are that leap, and the row they swim to.
function leapFor(g, derived, a, m, S, way) {
  const wet = (x, y) => { const i = x >= 0 && x < g.w && y >= 0 && y < g.h ? idx(g, Math.floor(x), Math.floor(y)) : -1; return i >= 0 && derived.exOf[i] === a.ex && walkable(g, i, "swim"); };
  const clear = (from, to, y) => { for (let x = from; way * (to - x) > 0; x += way * 0.5) if (!wet(x, y)) return false; return wet(to, y); };
  for (const open of [S.open, S.open / 2, 0]) for (const room of S.room ? [S.room, 0] : [0]) for (const leap of room ? S.leaps.slice(0, 3) : S.leaps) for (const back of [0, 1, 2, 3, 4]) for (let up = 0; up <= 12; up += 0.5) {
    const x = a.x - way * back, y = m.y + S.under - up, far = x + way * S.reach, row = y - S.under; if (way * (far - m.x) < 0 || !wet(x, y + open)) continue;
    if (clear(x, x + way * leap, y) && clear(m.x, far + way * (leap + room), row) && wet(m.x, (m.y + row) / 2) && wet(a.x, (a.y + y) / 2)) return [x, y, way, far, Math.max(0.6, Math.hypot(far - m.x, m.y - row) / S.surge, Math.hypot(x - a.x, y - a.y) / S.surge), leap, row];
  }
  return null;
}
// Two bitter rivals in a bad way stop squabbling and mean it.
export const badBlood = (a, b, feeling) => feeling <= SCRAP.hate && Math.max(a.stress, b.stress) >= SCRAP.stress;
export function scrapsTick(state, bus, dt) {
  for (const c of state.scraps) {
    if (c.kind === "person") { mauling(state, bus, c, dt); continue; }
    if (c.kind === "snatch") { snatching(state, bus, c, dt); continue; }
    const a = state.animals.find(m => m.id === c.a), b = state.animals.find(m => m.id === c.b);
    if (c.stage !== "settle" && !(a && b && a.act === "scrap" && b.act === "scrap")) {   // one was crated, sold or has died: it's off
      for (const m of [a, b]) if (m && m.act === "scrap") { m.act = "idle"; m.t = 1; }
      c.stage = "settle"; c.t = SCRAP.settle; continue;
    }
    if (c.stage === "strike" && c.t <= SCRAP.pounce) pounce(state, c, a, b, dt);
    if ((c.t -= dt) > 0) continue;
    if (c.stage === "strike") { c.stage = "cloud"; c.t = SCRAP.cloud; }
    else if (c.stage === "cloud") { c.stage = "settle"; c.t = SCRAP.settle; (c.kind === "hunt" ? kill : settleFight)(state, bus, a, b); }
    else c.done = true;
  }
  if (state.scraps.some(c => c.done)) state.scraps = state.scraps.filter(c => !c.done);
}
// One with a scene of its own: it steps into place, then the scene runs. c.victim is who they were, for the view, once they're gone.
function snatching(state, bus, c, dt) {
  if (c.stage === "after") { if ((c.t -= dt) <= 0) c.done = true; return; }   // it has swum off: only what it spat out is left
  const a = state.animals.find(m => m.id === c.a), m = c.who && personOf(state, c.who);
  if (!a || a.act !== "snatch" || !c.victim && !(m && m.caught === a.id)) {   // darted in time, or they've gone
    if (a && a.act === "snatch") { a.act = "idle"; a.t = 1; }
    if (m) { m.caught = m.backs = undefined; }
    c.done = true; return;
  }
  if (c.stage === "strike") {
    const to = c.to || [a.x, a.y], k = Math.min(1, dt / c.t);
    a.x += (to[0] - a.x) * k; a.y += (to[1] - a.y) * k; if (c.back) m.x += (c.back - m.x) * k; if (c.row) m.y += (c.row - m.y) * k;
    if ((c.t -= dt) > 1e-9) return;
    dt = SPECIES[a.sp].snatch.steps ? -Math.min(0, c.t) : 0; c.stage = "snatch"; m.backs = undefined; c.t = SPECIES[a.sp].snatch.mins; c.x = a.x; c.y = a.y;   // one on the run doesn't break stride
    if (!dt) return;
  }
  c.t -= dt; if (SPECIES[a.sp].snatch.steps) a.x = c.x + a.face * strideOf(SPECIES[a.sp].snatch, SPECIES[a.sp].snatch.mins - Math.max(0, c.t), c.last) * (c.leap || 1);
  if (!c.victim && c.t <= SPECIES[a.sp].snatch.mins - SPECIES[a.sp].snatch.down) { c.victim = { id: m.id, role: m.role || "", look: m.look || 0 }; c.who = 0; const { scene } = SPECIES[a.sp].snatch; killPerson(state, bus, a, m, scene === "eat" || scene); a.act = "snatch"; }
  if (c.t <= 0) { const { after, turns } = SPECIES[a.sp].snatch; a.act = "idle"; a.t = 1; if (after) { c.stage = "after"; c.t += after; } else c.done = true; if (turns) a.face = -a.face; }
}
// How far one that moves about in its scene (snatch.steps) has come, tiles, so many park minutes in. stops: that step slows to a halt. last: how much of the last step there's room for.
export const strideOf = (S, mins, last = 1) => S.steps.reduce((n, [from, to, by, stops], i) => { const u = Math.min(1, Math.max(0, (mins - from) / (to - from))); return n + by * (i === S.steps.length - 1 ? last : 1) * (stops ? 1 - (1 - u) ** 2 : u); }, 0);
function mauling(state, bus, c, dt) {
  const a = state.animals.find(m => m.id === c.a), m = personOf(state, c.who);
  if (c.stage !== "settle" && !(a && m && a.act === "scrap" && m.caught === a.id)) {   // it was darted in time, or they've gone
    if (a && a.act === "scrap") { a.act = "idle"; a.t = 1; }
    if (m) m.caught = undefined;
    c.stage = "settle"; c.t = SCRAP.settle; return;
  }
  if (c.stage === "strike" && c.t <= SCRAP.pounce) pounce(state, c, a, m, dt);
  if ((c.t -= dt) > 0) return;
  if (c.stage === "strike") { c.stage = "cloud"; c.t = SCRAP.cloud; }
  else if (c.stage === "cloud") { c.stage = "settle"; c.t = SCRAP.settle; killPerson(state, bus, a, m); }
  else c.done = true;
}
// The hunter leaps onto its prey, or two rivals at each other, so the cloud closes over both.
function pounce(state, c, a, b, dt) {
  const g = state.grid, dx = b.x - a.x, step = Math.abs(dx) > 1 ? dx * (1 - SCRAP.close ** (Math.min(dt, c.t) / SCRAP.pounce)) : 0;
  const move = (m, x) => { const i = tileOf(g, { x, y: m.y }); if (walkable(g, i, gaitOf(m.sp))) m.x = x; };
  if (c.kind !== "fight") move(a, a.x + step); else { move(a, a.x + step / 2); move(b, b.x - step / 2); }
}
function kill(state, bus, a, b) {
  // What's left of it lies at the hunter's mouth, if that's still in the pen.
  const g = state.grid, mouth = Math.floor(a.x) + a.face * (Math.floor(SPECIES[a.sp].body[0] / 2) + 1) + 0.5, i = tileOf(g, { x: mouth, y: a.y }), from = tileOf(g, b);
  const step = Math.sign(i % g.w - from % g.w); let clear = Math.floor(a.y) === Math.floor(b.y);
  for (let x = from % g.w; clear && x !== i % g.w; x += step) clear = walkable(g, from - from % g.w + x + step, gaitOf(a.sp));
  if (clear) b.x = mouth;
  a.act = "idle"; a.t = 1; a.need.enrich = Math.max(0, a.need.enrich - HUNT.fun);
  bus.emit("animalDied", { animal: b.id, by: a.id });
}
// Both come out hurt, the loser worse. Only one who went in weak dies of it.
function settleFight(state, bus, a, b) {
  const might = m => m.health * (0.6 + 0.8 * rand(state)), [won, lost] = might(a) >= might(b) ? [a, b] : [b, a];
  won.health = Math.max(1, won.health - range(state, ...SCRAP.winner)); lost.health = Math.max(0, lost.health - range(state, ...SCRAP.loser));
  for (const m of [won, lost]) { m.act = "idle"; m.t = 2; m.need.enrich = Math.max(0, m.need.enrich - HUNT.fun); }
  if (lost.health <= 0) bus.emit("animalDied", { animal: lost.id, by: won.id });
  else bus.emit("notify", { text: `${called(won)} hurt ${called(lost)} in a fight.`, urgent: true });
}
