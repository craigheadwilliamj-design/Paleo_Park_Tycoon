// The whole roster, played: each species is found by drone, its genome completed, cloned, let out of its crate into a pen of its own, and lives there two days
// with a keeper and guests. Split four ways (life-1 to life-4.test.js) so the runner works on them side by side.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newPark } from "../../src/sim/world.js";
import { SPECIES } from "../../src/sim/data.js";
import { TECHS } from "../../src/sim/progress.js";
import { DAY_MIN } from "../../src/sim/config.js";
import { researchValue, isFound, genomeOf, INTERVALS, speciesIn } from "../../src/sim/science.js";
import { rate } from "../../src/sim/prestige.js";
import { needsOf } from "../../src/sim/animals.js";
import { newFaces } from "../../src/sim/people.js";
import { exhibitDraw } from "../../src/sim/guests.js";

const box = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]); return out; };
const ok = (why, what) => assert.equal(why, "", what);

function live(id) {
  const s = SPECIES[id], w = newPark(5, 96, 64), st = w.state, L = s.body[0], pw = Math.max(12, L + 8), ph = Math.max(8, Math.ceil(L * s.body[1] * 8 / pw)), x0 = 46 - pw, y0 = 39 - ph;
  st.sandbox = true; st.prestige.best = 5; st.science.done = Object.keys(TECHS);
  // A pen beside the path, right for it: walls, a gate, a feeder and a chute, its water and its favorite things (a bored big one breaks out).
  ok(w.paint("path", box(48, 41, 48, st.grid.h - 3))); ok(w.paint("path", box(x0, 41, 48, 41)));
  ok(w.paint("fence:" + (s.sea ? "lagoon" : "concrete"), box(x0, y0, x0 + pw + 1, 40).filter(([x, y]) => x === x0 || x === x0 + pw + 1 || y === y0 || y === 40)), id + " fence");
  const e = st.exhibits[0]; ok(w.setBiome(e.id, s.biomes[0]));
  ok(w.paint(s.sea ? "ladder" : "gate", [[x0 + 3, 40]])); if (!s.sea) ok(w.paint("chute", [[x0 + (pw >> 1), 40]]));
  ok(w.place(s.sea ? "clam" : "feeder", x0 + (pw >> 1) + 2, 37), id + " feeder");
  if (s.moves === "swim") ok(w.paint(s.waterKind === "deep" ? "water:deep" : "water:shallow", box(x0 + 1, y0 + 1, x0 + pw, 39)));
  else ok(w.paint("water:shallow", box(x0 + 1, y0 + 1, x0 + Math.max(3, Math.round(pw * s.water)), y0 + ph - 2)));
  for (const toy of s.toys) { const at = box(x0 + 1, y0 + 1, x0 + pw, 39).find(([x, y]) => !w.place(toy, x, y)); assert.ok(at, `${id} ${toy} fits`); }
  ok(w.place("shed", 50, 42)); ok(w.place("timetravel", 52, 48)); ok(w.place("genetics", 62, 48)); ok(w.paint("path", box(49, 47, 75, 47)));
  ok(w.hireCrew("geneticist")); newFaces(st); ok(w.hire(s.sea ? "aquarist" : "keeper")); ok(w.hire("mechanic"));
  // Found, collected, cloned.
  const when = Object.values(INTERVALS).filter(iv => speciesIn(iv).includes(id)).sort((x, y) => speciesIn(x).length - speciesIn(y).length)[0].id;
  for (let k = 0; k < 90 && !isFound(st, id); k++) ok(w.expedition(when), id + " expedition");
  assert.ok(isFound(st, id), id + " discovered");
  for (let k = 0; k < 60 && genomeOf(st, id) < 100; k++) ok(w.expedition(when, id), id + " targeted"); assert.equal(genomeOf(st, id), 100, id + " genome");
  ok(w.clone(id), id + " clone");
  const a = st.animals[0]; assert.ok(a && a.crated && a.sp === id, id + " crate");
  // Into the pen, by the keeper or the aquarist; then two days of its life.
  const spot = box(x0 + 1, y0 + 1, x0 + pw, 39).find(([x, y]) => !w.dropProblem(a.id, x, y)); assert.ok(spot, id + " fits its pen");
  ok(w.moveAnimal(a.id, ...spot));
  for (let k = 0; k < 40 && a.crated; k++) w.advance(15);
  assert.ok(!a.crated && a.ex === e.id, id + " let out");
  a.need.hunger = 70; const did = new Set(); let moved = 0, x = a.x, y = a.y, draw = 0;
  for (let t = 0; t < 2 * DAY_MIN; t += 4) { w.advance(4); if (!a.path.length) did.add(a.act); moved += Math.abs(a.x - x) + Math.abs(a.y - y); x = a.x; y = a.y; draw = Math.max(draw, exhibitDraw(st, e.id)); }
  assert.ok(st.animals.includes(a) && !a.escaped, id + " alive and in its pen");
  assert.ok(moved > 10, id + " moves about"); assert.ok(did.has("eat"), `${id} eats: ${[...did]}`);
  if (needsOf(s).includes("thirst")) assert.ok(did.has("drink"), `${id} drinks: ${[...did]}`);
  if (s.rests !== false) assert.ok(did.has("rest"), `${id} rests: ${[...did]}`);
  assert.ok(a.health > 90, `${id} is healthy: ${a.health}, needs ${JSON.stringify(a.need)}`);
  // Guests came for it, and it counts for the park.
  assert.ok(draw > 0, id + " draws guests"); assert.ok(st.opinion.today.happy + st.opinion.today.fine + st.opinion.today.upset + st.prestige.log.reduce((n, d) => n + d.visits, 0) > 0, id + " had visitors");
  const r = rate(st, w.derived); assert.equal(r.species, 1, id + " counts toward prestige"); assert.ok(researchValue(id) > 0, id + " research value");
}
export const quarter = k => { for (const id of Object.keys(SPECIES).filter((_, i) => i % 4 === k)) test(`${SPECIES[id].name}: found, cloned and living in the park`, () => live(id)); };
