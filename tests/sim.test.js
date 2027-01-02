// Headless sim tests: no browser, just the sim modules. Run with `node --test tests/sim.test.js`.
import { breakChance, midOf, rideOf } from "../src/sim/rides.js";
import { existsSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { newPark as fullPark, World, sellPrice } from "../src/sim/world.js";
import { wayTo, updateWellbeing, penProblem } from "../src/sim/animals.js";
import { slob, binsNear, dropLitter, binIt, overflowing, grimeOf, braves, isShut, minding, grotStars, litterNight, litterJobs, remains } from "../src/sim/litter.js";
import { mess, filthy, dockPen } from "../src/sim/dung.js";
import { serialize, deserialize as load, growMap } from "../src/sim/save.js";
import { pathsBeside, exhibitDraw, ticketPull } from "../src/sim/guests.js";
import { partyOf, blankGuest } from "../src/sim/parties.js";
import { byId } from "../src/sim/byid.js";
import { warmth, degrees, seasonOn, tempNow, comfortOf, airFor, feels } from "../src/sim/weather.js";
import { eating, priceOf, mostFor, fancy, passing, pairs, hasUmbrella, inSight } from "../src/sim/shops.js";
import { freeSeats, seatOf, spotOf } from "../src/sim/seats.js";
import { fenceId, bldSize, nextRot, posed, idx, walkable, frontTiles, bldTiles, turns } from "../src/sim/grid.js";
import { tileTier } from "../src/sim/exhibits.js";
import { SPEED, DUNG, CROWD, FOOD, FINES, SHOPS, SHOW, GUESTS, LITTER, PRESTIGE, S_PATH, S_STAFF, S_FENCE, S_BUILDING, DAY_MIN, W_DEEP, W_SHALLOW, SAVE_VERSION, MAP_W, MAP_H, PRICE, REFUND, SCIENCE, SIGNS } from "../src/sim/config.js";
import { boardPens, readBoard, wayfinding } from "../src/sim/signs.js";
import { habitatScore } from "../src/sim/habitat.js";
import { placedDecor, wildDecor } from "../src/sim/decor.js";
import { dart, glide, kickShare, kickTime } from "../src/sim/movers.js";
import { SITES, FENCES, BUILDINGS, DECOR, SPECIES, ANIMAL_TRAITS, BIOMES, PERIODS } from "../src/sim/data.js";
import { deliver, putBack, heldIn, shedRoom } from "../src/sim/stores.js";
import { treat, hadGo, playTick, meltTick, canPlay } from "../src/sim/play.js";
import { stars, wageOf, workTime, walkSpeed, newFaces } from "../src/sim/people.js";
import { friendsOf, rivalsOf, leaderOf, isNew } from "../src/sim/social.js";
import { isUnder, isHiding } from "../src/sim/shore.js";
import { preysOn, preyWarning, pileStage, startHunt } from "../src/sim/hunts.js";
import { lasts } from "../src/view/snatch.js";
import { chompLasts, chompGone, chompSteps } from "../src/view/chomp.js";
import { thrashLasts, thrashGone, thrashAfter, thrashSteps, thrashPart } from "../src/view/thrash.js";
import { crunchLasts, crunchGone, crunchParts } from "../src/view/crunch.js";
import { rollLasts, rollGone, rollParts } from "../src/view/roll.js";
import { hookLasts, hookGone, hookParts } from "../src/view/hook.js";
import { slamLasts } from "../src/view/slam.js";
import { swatLasts, swatHits } from "../src/view/swat.js";
import { buttLasts, buttBites, buttSteps } from "../src/view/butt.js";
import { pounceLasts, pounceGone, pounceSteps } from "../src/view/pounce.js";
import { plowLasts, plowGone, plowSteps } from "../src/view/plow.js";
import { threshLasts, threshGone, threshSteps } from "../src/view/thresh.js";
import { dragLasts, dragGone, dragSteps } from "../src/view/drag.js";
import { strikeLasts, strikeGone, strikeSteps } from "../src/view/strike.js";
import { fishLasts, fishGone, fishSteps } from "../src/view/fish.js";
import { hourOf, minuteAt, gateRush, isOpen } from "../src/sim/day.js";
import { mix, fairTicket, guestName, tasteOf, suits, funOf, visitStars, review, words, grumbleInfo } from "../src/sim/opinions.js";
import { waterLoad, murkStage, seaKnown, homeRank, clearness, crashing, blooming, filterPen, filterWall, filterWalls, waterFlags } from "../src/sim/water.js";
import { hasStars, scienceBill, INTERVALS, speciesIn, samplesOf, qualityOf, tripDays, effect, freshness, knownAs, genomeOf, periodOpen, guestStudies, sampleWeight, plantsIn, plantGenome, pointsRoom, pointsFull, clonePrice, waiting, nothingNow, recovered } from "../src/sim/science.js";
import { climateBill } from "../src/sim/climate.js";
import { TECHS, CALIBRATION, START_PERIODS, CATEGORIES, AGES, BUILD_TECH, FENCE_TECH, TOOL_TECH, PLANTS, START_PLANTS } from "../src/sim/progress.js";
import { upkeepOf } from "../src/sim/upkeep.js";
import { isClosed } from "../src/sim/money.js";
import { picketing, wordOfMouth } from "../src/sim/protests.js";
import { rate, starsFor, satisfaction, comfort, prestigeNight, appealOf } from "../src/sim/prestige.js";

// The parks below are laid out on 96 by 64 tiles, to keep them quick. The game's own size is played by the test of a growing map, and by smoke.js.
const newPark = seed => fullPark(seed, 96, 64), deserialize = text => load(text, 96, 64);

// Every research step done, so tests can build any fence.
const allPlants = s => { for (const id of Object.keys(PLANTS)) s.science.plants[id] = 100; };
// Someone for the tanks: applicants for a job research opens turn up when it's researched, or overnight.
const aquarist = w => { newFaces(w.state); return w.hire("aquarist"); };
const researchAll = w => { w.state.science.done = ["incub1", "incub2", "stores1", "stores2", "stores3", "tough", "feedcarts", "aquarists", ...Object.values(BUILD_TECH), ...Object.values(FENCE_TECH), ...Object.values(TOOL_TECH)]; };   // every fence open, and the everyday park technologies

// A rectangle's outline as [x, y] tiles.
const ring = (x0, y0, x1, y1) => {
  const out = [];
  for (let x = x0; x <= x1; x++) out.push([x, y0], [x, y1]);
  for (let y = y0 + 1; y < y1; y++) out.push([x0, y], [x1, y]);
  return out;
};
const line = (x0, y0, x1, y1) => { const out = []; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) out.push([x, y]); return out; };

// A small park: a path from the entrance up and across, one pen beside it with a gate, a feeder and a pond, a shed.
function buildPark(fence = "palisade") {
  const w = newPark(7), g = w.state.grid;
  researchAll(w);
  const ex = Math.floor(g.w / 2);                       // the entrance path column
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("path", line(ex - 20, 40, ex, 40)), "");
  assert.equal(w.paint(`fence:${fence}`, ring(ex - 18, 28, ex - 6, 39)), "");   // bottom wall sits on row 39, beside the path on row 40
  assert.equal(w.paint(FENCES[fence].holds ? "ladder" : "gate", [[ex - 12, 39]]), "");
  if (FENCES[fence].holds) assert.equal(w.paint("water:none", line(ex - 17, 29, ex - 7, 38)), "");   // a tank fills itself: start dry like the others
  assert.equal(w.paint("water:shallow", line(ex - 16, 30, ex - 14, 32)), "");
  assert.equal(w.state.exhibits.length, 1, "closing the ring makes one exhibit");
  const e = w.state.exhibits[0];
  assert.equal(w.place("feeder", ex - 10, 35), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  return { w, e, ex };
}

test("closing a fence makes an exhibit, opening it again removes it", () => {
  const { w, e, ex } = buildPark();
  assert.equal(e.biome, "none");
  assert.equal(w.setBiome(e.id, "desert"), "");
  const t = w.derived.ex.get(e.id);
  assert.ok(t.viewing.length > 0, "path beside the fence gives viewing spots");
  assert.equal(t.gates.length, 1);
  assert.equal(t.security, 2, "palisade is tier 2");
  assert.equal(w.bulldoze([[ex - 18, 33]]), "");
  assert.equal(w.state.exhibits.length, 0, "a gap in the wall opens the pen");
  assert.equal(w.paint("fence:palisade", [[ex - 18, 33]]), "");
  assert.equal(w.state.exhibits.length, 1);
  assert.equal(w.state.exhibits[0].id, e.id, "closing it again brings back the same exhibit");
  assert.equal(w.state.exhibits[0].biome, "desert", "and its biome");
});

test("splitting a pen keeps the biome on both halves", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "grassland");
  assert.equal(w.paint("fence:hedge", line(ex - 17, 34, ex - 7, 34)), "");
  assert.equal(w.state.exhibits.length, 2);
  assert.ok(w.state.exhibits.every(x => x.biome === "grassland"));
  assert.ok(w.state.exhibits.some(x => x.id === e.id), "the bigger half keeps the id");
});

test("security tiers, wear and electric power", () => {
  const { w, e } = buildPark("electric");
  const t = () => w.derived.ex.get(e.id);
  assert.equal(t().security, 6);
  w.setPower(false);
  assert.equal(t().security, 2, "electric without power is a 2");
  const f = t().fences[0], g = w.state.grid;
  g.cond[f] = 40; assert.equal(tileTier(w.state, f), 1, "and a 1 when worn");
  w.setPower(true);
  assert.equal(tileTier(w.state, f), 6, "worn electric with power still holds");
  g.cond[f] = 10; assert.equal(tileTier(w.state, f), 1, "damaged electric loses its power");
});

test("a park runs: keepers feed, guests come and pay, the day rolls over", () => {
  const { w, e } = buildPark();
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) assert.equal(w.buyAnimal("lyst", e.id), "");
  assert.equal(w.hire("keeper"), "");
  const money0 = w.state.money;
  w.advance(720 * 2);
  const s = w.state;
  assert.equal(s.day, 3);
  assert.ok(s.books.last.visitors + s.books.today.visitors > 0, "guests visited");
  assert.ok(s.books.last.tickets > 0, "tickets were sold");
  assert.ok(Object.values(e.food).some(n => n > 0) || s.books.last.eaten.greens > 0, "keepers fed the pen");
  for (const a of s.animals) assert.ok(a.need.hunger < 90, "nobody is starving");
  assert.ok(s.animals.every(a => !a.escaped), "palisade holds Lystrosaurus");
  assert.notEqual(s.money, money0);
});

test("guests use restrooms and buy souvenirs", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) assert.equal(w.buyAnimal("lyst", e.id), "");
  assert.equal(w.place("restroom", ex + 1, 46), "");
  assert.equal(w.place("plush", ex - 4, 46), "");
  w.advance(200);
  const s = w.state, shops0 = s.books.today.shops;
  const gst = s.guests.find(x => x.plan !== "leave" && s.clock < x.until - 60);   // one with time left, not on its way out
  assert.ok(gst, "a guest is in the park");
  gst.bladder = 100; gst.gift = true; gst.fun = 50; gst.hunger = 0; gst.own = {}; gst.shun = {};   // hasn't bought one yet
  const seen = new Set(gst.plan === "use" ? [gst.use] : []);   // it may already be on its way to a stand
  for (let k = 0; k < 120 && s.guests.includes(gst); k++) { w.advance(1); if (gst.plan === "use") seen.add(gst.use); }
  assert.ok(seen.has("bladder"), "the guest went to a restroom");
  assert.ok(seen.has("gift"), "the guest went to a gift stand");
  assert.ok(!gst.gift && gst.bladder < 100, "and was served");
  assert.notEqual(s.books.today.shops, shops0);
  assert.equal(deserialize(serialize(s)).guests.length, s.guests.length);
});

test("guests sit on benches and bin their rubbish", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) assert.equal(w.buyAnimal("lyst", e.id), "");
  assert.equal(w.place("bench", ex + 1, 46, 1), "");   // two tiles long: turned west to face the path
  assert.equal(w.place("bin", ex - 4, 41, 2), "");
  w.advance(200);
  const s = w.state, gst = s.guests.find(x => !x.gate && (x.plan === "watch" || x.plan === "leave" || x.plan === "use")) || s.guests[0]; while (slob(gst)) gst.id += 1000;
  assert.ok(gst, "a guest is in the park");
  gst.tired = 100; gst.litter = 71; gst.fun = 50; gst.hunger = 0; gst.bladder = 0;
  gst.path = []; gst.plan = ""; gst.t = 0; gst.until = s.clock + 300;   // decide afresh
  const seen = new Set(gst.plan === "use" ? [gst.use] : []);   // it may already be on its way to a stand
  for (let k = 0; k < 120 && s.guests.includes(gst); k++) { w.advance(1); if (gst.plan === "use") seen.add(gst.use); }
  assert.ok(seen.has("tired") && seen.has("litter"), "the guest used the bench and the bin");
  assert.ok(s.buildings.find(b => b.type === "bin").full > 0);
  // With no bin the rubbish ends up on the path.
  assert.equal(w.bulldoze([[ex - 4, 41]]), "");
  w.advance(30);
  const g2 = s.guests.find(x => x !== gst);
  assert.ok(g2, "another guest is in the park");
  g2.litter = 71; g2.path = []; g2.plan = ""; g2.t = 0; g2.until = s.clock + 300;
  w.advance(2);
  assert.ok(s.litter > 0 && g2.litter === 0, "with no bin it ends up on the path");
  assert.equal(deserialize(serialize(s)).litter, s.litter);
});

test("a dangerous animal tests a weak fence and breaks out", () => {
  const { w, e } = buildPark("hedge");
  w.setBiome(e.id, "desert");
  w.spawn("dime", e.id);
  w.advance(720 * 2);
  assert.ok(w.state.bell.some(n => /testing the fence/.test(n.text)), "the bell warns first");
  assert.ok(w.state.animals[0].escaped, "Dimetrodon (danger 3) gets through a hedge (tier 1)");
});

// A concrete pen with one of these in it and a keeper, kept at this much hunger and boredom.
const onFoot = (sp, urge) => {
  const { w, e, ex } = buildPark("concrete"), s = w.state; w.setBiome(e.id, "desert"); const a = w.spawn(sp, e.id); w.hire("keeper");
  const penned = m => w.derived.exOf[idx(s.grid, Math.floor(m.x), Math.floor(m.y))] === e.id;
  return { w, s, e, ex, a, penned, run: (mins, stop = () => false) => { for (let k = 0; k < mins * 2 && !stop(); k++) { Object.assign(a.need, { hunger: urge, enrich: urge, thirst: 0 }); w.advance(0.5); } } };
};
test("a dangerous pen is fed on foot through its gate until it has a chute, and only through the chute after that", () => {
  const { w, s, e, ex, penned, run } = onFoot("dime", 5); let inside = false;
  run(240, () => { inside = inside || s.staff.some(penned); return e.food.meat > 0; });
  assert.ok(inside && e.food.meat > 0, "walked in and filled it"); run(60, () => !s.staff.some(penned)); assert.ok(!s.staff.some(penned), "and came out again");
  assert.equal(w.paint("chute", [[ex - 9, 39]]), ""); e.food.meat = 0; inside = false;
  run(240, () => { inside = inside || s.staff.some(penned); return e.food.meat > 0; });
  assert.ok(!inside && e.food.meat > 0, "fed through the chute");
  assert.ok(!s.animals[0].escaped, "concrete holds Dimetrodon");
});
test("a dangerous pen with no gate and no chute can't be fed, and says why", () => {
  const { w, s, ex, run } = onFoot("dime", 5); w.bulldoze([[ex - 12, 39]]); run(180);
  assert.equal(s.jobs.find(j => j.kind === "feed")?.why, "No keeper gate.");
});
test("a hungry, bored hunter goes for a keeper who walks in, never for anyone outside, and leaves one at the chute alone", () => {
  const { w, s, ex, a, run } = onFoot("trex", 95), k = s.staff[0]; w.bulldoze([[ex - 12, 39]]); assert.equal(w.paint("gate", [[ex - 17, 39]]), "");   // a long way from the gate to the feeder
  const fined = s.books.today.fines; let hunted = false;
  run(1400, () => { hunted = hunted || !!(a.act === "hunt" && a.hunt.who); s.grid.cond.fill(100); return !s.staff.includes(k); });
  assert.ok(hunted && !s.staff.includes(k)); assert.ok(!a.escaped); assert.equal(s.books.today.fines - fined, FINES.person); assert.ok(s.bell.some(n => n.text.includes(`killed ${k.name}.`)));
  const safe = onFoot("trex", 95); safe.w.paint("chute", [[safe.ex - 9, 39]]); let went = false;
  safe.run(400, () => { went = went || safe.a.act === "hunt"; return false; }); assert.ok(!went && safe.s.staff.length === 1 && safe.s.staff[0].done.feed > 0);
});
test("a keeper who makes it to the gate is safe, and goes back in to finish the job", () => {
  const { w, s, e, a, penned, run } = onFoot("dime", 95), k = s.staff[0]; run(400, () => a.act === "hunt" && penned(k)); assert.equal(a.hunt?.who, k.id);
  const gate = w.derived.ex.get(e.id).gates[0]; Object.assign(k, { x: gate % s.grid.w + 0.5, y: Math.floor(gate / s.grid.w) + 0.5, path: [] });
  w.advance(0.5); assert.notEqual(a.act, "hunt"); assert.ok(a.noHunt > s.day * DAY_MIN + s.clock, "it leaves off for a while");
  a.need.hunger = a.need.enrich = 0; w.advance(120); assert.ok(s.staff.includes(k) && k.done.feed > 0);
});
test("a stressed Mammoth goes for a keeper in its pen, a calm one doesn't", () => {
  for (const stress of [90, 0]) { const { s, a, run } = onFoot("mamm", 5); let mad = false; run(300, () => { a.stress = stress; mad = mad || !!(a.act === "hunt" && a.hunt.who); return mad; }); assert.equal(mad, !!stress); }
});
test("the feeding chute is researched, and an older park keeps the ones it has", () => {
  const { w, ex } = buildPark(), s = w.state, id = TOOL_TECH.chute, at = [[ex - 9, 39]]; s.science.done = s.science.done.filter(t => t !== id);
  assert.equal(w.paint("chute", at), "Not researched yet."); assert.equal(w.paint("gate", at), "", "gates aren't");
  const older = () => { const text = JSON.parse(serialize(s)); text.version = 25; return new World(deserialize(JSON.stringify(text))); };
  assert.ok(!older().state.science.done.includes(id)); s.sandbox = true; assert.equal(w.paint("chute", at), "", "open in sandbox mode"); s.sandbox = false;
  assert.ok(older().state.science.done.includes(id)); s.science.points = TECHS[id].cost; assert.equal(w.research(id), ""); assert.equal(w.paint("chute", [[ex - 8, 39]]), "");
});

test("save and load round-trip", () => {
  const { w, e } = buildPark();
  w.buyAnimal("lyst", e.id);
  w.advance(100);
  const text = serialize(w.state);
  const w2 = new World(deserialize(text));
  assert.equal(w2.state.exhibits.length, 1);
  assert.equal(w2.state.animals.length, 1);
  assert.equal(w2.state.grid.struct[idx(w2.state.grid, Math.floor(w2.state.grid.w / 2), 40)], S_PATH);
  assert.deepEqual(w2.derived.ex.get(e.id).tiles.length, w.derived.ex.get(e.id).tiles.length);
  w2.advance(100);
});

test("a guard darts an escaped animal into a crate where it stands", () => {
  const { w, e, ex } = buildPark("hedge");
  w.setBiome(e.id, "desert");
  w.spawn("dime", e.id);
  w.hire("guard");
  for (let k = 0; k < 480 && !w.state.animals[0].escaped; k++) w.advance(5);   // a guard is on it within minutes
  const a = w.state.animals[0];
  assert.ok(a.escaped, "it got out");
  for (let k = 0; k < 24 && a.escaped; k++) w.advance(30);
  assert.ok(!a.escaped, "the guard caught it");
  assert.ok(a.crated, "it's in a crate");
  assert.ok(a.x > 0 && a.y > 0, "the crate sits on the map");
  assert.ok(w.state.bell.some(n => /in a crate/.test(n.text)));
  // Close the gap with concrete and release it.
  const gap = []; const g = w.state.grid;
  for (let i = 0; i < g.struct.length; i++) if (g.ex[i] === e.id && !w.derived.exOf[i] && g.struct[i] === 0) {
    const x = i % g.w, y = (i / g.w) | 0;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => w.derived.exOf[(y + dy) * g.w + x + dx] === 0 && g.ex[(y + dy) * g.w + x + dx] !== e.id)) gap.push([x, y]);
  }
  assert.equal(w.paint("fence:concrete", gap), "");
  assert.ok(w.state.exhibits.some(x => x.id === e.id), "closing the gap brings the exhibit back");
  // The gap fill doubled the wall inside the old one: a gate through it, in line with the old gate.
  if (!w.derived.ex.get(e.id).gates.length) assert.equal(w.paint("gate", [[ex - 12, 38]]), "");
  // Send it home: a keeper carries the crate back in and it comes out on the spot.
  w.hire("keeper");
  const g2 = w.state.grid, spot = w.derived.ex.get(e.id).tiles.find(i => !g2.water[i] && !g2.struct[i]);
  assert.equal(w.moveAnimal(a.id, spot % g2.w, (spot / g2.w) | 0), "");
  for (let k = 0; k < 24 && a.crated; k++) w.advance(30);
  assert.ok(!a.crated && a.ex === e.id);
});

test("guests run from a loose predator", () => {
  const { w, e } = buildPark("hedge");
  w.setBiome(e.id, "desert");
  w.spawn("dime", e.id);
  w.advance(200);
  const a = w.state.animals[0];
  a.escaped = true; a.ex = 0;
  const gst = w.state.guests[0];
  if (gst) { gst.x = a.x + 1; gst.y = a.y; w.advance(1); assert.ok(gst.panic, "a guest next to it panics"); }
});

test("bulldoze takes what's on the tiles and gives a share back", () => {
  const { w, e, ex } = buildPark();
  const g = w.state.grid, money = () => w.state.money;
  // A path tile: 25% of its price.
  let m0 = money();
  assert.equal(w.bulldoze([[ex, 45]]), "");
  assert.equal(g.struct[idx(g, ex, 45)], 0);
  assert.equal(money() - m0, Math.round(10 * 0.25));
  // A tap on a gate takes the gate and leaves the wall.
  m0 = money();
  assert.equal(w.bulldoze([[ex - 12, 39]]), "");
  assert.equal(g.struct[idx(g, ex - 12, 39)], 2, "the fence stays");
  assert.equal(w.derived.ex.get(e.id).gates.length, 0);
  assert.equal(money() - m0, Math.round(50 * 0.25));
  // Any tile of a building takes all of it.
  const shed = w.state.buildings.find(b => b.type === "shed");
  const plan = w.bulldozePlan([[shed.x + 1, shed.y + 1]]);
  assert.equal(plan.ask, "Bulldoze Food Shed?", "the shed asks first");
  assert.equal(w.planTiles(plan).length, 12);
  assert.equal(w.bulldoze([[shed.x + 1, shed.y + 1]]), "");
  assert.ok(!w.state.buildings.includes(shed));
  assert.equal(g.struct[idx(g, shed.x, shed.y)], 0);
  // A box over water dries it.
  assert.equal(w.bulldoze(line(ex - 16, 30, ex - 14, 32)), "");
  assert.equal(w.derived.ex.get(e.id).shallow, 0);
  // The entrance stays; empty ground says so.
  const ent = w.state.buildings.find(b => b.type === "entrance");
  assert.equal(w.bulldoze([[ent.x, ent.y]]), "Can't remove that.");
  assert.equal(w.bulldoze([[2, 2]]), "Nothing to bulldoze.");
  assert.ok(w.state.books.today.sold > 0);
});

test("bulldozing a wall of a pen with animals asks first, then lets them out", () => {
  const { w, e, ex } = buildPark();
  assert.equal(w.bulldozePlan([[ex - 18, 33]]).ask, "", "an empty pen doesn't ask");
  w.buyAnimal("lyst", e.id);
  assert.equal(w.bulldozePlan([[ex - 18, 33]]).ask, `Open a gap in ${e.name}?`);
  assert.equal(w.bulldoze([[ex - 18, 33]]), "");
  assert.equal(w.state.exhibits.length, 0);
  assert.ok(w.state.animals[0].escaped, "it's loose");
});

test("paths leave fences standing", () => {
  const w = newPark(5), g = w.state.grid, wall = idx(g, 22, 20);
  assert.equal(w.paint("fence:hedge", [[22, 20]]), ""); assert.equal(w.paint("gate", [[22, 20]]), "");
  const flags = g.flags[wall];
  for (const tool of ["path", "staffpath"]) {
    const money = w.state.money;
    assert.equal(w.paint(tool, [[22, 20]]), "A fence is in the way.");
    assert.equal(w.state.money, money, "nothing charged");
    assert.equal(w.paint(tool, [[21, 20], [22, 20], [23, 20]]), "", "the rest of the drag is paved");
    assert.equal(fenceId(g, wall), "hedge"); assert.equal(g.flags[wall], flags, "its gate stays");
    assert.ok(g.struct[wall - 1] === g.struct[wall + 1] && g.struct[wall - 1] !== 0 && g.struct[wall - 1] !== g.struct[wall]);
  }
});

test("paintPlan says what a drag would do and changes nothing", () => {
  const w = newPark(5), g = w.state.grid, i = x => idx(g, x, 20);
  w.paint("fence:hedge", [[22, 20]]); w.paint("path", [[23, 20]]); w.paint("water:shallow", [[24, 20]]);
  const before = serialize(w.state), plan = w.paintPlan("path", [[21, 20], [22, 20], [23, 20], [24, 20], [-1, 20]]);
  assert.deepEqual([...plan.ops.keys()], [i(21)]); assert.deepEqual([...plan.blocked], [i(22), i(24)], "the path already there is neither");
  assert.equal(serialize(w.state), before);
  const money = w.state.money; w.paint("path", [[21, 20], [22, 20]]); assert.equal(money - w.state.money, plan.cost);
  const shut = w.paintPlan("fence:concrete", [[30, 20]]); assert.ok(shut.why && shut.blocked.size === 1 && !shut.ops.size, "a fence not researched yet");
});

test("guests walking over a bulldozed path pick a new way", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "desert");
  w.buyAnimal("lyst", e.id);
  let gst; for (let k = 0; k < 100 && !gst; k++) { w.advance(5); gst = w.state.guests.find(x => x.path.length); }
  const g = w.state.grid;
  assert.ok(gst, "someone is walking");
  const [x, y] = [gst.path[0] % g.w, (gst.path[0] / g.w) | 0];
  w.bulldoze([[x, y]]);
  assert.ok(!gst.path.includes(idx(g, x, y)), "the route no longer crosses the gap");
  w.advance(60);
});

test("move takes a building to a new spot for free and keeps what it holds", () => {
  const { w, e, ex } = buildPark();
  const g = w.state.grid, shed = w.state.buildings.find(b => b.type === "shed"), money = w.state.money;
  shed.stock.meat = 77;
  assert.equal(w.moveBuilding(shed.id, ex + 6, 44), "");
  assert.equal(w.state.money, money, "moving is free");
  assert.equal(g.struct[idx(g, ex + 2, 42)], 0, "the old spot is clear");
  assert.equal(g.bld[idx(g, ex + 7, 45)], shed.id);
  assert.equal(shed.stock.meat, 77);
  assert.equal(w.moveBuilding(shed.id, ex + 6, 45), "", "it can overlap where it stood");
  assert.equal(w.moveBuilding(shed.id, ex, 44), "Something is in the way.", "not onto a path");
  assert.equal(w.moveBuilding(shed.id, ex - 14, 34), "Not inside an exhibit.");
  const feeder = w.state.buildings.find(b => b.type === "feeder");
  assert.equal(w.moveBuilding(feeder.id, ex - 15, 36), "");
  assert.equal(w.derived.ex.get(e.id).feeders.length, 1, "still the pen's feeder");
  assert.equal(w.moveBuilding(feeder.id, ex + 10, 50), "Feeders go inside an exhibit.");
  const ent = w.state.buildings.find(b => b.type === "entrance");
  assert.equal(w.moveBuilding(ent.id, 5, 5), "Can't move that.");
});

test("placeProblem says why place would refuse, without changing anything", () => {
  const w = newPark(12), before = w.state.money;
  assert.equal(w.placeProblem("shed", 5, 5), "");
  assert.equal(w.placeProblem("shed", -1, 5), "Off the map.");
  assert.equal(w.placeProblem("feeder", 5, 5), "Feeders go inside an exhibit.");
  w.state.money = 0;
  assert.equal(w.placeProblem("shed", 5, 5), "Not enough money.");
  w.state.money = before;
  assert.equal(w.place("genetics", 5, 5), "");
  assert.equal(w.placeProblem("genetics", 12, 5), "Only one a park.");
  assert.equal(w.placeProblem("shed", 5, 5), "Something is in the way.");
});

test("fences are researched, whatever the stars, and the first two are open from the start", () => {
  const w = newPark(11), s = w.state; s.money = 1e6; s.prestige.best = 5;
  assert.deepEqual(Object.keys(FENCES).filter(id => !FENCE_TECH[id]), ["hedge", "palisade"]);
  for (const [id, t] of Object.entries(FENCE_TECH)) { assert.equal(TECHS[t].name, FENCES[id].name); assert.equal(TECHS[t].fence, id); assert.equal(FENCES[id].stars, undefined); assert.equal(w.paint("fence:" + id, [[5, 30]]), "Not researched yet.", id); }
  assert.equal(w.paint("fence:palisade", [[4, 30]]), ""); s.prestige.best = 0; s.science.points = TECHS["fence:glass"].cost;
  assert.equal(w.research("fence:stone"), "Needs Glass Wall."); assert.equal(w.research("fence:glass"), "");
  const cash = s.money; assert.equal(w.paint("fence:glass", [[5, 30]]), ""); assert.equal(cash - s.money, FENCES.glass.price, "open, not free");
  s.sandbox = true; assert.equal(w.paint("fence:lagoon", [[7, 30]]), "", "open in sandbox mode");
  assert.equal(w.place("research", 5, 5), "Can't build that.");
});

test("a park holds only so many research points, and research makes room for more", () => {
  const w = newPark(11), s = w.state, sc = s.science, look = () => guestStudies(s, {}, [{ sp: "lyst" }]), hold = SCIENCE.points.hold, said = () => s.bell.filter(n => n.text === "No room for more research points.").length;
  assert.equal(pointsRoom(s), hold); sc.points = hold - 0.01; const was = sc.earned.today.guests; look();
  assert.ok(Math.abs(sc.points - hold) < 1e-9); assert.ok(sc.earned.today.guests - was < 0.011, "only what fits is counted"); assert.ok(pointsFull(s));
  w.advance(5); assert.equal(said(), 1); w.advance(60); assert.equal(said(), 1, "said once");
  sc.done = ["fence:glass", "fence:stone"]; assert.equal(w.research("fence:electric"), "Costs more points than the park can hold.");
  assert.equal(w.research("hold1"), ""); assert.equal(pointsRoom(s), hold + TECHS.hold1.effect.hold); assert.ok(!pointsFull(s));
  sc.points = 5000; look(); assert.equal(sc.points, 5000, "more than fits is kept, and doesn't grow"); assert.equal(w.research("fence:electric"), "", "and can be spent");
  s.sandbox = true; assert.equal(pointsRoom(s), Infinity);
});

test("everything can be researched without ever holding more than the park has room for", () => {
  const w = newPark(1), s = w.state, left = new Set(Object.keys(TECHS).filter(id => !START_PERIODS.includes(TECHS[id].opens)));
  for (let k = 0; k < 20 && left.size; k++) for (const id of [...left]) { s.science.points = pointsRoom(s); if (!w.research(id)) left.delete(id); }
  assert.deepEqual([...left], []);
});

test("a save from when stars opened the fences keeps the ones it had, and its points", () => {
  const { w } = buildPark("lagoon"), s = w.state, old = JSON.parse(serialize(s)); old.version = 19; old.prestige.best = 2.5; old.science.done = ["tough"]; old.science.kept = ["concrete"]; old.science.points = 18668;
  const back = new World(deserialize(JSON.stringify(old))), sc = back.state.science;
  assert.deepEqual([...sc.done].sort(), ["aquarists", "fence:aquarium", "fence:concrete", "fence:electric", "fence:glass", "fence:lagoon", "fence:stone", "tough", "water:filter"]); assert.equal(sc.points, 18668); assert.ok(!("kept" in sc)); assert.equal(back.state.version, SAVE_VERSION);
  old.prestige.best = 1; old.science.kept = []; assert.deepEqual(new World(deserialize(JSON.stringify(old))).state.science.done.sort(), ["aquarists", "fence:aquarium", "fence:glass", "fence:lagoon", "fence:stone", "tough", "water:filter"]);
});

test("the technologies: every one costs points, does something, and can be reached without another being given up", () => {
  const w = newPark(1), left = new Set(Object.keys(TECHS)); w.state.science.points = 1e6;
  for (const [id, t] of Object.entries(TECHS)) { assert.ok(CATEGORIES[t.cat] && t.cost > 0 && t.about && (t.opens || BUILDINGS[t.builds] || FENCES[t.fence] || t.tool || Object.keys(t.effect).length), id); for (const n of t.needs) assert.ok(TECHS[n] && TECHS[n].cat === t.cat, id + " needs " + n); }
  for (const p of START_PERIODS) { assert.equal(w.research("cal:" + p), "Already done."); left.delete("cal:" + p); }
  for (let k = 0; k < 10 && left.size; k++) for (const id of [...left]) if (!w.research(id)) left.delete(id);
  assert.deepEqual([...left], []); assert.equal(effect(w.state, "precision"), 2);
});

test("research points buy a technology at once: needs first, then the cost, never below nothing", () => {
  const w = newPark(11), sc = w.state.science; w.advance(DAY_MIN * 2); assert.equal(sc.points, 0, "nothing comes in by itself");
  assert.equal(w.research("nope"), "No such research."); assert.equal(w.research("constructor"), "No such research.");
  assert.equal(w.research("tough"), "Not enough research points."); sc.points = TECHS.tough.cost + 0.5;
  assert.equal(w.research("tough2"), "Needs Hardwearing Fences."); assert.equal(w.research("tough"), "");
  assert.equal(sc.points, 0.5); assert.equal(effect(w.state, "wearCut"), 0.25); assert.equal(w.research("tough"), "Already done.");
  const again = new World(deserialize(serialize(w.state))); assert.equal(effect(again.state, "wearCut"), 0.25); assert.equal(again.state.science.points, 0.5);
});

test("a guest's look earns points by species: once each however many there are, and much less the next time", () => {
  const s = newPark(1).state, sc = s.science, of = (...sp) => sp.map(x => ({ sp: x })), gst = {}, got = f => { const was = sc.points; f(); return sc.points - was; };
  const one = got(() => guestStudies(s, gst, of("lyst"))); assert.ok(Math.abs(one - SPECIES.lyst.research * SCIENCE.points.view) < 1e-9);
  assert.equal(got(() => guestStudies(s, {}, of("lyst", "lyst", "lyst"))), one, "a herd is one species");
  assert.ok(Math.abs(got(() => guestStudies(s, gst, of("lyst"))) - one * SCIENCE.points.repeat) < 1e-9, "the same guest again");
  assert.ok(got(() => guestStudies(s, {}, of("lyst", "arth"))) > one, "a mixed pen teaches more");
  assert.ok(Math.abs(got(() => guestStudies(s, {}, of("lyst"), 0.1)) - one * 1.1) < 1e-9, "a board beside it");
});

test("a park with visitors earns research points, and an empty one doesn't", () => {
  const { w, e } = buildPark(), s = w.state; w.advance(DAY_MIN); assert.equal(s.science.points, 0, "guests, but nothing to look at");
  w.setBiome(e.id, "grassland"); for (let k = 0; k < 3; k++) w.buyAnimal("lyst", e.id); w.hire("keeper"); w.advance(DAY_MIN * 2);
  const { last, today } = s.science.earned; assert.ok(last.guests > 1 && last.scientists === 0, JSON.stringify(last)); assert.ok(s.science.points >= last.guests + today.guests - 1e-6);
});

test("scientists are researched, hired like anyone, and earn points only by finishing an observation", () => {
  const { w, e } = buildPark(), s = w.state, sc = s.science; s.money = 1e6; sc.done = sc.done.filter(x => x !== "scientists");
  assert.notEqual(w.hire("scientist"), "", "nobody applies yet"); sc.points = 500; assert.equal(w.research("scientists"), "");
  assert.ok(s.hr.applicants.some(a => a.role === "scientist")); assert.equal(w.hire("scientist"), "");
  sc.points = 0; w.advance(DAY_MIN); assert.equal(sc.earned.last.scientists + sc.earned.today.scientists, 0, "on the payroll, with nothing to study");
  w.setBiome(e.id, "grassland"); for (let k = 0; k < 3; k++) w.buyAnimal("lyst", e.id); w.hire("keeper"); w.advance(DAY_MIN);
  const who = s.staff.find(m => m.role === "scientist"), day = sc.earned.last.scientists + sc.earned.today.scientists; assert.ok(who.done.study > 0 && day > 0, "observed");
  const full = SPECIES.lyst.research * SCIENCE.points.observe; assert.ok(day <= full * (2 / SCIENCE.points.again + 1), `one species runs dry: ${day}`); assert.ok(freshness(s, "lyst") < 1);
  assert.ok(!s.jobs.some(j => j.role === "scientist"), "no jobs of their own");
});

// A park with a Time Travel Lab and money, and a way to fly one trip to the end.
function drones(seed = 5) {
  const w = newPark(seed), sc = w.state.science; w.state.money = 1e8; w.state.prestige.best = 5; w.place("timetravel", 5, 5);
  const fly = (iv, sp = "") => { const why = w.expedition(iv, sp); if (why) return why; const t = sc.trips[sc.trips.length - 1]; t.end = 0; w.advance(1); return sc.reports[0]; };
  return { w, sc, fly };
}

test("where drones can go: a period once it's open, an epoch or an age once they're precise enough, in any order", () => {
  const { w, sc } = drones(), bare = newPark(2); bare.state.money = 1e6; assert.equal(bare.expedition("Permian"), "No Time Travel Lab.");
  for (const p of START_PERIODS) assert.ok(periodOpen(w.state, p));
  assert.equal(w.expedition("Cambrian"), "Not calibrated."); assert.equal(w.expedition("nowhere"), "No such time."); assert.equal(w.expedition("toString"), "No such time.");
  sc.points = 1e4; const had = sc.points; assert.equal(w.research("cal:Cambrian"), ""); assert.equal(had - sc.points, CALIBRATION.Cambrian);
  assert.equal(w.expedition("Late Jurassic"), "Needs Epoch Targeting."); w.research("scouting1"); w.research("precision1");
  assert.equal(w.expedition("Tithonian"), "Needs Age Targeting."); assert.equal(w.expedition("Late Jurassic"), ""); assert.equal(w.expedition("Cambrian"), "No free drone.");
  assert.equal(sc.crew.length, 0, "nobody needed");
});

test("a time's animals are its own period's, alive in it, and each finer time is part of the wider one", () => {
  for (const iv of Object.values(INTERVALS)) { assert.ok(iv.from > iv.to, iv.id); if (iv.level) for (const sp of speciesIn(iv)) assert.ok(speciesIn(INTERVALS[iv.level === 2 ? iv.epoch : iv.period]).includes(sp), `${sp} in ${iv.id}`); }
  assert.ok(speciesIn(INTERVALS.Triassic).includes("coel") && !speciesIn(INTERVALS.Jurassic).includes("coel"), "Coelophysis lived into the Jurassic, but is a Triassic animal");
  for (const [id, s] of Object.entries(SPECIES)) { assert.ok(s.range[0] > s.range[1] && s.rarity >= 1 && s.rarity <= 5 && s.research > 0 && sampleWeight(id) > 0, id); assert.deepEqual(PERIODS.filter(p => speciesIn(INTERVALS[p.id]).includes(id)).map(p => p.id), [s.period], id + " is found in its period alone"); }
  for (const s of SITES) for (const sp of s.fauna) assert.ok(SPECIES[sp].range[0] >= s.to && SPECIES[sp].range[1] <= s.from, `${sp} was alive at ${s.id}`);
  for (const [ep, ages] of Object.entries(AGES)) { assert.equal(ages[0][1], INTERVALS[ep].from, ep); ages.forEach(([, y], i) => assert.ok(!i || y < ages[i - 1][1], ep)); }
});

test("an expedition brings back its samples from random animals of that time; the first one discovers the animal", () => {
  const { w, sc, fly } = drones(), seen = new Set();
  for (let k = 0; k < 20; k++) {
    const had = { ...sc.genome }, known = { ...sc.found }, rep = fly("Permian"); if (rep.failed) { assert.deepEqual(sc.genome, had); continue; }
    assert.equal(rep.got.reduce((n, g) => n + g.n, 0), samplesOf(w.state));
    for (const g of rep.got) { seen.add(g.sp); assert.ok(speciesIn(INTERVALS.Permian).includes(g.sp)); assert.equal(g.fresh, !known[g.sp] && !SPECIES[g.sp].starter); assert.ok(sc.found[g.sp]); assert.equal(g.from, had[g.sp] || 0); assert.equal(g.to, sc.genome[g.sp]); assert.ok(g.to > g.from && g.to <= 100); }
  }
  assert.ok(seen.size >= 6, `${seen.size} kinds`); assert.ok(sc.reports.some(x => x.got.length > 1), "several kinds on one trip");
});

test("only unfinished genomes are drawn, even within a trip, every one of them can be, and a finished time is refused", () => {
  const { w, sc, fly } = drones(), pool = speciesIn(INTERVALS.Permian); for (const sp of pool) sc.genome[sp] = 100;
  assert.equal(w.expedition("Permian"), "Fully recovered."); sc.genome.dime = 95; sc.genome.heli = 95; let rep;
  for (let k = 0; k < 40 && (sc.genome.dime < 100 || sc.genome.heli < 100); k++) { rep = fly("Permian"); assert.ok(rep.got.every(g => ["dime", "heli"].includes(g.sp) && g.n === 1), "nothing spent on a whole genome"); }
  assert.equal(sc.genome.heli, 100, "the rare one too"); assert.equal(w.expedition("Permian"), "Fully recovered.");
  // Rarer ones turn up less.
  const d = drones(9), n = {}; for (let k = 0; k < 300; k++) { d.sc.genome = {}; for (const g of fly2(d, "Permian")) n[g.sp] = (n[g.sp] || 0) + g.n; } assert.ok(n.dime > n.heli && n.heli > n.inos && n.inos > 0, JSON.stringify(n));
});
const fly2 = (d, iv) => d.fly(iv).got;

test("every prehistoric plant can be found in its own period, and only those", () => {
  assert.deepEqual(Object.keys(PLANTS).sort(), Object.keys(BUILDINGS).filter(id => BUILDINGS[id].menu === "plants").sort());
  for (const [id, p] of Object.entries(PLANTS)) assert.ok(p.range[0] > p.range[1] && sampleWeight(id) > 0 && PERIODS.filter(p => plantsIn(INTERVALS[p.id]).includes(id)).map(p => p.id).join() === BUILDINGS[id].period, id + " is found in its period alone");
});

test("Plant Samples: drones bring plant DNA on top of the animals', and a whole genome puts the plant on sale", () => {
  const { w, sc, fly } = drones(), s = w.state; s.money = 1e9;
  for (const id of START_PLANTS) assert.equal(plantGenome(s, id), 100);
  assert.equal(w.place("puzzle", 20, 20), "Not discovered yet.");
  for (let k = 0; k < 10; k++) assert.deepEqual(fly("Jurassic").plants, []); assert.deepEqual(sc.plants, {}, "none before it's researched");
  sc.done = ["plants1"]; let rep; do rep = fly("Jurassic"); while (rep.failed);
  assert.equal(rep.plants.length, 1); assert.equal(rep.plants[0].n, 1); assert.ok(rep.plants[0].fresh); assert.equal(rep.got.reduce((n, g) => n + g.n, 0), samplesOf(s), "none of the animals' samples");
  const id = rep.plants[0].id; sc.plants[id] = 60; assert.equal(w.place(id, 20, 20), "Genome incomplete."); sc.plants[id] = 100; assert.equal(w.place(id, 20, 20), "");
  assert.ok(!START_PLANTS.includes(id)); sc.done = ["plants1", "plants2"]; sc.plants = {}; do rep = fly("Jurassic"); while (rep.failed); assert.equal(rep.plants.reduce((n, g) => n + g.n, 0), 2);
  const back = new World(deserialize(serialize(s))); assert.deepEqual(back.state.science.plants, sc.plants);
});

test("a small plant takes 3 or 4 samples and a tree 4 to 6, however good the samples", () => {
  for (const done of [[], ["quality1", "quality2", "quality3"]]) {
    const { w, sc, fly } = drones(5), took = { small: new Set(), tree: new Set() }; w.state.money = 1e9; sc.done = ["plants1", ...done];
    for (let round = 0; round < 25; round++) { sc.plants = {}; const n = {}; for (let k = 0; k < 60 && ["treefern", "puzzle", "williamsonia"].some(id => plantGenome(w.state, id) < 100); k++) for (const g of fly("Jurassic").plants) n[g.id] = (n[g.id] || 0) + g.n;
      for (const [id, k] of Object.entries(n)) if (sc.plants[id] >= 100) took[PLANTS[id].size].add(k); }
    assert.ok([...took.small].every(k => k >= 3 && k <= 4) && [...took.tree].every(k => k >= 4 && k <= 6) && took.small.size && took.tree.size, JSON.stringify([[...took.small], [...took.tree]]));
  }
});

test("a time with only plants left can still be visited, once drones look for them", () => {
  const { w, sc } = drones(), s = w.state; for (const sp of speciesIn(INTERVALS.Permian)) sc.genome[sp] = 100;
  assert.equal(w.expedition("Permian"), "Fully recovered."); sc.done = ["plants1"]; assert.equal(w.expedition("Permian"), "");
  for (const id of plantsIn(INTERVALS.Permian)) sc.plants[id] = 100; sc.trips = []; assert.equal(w.expedition("Permian"), "Fully recovered.");
});

test("version 18 saves: the prehistoric plants a park has stay for sale, the rest have to be found", () => {
  const { w } = buildPark(), s = w.state; w.setSandbox(true); assert.equal(w.place("puzzle", 6, 4), ""); w.setSandbox(false); s.money = 1e5;
  s.version = 18; delete s.science.plants; const back = new World(deserialize(serialize(s)));
  assert.equal(plantGenome(back.state, "puzzle"), 100); assert.equal(back.place("puzzle", 9, 4), ""); assert.equal(back.place("cycad", 12, 4), ""); assert.equal(back.place("treefern", 14, 4), "Not discovered yet.");
});

test("the fancier enrichment and the Fossil Dig are researched, but there's always something for every animal", () => {
  const w = newPark(5), s = w.state, shut = menu => Object.keys(BUILDINGS).filter(id => BUILDINGS[id].menu === menu && w.placeProblem(id, 20, 20) === "Not researched yet.").sort();
  assert.deepEqual(shut("enrich"), ["carcass", "fishice", "fruitice", "jet", "melon", "scratcher", "shank"]); assert.deepEqual(shut("guest"), ["carousel", "dig", "infoboard", "parkmap", "playground", "touchpool", "tower"]);
  for (const m of ["staff", "shelter", "plants"]) assert.deepEqual(shut(m), []); assert.deepEqual(shut("exhibits"), ["dronedock", "filter", "pumphouse", "sandfilter"]);
  for (const sp of Object.keys(SPECIES)) assert.ok(["log", "forage", "ball"].some(t => canPlay(sp, t)), sp);
  s.science.points = 35; assert.equal(w.research("toy:fruitice"), ""); assert.ok(!shut("enrich").includes("fruitice"));
  oldPlace(w, "carcass", 10, 10, 4, 1); s.version = 12; const old = new World(deserialize(serialize(s)));
  assert.equal(old.state.version, SAVE_VERSION); assert.ok(old.state.science.done.includes("toy:carcass") && !old.state.science.done.includes("toy:shank"));
});

test("one food, one drink and one gift shop are open from the start; the rest are researched, and an older park keeps the kinds it has", () => {
  const w = newPark(5), s = w.state, shops = Object.keys(BUILDINGS).filter(id => BUILDINGS[id].menu === "shop"), shut = shops.filter(id => w.placeProblem(id, 20, 20) === "Not researched yet.");
  assert.deepEqual(shops.filter(id => !shut.includes(id)).sort(), ["burger", "plush", "soda"]); assert.equal(shut.length, 16);
  for (const [id, t] of Object.entries(BUILD_TECH)) { assert.equal(TECHS[t].name, BUILDINGS[id].name); assert.equal(TECHS[t].builds, id); }
  assert.equal(w.place("restroom", 30, 30), "", "nothing else is"); s.science.points = 65; assert.match(w.research("shop:fries"), /Needs Hot Dog Cart/); assert.equal(w.research("shop:hotdog"), ""); assert.equal(w.place("hotdog", 20, 20), "");
  assert.equal(w.research("shop:fries"), ""); assert.equal(s.science.points, 0); assert.equal(w.place("taco", 40, 30), "Not researched yet."); s.sandbox = true; assert.equal(w.place("taco", 40, 30), "", "open in sandbox mode"); s.sandbox = false;
  s.version = 11; s.science.done = []; const old = new World(deserialize(serialize(s))); assert.deepEqual(old.state.science.done.sort(), ["shop:hotdog", "shop:taco"]); assert.equal(old.state.version, SAVE_VERSION); assert.equal(old.placeProblem("pizza", 40, 40), "Not researched yet."); assert.equal(old.placeProblem("taco", 40, 40), "");
});

test("the starters' genomes are whole from the beginning: never drawn, never a target, and cloned like any other", () => {
  const { w, sc, fly } = drones(), s = w.state, starters = Object.keys(SPECIES).filter(sp => SPECIES[sp].starter); assert.equal(starters.length, 3);
  for (const sp of starters) { assert.equal(genomeOf(s, sp), 100, sp); assert.equal(knownAs(s, sp), 2); }
  sc.done = ["quality1", "lock1"]; assert.equal(w.expedition("Permian", "lyst"), "Genome complete."); for (let k = 0; k < 40; k++) { sc.genome = {}; assert.ok(fly("Permian").got.every(g => g.sp !== "lyst")); }
  sc.genome.lyst = 35; assert.equal(genomeOf(s, "lyst"), 100, "an older park with part of one"); w.place("genetics", 12, 5); assert.equal(w.clone("lyst"), "");
});

test("a drone makes one trip, says it's back, and waits: nothing goes out by itself", () => {
  const { w, sc } = drones(), s = w.state; sc.done = ["quality1", "lock1"]; sc.genome.dime = 10; sc.found.dime = true;
  for (const [iv, sp] of [["Permian", ""], ["Permian", "dime"]]) {
    s.bell.length = 0; const cash = s.money, was = sc.reports.length; assert.equal(w.expedition(iv, sp), ""); const cost = cash - s.money; assert.ok(cost > 0);
    s.closed = 0; for (let k = 0; k < 6; k++) { w.advance(60 * 5); s.money = Math.max(s.money, 1e6); } assert.equal(sc.trips.length, 0); assert.equal(sc.reports.length, was + 1, "one trip"); assert.equal(s.bell.filter(n => /^Drone 1 is back from the Permian/.test(n.text)).length, 1);
  }
  s.sandbox = true; const had = sc.reports.length; w.expedition("Permian", "dime"); assert.equal(sc.reports.length, had + 1, "one at a time in sandbox mode too");
});

test("with Autopilot a trip can be told to repeat, until there's nothing left, the money runs out or it's told to stop", () => {
  const { w, sc } = drones(), s = w.state, half = () => w.advance(DAY_MIN / 2 + 1); w.expedition("Permian"); const id = sc.trips[0].id;
  assert.equal(w.repeatTrip(id, true), "Needs Autopilot."); sc.trips[0].again = true; half(); assert.equal(sc.trips.length, 0, "not without it, in an older save either");
  sc.done = ["autopilot"]; w.expedition("Permian"); half(); assert.equal(sc.trips.length, 0, "off until it's switched on");
  w.expedition("Permian"); assert.equal(w.repeatTrip(sc.trips[0].id, true), ""); half(); assert.equal(sc.trips.length, 1, "straight back"); assert.equal(w.repeatTrip(sc.trips[0].id, false), ""); half(); assert.equal(sc.trips.length, 0, "told to stop"); assert.equal(w.repeatTrip(1, true), "No such trip.");
  w.expedition("Permian"); w.repeatTrip(sc.trips[0].id, true); s.money = 0; half(); assert.equal(sc.trips.length, 0); assert.ok(s.bell.some(n => n.text === "Drone 1 stopped repeating. Not enough money."));
  s.money = 1e6; for (const sp of speciesIn(INTERVALS.Permian)) sc.genome[sp] = 100; sc.genome.dime = 95; w.expedition("Permian"); w.repeatTrip(sc.trips[0].id, true); for (let k = 0; k < 30 && sc.trips.length; k++) half();
  assert.equal(sc.genome.dime, 100); assert.ok(s.bell.some(n => n.text === "Drone 1 stopped repeating. Fully recovered."));
});

test("Signature Lock goes after an animal whose DNA is in hand, from its own time, until its genome is complete", () => {
  const { w, sc, fly } = drones(); sc.done = ["scouting1", "scouting2", "scouting3"];
  assert.equal(knownAs(w.state, "dime"), 2, "named by scouting"); assert.ok(!sc.found.dime, "but not discovered");
  assert.equal(w.expedition("Permian", "dime"), "Needs Signature Lock."); sc.done = [...sc.done, "quality1", "lock1"];
  assert.equal(w.expedition("Permian", "dime"), "No DNA to go by."); sc.genome.dime = 10; sc.found.dime = true; assert.equal(w.expedition("Jurassic", "dime"), "Not from this time."); assert.equal(w.expedition("Permian", "x"), "Not from this time.");
  let hits = 0, all = 0; for (let k = 0; k < 120; k++) { sc.genome = { dime: 10 }; for (const g of fly("Permian", "dime").got) { all += g.n; if (g.sp === "dime") hits += g.n; } } assert.ok(hits / all > 0.55 && hits / all < 0.8, hits / all);
  sc.done = [...sc.done, "lock2"]; for (let k = 0; k < 10; k++) { sc.genome = { dime: 10 }; const r = fly("Permian", "dime"); assert.ok(r.got.every(g => g.sp === "dime")); }
  sc.genome.dime = 95; let r; do r = fly("Permian", "dime"); while (r.failed); assert.ok(r.got.length > 1 && r.got[0].to === 100, "what's left goes to the others"); assert.equal(w.expedition("Permian", "dime"), "Genome complete.");
});

test("drone technologies work on the whole fleet at once, and the fiftieth genome is far less work than the fifth", () => {
  const { w, sc } = drones(), s = w.state, iv = INTERVALS.Permian, per = () => samplesOf(s) * qualityOf(s) / tripDays(s, iv), first = per(), days = tripDays(s, iv);
  sc.done = ["capacity1", "capacity2", "capacity3", "fasttrips", "speed2", "speed3", "quality1", "quality2", "quality3"];
  assert.ok(samplesOf(s) === 6 && qualityOf(s) === 16 && Math.abs(tripDays(s, iv) - days * 0.65) < 1e-9); assert.ok(per() > first * 4 && per() < first * 4.5, `${per() / first} times as fast`);
});

test("drones only find what the park has the stars for, the same stars it takes to clone, and what's found stays found", () => {
  const { w, sc, fly } = drones(), s = w.state, iv = INTERVALS.Cretaceous; sc.done = ["cal:Cretaceous", "cal:Paleogene"]; s.prestige.best = 1;
  const seen = new Set(); for (let k = 0; k < 60; k++) { if (nothingNow(s, iv)) sc.genome = {}; for (const g of fly("Cretaceous").got) seen.add(g.sp); }
  assert.deepEqual([...seen].sort(), speciesIn(iv).filter(sp => SPECIES[sp].stars <= 1).sort()); assert.ok(!sc.found.trex && waiting(s, iv).includes("trex"));
  const cash = s.money, first = Math.min(...speciesIn(INTERVALS.Paleogene).map(sp => SPECIES[sp].stars)); assert.equal(w.expedition("Paleogene"), `Needs ${first} stars.`); assert.equal(s.money, cash, "no paying for an empty trip");
  for (const sp of speciesIn(iv)) if (SPECIES[sp].stars <= 1) sc.genome[sp] = 100; assert.ok(!recovered(s, iv)); assert.equal(w.expedition("Cretaceous"), "Needs 1.5 stars.");
  sc.found.trex = true; sc.genome.trex = 20; assert.equal(w.expedition("Cretaceous"), "", "one that's been found can always be finished"); sc.trips = []; delete sc.found.trex; delete sc.genome.trex;
  s.prestige.best = 4.5; s.prestige.stars = 0; assert.ok(!waiting(s, iv).length, "stars the park has had count"); s.prestige.best = 0; s.sandbox = true; assert.ok(!waiting(s, iv).length);
});

test("dangerous animals need stars, and every star brings some", () => {
  for (const [id, s] of Object.entries(SPECIES)) assert.ok((s.danger < 4 || s.stars >= 2.5) && (s.danger < 5 || s.stars >= 4), id);
  for (const t of PRESTIGE.stars) if (t.stars < 5) assert.ok(EVERY.filter(sp => SPECIES[sp].stars === t.stars).length >= 7, t.stars + " stars");
});

test("a save from before finding animals took stars keeps the ones it found at the stars they had", () => {
  const { w, sc } = drones(), s = w.state; sc.found.tric = true; sc.genome.tric = 100; s.prestige.best = 3.5; w.place("genetics", 12, 5); assert.equal(w.clone("tric"), "Needs 4 stars.");
  const old = JSON.parse(serialize(s)); old.version = 19; delete old.science.early; const back = new World(deserialize(JSON.stringify(old)));
  assert.deepEqual(back.state.science.early, { tric: 3.5 }); assert.equal(back.clone("tric"), ""); assert.ok(waiting(back.state, INTERVALS.Cretaceous).includes("cnot"));
});

test("cheaper cloning takes money off every clone, never so much that selling one pays", () => {
  const { w, sc } = drones(), s = w.state; w.place("genetics", 12, 5); sc.genome.styr = 100; sc.found.styr = true; const full = SPECIES.styr.price;
  assert.equal(clonePrice(s, "styr"), full); sc.done = ["cheap1", "cheap2", "cheap3"]; assert.equal(clonePrice(s, "styr"), Math.round(full * 0.7 / 10) * 10);
  const cash = s.money; assert.equal(w.clone("styr"), ""); assert.equal(cash - s.money, clonePrice(s, "styr"));
  for (const sp of Object.keys(SPECIES)) assert.ok(clonePrice(s, sp) > sellPrice({ sp }), sp);
});

test("time travel to cloning: a complete genome, a geneticist, a crate, one animal", () => {
  const { w, sc } = drones(), s = w.state; sc.found.dime = true; sc.genome.dime = 90; s.prestige.best = 0;
  assert.equal(w.buyAnimal("dime", 0), "Clone it at the Genetics Lab."); assert.equal(w.clone("dime"), "No Genetics Lab."); assert.equal(w.place("genetics", 12, 5), "");
  assert.equal(sc.crew.length, 1, "the lab comes with a geneticist"); assert.equal(w.clone("dime"), "Genome incomplete."); sc.genome.dime = 100;
  assert.equal(w.clone("dime"), "Needs 2 stars."); s.prestige.best = 2; const cash = s.money; assert.equal(w.clone("dime"), ""); assert.equal(cash - s.money, SPECIES.dime.price);
  assert.equal(w.clone("dime"), "No free incubator."); assert.equal(w.fireCrew("geneticist"), "Every incubator is busy."); w.advance(DAY_MIN * 3);
  const mine = s.animals.filter(x => x.sp === "dime"); assert.ok(mine.length === 1 && mine[0].crated, "the clone waits in a crate"); assert.ok(s.bell.some(n => /clone is ready/.test(n.text)));
});

test("discovering an animal brings back a sample of its sea", () => {
  const { w, sc, fly } = drones(); sc.done = ["cal:Cambrian"]; for (let k = 0; k < 40 && !sc.waters.slime; k++) fly("Cambrian");
  assert.ok(sc.waters.slime && speciesIn(INTERVALS.Cambrian).some(sp => sc.found[sp])); assert.ok(w.state.bell.some(n => /water sample/.test(n.text)));
});

test("a save from the research tracks keeps everything it had opened", () => {
  const { w } = buildPark(), s = w.state, old = JSON.parse(serialize(s)); old.version = 10; w.place("timetravel", 5, 5);
  old.science = { done: ["stone", "glass", "dronemk2", "fasttrips", "tough", "incub1"], tracks: { exhibits: { step: 2, t: 5 } }, crew: [{ id: 900, role: "researcher", track: "exhibits" }, { id: 901, role: "geneticist", track: "" }], drones: 2,
    seen: { texasred: true, burgess: true }, found: { dime: true }, genome: { dime: 64, trex: 100 }, trips: [{ id: 902, kind: "dig", site: "hellcreek", sp: "trex", slot: 0, start: 0, end: 1e9, again: true }], clones: [], reports: [{ id: 1 }] };
  const back = new World(deserialize(JSON.stringify(old))), sc = back.state.science;
  assert.equal(sc.genome.dime, 64); assert.equal(sc.genome.trex, 100); assert.ok(sc.found.dime && sc.found.trex); 
  assert.deepEqual([...sc.done].sort(), ["capacity1", "fasttrips", "fence:glass", "fence:stone", "incub1", "tough"]); for (const p of [...START_PERIODS, "Cambrian", "Cretaceous"]) assert.ok(periodOpen(back.state, p), p); assert.ok(!periodOpen(back.state, "Triassic"));
  assert.ok(sc.waters.slime); assert.deepEqual(sc.crew.map(c => c.role), ["geneticist"]); assert.equal(sc.trips[0].iv, "Cretaceous"); assert.equal(sc.reports.length, 0); assert.ok(!("tracks" in sc) && !("seen" in sc));
  back.advance(DAY_MIN); assert.equal(deserialize(serialize(back.state)).science.drones, 2);
});

test("the labs bill wages and upkeep every night", () => {
  const w = newPark(5);
  w.place("genetics", 5, 5); w.hireCrew("geneticist");
  w.advance(DAY_MIN);
  assert.equal(w.state.books.last.wages, 3500 + 2 * 150 + BUILDINGS.genetics.upkeep, "hiring fee, a day of wages, a day of upkeep");
});

test("saves from before the labs keep the fences they built", () => {
  const { w } = buildPark("stone");
  delete w.state.science; w.state.version = 10;
  const w2 = new World(deserialize(serialize(w.state)));
  assert.ok(w2.state.science.done.includes("fence:stone"));
  assert.ok(!w2.state.science.done.includes("fence:glass"));
});

test("every species has a site in its own period and, if it has art, all its pictures, at the size its data says", async () => {
  const { readFileSync } = await import("node:fs");
  for (const [id, sp] of Object.entries(SPECIES)) {
    assert.ok(SITES.some(s => s.fauna.includes(id) && s.period === sp.period), id + " has a site");
    if (!sp.sprite) { assert.ok(sp.tall > 0 && sp.provisional, id + " can be drawn as a block"); continue; }
    const strips = { stand: 1, walk: sp.sprite.frames };
    for (const k of ["swim", "idle", "lie", "rest", "eat", "attack"]) if (sp.sprite[k]) strips[k] = sp.sprite[k].frames;
    for (const [k, n] of Object.entries(strips)) {
      const png = readFileSync(new URL(`../art/animals/${sp.sprite.name}-${k}-east.png`, import.meta.url));
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [sp.sprite.frame[0] * n, sp.sprite.frame[1]], `${id} ${k}`);
    }
  }
});

test("the picture sheets are up to date with the originals (python3 tools/sprites/sheets.py)", async () => {
  const { readFileSync, readdirSync, existsSync } = await import("node:fs"), { createHash } = await import("node:crypto");
  const { MADE_FROM, CUTS, CLIPS } = await import("../src/view/sheets.js"), root = new URL("../", import.meta.url), hash = createHash("sha256");
  const all = ["animals", "buildings", "plants", "rocks"].flatMap(d => readdirSync(new URL(`art/${d}/`, root)).filter(f => f.endsWith(".png")).map(f => `art/${d}/${f}`)).sort();
  for (const p of all) hash.update(p + "\n").update(readFileSync(new URL(p, root)));
  assert.equal(MADE_FROM, hash.digest("hex"));
  for (const s of new Set([...Object.values(CUTS).map(c => c[0]), ...Object.keys(CLIPS)])) assert.ok(existsSync(new URL(`art/sheets/${s}.png`, root)), s);
});

test("every site shows on a map in its own period, and every map exists", async () => {
  const { epochsOf, sitesIn } = await import("../src/sim/science.js");
  const { PERIODS, TIMELINE_MAPS } = await import("../src/sim/data.js");
  const { existsSync } = await import("node:fs");
  for (const s of SITES) assert.ok(epochsOf(s.period).some(e => sitesIn(e).includes(s)), s.id + " shows in the " + s.period);
  for (const p of PERIODS) for (const e of epochsOf(p.id)) assert.ok(existsSync(new URL(`../art/timeline/${e.map}.png`, import.meta.url)), e.map);
  assert.equal(new Set(Object.values(TIMELINE_MAPS)).size, 16);
});

test("drones and incubators keep their numbers, and every trip leaves a report", async () => {
  const { yearsAt, uAt } = await import("../src/sim/science.js");
  const w = newPark(5), sc = w.state.science;
  w.state.money = 1e7; w.state.prestige.best = 5;
  w.place("timetravel", 5, 5); w.buyDrone(); w.buyDrone();
  assert.equal(w.expedition("Permian"), ""); assert.equal(w.expedition("Permian"), ""); assert.equal(w.expedition("Jurassic"), "");
  assert.deepEqual(sc.trips.map(t => t.slot), [0, 1, 2]);
  sc.trips[1].end = 0;   // drone 2 lands first
  w.advance(1);
  assert.equal(sc.reports.length, 1); assert.equal(sc.reports[0].slot, 1);
  assert.equal(w.expedition("Quaternary"), ""); assert.equal(sc.trips.find(t => t.iv === "Quaternary").slot, 1, "the free drone flies it");
  assert.equal(w.dismissReport(sc.reports[0].id), ""); assert.equal(sc.reports.length, 0);
  // The slider maps back to the years it came from.
  for (const y of [500e6, 290e6, 66.5e6, 30000, 100]) assert.ok(Math.abs(yearsAt(uAt(y)).years / y - 1) < 1e-6, y + " years ago");
});

test("plants go in a pen or on park ground, block their tiles, flip when turned and survive a save", () => {
  const { w, ex, e } = buildPark(), g = w.state.grid, money = w.state.money; allPlants(w.state);
  assert.equal(w.place("cycad", ex - 9, 33), "", "in a pen");
  assert.equal(w.place("scaletree", 6, 6), "", "on park ground");
  assert.equal(w.state.money, money - BUILDINGS.cycad.price - BUILDINGS.scaletree.price);
  assert.equal(w.derived.ex.get(e.id).feeders.length, 1, "a plant isn't a feeder");
  for (const who of ["land", "staff", "guest", "both"]) assert.equal(walkable(g, idx(g, ex - 9, 33), who), false);
  assert.notEqual(w.place("horsetail", ex - 19, 33), "", "not across a fence");
  assert.notEqual(w.place("puzzle", ex - 15, 31), "", "not in water");
  const tree = w.state.buildings.find(b => b.type === "scaletree"), id = tree.id;
  assert.equal(w.rotateBuilding(id, 1), "");
  assert.deepEqual([tree.x, tree.y, tree.rot], [6, 6, 1]);
  assert.deepEqual([6, 7, 8].map(x => g.bld[idx(g, x, 6)]), [id, id, 0], "same two tiles after a flip");
  assert.equal(w.moveBuilding(id, 10, 8), "");
  assert.equal(g.struct[idx(g, 6, 6)], 0);
  const back = new World(deserialize(serialize(w.state)));
  assert.equal(back.state.buildings.filter(b => BUILDINGS[b.type].plant).length, 2);
  assert.equal(w.bulldoze([[11, 8]]), "");
  assert.ok(!w.state.buildings.some(b => b.id === id));
});

test("a bored animal plays with an enrichment log; without one boredom only grows", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "desert");
  const a = w.spawn("lyst", e.id);
  Object.assign(a.need, { hunger: 0, thirst: 0, rest: 0, enrich: 90 });
  w.advance(60);
  assert.ok(a.need.enrich > 90, "nothing to play with");
  assert.equal(w.place("log", ex - 8, 30), "");
  assert.equal(w.derived.ex.get(e.id).props.length, 1, "the pen counts the log");
  w.advance(120);   // time to walk over (animals amble) and play
  assert.ok(a.need.enrich < 60, "played with the log");
  assert.equal(w.placeProblem("log", 5, 5), "Enrichment Logs go inside an exhibit.");
});

// One closed pen of w x h floor tiles, with a feeder; deep in the park, no gate.
function pen(sp, pw, ph, { feeder, biome = SPECIES[sp].biomes[0], log } = {}) {
  const w = newPark(11); researchAll(w); w.state.sandbox = true;
  assert.equal(w.paint("fence:" + (SPECIES[sp].sea ? "lagoon" : "concrete"), ring(20, 20, 21 + pw, 21 + ph)), "");
  const e = w.state.exhibits[0]; assert.equal(w.setBiome(e.id, biome), "");
  if (SPECIES[sp].sea && (feeder || log)) assert.equal(w.paint("water:none", line(21, 21, 20 + pw, 20 + ph)), "");   // dry ground for them
  if (feeder) assert.equal(w.place("feeder", ...feeder), "");
  if (log) assert.equal(w.place("log", ...log), "");
  if (SPECIES[sp].sea) assert.equal(w.paint("water:deep", line(21, 21, 20 + pw, 20 + ph)), "");
  return { w, e };
}

test("an animal keeps its whole body inside the fence", () => {
  for (const [sp, pw, ph] of [["trex", 14, 9], ["trex", 10, 12], ["arth", 6, 6], ["coty", 10, 8], ["mosa", 14, 8]]) {
    const { w, e } = pen(sp, pw, ph), a = w.spawn(sp, e.id), len = SPECIES[sp].body[0]; let moved = 0, x0 = a.x, y0 = a.y;
    for (let k = 0; k < 400; k++) {
      w.advance(2); a.need.hunger = a.need.thirst = 0;
      const side = Math.min(a.x - 21, 21 + pw - a.x);
      assert.ok(side >= Math.min(len, pw) / 2 - 0.51, `${sp} in ${pw} x ${ph}: ${side} tiles from the side`);
      moved += Math.abs(a.x - x0) + Math.abs(a.y - y0); x0 = a.x; y0 = a.y;
    }
    assert.ok(moved > 5, sp + " still walks about");
  }
});

test("an animal puts its head to its food, not its feet, and eats even in a pen too narrow for that", () => {
  for (const [sp, pw, ph, feeder, far] of [["arth", 12, 6, [27, 23], 3], ["trex", 24, 9, [32, 25], 6], ["lyst", 8, 6, [24, 23], 1], ["arth", 3, 8, [22, 24], 0]]) {
    const { w, e } = pen(sp, pw, ph, { feeder }), a = w.spawn(sp, e.id); let ate = false;
    for (let k = 0; k < 600 && !ate; k++) {
      a.need.hunger = 95; a.need.thirst = a.need.enrich = 0; e.food[SPECIES[sp].foodType] = 100; w.advance(1);
      if (a.act !== "eat" || a.path.length) continue;
      ate = true;
      const dx = feeder[0] + 0.5 - a.x, dy = Math.abs(feeder[1] + 0.5 - a.y);
      if (far) assert.ok(Math.abs(dx) === far - (dy ? 1 : 0) && dy <= 1, `${sp} ${dx}, ${dy}`);
      if (dx) assert.equal(a.face, Math.sign(dx), sp + " faces it");
    }
    assert.ok(ate, sp + " reached the feeder");
  }
});

// Pairs of animals standing on each other: stopped, not walking past.
const stacked = w => {
  const S = w.state.animals.filter(a => !a.crated && !a.path.length), size = a => SPECIES[a.sp].body;
  return S.flatMap((a, k) => S.slice(k + 1).filter(b => Math.abs(a.x - b.x) < (size(a)[0] + size(b)[0]) / 2 && Math.abs(a.y - b.y) < (size(a)[1] + size(b)[1]) / 2).map(b => [a, b]));
};

test("animals stop on free spots, never on each other, a mixed pen too", () => {
  for (const [kinds, pw, ph, feeder] of [[{ lyst: 6 }, 6, 8, [23, 24]], [{ coty: 3, lyst: 4 }, 20, 12, [30, 26]], [{ tikt: 6 }, 12, 10, [26, 25]]]) {
    const first = Object.keys(kinds)[0], { w, e } = pen(first, pw, ph, { feeder, log: [21 + pw - 3, 21 + ph - 2] });
    assert.equal(w.paint("water:shallow", line(21, 21, 22, 22)), "");
    for (const [sp, n] of Object.entries(kinds)) for (let k = 0; k < n; k++) w.spawn(sp, e.id);
    assert.equal(stacked(w).length, 0, "let in apart");
    const did = new Set();
    for (let k = 0; k < 2500; k++) {
      for (const sp in kinds) e.food[SPECIES[sp].foodType] = 100;
      w.advance(1);
      for (const a of w.state.animals) if (!a.path.length) did.add(a.act);
      assert.deepEqual(stacked(w).map(p => p.map(a => a.sp + " " + a.act)), [], first + " at " + k);
    }
    for (const act of ["eat", "drink", "rest", "play"]) assert.ok(did.has(act), first + " " + act);
  }
});

test("at a full feeder the others wait close by for a turn, and everyone gets one", () => {
  const { w, e } = pen("lyst", 8, 6, { feeder: [21, 21] });   // in a corner: few spots
  for (let k = 0; k < 6; k++) { const a = w.spawn("lyst", e.id); a.need.hunger = 60 + k; a.traits = []; }   // a greedy one would shove in
  const ate = new Set(); let waited = 0;
  for (let k = 0; k < 600; k++) {
    for (const a of w.state.animals) a.need.thirst = a.need.enrich = 0;
    e.food.greens = 100; w.advance(1);
    for (const a of w.state.animals) if (!a.path.length) {
      if (a.act === "eat") ate.add(a.id);
      if (a.act === "wait") { waited++; assert.ok(Math.hypot(a.x - 21.5, a.y - 21.5) < 7, "close by"); }
    }
    assert.equal(stacked(w).length, 0);
  }
  assert.ok(waited > 0, "some waited"); assert.equal(ate.size, 6, "all of them ate");
});

test("an animal close to starving squeezes in at a full feeder instead of waiting", () => {
  const run = hunger => {
    const { w, e } = pen("lyst", 8, 6, { feeder: [21, 21] }), at = [];
    for (let k = 0; k < 6; k++) at.push(w.spawn("lyst", e.id));
    const late = at.pop();
    [[22, 21], [21, 22], [24, 21], [24, 22], [22, 23]].forEach(([x, y], k) => Object.assign(at[k], { x: x + 0.5, y: y + 0.5, path: [], act: "eat", t: 500 }));
    Object.assign(late, { x: 27.5, y: 25.5, path: [], t: 0, traits: [] }); Object.assign(late.need, { hunger, thirst: 0, enrich: 0 });
    e.food.greens = 100; w.advance(1);
    return late.act;
  };
  assert.equal(run(70), "wait"); assert.equal(run(90), "eat");
});

test("in a pen too full to wait in, they still eat and drink instead of queueing", () => {
  const { w, e } = pen("lyst", 7, 6, { feeder: [24, 23] });
  assert.equal(w.paint("water:shallow", [[21, 21]]), "");
  for (let k = 0; k < 30; k++) w.spawn("lyst", e.id);   // 60 tiles of animal in 42
  for (let k = 0; k < DAY_MIN * 6; k++) { e.food.greens = 100; for (const a of w.state.animals) { a.need.enrich = 0; a.health = 100; } w.advance(1); }   // kept alive: this is about the queue
  assert.equal(w.state.animals.length, 30);
  assert.ok(w.state.animals.every(a => a.need.hunger < 95 && a.need.thirst < 95));
});

test("too little room makes an animal sick; the minimum doesn't, short of a full Space meter", () => {
  const live = (n, pw, ph) => {
    const { w, e } = pen("lyst", pw, ph); for (let k = 0; k < n; k++) w.spawn("lyst", e.id);
    for (let h = 0; h < 48; h++) { for (const a of w.state.animals) Object.assign(a.need, { hunger: 0, thirst: 0, enrich: 0 }); w.advance(60); }
    return { w, health: Math.min(...w.state.animals.map(a => a.health)), space: habitatScore(w.state, "lyst", w.derived.ex.get(e.id), n).space, said: w.state.bell.filter(m => /cramped/.test(m.text)) };
  };
  const ok = live(3, 6, 4), tight = live(4, 6, 4), half = live(6, 6, 4), wide = live(3, 8, 6);   // 24 tiles is the minimum for three
  assert.equal(ok.health, 100); assert.equal(ok.space, 0.5); assert.equal(ok.said.length, 0);
  assert.equal(wide.space, 1);
  assert.ok(tight.health < 100 && half.health < tight.health, "the more cramped, the faster");
  assert.equal(tight.said.length, 1);
});

test("a badly overcrowded pen kills by disease and stress, however well fed, until there's room again", () => {
  const { w, e } = pen("lyst", 7, 6), days = []; let stress = 0;
  for (let k = 0; k < 30; k++) w.spawn("lyst", e.id);   // room for 5
  for (let h = 0; h < 12 * 25; h++) {
    for (const a of w.state.animals) Object.assign(a.need, { hunger: 0, thirst: 0, enrich: 0 });
    const n = w.state.animals.length; w.advance(60);
    stress = Math.max(stress, ...w.state.animals.map(a => a.stress));
    if (w.state.animals.length < n) days.push(h / 12);
  }
  assert.ok(stress >= 70, "stress high enough to harm"); assert.ok(days[0] > 1 && days[0] < 5, "first death on day " + days[0]);
  assert.ok(days.length > 5, "a few at a time"); assert.equal(w.state.animals.filter(a => a.escaped).length, 0);
  assert.ok(w.state.animals.length > 0 && w.state.animals.length < 10, w.state.animals.length + " left");
});

test("an animal longer than the pen isn't let in", () => {
  const { w, e } = pen("arth", 4, 6);
  assert.equal(w.buyAnimal("arth", e.id), "Too long for this pen."); assert.equal(w.buyAnimal("lyst", e.id), "");
});

test("boredom is announced once for a species in a pen, and never with a log to play with", () => {
  const run = log => {
    const { w, e, ex } = buildPark();
    w.setBiome(e.id, "desert");
    if (log) assert.equal(w.place("log", ex - 8, 30), "");
    for (let k = 0; k < 3; k++) w.spawn("lyst", e.id);
    w.hire("keeper"); w.advance(DAY_MIN * 6);
    return w.state;
  };
  const said = s => s.bell.filter(n => /bored/.test(n.text));
  const s = run(false), first = said(s);
  assert.equal(first.length, 1, "once, not once an animal or a day");
  assert.ok(first[0].urgent && first[0].day <= 3 && first[0].text.includes(s.exhibits[0].name), "early, and says where");
  assert.ok(s.animals.every(a => a.health > 60), "long before they're sickly");
  assert.equal(said(run(true)).length, 0);
});

test("a stand counts its guests, and says when they can't get to it", () => {
  const { w, e, ex } = buildPark(), g = w.state.grid;
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  w.hire("keeper");
  const spot = [ex + 1, ex - 4].flatMap(x => [44, 48, 52].map(y => [x, y])).find(([x, y]) => !w.placeProblem("burger", x, y) && !w.frontProblem("burger", x, y));
  assert.ok(spot, "room by the path"); assert.equal(w.place("burger", ...spot), "");
  const b = w.state.buildings.at(-1);
  assert.equal(w.buildingProblem(b), "");
  const days = w.state.day + 1;
  while (w.state.day <= days) { for (const gst of w.state.guests) if (!gst.fed) { gst.fed = true; gst.hunger = 90; } w.advance(20); }   // everyone arrives hungry
  assert.ok(b.uses.last > 0, "guests bought snacks"); assert.equal(b.uses.last * 8, w.state.books.last.shops, "its count matches the books");
  const old = JSON.parse(serialize(w.state)), sb = (old.state || old).buildings.find(x => x.id === b.id); delete sb.uses;
  assert.deepEqual(new World(deserialize(JSON.stringify(old))).state.buildings.find(x => x.id === b.id).uses, { today: 0, last: 0 });
  const front = frontTiles(g, b.x, b.y, BUILDINGS.burger, b.rot), ent = w.state.buildings.find(x => x.type === "entrance");
  w.bulldoze([[ent.x + 3, ent.y - 1]].concat([[ent.x + 3, ent.y - 2]]));
  assert.equal(w.buildingProblem(b), "No path from the entrance.");
  w.bulldoze(front.map(i => [i % g.w, (i / g.w) | 0]));
  assert.equal(w.buildingProblem(b), "No path at the front.");
});

test("an animal at the water or the feeder turns to it", () => {
  const { w, e, ex } = buildPark();
  w.setBiome(e.id, "desert");
  const a = w.spawn("lyst", e.id);
  Object.assign(a.need, { hunger: 0, thirst: 100, enrich: 0 });
  a.x = ex - 13 + 0.5; a.y = 31 + 0.5; a.path = []; a.face = 1; a.t = 0;   // just east of the pond, facing away
  w.advance(1);
  assert.equal(a.act, "drink");
  assert.equal(a.face, -1, "turned west to the pond");
  Object.assign(a.need, { hunger: 100, thirst: 0 });
  w.state.exhibits[0].food.greens = 50;
  a.x = ex - 11 + 0.5; a.y = 35 + 0.5; a.path = []; a.face = -1; a.t = 0;   // just west of the feeder, facing away
  w.advance(1);
  assert.equal(a.act, "eat");
  assert.equal(a.face, 1, "turned east to the feeder");
});

test("animals drink from a water dish or trough in a pen with no water, small or huge, and one shut out of it stays thirsty", () => {
  for (const [sp, pw, ph, type] of [["lyst", 8, 6, "waterdish"], ["trex", 24, 9, "waterdish"], ["dipl", 40, 14, "watertrough"], ["tikt", 12, 8, "waterdish"]]) for (const has of [true, false]) {
    const { w, e } = pen(sp, pw, ph); if (has) assert.equal(w.place(type, 20 + (pw >> 1), 24), "");
    const a = w.spawn(sp, e.id); Object.assign(a.need, { hunger: 0, thirst: 80, enrich: 0 }); let drank = false;
    for (let k = 0; k < 120 && !drank; k++) { w.advance(2); a.need.hunger = a.need.enrich = 0; drank = a.need.thirst < 5; }
    assert.equal(drank, has, `${sp} ${has ? "with" : "without"} a ${type}`);
  }
});

test("a herd takes turns at one water dish, and nobody goes parched", () => {
  const { w, e } = pen("lyst", 10, 8); assert.equal(w.place("waterdish", 25, 24), "");
  const herd = Array.from({ length: 6 }, () => w.spawn("lyst", e.id));
  for (let k = 0; k < 720 * 3; k += 10) { w.advance(10); for (const a of herd) { a.need.hunger = a.need.enrich = 0; assert.ok(a.need.thirst < 90, "thirst " + a.need.thirst); } }
});

test("each feeder holds its own amount, and keepers fill a pen to what all of them hold", () => {
  const { w, e, ex } = buildPark(), t = () => w.derived.ex.get(e.id), was = w.state.buildings.find(b => b.type === "feeder");
  assert.equal(t().holds, 120); w.bulldoze([[was.x, was.y]]); assert.equal(t().holds, 0);
  assert.equal(w.place("fooddish", ex - 10, 35), ""); assert.equal(t().holds, 60);
  w.setBiome(e.id, "desert"); w.spawn("lyst", e.id); w.hire("keeper"); let most = 0;
  for (let k = 0; k < 720 * 2; k += 5) { w.advance(5); most = Math.max(most, e.food.greens || 0); }
  assert.ok(most > 30 && most <= 60, "filled to " + most);
  assert.equal(w.place("foodrock", ex - 13, 35), ""); assert.equal(t().holds, 560); assert.equal(t().feeders.length, 2);
  for (let k = 0; k < 720 * 3; k += 5) { w.advance(5); most = Math.max(most, e.food.greens || 0); }
  assert.ok(most > 60 && most < 120, "one little eater doesn't fill a boulder: " + most); assert.ok(!w.state.jobs.some(j => j.why), "and the shed isn't emptied for it");
  for (let k = 0; k < 4; k++) w.spawn("dipl", e.id); w.state.buildings.find(b => b.type === "shed").stock.greens = 900;
  for (let k = 0; k < 720; k += 5) { w.advance(5); most = Math.max(most, e.food.greens || 0); }
  assert.ok(most > 200 && most <= 560, "a hungry herd gets it filled: " + most);
  assert.equal(w.placeProblem("waterdish", 5, 5), "Water Dishes go inside an exhibit.");
});

test("a neglected animal gets stressed, sickly, and dies; a cared-for one stays healthy", () => {
  const { w, e } = buildPark();
  w.setBiome(e.id, "desert");
  const a = w.spawn("lyst", e.id);
  w.advance(DAY_MIN * 2);
  assert.ok(a.need.hunger < 90 && w.state.animals.length === 1, "two days without food: hungry, not starving yet");
  w.advance(DAY_MIN * 2);
  assert.ok(a.stress > 30, "hunger piles up into stress");
  assert.ok(a.health < 100, "starving costs health");
  for (let d = 0; d < 10 && w.state.animals.length; d++) w.advance(DAY_MIN);
  assert.ok(w.state.bell.some(n => /Lystrosaurus 1 is sickly/.test(n.text)), "the bell warns first");
  assert.ok(w.state.bell.some(n => /Lystrosaurus 1 has died/.test(n.text)));
  assert.equal(w.state.animals.length, 0);

  const park = buildPark();
  park.w.setBiome(park.e.id, "desert");
  for (let k = 0; k < 4; k++) park.w.buyAnimal("lyst", park.e.id);
  park.w.hire("keeper");
  park.w.advance(DAY_MIN * 3);
  for (const b of park.w.state.animals) assert.ok(b.health > 80, "fed animals stay healthy");
});

test("version 1 saves get enrichment, stress and health", () => {
  const { w, e } = buildPark();
  w.spawn("lyst", e.id);
  w.state.version = 1;
  for (const a of w.state.animals) { delete a.need.enrich; delete a.stress; delete a.health; }
  const w2 = new World(deserialize(serialize(w.state)));
  const a = w2.state.animals[0];
  assert.equal(w2.state.version, SAVE_VERSION);
  assert.equal(a.health, 100);
  assert.equal(a.stress, 0);
  assert.equal(typeof a.need.enrich, "number");
  w2.advance(60);
});

test("boredom: small animals get sick, slower than starving; big ones attack the fence but it holds", () => {
  const { w, e } = buildPark();
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) w.buyAnimal("lyst", e.id);
  w.hire("keeper");
  w.advance(DAY_MIN * 5);
  const lyst = w.state.animals;
  assert.ok(lyst.every(a => a.need.enrich > 90), "no props: bored");
  assert.ok(lyst.every(a => a.health < 100 && a.health > 50), "a little sick, nowhere near dead");
  assert.ok(lyst.every(a => a.stress < 70), "boredom alone doesn't stress a fed herd out");

  const big = buildPark("concrete");
  big.w.setBiome(big.e.id, "desert");
  big.w.paint("chute", [[big.ex - 9, 39]]);
  const d = big.w.spawn("dime", big.e.id);
  big.w.hire("keeper");
  big.w.hire("mechanic");
  const g = big.w.state.grid, fences = big.w.derived.ex.get(big.e.id).fences;
  let lowest = 100;
  for (let h = 0; h < 48; h++) { big.w.advance(60); lowest = Math.min(lowest, ...fences.map(f => g.cond[f])); }
  assert.ok(big.w.state.bell.some(n => /Dimetrodon \d+ is attacking the fence/.test(n.text)));
  assert.ok(lowest < 100 - 4 * 0.4 * 4, "mauled tiles wear faster than the nightly wear alone");
  assert.equal(d.health, 100, "a big bored animal doesn't get sick");
  assert.ok(!d.escaped, "concrete, kept up, still holds");
});

test("sandbox mode: unlimited money, the bank untouched", () => {
  const w = newPark(11), s = w.state;
  s.money = 0;
  assert.equal(w.hire("keeper"), "Not enough money.");
  assert.equal(w.setSandbox(true), "");
  assert.equal(w.hire("keeper"), "");
  assert.equal(w.paint("path", [[5, 5], [6, 5]]), "");
  w.advance(DAY_MIN);   // wages and the night's bills
  assert.equal(s.money >= 0, true, "nothing taken out of the bank");
  assert.ok(s.books.last.wages > 0, "the books still record the cost");
  const back = deserialize(serialize(s));
  assert.equal(back.sandbox, true, "sandbox survives a save");
  w.setSandbox(false); s.money = 0;
  assert.equal(w.hire("keeper"), "Not enough money.", "off again: costs need money");
});

test("sandbox mode: trips, clones and research are instant, even paused", () => {
  const w = newPark(5), sc = w.state.science;
  w.setSandbox(true);
  assert.equal(w.research("tough"), "", "nothing to pay with, nothing to pay"); assert.equal(sc.points, 0); assert.equal(w.research("stores2"), "Needs Tall Shelves.");
  w.place("timetravel", 12, 5); w.place("genetics", 19, 5); w.hireCrew("geneticist");
  assert.equal(w.expedition("Permian"), ""); assert.equal(sc.trips.length, 0, "the drone is back already"); assert.equal(sc.reports.length, 1, "once");
  sc.done = [...sc.done, "quality1", "lock1"]; sc.genome.dime = 20; sc.found.dime = true;   // star requirements are off too
  for (let k = 0; k < 60 && sc.genome.dime < 100; k++) assert.equal(w.expedition("Permian", "dime"), ""); assert.equal(sc.genome.dime, 100);
  assert.equal(w.clone("dime"), "");
  assert.ok(w.state.animals.some(a => a.sp === "dime" && a.crated), "hatched straight into a crate");
});

test("animals route diagonally, but never cut a corner between blocked tiles", async () => {
  const { newGrid } = await import("../src/sim/grid.js");
  const { route } = await import("../src/sim/paths.js");
  const g = newGrid(5, 5), at = (x, y) => y * 5 + x;
  assert.deepEqual(route(g, at(0, 0), [at(3, 3)], "land", null, true), [at(1, 1), at(2, 2), at(3, 3)], "a straight diagonal");
  assert.equal(route(g, at(0, 0), [at(3, 3)], "land").length, 6, "people still walk the grid");
  g.struct[at(1, 0)] = S_FENCE; g.struct[at(0, 1)] = S_FENCE;
  assert.equal(route(g, at(0, 0), [at(3, 3)], "land", null, true), null, "boxed in by a fence corner: no slipping through diagonally");
});

test("a Mosasaurus lives in a deep sea lagoon: eats and plays from the water's edge, never breaks out", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:lagoon", ring(ex - 20, 24, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:none", line(ex - 4, 25, ex - 3, 38)), "");
  for (let k = 0; k < 4; k++) assert.equal(w.place("filter", ex - 18 + k * 3, 22), "");
  assert.equal(w.place("feeder", ex - 4, 37), "");   // on the land strip, beside the water
  assert.equal(w.place("log", ex - 4, 30), "");
  assert.equal(w.place("jet", ex - 14, 31), "");   // a log alone gets old
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  w.spawn("mosa", e.id); w.spawn("mosa", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const m = w.state.animals.filter(a => a.sp === "mosa");
  assert.equal(m.length, 2);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(m.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), "healthy, home and in deep water");
});

test("a cruiser keeps swimming while it wanders; a land animal stops at each spot", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("fence:aquarium", ring(ex - 20, 24, ex - 8, 36)), "");
  assert.equal(w.paint("fence:stone", ring(ex + 2, 24, ex + 14, 36)), "");
  const [sea, land] = w.state.exhibits;
  assert.equal(w.setBiome(sea.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 19, 25, ex - 9, 35)), "");
  w.spawn("anom", sea.id); w.spawn("dime", land.id);
  const moving = { anom: [0, 0], dime: [0, 0] };
  for (let m = 0; m < 600; m++) {
    w.advance(1);
    for (const a of w.state.animals) if (a.act === "wander") { moving[a.sp][1]++; if (a.path && a.path.length) moving[a.sp][0]++; }
  }
  const share = k => moving[k][0] / moving[k][1];
  assert.ok(share("anom") > 0.9, "the Anomalocaris swims through its wanders: " + share("anom"));
  assert.ok(share("dime") < 0.8, "the Dimetrodon stops and stands: " + share("dime"));
});

test("a shoal of Sacabambaspis lives in a shallow aquarium: eats and plays from the edge, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("log", ex - 12, 38), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 6; i++) w.spawn("saca", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "saca");
  assert.equal(f.length, 6);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a group of Stethacanthus lives in a shallow aquarium: eats and plays from the edge, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("log", ex - 12, 38), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 4; i++) w.spawn("stet", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "stet");
  assert.equal(f.length, 4);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a group of Opabinia lives in a shallow aquarium: eats and plays from the edge, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("jet", ex - 8, 34), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 4; i++) w.spawn("opab", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "opab");
  assert.equal(f.length, 4);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a pod of Ichthyosaurus lives in a shallow aquarium: eats, plays and sleeps, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 20, 28, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 19, 29, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 19, 38, ex - 3, 38)), "");
  for (let k = 0; k < 3; k++) assert.equal(w.place("filter", ex - 18 + k * 3, 26), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("jet", ex - 12, 33), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 4; i++) w.spawn("ichy", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "ichy");
  assert.equal(f.length, 4);
  assert.ok(acts.has("eat") && acts.has("play") && acts.has("rest"), "eats, plays and sleeps: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a herd of Trilobites lives in a shallow Lime Sea aquarium: eats, plays and curls up to sleep, healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("log", ex - 12, 38), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 6; i++) w.spawn("tril", e.id);
  w.state.science.waters.lime = true; assert.equal(w.setSea(e.id, "lime"), "");   // its own site unlocks its favorite sea
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "tril");
  assert.equal(f.length, 6); assert.equal(homeRank(e, "tril"), 0);
  assert.ok(acts.has("eat") && acts.has("play") && acts.has("rest") && !acts.has("hover"), "eats, plays and sleeps: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a group of Carcinosoma lives in a shallow aquarium: eats and plays from the edge, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("jet", ex - 8, 34), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 4; i++) w.spawn("csom", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "csom");
  assert.equal(f.length, 4);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a Carcinosoma goes by kicks: fast, then floating, and it ends each way settled where it was going", () => {
  const w = newPark(3), g = w.state.grid, D = SPECIES.csom.darts, m = { x: 20.5, y: 20.5, path: line(21, 20, 27, 20).map(([x, y]) => y * g.w + x) };
  const steps = []; let t = 0, rests = 0;
  for (; t < 60; t += 0.1) { const x = m.x; if (dart(g, m, D, 0.1, 1, () => !rests++)) break; steps.push(m.x - x); }
  assert.equal(m.x, 27.5); assert.equal(m.path.length, 0); assert.ok(!m.kick, "settled");
  assert.ok(Math.abs(t - (3 * D.mins + D.rest)) < 0.3, "7 tiles are 3 kicks, and the one rest: " + t);
  assert.ok(Math.max(...steps) > 5 * (7 / t) * 0.1, "the kick is far faster than the average");
  assert.ok(steps.filter(s => s < 0.01).length > steps.length / 3, "and it hangs there for a good part of the time");
  for (const s of [0.1, 0.5, 0.9]) assert.ok(Math.abs(kickShare(D, kickTime(D, s)) - s) < 1e-6);
  m.path = [20 * g.w + 28, 20 * g.w + 29]; dart(g, m, D, 1, 1, () => false); m.path = [];
  assert.ok(!dart(g, m, D, 1, 1, () => false), "called off in mid kick it still has to settle"); assert.ok(dart(g, m, D, 9, 1, () => false));
  const far = { x: 20.5, y: 20.5, path: line(21, 20, 27, 20).map(([x, y]) => y * g.w + x) }; assert.ok(dart(g, far, D, 30, 1, () => false)); assert.equal(far.x, 27.5, "one long step gets there too");
});

test("a Jaekelopterus strokes and glides: it never stops on the way, runs on from one way to the next, and slows down where it stays", () => {
  const w = newPark(3), g = w.state.grid, D = SPECIES.jaek.darts, way = (a, b) => line(a, 20, b, 20).map(([x, y]) => y * g.w + x), m = { x: 20.5, y: 20.5, path: way(21, 36) };
  const steps = []; let t = 0;
  for (; t < 90; t += 0.1) { const x = m.x; if (glide(g, m, D, 0.1, 1, false)) break; steps.push(m.x - x); }
  const cruise = steps.slice(20); assert.ok(Math.min(...cruise) > 0.01, "always moving"); assert.ok(Math.max(...cruise) > 1.8 * Math.min(...cruise), "but in surges");
  const at = m.kick.t; m.path = way(37, 44); glide(g, m, D, 0.1, 1, true); assert.ok(Math.abs(m.kick.t - at) < 0.2 || m.kick.t < 0.2, "the stroke runs on");
  let last = 1, x = m.x; for (t = 0; t < 90 && !glide(g, m, D, 0.1, 1, true); t += 0.1) { last = m.x - x; x = m.x; }
  assert.equal(m.x, 44.5); assert.ok(!m.kick); assert.ok(last < 0.015, "slow by the time it gets there: " + last);
});
test("a group of Jaekelopterus lives in a glass wetland pen that is mostly pond: eats at the edge, stays healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:glass", ring(ex - 20, 28, ex - 2, 39)), "");
  assert.equal(w.paint("gate", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "wetland"), "");
  assert.equal(w.paint("water:shallow", line(ex - 19, 29, ex - 3, 37)), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");
  assert.equal(w.place("jet", ex - 8, 33), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  newFaces(w.state); assert.equal(w.hire("keeper"), ""); newFaces(w.state); assert.equal(w.hire("keeper"), "");
  for (let i = 0; i < 3; i++) w.spawn("jaek", e.id);
  const acts = new Set(); let dry = 0;
  for (let t = 0; t < 720 * 4; t += 3) { w.advance(3); for (const a of w.state.animals) { acts.add(a.act); if (!g.water[Math.floor(a.y) * g.w + Math.floor(a.x)]) dry++; } }
  const f = w.state.animals.filter(a => a.sp === "jaek");
  assert.equal(f.length, 3); assert.ok(f.every(a => a.health > 90 && !a.escaped), JSON.stringify(f.map(a => a.health)));
  assert.ok(acts.has("eat") && acts.has("wander")); assert.equal(dry, 0, "never out of the water");
});

test("a herd of Hallucigenia lives in a shallow Slime Sea aquarium: eats, plays and lies down to sleep, healthy and in the water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 22, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:aquarium", ring(ex - 14, 30, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex - 13, 31, ex - 3, 37)), ""); assert.equal(w.paint("water:none", line(ex - 13, 38, ex - 3, 38)), "");
  assert.equal(w.place("filter", ex - 10, 28), "");
  assert.equal(w.place("feeder", ex - 8, 38), "");   // on the land strip, beside the water
  assert.equal(w.place("jet", ex - 8, 34), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  for (let i = 0; i < 6; i++) w.spawn("hall", e.id);
  w.state.science.waters.slime = true; assert.equal(w.setSea(e.id, "slime"), "");   // the Burgess Shale unlocks its favorite sea
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const f = w.state.animals.filter(a => a.sp === "hall");
  assert.equal(f.length, 6); assert.equal(homeRank(e, "hall"), 0);
  assert.ok(acts.has("eat") && acts.has("play") && acts.has("rest") && !acts.has("hover"), "eats, plays and sleeps: " + [...acts]);
  assert.ok(f.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_SHALLOW), "healthy, home and in the water");
});

test("a pair of Dunkleosteus lives in a deep sea lagoon: eats and plays from the water's edge, stays healthy and in deep water", () => {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2);
  researchAll(w);
  w.state.money = 1e6;
  assert.equal(w.paint("path", line(ex - 16, 40, ex + 2, 40)), "");
  assert.equal(w.paint("path", line(ex, 40, ex, g.h - 3)), "");
  assert.equal(w.paint("fence:lagoon", ring(ex - 15, 27, ex - 2, 39)), "");
  assert.equal(w.paint("ladder", [[ex - 4, 39]]), "");
  const e = w.state.exhibits[0];
  assert.equal(w.setBiome(e.id, "sea"), "");
  assert.equal(w.paint("water:none", line(ex - 4, 28, ex - 3, 38)), "");
  for (let k = 0; k < 2; k++) assert.equal(w.place("filter", ex - 13 + k * 3, 25), "");
  assert.equal(w.place("feeder", ex - 4, 37), "");   // on the land strip, beside the water
  assert.equal(w.place("log", ex - 4, 31), "");
  assert.equal(w.place("shed", ex + 2, 42), "");
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 44)), "");
  assert.equal(aquarist(w), "");
  w.spawn("dunk", e.id); w.spawn("dunk", e.id);
  const acts = new Set();
  for (let h = 0; h < 24 * 4; h++) { w.advance(60); for (const a of w.state.animals) acts.add(a.act); }
  const d = w.state.animals.filter(a => a.sp === "dunk");
  assert.equal(d.length, 2);
  assert.ok(acts.has("eat") && acts.has("play"), "reaches its feeder and toys: " + [...acts]);
  assert.ok(d.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), "healthy, home and in deep water");
});

test("sea animals go only in sea exhibits, and land animals never do", () => {
  const { w, e, ex } = buildPark("concrete");
  w.state.money = 1e6;
  assert.equal(w.buyAnimal("lyst", e.id), "", "a land animal in a land pen");
  const crate = w.spawn("anom", 0); crate.crated = true;
  const land = w.derived.ex.get(e.id).tiles.find(i => !w.state.grid.struct[i]);
  assert.equal(w.dropProblem(crate.id, land % w.state.grid.w, (land / w.state.grid.w) | 0), "Needs an aquatic exhibit.");
  assert.equal(w.setBiome(e.id, "sea"), "Land animals live here.", "can't turn a pen with land animals into sea");
  assert.equal(w.paint("fence:aquarium", ring(ex + 4, 24, ex + 14, 34)), "");
  const sea = w.state.exhibits.find(x => x.id !== e.id);
  assert.equal(w.setBiome(sea.id, "sea"), "");
  assert.equal(w.paint("water:shallow", line(ex + 5, 25, ex + 13, 33)), "");
  assert.equal(w.buyAnimal("lyst", sea.id), "Not an aquatic animal.");
  const wet = w.derived.ex.get(sea.id).tiles.find(i => w.state.grid.water[i]);
  assert.equal(w.dropProblem(crate.id, wet % w.state.grid.w, (wet / w.state.grid.w) | 0), "No ladder.");
  assert.equal(w.paint("ladder", [[ex + 9, 34]]), "");
  assert.equal(w.dropProblem(crate.id, wet % w.state.grid.w, (wet / w.state.grid.w) | 0), "");
  crate.x = wet % w.state.grid.w + 0.5; crate.y = ((wet / w.state.grid.w) | 0) + 0.5; w.changed();   // as if a keeper had carried it in
  assert.equal(w.uncrate(crate.id), "");
  assert.equal(w.setBiome(sea.id, "tropical"), "Aquatic animals live here.", "can't drain the sea out from under them");
});

test("an animal can be crated where it stands, uncrated again, and sold", () => {
  const { w, e } = buildPark();
  w.setBiome(e.id, "desert");
  const lyst = w.spawn("lyst", e.id), other = w.spawn("lyst", e.id);
  const at = [lyst.x, lyst.y];
  assert.equal(w.crate(lyst.id), "");
  assert.ok(lyst.crated && lyst.ex === e.id && lyst.x === at[0] && lyst.y === at[1], "a crate in the pen where it stood");
  assert.equal(w.crate(lyst.id), "Already crated.");
  w.advance(60);
  assert.ok(lyst.x === at[0] && lyst.y === at[1], "a crate doesn't wander");
  assert.equal(w.uncrate(lyst.id), "");
  assert.ok(!lyst.crated && lyst.ex === e.id);
  const money = w.state.money;
  assert.equal(w.sellAnimal(other.id), "");
  assert.equal(w.state.money, money + 1500, "half of $3,000");
  assert.equal(w.state.books.today.sold, 1500);
  assert.ok(!w.state.animals.includes(other));
  assert.equal(w.crate(lyst.id), ""); assert.equal(w.sellAnimal(lyst.id), "", "a crate sells too");
  assert.equal(w.state.animals.length, 0);
  // An uncrate outside any exhibit is refused.
  const loose = w.spawn("lyst", 0); loose.crated = true; loose.x = 3.5; loose.y = 3.5;
  assert.equal(w.uncrate(loose.id), "Not in an exhibit.");
});

// Two pens side by side, each with a gate onto the path, a keeper, and a lyst in the first.
function twoPens(fenceB = "palisade") {
  const { w, e, ex } = buildPark();
  w.state.money = 1e6;
  assert.equal(w.paint(`fence:${fenceB}`, ring(ex + 4, 28, ex + 16, 39)), "");
  assert.equal(w.paint("gate", [[ex + 10, 39]]), "");
  const f = w.state.exhibits.find(x => x.id !== e.id);
  w.setBiome(e.id, "grassland"); w.setBiome(f.id, "grassland");
  return { w, e, f, ex, g: w.state.grid };
}

test("a keeper walks in, crates an animal, carries it to the spot picked in another pen, and it comes out there", () => {
  const { w, e, f, ex, g } = twoPens();
  const a = w.spawn("lyst", e.id);
  assert.equal(w.dropProblem(a.id, ex - 10, 33), "Already lives here.");
  assert.equal(w.dropProblem(a.id, ex + 5, 39), "Can't put it there.", "not on a fence");
  assert.equal(w.moveAnimal(a.id, ex + 8, 31), "");
  w.advance(60);
  assert.ok(!a.crated, "no keeper yet, so it waits");
  assert.ok(w.state.jobs.some(j => j.kind === "haul" && j.animal === a.id));
  assert.equal(w.hire("keeper"), "");
  let carried = false;
  for (let k = 0; k < 120 && (a.crated || a.ex !== f.id); k++) { w.advance(2); carried = carried || !!a.carried; }
  assert.ok(carried, "it was carried");
  assert.ok(!a.crated && a.ex === f.id, "out in the new pen");
  assert.equal(Math.floor(a.x) + "," + Math.floor(a.y), `${ex + 8},31`, "on the tile picked");
  assert.ok(!w.state.jobs.some(j => j.kind === "haul"));
  assert.ok(!w.state.staff[0].carry);
});

test("a crate set down outside an exhibit stays crated; cancel calls a move off", () => {
  const { w, e, ex } = twoPens();
  const a = w.spawn("lyst", e.id);
  assert.equal(w.moveAnimal(a.id, ex + 2, 38), "");
  assert.equal(w.cancelMove(a.id), "");
  assert.equal(w.cancelMove(a.id), "No move ordered.");
  assert.equal(w.moveAnimal(a.id, ex + 2, 38), "");
  w.hire("keeper");
  for (let k = 0; k < 120 && !(a.crated && !a.carried && Math.floor(a.x) === ex + 2); k++) w.advance(2);
  assert.ok(a.crated && !a.carried && a.ex === 0, "a crate on open ground");
  assert.equal(Math.floor(a.x) + "," + Math.floor(a.y), `${ex + 2},38`);
  assert.equal(w.sellAnimal(a.id), "");
});

test("a dangerous animal is crated and passed out through the gate, never walked in on", () => {
  const { w, e, f, ex } = twoPens("concrete");
  w.setBiome(e.id, "desert"); w.setBiome(f.id, "desert");
  w.paint("fence:concrete", ring(ex - 18, 28, ex - 6, 39)); w.paint("gate", [[ex - 12, 39]]);
  const a = w.spawn("dime", e.id), b = w.spawn("dime", e.id);
  w.hire("keeper");
  const k = w.state.staff[0];
  assert.equal(w.moveAnimal(a.id, ex + 8, 31), "");
  let inside = false;
  for (let n = 0; n < 200 && (a.crated || a.ex !== f.id); n++) { w.advance(1); if (w.derived.exOf[Math.floor(k.y) * w.state.grid.w + Math.floor(k.x)] === e.id) inside = true; }
  assert.ok(!a.crated && a.ex === f.id, "it made it");
  assert.ok(!inside, "the keeper never stepped into the pen with the other Dimetrodon");
  assert.ok(!b.crated && b.ex === e.id);
});

test("a clone's crate appears beside the Genetics Lab and a keeper delivers it", () => {
  const { w, e, ex } = twoPens();
  w.setBiome(e.id, "desert");
  assert.equal(w.place("genetics", ex + 4, 46), "");
  const lab = w.state.buildings.find(b => b.type === "genetics");
  w.state.sandbox = true; w.hireCrew("geneticist");
  w.state.science.genome.dime = 100;
  assert.equal(w.clone("dime"), "");
  const a = w.state.animals.find(x => x.sp === "dime");
  assert.ok(a.crated && a.x > 0, "a crate on the map");
  assert.ok(Math.abs(a.x - (lab.x + 1)) < 4 && Math.abs(a.y - (lab.y + 1)) < 4, "beside the lab");
  w.hire("keeper");
  assert.equal(w.moveAnimal(a.id, ex - 10, 31), "");
  for (let k = 0; k < 200 && a.crated; k++) w.advance(2);
  assert.ok(!a.crated && a.ex === e.id);
});

test("a clone's crate never hatches where no keeper can reach it, and a loaded save frees one that did", () => {
  const { w, ex } = buildPark(), g = w.state.grid;
  w.state.sandbox = true;
  assert.equal(w.place("genetics", 20, 10), "");
  // A strip one tile wide down the lab's west side, closed off from the park.
  assert.equal(w.paint("fence:palisade", [...line(18, 8, 18, 16), ...line(19, 8, 19, 9), ...line(19, 15, 19, 16)]), "");
  const cut = [19, 12];
  w.hireCrew("geneticist"); w.state.science.genome.dunk = 100;
  assert.equal(w.clone("dunk"), "");
  const a = w.state.animals.find(x => x.sp === "dunk");
  w.hire("keeper");
  const haul = (w, a) => {
    assert.equal(w.moveAnimal(a.id, ex + 6, 38), "");
    for (let n = 0; n < 400 && w.state.jobs.some(j => j.animal === a.id); n++) w.advance(1);
    assert.equal(Math.floor(a.x), ex + 6); assert.equal(Math.floor(a.y), 38);
  };
  assert.notEqual(Math.floor(a.x), cut[0], "not in the closed strip");
  haul(w, a);
  a.x = cut[0] + 0.5; a.y = cut[1] + 0.5; w.changed(); a.ex = 0;   // stuck, as in an older save
  assert.equal(w.moveAnimal(a.id, ex + 8, 38), ""); w.advance(5);
  assert.ok(w.state.jobs.some(j => j.why === "Can't reach the crate."));
  const w2 = new World(deserialize(serialize(w.state)));
  haul(w2, w2.state.animals.find(x => x.id === a.id));
});

test("old saves' off-map crates land on the map", () => {
  const { w } = buildPark();
  w.place("genetics", 5, 5);
  const a = w.spawn("lyst", 0); a.crated = true; a.x = 0; a.y = 0;
  const w2 = new World(deserialize(serialize(w.state)));
  const b = w2.state.animals.find(x => x.id === a.id);
  assert.ok(b.crated && b.x > 0 && b.y > 0);
});

test("aquarists deliver swimmers into deep water and collect them, from the ladder", () => {
  for (const sp of ["anom", "dunk"]) {
    const { w, e, ex } = buildPark("lagoon"), g = w.state.grid;
    w.state.money = 1e6;
    assert.equal(w.setBiome(e.id, "sea"), "");
    assert.equal(w.paint("water:deep", line(ex - 17, 29, ex - 7, 34)), "");
    const a = w.spawn(sp, 0); a.crated = true; a.x = ex + 2.5; a.y = 38.5;
    assert.equal(aquarist(w), "");
    const keeper = w.state.staff[0];
    const finish = () => {
      for (let n = 0; n < 600 && w.state.jobs.some(j => j.animal === a.id); n++) {
        w.advance(0.5);
        assert.notEqual(w.derived.exOf[Math.floor(keeper.y) * g.w + Math.floor(keeper.x)], e.id, "keeper stays outside the water pen");
      }
      assert.ok(!w.state.jobs.some(j => j.animal === a.id), "haul completed");
    };
    assert.equal(w.moveAnimal(a.id, ex - 12, 32), ""); finish();
    assert.ok(!a.crated && a.ex === e.id, "released into deep water");
    assert.equal(Math.floor(a.x), ex - 12); assert.equal(Math.floor(a.y), 32);
    assert.equal(w.moveAnimal(a.id, ex + 2, 38), ""); finish();
    assert.ok(a.crated && !a.carried && a.ex === 0, "collected from deep water into storage");
    assert.equal(Math.floor(a.x), ex + 2); assert.equal(Math.floor(a.y), 38);
  }
});

test("the first dangerous animal in an empty pen is delivered from outside its gate", () => {
  const { w, e, ex } = buildPark("concrete"), g = w.state.grid;
  w.state.money = 1e6; w.setBiome(e.id, "desert");
  const a = w.spawn("dime", 0); a.crated = true; a.x = ex + 2.5; a.y = 38.5;
  assert.equal(w.hire("keeper"), "");
  assert.equal(w.moveAnimal(a.id, ex - 12, 33), "");
  const keeper = w.state.staff[0];
  for (let n = 0; n < 600 && w.state.jobs.some(j => j.animal === a.id); n++) {
    w.advance(0.5);
    assert.notEqual(w.derived.exOf[Math.floor(keeper.y) * g.w + Math.floor(keeper.x)], e.id, "keeper never enters the destination pen");
  }
  assert.ok(!a.crated && a.ex === e.id, "animal released");
  assert.ok(!w.state.jobs.some(j => j.animal === a.id));
});

test("a destination changed during a haul leaves the animal crated and reports why", () => {
  for (const change of ["biome", "water", "building"]) {
    const { w, e, ex } = buildPark("concrete");
    w.state.money = 1e6; w.setBiome(e.id, "desert");
    const a = w.spawn("dime", 0); a.crated = true; a.x = ex + 2.5; a.y = 38.5;
    w.hire("keeper"); assert.equal(w.moveAnimal(a.id, ex - 12, 33), "");
    for (let n = 0; n < 600 && w.state.staff[0].stage !== "unload"; n++) w.advance(0.5);
    assert.equal(w.state.staff[0].stage, "unload"); assert.ok(a.carried);
    if (change === "biome") assert.equal(w.setBiome(e.id, "sea"), "");
    if (change === "water") assert.equal(w.paint("water:deep", [[ex - 12, 33]]), "");
    if (change === "building") assert.equal(w.place("feeder", ex - 12, 33), "");
    w.advance(12);
    assert.ok(a.crated && !a.carried && a.ex === 0, "invalid delivery stays boxed outside");
    assert.ok(!w.state.jobs.some(j => j.animal === a.id));
    assert.ok(w.state.bell.some(n => /in a crate\./.test(n.text) && /Not an aquatic animal|Can't stand there/.test(n.text)), "reports the destination problem");
  }
});

// ---- building fronts and staff paths ----

test("a building is used only from its front; left unturned it faces a path beside it", () => {
  const w = newPark(7), g = w.state.grid, ex = Math.floor(g.w / 2);
  assert.equal(w.paint("path", line(ex, 30, ex, g.h - 3)), "");
  assert.equal(w.place("burger", ex - 4, 40), "");   // the path runs down its east side
  const snack = w.state.buildings.at(-1);
  assert.equal(snack.rot, 3, "faces east, onto the path");
  assert.deepEqual(pathsBeside(w.state, snack), [40, 41, 42].map(y => idx(g, ex, y)));
  assert.equal(w.frontProblem("burger", ex - 4, 40, 3), "");
  assert.equal(w.frontProblem("burger", ex - 4, 40, 0), "No path at the front.");
  // Turned away from the path, guests can't buy from it.
  assert.equal(w.rotateBuilding(snack.id), "");
  assert.equal(snack.rot, 0);
  assert.deepEqual(pathsBeside(w.state, snack), []);
  for (const gst of w.state.guests) gst.hunger = 0;
  w.state.guests.push({ id: 999, x: ex + 0.5, y: 35.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 90, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 });
  w.advance(1);
  const gst = w.state.guests.find(x => x.id === 999);
  assert.notEqual(gst?.plan, "use", "no front on a path: no snack");
  // Turned back to face the path, it sells again.
  for (let k = 0; k < 3; k++) assert.equal(w.rotateBuilding(snack.id), "");
  assert.equal(snack.rot, 3);
  w.state.clock = minuteAt(12);   // the gates are open
  const before = w.state.books.today.shops;
  w.state.guests.push({ id: 1000, x: ex + 0.5, y: 35.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 90, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 });
  w.advance(20);
  assert.ok(w.state.books.today.shops > before, "a guest bought a snack from the front");
});

test("turning a building swaps its footprint and refuses where the turn won't fit", () => {
  const w = newPark(7), g = w.state.grid;
  assert.equal(w.place("timetravel", 10, 10, 1), "");   // 7 x 5, turned to face west: 5 wide, 7 tall
  const lab = w.state.buildings.at(-1);
  const tiles = [];
  for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === lab.id) tiles.push(i);
  assert.equal(tiles.length, 35);
  assert.ok(tiles.every(i => i % g.w >= 10 && i % g.w <= 14 && ((i / g.w) | 0) >= 10 && ((i / g.w) | 0) <= 16));
  assert.deepEqual(frontTiles(g, lab.x, lab.y, BUILDINGS.research, lab.rot), [10, 11, 12, 13, 14, 15, 16].map(y => idx(g, 9, y)));
  // Moving keeps the way it faces.
  assert.equal(w.moveBuilding(lab.id, 20, 10), "");
  assert.equal(lab.rot, 1);
  // Something in the way of the turned footprint: refused, and it stays as it was.
  assert.equal(w.paint("path", [[19, 12]]), "");   // the turn about its middle puts the 7 x 5 at 19..25, 11..15
  assert.equal(w.rotateBuilding(lab.id), "Something is in the way.");
  assert.equal(lab.rot, 1);
  assert.equal(w.rotateBuilding(w.state.buildings[0].id), "Can't turn that.", "the entrance stays");
});

test("only what looks or works different turned can be turned", () => {
  for (const t of ["burger", "timetravel", "bench", "carousel", "foodtrough", "watertrough", "log", "oak", "boulder", "shelter_timber_s"]) assert.ok(turns(BUILDINGS[t]), t);
  for (const t of ["entrance", "feeder", "fooddish", "waterdish", "ball", "melon", "heatlamp", "dronedock"]) assert.ok(!turns(BUILDINGS[t]), t);
  const { w } = buildPark(), b = w.state.buildings.find(b => b.type === "feeder"), was = b.rot;
  assert.equal(w.rotateBuilding(b.id), "Can't turn that."); assert.equal(b.rot, was);
});

test("feeders and props work from any side; a shed's keeper fetches only at its front", () => {
  const { w, e } = buildPark();
  const g = w.state.grid, shed = w.state.buildings.find(b => b.type === "shed");
  const feeder = w.state.buildings.find(b => b.type === "feeder");
  assert.equal(frontTiles(g, feeder.x, feeder.y, BUILDINGS.feeder, feeder.rot).length, 4);
  assert.equal(shed.rot, 0, "open ground to the south");
  // A fence across the shed's front: blocked, so the feeder stays empty though its sides are open.
  assert.equal(w.paint("fence:palisade", line(shed.x, shed.y + 3, shed.x + 3, shed.y + 3)), "");
  assert.equal(w.frontProblem("shed", shed.x, shed.y, shed.rot), "Front is blocked.");
  w.setBiome(e.id, "desert"); w.buyAnimal("lyst", e.id); w.hire("keeper");
  w.advance(180);
  assert.ok(w.state.jobs.some(j => j.kind === "feed" && j.why === "Can't reach the shed."), "the keeper can't reach the front");
  // Turned to face the path on its west, the keeper fetches and feeds.
  assert.equal(w.moveBuilding(shed.id, shed.x, shed.y, 1), "");
  w.advance(DAY_MIN);
  assert.ok(Object.values(w.state.exhibits.find(x => x.id === e.id).food).some(n => n > 0), "fed from the shed's front");
});

test("staff paths: staff walk them, guests never do, and they aren't viewing spots", () => {
  const { w, e, ex } = buildPark();
  const g = w.state.grid, i = idx(g, ex - 3, 41);
  assert.equal(w.paint("staffpath", line(ex - 5, 41, ex - 1, 41)), "");
  assert.equal(g.struct[i], S_STAFF);
  assert.ok(walkable(g, i, "staff") && !walkable(g, i, "guest"));
  // Next to the pen's fence a staff path is no viewing spot.
  assert.equal(w.paint("staffpath", [[ex - 12, 27]]), "");
  assert.ok(!w.derived.ex.get(e.id).viewing.includes(idx(g, ex - 12, 27)));
  // Guest paths and staff paths paint over each other, and bulldoze for a quarter back.
  assert.equal(w.paint("path", [[ex - 3, 41]]), "");
  assert.equal(g.struct[i], S_PATH);
  assert.equal(w.paint("staffpath", [[ex - 3, 41]]), "");
  assert.equal(g.struct[i], S_STAFF);
  assert.equal(w.paint("staffpath", [[ex - 3, 41]]), "Nothing to change.");
  const plan = w.bulldozePlan([[ex - 3, 41]]);
  assert.equal(plan.clear.length, 1);
  assert.equal(w.bulldoze([[ex - 3, 41]]), "");
  assert.equal(g.struct[i], 0);
  // A snack stand facing only a staff path is no use to guests.
  assert.equal(w.paint("staffpath", line(ex - 8, 50, ex - 3, 50)), "");
  assert.equal(w.place("burger", ex - 8, 46, 0), "");
  assert.equal(w.frontProblem("burger", ex - 8, 46, 0), "No path at the front.");
  assert.deepEqual(pathsBeside(w.state, w.state.buildings.at(-1)), []);
});

// Stand a building the size it was before version 5.
function oldPlace(w, type, x, y, bw, bh, rot = 0) {
  const b = { id: w.state.nextId++, type, x, y, rot }, g = w.state.grid;
  if (type === "shed") b.stock = { greens: 5, meat: 77, fish: 5, bugs: 5 };
  for (let yy = y; yy < y + bh; yy++) for (let xx = x; xx < x + bw; xx++) { g.struct[idx(g, xx, yy)] = S_BUILDING; g.bld[idx(g, xx, yy)] = b.id; }
  w.state.buildings.push(b); return b;
}

test("version 4 saves: buildings grow into the nearest free spot, still facing their path", () => {
  const { w, e, ex } = buildPark();
  const g = w.state.grid, ent = w.state.buildings.find(b => b.type === "entrance"), shed0 = w.state.buildings.find(b => b.type === "shed");
  w.bulldoze([[shed0.x, shed0.y]]);
  for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === ent.id && (i % g.w < ex - 1 || i % g.w > ex + 1)) { g.bld[i] = 0; g.struct[i] = 0; }
  ent.x = ex - 1;   // the old three-tile entrance
  const snack = oldPlace(w, "burger", ex - 2, 44, 2, 2, 3), shed = oldPlace(w, "shed", ex + 2, 42, 2, 2), gift = oldPlace(w, "plush", ex - 10, 41, 2, 2, 2);
  const lab = oldPlace(w, "research", 5, 5, 4, 3);
  w.setBiome(e.id, "desert"); w.buyAnimal("lyst", e.id); w.hire("keeper"); w.hire("mechanic");
  const path = [...g.struct].filter(s => s === S_PATH).length, money = w.state.money;
  w.state.version = 4;
  const w2 = new World(deserialize(serialize(w.state))), s = w2.state;
  assert.equal(s.version, SAVE_VERSION);
  for (const b of s.buildings) {
    const def = BUILDINGS[b.type], tiles = [...s.grid.bld].filter(id => id === b.id).length;
    assert.equal(tiles, def.w * def.h, `${b.type} fills its new footprint`);
    if (def.serves) assert.ok(pathsBeside(s, b).length, `${b.type} still opens on a path`);
  }
  const now = id => s.buildings.find(b => b.id === id);
  assert.deepEqual([now(snack.id).x, now(snack.id).y], [ex - 4, 43], "grew away from the path");
  assert.equal(now(shed.id).stock.meat, 77, "keeps its stock");
  assert.ok(now(gift.id) && now(lab.id));
  assert.equal([...s.grid.struct].filter(x => x === S_PATH).length, path, "no path lost");
  assert.equal(s.money, money);
  w2.advance(DAY_MIN);
  assert.ok(Object.values(s.exhibits[0].food).some(n => n > 0), "the keeper still feeds from the moved shed");
});

test("version 4 saves: a building with no room for its new size is paid back", () => {
  const w = newPark(7), g = w.state.grid;
  const b = oldPlace(w, "plush", 10, 10, 2, 2);
  for (let i = 0; i < g.struct.length; i++) if (!g.struct[i]) g.water[i] = 1;
  const money = w.state.money; w.state.version = 4;
  const s = new World(deserialize(serialize(w.state))).state;
  assert.ok(!s.buildings.some(x => x.id === b.id) && ![...s.grid.bld].includes(b.id));
  assert.equal(s.money, money + BUILDINGS.plush.price);
  assert.ok(s.bell.some(n => n.text === "No room for the bigger Plushie Stand. Refunded."));
});

test("version 2 saves: buildings face a path they already had", () => {
  const w = newPark(7), g = w.state.grid, ex = Math.floor(g.w / 2);
  w.paint("path", line(ex, 30, ex, g.h - 3));
  const gate = w.state.buildings.find(b => b.type === "entrance"); gate.x = ex - 1;   // three tiles wide, back then
  for (let i = 0; i < g.bld.length; i++) if (g.bld[i] === gate.id && Math.abs(i % g.w - ex) > 1) { g.bld[i] = 0; g.struct[i] = 0; }
  oldPlace(w, "burger", ex + 1, 40, 2, 2); oldPlace(w, "restroom", ex - 2, 44, 2, 2); oldPlace(w, "shed", 10, 10, 2, 2);
  w.state.version = 2;
  for (const b of w.state.buildings) delete b.rot;
  const w2 = new World(deserialize(serialize(w.state)));
  assert.equal(w2.state.version, SAVE_VERSION);
  const rot = t => w2.state.buildings.find(b => b.type === t).rot;
  assert.equal(rot("burger"), 1, "path on its west");
  assert.equal(rot("restroom"), 3, "path on its east");
  assert.equal(rot("shed"), 0, "open ground all round: south");
  assert.equal(rot("entrance"), 2, "the entrance faces its path, north");
  assert.ok(w2.state.buildings.filter(b => BUILDINGS[b.type].serves).every(b => pathsBeside(w2.state, b).length));
});

test("building turns keep the same anchor through full cycles and reverse turns", () => {
  for (const type of ["timetravel", "genetics", "burger"]) for (const rot of [0, 1, 2, 3]) for (const dir of [-1, 1]) {
    const w = newPark(7);
    w.setSandbox(true);
    assert.equal(w.place(type, 20, 20, rot), "");
    const b = w.state.buildings.at(-1), before = { x: b.x, y: b.y, rot: b.rot };
    const footprint = () => [...w.state.grid.bld].map((id, i) => id === b.id ? i : -1).filter(i => i >= 0);
    const tiles = footprint(), originalGrid = [...w.state.grid.bld];
    for (let n = 0; n < 4; n++) assert.equal(w.rotateBuilding(b.id, dir), "");
    assert.deepEqual({ x: b.x, y: b.y, rot: b.rot }, before, `${type} rot ${rot}, direction ${dir}: full cycle`);
    assert.deepEqual(footprint(), tiles);
    assert.equal(w.rotateBuilding(b.id, dir), "");
    assert.equal(w.rotateBuilding(b.id, -dir), "");
    assert.deepEqual({ x: b.x, y: b.y, rot: b.rot }, before, `${type}: turn and undo`);
    // Reload halfway through a cycle: the anchor needs no extra saved field.
    assert.equal(w.rotateBuilding(b.id, dir), "");
    assert.equal(w.rotateBuilding(b.id, dir), "");
    const loaded = new World(deserialize(serialize(w.state)));
    assert.equal(loaded.rotateBuilding(b.id, dir), "");
    assert.equal(loaded.rotateBuilding(b.id, dir), "");
    const restored = loaded.state.buildings.find(x => x.id === b.id);
    assert.deepEqual({ x: restored.x, y: restored.y, rot: restored.rot }, before);
    assert.deepEqual([...loaded.state.grid.bld], originalGrid);
  }
});

test("version 3 saves: a bench gets its second tile where it is free", () => {
  const w = newPark(7), g = w.state.grid, ex = Math.floor(g.w / 2);
  w.paint("path", line(ex, 30, ex, g.h - 3));
  w.place("bench", ex + 1, 40, 1);   // turned west: tiles (ex+1, 40) and (ex+1, 41)
  const b = w.state.buildings.find(b => b.type === "bench"), free = (ex + 1) + 41 * g.w, taken = (ex + 1) + 42 * g.w;
  // Make it an old 1x1 bench: only its first tile was stamped, and a path already runs over the tile beside it.
  g.struct[free] = 0; g.bld[free] = 0;
  b.rot = 1; w.state.grid.struct[taken] = 1;   // S_PATH
  w.state.version = 3;
  const w2 = new World(deserialize(serialize(w.state)));
  assert.equal(w2.state.version, SAVE_VERSION);
  assert.equal(w2.state.grid.bld[free], b.id, "the free tile is stamped as the bench");
  assert.equal(w2.state.grid.struct[free], S_BUILDING);
  assert.equal(w2.state.grid.struct[taken], 1, "a tile already in use is left alone");
});

test("new hires walk in through the gate and wait clear of it, each on their own tile", () => {
  const w = newPark(7), g = w.state.grid, ex = Math.floor(g.w / 2), ent = w.state.buildings.find(b => b.type === "entrance");
  w.paint("path", line(ex, 40, ex, g.h - 3));
  for (const role of ["keeper", "mechanic", "guard"]) { w.hire(role); assert.equal(Math.floor(w.state.staff.at(-1).x), ex, "in at the arch"); }
  w.advance(10);
  const at = w.state.staff.map(s => [Math.floor(s.x), Math.floor(s.y)].join());
  assert.equal(new Set(at).size, 3);
  for (const s of w.state.staff) assert.ok(ent.y - s.y > 4, "clear of the gate");
});

test("every building's art files exist", () => {
  for (const [type, d] of Object.entries(BUILDINGS)) for (const k of ["sprite", "spriteBack", "spriteSide", ...d.card ? ["card"] : []])
    if (d[k]) assert.ok(existsSync(new URL("../" + d[k], import.meta.url)), type + " " + k);
});

test("version 5 saves: a one-tile log grows onto a free tile in its exhibit, or is paid back", () => {
  const { w, e, ex } = buildPark();
  const tiles = w.derived.ex.get(e.id).tiles, g = w.state.grid;
  const [x, y] = [ex - 8, 30], b = oldPlace(w, "log", x, y, 1, 1);
  w.state.version = 5;
  const text = serialize(w.state), s = new World(deserialize(text)).state, now = s.buildings.find(q => q.id === b.id);
  assert.equal(s.version, SAVE_VERSION);
  assert.equal([...s.grid.bld].filter(id => id === b.id).length, 2);
  assert.equal(s.grid.bld[idx(g, x, y)], b.id, "still on its old tile");
  assert.equal(s.money, w.state.money);
  assert.ok(now);
  for (const i of tiles) if (!g.struct[i]) g.water[i] = 1;   // the same pen flooded: nowhere to grow
  const full = new World(deserialize(serialize(w.state))).state;
  assert.ok(!full.buildings.some(q => q.id === b.id) && ![...full.grid.bld].includes(b.id));
  assert.equal(full.money, w.state.money + BUILDINGS.log.price);
});

test("rocks: solid, but small animals walk through an arch's gap and big ones go around", () => {
  const w = newPark(7), g = w.state.grid, at = (x, y) => y * g.w + x;
  w.setSandbox(true);
  w.paint("fence:palisade", ring(8, 8, 30, 24));
  const e = w.state.exhibits[0].id;
  assert.equal(w.place("arch", 16, 16), "");
  assert.deepEqual([16, 17, 18, 19, 20, 21, 22].map(x => !!g.struct[at(x, 16)]), [true, true, true, false, true, true, true]);
  // Crossing from right above the gap to right below it.
  const cross = sp => { const a = { sp, ex: e, x: 19.5, y: 14.5, path: [] }; return wayTo(w.state, w.derived, a, [at(19, 18)]); };
  assert.ok(cross("lyst").includes(at(19, 16)), "a small one goes through");
  assert.ok(cross("trex").length && !cross("trex").includes(at(19, 16)), "a big one goes around");
  assert.equal(w.place("cycad", 19, 16), "", "the gap is open ground");
  assert.equal(w.rotateBuilding(w.state.buildings.find(b => b.type === "arch").id, 1), "Something is in the way.");
  assert.equal(w.bulldoze([[17, 16]]), "");
  assert.ok(g.struct[at(19, 16)] && !g.struct[at(16, 16)], "bulldozing the arch leaves what's in its gap");
  // A path can run under one on park ground.
  w.paint("path", line(43, 30, 43, 34));
  assert.equal(w.place("arch", 40, 32), "");
  assert.equal(g.struct[at(43, 32)], S_PATH);
  assert.equal(w.place("arch", 41, 34), "Something is in the way.");
});

test("water plants: lily pads on open water, reeds on the edge, nothing blocked", () => {
  const w = newPark(7), g = w.state.grid, at = (x, y) => y * g.w + x;
  w.setSandbox(true);
  w.paint("water:shallow", line(10, 10, 14, 13)); w.paint("water:deep", line(12, 11, 12, 11));
  assert.equal(w.decorate("lilypad", 8, 10), "Goes on water.");
  assert.equal(w.decorate("lilypad", 10, 11), "Too close to the bank.");
  assert.equal(w.decorate("lilypad", 12, 11), "", "deep is fine");
  assert.equal(w.decorate("reeds", 12, 11), "Too deep.");
  assert.equal(w.decorate("reeds", 10, 10), "", "in the shallows");
  assert.equal(w.decorate("bulrush", 9, 10), "", "and on the bank");
  assert.ok(walkable(g, at(10, 10), "both"));
  assert.equal(g.struct[at(9, 10)], 0);
  // One tap takes the plant and leaves the water; a drag takes both.
  assert.equal(w.bulldozePlan([[10, 10]]).refund, Math.round(DECOR.reeds.price * REFUND));
  assert.equal(w.bulldoze([[10, 10]]), "");
  assert.equal(g.water[at(10, 10)], W_SHALLOW); assert.equal(placedDecor(g, at(10, 10)), null);
  // Draining the water beside the pads takes them; digging under the cattails doesn't.
  w.paint("water:none", [[11, 10]]);
  assert.equal(placedDecor(g, at(12, 11)), null);
  w.paint("water:shallow", [[9, 10]]);
  assert.equal(placedDecor(g, at(9, 10)).type, "bulrush");
  for (const d of Object.values(DECOR)) for (const f of [...d.sprites || [], ...d.shallow ? [d.shallow] : []]) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("a mangrove or a bald cypress stands on land, in the shallows or on the bank, and leaves the water when it goes", () => {
  const w = newPark(7), g = w.state.grid, at = (x, y) => y * g.w + x, trees = () => w.state.buildings.filter(b => b.type === "mangrove");
  w.setSandbox(true);
  w.paint("water:shallow", line(10, 10, 19, 14)); w.paint("water:deep", line(14, 13, 15, 13));
  assert.equal(w.place("oak", 11, 11), "Something is in the way.", "other trees keep to land");
  assert.equal(w.place("mangrove", 12, 13), "Too deep.");
  assert.equal(w.place("mangrove", 11, 11), "", "in the shallows");
  assert.equal(w.place("mangrove", 8, 12), "", "half on the bank");
  assert.equal(w.place("mangrove", 4, 12), "", "on land");
  assert.equal(w.place("baldcypress", 12, 14), "", "a swamp tree too"); assert.equal(w.place("baldcypress", 13, 13), "Too deep.");
  assert.equal(g.water[at(12, 11)], W_SHALLOW, "still standing in it");
  assert.equal(w.moveBuilding(trees()[2].id, 16, 11), "", "and can be moved in");
  assert.equal(w.moveBuilding(trees()[2].id, 13, 13), "Too deep.");
  const again = new World(deserialize(serialize(w.state))), h = again.state.grid;
  assert.equal(again.state.buildings.filter(b => b.type === "mangrove").length, 3);
  assert.equal(h.water[at(12, 11)], W_SHALLOW);
  assert.equal(w.bulldoze([[12, 11]]), "");
  assert.equal(g.struct[at(12, 11)], 0); assert.equal(g.water[at(12, 11)], W_SHALLOW, "the pond's still there");
});

test("clutter goes on bare ground, blocks nothing, survives a save, and can be bulldozed", () => {
  const w = newPark(7), g = w.state.grid, at = (x, y) => y * g.w + x, money = w.state.money;
  assert.equal(w.decorate("fern", 10, 10, 1), "");
  assert.equal(w.state.money, money - PRICE.decor);
  assert.equal(w.decorate("fern", 10, 10, 1), "Already there.");
  assert.equal(w.decorate("fern", 10, 10, 9), "No such clutter.");
  assert.equal(w.decorate("fern", -1, 10), "Off the map.");
  assert.equal(g.struct[at(10, 10)], 0, "nothing to walk around");
  assert.deepEqual(placedDecor(deserialize(serialize(w.state)).grid, at(10, 10)), { type: "fern", look: 1 });
  assert.equal(w.bulldozePlan([[10, 10]]).refund, Math.round(PRICE.decor * REFUND));
  assert.equal(w.bulldoze([[10, 10]]), "");
  assert.equal(w.bulldoze([[10, 10]]), "Nothing to bulldoze.", "and nothing grows back");
  // What grows by itself can be cleared too, for nothing back.
  let i = 0; while (wildDecor(g, w.derived.exOf, i) < 0) i++;
  const wild = [[i % g.w, (i / g.w) | 0]];
  assert.equal(w.bulldozePlan(wild).refund, 0);
  assert.equal(w.bulldoze(wild), "");
  assert.equal(wildDecor(g, w.derived.exOf, i), -1);
  // Building over a piece takes it.
  w.decorate("stone", 12, 10); w.paint("water:shallow", [[12, 10]]);
  assert.equal(w.decorate("stone", 12, 10), "Not on water.");
  w.paint("water:none", [[12, 10]]);
  assert.equal(placedDecor(g, at(12, 10)), null);
});

// ---- the staff ----
// Every animal watered and entertained, so only food can go wrong.
const feedOnly = (w, days, each = () => {}) => { for (let h = 0; h < days * 24; h++) { for (const a of w.state.animals) { a.need.thirst = 0; a.need.enrich = 0; } w.advance(60); each(); } };

test("a pen nobody can feed says why and never empties the shed for the rest", () => {
  const { w, e, ex } = buildPark();
  w.state.sandbox = true;
  assert.equal(w.paint("fence:palisade", ring(ex - 40, 28, ex - 26, 39)), "");   // no gate
  const shut = w.state.exhibits.find(x => x.id !== e.id);
  assert.equal(w.place("feeder", ex - 34, 35), "");
  for (let n = 0; n < 4; n++) { w.spawn("lyst", e.id); w.spawn("lyst", shut.id); }
  w.hire("keeper"); w.hire("keeper");
  feedOnly(w, 3);
  assert.ok(w.state.animals.filter(a => a.ex === e.id).every(a => a.need.hunger < 80), "the pen with a gate is fed");
  assert.ok(w.state.buildings.find(b => b.type === "shed").stock.greens > 0, "no food vanished");
  assert.ok(w.state.bell.some(n => n.urgent && n.text === `Hungry in ${shut.name}: No keeper gate.`), "it says why");
  // A gate, and they come within the hour.
  assert.equal(w.paint("gate", [[ex - 34, 39]]), "");
  w.advance(60);
  assert.ok((shut.food.greens || 0) > 0, "fed as soon as there's a way in");
});

test("a big hungry herd stays fed: deliveries cover what the animals need", () => {
  const { w, e } = buildPark("concrete");
  w.state.sandbox = true; w.setBiome(e.id, "grassland");
  for (let n = 0; n < 4; n++) w.spawn("coty", e.id);   // 96 greens a day, and the shed opens with 120
  w.hire("keeper"); w.hire("mechanic");
  let worst = 0;
  feedOnly(w, 8, () => { worst = Math.max(worst, ...w.state.animals.map(a => a.need.hunger)); });
  assert.equal(w.state.animals.length, 4); assert.ok(worst < 90, `never starving (worst ${Math.round(worst)})`);
});

test("the hungriest pen comes first, then the nearest job", () => {
  const { w, e, ex } = buildPark();
  w.state.sandbox = true;
  const s = w.state, near = s.nextId++, far = s.nextId++, fix = (id, x, pri) => ({ id, key: "fix:" + id, kind: "repair", role: "mechanic", tile: idx(s.grid, x, 39), pri, by: 0, why: "" });
  s.jobs.push(fix(far, ex - 18, 1), fix(near, ex - 6, 1));
  w.hire("mechanic"); w.advance(12);
  assert.equal(s.staff[0].job, near, "the nearer of two equal jobs");
  w.spawn("lyst", e.id); s.animals[0].need.hunger = 60;
  w.advance(16);
  assert.equal(s.jobs.find(j => j.kind === "feed").pri, 4, "someone hungry at an empty feeder can't wait");
});

test("staff find something to do, and never get stuck in a pen that turns dangerous", () => {
  const { w, e, ex } = buildPark("concrete");
  w.state.sandbox = true; w.setBiome(e.id, "desert"); w.spawn("lyst", e.id); e.food.greens = 120;
  w.hire("keeper"); const k = w.state.staff[0];
  w.advance(120);
  assert.ok(k.mind && ["watch", "stroll"].includes(k.mind.do), "off to see the animals");
  k.x = ex - 11.5; k.y = 33.5; k.path = []; k.t = 0; k.job = 0; w.spawn("dime", e.id);
  w.advance(60);
  assert.notEqual(w.derived.exOf[idx(w.state.grid, Math.floor(k.x), Math.floor(k.y))], e.id, "out through the gate");
});

test("applicants are different people; hiring takes that one, and mornings bring new ones", () => {
  const w = newPark(11), s = w.state, all = s.hr.applicants;
  assert.equal(all.length, 12); assert.equal(new Set(all.map(a => a.name)).size, 12);
  assert.ok(all.every(a => a.traits.length && a.cost > 0 && (a.role !== "keeper" || SPECIES[a.loves])));
  const a = all[1], money = s.money;
  assert.equal(w.hire(a.id), ""); assert.equal(s.money, money - a.cost);
  assert.equal(s.staff[0].name, a.name); assert.deepEqual(s.staff[0].traits, a.traits);
  assert.equal(s.hr.applicants.length, 12, "someone else applies"); assert.equal(w.hire(a.id), "They've gone.");
  const before = s.hr.applicants.map(x => x.id); w.advance(DAY_MIN);
  assert.ok(!s.hr.applicants.some(x => before.includes(x.id)), "new faces every morning");
});

test("staff earn stars by working, and traits and stars change how they work", () => {
  const { w, e } = buildPark(); w.state.sandbox = true;
  w.hire("keeper"); const k = w.state.staff[0]; Object.assign(k, { traits: [], xp: 11.5, loves: "lyst" });
  const pay = wageOf(k), slow = workTime(k), pace = walkSpeed(k);
  w.spawn("lyst", e.id); w.advance(180);
  assert.ok(k.done.feed > 0); assert.equal(stars(k), 2); assert.ok(w.state.bell.some(n => n.text === `${k.name} earned a star: 2 of 5.`));
  assert.ok(wageOf(k) > pay && workTime(k) < slow && walkSpeed(k) > pace);
  k.traits = ["quick", "clumsy"]; assert.ok(walkSpeed(k) > pace * 1.3 && workTime(k) > slow);
});

test("staff from an older save become people and keep their jobs", () => {
  const { w } = buildPark(); w.hire("keeper"); w.hire("guard");
  const raw = JSON.parse(serialize(w.state)); delete raw.hr;
  raw.staff = raw.staff.map((m, i) => ({ id: m.id, role: m.role, name: `Keeper ${i + 1}`, x: m.x, y: m.y, face: 1, fx: 0, fy: 0, path: [], job: 0, stage: "", carry: null, t: 0 }));
  const w2 = new World(deserialize(JSON.stringify(raw)));
  assert.deepEqual(w2.state.staff.map(m => m.role), ["keeper", "guard"]);
  assert.ok(w2.state.staff.every(m => !/\d/.test(m.name) && m.traits.length && m.look >= 0)); assert.equal(w2.state.hr.applicants.length, 15);
  w2.advance(300);
});

test("the gates keep hours: guests come from nine, peak around midday, and are home at night", () => {
  let sum = 0; for (let c = 0; c < DAY_MIN; c++) sum += gateRush(c + 0.5) / DAY_MIN;
  assert.ok(Math.abs(sum - 1) < 0.01, "over a day the rush averages out, so it doesn't change what a park earns: " + sum);
  const { w, e } = buildPark(), s = w.state;
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  assert.equal(hourOf(s.clock), 8, "a new park starts an hour before opening");
  w.hire("keeper");
  const by = {};
  for (let c = 0; c < DAY_MIN * 2; c += 15) { w.advance(15); const h = Math.round(hourOf(s.clock) * 2) / 2; by[h] = Math.max(by[h] || 0, s.guests.length); }
  for (const h of [0, 3, 6, 8.5, 23]) assert.equal(by[h], 0, "nobody at " + h);
  const peak = Number(Object.entries(by).sort((a, b) => b[1] - a[1])[0][0]);
  assert.ok(by[peak] > 3 && peak >= 11 && peak <= 17, "busiest in the middle of the day: " + peak);
  s.clock = minuteAt(22); assert.ok(!isOpen(s));
});

test("fish never rest: they swim and stop to hover, day and night", () => {
  for (const sp of ["dunk", "saca"]) {
    const { w, e } = pen(sp, 14, 9), did = {}; w.spawn(sp, e.id);
    for (let c = 0; c < DAY_MIN * 2; c += 2) { w.advance(2); for (const a of w.state.animals) { Object.assign(a.need, { hunger: 0, enrich: 0 }); a.health = 100; const k = a.act + (a.path.length ? " moving" : ""); did[k] = (did[k] || 0) + 1; } }
    assert.ok(!did.rest && !did["rest moving"], sp + " rested");
    assert.ok(did.hover > 40, `${sp} hovers: ${JSON.stringify(did)}`);
    assert.ok(did["wander moving"] > did.hover, `${sp} mostly swims: ${JSON.stringify(did)}`);
  }
});

test("day animals sleep at night and night animals by day", () => {
  const { w, e } = buildPark("concrete"), s = w.state, lying = {};
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 3; k++) w.spawn("lyst", e.id);
  const arth = [0, 1, 2].map(() => w.spawn("arth", e.id));
  assert.ok(arth.length);
  for (let c = 0; c < DAY_MIN * 3; c += 10) {
    w.advance(10); for (const a of s.animals) { Object.assign(a.need, { hunger: 0, thirst: 0, enrich: 0 }); a.health = 100; }
    const h = hourOf(s.clock), part = h >= 9 && h < 19 ? "day" : h >= 22 || h < 5 ? "night" : "";
    if (part) for (const a of s.animals) { const k = a.sp + part, l = lying[k] = lying[k] || [0, 0]; l[0] += a.act === "rest" ? 1 : 0; l[1]++; }
  }
  const share = k => lying[k][0] / lying[k][1];
  assert.ok(share("lystnight") > 0.7 && share("lystday") < 0.4, `Lystrosaurus: ${share("lystnight")} at night, ${share("lystday")} by day`);
  assert.ok(share("arthday") > 0.7 && share("arthnight") < 0.4, `Arthropleura: ${share("arthday")} by day, ${share("arthnight")} at night`);
});

test("an exhibit takes a name, keeps it through a save, and refuses an empty one", () => {
  const { w, e } = buildPark();
  assert.equal(w.rename(e.id, "  Sail   Back <Ridge>  "), "");
  assert.equal(e.name, "Sail Back <Ridge>");
  assert.equal(w.rename(e.id, "   "), "No name.");
  assert.equal(w.rename(e.id, "x".repeat(99)), ""); assert.equal(e.name.length, 24);
  w.rename(e.id, "Lizard Lawn"); w.changed();
  assert.equal(deserialize(serialize(w.state)).exhibits.find(x => x.id === e.id).name, "Lizard Lawn");
});

test("animals are numbered by species as they arrive, take a name, and keep who they are through a save", () => {
  const { w, e } = buildPark(), s = w.state, [a, b, c] = ["lyst", "lyst", "arth"].map(sp => w.spawn(sp, e.id));
  assert.deepEqual([a, b, c].map(x => x.name), ["Lystrosaurus 1", "Lystrosaurus 2", "Arthropleura 1"]);
  w.sellAnimal(b.id);
  assert.equal(w.spawn("lyst", e.id).name, "Lystrosaurus 3", "a number is never used again");
  assert.equal(w.rename(a.id, "  Biscuit "), ""); assert.equal(a.name, "Biscuit");
  assert.equal(w.rename(a.id, " "), "No name.");
  const back = deserialize(serialize(s)), old = JSON.parse(serialize(s));
  assert.deepEqual(back.animals.map(x => [x.name, x.traits]), s.animals.map(x => [x.name, x.traits]));
  w.died(a.id); assert.ok(s.bell.some(n => n.text === "Biscuit the Lystrosaurus has died. Fined $1,500."));
  // A park from before names.
  delete old.named; delete old.bonds; for (const x of old.animals) { delete x.name; delete x.traits; delete x.pen; delete x.missing; }
  const was = deserialize(JSON.stringify(old));
  assert.deepEqual(was.animals.map(x => x.name), ["Lystrosaurus 1", "Arthropleura 1", "Lystrosaurus 2"]);
  assert.ok(was.animals.every(x => x.traits.length)); assert.equal(was.named.lyst, 2);
  new World(was).advance(DAY_MIN); assert.ok(Object.keys(was.bonds).length, "and they start getting to know each other");
});

test("animals get one trait or two of different kinds, all of them turn up, and they change how it lives", () => {
  const { w, e } = buildPark(), many = Array.from({ length: 300 }, () => w.spawn("lyst", e.id).traits), seen = new Set(many.flat());
  assert.equal(seen.size, Object.keys(ANIMAL_TRAITS).length);
  assert.ok(many.every(t => t.length === 1 || t.length === 2 && ANIMAL_TRAITS[t[0]].kind !== ANIMAL_TRAITS[t[1]].kind));
  const two = many.filter(t => t.length === 2).length / 300; assert.ok(two > 0.25 && two < 0.45, `${two} have two`);
  // The same day lived with each trait: how often it lies down, and how stressed a poor pen makes it.
  const live = trait => {
    const { w, e } = buildPark(), a = w.spawn("lyst", e.id); a.traits = [trait]; let lay = 0, n = 0;
    w.setBiome(e.id, "tundra");
    for (let m = 0; m < DAY_MIN * 4; m += 5) { w.advance(5); Object.assign(a.need, { hunger: 0, thirst: 0, enrich: 0 }); const h = hourOf(w.state.clock); if (h >= 8 && h < 19) { n++; lay += a.act === "rest"; } }
    return { lay: lay / n, stress: a.stress };
  };
  const [lazy, restless, jumpy, easy] = ["lazy", "restless", "skittish", "easygoing"].map(live);
  assert.ok(lazy.lay > restless.lay + 0.1, `lazy ${lazy.lay}, restless ${restless.lay}`);
  // In a pen that's only just too small, nerves alone don't make one ill.
  const tight = buildPark("concrete"), four = Array.from({ length: 4 }, () => tight.w.spawn("coty", tight.e.id));
  tight.w.setBiome(tight.e.id, "grassland"); for (const a of four) a.traits = ["skittish"];
  for (let h = 0; h < 48; h++) { for (const a of four) Object.assign(a.need, { hunger: 0, thirst: 0, enrich: 0 }); tight.w.advance(60); }
  assert.ok(four.every(a => a.stress > 60 && a.stress < 70), `${four.map(a => a.stress)}`);
  assert.ok(jumpy.stress > easy.stress * 1.4 && easy.stress > 0, `skittish ${jumpy.stress}, easygoing ${easy.stress}`);
});

// Days pass with every need met.
const easyDays = (w, days, each = () => {}) => { for (let k = 0; k < days * 180; k++) { w.advance(4); for (const a of w.state.animals) Object.assign(a.need, { hunger: 10, thirst: 10, enrich: 10 }); each(k); } };
const bondOf = (w, a, b) => w.state.bonds[`${Math.min(a.id, b.id)}:${Math.max(a.id, b.id)}`];

test("a herd keeps closer together than loners would, round one leader", () => {
  const spread = herd => {
    const was = SPECIES.lyst.herd; SPECIES.lyst.herd = herd;
    try {
      const { w, e } = pen("lyst", 20, 14), all = Array.from({ length: 6 }, () => w.spawn("lyst", e.id)); let d = 0, n = 0;
      easyDays(w, 5, k => { w.state.bonds = {}; if (k > 180) for (const a of all) for (const b of all) if (a !== b) { d += Math.hypot(a.x - b.x, a.y - b.y); n++; } });
      if (herd) assert.equal(new Set(all.map(a => leaderOf(w.state, a))).size, 1); else assert.equal(leaderOf(w.state, all[0]), null);
      return d / n;
    } finally { SPECIES.lyst.herd = was; }
  };
  const [herd, loners] = [spread(true), spread(false)]; assert.ok(herd < loners * 0.85, `${herd} against ${loners}`);
});

test("sharing a pen makes friends and rivals; friends miss each other apart, and a death is grieved without killing anyone", () => {
  const { w, e } = pen("lyst", 20, 14), s = w.state, [a, b, c] = Array.from({ length: 3 }, () => w.spawn("lyst", e.id));
  for (const x of [a, b, c]) x.traits = ["greedy"].slice(1);
  w.advance(60); bondOf(w, a, b).c = 1; bondOf(w, a, c).c = -1; bondOf(w, b, c).c = 0;
  easyDays(w, 4);
  assert.deepEqual([friendsOf(s, a), rivalsOf(s, a), friendsOf(s, c)], [[b], [c], []]);
  assert.ok(s.bell.some(n => n.text === "Lystrosaurus 1 and Lystrosaurus 2 are friends."));
  assert.deepEqual(deserialize(serialize(s)).bonds, s.bonds);
  w.crate(b.id); easyDays(w, 1);
  assert.equal(a.missing, b.name); assert.ok(s.bell.some(n => /miss each other/.test(n.text)));
  const sad = a.happy; assert.equal(w.uncrate(b.id), ""); easyDays(w, 1);
  assert.equal(a.missing, ""); assert.ok(a.happy > sad, `${a.happy} with, ${sad} without`);
  w.died(b.id);
  assert.equal(a.missing, b.name); assert.equal(c.missing, ""); assert.ok(!Object.keys(s.bonds).some(k => k.split(":").includes(String(b.id))));
  easyDays(w, 2); assert.ok(a.missing && a.stress < 70 && a.health === 100, "sad, not ill");
  easyDays(w, 2); assert.equal(a.missing, "", "it passes");
});

test("rivals squabble side by side, both at once, and nobody is hurt", () => {
  for (const sp of ["lyst", "dime", "anom"]) {
    const { w, e } = pen(sp, 20, 14), [a, b] = [w.spawn(sp, e.id), w.spawn(sp, e.id)]; let on = 0;
    w.advance(60); bondOf(w, a, b).c = -1; bondOf(w, a, b).v = -100;
    easyDays(w, 6, () => {
      if (!(a.act === "spat" && a.spat.on && a.t > 1)) return;
      on++; assert.ok(b.act === "spat" && b.spat.on); assert.ok(Math.abs(a.y - b.y) < 0.5 && Math.sign(b.x - a.x) === a.face && a.face === -b.face, "face to face");
    });
    assert.ok(on > 0, sp + " squabbled"); assert.ok(a.health === 100 && b.health === 100);
  }
});

test("a newcomer hangs back for its first days, and never leads", () => {
  const { w, e } = pen("lyst", 20, 14), s = w.state; for (let k = 0; k < 3; k++) w.spawn("lyst", e.id).traits = ["playful"];
  easyDays(w, 2); const late = w.spawn("lyst", e.id); late.traits = ["bold"]; w.advance(60);
  assert.ok(isNew(s, late)); assert.ok(!isNew(s, s.animals[0])); assert.notEqual(leaderOf(s, late), late);
  easyDays(w, 2.2); assert.ok(!isNew(s, late)); assert.equal(leaderOf(s, late), late, "a bold one leads once it knows the pen");
});

test("nobody pays to see a park with no animals", () => {
  const { w, e } = buildPark(), s = w.state;
  w.setBiome(e.id, "desert");
  w.advance(DAY_MIN * 2);
  assert.equal(s.books.last.visitors + s.books.last.tickets + s.guests.length, 0);
  w.spawn("lyst", e.id); w.hire("keeper"); w.advance(DAY_MIN);
  assert.ok(s.books.last.visitors > 0, "one animal is something to see");
});

test("a badly worn fence is said once, and again only after it was mended", () => {
  const { w, e } = buildPark(), s = w.state, said = () => s.bell.filter(n => /Damaged fence/.test(n.text));
  const f = w.derived.ex.get(e.id).fences[0];
  s.grid.cond[f] = 40; w.advance(120); assert.equal(said().length, 0, "worn is not damaged");
  s.grid.cond[f] = 10; w.advance(180);
  assert.deepEqual(said().map(n => n.text), [`Damaged fence in ${e.name}: no mechanic.`]);
  const w2 = new World(deserialize(serialize(s))); w2.advance(120);
  assert.equal(w2.state.bell.filter(n => /Damaged fence/.test(n.text)).length, 1, "not again after a reload");
  w.hire("mechanic"); for (let k = 0; k < 30 && s.grid.cond[f] < 50; k++) w.advance(20);
  assert.ok(s.grid.cond[f] > 50, "mended"); w.advance(60);
  s.grid.cond[f] = 10; w.advance(1); w.checkFences();
  assert.equal(said().length, 2); assert.equal(said()[0].text, `Damaged fence in ${e.name}.`);
});

test("guests remember what they saw, say what they went without, and the day's tally adds up", () => {
  const { w, e } = buildPark(), s = w.state;
  w.setBiome(e.id, "desert");
  for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  w.hire("keeper"); w.advance(DAY_MIN);   // through a night: yesterday is a whole day
  const d = s.opinion.last, gone = d.happy + d.fine + d.upset;
  assert.equal(gone, s.books.last.visitors, "everyone who left was counted");
  assert.ok(d.loved.lyst > 0 && d.loved.lyst <= gone, "some came for Lystrosaurus");
  assert.ok(d.grumbles.gift > 0 && !d.grumbles.bladder === !s.opinion.last.grumbles.bladder);
  assert.ok(s.opinion.reviews.length > 0 && s.opinion.reviews.length <= 6);
  for (const r of s.opinion.reviews) { const said = words(r); assert.ok(said && !/undefined|\{a\}/.test(said), said); }
  s.clock = 360; w.advance(60);
  const looker = () => s.guests.find(x => x.saw.length && !s.guests.some(y => y.gate && (y === x || x.party && y.party === x.party)));   // and nobody they came with is on the way out
  for (let k = 0; k < 60 && !looker(); k++) w.advance(1);
  const m = looker(); assert.ok(m, "someone has seen something");
  assert.equal(m.saw[0].ex, e.id); assert.equal(m.saw[0].sp, "lyst");
  assert.equal(m.saw[0].how, suits(m.id, "lyst") ? "heart" : "happy");
  assert.equal(guestName(m.id), guestName(m.id)); assert.ok(tasteOf(m.id));
  m.bladder = 100; m.path = []; m.plan = ""; m.t = 0; const before = s.opinion.today.grumbles.bladder || 0;
  w.advance(1); assert.ok(m.miss.includes("bladder")); assert.equal(grumbleInfo("bladder").text, "No restroom.");
  m.path = []; m.plan = ""; m.t = 0; w.advance(1); assert.equal(s.opinion.today.grumbles.bladder, before + 1, "counted once a guest");
  const t = deserialize(serialize(s)); assert.deepEqual(t.opinion, s.opinion);
  const old = JSON.parse(serialize(s)); delete old.opinion; for (const x of old.guests) { delete x.saw; delete x.miss; }
  const w2 = new World(deserialize(JSON.stringify(old))); w2.advance(DAY_MIN); assert.ok(w2.state.opinion.last, "a park from before plays on");
});

test("a low score names what went wrong, a high one what they loved", () => {
  const s = newPark(7).state, id = [...Array(60).keys()].find(i => tasteOf(i) === "hunters"), base = { id, fun: 40, hunger: 0, bladder: 0, tired: 0, miss: [], saw: [{ ex: 1, sp: "dime", how: "heart" }] };
  assert.ok(suits(id, "dime") && suits(id, "trex") && !suits(id, "lyst"));
  assert.ok(funOf(id, [{ sp: "dime", happy: 100 }]) > 7, "more fun from what they came for");
  assert.equal(review(s, base).about, "loved"); assert.match(words(review(s, base)), /Dimetrodon/);
  assert.equal(review(s, { ...base, saw: [{ ex: 2, sp: "coty", how: "heart" }, ...base.saw] }).sp, "dime", "their own kind of animal comes first");
  assert.equal(review(s, { ...base, fun: 5, bladder: 100, miss: ["bladder far"] }).about, "bladder far");
  assert.equal(grumbleInfo("bladder far").text, "Can't reach a restroom.");
  assert.equal(visitStars(s, { ...base, panic: true }), 0.5); assert.equal(review(s, { ...base, panic: true }).about, "loose");
});

test("weather follows the day and hour: dry at first, snow only in winter and lying after it, every kind turns up", async () => {
  const { weatherAt, flashAt } = await import("../src/view/weather.js"), at = (day, clock) => weatherAt({ day, clock }), seen = {}, snowy = new Set();
  let last = at(1, 0), jump = 0, deepest = 0;
  for (let day = 1; day <= 160; day++) for (let clock = 0; clock < 720; clock += 10) {
    const w = at(day, clock);
    if (day === 1) assert.equal(w.kind, "");
    if (w.kind) seen[w.kind] = (seen[w.kind] || 0) + 1;
    if (w.kind === "snow") snowy.add(w.season);
    jump = Math.max(jump, w.kind === last.kind ? Math.abs(w.amount - last.amount) : Math.max(w.amount, last.amount), Math.abs(w.cover - last.cover)); deepest = Math.max(deepest, w.cover); last = w;
  }
  assert.deepEqual(Object.keys(seen).sort(), ["fog", "rain", "snow", "storm"]);
  const storm = { kind: "storm", amount: 1 }; let lit = 0; for (let t = 0; t < 120; t += 0.05) if (flashAt(storm, t) > 0) lit++;
  assert.ok(lit > 60 && lit < 600, "lightning now and then: " + lit); assert.equal(flashAt({ kind: "rain", amount: 1 }, 5), 0);
  assert.ok(snowy.has("Winter") && !snowy.has("Summer"), [...snowy].join());
  assert.ok(deepest > 0.7, "snow piles up"); assert.ok(jump < 0.4, "it comes and goes gradually: " + jump);
  assert.deepEqual(at(26, 300), at(26, 300));
  for (let day = 1; day <= 280; day++) for (let clock = 0; clock < 720; clock += 30) { const { kind } = at(day, clock), f = tempNow({ day, clock }); assert.ok(kind !== "rain" && kind !== "storm" || f > 32, `rain at ${f}`); assert.ok(kind !== "snow" || f < 50, `snow at ${f}`); }
});

// ---- weather and shelters ----
const { forceWeather, skyNow, minds } = await import("../src/sim/weather.js");
const { hidden, indoors, doorstep, hasShelter, roomFor } = await import("../src/sim/dens.js");
// A roomy grassland pen with n of a species that have settled in, their needs kept low by fine().
function stormPark(sp, n, shelters = [], biome = "grassland") {
  const w = newPark(11), s = w.state; researchAll(w); s.sandbox = true;
  assert.equal(w.paint("fence:concrete", ring(10, 10, 50, 34)), "");
  const e = s.exhibits[0]; w.setBiome(e.id, biome); w.paint("water:shallow", line(12, 12, 14, 13));
  for (const [type, x, y] of shelters) assert.equal(w.place(type, x, y), "");
  for (let k = 0; k < n; k++) w.spawn(sp, e.id);
  for (const a of s.animals) a.traits = [];
  const fine = mins => { for (let k = 0; k < mins / 5; k++) { w.advance(5); for (const a of s.animals) Object.assign(a.need, { hunger: 10, thirst: 10, enrich: 10 }); } };
  return { w, s, e, fine, roofed: () => s.animals.filter(hidden).length };
}
const under = (sky, f) => { forceWeather(sky); try { return f(); } finally { forceWeather(null); } };

test("a shelter is solid with a doorway at one end, goes in a pen, and takes animals its size", () => {
  const { w, s, e } = stormPark("lyst", 1, [["shelter_timber_s", 30, 20]]), g = s.grid, t = () => w.derived.ex.get(e.id), b = s.buildings.find(b => b.type === "shelter_timber_s");
  assert.equal(w.placeProblem("shelter_timber_s", 60, 20), "Night Boxes go inside an exhibit.");
  for (let x = 30; x < 37; x++) for (const y of [20, 21]) assert.equal(walkable(g, idx(g, x, y), "land"), false);
  assert.deepEqual(t().shelters, [b.id]); assert.equal(doorstep(g, b), idx(g, 37, 21)); assert.equal(doorstep(g, { ...b, rot: 2 }), idx(g, 29, 21));
  assert.equal(w.frontProblem(b.type, 30, 20, 0), ""); assert.equal(w.frontProblem(b.type, 43, 20, 0), "Doorway is blocked."); assert.equal(w.frontProblem(b.type, 43, 20, 2), "");
  assert.ok(hasShelter(s, t(), "lyst") && !hasShelter(s, t(), "coty")); assert.ok(roomFor(s, t(), 4) && !roomFor(s, t(), 5));
  const dens = Object.values(BUILDINGS).filter(d => d.den); assert.equal(dens.length, 9);
  for (const d of dens) { assert.ok(existsSync(d.sprite), d.sprite); const same = dens.filter(o => o.den.size === d.den.size); assert.ok(same.every(o => o.price === d.price && o.den.holds === d.den.holds), "looks are only looks"); if (d.den.mask) assert.ok(existsSync(d.den.mask)); }
});
test("an animal built low uses a smaller shelter than its size class says, if it clears the doorway and isn't too long", () => {
  const { w, s, e, roofed, fine } = stormPark("noth", 2, [["shelter_rock_s", 28, 20]], "coastal"), t = w.derived.ex.get(e.id); s.bonds = {};
  assert.ok(hasShelter(s, t, "noth") && !hasShelter(s, t, "scut")); under({ kind: "storm", amount: 1 }, () => fine(300)); assert.equal(roofed(), 2);
  const dens = [[2, 31, 7], [4, 86, 14]];   // size, the lowest doorway in px (tools/sprites/shelters.py prints it), the shortest front in tiles
  for (const [k, sp] of Object.entries(SPECIES)) if (sp.moves !== "swim" && sp.size > 2 && sp.sprite) {
    const c = sp.sprite.scale || 1, [l, top, r, foot] = sp.sprite.box.east, fit = dens.find(([, tall, long]) => (foot - top) * c <= tall && (r - l) * c <= long * 16 * 0.8);
    assert.equal(sp.den ?? sp.size, Math.min(sp.size, fit?.[0] ?? 5), k);
  }
});
test("a shelter turns: end-on it is as long as its front, and animals walk in and out on the side its doorway is", () => {
  for (const type of Object.keys(BUILDINGS).filter(k => BUILDINGS[k].den)) for (const rot of [0, 1, 2, 3]) {
    const p = stormPark("lyst", 0), { w, s } = p, def = BUILDINGS[type], side = rot === 0 || rot === 3 ? 1 : -1, y = 12; s.bonds = {};
    assert.equal(w.place(type, 22, y, rot), "", type + rot); const b = s.buildings.at(-1), [bw, bh] = bldSize(def, rot);
    for (let k = 0; k < 2; k++) w.spawn("lyst", p.e.id).traits = [];
    if (rot & 1) assert.ok(bh === def.w && bw > def.h, type); else assert.deepEqual([bw, bh], [def.w, def.h]);
    assert.equal([...s.grid.bld].filter(i => i === b.id).length, bw * bh);
    assert.equal(doorstep(s.grid, b), idx(s.grid, side > 0 ? 22 + bw : 21, y + bh - 1 - (rot & 1 ? def.views.side.den.up : 0)));
    under({ kind: "storm", amount: 1 }, () => p.fine(400)); assert.equal(p.roofed(), 2, "all in, " + type + rot);
    for (const a of s.animals) assert.ok(side > 0 ? a.x > 22 + bw : a.x < 22);
    under({ kind: "", amount: 0 }, () => { s.day = 1; s.clock = 300; p.fine(150); }); assert.equal(s.animals.filter(indoors).length, 0, "out again, " + type + rot);
  }
});
test("Turn goes round a shelter's ends, or flips one with no picture of its end; an old flipped one stays as it was", () => {
  assert.deepEqual([0, 1, 2, 3].map(r => nextRot(BUILDINGS.shelter_timber_m, r)), [1, 2, 3, 0]);
  const flat = { ...BUILDINGS.shelter_rock_l, views: undefined }; assert.deepEqual([nextRot(flat, 0), nextRot(flat, 2), nextRot(flat, 0, -1)], [2, 0, 2]);
  assert.ok(Object.values(BUILDINGS).every(d => !d.den || d.views && existsSync(d.views.side.sprite) && existsSync(d.views.side.ramp)), "every shelter has an end");
  const { w, s } = stormPark("lyst", 0); assert.equal(w.place("shelter_timber_m", 22, 18, 0), ""); const b = s.buildings.at(-1);
  for (const [was, now] of [[0, 0], [1, 2]]) { s.version = 32; b.rot = was; assert.equal(new World(deserialize(serialize(s))).state.buildings.find(o => o.id === b.id).rot, now); }
});
test("a full shelter takes no more; guests can't see who's inside; the biggest fit; selling or turning it puts them outside", async () => {
  const { exhibitDraw } = await import("../src/sim/guests.js"), storm = { kind: "storm", amount: 1 };
  const p = stormPark("lyst", 6, [["shelter_rock_s", 28, 20]]), b = p.s.buildings.find(b => b.type === "shelter_rock_s"); p.s.bonds = {};
  under({ kind: "", amount: 0 }, () => p.fine(10)); const before = exhibitDraw(p.s, p.e.id);
  under(storm, () => p.fine(200)); assert.equal(p.roofed(), 4); assert.equal(p.s.animals.filter(a => a.out).length, 2);
  const at = exhibitDraw(p.s, p.e.id); assert.ok(at > 0 && at < before * 0.5, `${before} ${at}`);
  assert.equal(p.w.rotateBuilding(b.id), ""); assert.equal(p.roofed(), 0); assert.ok(p.s.animals.every(a => !a.escaped && walkable(p.s.grid, idx(p.s.grid, Math.floor(a.x), Math.floor(a.y)), "land")));
  under(storm, () => p.fine(200)); assert.equal(p.roofed(), 4);
  under({ kind: "", amount: 0 }, () => { p.s.day = 1; p.s.clock = 300; p.fine(120); }); assert.equal(p.s.animals.filter(indoors).length, 0, "out again");
  const big = stormPark("argt", 1, [["shelter_thatch_l", 14, 20]]); under(storm, () => big.fine(300)); assert.equal(big.roofed(), 1); assert.ok(!big.s.animals[0].escaped);
});
test("a lamp keeps them out on show in the cold and the snow; a storm still sends them in", () => {
  const live = (kit, sky) => { const p = stormPark("dime", 3, [["shelter_timber_m", 14, 20], ...kit], "desert"); p.s.bonds = {}; p.s.day = 5; p.s.clock = 300; let n = 0, k = 0; under(sky, () => { p.fine(90); for (let i = 0; i < 24; i++) { p.fine(5); n += p.roofed(); k += 3; } }); return n / k; };
  const lamps = [["heatlamp", 30, 20], ["heatlamp", 38, 20], ["heatlamp", 34, 27]];
  for (const sky of [{ kind: "", amount: 0, temp: 5 }, { kind: "snow", amount: 1, temp: 10 }]) { const bare = live([], sky), lit = live(lamps, sky); assert.ok(bare > 0.6 && lit < 0.15, `${sky.kind} ${bare} ${lit}`); }
  const storm = live(lamps, { kind: "storm", amount: 1, temp: 60 }); assert.ok(storm > 0.6, `${storm}`);
});
test("an old save's shelters become the new ones where they fit, with the way in clear, or are paid back", () => {
  const swap = (x, y, wall) => {
    const { w, s, e } = stormPark("coty", 2), g = s.grid, id = s.nextId++; s.sandbox = false;
    if (wall) assert.equal(w.paint("fence:concrete", line(wall, 10, wall, 34)), "");
    s.buildings.push({ id, type: "shelter_timber_l", x, y, rot: 0 }); for (let v = y; v < y + 4; v++) for (let u = x; u < x + 15; u++) if (v === y || u < x + 2 || u > x + 12) { g.struct[idx(g, u, v)] = 3; g.bld[idx(g, u, v)] = id; }
    Object.assign(s.animals[0], { x: x + 6.5, y: y + 2.5, act: "rest", t: 30, path: [] }); s.version = 24; const cash = s.money;
    const n = new World(deserialize(serialize(s))), h = n.state.grid, c = n.state.buildings.find(b => b.id === id);
    assert.ok([...h.fence].every((f, i) => f === g.fence[i]), "no fence touched"); assert.ok(n.state.animals.every(a => !a.escaped && walkable(h, idx(h, Math.floor(a.x), Math.floor(a.y)), "land")));
    if (c) { assert.equal([...h.bld].filter(i => i === id).length, 54); assert.equal(n.frontProblem(c.type, c.x, c.y, c.rot), ""); }
    n.advance(30); return { c, paid: n.state.money - cash };
  };
  const a = swap(20, 18).c; assert.deepEqual([a.x, a.y, a.rot], [20, 19, 0]);
  const b = swap(35, 18).c; assert.ok(b && b.x + 18 < 50, "moved in from the fence"); const c = swap(12, 18, 28); assert.ok(!c.c && c.paid > 3000, "refunded");
});
test("in a storm the herd gets under a roof and stays calm; without one it bunches up, stressed but never ill from it", () => {
  const storm = { kind: "storm", amount: 1 };
  const spread = s => { const A = s.animals, d = []; for (const a of A) for (const b of A) if (a.id < b.id) d.push(Math.hypot(a.x - b.x, a.y - b.y)); return d.reduce((n, x) => n + x, 0) / d.length; };
  const dry = stormPark("lyst", 6, [["shelter_timber_m", 26, 20]]), wet = stormPark("lyst", 6);
  for (const p of [dry, wet]) under({ kind: "" , amount: 0 }, () => p.fine(720 * 2 + 300));
  for (const p of [dry, wet]) p.s.bonds = {};   // no rivals to keep out of each other's way
  under(storm, () => { dry.fine(300); wet.fine(300); });
  assert.equal(dry.roofed(), 6, "all in"); assert.ok(dry.s.animals.every(a => !a.out));
  assert.ok(wet.s.animals.every(a => a.out === "storm" && a.stress > 20 && a.stress < 70), wet.s.animals.map(a => Math.round(a.stress)).join());
  assert.ok(wet.s.animals.filter(a => a.act === "huddle").length >= 4, wet.s.animals.map(a => a.act).join()); assert.ok(spread(wet.s) < 5, "bunched up: " + spread(wet.s));
  const well = wet.s.animals.map(a => a.health); under(storm, () => wet.fine(720)); const worst = wet.s.animals.map(a => a.stress); assert.deepEqual(wet.s.animals.map(a => a.health), well);
  under({ kind: "", amount: 0 }, () => wet.fine(300)); assert.ok(wet.s.animals.every((a, k) => !a.out && a.stress < worst[k] / 2), "it passes");
});
test("rivals won't share a shelter", () => {
  const { s, fine, roofed } = stormPark("coty", 2, [["shelter_timber_m", 26, 20]]), [a, b] = s.animals;
  under({ kind: "", amount: 0 }, () => fine(60)); s.bonds = { [`${a.id}:${b.id}`]: { v: -100, c: -0.6, apart: 0 } };
  assert.ok(rivalsOf(s, a).includes(b)); under({ kind: "storm", amount: 1 }, () => fine(300)); assert.equal(roofed(), 1);
});
test("a year is 28 days: hot in summer, freezing in winter, and the change comes in gradually, never at midnight", () => {
  const at = (day, hour) => degrees({ day, clock: minuteAt(hour) });
  assert.deepEqual([1, 7, 8, 15, 22, 28, 29].map(d => seasonOn(d).name), ["Spring", "Spring", "Summer", "Fall", "Winter", "Winter", "Spring"]);
  forceWeather({ kind: "", amount: 0 });
  try {
    assert.ok(at(12, 14) >= 85 && at(12, 14) < 92, `${at(12, 14)}`); assert.ok(at(26, 2) <= 25, `${at(26, 2)}`); assert.ok(at(1, 14) > 60, "a new park opens on a mild day");
    for (let h = 0; h < 60 * 24; h++) { const d = at(1 + Math.floor(h / 24), h % 24), n = at(1 + Math.floor((h + 1) / 24), (h + 1) % 24); assert.ok(Math.abs(n - d) <= 4, `hour ${h}: ${d} to ${n}`); }
    const dry = at(12, 14); forceWeather({ kind: "rain", amount: 1 }); assert.ok(at(12, 14) < dry, "rain cools it");
  } finally { forceWeather(null); }
});
test("every species has a comfort range by its favorite biome or its own, and swimmers never feel the air", () => {
  const state = { day: 5, clock: 360 }, air = (sp, temp, kind = "") => under({ kind, amount: kind ? 1 : 0, temp }, () => airFor(state, { sp }));
  for (const sp of Object.keys(SPECIES)) { const [lo, hi] = comfortOf(sp); assert.ok(hi - lo >= 40, sp); assert.equal(air(sp, 62) === 0 || hi < 62, true, sp); }
  assert.equal(air("mamm", 10), 0); assert.ok(air("mamm", 88) > 0.8); assert.ok(air("spin", 10) < -0.6); assert.equal(air("mosa", 0), 0);
  assert.ok(air("spin", 25, "snow") < air("spin", 25), "the sun takes the edge off");
});
test("a heat lamp comes on for a cold animal, warms its own pen only, needs power and costs by the hour; a misting fan does the same in the heat", () => {
  const p = stormPark("dime", 2, [["heatlamp", 30, 20], ["mistfan", 40, 20]], "desert"), [lamp, fan] = ["heatlamp", "mistfan"].map(id => p.s.buildings.find(b => b.type === id));
  const g = p.s.grid, by = idx(g, 31, 23), far = idx(g, 48, 32), feel = i => { const a = p.s.animals[0]; a.x = i % g.w + 0.5; a.y = Math.floor(i / g.w) + 0.5; return feels(p.s, p.w.derived, a); };
  p.s.day = 5; p.s.clock = 0; assert.match(p.w.placeProblem("heatlamp", 60, 20), /inside an exhibit/);
  under({ kind: "", amount: 0, temp: 70 }, () => { p.fine(30); assert.ok(!lamp.on && !fan.on && !lamp.ran, "nobody needs it"); });
  under({ kind: "", amount: 0, temp: 10 }, () => {
    p.fine(30); assert.ok(lamp.on && !fan.on); assert.equal(feel(by), 0); assert.ok(feel(far) < 0); assert.ok(!p.w.derived.eased.cold.has(idx(g, 31, 9)));
    p.w.setPower(false); assert.ok(!lamp.on && feel(by) < 0); p.w.setPower(true); assert.ok(lamp.on);
    const n = p.w.derived.eased.cold.size, cost = climateBill(p.s); p.s.science.done.push("reach", "thermostats"); p.w.changed(); assert.ok(p.w.derived.eased.cold.size > n * 1.5);
    lamp.ran = 720; assert.equal(climateBill(p.s), 24); lamp.ran = 0; assert.ok(cost <= 5);
  });
  under({ kind: "", amount: 0, temp: 125 }, () => { p.fine(30); assert.ok(fan.on && !lamp.on); assert.equal(feel(idx(g, 41, 23)), 0); });
  p.s.sandbox = false; p.s.money = 1e5; lamp.ran = 720; fan.ran = 720; p.s.clock = 719; p.w.advance(2);
  assert.ok(p.s.books.last.upkeep >= 48 && p.s.books.last.upkeep <= 50 && !(lamp.ran > 5), `${p.s.books.last.upkeep}`);
});
test("cold animals gather by a heat lamp and hot ones by a misting fan", () => {
  const live = (sp, biome, kit, temp) => { const p = stormPark(sp, 3, kit, biome); let bad = 0, n = 0, at = 0; under({ kind: "", amount: 0, temp }, () => { p.s.day = 26; p.s.clock = 0; for (let k = 0; k < 90; k++) { p.fine(5); for (const a of p.s.animals) { n++; if (feels(p.s, p.w.derived, a)) bad++; if (["warm", "cool"].includes(a.act)) at++; } } }); return { bad: bad / n, at: at / n }; };
  for (const [sp, biome, kit, temp] of [["dime", "desert", [["heatlamp", 28, 20], ["heatlamp", 36, 20]], 10], ["mamm", "tundra", [["mistfan", 24, 22], ["mistfan", 36, 22]], 88]]) {
    const without = live(sp, biome, [], temp), with_ = live(sp, biome, kit, temp); assert.ok(with_.bad < without.bad * 0.6 && with_.at > 0.2, `${sp} ${without.bad} ${with_.bad} ${with_.at}`);
  }
});
test("Wider Reach takes a heat lamp or a misting fan, not both", () => {
  const w = newPark(3), sc = w.state.science; sc.points = 200; assert.equal(w.research("reach"), "Needs Heat Lamp or Misting Fan."); assert.match(w.placeProblem("heatlamp", 5, 5), /researched/);
  sc.done.push("air:mistfan"); assert.equal(w.research("reach"), ""); assert.equal(w.research("thermostats"), "Not enough research points.");
});
test("the cold sends a Dimetrodon into a barn; the heat sends a mammoth to the water or the shade; neither makes them ill", () => {
  const live = (p, temp, mins) => { let bad = 0, n = 0, cool = 0; under({ kind: "", amount: 0, temp }, () => { for (let k = 0; k < mins / 5; k++) { p.fine(5); for (const a of p.s.animals) { n++; if (feels(p.s, p.w.derived, a)) bad++; if (a.act === "cool") cool++; } } }); return { bad: bad / n, cool }; };
  const night = p => { p.s.day = 26; p.s.clock = 0; return live(p, 10, 200); };
  const barn = stormPark("dime", 3, [["shelter_timber_m", 26, 20]], "desert"), bare = stormPark("dime", 3, [], "desert"); barn.s.bonds = {};
  const kept = night(barn).bad, out = night(bare).bad; assert.ok(kept < 0.5 && out > 0.95, `${kept} ${out}`);
  live(bare, 10, 720 * 2); assert.ok(bare.s.animals.every(a => a.feel === "cold" && a.health === 100 && a.stress < 70), bare.s.animals.map(a => Math.round(a.stress)).join());
  const open = stormPark("mamm", 3, [], "tundra"), trees = stormPark("mamm", 3, [["oak", 30, 24], ["oak", 42, 28]], "tundra");
  assert.ok(trees.w.derived.shade.has(idx(trees.s.grid, 30, 25)));
  const sun = live(open, 88, 720), shade = live(trees, 88, 720); assert.ok(shade.cool > 0 && shade.bad < sun.bad * 0.8, `${shade.bad} ${sun.bad}`);
  assert.ok(trees.s.animals.every(a => a.health === 100));
});
test("weather is taken by species and nerves: rain sends in the skittish, Tiktaalik like it, swimmers never notice", () => {
  const sky = kind => ({ kind, amount: 1 }), a = (sp, ...traits) => ({ sp, traits });
  assert.ok(minds(a("lyst"), sky("rain")) < 0.5 && minds(a("lyst", "skittish"), sky("rain")) >= 0.5); assert.equal(minds(a("lyst", "bold"), sky("rain")), 0);
  assert.ok(minds(a("tikt"), sky("rain")) < 0); assert.equal(minds(a("mosa"), sky("storm")), 0); assert.equal(minds(a("lyst"), sky("fog")), 0);
  assert.equal(minds(a("lyst"), { kind: "storm", amount: 0.1 }), 0);
  const { s, fine, roofed } = stormPark("lyst", 4, [["shelter_rock_m", 26, 20]]); s.animals[0].traits = ["skittish"]; s.bonds = {};
  under(sky("rain"), () => fine(200)); assert.ok(roofed() < 4, "most carry on"); assert.equal(s.animals.filter(a => a.out).length, 0);
});
test("a T. rex fits a large shelter only, and animals sleep under a roof in fine weather", () => {
  const { w, s, fine } = stormPark("trex", 1, [["shelter_thatch_m", 16, 14], ["shelter_rock_l", 20, 24]], "temperate"), rex = s.animals[0];
  under({ kind: "storm", amount: 1 }, () => fine(300));
  assert.ok(hidden(rex)); assert.equal(s.buildings.find(b => b.id === rex.den).type, "shelter_rock_l");
  const p = stormPark("coty", 2, [["shelter_timber_m", 26, 20]]); let naps = 0, slept = 0;
  under({ kind: "", amount: 0 }, () => { for (let k = 0; k < 288; k++) { p.fine(5); const h = hourOf(p.s.clock); if (h < 5) for (const a of p.s.animals) if (a.act === "rest" && !a.path.length) { naps++; if (indoors(a)) slept++; } } });
  assert.ok(naps > 10 && slept > naps * 0.8, `${slept} of ${naps}`);
  assert.deepEqual(skyNow({ day: 1, clock: 300 }), { kind: "", amount: 0 });
});

// ---- hunts, fights and piles ----
const mended = w => { w.state.grid.cond.fill(100); w.state.testing = {}; };
const huntPark = (hunter, prey, n, each = () => {}) => {
  const { w, e } = pen(hunter, 28, 16, { biome: SPECIES[prey].biomes[0] }); w.state.nextId = 14;   // who they are goes by their ids
  const a = w.spawn(hunter, e.id), all = Array.from({ length: n }, () => w.spawn(prey, e.id));
  return { w, e, a, all, run: (days, stop = () => false) => { for (let k = 0; k < days * 1440 && !stop(); k++) { w.advance(0.5); mended(w); for (const b of all) Object.assign(b.need, { hunger: 10, thirst: 10, enrich: 10 }); a.need.thirst = 10; each(a, e); } } };
};

test("who hunts whom: smaller size classes, what the data adds, and never a plant eater", () => {
  assert.ok(preysOn("dime", "lyst") && preysOn("trex", "dime") && preysOn("mosa", "dunk") && preysOn("anom", "saca") && preysOn("anom", "tril") && preysOn("velo", "dryo") && preysOn("smil", "macr") && preysOn("post", "desm"));
  assert.ok(!preysOn("dryo", "velo") && !preysOn("macr", "smil") && !preysOn("desm", "post") && !preysOn("smil", "mglo") && !preysOn("coty", "lyst") && !preysOn("dime", "coty") && !preysOn("trex", "trex") && !preysOn("saca", "anom") && !preysOn("tril", "anom"));
});

test("a hungry, bored hunter runs one down, and eats what's left of it", () => {
  for (const [h, p] of [["dime", "lyst"], ["trex", "coty"], ["mosa", "dunk"], ["anom", "saca"], ["anom", "tril"], ["post", "desm"]]) {
    const { w, a, run } = huntPark(h, p, 3), s = w.state; let ran = false, cloud = false;
    run(6, () => { ran = ran || !!(a.hunt && a.hunt.run && s.animals.some(b => b.act === "flee")); cloud = cloud || s.scraps.some(c => c.stage === "cloud"); return s.animals.length < 4; });
    assert.equal(s.animals.length, 3, h + " made a kill"); assert.ok(ran && cloud);
    assert.ok(s.bell.some(n => / is hunting /.test(n.text)) && s.bell.some(n => / killed /.test(n.text)));
    const pile = s.piles[0], was = a.need.hunger; assert.equal(pileStage(pile), 0);
    run(0.3); assert.ok(pile.n < pile.full && a.need.hunger < was, h + " ate from it");
    assert.equal(s.animals.length, 3, "one at a time while there's meat");
    assert.deepEqual(deserialize(serialize(s)).piles, s.piles);
  }
});

test("a fed, busy hunter leaves its pen-mates alone", () => {
  const { w, run } = huntPark("dime", "lyst", 4, a => { a.need.hunger = Math.min(a.need.hunger, 45); a.need.enrich = Math.min(a.need.enrich, 60); });
  run(8); assert.equal(w.state.animals.length, 5);
});

test("crating the hunter or the prey calls it off, even in the cloud", () => {
  for (const pickOne of [0, 1]) for (const stage of ["run", "cloud"]) {
    const { w, a, run } = huntPark("dime", "lyst", 1), s = w.state, on = () => stage === "run" ? a.act === "hunt" : s.scraps.some(c => c.stage === "cloud");
    run(6, on); assert.ok(on()); assert.equal(w.crate(s.animals[pickOne].id), ""); run(0.1);
    assert.equal(s.animals.length, 2); assert.ok(!s.animals.some(b => b.act === "scrap" || b.act === "hunt")); assert.equal(s.scraps.length, 0);
  }
});

// ---- people ----
// Paths, a crowd on them and one animal loose nearby.
const loosePark = (sp, urge, { crowd = 20, kids = false, roles = [] } = {}) => {
  const w = newPark(5), s = w.state; w.setSandbox(true); s.clock = 300;
  assert.equal(w.paint("path", line(48, 30, 48, 61)), ""); assert.equal(w.paint("path", line(24, 40, 72, 40)), "");
  for (const role of roles) { Object.assign(s.hr.applicants[0], { role }); assert.equal(w.hire(s.hr.applicants[0].id), ""); }
  for (let k = 0; k < crowd; k++) { const id = s.nextId++; s.guests.push({ id, party: 0, kid: kids ? 1 : 0, seed: id, x: 25.5 + (k * 7) % 46, y: 40.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 700, at: 0 }); }
  const a = w.spawn(sp, 0); Object.assign(a, { x: 40.5, y: 35.5, ex: 0, escaped: true }); Object.assign(a.need, { hunger: urge, enrich: urge, thirst: 10 });
  return { w, s, a, run: (mins, stop = () => false) => { for (let k = 0; k < mins * 2 && !stop(); k++) w.advance(0.5); } };
};
test("a loose hunter with the urge kills guests, which fills it up some, costs a fine and scares whoever saw it", () => {
  for (const sp of ["trex", "smil", "velo"]) {
    const { s, a, run } = loosePark(sp, 90), fined = s.books.today.fines, got = () => s.books.today.killed > 0; let cloud = false;
    run(300, () => { cloud = cloud || s.scraps.some(c => c.who && ["cloud", "snatch"].includes(c.stage)); return got(); });
    assert.ok(got() && cloud, sp); assert.ok(a.need.hunger < 85 && a.noHunt > 0); assert.equal(s.books.today.fines - fined, FINES.person);
    assert.ok(s.bell.some(n => /is hunting/.test(n.text)) && s.bell.some(n => /killed a guest\. Fined/.test(n.text)));
    assert.ok(s.guests.some(m => m.panic) || !s.guests.length);
  }
});
test("loose animals leave people alone when they've had enough, eat plants or aren't dangerous, and never touch a kid", () => {
  for (const [sp, urge, opts] of [["trex", 5], ["mamm", 95], ["coel", 95], ["trex", 95, { kids: true }]]) {
    const { s, a, run } = loosePark(sp, urge, opts); let hunted = false;
    run(120, () => { if (sp === "trex" && urge < 10) a.need.hunger = a.need.enrich = 5; for (const m of s.guests) if (opts?.kids) m.kid = 1; hunted = hunted || a.act === "hunt" && (!opts || !s.guests.some(m => !m.kid)); return false; });
    assert.ok(!hunted && !s.books.today.killed, sp + urge);
  }
});
test("staff are fair game, and one that's killed is gone with their job freed", () => {
  const { w, s, a, run } = loosePark("trex", 95, { crowd: 0, roles: ["keeper"] }); s.ticket = 200; const k = s.staff[0]; run(400, () => !s.staff.length);
  assert.equal(s.staff.length, 0); assert.ok(s.bell.some(n => n.text.includes(`killed ${k.name}.`))); assert.ok(!s.jobs.some(j => j.by === k.id)); w.advance(30);
  assert.ok(!s.scraps.some(c => c.stage !== "settle")); assert.ok(!["scrap", "snatch"].includes(a.act));
});
test("the T. rex eats people in a scene of its own: stood where it needs them, gone halfway through, and as long as the picture", () => {
  const { s, a, run } = loosePark("trex", 95), shot = SPECIES.trex.snatch, on = () => s.scraps.find(c => c.stage === "snatch"); assert.ok(Math.abs(lasts("tyrannosaurus") * 2 - shot.mins) < 1e-6);
  run(300, on); const c = on(), m = s.guests.find(m => m.id === c.who); assert.ok(c && m && a.act === "snatch"); assert.ok(Math.abs(m.x - a.x - a.face * shot.reach) < 0.01 && Math.abs(m.y - a.y - 0.25) < 0.01);
  run(shot.mins, () => c.victim); assert.equal(c.victim.id, m.id); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.act === "snatch");
  run(shot.mins, () => a.act !== "snatch"); assert.ok(!s.scraps.length && a.act !== "snatch");
});
test("a loose mammoth that's stressed slams whoever comes too near: it kills them, and lets off steam", () => {
  const shot = SPECIES.mamm.snatch, park = n => { const p = loosePark("mamm", 5); p.on = () => { p.a.stress = Math.max(n, n < 50 ? 0 : p.a.stress); return p.s.scraps.find(c => c.stage === "snatch"); }; return p; }; assert.ok(Math.abs(slamLasts * 2 - shot.mins) < 1e-6);
  const calm = park(30); let charged = false; calm.run(120, () => { charged = charged || calm.a.act === "hunt"; return calm.on(); }); assert.ok(!charged && !calm.on());   // it leaves them be
  const { s, a, run, on } = park(80); run(200, on); const c = on(), m = c && s.guests.find(m => m.id === c.who); assert.ok(m && a.act === "snatch" && m.caught === a.id); a.stress = 80;
  const full = a.need.hunger; run(shot.mins, () => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.act === "snatch"); assert.ok(a.stress < 60 && a.noHunt > 0 && a.need.hunger >= full);   // it's not eating them
  assert.ok(s.bell.some(n => /killed a guest\. Fined/.test(n.text))); run(shot.mins, () => a.act !== "snatch"); assert.ok(!s.scraps.length);
  assert.equal(review(s, Object.assign({ ...m }, { fright: true, panic: true })).about, "death");
});
test("a loose Ankylosaurus that's stressed walks up to whoever comes too near, turns round and swats them: gone as the club lands", () => {
  const { s, a, run } = loosePark("anky", 5), shot = SPECIES.anky.snatch, on = () => { a.stress = 80; return s.scraps.find(c => c.stage === "snatch"); }; assert.ok(Math.abs(swatLasts * 2 - shot.mins) < 1e-6 && Math.abs(swatHits * 2 - shot.down) < 1e-6);
  let was = a.x, back = 0; run(200, () => { const c = s.scraps.find(c => c.to); if (c) back = Math.max(back, (was - a.x) * c.to[2]); was = a.x; return on(); });
  const c = on(), m = c && s.guests.find(m => m.id === c.who); assert.ok(m && a.act === "snatch" && m.caught === a.id && !m.backs);
  const way = a.face; assert.ok(back < 0.01, "it never steps backwards"); assert.ok(Math.abs(m.x - a.x - way * 4) < 0.01 && Math.abs(m.y - a.y - 0.25) < 0.01);   // it walks up face to face
  run(shot.mins, () => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.stress < 60 && a.noHunt > 0); assert.ok(s.guests.some(o => o.fright));
  run(shot.mins, () => a.act !== "snatch"); assert.ok(!s.scraps.length && a.face === -way); assert.equal(review(s, Object.assign({ ...m }, { fright: true, panic: true })).about, "death");
});
test("a loose Carnotaurus runs them down without ever stopping, walks on to where they land and eats them: gone at the bite, and moving as the picture does", () => {
  const S = SPECIES.cnot.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(buttLasts * 2, S.mins); near(buttBites * 2, S.down);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, buttSteps[i][0] * 2); near(to, buttSteps[i][1] * 2); near(by, buttSteps[i][2]); assert.equal(!!stops, !!buttSteps[i][3]); });
  for (const [far, way] of [[6, 1], [6, -1], [4.3, 1], [2.5, -1]]) {
    const { w, s, a } = loosePark("cnot", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9;
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; slow = Math.min(slow, (a.x - x) * way / 0.02); if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = (stop) => { for (let k = 0; k < 400 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 1.2 + 0.8 + 2.625);
  }
});
test("a loose Utahraptor leaps on them without breaking stride, grabs them and trots off with them as far as there's room", () => {
  const S = SPECIES.utah.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(pounceLasts * 2, S.mins); near(pounceGone * 2, S.down);
  S.steps.forEach((step, i) => { near(step[0], pounceSteps[i][0] * 2); near(step[1], pounceSteps[i][1] * 2); near(step[2], pounceSteps[i][2]); });
  const needs = 4.2 + 1.2 + 4.6;
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [2.5, -1], [6, 1, 19], [6, 1, 16], [6, 1, 9]]) {
    const { w, s, a } = loosePark("utah", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02);
    if (wall === 9) { assert.ok(a.act !== "snatch"); continue; }   // no room for any of it: the plain way
    assert.ok(m.caught && a.act === "snatch", `${far} ${wall}`); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); const went = (a.x - c.x) * way;
    if (!wall) near(went, needs + 7); else assert.ok(went >= needs - 1e-6 && went < needs + 7 && a.x < 48 + wall, `${wall} ${went}`);
  }
});
test("a loose Daeodon plows them along without breaking stride and eats them: gone at the last gulp, and moving as the picture does", () => {
  const S = SPECIES.daeo.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(plowLasts * 2, S.mins); near(plowGone * 2, S.down); assert.equal(S.steps.length, plowSteps.length);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, plowSteps[i][0] * 2); near(to, plowSteps[i][1] * 2); near(by, plowSteps[i][2]); assert.equal(!!stops, !!plowSteps[i][3]); });
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [2.5, -1], [6, 1, 9]]) {
    const { w, s, a } = loosePark("daeo", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); if (wall) { assert.ok(a.act !== "snatch"); continue; }   // no room for it: the plain way
    assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[1][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 3.4 + 5 + 0.8 + 2.2);
  }
});
test("a loose Andrewsarchus takes them on the run, beats them on the ground and eats them: gone at the last gulp, and moving as the picture does", () => {
  const S = SPECIES.andr.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(threshLasts * 2, S.mins); near(threshGone * 2, S.down); assert.equal(S.steps.length, threshSteps.length);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, threshSteps[i][0] * 2); near(to, threshSteps[i][1] * 2); near(by, threshSteps[i][2]); assert.equal(!!stops, !!threshSteps[i][3]); });
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [2.5, -1], [6, 1, 7]]) {
    const { w, s, a } = loosePark("andr", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); if (wall) { assert.ok(a.act !== "snatch"); continue; }   // no room for it: the plain way
    assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 3.4 + 1.6);
  }
});
test("a loose Hyaenodon gets them by the ankle, drags them backward and eats them: gone at the last gulp, and moving as the picture does", () => {
  const S = SPECIES.hyae.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(dragLasts * 2, S.mins); near(dragGone * 2, S.down); assert.equal(S.steps.length, dragSteps.length);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, dragSteps[i][0] * 2); near(to, dragSteps[i][1] * 2); near(by, dragSteps[i][2]); assert.equal(!!stops, !!dragSteps[i][3]); });
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [2.5, -1], [6, 1, 7]]) {
    const { w, s, a } = loosePark("hyae", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); if (wall) { assert.ok(a.act !== "snatch"); continue; }   // no room for it: the plain way
    assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 3.4 + 1.2 - 2.4 + 1.6);
  }
});
test("a loose Kelenken strikes them down with one blow and eats them: gone in the dust, and moving as the picture does", () => {
  const S = SPECIES.kele.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(strikeLasts * 2, S.mins); near(strikeGone * 2, S.down); assert.equal(S.steps.length, strikeSteps.length);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, strikeSteps[i][0] * 2); near(to, strikeSteps[i][1] * 2); near(by, strikeSteps[i][2]); assert.equal(!!stops, !!strikeSteps[i][3]); });
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [2.5, -1], [6, 1, 4]]) {
    const { w, s, a } = loosePark("kele", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); if (wall) { assert.ok(a.act !== "snatch"); continue; }   // no room for it: the plain way
    assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 3.4);
  }
});
test("a loose Spinosaurus hooks them flat and swallows them like a fish: gone at the last gulp, and moving as the picture does", () => {
  const S = SPECIES.spin.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(fishLasts * 2, S.mins); near(fishGone * 2, S.down); assert.equal(S.steps.length, fishSteps.length);
  S.steps.forEach(([from, to, by, stops], i) => { near(from, fishSteps[i][0] * 2); near(to, fishSteps[i][1] * 2); near(by, fishSteps[i][2]); assert.equal(!!stops, !!fishSteps[i][3]); });
  for (const [far, way, wall] of [[7, 1], [7, -1], [5.5, 1], [3, -1], [6, 1, 9]]) {
    const { w, s, a } = loosePark("spin", 95, { crowd: 1 }), m = s.guests[0]; let c, hit = 0, slow = 9; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"];
    if (wall) assert.equal(w.paint("fence:concrete", line(48 + wall, 33, 48 + wall, 36)), "");
    Object.assign(m, { x: 48.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5 - way * far, y: 34.25, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
    w.advance(0.02); if (wall) { assert.ok(a.act !== "snatch"); continue; }   // no room for it: the plain way
    assert.ok(m.caught && a.act === "snatch"); assert.equal(a.face, way); const from = m.x;
    for (let k = 0; k < 300 && !hit; k++) { const x = a.x; w.advance(0.02); c = s.scraps[0]; if (c.stage === "snatch" && S.mins - c.t >= S.steps[0][1] - 1e-6) hit = 1; else slow = Math.min(slow, (a.x - x) * way / 0.02); }
    assert.ok(hit && slow > 2.5, `${far} ${slow}`); assert.ok((m.x - from) * way > 0.9, "they ran for it"); near((m.x + way * SPEED.guest * CROWD.run * S.steps[0][1] - c.x) * way, S.reach + S.steps[0][2]);
    const step = stop => { for (let k = 0; k < 500 && !stop(); k++) w.advance(0.05); }; step(() => c.victim); assert.ok(!s.guests.includes(m) && s.books.today.killed === 1 && a.need.hunger < 95 && a.noHunt > 0);
    step(() => a.act !== "snatch"); assert.ok(!s.scraps.length); near((a.x - c.x) * way, 4.8 + 1.5);
  }
});
test("a Carnotaurus with something in the way of its run gets them the plain way instead", () => {
  const { w, s, a, run } = loosePark("cnot", 95, { crowd: 1 }), m = s.guests[0]; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"]; Object.assign(m, { x: 50.5, y: 34.5, t: 999, plan: "watch" }); Object.assign(a, { x: 47.5, y: 34.5, act: "hunt", hunt: { who: m.id, run: true, wind: 9, look: 0 } });
  assert.equal(w.paint("fence:concrete", line(52, 33, 52, 36)), ""); w.advance(0.05); assert.equal(s.scraps[0].kind, "person"); run(20, () => !s.guests.length); assert.equal(s.books.today.killed, 1);
});
test("a mammoth with no room to swing gives up", () => {
  const { w, s, a } = loosePark("mamm", 5, { crowd: 1 }), m = s.guests[0]; s.science.done = ["fence:stone", "fence:glass", "fence:concrete"]; Object.assign(m, { x: 50.5, y: 35.5, t: 999, plan: "watch" }); Object.assign(a, { x: 48.5, y: 35.5, stress: 90 });
  assert.equal(w.paint("fence:concrete", [...line(45, 34, 47, 36), ...line(53, 34, 54, 36)]), ""); a.act = "hunt"; a.hunt = { who: m.id, run: true, wind: 10, look: 0 }; w.advance(0.5);
  assert.ok(!m.caught && !s.scraps.length && a.act !== "snatch" && a.noHunt > 0);
});
test("a charging hunter takes whoever ends up in front of it, not only the one it set off after", () => {
  const { w, s, a } = loosePark("trex", 95, { crowd: 2 }), [far, near] = s.guests; Object.assign(far, { x: 60.5, y: 35.5, t: 999, plan: "watch" }); Object.assign(near, { x: a.x + 5, y: a.y, t: 999, plan: "watch" });
  a.act = "hunt"; a.hunt = { who: far.id, run: true, wind: 15, look: 0 }; w.advance(0.5); assert.ok(near.caught && !far.caught);
});
test("darting it mid-attack saves whoever it has, and an attack survives a reload", () => {
  for (const sp of ["trex", "smil"]) {
  const { w, s, a, run } = loosePark(sp, 95), on = () => s.scraps.some(c => c.who && c.stage === "strike");
  run(300, on); assert.ok(on()); const who = s.scraps[0].who, m = s.guests.find(m => m.id === who); assert.ok(m.caught);
  const back = new World(deserialize(serialize(s))); back.advance(20); assert.equal(back.state.books.today.killed, 1);
  w.caught(a.id); w.advance(1); assert.ok(a.crated && !m.caught && s.guests.includes(m)); assert.ok(!s.books.today.killed);
  }
});

test("bitter rivals hurt each other only when they're stressed, and a healthy one lives through it", () => {
  for (const stress of [20, 90]) {
    const { w, e } = pen("dime", 20, 14), s = w.state, [a, b] = [w.spawn("dime", e.id), w.spawn("dime", e.id)]; w.advance(60);
    let fought = false;
    for (let k = 0; k < 10 * 720 && !fought; k++) { w.advance(1); mended(w); Object.assign(bondOf(w, a, b), { v: -100, c: -1 }); for (const x of [a, b]) { x.stress = stress; Object.assign(x.need, { hunger: 10, thirst: 10, enrich: 10 }); } fought = s.bell.some(n => /in a fight/.test(n.text)); }
    assert.equal(fought, stress === 90); assert.equal(s.animals.length, 2);
    if (fought) assert.ok(a.health < 100 && b.health < 100 && Math.min(a.health, b.health) > 40);
  }
});

test("any dead animal leaves a pile, which rots to bones and then goes", () => {
  const { w, e } = pen("lyst", 12, 10), s = w.state, a = w.spawn("lyst", e.id), b = w.spawn("lyst", e.id); w.died(a.id);
  const p = s.piles[0]; assert.ok(p.n > 0 && Math.hypot(p.x - a.x, p.y - a.y) < 0.01);
  const calm = d => { for (let k = 0; k < d * 180; k++) { w.advance(4); mended(w); Object.assign(b.need, { hunger: 10, thirst: 10, enrich: 10 }); } };
  calm(2); assert.equal(p.n, p.full, "a plant eater leaves it alone");
  calm(1.2); assert.equal(pileStage(p), 2); calm(1); assert.equal(s.piles.length, 0);
});

test("guests watching a kill: hunter fans love it, gentle ones walk off and say so, nobody else in the park notices", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "desert");
  const a = w.spawn("dime", e.id), b = w.spawn("lyst", e.id);
  const at = w.derived.ex.get(e.id).viewing[0], x = at % s.grid.w + 0.5, y = Math.floor(at / s.grid.w) + 0.5, find = taste => { let i = 9000; while (tasteOf(i) !== taste) i++; return i; };
  const guest = (id, more = {}) => ({ id, x, y, face: 1, fx: 0, fy: 0, path: [], plan: "watch", at: e.id, t: 5, fun: 30, hunger: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 700, ...more });
  const fan = guest(find("hunters")), soft = guest(find("gentle")), most = guest(find("water")), away = guest(find("gentle"), { plan: "use" }), coming = guest(find("gentle"), { path: [at] });
  s.guests = [fan, soft, most, away, coming]; w.died(b.id, a.id);
  assert.ok(fan.fun > most.fun && most.fun > 30 && soft.fun < 30); assert.ok(fan.t > 5 && soft.t === 0 && soft.seen.includes(e.id), "one stays, one goes");
  assert.deepEqual([away.miss, coming.miss, fan.miss, soft.miss], [[], [], [], ["kill"]]); assert.equal(s.opinion.today.grumbles.kill, 1);
  assert.equal(review(s, soft).about, "kill"); assert.equal(review(s, fan).about, "hunt"); assert.equal(review(s, most).about, "gasp"); assert.ok(visitStars(s, soft) < visitStars(s, fan) - 1);
  for (const m of [soft, fan, most]) for (let i = 0; i < 40; i++) assert.ok(!/undefined|\{a\}/.test(words({ ...review(s, m), id: i })));
  assert.equal(grumbleInfo("kill").text, "Saw a kill."); assert.deepEqual(deserialize(serialize(s)).guests.length, 5);
  const c = w.spawn("lyst", e.id); s.guests = [guest(find("gentle"))]; w.died(c.id); assert.deepEqual(s.guests[0].miss, [], "one that just died is no kill");
});

test("a buyer is told who would eat whom, and only as news the first time", () => {
  const { w, e } = buildPark(), s = w.state, warn = sp => preyWarning(s, sp, e.id); w.setBiome(e.id, "desert");
  assert.deepEqual(warn("dime"), { text: "", fresh: false }, "an empty pen");
  w.spawn("lyst", e.id); assert.deepEqual(warn("dime"), { text: "Lystrosaurus is prey for Dimetrodon.", fresh: true }); assert.equal(warn("coty").text, "");
  w.spawn("dime", e.id); assert.equal(warn("lyst").text, "Lystrosaurus is prey for Dimetrodon."); assert.ok(!warn("lyst").fresh && !warn("dime").fresh);
  assert.match(warn("trex").text, /^\w+ and \w+ are prey for .+\.$/);
  const c = s.animals.find(a => a.sp === "lyst"); w.crate(c.id); assert.equal(warn("dime").text, "", "crated is out of reach");
  s.jobs.push({ id: 999, kind: "haul", ex: e.id, animal: c.id }); assert.match(warn("dime").text, /prey/, "on its way in counts");
});

// ---- enrichment (play.js) ----
const boredIn = (sp, n, size, items, days = 9) => {   // how bored they are on average once it has settled, fed and watered
  const { w, e } = pen(sp, ...size); items.forEach((t, k) => assert.equal(w.place(t, 25 + k * 7, 26), ""));
  for (let k = 0; k < n; k++) w.spawn(sp, e.id);
  let sum = 0, c = 0;
  for (let m = 0; m < DAY_MIN * days; m += 4) { w.advance(4); mended(w); for (const a of w.state.animals) { a.need.hunger = a.need.thirst = 0; a.health = 100; if (m > DAY_MIN * 4) { sum += a.need.enrich; c++; } } }
  return sum / c;
};
test("the same toy gets old: different ones beat more of the same", () => {
  const one = boredIn("lyst", 4, [24, 14], ["log"]), three = boredIn("lyst", 4, [24, 14], ["log", "log", "log"]), mixed = boredIn("lyst", 4, [24, 14], ["log", "forage"]);
  assert.ok(mixed < one - 10 && mixed < three - 10, `${one} with a log, ${three} with three, ${mixed} with a log and a box`);
});

test("a go wears an item off for that animal, a favorite does more, and time brings it back", () => {
  const { w, e } = pen("dodo", 20, 12), a = w.spawn("dodo", e.id), b = w.spawn("dodo", e.id);
  w.place("log", 24, 26); w.place("forage", 32, 26);
  const [log, box] = ["log", "forage"].map(t => w.state.buildings.find(b => b.type === t));
  assert.ok(treat(a, box) > treat(a, log), "dodos love a forage box");
  a.need.enrich = 80; hadGo(w.state, a, log); const after = a.need.enrich;
  assert.ok(after < 20 && a.lively > 0 && treat(a, log) < treat(b, log), "only this one is sicker of it");
  hadGo(w.state, a, log); assert.equal(treat(a, log), 0, "sick of it");
  assert.equal(hadGo(w.state, a, log), false); assert.ok(treat(a, box) > 0);
  playTick(a, DAY_MIN * 3); assert.equal(treat(a, log), 1); assert.equal(a.lively, 0);
});

test("every species has a favorite it can use", () => {
  for (const [id, s] of Object.entries(SPECIES)) { assert.ok(s.toys && s.toys.length, id); for (const t of s.toys) assert.ok(canPlay(id, t), `${id} ${t}`); }
});

test("bubble jets go in water, balls in either but never half in, and the water stays", () => {
  const { w } = pen("lyst", 20, 12); const g = w.state.grid;
  assert.equal(w.placeProblem("jet", 24, 26), "Needs water.");
  w.paint("water:deep", line(24, 26, 27, 29));
  assert.equal(w.placeProblem("ball", 27, 27), "Something is in the way.");
  assert.equal(w.placeProblem("log", 24, 26), "Something is in the way.");
  assert.equal(w.place("jet", 24, 26), ""); assert.equal(w.place("ball", 25, 28), ""); assert.equal(w.place("ball", 32, 27), "");
  assert.equal(w.bulldoze([[24, 26]]), ""); assert.ok(g.water[idx(g, 24, 26)] > 0, "water still there");
});

test("sea animals play with a jet and a floating ball, which stays afloat", () => {
  const { w, e } = pen("mosa", 34, 18), a = w.spawn("mosa", e.id), g = w.state.grid;
  assert.equal(w.place("jet", 27, 27), ""); assert.equal(w.place("ball", 42, 28), "");
  const used = new Set();
  for (let m = 0; m < DAY_MIN * 5; m += 2) { w.advance(2); a.need.hunger = 0; a.health = 100; for (const k in a.stale) used.add(k); }
  const ball = w.state.buildings.find(b => b.type === "ball");
  assert.deepEqual([...used].sort(), ["ball", "jet"]);
  assert.ok(g.water[idx(g, ball.x, ball.y)] > 0);
});

test("a ball rolls a little way, never up against a fence or a feeder, and stays where it has no room", () => {
  const { w, e } = pen("smil", 20, 12, { feeder: [30, 27] }), g = w.state.grid; w.place("ball", 27, 26);
  const b = w.state.buildings.find(b => b.type === "ball"); let moved = 0;
  for (let k = 0; k < 60; k++) {
    const [x, y] = [b.x, b.y]; w.bus.emit("rolled", { id: b.id }); moved += b.x !== x || b.y !== y;
    assert.ok(Math.abs(b.x - x) + Math.abs(b.y - y) <= 3);
    for (let yy = b.y - 1; yy <= b.y + 2; yy++) for (let xx = b.x - 1; xx <= b.x + 2; xx++) { const i = idx(g, xx, yy); assert.equal(w.derived.exOf[i], e.id); assert.ok(!g.struct[i] || g.bld[i] === b.id); }
    assert.equal(g.bld.filter(n => n === b.id).length, 4);
  }
  assert.ok(moved > 40);
  const tight = pen("dodo", 4, 4).w; tight.place("ball", 22, 22); const t = tight.state.buildings.find(b => b.type === "ball"); tight.roll(t.id); assert.deepEqual([t.x, t.y], [22, 22]);
});

test("a carcass feeds as it amuses, and a keeper brings more through the chute", () => {
  const { w, e, ex } = buildPark("concrete"); w.setBiome(e.id, "desert");
  const t = w.derived.ex.get(e.id), free = t.tiles.filter(i => t.tiles.includes(i + 1) && !w.placeProblem("carcass", i % w.state.grid.w, (i / w.state.grid.w) | 0));
  const at = free[free.length >> 1]; assert.equal(w.place("carcass", at % w.state.grid.w, (at / w.state.grid.w) | 0), "");
  const b = w.state.buildings.find(b => b.type === "carcass"), a = w.spawn("dime", e.id), shed = w.state.buildings.find(b => b.type === "shed");
  assert.equal(canPlay("lyst", "carcass"), false);
  a.need.enrich = 80; a.need.hunger = 60; hadGo(w.state, a, b); assert.ok(b.left < 40 && w.state.books.today.eaten.meat > 0);
  if (!w.state.staff.some(s => s.role === "keeper")) w.hire("keeper");
  b.left = 0; assert.equal(treat(a, b), 0, "nothing left on it"); e.food.meat = 120;
  assert.equal(w.paint("chute", [[ex - 10, 39]]), "");
  const had = shed.stock.meat; let filled = 0;
  for (let k = 0; k < 300; k++) { w.advance(1); a.need.enrich = a.need.hunger = 0; filled = Math.max(filled, b.left); }
  assert.ok(filled > 30, `hung ${filled}`); assert.ok(shed.stock.meat < had);
  assert.ok(!w.state.jobs.some(j => j.kind === "hang"));
  b.left = 0; w.advance(16); w.bulldoze([[b.x, b.y]]); w.advance(200); assert.ok(!w.state.jobs.some(j => j.kind === "hang"), "no carcass, no job");
});

test("frozen treats last and melt faster in summer, a melon goes in one go, and both suit only those who eat them", () => {
  const { w, e } = pen("mamm", 24, 14), a = w.spawn("mamm", e.id), s = w.state;
  for (const [k, t] of ["fruitice", "melon", "shank"].entries()) assert.equal(w.place(t, 25 + k * 5, 27), "");
  const [ice, melon] = ["fruitice", "melon"].map(t => s.buildings.find(b => b.type === t));
  assert.equal(canPlay("mamm", "shank"), false); assert.equal(canPlay("trex", "shank"), true); assert.equal(canPlay("mosa", "fishice"), true);
  assert.equal(w.placeProblem("fishice", 25, 30), "Needs water.");
  a.need.enrich = 80; hadGo(s, a, ice); assert.ok(ice.left > 10 && ice.left < 16, "plenty left: " + ice.left);
  const show = a.lively; a.need.enrich = 80; hadGo(s, a, melon); assert.equal(melon.left, 0); assert.ok(a.lively > show && treat(a, melon) === 0);
  const lost = day => { s.day = day; ice.left = 16; meltTick(s, DAY_MIN / 2); return 16 - ice.left; };
  assert.ok(lost(12) > lost(4) && lost(4) > lost(26) && lost(26) > 0, "summer, spring, winter");
});

test("a melon is smashed before the go is over, once, and the one who smashed it eats the pieces", () => {
  const { w, e } = pen("dodo", 20, 12), a = w.spawn("dodo", e.id); assert.equal(w.place("melon", 28, 26), "");
  const b = w.state.buildings.find(b => b.type === "melon"); a.need.enrich = 80; a.act = "idle"; a.path = []; a.t = 0; let still = 0, wore = 0;
  for (let k = 0; k < 400 && !(b.left === 0 && a.act !== "play"); k++) { w.advance(0.5); a.need.hunger = a.need.thirst = 0; if (b.left === 0 && a.act === "play") { still++; wore = a.stale.melon; } }
  assert.equal(b.left, 0); assert.ok(still > 4, "stayed for the pieces: " + still); assert.ok(wore > 0.3 && a.stale.melon <= wore, "one go, not two"); assert.equal(a.had, undefined);
});

test("keepers bring more treats, only what fits, into water from the bank, and none for animals sick of them", () => {
  const { w, e, ex } = buildPark(); w.state.sandbox = true;
  w.paint("water:deep", line(ex - 16, 30, ex - 13, 33));
  assert.equal(w.place("fishice", ex - 15, 31), "");
  const b = w.state.buildings.find(b => b.type === "fishice"), shed = w.state.buildings.find(b => b.type === "shed"), a = w.spawn("tikt", e.id);
  if (!w.state.staff.some(s => s.role === "keeper")) w.hire("keeper");
  const run = m => { let top = 0; for (let k = 0; k < m; k++) { w.advance(1); a.need.hunger = a.need.thirst = a.need.enrich = 0; a.health = 100; e.food.fish = 100; top = Math.max(top, b.left); } return top; };
  b.left = 0; a.stale.fishice = 1; const had = shed.stock.fish; run(60);
  assert.ok(b.left === 0 && shed.stock.fish === had, "sick of it: none brought");
  a.stale = {}; const top = run(300);
  assert.ok(top > 14, "brought " + top + " " + JSON.stringify(w.state.jobs.map(j => [j.kind, j.why]))); assert.ok(had - shed.stock.fish <= 33, "nothing thrown away: " + (had - shed.stock.fish));
});

test("a tank that's all water gets its frozen fish from an aquarist", () => {
  const { w, e } = pen("anom", 34, 18), a = w.spawn("anom", e.id);
  assert.equal(w.paint("ladder", [[36, 39]]), ""); w.paint("path", line(36, 40, 36, 41)); w.paint("path", line(30, 41, 59, 41));
  assert.equal(w.place("shed", 48, 43), ""); assert.equal(w.place("fishice", 35, 28), ""); assert.equal(aquarist(w), "");
  const b = w.state.buildings.find(b => b.type === "fishice"); b.left = 0; let top = 0;
  for (let k = 0; k < 400; k++) { w.advance(1); a.need.hunger = 0; a.health = 100; a.stale = {}; top = Math.max(top, b.left); }
  assert.ok(top > 14, "brought " + top + " " + JSON.stringify(w.state.jobs.map(j => [j.kind, j.why])));
});

test("a tank that's all water has its feeder on the bottom: filled by an aquarist, and by nobody else", () => {
  const { w, e } = pen("saca", 14, 9), g = w.state.grid;   // no beach at all
  assert.equal(w.paint("water:shallow", w.derived.ex.get(e.id).tiles.map(i => [i % g.w, Math.floor(i / g.w)])), "");
  assert.equal(w.place("clam", 27, 25), ""); assert.equal(w.place("jet", 23, 27), "");
  assert.equal(w.paint("ladder", [[27, 30]]), ""); w.paint("path", line(20, 31, 44, 31));
  assert.equal(w.place("shed", 38, 33), ""); w.hire("keeper"); assert.equal(aquarist(w), "");
  for (let i = 0; i < 6; i++) w.spawn("saca", e.id);
  let ate = false, waded = false, swam = false;
  for (let m = 0; m < DAY_MIN * 4; m++) {
    w.advance(1); ate ||= w.state.animals.some(a => a.act === "eat");
    const wet = w.state.staff.filter(s => g.water[Math.floor(s.y) * g.w + Math.floor(s.x)] > 0).map(s => s.role); swam ||= wet.includes("aquarist"); waded ||= wet.includes("keeper");
  }
  assert.ok(ate && e.food.greens > 0, "fed: " + e.food.greens + " " + JSON.stringify(w.state.jobs.map(j => [j.kind, j.why])));
  assert.ok(swam && !waded, "keepers stay out of the tank");
  assert.ok(w.state.animals.length === 6 && w.state.animals.every(a => a.health > 90 && a.need.hunger < 90), "all six well fed: " + JSON.stringify(w.state.animals.map(a => [a.act, Math.round(a.health), Math.round(a.need.hunger)])));
});

test("a Dunkleosteus in a tank that's all deep water is fed by an aquarist it leaves alone", () => {
  const { w, e } = pen("dunk", 20, 12), g = w.state.grid;
  assert.equal(w.paint("water:deep", w.derived.ex.get(e.id).tiles.map(i => [i % g.w, Math.floor(i / g.w)])), "");
  assert.equal(w.place("clam", 30, 27), ""); assert.equal(w.place("jet", 24, 24), "");
  assert.equal(w.paint("ladder", [[30, 33]]), ""); w.paint("path", line(20, 34, 50, 34));
  assert.equal(w.place("shed", 44, 36), ""); assert.equal(aquarist(w), "");
  const a = w.spawn("dunk", e.id); let ate = false;
  for (let m = 0; m < DAY_MIN * 4; m++) { w.advance(1); ate ||= a.act === "eat"; }
  assert.equal(w.state.staff.length, 1); assert.ok(ate && a.health > 90 && a.need.hunger < 90, "fed: " + JSON.stringify([a.health, a.need.hunger, w.state.jobs.map(j => [j.kind, j.why])]));
});

test("a clam feeder goes in any exhibit's water, a plain one never in water", () => {
  const { w, ex } = buildPark();
  assert.equal(w.placeProblem("clam", ex - 16, 31), "", "a land pen's pond");
  assert.equal(w.placeProblem("clam", ex - 10, 32), "Needs water."); assert.equal(w.placeProblem("feeder", ex - 15, 31), "Something is in the way.");
});

test("kelp grows on the bottom of a sea exhibit, off the beach, and animals swim through it", () => {
  const { w, e } = pen("anom", 14, 9), g = w.state.grid, at = (x, y) => y * g.w + x;
  w.paint("water:none", line(33, 21, 34, 29));   // a beach
  assert.equal(w.decorate("kelp", 25, 25), ""); assert.equal(w.decorate("kelp", 21, 29), "", "right by the glass"); assert.equal(w.decorate("coral", 23, 27), ""); assert.equal(w.decorate("sealily", 27, 27), "");
  assert.ok(walkable(g, at(25, 25), "swim"));
  assert.equal(w.decorate("kelp", 34, 25), "Goes on water."); assert.equal(w.decorate("kelp", 32, 25), "Too close to the bank.");
  w.paint("water:shallow", line(50, 21, 55, 26)); assert.equal(w.decorate("kelp", 52, 23), "Goes in an aquatic exhibit.");
  assert.equal(w.bulldoze([[25, 25]]), ""); assert.ok(g.water[at(25, 25)] && !placedDecor(g, at(25, 25)), "one tap takes the kelp and leaves the water");
  w.spawn("anom", e.id); w.advance(200); assert.equal(placedDecor(g, at(21, 29)).type, "kelp");
});

test("a sea arch stands in a sea exhibit, and small animals swim through it", () => {
  const { w, e } = pen("anom", 14, 9), g = w.state.grid, at = (x, y) => y * g.w + x;
  assert.equal(w.place("sea_arch", 24, 25), "");
  assert.deepEqual([24, 25, 26, 27].map(x => !!g.struct[at(x, 25)]), [true, false, false, true]);
  const cross = sp => { const a = { sp, ex: e.id, x: 25.5, y: 23.5, path: [] }; return wayTo(w.state, w.derived, a, [at(25, 27)]); }, under = p => [25, 26].some(x => p.includes(at(x, 25)));
  assert.ok(under(cross("anom")), "a small one goes through");
  assert.ok(cross("dunk").length && !under(cross("dunk")), "a big one goes around");
  w.paint("water:shallow", line(50, 21, 55, 26)); assert.notEqual(w.place("sea_arch", 51, 23), "");
  assert.equal(w.decorate("coral", 25, 25), "", "the gap is open");
});

test("sea animals use the scenery: small fish hide in the kelp and thread the arch, others nose at the coral", () => {
  const { w, e } = pen("saca", 16, 10), g = w.state.grid, at = (x, y) => y * g.w + x, seen = {};
  const watch = (sp, n, steps) => { for (let k = 0; k < n; k++) w.spawn(sp, e.id); for (let k = 0; k < steps; k++) { w.advance(1); for (const a of w.state.animals) { a.need.hunger = 0; a.need.enrich = Math.min(a.need.enrich, 20); (seen[a.act] = seen[a.act] || []).push({ sp: a.sp, i: at(Math.floor(a.x), Math.floor(a.y)), still: !a.path.length }); } } };
  watch("saca", 5, 300); for (const k of ["hide", "nose", "thread"]) assert.ok(!seen[k], "nothing to do in a bare pen");
  for (const [x, y] of [[23, 23], [24, 26], [34, 24], [33, 28], [23, 29]]) assert.equal(w.decorate("kelp", x, y), "");
  w.decorate("coral", 32, 22); let tries = 0; while (w.place("sea_arch", 27, 26) && tries++ < 60) w.advance(1);
  watch("anom", 1, 900);
  assert.ok(seen.hide.every(s => s.sp === "saca") && seen.hide.some(s => s.still && (placedDecor(g, s.i) || {}).type === "kelp"), "in the fronds");
  assert.ok(seen.nose.every(s => s.sp === "anom") && seen.nose.some(s => s.still && Math.abs(s.i % g.w - 32) <= 2), "at the coral");
  assert.ok(seen.thread.some(s => s.i === at(28, 26) || s.i === at(29, 26)), "through the arch");
});

test("an animal that has just been playing is more fun to watch, and older saves know what toys are", () => {
  const { w, e } = pen("dodo", 20, 12), a = w.spawn("dodo", e.id), dull = exhibitDraw(w.state, e.id), fun = funOf(1, [a]);
  a.lively = 60; assert.ok(exhibitDraw(w.state, e.id) > dull && funOf(1, [a]) > fun);
  delete a.lively; delete a.stale; const s = deserialize(serialize(w.state)); assert.deepEqual([s.animals[0].stale, s.animals[0].lively], [{}, 0]);
  new World(s).advance(60);
});

// A sea exhibit walled with a lagoon or aquarium wall, all water but a strip at the bottom, with a clam feeder and somebody to fill it.
function tank(kind = "deep") {
  const w = newPark(3), g = w.state.grid, ex = Math.floor(g.w / 2), top = kind === "deep" ? 26 : 31;
  researchAll(w); w.state.money = 1e6;
  for (const why of [w.paint("path", line(ex - 22, 40, ex + 2, 40)), w.paint("path", line(ex, 40, ex, g.h - 3)), w.paint(kind === "deep" ? "fence:lagoon" : "fence:aquarium", ring(ex - 18, top, ex - 2, 39)),
    w.paint("ladder", [[ex - 6, 39]]), w.setBiome(w.state.exhibits[0].id, "sea"), w.paint(`water:${kind}`, line(ex - 17, top + 1, ex - 3, 38)),
    w.place("clam", ex - 9, 37), w.place("shed", ex + 2, 42), w.paint("path", line(ex + 1, 41, ex + 1, 44)), aquarist(w)]) assert.equal(why, "");
  return { w, e: w.state.exhibits[0], ex, top, derived: w.derived };
}
const scoutAll = w => { for (const s of SITES) if (s.sea) w.state.science.waters[s.sea] = true; };

test("a tank fouls with nothing to clean it, filters keep it clear, and a mechanic unclogs them", () => {
  const { w, e, ex, top } = tank();
  assert.equal(w.place("filter", ex + 6, 30), "Not against a tank.");
  w.spawn("dunk", e.id); w.spawn("dunk", e.id); w.fire(w.state.staff[0].id); e.food.fish = 500;   // nobody to clean it by hand
  for (let d = 0; d < 5; d++) w.advance(DAY_MIN);
  assert.equal(aquarist(w), "");
  assert.ok(murkStage(e) >= 2 && clearness(e) < 0.8, "murky, and harder to see into: " + e.water.murk);
  assert.ok(w.state.bell.some(n => /^Murky water in/.test(n.text)));
  for (let k = 0; k < 3; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
  const f = w.state.buildings.find(b => b.type === "filter");
  assert.equal(filterPen(w.state, w.derived, f), e.id);
  assert.ok(waterLoad(w.state, w.derived, e).cleans > waterLoad(w.state, w.derived, e).dirt);
  w.setPower(false); assert.equal(waterLoad(w.state, w.derived, e).cleans, 0, "no power, no filters"); w.setPower(true);
  w.advance(DAY_MIN); assert.ok(f.clog > 10, "it clogs as it works");
  assert.equal(w.hire("mechanic"), ""); for (let d = 0; d < 4; d++) w.advance(DAY_MIN);
  assert.equal(murkStage(e), 0, "clear again: " + e.water.murk);
  f.clog = 80; w.advance(DAY_MIN); assert.ok(f.clog < 50, "unclogged");
});

test("a filter between two tanks keeps the one it had, until it's told to clean the other", () => {
  const { w, e, ex } = tank(), s = w.state, x = ex - 1;   // the first tank is on its left
  assert.equal(w.place("filter", x, 30), ""); const f = s.buildings.find(b => b.type === "filter"), pen = () => filterPen(s, w.derived, f), wide = BUILDINGS.filter.w;
  assert.equal(pen(), e.id); assert.equal(w.setFilterTank(f.id, 999), "Not against that tank.");
  assert.equal(w.paint("fence:lagoon", ring(x + wide, 26, x + wide + 10, 36)), ""); const two = s.exhibits.find(o => o !== e); assert.equal(w.setBiome(two.id, "sea"), "");
  assert.deepEqual(filterWalls(s, w.derived, f).map(o => o.ex), [two.id, e.id]); assert.equal(pen(), e.id, "the new tank didn't take it");
  assert.equal(w.setFilterTank(f.id, two.id), ""); assert.equal(pen(), two.id); assert.equal(waterLoad(s, w.derived, e).filters.length, 0);
  assert.equal(w.setFilterTank(f.id, e.id), ""); const back = new World(deserialize(serialize(s))); assert.equal(filterPen(back.state, back.derived, back.state.buildings.find(b => b.id === f.id)), e.id, "saved");
  assert.equal(w.setFilterTank(f.id, two.id), ""); assert.equal(w.bulldoze(ring(x + wide, 26, x + wide + 10, 36)), ""); assert.equal(pen(), e.id, "its tank is gone: the other one");
});

test("bigger filters: a Sand Filter keeps a medium tank clear alone, a Pump House a giant one, and it clogs slower", () => {
  const run = (type, n) => {
    const { w, e, ex, top } = tank(), s = w.state; s.staff = []; assert.equal(w.place(type, ex - 16, top - BUILDINGS[type].h), "");
    const b = s.buildings.find(b => b.type === type); assert.equal(filterPen(s, w.derived, b), e.id); for (let k = 0; k < n; k++) w.spawn("mosa", e.id);
    e.water.murk = 20; w.advance(DAY_MIN * 1.5); return { murk: e.water.murk, clog: b.clog, few: waterFlags(s, w.derived, e).includes("Too few filters.") };
  };
  const small = run("filter", 1), sand = run("sandfilter", 1), over = run("sandfilter", 3), pump = run("pumphouse", 3);
  assert.ok(small.few && small.murk > 20, JSON.stringify(small)); assert.ok(!sand.few && sand.murk < 1, JSON.stringify(sand));
  assert.ok(over.few && over.murk > 20, JSON.stringify(over)); assert.ok(!pump.few && pump.murk < 1 && pump.clog < over.clog * 0.75, JSON.stringify(pump));
});

test("an older park's better-filter technologies are the bigger filters now, and the rinsing one is paid back", () => {
  const load = done => { const w = newPark(5), s = w.state; s.science.done = ["fence:glass", "fence:aquarium", ...done]; s.science.points = 10; s.version = 27; return new World(deserialize(serialize(s))).state.science; };
  const all = load(["filter1", "filter2", "rinse"]); assert.deepEqual(all.done.sort(), ["aquarists", "fence:aquarium", "fence:glass", "fence:lagoon", "water:filter", "water:pumphouse", "water:sandfilter"]); assert.equal(all.points, 130);
  const one = load(["filter1"]); assert.ok(one.done.includes("water:sandfilter") && !one.done.includes("water:pumphouse")); assert.equal(one.points, 10);
  assert.deepEqual(load([]).done.sort(), ["aquarists", "fence:aquarium", "fence:glass", "fence:lagoon", "water:filter"]);
});

test("mechanics mend every wall, from across the water or the pen where there's nowhere to stand beside it", () => {
  const both = (a, b) => [...new Map([...a, ...b].map(p => [String(p), p])).values()];
  const mend = (walls, depth, sp, moat = []) => {
    const w = newPark(3), g = w.state.grid; researchAll(w); w.state.sandbox = true;
    assert.equal(w.paint(depth === "deep" ? "fence:lagoon" : depth ? "fence:aquarium" : "fence:concrete", walls), "");
    for (const e of w.state.exhibits) {
      if (depth) { assert.equal(w.setBiome(e.id, "sea"), ""); assert.equal(w.paint(`water:${depth}`, w.derived.ex.get(e.id).tiles.map(i => [i % g.w, Math.floor(i / g.w)])), ""); }
      if (sp) w.spawn(sp, e.id);
    }
    if (moat.length) assert.equal(w.paint("water:deep", moat), "");
    for (const [x, y] of walls) g.cond[idx(g, x, y)] = 40;
    for (let k = 0; k < 4; k++) w.hire("mechanic");
    for (let h = 0; h < 96; h++) { for (const a of w.state.animals) Object.assign(a.need, { hunger: 10, thirst: 10, enrich: 10 }); w.advance(DAY_MIN / 24); }   // content, so nobody mauls the walls
    assert.deepEqual(walls.filter(([x, y]) => g.cond[idx(g, x, y)] < 50), []);
  };
  mend(ring(0, 0, 16, 10), "deep", "");   // in the corner of the map
  mend(both(ring(20, 20, 30, 30), ring(30, 20, 40, 30)), "shallow", "anom");   // two tanks with a wall between them
  mend(ring(20, 20, 36, 30), "deep", "", line(18, 17, 38, 19));   // a moat behind it
  mend(ring(0, 0, 16, 10), "", "trex");   // land pens with something dangerous in: in the corner of the map
  mend(both(ring(20, 20, 30, 30), ring(30, 20, 40, 30)), "", "trex");   // and side by side
});

test("a pair of Megalodon lives in deep Modern Sea water: fed by an aquarist, never lying down, healthy and home", () => {
  const { w, e, ex, top } = tank(), g = w.state.grid, acts = new Set();
  for (let k = 0; k < 4; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
  assert.equal(w.place("ball", ex - 14, 34), ""); assert.equal(w.place("jet", ex - 9, 30), ""); w.hire("mechanic");
  w.spawn("otod", e.id); w.spawn("otod", e.id); assert.equal(homeRank(e, "otod"), 0);
  for (let m = 0; m < DAY_MIN * 5; m += 5) { w.advance(5); for (const a of w.state.animals) acts.add(a.act); }
  assert.ok(acts.has("eat") && acts.has("play") && acts.has("hover") && !acts.has("rest"), [...acts].join());
  assert.ok(w.state.animals.length === 2 && w.state.animals.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), JSON.stringify(w.state.animals.map(a => [a.health, a.need])));
});

test("a pair of Basilosaurus lives in deep Modern Sea water: eats, plays, and lies down to sleep", () => {
  const { w, e, ex, top } = tank(), g = w.state.grid, acts = new Set();
  for (let k = 0; k < 5; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
  assert.equal(w.place("ball", ex - 14, 34), ""); assert.equal(w.place("jet", ex - 9, 30), ""); w.hire("mechanic");
  w.spawn("basi", e.id); w.spawn("basi", e.id); assert.equal(homeRank(e, "basi"), 0);
  for (let m = 0; m < DAY_MIN * 5; m += 5) { w.advance(5); for (const a of w.state.animals) acts.add(a.act); }
  assert.ok(["eat", "play", "rest"].every(k => acts.has(k)), [...acts].join());
  assert.ok(w.state.animals.length === 2 && w.state.animals.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), JSON.stringify(w.state.animals.map(a => [a.health, a.need])));
});

test("a pair of Shonisaurus lives in a deep Lime Sea tank: eats, plays, and lies down to sleep", () => {
  const { w, e, ex, top } = tank(), g = w.state.grid, acts = new Set();
  for (let k = 0; k < 5; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
  w.state.science.waters.lime = true; assert.equal(w.setSea(e.id, "lime"), "");
  assert.equal(w.place("ball", ex - 14, 34), ""); assert.equal(w.place("jet", ex - 9, 30), ""); w.hire("mechanic");
  w.spawn("shon", e.id); w.spawn("shon", e.id);
  for (let m = 0; m < DAY_MIN * 5; m += 5) { w.advance(5); for (const a of w.state.animals) acts.add(a.act); }
  assert.equal(homeRank(e, "shon"), 0);
  assert.ok(["eat", "play", "rest"].every(k => acts.has(k)), [...acts].join());
  assert.ok(w.state.animals.length === 2 && w.state.animals.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), JSON.stringify(w.state.animals.map(a => [a.health, a.need])));
});

test("a Cameroceras swims backward, turns arms first for its food and toys, and hunts arms first", () => {
  const { w, e, ex, top } = tank(), g = w.state.grid, acts = new Set(), way = { back: 0, on: 0 };
  for (let k = 0; k < 4; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
  assert.equal(w.place("ball", ex - 14, 34), ""); w.hire("mechanic"); w.state.science.waters.lime = true; assert.equal(w.setSea(e.id, "lime"), "");
  w.spawn("came", e.id); w.spawn("came", e.id); let turned = 0;
  for (let m = 0; m < DAY_MIN * 5; m++) {
    const was = w.state.animals.map(a => a.x); w.advance(1);
    w.state.animals.forEach((a, k) => {
      acts.add(a.act); const dx = a.x - was[k];
      if (a.path.length && a.fx && Math.sign(dx) === a.fx) way[a.face === -a.fx ? "back" : "on"]++;
      const d = a.look === undefined || a.path.length ? 0 : a.look % g.w - Math.floor(a.x);
      if (d && a.act === "eat") { turned++; assert.equal(a.face, Math.sign(d), "arms toward the food"); }
    });
  }
  assert.ok(way.back > 200 && way.on === 0, JSON.stringify(way)); assert.ok(turned > 0);
  assert.ok(acts.has("eat") && acts.has("play") && acts.has("hover") && !acts.has("rest"), [...acts].join());
  assert.equal(homeRank(e, "came"), 0);
  assert.ok(w.state.animals.length === 2 && w.state.animals.every(a => !a.escaped && a.health > 90 && g.water[Math.floor(a.y) * g.w + Math.floor(a.x)] === W_DEEP), JSON.stringify(w.state.animals.map(a => [a.health, a.need])));
  const [a] = w.state.animals; w.spawn("saca", e.id); const b = w.state.animals.at(-1); w.state.jobs = [];
  Object.assign(a, { x: ex - 13.5, y: 30.5, act: "idle", path: [], t: 5, noHunt: 0 }); Object.assign(b, { x: ex - 4.5, y: 30.5, act: "idle", path: [], t: 999 });
  assert.ok(startHunt(w.state, w.derived, w.bus, a)); a.act = "hunt"; let seen = 0;
  for (let k = 0; k < 200 && a.act === "hunt"; k++) { w.advance(0.25); if (a.act === "hunt" && a.path.length && a.fx) { seen++; assert.equal(a.face, a.fx, "arms first after prey"); } }
  assert.ok(seen > 0, "it hunted");
});

test("a sea is unlocked by scouting where it's known from, costs money and takes a day to change", () => {
  const { w, e } = tank();
  assert.equal(w.setSea(e.id, "dark"), "No sample yet.");
  w.state.science.waters.dark = true;
  assert.ok(seaKnown(w.state, "dark") && !seaKnown(w.state, "chalk"));
  const had = w.state.money; assert.equal(w.setSea(e.id, "dark"), ""); assert.ok(w.state.money < had);
  assert.equal(w.setSea(e.id, "modern"), "Still changing.");
  assert.equal(homeRank(e, "dunk"), -1, "not home until it's done");
  w.advance(DAY_MIN + 15); assert.equal(homeRank(e, "dunk"), 0); assert.equal(homeRank(e, "mosa"), 1);
  const back = deserialize(serialize(w.state)).exhibits[0]; assert.deepEqual(back.water, e.water);
  for (const [id, s] of Object.entries(SPECIES)) if (s.sea) assert.ok((s.seas.length === 2 || s.seas[0] === "modern") && s.seas.every(k => k === "modern" || SITES.some(x => x.sea === k)), id);
});

test("an oxygen crash hurts fish, not a Mosasaurus, and Bubble Jets keep the air in", () => {
  const run = jets => {
    const { w, e, ex } = tank(); scoutAll(w); w.setSea(e.id, "dark"); w.advance(DAY_MIN + 15);
    for (let k = 0; k < jets; k++) assert.equal(w.place("jet", ex - 16 + k * 3, 30), "");
    const d = w.spawn("dunk", e.id), m = w.spawn("mosa", e.id); e.water.next = 1; let low = 100, dunk = 100, mosa = 100;
    for (let k = 0; k < 20; k++) { w.advance(15); low = Math.min(low, e.water.air); dunk = Math.min(dunk, d.health); mosa = Math.min(mosa, m.health); }
    return { low, dunk, mosa };
  };
  const bare = run(0), jets = run(4);
  assert.ok(bare.low < 10 && bare.dunk < 95 && bare.mosa === 100, JSON.stringify(bare));
  assert.ok(jets.low > 50 && jets.dunk === 100, JSON.stringify(jets));
});

test("slime covers the glass until an aquarist scrubs it, lime clogs filters, chalk blooms hide a tank and hurt nobody", () => {
  const a = tank("shallow"); scoutAll(a.w); a.w.setSea(a.e.id, "slime"); let most = 0;
  a.w.advance(DAY_MIN * 1.5); most = a.e.water.slime; assert.ok(most > 10); for (let k = 0; k < 96; k++) { a.w.advance(15); if (a.e.water.slime < most) break; most = a.e.water.slime; }
  assert.ok(a.e.water.slime < 10 && most >= 40, "scrubbed: " + most);
  const clog = sea => { const { w, e, ex, top } = tank("shallow"); scoutAll(w); w.setSea(e.id, sea); w.place("filter", ex - 12, top - 2); w.spawn("anom", e.id); w.spawn("anom", e.id); w.advance(DAY_MIN * 2); return w.state.buildings.find(b => b.type === "filter").clog; };
  assert.ok(clog("lime") > clog("modern") * 2);
  const c = tank(); scoutAll(c.w); c.w.setSea(c.e.id, "chalk"); c.w.advance(DAY_MIN + 15); const m = c.w.spawn("mosa", c.e.id), clear = clearness(c.e); c.e.water.next = 1; c.w.advance(120);
  assert.ok(blooming(c.e) && !crashing(c.e) && clearness(c.e) < clear / 2 && m.health === 100);
});

test("an older save's tanks start out clear, in a modern sea", () => {
  const { w } = tank(), raw = JSON.parse(serialize(w.state)); for (const e of raw.exhibits) delete e.water;
  const e = deserialize(JSON.stringify(raw)).exhibits[0]; assert.ok(e.water.sea === "modern" && e.water.murk === 0 && e.water.air === 100);
});

test("guests spread out along a pen, each on a spot of their own, and never leave the path", () => {
  const { w, e, ex } = buildPark(), s = w.state, g = s.grid;
  w.setBiome(e.id, "desert"); assert.equal(w.paint("path", line(ex - 20, 41, ex - 1, 41)), "");   // two tiles wide: room for a second row
  for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  w.advance(60);
  const guest = id => ({ id, seed: id * 7919, x: ex + 0.5, y: 50.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 });
  s.clock = minuteAt(12); s.guests = Array.from({ length: 24 }, (_, k) => guest(5000 + k));
  const mine = new Set(s.guests.map(m => m.id)), tiles = new Set(), spots = new Set(), rows = new Set(); let angled = false;
  for (let k = 0; k < 120; k++) {
    const was = new Map(s.guests.map(m => [m.id, [m.x, m.y]]));
    w.advance(0.25);
    for (const m of s.guests) {
      if (m.gate) continue;   // still coming in
      assert.ok(walkable(g, idx(g, Math.floor(m.x), Math.floor(m.y)), "guest"), "on the path");
      const p = was.get(m.id); if (p && Math.abs(m.x - p[0]) > 0.05 && Math.abs(m.y - p[1]) > 0.05) angled = true;
      if (mine.has(m.id) && m.plan === "watch" && !m.path.length && !m.going) { tiles.add(Math.floor(m.x)); rows.add(Math.floor(m.y)); spots.add(m.x.toFixed(2) + "," + m.y.toFixed(2)); }
    }
  }
  assert.ok(tiles.size >= 6, "along the fence, not in one place: " + tiles.size);
  assert.ok(spots.size >= 20, "no two on the same spot: " + spots.size);
  assert.deepEqual([...rows].sort(), [40, 41], "some stand behind"); assert.ok(angled, "they cut corners");
});

test("a packed pen sends guests off for a while, but they still get their look", () => {
  const { w, e, ex } = buildPark(), s = w.state, g = s.grid;
  w.setBiome(e.id, "desert"); for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  s.clock = minuteAt(12); w.advance(1);
  const spot = w.derived.ex.get(e.id).viewing.flatMap(i => [i, i]), base = { face: 1, fx: 0, fy: 0, path: [], t: 0, fun: 0, hunger: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: e.id };
  s.guests = spot.map((i, k) => { const at = [i % g.w + 0.5, Math.floor(i / g.w) + 0.5]; return { ...base, id: 6000 + k, seed: k, x: at[0], y: at[1], spot: at, plan: "watch", t: 9999 }; });
  s.guests.push({ ...base, id: 7000, seed: 1, x: ex + 0.5, y: 50.5, plan: "" });
  w.advance(0.5); const late = s.guests.find(m => m.id === 7000);
  assert.equal(late.plan, "stroll", "no room: off for a stroll"); assert.deepEqual(late.seen, []);
  for (let k = 0; k < 150 && !late.saw.length; k++) w.advance(1);
  assert.equal(late.saw[0]?.ex, e.id, "it squeezed in in the end");
});

test("families come in together, keep together, and go where the neediest of them has to", () => {
  const { w, e, ex } = buildPark(), s = w.state;
  w.setBiome(e.id, "desert"); for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  assert.equal(w.place("restroom", ex - 4, 44), ""); assert.equal(w.place("bin", ex - 1, 50), "");
  w.advance(180);
  const by = new Map(); for (const m of s.guests) if (m.party) by.set(m.party, [...(by.get(m.party) || []), m]);
  const whole = [...by.values()].filter(p => p.some(m => m.kid) && p.some(m => !m.kid) && p[0].id === p[0].party && p.every(m => m.plan !== "leave"));
  assert.ok(whole.length, "a family with a kid is here");
  const fam = whole[0], kid = fam.find(m => m.kid);
  assert.deepEqual(partyOf(s, kid).map(m => m.id), fam.filter(m => m !== kid).map(m => m.id));
  for (const m of fam) { m.hunger = m.bladder = m.tired = m.litter = 0; m.gift = false; m.until = s.clock + 200; m.path = []; m.plan = ""; m.t = 0; }
  kid.bladder = 90; const before = s.buildings.find(b => b.type === "restroom").uses.today;
  w.advance(0.25); assert.ok(fam.every(m => m.plan === "use" && m.use === "bladder"), "they all go");
  let far = 0; for (let k = 0; k < 200 && kid.bladder > 50; k++) { w.advance(0.25); for (const a of fam) far = Math.max(far, Math.hypot(a.x - kid.x, a.y - kid.y)); }
  assert.ok(kid.bladder < 50, "and the kid went"); assert.ok(s.buildings.find(b => b.type === "restroom").uses.today > before);
  for (let k = 0; k < 40; k++) w.advance(0.25);
  assert.ok(fam.every(m => !s.guests.includes(m) || m.use !== "bladder" || m.plan !== "use"), "then they move on together");
  assert.ok(new Set(fam.filter(m => s.guests.includes(m)).map(m => m.plan === "wait" ? "" : m.plan).filter(Boolean)).size <= 1);
  // A loose predator scares the whole family off at once.
  const a = w.spawn("dime", e.id); a.escaped = true; a.ex = 0; a.x = kid.x + 1; a.y = kid.y; w.advance(0.25);
  assert.ok(fam.every(m => m.panic), "nobody gets left behind");
  assert.equal(deserialize(serialize(s)).guests.find(m => m.id === kid.id).kid, kid.kid);
});

test("a guest up against a corner finds the way round it", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid;   // the path turns a corner at ex, 40
  s.guests = [{ id: 1, seed: 1, x: ex - 0.19, y: 40.91, face: 1, fx: 0, fy: 0, path: [idx(g, ex, 41)], spot: [ex + 0.16, 41.36], plan: "stroll", t: 3, fun: 0, hunger: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 }];
  s.clock = minuteAt(12); w.advance(2);
  const m = s.guests.find(m => m.id === 1);
  assert.ok(Math.hypot(m.x - ex - 0.16, m.y - 41.36) < 0.05, "it got there: " + [m.x, m.y]);
});

test("a stand serves a few at a time, the rest line up on the path, and some give up", () => {
  const { w, e, ex } = buildPark(), s = w.state, g = s.grid;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), ""); assert.equal(w.place("burger", ex - 4, 46), "");
  const b = s.buildings.at(-1), lanes = BUILDINGS.burger.lanes; s.clock = minuteAt(12);
  const hungry = k => ({ id: 8000 + k, seed: k * 77, x: ex + 0.5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 90, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 });
  s.guests = Array.from({ length: 14 }, (_, k) => hungry(k));
  let longest = 0, served = 0;
  for (let k = 0; k < 160; k++) {
    w.advance(0.25); longest = Math.max(longest, b.line.length);
    assert.ok(b.desks.filter(Boolean).length <= lanes); assert.equal(new Set([...b.line, ...b.desks.filter(Boolean)]).size, b.line.length + b.desks.filter(Boolean).length, "nobody twice");
    const at = s.guests.filter(m => m.stage === "line" && m.plan === "use" && !m.going); for (const m of at) assert.ok(walkable(g, idx(g, Math.floor(m.x), Math.floor(m.y)), "guest"));
    if (k === 20) assert.ok(new Set(at.map(m => m.x.toFixed(1) + "," + m.y.toFixed(1))).size >= at.length - 1, "each in a place of their own");
  }
  assert.ok(longest >= 4, "a line formed: " + longest); assert.equal(b.uses.today, 14, "and everyone was served"); assert.equal(b.till.today, 14 * 8);
  // A slow stand: they run out of patience, say so and leave the line.
  const stay = BUILDINGS.burger.stay; BUILDINGS.burger.stay = 15;
  try { s.guests = Array.from({ length: 14 }, (_, k) => hungry(100 + k)); w.advance(60); } finally { BUILDINGS.burger.stay = stay; }
  assert.ok(b.lost.line > 0 && s.opinion.today.grumbles.line > 0, "long lines are noticed");
  const back = new World(deserialize(serialize(s))); back.advance(30);
});

test("a shop has its own price, or every shop of its kind shares one", () => {
  const { w, ex } = buildPark(), s = w.state;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  assert.equal(w.place("burger", ex - 4, 46), ""); assert.equal(w.place("burger", ex - 4, 52), "");
  const [a, b] = s.buildings.filter(x => x.type === "burger");
  assert.equal(w.setPrice(a.id, 9), ""); assert.deepEqual([priceOf(s, a), priceOf(s, b)], [9, 9], "synced to start with");
  w.syncPrices("burger", false); w.setPrice(b.id, 4); assert.deepEqual([priceOf(s, a), priceOf(s, b)], [9, 4]);
  assert.equal(w.setKindPrice("burger", 7), "Prices differ.");
  w.syncPrices("burger", true, b.id); assert.deepEqual([priceOf(s, a), priceOf(s, b)], [4, 4], "all take this one's");
  w.setPrice(a.id, 999); assert.equal(priceOf(s, a), 50); w.setPrice(a.id, -5); assert.equal(priceOf(s, b), 0);
  assert.equal(w.setPrice(s.buildings.find(x => x.type === "shed").id, 5), "Nothing to sell.");
  // Everyone pays the usual price, nobody pays the earth, and in between it depends who's asking and how hungry they are.
  const most = (id, hunger) => mostFor(s, { id, hunger }, BUILDINGS.burger), ids = Array.from({ length: 200 }, (_, k) => k + 1);
  assert.ok(ids.every(id => most(id, 50) >= 12 && most(id, 100) < 40 && most(id, 100) >= most(id, 60)));
  const pay = ids.filter(id => most(id, 85) >= 18).length; assert.ok(pay > 80 && pay < 190, "some do at half as much again: " + pay);
  w.setKindPrice("burger", 50); s.clock = minuteAt(12);
  s.guests = [{ id: 9001, seed: 5, x: ex + 0.5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 90, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 }];
  w.advance(12); assert.ok(a.lost.price + b.lost.price > 0 && s.opinion.today.grumbles.costly === 1, "too much: they walk off and say so");
  assert.equal(deserialize(serialize(s)).prices.burger.price, 50);
});

test("carts sell by the weather and to kids, and drinks take care of thirst", () => {
  const { w, ex } = buildPark(), s = w.state;
  s.clock = minuteAt(13);
  const like = (id, day, kid = 0) => { s.day = day; return fancy(s, { kid }, BUILDINGS[id]); };
  forceWeather({ kind: "", amount: 0 });
  try {
    s.day = 12; const hot = warmth(s); s.day = 26; const cold = warmth(s); assert.ok(hot > 0.85 && cold < 0.3, `${hot} ${cold}`);
    for (const id of ["slush", "icecream", "lemonade"]) assert.ok(like(id, 12) > 1.4 && like(id, 26) < 0.6, id);
    assert.ok(like("cocoa", 26) > 1.4 && like("cocoa", 12) < 0.4);
    assert.ok(like("candy", 6, 1) > 2 * like("candy", 6));
    // A thirsty guest goes for the cocoa when it's cold and the slushie when it's hot.
    assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), ""); assert.equal(w.place("slush", ex - 2, 46), ""); assert.equal(w.place("cocoa", ex - 2, 50), "");
    for (const [day, id] of [[26, "cocoa"], [12, "slush"]]) {
      s.day = day; s.clock = minuteAt(13);
      s.guests = [{ id: 7000 + day, seed: 5, x: ex + 0.5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 0, thirst: 80, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 }];
      const m = s.guests[0], b = s.buildings.find(b => b.type === id), n = b.uses.today;
      for (let k = 0; k < 40 && b.uses.today === n; k++) w.advance(0.5);
      assert.equal(b.uses.today, n + 1, id); assert.ok(m.thirst < 25, "and it did the job: " + m.thirst);
    }
  } finally { forceWeather(null); }
  // Older saves have no thirst.
  const old = JSON.parse(serialize(s)), st = old.state || old; for (const m of st.guests) { delete m.thirst; m.passed = 3; }
  const back = new World(deserialize(JSON.stringify(old))); back.advance(5); assert.ok(back.state.guests.every(m => m.thirst >= 0));
});

test("popcorn makes them thirsty, and shops facing each other both tempt whoever walks between", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  assert.equal(w.place("popcorn", ex - 2, 48), ""); assert.equal(w.place("soda", ex + 2, 48), "");
  assert.deepEqual(passing(s, w.derived).get(idx(g, ex, 48)).map(b => b.type).sort(), ["popcorn", "soda"]);
  s.clock = minuteAt(13);
  s.guests = [{ id: 1, seed: 5, x: ex + 0.5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 80, thirst: 20, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0 }];
  const m = s.guests[0], b = s.buildings.find(b => b.type === "popcorn"); for (let k = 0; k < 60 && !b.uses.today; k++) w.advance(0.5);
  assert.equal(b.uses.today, 1); assert.ok(m.thirst >= 45 && m.hunger < 60 && m.hunger > 40, "a snack, not a meal");
});

test("the stands: what sets each apart, and the Snack Stand is now the Burger Stand", () => {
  const { w, ex } = buildPark(), s = w.state, D = BUILDINGS;
  forceWeather({ kind: "", amount: 0 });
  try {
    assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
    const guest = (id, more) => ({ id, seed: 5, x: ex + 0.5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, ...more });
    // Coffee: mornings and cold days, and never for kids.
    s.day = 12; s.clock = minuteAt(9); const dawn = fancy(s, {}, D.coffee); s.clock = minuteAt(15); const noon = fancy(s, {}, D.coffee); s.day = 26; const cold = fancy(s, {}, D.coffee);
    assert.ok(dawn > noon && cold > noon, `${dawn} ${noon} ${cold}`); assert.equal(fancy(s, { kid: 1 }, D.coffee), 0);
    // Smoothies: only some want to spend that much.
    s.day = 6; const some = Array.from({ length: 200 }, (_, k) => fancy(s, { id: k + 1 }, D.smoothie) > 0).filter(Boolean).length; assert.ok(some > 60 && some < 160, "" + some);
    // Fries do better near a burger.
    s.clock = minuteAt(13); assert.equal(w.place("fries", ex - 4, 46), ""); const fries = s.buildings.at(-1); assert.equal(pairs(s, fries), false);
    assert.equal(w.place("burger", ex - 4, 51), ""); assert.equal(pairs(s, fries), true);
    w.bulldoze([[fries.x, fries.y]]); const burger = s.buildings.at(-1); w.bulldoze([[burger.x, burger.y]]);
    // One pizza: whoever they came with has some too.
    assert.equal(w.place("pizza", ex - 4, 46), ""); const b = s.buildings.at(-1);
    s.guests = [guest(1, { hunger: 90, party: 1 }), guest(2, { hunger: 45, party: 1 })]; const [m, x] = s.guests;
    for (let k = 0; k < 60 && !b.uses.today; k++) w.advance(0.5);
    assert.ok(b.uses.today >= 1 && m.hunger < 30 && x.hunger < 25, `${m.hunger} ${x.hunger}`);
  } finally { forceWeather(null); }
  // An older park's Snack Stand sells burgers now, at a burger's price.
  const v = new World(deserialize(serialize(s))).state, b = v.buildings.find(x => x.type === "pizza"); b.type = "snack"; b.price = 3; v.prices.snack = { sync: false, price: 3 }; v.version = 6;
  const back = new World(deserialize(serialize(v))), c = back.state.buildings.find(x => x.id === b.id);
  assert.equal(c.type, "burger"); assert.equal(priceOf(back.state, c), 12); assert.equal(back.state.version, SAVE_VERSION); back.advance(5);
});

test("souvenirs: umbrellas in the rain, balloons for kids, plushies of a favorite, and nobody buys a second", () => {
  const { w, ex } = buildPark(), s = w.state;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  const guest = (id, more) => ({ id, seed: id, x: ex + 0.5, y: 57.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, ...more });
  const shop = id => s.buildings.find(b => b.type === id), without = Array.from({ length: 60 }, (_, k) => k + 1).filter(id => !hasUmbrella({ id }));
  assert.ok(without.length > 25 && without.length < 48, "some bring their own: " + without.length);
  try {
    assert.equal(w.place("umbrellas", ex - 2, 46), "");
    forceWeather({ kind: "", amount: 0 }); assert.equal(fancy(s, {}, BUILDINGS.umbrellas), 0, "not while it's dry");
    s.clock = minuteAt(12); s.guests = [guest(without[0])]; w.advance(40); assert.equal(shop("umbrellas").uses.today, 0);
    forceWeather({ kind: "rain", amount: 1 }); s.clock = minuteAt(12); s.guests = without.slice(0, 4).map(id => guest(id, { wet: 80 })); const four = s.guests; w.advance(90);
    assert.equal(shop("umbrellas").uses.today, 4, "one each"); assert.ok(four.every(m => m.own.umbrella && hasUmbrella(m) && m.wet < 100));
    // A plushie of what they liked best, and only one.
    forceWeather({ kind: "", amount: 0 }); assert.equal(w.place("plush", ex - 4, 50), "");
    s.clock = minuteAt(12); s.guests = [guest(1, { gift: true, saw: [{ ex: 1, sp: "lyst", how: "happy" }, { ex: 2, sp: "trex", how: "heart" }] })]; const m = s.guests[0]; w.advance(60);
    assert.equal(m.own.plush, "trex"); assert.equal(m.gift, false);
    s.clock = minuteAt(12); m.gift = true; m.plan = ""; m.had = null; s.guests = [m]; w.advance(60); assert.equal(shop("plush").uses.today, 1);
    assert.ok(fancy(s, { kid: 1 }, BUILDINGS.balloons) > 5 * fancy(s, {}, BUILDINGS.balloons));
    assert.deepEqual(deserialize(serialize({ ...s, guests: [m] })).guests[0].own, m.own);
  } finally { forceWeather(null); }
  // An older park's Gift Stand.
  const v = new World(deserialize(serialize(s))).state, b = v.buildings.find(x => x.type === "plush"); b.type = "gift"; v.version = 7; v.prices.gift = { sync: true, price: 3 };
  const back = new World(deserialize(serialize(v))); assert.equal(back.state.buildings.find(x => x.id === b.id).type, "plush"); assert.equal(priceOf(back.state, b.id && back.state.buildings.find(x => x.id === b.id)), 18);
});

test("little moments: kids drop ice creams and cry, the mess melts, and a food's in hand only while it lasts", () => {
  const { w, ex } = buildPark(), s = w.state, oops = GUESTS.oops;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  const now = () => s.day * 720 + s.clock;
  const guest = (id, kid) => ({ id, seed: id, kid, x: ex + 1.5, y: 58.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, going: true, own: {}, had: { type: "icecream", until: now() + SHOPS.had } });
  try {
    GUESTS.oops = 1000; forceWeather({ kind: "", amount: 0 }); s.clock = minuteAt(12);
    const kid = guest(1, 1), big = guest(2, 0); assert.equal(eating(s, kid), "icecream");
    s.guests = [kid, big]; w.advance(3);
    assert.equal(s.spills.length, 1); assert.equal(s.spills[0].kind, "icecream"); assert.equal(kid.had, null); assert.ok(kid.sob > now(), "in tears");
    assert.equal(eating(s, big), "icecream", "grown-ups hold on to theirs");
    const [x, y] = [kid.x, kid.y]; w.advance(1); assert.deepEqual([kid.x, kid.y], [x, y], "stands there crying");
    assert.equal(deserialize(serialize(s)).spills.length, 1);
    w.advance(GUESTS.sob + 1); assert.ok(kid.sob < now(), "over it"); assert.equal(eating(s, big) || "", now() - s.day * 720 - minuteAt(12) < GUESTS.eats ? "icecream" : "");
    w.advance(GUESTS.melts); assert.equal(s.spills.length, 0);
  } finally { GUESTS.oops = oops; forceWeather(null); }
});

test("a bench seats two at a time, and rubbish with no bin stays on the path till morning", () => {
  const { w, ex } = buildPark(), s = w.state;
  assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  const guest = id => ({ id, seed: id, party: 1, x: ex + 1.5, y: 57.5 + id * 0.2, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 0, tired: 70 + id * 5, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, own: {} });
  assert.equal(w.place("bench", ex + 2, 50, 1), ""); const b = s.buildings.find(b => b.type === "bench");
  s.clock = minuteAt(12); s.guests = [1, 2, 3].map(guest); const all = s.guests; w.advance(0.1);
  assert.deepEqual(freeSeats(s, b), [], "held from the moment they set off");
  assert.deepEqual(all.filter(m => m.sit).map(m => m.id), [2, 3], "the most tired get the seats");
  assert.equal(seatOf(s, all[2]), null, "still walking");
  let most = 0, sat = null; for (let k = 0; k < 400 && all.some(m => m.tired > 60); k++) { w.advance(0.25); most = Math.max(most, all.filter(m => seatOf(s, m)).length); sat = sat || seatOf(s, all[2]); }
  assert.equal(most, 2); assert.deepEqual(sat.look, [-1, 0]); assert.equal(b.uses.today, 3, "the third sat down after them");
  // A bench that's pulled out from under someone is no rest.
  s.guests = [guest(5)]; const m = s.guests[0]; for (let k = 0; k < 200 && !seatOf(s, m); k++) w.advance(0.25);
  assert.ok(seatOf(s, m)); assert.equal(w.bulldoze([[b.x, b.y]]), ""); w.advance(0.5); assert.equal(seatOf(s, m), null); assert.ok(m.tired > 60);
  m.tired = 0; m.litter = 80; m.plan = ""; m.path = []; w.advance(1); assert.equal(s.trash.length, 1); assert.equal(s.litter, 1);
  assert.equal(deserialize(serialize(s)).trash.length, 1); w.advance(720); assert.ok(s.trash.length <= s.litter);
});

test("bins, benches and carts stand on a path, which is there again when they go", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid;
  const wide = []; for (let y = 50; y < 54; y++) for (let x = ex - 6; x <= ex + 6; x++) wide.push([x, y]);
  assert.equal(w.paint("path", wide), "");
  const at = (x, y) => y * g.w + x, bld = type => s.buildings.filter(b => b.type === type).at(-1);
  const m = { id: 1, seed: 1, x: ex + 4.5, y: 51.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, own: {} };
  s.guests = [m];
  assert.equal(w.place("soda", ex + 4, 51, 0), "", "whoever stood there steps aside"); assert.equal(g.struct[at(Math.floor(m.x), Math.floor(m.y))], 1);
  assert.equal(w.place("bench", ex, 51, 0), ""); assert.equal(w.place("bin", ex - 3, 51, 0), "");
  assert.equal(w.frontProblem("bench", ex, 51, 0), ""); assert.equal(w.buildingProblem(bld("bench")), "");
  assert.equal(w.placeProblem("burger", ex - 6, 50), "Something is in the way.", "not the big stands"); assert.equal(w.placeProblem("bench", ex, 51, 0), "Something is in the way.");
  assert.equal(w.derived.paved.size, 7 + 6, "and the way through the gate"); assert.equal(new World(deserialize(serialize(s))).derived.paved.size, 7 + 6);
  // Moved a tile over its own feet, turned, and taken away.
  const b = bld("bench"); assert.equal(w.moveBuilding(b.id, ex + 1, 51), ""); assert.equal(g.struct[at(ex, 51)], 1); assert.equal(g.struct[at(ex + 2, 51)], 3);
  assert.equal(w.moveBuilding(b.id, ex + 1, 47), "", "off the path"); assert.equal(b.under, undefined); assert.equal(g.struct[at(ex + 1, 51)], 1); assert.equal(g.struct[at(ex + 2, 51)], 1);
  assert.equal(w.bulldoze([[ex - 3, 51]]), ""); assert.equal(g.struct[at(ex - 3, 51)], 1, "one tap leaves the path");
  assert.equal(w.bulldoze([[ex + 4, 51], [ex + 5, 51]]), ""); assert.deepEqual([g.struct[at(ex + 4, 51)], g.struct[at(ex + 4, 52)]], [0, 1], "a box takes what's in it");
  // Never across the only way through.
  assert.equal(w.paint("path", [[ex + 7, 50], [ex + 8, 50], [ex + 9, 50], [ex + 10, 50]]), "");
  assert.equal(w.place("bin", ex + 8, 50, 0), "Blocks the path."); assert.equal(w.place("bin", ex + 10, 50, 0), "", "the end of one is fine");
});

test("guests go in at the restroom's door and come out again", () => {
  const { w, ex } = buildPark(), s = w.state; assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  for (const b of s.buildings.filter(b => b.type === "restroom")) w.bulldoze([[b.x, b.y]]);
  for (const [x, rot] of [[ex + 2, 1], [ex - 4, 3]]) {
    assert.equal(w.place("restroom", x, 50, rot), ""); s.clock = minuteAt(12);
    const m = { id: 1, seed: 1, x: ex + 1.5, y: 57.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 20, hunger: 0, thirst: 0, bladder: 90, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, own: {} };
    s.guests = [m]; let inside = 0, door = 0; for (let k = 0; k < 400 && m.bladder > 50; k++) { w.advance(0.1); const at = spotOf(s, m); if (at) at.gone ? inside++ : door++; }
    assert.ok(inside > 10 && door > 5, `${rot}: ${inside} ${door}`); assert.equal(spotOf(s, m), null, "out again");
    w.bulldoze([[x, 50]]);
  }
});

// ---- prestige ----
// A park of pens in rows, each beside a path from the entrance. pens: a list of { species: how many }. Its guests' day is made up: happy, well fed and tidy.
function zoo(pens, { happy = 90, stars = 4.7, visits = 200, plants = 0 } = {}) {
  const w = newPark(3), g = w.state.grid, s = w.state, mid = Math.floor(g.w / 2); researchAll(w); s.money = 1e7;
  w.paint("path", line(mid, 9, mid, g.h - 3));
  pens.forEach((who, k) => {
    const row = Math.floor(k / 8), x = 2 + (k % 8) * 11 + (k % 8 > 3 ? 4 : 0), y = 1 + row * 12, sea = Object.keys(who).some(sp => SPECIES[sp].sea);
    w.paint("path", line(2, y + 9, 91, y + 9));
    assert.equal(w.paint(sea ? "fence:lagoon" : "fence:concrete", ring(x, y, x + 9, y + 8)), "");
    const e = s.exhibits.find(e => w.derived.exOf[idx(g, x + 4, y + 4)] === e.id); assert.ok(e, "pen " + k);
    if (sea) { w.setBiome(e.id, "sea"); w.paint("water:deep", line(x + 1, y + 1, x + 8, y + 7)); }
    for (const [sp, n] of Object.entries(who)) for (let i = 0; i < n; i++) w.spawn(sp, e.id);
  });
  const kinds = Object.keys(BUILDINGS).filter(k => ["plants", "modern", "rock"].includes(BUILDINGS[k].menu)).slice(0, plants);
  if (plants) allPlants(s);
  if (plants) for (let y = 10, k = 0; y < 60; y++) for (let x = 2; x < 90; x += 5) if (!w.place(kinds[k % kinds.length], x, y)) k++;
  for (const a of s.animals) a.happy = happy;
  Object.assign(s.opinion.today, { happy: visits, stars: visits * stars });
  const r = rate(s, w.derived); return { w, s, r, stars: starsFor(r.score, r.exhibits) };
}
const EVERY = Object.keys(SPECIES);
const pairs2 = list => { const land = list.filter(sp => !SPECIES[sp].sea), sea = list.filter(sp => SPECIES[sp].sea), out = []; for (const l of [land, sea]) for (let i = 0; i < l.length; i += 2) out.push(Object.fromEntries(l.slice(i, i + 2).map(sp => [sp, 1]))); return out; };

test("prestige: no stars with nothing to see, one star for one animal that's doing well", () => {
  const { w, e } = buildPark(), s = w.state;
  assert.equal(newPark(1).state.prestige.stars, 0); w.advance(60); assert.equal(s.prestige.stars, 0);
  w.setBiome(e.id, "grassland"); assert.equal(w.buyAnimal("lyst", e.id), ""); w.hire("keeper");
  w.advance(60); assert.equal(s.prestige.stars, 1); assert.ok(s.bell.some(n => /^The park has 1 star\. \d+ more animals to discover\.$/.test(n.text)));
  assert.equal(zoo([{ lyst: 1 }], { happy: 20, visits: 0 }).stars, 0.5, "half of one if it's miserable");
});

test("prestige: a tiny zoo stays small, however happy its guests are", () => {
  const z = zoo([{ lyst: 3 }, { arth: 2 }], { happy: 100, stars: 5 });
  assert.equal(z.stars, 1); assert.equal(satisfaction(z.s), 5, "what guests think is its own number"); assert.equal(z.r.parts.guests, PRESTIGE.weights.guests);
});

test("a small zoo keeps its guests happy and makes money", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland"); w.setTicket(15);
  for (let i = 0; i < 4; i++) w.spawn("lyst", e.id); w.place("forage", 32, 33); w.place("log", 32, 35); w.hire("keeper");
  for (let i = 0; i < 2; i++) w.spawn("dryo", e.id);
  w.advance(DAY_MIN); const cash = s.money; w.advance(DAY_MIN * 2);
  assert.ok(satisfaction(s) >= 4, "satisfied: " + satisfaction(s)); assert.ok(s.money > cash + 1000, "in profit: " + (s.money - cash)); assert.ok(s.prestige.stars <= 1.5, "stars: " + s.prestige.stars);
});

test("prestige: appealing animals and happy guests add up to five stars; either alone, or misery, doesn't", () => {
  const all = EVERY.filter(sp => SPECIES[sp].stars >= 2.5).slice(0, 20).map(sp => ({ [sp]: 3 })), at = o => { const z = zoo(all, o); for (const a of z.s.animals) a.cramped = false; const r = rate(z.s, z.w.derived); return { r, z, stars: starsFor(r.score, r.exhibits) }; };
  const good = at({}); assert.equal(good.stars, 5, JSON.stringify(good.r));
  assert.equal(at({ stars: 1 }).stars, 3.5, "guests who hate it"); assert.ok(at({ happy: 40, stars: 3 }).stars <= 3, "neglected");
  good.z.s.animals.slice(0, 9).forEach(a => { a.happy = 5; }); const hid = rate(good.z.s, good.z.w.derived); assert.ok(hid.appeal < good.r.appeal); assert.ok(hid.wrong.some(x => /^Unhappy/.test(x.text)));
});

test("prestige: a dearer animal appeals more, and more of the same soon stops counting", () => {
  const one = (sp, n = 1) => appealOf(Array.from({ length: n }, () => ({ sp, happy: 90, health: 100 })));
  assert.equal(one("trex"), SPECIES.trex.appeal); assert.ok(one("trex") > one("tril") * 4); assert.equal(one("lyst", 2), SPECIES.lyst.appeal * 1.5); assert.ok(one("lyst", 50) < SPECIES.lyst.appeal * 2.001);
  assert.equal(appealOf([{ sp: "lyst", happy: 90, health: 10 }]), 0, "a sick one appeals to nobody"); assert.equal(appealOf([{ sp: "lyst", happy: 20, health: 100 }, { sp: "lyst", happy: 90, health: 100 }]), SPECIES.lyst.appeal, "the best first");
  assert.ok(zoo(Array.from({ length: 13 }, () => ({ lyst: 3 }))).stars <= 1.5, "thirteen pens of one species");
  const few = zoo([{ lyst: 3 }, { arth: 2 }]), before = few.r.score; for (let k = 0; k < 4; k++) few.w.place("restroom", 60 + k * 5, 30); assert.equal(rate(few.s, few.w.derived).score, before, "buildings only count through the guests");
});

test("prestige: an exhibit counts only if guests can get to it and what's in it is alive and well", () => {
  const z = zoo([{ lyst: 3 }, { arth: 2 }]), { w, s } = z; assert.equal(z.r.exhibits, 2);
  s.animals.filter(a => a.sp === "arth").forEach(a => { a.health = 10; }); assert.equal(rate(s, w.derived).species, 1);
  s.animals.forEach(a => { a.health = 100; }); w.bulldoze(line(48, 20, 48, 22));   // the way in from the entrance
  const cut = rate(s, w.derived); assert.equal(cut.exhibits, 0); assert.ok(cut.wrong.some(x => x.text === "Animals guests can't see."));
});

test("a crowd past what the park holds in comfort costs stars", () => {
  const crush = n => { const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland"); for (let i = 0; i < 4; i++) w.spawn("lyst", e.id); w.setTicket(5); w.advance(220);
    const max = comfort(s, w.derived), one = s.guests[0]; while (s.guests.length < max * n) s.guests.push({ ...structuredClone(one), id: s.nextId++, party: 0, plan: "watch", at: e.id, path: [], spot: null, t: 1, seen: [], saw: [], miss: [], fun: 0, crush: 0 });
    w.advance(3); return s.guests.filter(m => m.crush > 1).length; };
  assert.equal(crush(0.5), 0); assert.ok(crush(1.8) > 0);
  const s = newPark(2).state, m = { id: 4, fun: 90, hunger: 0, thirst: 0, bladder: 0, tired: 0, miss: [], saw: [] };
  assert.equal(visitStars(s, m), 5); assert.ok(visitStars(s, { ...m, crush: 1.4 }) < 4.2); assert.equal(visitStars(s, { ...m, crush: 9 }), 3.5);
  assert.equal(visitStars(s, { ...m, miss: ["line"] }), 4.5); assert.equal(visitStars(s, { ...m, miss: ["hunger far", "bladder"] }), 3.5, "no amount of fun hides what's missing");
});

test("prestige thresholds are fixed numbers: new species change nothing", () => {
  const was = JSON.stringify(PRESTIGE.stars), before = zoo([{ lyst: 3 }, { arth: 2 }]).r.score;
  SPECIES.fake = { ...SPECIES.lyst, name: "Fake" };
  try { assert.equal(JSON.stringify(PRESTIGE.stars), was); assert.equal(zoo([{ lyst: 3 }, { arth: 2 }]).r.score, before); } finally { delete SPECIES.fake; }
  let last = null; for (const t of PRESTIGE.stars) { if (last) assert.ok(t.score > last.score); last = t; }
  for (const t of PRESTIGE.stars) if (t.stars > 0.5) { const open = EVERY.filter(sp => SPECIES[sp].stars < t.stars).sort((a, b) => SPECIES[b].appeal - SPECIES[a].appeal).slice(0, 25), W = PRESTIGE.weights;
    const appeal = appealOf(open.flatMap(sp => [1, 2, 3].map(() => ({ sp, happy: 85, health: 100 })))), score = W.appeal * Math.sqrt(Math.min(1, appeal / PRESTIGE.appeal.full)) + W.guests * (3.6 - PRESTIGE.guests[0]) / (PRESTIGE.guests[1] - PRESTIGE.guests[0]);
    assert.ok(score >= t.score, `${t.stars} stars can be reached with what's unlocked by then: ${score}`); }
});

test("stars drop only overnight and well under the score, and what they unlocked stays open", () => {
  const { w, s } = zoo([{ velo: 3 }, { arth: 2 }, { dime: 1 }], { stars: 4.4 }); w.hourly(); const had = s.prestige.stars; assert.ok(had >= 1.5, "stars: " + had);
  s.animals = s.animals.filter(a => a.sp !== "velo"); w.hourly(); assert.equal(s.prestige.stars, had, "not during the day");
  prestigeNight(s, w.derived, w.bus); assert.ok(s.prestige.stars < had); assert.equal(s.prestige.best, had); assert.ok(hasStars(s, had));
  assert.ok(s.prestige.log.length <= PRESTIGE.days - 1);
});

test("saves from before prestige are rated on load and keep what they had unlocked", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland"); w.spawn("lyst", e.id); w.advance(DAY_MIN);
  const old = JSON.parse(serialize(s)); old.version = 8; old.rating = 4.6; delete old.prestige; for (const o of [old.opinion.today, old.opinion.last]) delete o.stars;
  const back = new World(deserialize(JSON.stringify(old))), t = back.state;
  assert.equal(t.version, SAVE_VERSION); assert.equal(t.prestige.stars, 1); assert.equal(t.prestige.best, 4.6); assert.ok(hasStars(t, 4.5)); assert.equal(t.rating, undefined);
  assert.ok(t.bell.some(n => /Stars now rate the whole park/.test(n.text)));
  back.advance(DAY_MIN); const again = deserialize(serialize(t)); assert.deepEqual(again.prestige, t.prestige);
});

test("a save from when stars had five parts keeps its unlocks and is rated on appeal and guests", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland"); w.spawn("lyst", e.id); w.advance(DAY_MIN);
  const old = JSON.parse(serialize(s)); old.version = 21; old.prestige = { stars: 3, best: 3.5, today: { hours: 2, welfare: 1, staffed: 2 }, log: [{ hours: 19, welfare: 9, staffed: 19, litter: 3, visits: 50, stars: 200, grumbles: { hunger: 4 } }] };
  const back = new World(deserialize(JSON.stringify(old))), t = back.state;
  assert.equal(t.version, SAVE_VERSION); assert.equal(t.prestige.best, 3.5); assert.ok(hasStars(t, 3.5)); assert.equal(t.prestige.today, undefined);
  assert.deepEqual(t.prestige.log, [{ visits: 50, stars: 200, grumbles: { hunger: 4 } }]); assert.ok(satisfaction(t) >= 3); assert.ok(t.bell.some(n => /^Stars now come from/.test(n.text)));
  back.advance(DAY_MIN); assert.ok(Number.isFinite(back.derived.prestige.score)); assert.ok(t.prestige.best >= 3.5);
});

test("a park from when the map was smaller grows on both sides and behind, and everything stays where it stood", () => {
  const { w, e, ex } = buildPark(), s = w.state, W = s.grid.w; w.setBiome(e.id, "grassland"); for (let k = 0; k < 4; k++) w.spawn("lyst", e.id); w.hire("keeper"); w.advance(DAY_MIN * 1.2);
  const walls = [...s.grid.struct.keys()].filter(i => s.grid.struct[i] === S_FENCE).slice(0, 6); for (const i of walls) s.grid.cond[i] = 20; w.advance(65); s.testing = { [walls[0]]: 1 };
  assert.ok(s.guests.some(m => m.path.length), "guests about"); assert.ok(s.jobs.some(j => j.tile), "walls to mend");
  const ent = s.buildings.find(b => b.type === "entrance"), small = JSON.parse(serialize(s)), t = deserialize(JSON.stringify(small)), H = t.grid.h, dx = (MAP_W - W) / 2, dy = MAP_H - H, at = i => (Math.floor(i / W) + dy) * (W + 2 * dx) + i % W + dx;
  assert.ok(dx > 0 && dy > 0 && growMap(t)); assert.equal(t.grid.w, MAP_W); assert.equal(t.grid.h, MAP_H); assert.equal(growMap(t), false, "only once");
  for (let i = 0; i < s.grid.struct.length; i++) for (const k of ["struct", "bld", "ex", "fence", "cond", "flags", "water", "decor"]) if (t.grid[k][at(i)] !== s.grid[k][i]) assert.fail(k + " " + i);
  for (const k of ["animals", "guests", "staff", "buildings"]) s[k].forEach((m, n) => { const o = t[k][n]; assert.ok(Math.abs(o.x - m.x - dx) < 1e-9 && Math.abs(o.y - m.y - dy) < 1e-9); assert.deepEqual(o.path, m.path && m.path.map(at)); if (m.spot) assert.deepEqual(o.spot, [m.spot[0] + dx, m.spot[1] + dy]); });
  assert.deepEqual(Object.keys(t.testing).map(Number), Object.keys(s.testing).map(i => at(Number(i)))); t.jobs.forEach((j, n) => { if (j.tile !== undefined) { assert.equal(j.tile, at(s.jobs[n].tile)); if (j.kind === "repair") assert.equal(j.key, "fix:" + j.tile); } });
  small.version = 22; const whole = load(JSON.stringify(small)); assert.equal(whole.grid.w, MAP_W); assert.ok(whole.bell.some(n => /four times the land/.test(n.text)));
  const back = new World(t), door = t.buildings.find(b => b.type === "entrance"); assert.equal(door.x - ent.x, dx); assert.equal(door.y + 2, t.grid.h - (H - ent.y - 2)); assert.equal(back.state.exhibits.length, s.exhibits.length);
  back.hire("mechanic"); back.advance(DAY_MIN * 2); assert.ok(t.books.last.visitors > 0 && t.animals.length === 4 && t.animals.every(a => !a.escaped)); for (const i of walls) assert.ok(t.grid.cond[at(i)] > 90, "mended where it stands");
});

test("Dryosaurus is sold one at a time, from one star", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "temperate");
  assert.equal(w.buyAnimal("dryo", e.id), "Needs 1 star."); s.prestige.best = 1;
  const cash = s.money; assert.equal(w.buyAnimal("dryo", e.id), ""); assert.equal(s.animals.length, 1); assert.equal(cash - s.money, 4250); assert.equal(sellPrice(s.animals[0]), 2125);
});

test("guests pay more for a park with more stars, and the gate takes the most near what it's worth to them", () => {
  const s = newPark(1).state, best = stars => { s.prestige.stars = stars; let top = 0, most = -1; for (let p = 0; p <= 200; p += 5) { s.ticket = p; const got = p * ticketPull(s); if (got > most) { most = got; top = p; } } return top; };
  let last = 0; for (const n of [1, 2, 3, 4, 5]) { const top = best(n); assert.ok(top > last && Math.abs(top - fairTicket(s)) <= 5, `${n} stars: ${top}`); last = top; }
  s.ticket = 200; assert.equal(ticketPull(s), 0, "nobody pays that, even at five stars");
  s.ticket = 40; const five = ticketPull(s); s.prestige.stars = 1; assert.ok(ticketPull(s) < five, "losing stars loses them");
});

test("upkeep grows with the park, and goes easy on a young one", () => {
  const day = (visitors, ticket) => ({ visitors, tickets: visitors * ticket, shops: 0 });
  const small = zoo([{ lyst: 3 }, { arth: 2 }]).s, big = zoo(Array.from({ length: 12 }, () => ({ lyst: 2 }))).s;
  for (const s of [small, big]) s.prestige.stars = 5;
  assert.equal(upkeepOf(small, day(100, 18)), 0, "two pens and a few guests cost nothing extra");
  assert.ok(upkeepOf(big, day(400, 50)) > upkeepOf(small, day(400, 50)) && upkeepOf(big, day(800, 50)) > upkeepOf(big, day(400, 50)));
  assert.equal(upkeepOf(big, { ...day(400, 0), shops: -50 }), 0, "a day the shops lost money never pays the park");
  let last = -1; for (const n of [1, 1.5, 2, 2.5, 3, 3.5]) { big.prestige.stars = n; const u = upkeepOf(big, day(400, 25)); assert.ok(u > last && u <= 4500, `${n} stars: ${u}`); last = u; }
  big.prestige.stars = 1; assert.equal(upkeepOf(big, day(400, 25)), 0); big.prestige.stars = 2; big.prestige.best = 5; assert.ok(upkeepOf(big, day(400, 25)) <= 2000, "a park that fell gets a break");
 
});

test("upkeep is charged at midnight, booked, and said once; older saves load with none", () => {
  const { w, s } = zoo([{ lyst: 3 }, { arth: 2 }, { dime: 2 }, { dodo: 3 }]); s.prestige.stars = 5; s.clock = DAY_MIN - 1; Object.assign(s.books.today, { visitors: 500, tickets: 20000 });
  const due = upkeepOf(s), cash = s.money; assert.ok(due > 0); w.advance(1);
  const b = s.books.last; assert.ok(b.upkeep >= due); assert.ok(cash - s.money >= b.upkeep); assert.equal(s.bell.filter(n => /need upkeep/.test(n.text)).length, 1);
  const old = JSON.parse(serialize(s)); delete old.books.today.upkeep; delete old.books.last.upkeep; assert.equal(deserialize(JSON.stringify(old)).books.last.upkeep, 0);
});

test("a beginner's park pays its way: three species, two labs, a skeleton crew, a shed, a restroom and two shops", () => {
  const { w, s } = zoo([{ lyst: 3 }, { arth: 1 }, { dryo: 4 }]), put = (type, x, y) => assert.equal(w.place(type, x, y, type === "tower" ? 0 : 3), "", type);
  s.exhibits.forEach((e, k) => { const x = 2 + k * 11; w.setBiome(e.id, ["grassland", "wetland", "temperate"][k]); w.paint("water:shallow", line(x + 7, 2, x + 8, 5)); w.paint("gate", [[x + 4, 9]]); put("feeder", x + 2, 6); put("log", x + 3, 3); });
  put("timetravel", 12, 30); put("genetics", 22, 30); put("shed", 32, 30); put("burger", 50, 20); put("restroom", 50, 26); put("bottled", 50, 32);
  for (const r of ["keeper", "mechanic"]) w.hire(r); w.setTicket(20);
  w.advance(DAY_MIN); const cash = s.money; w.advance(DAY_MIN * 3);
  assert.ok(s.money > cash + 3 * 1500, "a day: " + (s.money - cash) / 3);
});

test("a park that stays in debt is closed by the bank, and one that gets out isn't", () => {
  const w = newPark(4), s = w.state, night = () => w.advance(DAY_MIN); w.hire("keeper"); s.money = 0;
  night(); assert.ok(s.money < 0); assert.equal(s.debt, 1); assert.ok(s.bell.some(n => n.text === "In debt. The bank closes the park in 3 days."));
  s.money = 5000; night(); assert.equal(s.debt, 0); assert.ok(s.bell.some(n => n.text === "The park is out of debt."));
  s.money = -10; night(); night(); night(); assert.equal(s.closed, 0); night(); assert.ok(s.closed > 0);
  const { day, clock } = s; w.advance(DAY_MIN); assert.deepEqual([s.day, s.clock], [day, clock], "time has stopped");
  const back = new World(deserialize(serialize(s))); assert.ok(isClosed(back.state)); back.setSandbox(true); back.advance(DAY_MIN); assert.equal(back.state.day, day + 1, "sandbox money keeps it going");
  const old = JSON.parse(serialize(newPark(1).state)); delete old.debt; delete old.closed; const o = deserialize(JSON.stringify(old)); assert.deepEqual([o.debt, o.closed], [0, 0]);
});

test("starving makes an animal miserable, however nice its pen is", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland");
  const a = w.spawn("lyst", e.id), happy = hunger => { a.need = { hunger, thirst: 10, enrich: 10 }; a.stress = 0; a.health = 100; w.hourly(); return a.happy; };
  const fed = happy(20); assert.equal(happy(60), Math.min(happy(60), 100)); assert.ok(fed > 60); assert.ok(happy(80) <= 60); assert.ok(happy(99) <= 25);
  a.need.hunger = 10; a.health = 20; w.hourly(); assert.ok(a.happy <= 50, "a sick one isn't having a good time either");
});

test("guests protest at a pen of starving animals, fewer come, and it's over once they're fed", () => {
  const { w, e } = buildPark(), s = w.state; w.setBiome(e.id, "grassland");
  const herd = [1, 2, 3].map(() => w.spawn("lyst", e.id)), hunger = n => { for (const a of herd) { a.need.hunger = n; a.health = 100; } };
  s.clock = minuteAt(10); for (let k = 0; k < 16; k++) { hunger(20); w.advance(15); }
  assert.ok(!e.protest && s.guests.length, "nobody minds a pen that's looked after"); assert.equal(wordOfMouth(s), 1);
  s.clock = minuteAt(10); let most = 0; for (let k = 0; k < 24; k++) { hunger(98); w.advance(15); most = Math.max(most, picketing(s, e.id).length); }
  assert.ok(e.protest && e.protest.about === "hunger"); assert.equal(s.bell.filter(n => /^Protest at/.test(n.text)).length, 1, "said once");
  assert.ok(most >= 1 && most <= 5, `${most} protesters`); assert.ok(wordOfMouth(s) <= 0.31);
  assert.ok(s.opinion.today.grumbles.sad > 0 && rate(s, w.derived).wrong.some(x => /^Protest at/.test(x.text)));
  const back = new World(deserialize(serialize(s))); assert.deepEqual(back.state.exhibits[0].protest, e.protest); assert.equal(picketing(back.state, e.id).length, picketing(s, e.id).length);
  s.clock = minuteAt(10); for (let k = 0; k < 20; k++) { hunger(20); w.advance(15); }
  assert.equal(e.protest, null); assert.equal(picketing(s, e.id).length, 0, "they pack up"); assert.ok(s.bell.some(n => /is over/.test(n.text))); assert.equal(wordOfMouth(s), 1);
});

test("a protest ends when the pen is emptied, everyone's gone after closing, and one bad pen costs a big park less", () => {
  const { w, e } = buildPark(), s = w.state, a = w.spawn("dryo", e.id);
  s.clock = minuteAt(9); for (let k = 0; k < 20; k++) { a.need.hunger = 98; a.health = 100; w.advance(15); }
  assert.ok(picketing(s, e.id).length); s.clock = minuteAt(21); w.advance(30); assert.equal(picketing(s, e.id).length, 0); assert.ok(e.protest, "back tomorrow");
  const one = wordOfMouth(s), fake = { ...s, exhibits: [e, ...[1, 2, 3].map(k => ({ id: -k }))], animals: [a, ...[1, 2, 3].map(k => ({ ...a, ex: -k }))] }; assert.ok(wordOfMouth(fake) > one && wordOfMouth(fake) < 1);
  assert.equal(w.sellAnimal(a.id), ""); w.hourly(); assert.equal(e.protest, null);
});

test("an escape is fined once a pen a day, by how dangerous it was, and a death by what the animal cost", () => {
  const { w, e, ex } = buildPark(), s = w.state; for (let k = 0; k < 3; k++) w.spawn("lyst", e.id);
  for (const a of s.animals) { a.x = ex - 12.5; a.y = 36.5; a.path = []; }
  const cash = s.money; w.bulldoze(line(ex - 18, 39, ex - 6, 39)); assert.ok(s.animals.filter(a => a.escaped).length === 3);
  assert.equal(s.books.today.fines, 500); assert.ok(cash - s.money >= 500 - 1000);
  w.died(s.animals[0].id); assert.equal(s.books.today.fines, 500 + 1500);
  w.died(s.animals[0].id, s.animals[1].id); assert.equal(s.books.today.fines, 2000, "a kill isn't neglect");
  const old = JSON.parse(serialize(s)); delete old.books.today.fines; assert.equal(deserialize(JSON.stringify(old)).books.today.fines, 0);
});

test("guests come in off the street through the gate, and leave the same way", () => {
  const { w, e, ex } = buildPark(), s = w.state, ent = s.buildings.find(b => b.type === "entrance"), g = s.grid;
  w.setBiome(e.id, "desert"); for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
  const under = m => m.y >= ent.y && m.x >= ent.x + 2 && m.x <= ent.x + 5; s.clock = minuteAt(12);
  let came = 0, left = 0, last = new Map();
  for (let k = 0; k < 6000 && (came < 5 || left < 5); k++) {
    if (k === 1500) for (const m of s.guests) m.until = 0;
    w.advance(0.1); const here = new Map(s.guests.map(m => [m.id, { x: m.x, y: m.y, plan: m.plan }]));
    for (const [id, m] of here) if (!last.has(id)) { came++; assert.ok(under(m), "starts under the arch"); }
    for (const [id, m] of last) if (!here.has(id)) { left++; assert.ok(under(m) && m.y > ent.y + 1.5, "gone at the street"); }
    last = here;
  }
  assert.ok(came >= 5 && left >= 5, `${came} ${left}`);
  assert.equal(w.derived.paved.get(idx(g, ex, g.h - 1)), S_PATH, "it's paved through");
});

test("version 9 saves: the entrance widens where it stands, round what's beside it", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid, ent = s.buildings.find(b => b.type === "entrance"), y = ent.y;
  for (const x of [ent.x, ent.x + 6]) for (const yy of [y, y + 1]) { g.struct[idx(g, x, yy)] = 0; g.bld[idx(g, x, yy)] = 0; }
  ent.x += 1; assert.equal(w.paint("path", [[ent.x - 1, y]]), ""); s.version = 9;
  const s2 = new World(deserialize(serialize(s))).state, e2 = s2.buildings.find(b => b.type === "entrance");
  assert.equal(e2.x, ex - 3); assert.equal([...s2.grid.bld].filter(id => id === e2.id).length, 13); assert.equal(s2.grid.struct[idx(g, ex - 3, y)], S_PATH, "the path beside it stays");
  s2.version = 9; assert.equal(new World(deserialize(serialize(s2))).state.buildings.find(b => b.type === "entrance").x, ex - 3, "only once");
});

test("version 13 saves: the smaller rocks shrink where they stand and free the ground round them", () => {
  const { w } = buildPark(), s = w.state, g = s.grid, was = { boulder: [5, 2], mossyboulder: [5, 2], snowyboulder: [5, 2], baskingrock: [4, 2], fossilrock: [3, 1] }; w.setSandbox(true);
  let y = 4; for (const type of Object.keys(was)) { assert.equal(w.place(type, 6, y, y & 1), ""); y += 3; }
  const rocks = s.buildings.filter(b => was[b.type]);
  for (const b of rocks) for (let v = 0; v < was[b.type][1]; v++) for (let u = 0; u < was[b.type][0]; u++) { const i = idx(g, b.x + u, b.y + v); g.struct[i] = S_BUILDING; g.bld[i] = b.id; }   // as they used to stand
  assert.equal(w.paint("path", [[5, 4], [11, 4]]), ""); s.version = 13;
  const back = new World(deserialize(serialize(s))), t = back.state;
  for (const b of rocks) {
    const n = t.buildings.find(x => x.id === b.id), def = BUILDINGS[b.type], on = [...t.grid.bld.keys()].filter(i => t.grid.bld[i] === b.id);
    assert.deepEqual(on, bldTiles(t.grid, n.x, n.y, def, n.rot), b.type); assert.ok(on.every(i => t.grid.struct[i] === S_BUILDING));
    assert.equal(n.y + def.h, b.y + was[b.type][1], "its foot stays"); assert.ok(n.x >= b.x && n.x + def.w <= b.x + was[b.type][0]);
  }
  assert.equal([...t.grid.struct].filter(v => v === S_BUILDING).length, [...t.grid.bld].filter(Boolean).length); assert.equal(t.grid.struct[idx(g, 5, 4)], S_PATH);
  assert.equal(back.place("cycad", 6, 4), "", "the ground it left is free");
  t.version = SAVE_VERSION; const again = new World(deserialize(serialize(t))).state; assert.deepEqual(again.buildings.map(b => [b.x, b.y]), t.buildings.map(b => [b.x, b.y]), "only once");
});

test("shops are four wide and three deep whichever way they face, and stand back to back", () => {
  const w = newPark(7), ex = Math.floor(w.state.grid.w / 2); w.setSandbox(true);
  for (const rot of [0, 1, 2, 3]) assert.deepEqual(bldTiles(w.state.grid, 10, 10, BUILDINGS.taco, rot).length, 12);
  for (const [k, rot] of [0, 1, 2, 3].entries()) assert.equal(w.place("taco", ex - 12, 30 + k * 3, rot), "");
  assert.equal(w.place("pizza", ex - 8, 30, 1), ""); assert.notEqual(w.place("pizza", ex - 8, 32, 1), "", "they still can't overlap");
});

test("version 23 saves: shops, restrooms, sheds and towers lose the row at their back and stay on their path", () => {
  const w = newPark(7), s = w.state, g = s.grid, ex = Math.floor(g.w / 2); w.setSandbox(true);
  const put = [["taco", 0], ["taco", 1], ["taco", 2], ["taco", 3], ["restroom", 0], ["shed", 2], ["tower", 0]].map(([type, rot], k) => { assert.equal(w.place(type, ex - 40 + k * 7, 30, rot), ""); return s.buildings.at(-1); });
  for (const b of put) for (let u = 0; u < 4; u++) { const i = idx(g, b.x + u, 33); g.struct[i] = S_BUILDING; g.bld[i] = b.id; }   // four deep, as they used to be: rows 30 to 33
  const front = { 0: b => [b.x, 34], 1: b => [b.x - 1, 33], 2: b => [b.x, 29], 3: b => [b.x + 4, 30] };   // the only path each has
  for (const b of put) assert.equal(w.paint("path", [front[b.rot](b)]), "");
  s.version = 23; const t = new World(deserialize(serialize(s))).state;
  assert.deepEqual(put.map(b => t.buildings.find(q => q.id === b.id).y), [31, 31, 30, 30, 31, 30, 31]);
  for (const b of put) {
    const n = t.buildings.find(q => q.id === b.id), def = BUILDINGS[b.type], on = [...t.grid.bld.keys()].filter(i => t.grid.bld[i] === b.id);
    assert.deepEqual(on, bldTiles(t.grid, n.x, n.y, def, n.rot), b.type); if (def.serves) assert.equal(pathsBeside(t, n).length, 1, b.type + b.rot + " keeps its path");
  }
  assert.equal([...t.grid.struct].filter(v => v === S_BUILDING).length, [...t.grid.bld].filter(Boolean).length);
  t.version = 23; assert.deepEqual(new World(deserialize(serialize(t))).state.buildings.map(b => b.y), t.buildings.map(b => b.y), "only once");
});

for (const [type, ver, before] of [["baldcypress", 15, 14], ["mangrove", 16, 17]]) test(`version ${ver} saves: a ${type} takes its fourth tile where there's room`, () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  for (const y of [4, 7, 10]) assert.equal(w.place(type, 6, y), "");
  const [right, left, stuck] = s.buildings.filter(b => b.type === type);
  for (const b of [right, left, stuck]) { const i = idx(g, b.x + 3, b.y); g.struct[i] = 0; g.bld[i] = 0; }   // as they used to stand
  assert.equal(w.place("cycad", 9, 7), ""); assert.equal(w.place("cycad", 9, 10), ""); assert.equal(w.place("cycad", 5, 10), "");
  const load = v => { s.version = v; return new World(deserialize(serialize(s))); }, on = (t, b) => [...t.grid.bld.keys()].filter(i => t.grid.bld[i] === b.id);
  const back = load(ver), t = back.state;
  assert.deepEqual(on(t, right), [6, 7, 8, 9].map(x => idx(g, x, 4))); assert.deepEqual(on(t, left), [5, 6, 7, 8].map(x => idx(g, x, 7))); assert.deepEqual(on(t, stuck), [6, 7, 8].map(x => idx(g, x, 10)));
  assert.equal(t.buildings.find(b => b.id === left.id).x, 5); assert.equal(t.buildings.filter(b => b.type === "cycad").length, 3);
  assert.equal([...t.grid.struct].filter(v => v === S_BUILDING).length, [...t.grid.bld].filter(Boolean).length);
  assert.deepEqual(on(load(before).state, right), [6, 7, 8].map(x => idx(g, x, 4)), "other versions are left alone");
});

test("version 16 saves: sunflowers in a row spread where they can", () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  for (const x of [6, 9, 12]) assert.equal(w.place("sunflower", x, 4), "");
  const all = s.buildings.filter(b => b.type === "sunflower");
  all.forEach((b, k) => { for (let u = 0; u < 2; u++) { const i = idx(g, b.x + u, 4); g.struct[i] = 0; g.bld[i] = 0; } b.x = 6 + k; const i = idx(g, b.x, 4); g.struct[i] = S_BUILDING; g.bld[i] = b.id; });   // side by side, one tile each
  s.version = 16; const t = new World(deserialize(serialize(s))).state;
  assert.deepEqual(all.map(b => [...t.grid.bld.keys()].filter(i => t.grid.bld[i] === b.id).map(i => i % g.w)), [[5, 6], [7], [8, 9]]);
});

test("version 16 saves: a sequoia stays put and frees its fourth tile", () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  assert.equal(w.place("sequoia", 6, 4), ""); const b = s.buildings.at(-1), i = idx(g, 9, 4); g.struct[i] = S_BUILDING; g.bld[i] = b.id;   // as it used to stand
  assert.equal(w.place("cycad", 10, 4), ""); s.version = 16; const back = new World(deserialize(serialize(s))), t = back.state;
  assert.deepEqual([...t.grid.bld.keys()].filter(j => t.grid.bld[j] === b.id).map(j => j % g.w), [6, 7, 8]);
  assert.equal(back.place("cycad", 9, 4), "", "the ground it left is free");
});
test("version 17 saves: a scale tree stays put and frees its third tile", () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  assert.equal(w.place("scaletree", 6, 4), ""); const b = s.buildings.at(-1), i = idx(g, 8, 4); g.struct[i] = S_BUILDING; g.bld[i] = b.id;   // as it used to stand
  assert.equal(w.place("cycad", 9, 4), ""); s.version = 17; const back = new World(deserialize(serialize(s))), t = back.state;
  assert.deepEqual([...t.grid.bld.keys()].filter(j => t.grid.bld[j] === b.id).map(j => j % g.w), [6, 7]);
  assert.equal(back.place("cycad", 8, 4), "", "the ground it left is free");
});

test("version 17 saves: an archaeopteris keeps its middle tile and frees the ones either side", () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  assert.equal(w.place("archaeopteris", 6, 4), ""); const b = s.buildings.at(-1); for (const x of [7, 8]) { const i = idx(g, x, 4); g.struct[i] = S_BUILDING; g.bld[i] = b.id; }   // as it used to stand
  s.version = 17; const back = new World(deserialize(serialize(s))), t = back.state;
  assert.deepEqual([...t.grid.bld.keys()].filter(j => t.grid.bld[j] === b.id).map(j => j % g.w), [7]); assert.equal(t.buildings.find(x => x.id === b.id).x, 7);
  for (const x of [6, 8]) assert.equal(back.place("cycad", x, 4), "", "the ground it left is free");
});

for (const type of ["glossopteris", "williamsonia"]) test(`version 17 saves: a ${type} keeps its left tile and frees the right one`, () => {
  const { w } = buildPark(), s = w.state, g = s.grid; w.setSandbox(true);
  assert.equal(w.place(type, 6, 4), ""); const b = s.buildings.at(-1), i = idx(g, 7, 4); g.struct[i] = S_BUILDING; g.bld[i] = b.id;   // as it used to stand
  s.version = 17; const back = new World(deserialize(serialize(s))), t = back.state;
  assert.deepEqual([...t.grid.bld.keys()].filter(j => t.grid.bld[j] === b.id).map(j => j % g.w), [6]);
  assert.equal(back.place("cycad", 7, 4), "", "the ground it left is free");
});

test("every plant and rock from the Nature menu is under a tab", () => {
  const nature = Object.values(BUILDINGS).filter(b => b.plant && b.anywhere); assert.ok(nature.length > 30);
  for (const b of nature) if (b.menu === "modern") assert.ok(BIOMES[b.biome], b.name + " is under a biome's tab");
    else if (b.menu === "plants") assert.ok(BIOMES[b.biome] && PERIODS.some(p => p.id === b.period), b.name + " is under a period's tab, with its biome");
  for (const d of Object.values(DECOR)) if (d.menu === "modern") assert.ok(BIOMES[d.biome], d.name + " is under a biome's tab");
});

test("kids dig up a fossil at the dig while the rest of the family looks on", () => {
  const { w, ex } = buildPark(), s = w.state; s.clock = minuteAt(12);
  assert.equal(w.paint("path", line(ex + 1, 45, ex + 1, 60)), "");
  assert.equal(w.place("dig", ex + 2, 49, 1), ""); const b = s.buildings.at(-1), def = BUILDINGS.dig;
  const guest = (id, kid) => ({ id, party: 9, kid, seed: id, x: ex + 1.5, y: 58.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 10, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [1, s.exhibits[0].id], saw: [{ ex: 1, sp: "lyst", how: "happy" }], miss: [], until: 9999, at: 0, own: {} });
  const mum = guest(9, 0), big = guest(10, 1), little = guest(11, 2), money = s.money; s.guests = [mum, big, little];
  const down = new Set(), pits = new Set(); let found = 0, watched = 0;
  for (let k = 0; k < 600 && !(big.own.fossil && little.own.fossil); k++) {
    w.advance(0.1);
    for (const m of [big, little]) { const at = spotOf(s, m); if (!at) continue; pits.add(at.pit); if (at.dig < 1) down.add(m.id); if (at.found) found++;
      if (at.walk === undefined) assert.ok(at.x > b.x && at.x < b.x + 5 && at.y > b.y && at.y < b.y + 5, "in the pit"); }
    assert.equal(spotOf(s, mum), null, "grown-ups stay out"); if (["use", "wait"].includes(mum.plan) && !mum.going && Math.abs(mum.x - b.x) < 1.5 && mum.y > b.y - 1 && mum.y < b.y + 6) watched++;
  }
  assert.ok(big.own.fossil && little.own.fossil && !mum.own.fossil); assert.equal(down.size, 2); assert.equal(pits.size, 2, "a spot each"); assert.ok(found > 10 && watched > 30, `${found} ${watched}`);
  assert.equal(s.money - money, 2 * (def.sale - def.cost)); assert.equal(mum.fun, 10 + 2 * def.fun[1]); assert.equal(big.fun, 10 + def.fun[0] + def.fun[1]);
  const uses = b.uses.today; w.advance(60); assert.equal(b.uses.today, uses, "once a visit");
});

// Sheds with nothing in them, and mouths to feed that never move.
function storePark(sheds, herds) {
  const w = newPark(5), s = w.state;
  s.money = 1e6;
  for (let i = 0; i < sheds; i++) assert.equal(w.place("shed", 5 + i * 8, 5), "");
  const list = s.buildings.filter(b => b.type === "shed");
  for (const b of list) b.stock = { greens: 0, meat: 0, fish: 0 };
  s.animals = herds.flatMap(([sp, n]) => Array.from({ length: n }, () => ({ sp, ex: 1, crated: false })));
  return { w, s, list };
}

test("a shed's space is shared by every food, and never overfilled", () => {
  const { s, list: [shed] } = storePark(1, [["dipl", 12]]);   // 720 greens a day
  assert.deepEqual(deliver(s, {}), { cost: (720 * 1.5 + 20) * 2 + 20 * 6 + 20 * 5, cut: false });
  assert.deepEqual(shed.stock, { greens: 1100, meat: 20, fish: 20 });
  const big = storePark(1, [["dipl", 30], ["trex", 10]]); deliver(big.s, {});
  const got = big.list[0].stock;
  assert.ok(heldIn(big.list[0]) <= FOOD.shedRoom && heldIn(big.list[0]) > FOOD.shedRoom - 5, "full to the brim");
  assert.ok(Math.abs(got.greens / 2720 - got.meat / 920) < 0.01, "short by the same share");
  shed.stock = { greens: 0, meat: 1600, fish: 0 }; deliver(s, {});   // the meat eaters have gone
  assert.equal(shed.stock.greens, 1100, "food nobody needs makes way"); assert.ok(heldIn(shed) <= FOOD.shedRoom);
});

test("a delivery the park can't afford in full brings part of every food", () => {
  const { s, list: [shed] } = storePark(1, [["trex", 2], ["dipl", 2], ["dunk", 2]]);
  s.money = 1000;
  const { cost, cut } = deliver(s, {});
  assert.ok(cut && cost > 980 && cost <= 1000 && s.money === 1000 - cost);
  for (const t of ["greens", "meat", "fish"]) assert.ok(shed.stock[t] > 0, "some " + t);
  shed.stock = { greens: 0, meat: 0, fish: 0 }; s.money = -50;
  assert.deepEqual(deliver(s, {}), { cost: 0, cut: true }); assert.equal(s.money, -50, "never into debt for it");
  s.sandbox = true; assert.equal(deliver(s, {}).cut, false);
});

test("sheds get what keepers took from them, and overflow goes where there's room", () => {
  const { s, list: [a, b] } = storePark(2, [["dipl", 4]]);   // 360 greens to order
  a.took = { greens: 200 };
  deliver(s, {});
  assert.deepEqual([a.stock.greens, b.stock.greens], [335, 65]);
  assert.deepEqual(a.took, {}, "counted afresh each day");
  const big = storePark(2, [["dipl", 24]]);   // 2,160 greens, nearly all from one shed
  big.list[0].took = { greens: 500 }; deliver(big.s, {});
  assert.ok(big.list.every(x => heldIn(x) <= FOOD.shedRoom));
  assert.equal(big.list[0].stock.greens + big.list[1].stock.greens, 2160 + 40, "none of the order lost");
});

test("unused food goes back to the nearest shed with room", () => {
  const { s, list: [a, b] } = storePark(2, []);
  putBack(s, b.x, b.y, "meat", 40);
  assert.deepEqual([a.stock.meat, b.stock.meat], [0, 40]);
  b.stock.fish = FOOD.shedRoom - 50; putBack(s, b.x, b.y, "meat", 40);
  assert.deepEqual([a.stock.meat, b.stock.meat], [30, 50]);
});

test("storage research makes every shed hold more", () => {
  const { s, list: [shed] } = storePark(1, [["dipl", 30]]);
  assert.equal(shedRoom(s), 1600);
  s.science.done = ["stores1"]; assert.equal(shedRoom(s), 2400);
  s.science.done = ["stores1", "stores2", "stores3"]; assert.equal(shedRoom(s), 4000);
  deliver(s, {}); assert.equal(shed.stock.greens, 2720);
});

test("saves from when sheds stocked bugs lose them", () => {
  const { w, e } = buildPark(), shed = w.state.buildings.find(b => b.type === "shed");
  shed.stock.bugs = 120; e.food.bugs = 3; delete shed.took;
  const s = deserialize(serialize(w.state)), now = s.buildings.find(b => b.type === "shed");
  assert.deepEqual(now.stock, { greens: 120, meat: 120, fish: 120 }); assert.deepEqual(now.took, {}); assert.ok(!("bugs" in s.exhibits[0].food));
});

test("Feed Carts: keepers carry half as much food again", () => {
  const most = carts => {
    const { w, e } = buildPark(), s = w.state; s.sandbox = true; s.science.done = s.science.done.filter(x => carts || x !== "feedcarts");
    for (let k = 0; k < 4; k++) w.spawn("lyst", e.id);
    w.hire("keeper"); s.staff[0].traits = []; s.staff[0].xp = 0; let n = 0;
    for (let k = 0; k < 600 && !n; k++) { w.advance(0.5); n = s.staff[0].carry?.n || 0; }
    return n;
  };
  assert.equal(most(false), FOOD.carry); assert.equal(most(true), FOOD.carry * 1.5);
});

// ---- the roster ----
test("the roster in docs/plan.md is exactly the species in the game, and what's still a guess says so", async () => {
  const { readFileSync } = await import("node:fs"), { ROSTER } = await import("../src/sim/roster.js");
  const plan = [...readFileSync(new URL("../docs/plan.md", import.meta.url), "utf8").matchAll(/^\d+\. ([^(\n]+?)(?: \(|$)/gm)].map(m => m[1].trim());
  assert.equal(plan.length, 100); assert.deepEqual(Object.values(SPECIES).map(s => s.name).sort(), plan.sort());
  const known = new Set(["name", "period", "sprite", "provisional"]);
  for (const [id, s] of Object.entries(ROSTER)) { assert.ok(Array.isArray(s.provisional), id); for (const k of s.provisional) assert.ok(!known.has(k), `${id} ${k}`); }
  assert.ok(Object.entries(SPECIES).every(([id, s]) => ROSTER[id] || !s.provisional), "the first thirty are settled");
});

test("a harmless animal in deep water is fed by an aquarist", () => {
  const { w, e } = pen("stel", 16, 9, { feeder: [30, 25] }); assert.equal(w.paint("ladder", [[24, 30]]), ""); w.paint("staffpath", line(24, 31, 48, 31)); w.paint("path", line(48, 32, 48, w.state.grid.h - 3));
  assert.equal(w.place("shed", 50, 42), ""); assert.equal(aquarist(w), ""); w.spawn("stel", e.id); w.advance(360);
  assert.ok(e.food.greens > 0, "fed: " + JSON.stringify(w.state.jobs.map(j => [j.kind, j.why])));
});

// ---- in and out of the water (shore.js) ----
// A wetland pen 40 x 18: land on the left, then `shallow` columns, then `deep` ones.
function shorePark(shallow, deep) {
  const w = newPark(7), s = w.state; researchAll(w); s.sandbox = true;
  assert.equal(w.paint("fence:concrete", ring(10, 10, 51, 29)), "");
  const e = s.exhibits[0]; w.setBiome(e.id, "wetland"); const x = 51 - shallow - deep;
  if (shallow) assert.equal(w.paint("water:shallow", line(x, 11, x + shallow - 1, 28)), "");
  if (deep) assert.equal(w.paint("water:deep", line(x + shallow, 11, 50, 28)), "");
  return { w, s, e, t: () => w.derived.ex.get(e.id), level: a => s.grid.water[idx(s.grid, Math.floor(a.x), Math.floor(a.y))] };
}
test("every animal that goes both on land and in water says how it splits its time, and its pen's depths have to match", () => {
  for (const [id, s] of Object.entries(SPECIES)) {
    assert.equal(!!s.life, s.moves === "both", id); if (!s.life) continue;
    assert.ok(Math.abs(s.life.land + s.life.shallow + s.life.deep - 1) < 1e-9, id);
    if (s.lurks) assert.ok(s.life.deep > 0 && ["meat", "fish"].includes(s.foodType), id);
  }
  const score = (shallow, deep, sp) => { const p = shorePark(shallow, deep); return habitatScore(p.s, sp, p.t(), 2); };
  const right = score(6, 14, "puru"), puddle = score(20, 0, "puru"), pit = score(0, 20, "tikt"), dry = score(2, 0, "puru");
  assert.ok(right.water > 0.95 && !right.depth); assert.ok(puddle.water < 0.75 && puddle.water > dry.water); assert.equal(puddle.depth, "Too shallow."); assert.equal(pit.depth, "Too deep.");
  assert.equal(score(20, 0, "lyst").depth, undefined);
});
test("a Purussaurus takes to the deep, dives, basks and lurks; an Eryops keeps more to the bank", () => {
  const spend = sp => {
    const p = shorePark(8, 14); for (let n = 0; n < 2; n++) p.w.spawn(sp, p.e.id); const at = [0, 0, 0], did = new Set();
    for (let k = 0; k < 720; k++) { p.w.advance(4); p.e.food.fish = 500; for (const a of p.s.animals) { a.need.enrich = 20; at[p.level(a)]++; did.add(a.act); if (isUnder(p.s, a)) { did.add("under"); assert.equal(p.level(a), W_DEEP); } } }
    return { land: at[0] / (at[0] + at[1] + at[2]), did };
  };
  const puru = spend("puru"), eryo = spend("eryo");
  for (const act of ["dive", "under", "bask", "lurk"]) assert.ok(puru.did.has(act), act);
  assert.ok(eryo.did.has("bask") && !eryo.did.has("lurk")); assert.ok(puru.land < 0.45 && puru.land < eryo.land, `${puru.land} ${eryo.land}`);
});
test("a lurking Purussaurus goes for what comes to the water's edge, unless it's fed and busy", () => {
  const go = need => {
    const p = shorePark(6, 14); p.w.spawn("puru", p.e.id); p.w.spawn("lyst", p.e.id); const [a, b] = p.s.animals;
    Object.assign(a, { x: 41.5, y: 20.5, path: [], act: "lurk", t: 50 }); a.need.hunger = a.need.enrich = need; Object.assign(b, { x: 29.5, y: 20.5, path: [], act: "idle", t: 50 });
    p.w.advance(2); return a;
  };
  const a = go(55); assert.equal(a.act, "hunt"); assert.ok(a.hunt.run); assert.equal(go(10).act, "lurk");
});
test("a keeper fills a clam feeder in a pond from the bank, or down the chute of a dangerous pen, and Tiktaalik eats there without going ashore", () => {
  for (const [sp, deep] of [["tikt", 0], ["tikt", 6], ["puru", 14]]) {
    const { w, s, e } = shorePark(8, deep), x = 51 - 8 - deep;
    for (const why of [w.place("clam", deep ? 47 : x + 3, 20), w.paint("gate", [[20, 29]]), w.paint("chute", [[24, 29]]), w.place("shed", 14, 32), w.hire("keeper")]) assert.equal(why, "");
    w.spawn(sp, e.id); const a = s.animals[0]; let ate = 0, wet = 0; a.need.hunger = 60;
    for (let k = 0; k < 360; k++) { w.advance(4); a.need.enrich = 20; if (a.act === "eat" && !a.path.length) { ate++; if (s.grid.water[idx(s.grid, Math.floor(a.x), Math.floor(a.y))]) wet++; } }
    assert.ok(e.food.fish > 0, `${sp} ${deep} filled`); assert.ok(ate > 0, `${sp} eats`); assert.ok(wet / ate > 0.7, `${sp} in the water: ${wet} of ${ate}`); assert.ok(a.health > 90);
  }
});
test("big land animals cool off in the shallows on a hot day, their herd with them; small ones stay out, and nobody goes in the cold or the deep", () => {
  const spend = (sp, day, n = 3) => {
    const p = shorePark(14, 6), { w, s, e } = p; s.day = day; for (let k = 0; k < n; k++) w.spawn(sp, e.id); let wet = 0, all = 0, together = 0;
    for (let k = 0; k < 540; k++) {
      w.advance(4); for (const a of s.animals) { Object.assign(a.need, { hunger: 10, enrich: 10 }); all++; const l = p.level(a); assert.notEqual(l, W_DEEP, sp); if (l) wet++; }
      if (s.animals.filter(a => a.act === "wade" && !a.path.length).length > 1) together++;
    }
    return { wet: wet / all, together };
  };
  const day = name => { let d = 1; while (seasonOn(d).name !== name) d++; return d + 3; };   // well into it
  const hot = spend("mamm", day("Summer")), cold = spend("mamm", day("Winter")), small = spend("lyst", day("Summer"));
  assert.ok(hot.wet > 0.04 && hot.wet < 0.7, `${hot.wet}`); assert.ok(hot.together > 0); assert.equal(cold.wet, 0); assert.equal(small.wet, 0);
});
test("a big animal crosses the shallows to get to its food, but goes round if that's near enough; deep water stops it", () => {
  const go = (level, gap) => {
    const { w, s, e } = shorePark(0, 0); w.paint("water:" + level, line(28, 11, 31, gap ? 25 : 28)); w.spawn("mamm", e.id); const a = s.animals[0]; a.x = 18.5; a.y = 23.5;
    const way = wayTo(s, w.derived, a, [idx(s.grid, 42, 23)]); return way && way.some(i => s.grid.water[i]) ? "through" : way ? "round" : "no";
  };
  assert.equal(go("shallow", false), "through"); assert.equal(go("shallow", true), "round"); assert.equal(go("deep", false), "no");
});

// A Purussaurus loose from a pen with a pond in it; pond: one outside too.
function looseCroc(pond = true) {
  const { w, e: old, ex } = buildPark(), s = w.state, box = (x0, y0, x1, y1) => { const o = []; for (let y = y0; y <= y1; y++) o.push(...line(x0, y, x1, y)); return o; };
  s.sandbox = true;
  assert.equal(w.paint("fence:palisade", ring(ex - 34, 4, ex - 14, 20)), ""); assert.equal(w.paint("water:deep", box(ex - 32, 6, ex - 19, 10)), "");
  if (pond) assert.equal(w.paint("water:deep", box(ex + 3, 8, ex + 20, 18)), "");
  const e = s.exhibits.find(e => e.id !== old.id), a = w.spawn("puru", e.id);
  assert.equal(w.bulldoze(line(ex - 14, 10, ex - 14, 14)), ""); assert.ok(a.escaped, "it's loose");
  return { w, s, a, ex, wet: () => s.grid.water[Math.floor(a.y) * s.grid.w + Math.floor(a.x)] };
}
test("a loose one that lives in water hides in a pond outside its old pen, and a guard darts it from the bank", () => {
  const { w, s, a, ex, wet } = looseCroc();
  for (let k = 0; k < 300 && !isHiding(s, a); k++) w.advance(1);
  assert.ok(isHiding(s, a) && a.x > ex, "it's in the pond outside, not its own"); assert.equal(wet(), W_DEEP);
  w.hire("guard"); const guard = s.staff.at(-1); let darted = null;
  for (let k = 0; k < 600 && a.escaped; k++) { w.advance(1); if (guard.stage === "dart") darted = [guard.x, guard.y, a.x, a.y]; }
  assert.ok(a.crated, "caught"); assert.equal(wet(), 0, "its crate is on dry ground");
  const [x, y, ax, ay] = darted; assert.equal(s.grid.water[Math.floor(y) * s.grid.w + Math.floor(x)], 0, "the guard stayed on the bank"); assert.ok(Math.hypot(x - ax, y - ay) < 6);
});
test("a loose one hides in its old pen's pond if there's no other, and comes up when that's filled in", () => {
  const { w, s, a, ex } = looseCroc(false);
  for (let k = 0; k < 300 && !isHiding(s, a); k++) w.advance(1);
  assert.ok(isHiding(s, a) && a.x < ex - 14);
  s.grid.water.fill(0); w.advance(5);
  assert.ok(!isHiding(s, a) && a.escaped && a.act !== "refuge");
});

test("a semi-aquatic animal climbs a basking rock by its ramp and lies whole on top; one too big for it keeps off", () => {
  for (const rot of [0, 1]) {
    const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 11; s.clock = 540;
    const box = (x0, y0, x1, y1) => { const o = []; for (let y = y0; y <= y1; y++) o.push(...line(x0, y, x1, y)); return o; };
    assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), ""); assert.equal(w.paint("water:shallow", box(ex - 38, 4, ex - 28, 12)), "");
    const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); assert.equal(w.place("baskingslab", ex - 22, 12, rot), "");
    const b = s.buildings.at(-1), on = a => w.derived.slabs.has(idx(g, Math.floor(a.x), Math.floor(a.y)));
    assert.match(w.paint("water:shallow", [[b.x + 4, b.y + 1]]), /built there/);
    const a = w.spawn("ambu", e.id), big = w.spawn("puru", e.id); let basked = 0, steps = [];
    for (let k = 0; k < 240; k++) {
      s.clock = 540; for (const m of [a, big]) { for (const n in m.need) m.need[n] = 0; m.stress = 0; m.shore = {}; if (m.act !== "bask") m.t = 0; }
      const was = on(a), from = [a.x, a.y]; w.advance(0.5); if (on(a) && !was) steps.push(from);
      assert.ok(!on(big), "too big to go up");
      if (a.act === "bask" && !a.path.length && on(a)) { basked++; assert.equal(Math.floor(a.y), b.y + 1); const u = a.x - b.x, at = rot ? 9 - u : u; assert.ok(at >= 4 && at <= 6, "all of it on the top"); }
    }
    assert.ok(basked > 0, "it basked up there"); assert.ok(steps.every(([, y]) => y > b.y + 1.9), "it went up by the ramp");
  }
});

test("a small semi-aquatic animal climbs onto a floating log from the front; one too big and a sea tank don't get one", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35; s.clock = DAY_MIN / 2;
  assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), ""); const pool = []; for (let x = ex - 36; x <= ex - 14; x++) for (let y = 5; y <= 22; y++) pool.push([x, y]);
  const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); assert.equal(w.placeProblem("driftlog", ex - 30, 10), "Needs water.");
  assert.equal(w.paint("water:deep", pool), ""); assert.equal(w.place("driftlog", ex - 30, 10), ""); const b = s.buildings.at(-1);
  const small = ["eryo", "tikt", "ambu", "icht"].map(sp => w.spawn(sp, e.id)), big = w.spawn("puru", e.id), up = new Set(), on = a => w.derived.slabs.get(idx(g, Math.floor(a.x), Math.floor(a.y))) === b;
  for (let k = 0; k < 3000 && up.size < 4; k++) {
    s.clock = DAY_MIN / 2; for (const a of [...small, big]) { for (const n in a.need) a.need[n] = 0; a.shore = {}; a.health = 100; a.stress = 0; if (a.act !== "bask") a.t = Math.min(a.t, 2); }
    const was = small.map(a => [on(a), a.y]); w.advance(0.5);
    small.forEach((a, n) => { if (on(a) && !was[n][0]) assert.ok(was[n][1] > b.y + 1.9, "from the front"); if (on(a) && a.act === "bask" && !a.path.length) { up.add(a); const [l] = [a.x - 2]; assert.ok(l >= b.x + 1 && l + 4 <= b.x + 7, "all of it on the log"); } });
    assert.ok(!on(big));
  }
  assert.equal(up.size, 4); assert.equal(w.placeProblem("driftlog", ex - 30, 18), "");
  e.biome = Object.keys(BIOMES).find(k => BIOMES[k].sea); assert.equal(w.placeProblem("driftlog", ex - 30, 18), "Not in a tank.");
});
test("Platyhystrix, who never picks deep water on his own, still swims out to a floating log in a deep pond", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35;
  assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), ""); const pool = []; for (let x = ex - 36; x <= ex - 14; x++) for (let y = 5; y <= 22; y++) pool.push([x, y]);
  const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id);
  assert.equal(w.paint("water:deep", pool), ""); assert.equal(w.place("driftlog", ex - 30, 10), ""); const b = s.buildings.at(-1), a = w.spawn("plhy", e.id);
  a.x = ex - 10.5; a.y = 14.5; a.path = []; let up = false;
  for (let k = 0; k < 3000 && !up; k++) {
    s.clock = DAY_MIN / 2; for (const n in a.need) a.need[n] = 0; a.shore = {}; a.stress = 0; if (a.act !== "bask") a.t = Math.min(a.t, 2);
    w.advance(0.5); up = a.act === "bask" && !a.path.length && w.derived.slabs.get(idx(g, Math.floor(a.x), Math.floor(a.y))) === b;
  }
  assert.ok(up); assert.ok(a.x - 2 >= b.x + 1 && a.x + 2 <= b.x + 7, "all of him on the log");
});
test("a big plant eater wallows, one at a time, and comes out muddy; a hunter and one too long for it keep off", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35; s.clock = DAY_MIN / 2;
  assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), "");
  const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); assert.equal(w.place("wallow", ex - 28, 10), "");
  const b = s.buildings.at(-1), at = idx(g, b.x + 6, b.y + 2); assert.equal(w.buildingOn(at), b);
  assert.equal(w.placeProblem("ball", b.x + 5, b.y + 2), "Something is in the way."); assert.equal(w.paint("path", [[b.x + 5, b.y + 2]]), "Something is built there.");
  const herd = [w.spawn("mamm", e.id), w.spawn("mamm", e.id)], others = [w.spawn("trex", e.id), w.spawn("dipl", e.id)], muddy = new Set();
  for (let k = 0; k < 1500; k++) {
    s.clock = DAY_MIN / 2; for (const a of [...herd, ...others]) { for (const n in a.need) a.need[n] = 0; a.shore = {}; a.health = 100; a.stress = 0; if (a.act !== "wallow") a.t = Math.min(a.t, 2); }
    herd[0].need.enrich = herd[1].need.enrich = 60; w.advance(0.5);
    const down = herd.filter(a => a.act === "wallow" && !a.path.length); assert.ok(down.length < 2, "one at a time");
    for (const a of down) { assert.equal(Math.floor(a.y), b.y + 2); assert.ok(a.x - 3.5 >= b.x + 1.5 && a.x + 3.5 <= b.x + 10.5, "all of it in the mud"); }
    for (const a of herd) if (a.mud === 1) muddy.add(a);
    assert.ok(others.every(a => a.act !== "wallow" && !a.mud));
  }
  assert.ok(muddy.size > 0, "one came out muddy");
  const a = [...muddy][0]; Object.assign(a, { mud: 1, act: "idle", t: 100, path: [] }); w.advance(30); assert.ok(a.mud < 0.95 && a.mud > 0.3, "it wears off: " + a.mud);
  assert.equal(w.paint("water:shallow", line(ex - 38, 4, ex - 32, 6)), ""); Object.assign(a, { x: ex - 35.5, y: 5.5, act: "idle", t: 100, path: [] }); w.advance(0.5); assert.equal(a.mud, 0, "water washes it off at once");
  assert.equal(w.bulldoze([[b.x + 6, b.y + 2]]), ""); assert.ok(!s.buildings.includes(b));
});
test("a Scutosaurus wallows in the small wallow, never the big one; a Mammoth and a Dryosaurus keep out of the small one", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35;
  assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), "");
  const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id), scut = w.spawn("scut", e.id), others = [w.spawn("dryo", e.id), w.spawn("mamm", e.id)];
  const live = (n, done) => { for (let k = 0; k < n && !done(); k++) {
    s.clock = DAY_MIN / 2; for (const a of [scut, ...others]) { for (const n in a.need) a.need[n] = 0; a.need.enrich = 60; a.shore = {}; a.health = 100; a.stress = 0; if (a.act !== "wallow") a.t = Math.min(a.t, 2); }
    w.advance(0.5);
  } };
  assert.equal(w.place("wallow_small", ex - 24, 18), ""); const b = s.buildings.at(-1);
  live(1500, () => { assert.ok(others.every(a => a.act !== "wallow")); if (scut.act === "wallow" && !scut.path.length) assert.equal(Math.floor(scut.y), b.y + 1); return scut.mud === 1; });
  assert.equal(scut.mud, 1, "it came out muddy");
  assert.equal(w.bulldoze([[b.x + 4, b.y + 1]]), ""); [scut, ...others].forEach((a, n) => Object.assign(a, { x: ex - 34.5 + n * 9, y: 22.5, act: "idle", t: 0, path: [], mud: 0 }));
  assert.equal(w.place("wallow", ex - 28, 10), "");
  live(600, () => { assert.ok(scut.act !== "wallow"); return false; });
});
for (const [type, kinds] of Object.entries({ wallow_small: ["scut", "lyst", "arct", "mosc", "desm", "scel"], wallow: ["mglo", "daeo", "andr", "tric", "mast", "steg"], wallow_giant: ["dipl", "apat", "brac", "argt", "amar", "dche"] })) test(`who comes out of a ${type} muddy: ${kinds.join(", ")}`, () => {
  for (const sp of kinds) {
    const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35;
    assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), "");
    const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); assert.equal(w.place(type, type === "wallow_giant" ? ex - 32 : ex - 28, 10), "");
    const a = w.spawn(sp, e.id);
    for (let k = 0; k < 1500 && a.mud !== 1; k++) { s.clock = DAY_MIN / 2; for (const n in a.need) a.need[n] = 0; a.need.enrich = 60; a.shore = {}; a.health = 100; a.stress = 0; if (a.act !== "wallow") a.t = Math.min(a.t, 2); w.advance(0.5); }
    assert.equal(a.mud, 1, sp);
  }
});
test("an ape and a Chalicotherium don't wallow", () => { for (const sp of ["gpit", "chal"]) assert.equal(SPECIES[sp].wallows, false); });
test("a bask up on the rock eases boredom, less each time until it's had a rest from it", () => {
  const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 11; s.clock = 540;
  assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), "");
  const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); assert.equal(w.place("baskingslab", ex - 22, 12), "");
  const a = w.spawn("dime", e.id), eased = [];
  for (let k = 0; k < 2000 && eased.length < 3; k++) {
    s.clock = 540; for (const n in a.need) a.need[n] = 0; a.shore = {}; if (a.act !== "bask") a.t = 0;
    const up = a.act === "bask" && !a.path.length && w.derived.slabs.has(idx(g, Math.floor(a.x), Math.floor(a.y))); a.need.enrich = 40;
    if (up) { a.t = 0.1; w.advance(0.5); eased.push(40 - a.need.enrich); } else w.advance(0.5);
  }
  assert.ok(eased[0] > 15 && eased[1] > 5 && eased[1] < eased[0] && eased[2] < 1, eased.join(" "));
});
test("Dimetrodon, Inostrancevia and Smilodon bask on a rock, and never without one", () => {
  for (const sp of ["dime", "inos", "smil"]) for (const rock of [true, false]) {
    const { w, ex } = buildPark(), s = w.state, g = s.grid; s.sandbox = true; s.day = 35; s.clock = 540;
    assert.equal(w.paint("fence:concrete", ring(ex - 40, 2, ex - 6, 26)), ""); assert.equal(w.paint("water:shallow", line(ex - 38, 4, ex - 32, 6)), "");
    const e = s.exhibits.find(e => w.derived.exOf[idx(g, ex - 20, 14)] === e.id); if (rock) assert.equal(w.place("baskingslab", ex - 22, 12), "");
    const a = w.spawn(sp, e.id); let basked = false;
    for (let k = 0; k < 240; k++) {
      s.clock = 540; for (const n in a.need) a.need[n] = 0; a.shore = {}; if (a.act !== "bask") a.t = 0;
      w.advance(0.5); if (a.act === "bask") { assert.ok(rock, sp); basked ||= !a.path.length && w.derived.slabs.has(idx(g, Math.floor(a.x), Math.floor(a.y))); }
    }
    assert.equal(basked, rock, sp);
  }
});

// A park with a carousel, and riders ready beside it.
function ridePark(n = 8) {
  const { w, ex } = buildPark(), s = w.state; s.clock = minuteAt(12);
  assert.equal(w.paint("path", line(ex + 1, 45, ex + 1, 62)), ""); assert.equal(w.paint("path", line(ex + 1, 55, ex + 12, 55)), "");
  assert.equal(w.place("carousel", ex + 3, 52, 0), ""); const b = s.buildings.at(-1);
  const fresh = () => Array.from({ length: n }, (_, k) => ({ id: 10 + k, party: 0, kid: 1, seed: 10 + k, x: ex + 5.5 + k % 5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 10, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [1, s.exhibits[0].id], saw: [{ ex: 1, sp: "lyst", how: "happy" }], miss: [], until: 9999, at: 0, own: {} })), riders = fresh();
  s.guests = riders.slice(); s.nextId = Math.max(s.nextId, 100);
  return { w, s, b, riders, again: () => { s.clock = minuteAt(12); return s.guests = fresh(); }, until: (ok, most = 2000) => { for (let k = 0; k < most && !ok(); k++) w.advance(0.1); assert.ok(ok(), "never happened: " + ok); } };
}

test("a carousel breaks down halfway round: nobody pays, the line goes, and it stays shut till a mechanic mends it", () => {
  const { w, s, b, riders, again, until } = ridePark(), told = t => s.bell.filter(n => n.text === t).length;
  until(() => b.ride.on && b.line.length); b.ride.fail = 10; const money = s.money, turn = b.ride.turn;
  until(() => b.ride.broken); assert.equal(told("Dino Carousel broke down: no mechanic."), 1);
  assert.ok(b.ride.turn > turn && !b.ride.on && b.ride.cond < 100); assert.equal(w.buildingProblem(b), "Broken down.");
  w.advance(20); assert.deepEqual([b.line.length, b.desks.filter(Boolean).length, b.uses.today, s.money], [0, 0, 0, money], "all off, unpaid");
  assert.ok(riders.every(m => !m.own.rode)); assert.equal(riders.filter(m => m.fun < 10).length, 6, "those who were on it");
  assert.equal(s.jobs.find(j => j.kind === "service").pri, 3);
  w.advance(100); assert.ok(b.ride.broken && !b.uses.today && !b.line.length, "still shut");
  const back = deserialize(serialize(s)).buildings.find(x => x.id === b.id); assert.deepEqual(back.ride, b.ride);
  s.clock = minuteAt(10); w.hire("mechanic"); until(() => !b.ride.broken, 4000);
  assert.equal(b.ride.cond, 100); assert.equal(told("Dino Carousel is running again."), 1); assert.equal(w.buildingProblem(b), ""); assert.equal(s.staff[0].done.service, 1); assert.ok(!s.jobs.some(j => j.kind === "service"));
  again(); until(() => b.uses.today > 0);
});

test("a carousel's booth goes to the end guests come from, and from the side they walk round it", () => {
  for (const rot of [0, 1, 2, 3]) {
    const { w, s, b, riders } = ridePark(6), def = BUILDINGS.carousel; Object.assign(b, { rot }); assert.equal(bldTiles(s.grid, b.x, b.y, def, rot).length, 27, "same ground");
    const [x0, x1] = [1, 2].includes(rot) ? [0, 1.7] : [7.3, 9], foot = b.y + def.h - def.ride.booth[rot] / 16;
    assert.ok(Math.abs(midOf(b) - (x0 ? 56 : 88)) < 1);
    if (rot & 1) for (let k = 0; k < 6; k++) for (let t = 8; t >= 4; t -= 0.05) {
      const m = riders[k], y = b.y + 0.3 + k * 0.48, x = rot === 1 ? b.x - 0.4 : b.x + def.w + 0.4; b.desks = [0, 0, 0, 0, 0, 0]; b.desks[k] = m.id;
      Object.assign(m, { x, y, spot: [x, y], stage: "desk", plan: "use", shop: b.id, t, rode: false }); const at = rideOf(s, m);
      assert.ok(at && (at.on || !(at.x > b.x + x0 && at.x < b.x + x1 && at.y < foot)), `through the booth: ${rot} ${k} ${t}`);
    }
  }
});

test("a worn carousel is serviced between rides, with nobody on it, and one well kept hardly ever breaks", () => {
  const { w, s, b, again, until } = ridePark(14), crew = () => s.staff[0];
  b.ride.cond = 40; w.hire("mechanic"); until(() => crew().stage === "wait" || crew().stage === "work");
  until(() => {
    if (crew().stage === "work") assert.ok(b.ride.held && !b.ride.on && !b.desks.some(Boolean), "it's empty while they work");
    return b.ride.cond === 100;
  });
  w.advance(0.2); assert.equal(b.ride.held, false); again(); until(() => b.uses.today > 0);
  b.ride.cond = 100; assert.equal(breakChance(b), 0); b.ride.cond = 50; const worn = breakChance(b); b.ride.cond = 0; assert.ok(worn < 0.1 && breakChance(b) > worn * 3);
  const old = JSON.parse(serialize(s)); old.buildings.find(x => x.id === b.id).ride = { on: 0, wait: 0, turn: 2 };   // from before they wore out
  const r = deserialize(JSON.stringify(old)).buildings.find(x => x.id === b.id).ride; assert.deepEqual([r.cond, r.broken, r.turn], [100, false, 2]);
});

test("the carousel fills up or waits a little, takes everyone round together, and lets them all off", () => {
  const { w, ex } = buildPark(), s = w.state; s.clock = minuteAt(12);
  assert.equal(w.paint("path", line(ex + 1, 45, ex + 1, 62)), ""); assert.equal(w.paint("path", line(ex + 1, 55, ex + 12, 55)), "");
  assert.equal(w.place("carousel", ex + 3, 52, 0), ""); const b = s.buildings.at(-1), def = BUILDINGS.carousel, r = def.ride;
  const guest = (id, kid, party) => ({ id, party, kid, seed: id, x: ex + 5.5 + id % 5, y: 55.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 10, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [1, s.exhibits[0].id], saw: [{ ex: 1, sp: "lyst", how: "happy" }], miss: [], until: 9999, at: 0, own: {} });
  const riders = [10, 11, 12, 13, 14, 15, 16, 17].map(id => guest(id, 1 + id % 2, id - id % 2)), money = s.money; s.guests = riders.slice();
  let went = 0, most = 0, was = 0; const seats = new Set();
  for (let k = 0; k < 1500 && !riders.every(m => m.own.rode); k++) {
    const before = b.desks.slice(); w.advance(0.1); const on = riders.map(m => spotOf(s, m)).filter(at => at && at.on);
    if (b.ride.on && was) { assert.deepEqual(b.desks, before, "nobody gets on or off while it goes"); assert.equal(on.length, b.desks.filter(Boolean).length); }
    if (b.ride.on && !was) went++;
    for (const at of on) seats.add(at.seat);
    most = Math.max(most, on.length); was = b.ride.on;
  }
  assert.ok(riders.every(m => m.own.rode)); assert.equal(went, 2, "six, then the last two after a little wait"); assert.equal(most, def.lanes); assert.equal(seats.size, def.lanes);
  assert.ok(b.ride.turn > 2 && b.ride.turn < 2 * r.run / r.lap, `${b.ride.turn}`); assert.equal(s.money - money, 8 * (def.sale - def.cost)); assert.ok(riders.every(m => m.fun >= 10 + def.fun[0]));
  const uses = b.uses.today, turn = b.ride.turn; w.advance(40); assert.equal(b.uses.today, uses, "once a visit"); assert.equal(b.ride.turn, turn, "it stands still empty");
  // Taken down, or saved and loaded, with somebody on it.
  s.clock = minuteAt(12); for (const m of riders) Object.assign(m, { own: {}, plan: "", path: [], gate: null, spot: null, until: 9999, x: ex + 5.5 + m.id % 5, y: 55.5, hunger: 0, thirst: 0, bladder: 0, tired: 0 }); s.guests = riders.slice();
  for (let k = 0; k < 600 && !b.ride.on; k++) w.advance(0.1);
  assert.ok(b.ride.on); const back = deserialize(serialize(s)), b2 = back.buildings.find(x => x.id === b.id); assert.deepEqual(b2.ride, b.ride); assert.deepEqual(b2.desks, b.desks);
  assert.equal(w.bulldoze([[b.x, b.y]]), ""); w.advance(2); assert.ok(riders.every(m => spotOf(s, m) === null && m.shop !== b.id || m.plan !== "use"));
});

test("touch pool, playground and observation tower: guests go once, pay, and get what each one gives", () => {
  const { w, e, ex } = buildPark(), s = w.state;
  assert.equal(w.setBiome(e.id, "desert"), ""); w.spawn("dime", e.id);
  assert.equal(w.paint("path", line(ex + 1, 40, ex + 22, 40)), "");
  const at = { touchpool: [ex - 5, 46], playground: [ex - 6, 53], tower: [ex + 18, 37] };   // two turned to front the entrance path; the tower far off to the east
  for (const [type, [x, y]] of Object.entries(at)) assert.equal(w.place(type, x, y, type === "tower" ? 0 : 3), "", type);
  const b = type => s.buildings.find(q => q.type === type);
  assert.equal(inSight(s, w.derived, b("tower")).length, 0, "too far to see the pen");
  s.clock = minuteAt(9);
  s.ticket = 999;   // nobody new comes in
  const guest = (k, kid) => ({ id: 8000 + k, party: 8000 + k - k % 2, kid, seed: k * 77, x: ex + 0.5, y: 45.5, face: 1, fx: 0, fy: 0, path: [], plan: "", t: 0, fun: 0, hunger: 0, bladder: 0, tired: 60, litter: 0, gift: false, seen: [e.id], saw: [{ ex: e.id, sp: "dime", how: "happy" }], miss: [], until: 9999, at: 0 });
  s.guests = Array.from({ length: 12 }, (_, k) => guest(k, k % 2));
  w.advance(240);
  assert.ok(b("touchpool").uses.today >= 6, "every kid touches: " + b("touchpool").uses.today);
  assert.equal(b("touchpool").till.today, b("touchpool").uses.today * 4);
  assert.equal(b("playground").uses.today, 6, "kids only, once each");
  assert.equal(b("playground").till.today, 0, "free");
  assert.ok(b("tower").uses.today >= 6, "up the tower: " + b("tower").uses.today);
});

test("the touch pool, playground and dig turn: each way has its own picture and places, guests use it from its front, and nobody walks through the pool", () => {
  for (const type of ["touchpool", "playground", "dig"]) for (const rot of [0, 1, 2, 3]) {
    const { w, ex } = buildPark(), s = w.state, def = BUILDINGS[type], x = ex + 6, y = 48, along = [line(x, y + def.h, x + def.w - 1, y + def.h), line(x - 1, y, x - 1, y + def.h - 1), line(x, y - 1, x + def.w - 1, y - 1), line(x + def.w, y, x + def.w, y + def.h - 1)][rot];
    assert.equal(w.place(type, x, y, (rot + 3) % 4), ""); const b = s.buildings.at(-1); w.paint("path", along); assert.equal(w.buildingProblem(b), "No path at the front.");
    assert.equal(w.rotateBuilding(b.id), ""); assert.equal(b.rot, rot); assert.equal(w.frontProblem(type, x, y, rot), "");
    const now = posed(def, rot), places = d => d.spots || d.pits; assert.equal(places(now).length, def.lanes);
    for (const other of [0, 1, 2, 3]) if (other !== rot) assert.notDeepEqual(places(now), places(posed(def, other)));
    s.clock = minuteAt(12); s.ticket = 999; const [px, py] = along[2];
    s.guests = Array.from({ length: 6 }, (_, k) => ({ id: 8000 + k, party: 0, kid: 1, seed: k * 77, x: px + 0.5, y: py + 0.5, face: 1, fx: 0, fy: 0, path: [], plan: "use", use: def.serves, shop: b.id, buys: true, stage: "go", waited: 0, spot: null, t: 0, fun: 0, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, own: {} }));
    const mine = new Set(s.guests.map(m => m.id)); let wet = 0;
    for (let k = 0; k < 400; k++) { w.advance(0.1); if (def.round) for (const m of s.guests) if (mine.has(m.id)) { const at = spotOf(s, m); if (at && Math.hypot((at.x - b.x - def.w / 2) * 16 / def.round[0], (at.y - b.y - def.h + def.round[1] / 16) * 16 / def.round[1]) < 0.98) wet++; } }
    assert.equal(b.uses.today, 6, `${type} turned ${rot}`); assert.equal(wet, 0, "in the pool, turned " + rot);
  }
});

test("a Forage Box turns: end-on it stands on one column, animals use it, and one from an older save stays where it was", () => {
  const { w, e, ex } = buildPark(), s = w.state, g = s.grid; w.setBiome(e.id, "desert");
  assert.equal(w.place("forage", ex - 13, 31), ""); const b = s.buildings.at(-1), under = () => [...g.bld].flatMap((n, i) => n === b.id ? [[i % g.w, (i / g.w) | 0]] : []);
  assert.equal(under().length, 5); assert.equal(new Set(under().map(p => p[1])).size, 1);
  s.version = 30; b.rot = 1; const old = new World(deserialize(serialize(s))).state.buildings.find(o => o.id === b.id); assert.equal(old.rot, 0); assert.equal(old.x, b.x);
  b.rot = 0; s.version = SAVE_VERSION; assert.equal(w.rotateBuilding(b.id), ""); assert.equal(under().length, 5); assert.equal(new Set(under().map(p => p[0])).size, 1);
  const a = w.spawn("lyst", e.id); Object.assign(a.need, { hunger: 0, thirst: 0, rest: 0, enrich: 90 }); w.advance(120); assert.ok(a.need.enrich < 60, "rooted about in it: " + a.need.enrich);
});

test("a Carcass Hang turns: end-on, meat eaters go to the middle of it, where the meat is", () => {
  const { w, e, ex } = buildPark("concrete"), s = w.state; w.setBiome(e.id, "desert");
  assert.equal(w.place("carcass", ex - 12, 33, 1), ""); const b = s.buildings.at(-1), a = w.spawn("dime", e.id); let went = 0;
  for (let k = 0; k < 300; k++) { Object.assign(a.need, { hunger: 0, thirst: 0, rest: 0, enrich: 60 }); w.advance(1); if (a.act === "play" && !a.path.length) { went++; assert.ok(Math.abs(a.y - b.y - 2.5) <= 1.1, "at the meat: " + (a.y - b.y)); } }
  assert.ok(went && b.left < BUILDINGS.carcass.hangs.n, "ate off it");
});

test("water filters turn: end-on beside a tank they take a narrow strip and clean it just the same, and old ones face front", () => {
  const { w, e, ex } = tank(), s = w.state, y = 28;
  for (const type of ["filter", "sandfilter", "pumphouse"]) {
    const { w: W, h: H } = BUILDINGS[type], x = ex - 1; assert.ok(turns(BUILDINGS[type]), type);
    for (const rot of [1, 3]) {
      assert.equal(w.place(type, x, y, rot), "", type + rot); const b = s.buildings.at(-1);
      assert.deepEqual(bldSize(BUILDINGS[type], b.rot), [H, W]); assert.equal(filterPen(s, w.derived, b), e.id); assert.equal(filterWall(s, w.derived, b).row, W - 1);
      assert.equal(waterLoad(s, w.derived, e).cleans, BUILDINGS[type].cleans); w.bulldoze([[x, y]]);
    }
  }
  assert.equal(w.place("sandfilter", ex - 1, y, 1), ""); const b = s.buildings.at(-1); s.version = 31;
  const old = new World(deserialize(serialize(s))).state.buildings.find(o => o.id === b.id); assert.equal(old.rot, 0);
});

// ---- tanks fill themselves ----
const waterOf = (w, e) => [...new Set(w.derived.ex.get(e.id).tiles.map(i => w.state.grid.water[i]))];
const rich = () => { const w = newPark(5); researchAll(w); w.state.money = 1e6; return w; };

test("a pen closed with tank walls is a sea exhibit full of deep water, for the price of the walls", () => {
  for (const kind of ["aquarium", "lagoon"]) {
    const w = rich(), walls = ring(20, 20, 31, 29).reverse(), had = w.state.money;
    assert.equal(w.paint("fence:" + kind, walls.slice(1)), ""); assert.ok(!w.state.exhibits.length && !w.state.grid.water.some(Boolean), "nothing till it's closed");
    assert.equal(w.paint("fence:" + kind, walls.slice(0, 1)), "");
    const [e] = w.state.exhibits; assert.equal(e.biome, "sea"); assert.deepEqual(waterOf(w, e), [W_DEEP]);
    assert.equal(had - w.state.money, walls.length * FENCES[kind].price); assert.equal(w.bulldozePlan([[25, 25]]).refund, 0, "nothing back for water nobody paid for");
  }
});

test("only tank walls make a tank by themselves, and not round a land animal, a shop's building or a pen with a biome", () => {
  const w = rich(), walls = ring(20, 20, 31, 29).reverse();   // the last bit of wall isn't a corner: those don't close anything
  assert.equal(w.paint("fence:lagoon", walls.slice(1)), ""); assert.equal(w.paint("fence:stone", walls.slice(0, 1)), ""); assert.equal(w.state.exhibits[0].biome, "none");
  const e = w.state.exhibits[0]; w.spawn("dime", e.id); assert.equal(w.paint("fence:lagoon", walls.slice(0, 1)), ""); assert.equal(e.biome, "none"); assert.ok(!w.state.grid.water.some(Boolean));
  const v = rich(); assert.equal(v.place("shed", 23, 23), ""); assert.equal(v.paint("fence:lagoon", walls), ""); assert.equal(v.state.exhibits[0].biome, "none");
  const u = rich(); assert.equal(u.paint("fence:stone", walls), ""); u.setBiome(u.state.exhibits[0].id, "desert"); assert.equal(u.paint("fence:lagoon", walls), ""); assert.equal(u.state.exhibits[0].biome, "desert"); assert.ok(!u.state.grid.water.some(Boolean));
});

test("picking Sea fills a pen, under its buildings too, and picking another biome drains it", () => {
  const w = rich(), g = w.state.grid; assert.equal(w.paint("fence:stone", ring(20, 20, 31, 29)), "");
  const [e] = w.state.exhibits; assert.equal(w.place("feeder", 24, 24), ""); assert.equal(w.decorate("stone", 28, 26), "");
  assert.equal(w.hire("keeper"), ""); const k = w.state.staff[0]; k.x = 25.5; k.y = 27.5;
  assert.equal(w.setBiome(e.id, "sea"), ""); assert.deepEqual(waterOf(w, e), [W_DEEP]); assert.equal(placedDecor(g, idx(g, 28, 26)), null);
  assert.ok(walkable(g, idx(g, Math.floor(k.x), Math.floor(k.y)), "staff"), "whoever was in there is out on dry land");
  assert.equal(w.bulldoze([[24, 24]]), ""); assert.deepEqual(waterOf(w, e), [W_DEEP], "no hole where the feeder was");
  assert.equal(w.setBiome(e.id, "grassland"), ""); assert.deepEqual(waterOf(w, e), [0]);
});

test("a tank keeps what's painted in it, through a hole in its wall and a reload, and fills ground it takes in", () => {
  const w = rich(), g = w.state.grid, at = (x, y) => g.water[idx(g, x, y)]; assert.equal(w.paint("fence:aquarium", ring(20, 20, 31, 29)), "");
  assert.equal(w.paint("water:none", line(21, 28, 30, 28)), ""); assert.equal(w.paint("water:shallow", line(21, 27, 30, 27)), "");
  const same = () => assert.deepEqual([at(25, 28), at(25, 27), at(25, 25)], [0, W_SHALLOW, W_DEEP]);
  assert.equal(w.bulldoze([[31, 25]]), ""); assert.equal(w.paint("fence:aquarium", [[31, 25]]), ""); same();
  const back = new World(deserialize(serialize(w.state))).state.grid; assert.deepEqual([...back.water], [...g.water]);
  assert.equal(w.paint("fence:aquarium", ring(31, 20, 37, 29).filter(([x]) => x > 31)), ""); assert.equal(w.bulldoze(line(31, 21, 31, 28)), "");
  assert.equal(w.state.exhibits.length, 1); same(); assert.deepEqual([at(31, 25), at(34, 25), at(36, 28)], [W_DEEP, W_DEEP, W_DEEP], "where the wall was, and the ground behind it");
});

test("a Bulldoze box over the wall between two tanks makes them one and leaves the water; one over water alone still makes a beach", () => {
  const w = rich(), s = w.state, g = s.grid, at = (x, y) => g.water[idx(g, x, y)]; assert.equal(w.paint("fence:aquarium", ring(20, 20, 31, 29)), "");
  assert.equal(w.paint("fence:aquarium", ring(31, 18, 44, 32).filter(([x, y]) => x > 31 || y < 20 || y > 29)), ""); assert.equal(s.exhibits.length, 2);
  for (const e of s.exhibits) assert.equal(e.biome, "sea"); const fish = s.exhibits.map(e => w.spawn("saca", e.id));
  const box = line(29, 21, 36, 28), plan = w.bulldozePlan(box); assert.deepEqual([plan.clear.length, plan.water.length, plan.ask], [8, 0, ""]);
  assert.equal(w.bulldoze(box), ""); assert.equal(s.exhibits.length, 1); assert.deepEqual(waterOf(w, s.exhibits[0]), [W_DEEP]); assert.ok(fish.every(a => !a.crated && a.ex === s.exhibits[0].id));
  assert.equal(w.bulldoze(line(22, 27, 24, 28)), ""); assert.deepEqual([at(22, 27), at(24, 28), at(25, 27)], [0, 0, W_DEEP]);
});

test("a hole in a tank empties it at once and crates its animals; the wall back fills it again, as it was", () => {
  const w = rich(), g = w.state.grid, s = w.state, at = (x, y) => g.water[idx(g, x, y)]; assert.equal(w.paint("fence:aquarium", ring(20, 20, 31, 29)), "");
  const e = s.exhibits[0]; w.rename(e.id, "Reef"); s.science.waters.lime = true; assert.equal(w.setSea(e.id, "lime"), ""); e.water.murk = 60;
  assert.equal(w.paint("water:none", line(21, 28, 24, 28)), ""); assert.equal(w.paint("water:shallow", line(21, 27, 24, 27)), "");
  assert.equal(w.decorate("kelp", 30, 25), ""); assert.equal(w.place("clam", 26, 23), ""); for (let k = 0; k < 6; k++) w.spawn("saca", e.id);
  assert.equal(w.bulldozePlan([[31, 25]]).ask, "Drain Reef?"); const bells = s.bell.length; assert.equal(w.bulldoze([[31, 25]]), "");
  const empty = v => { assert.ok(!v.exhibits.length && !v.grid.water.some(Boolean), "not a drop"); assert.ok(v.animals.every(a => a.crated && !a.escaped)); assert.equal(placedDecor(v.grid, idx(g, 30, 25)).type, "kelp"); };
  empty(s); assert.equal(s.bell.length, bells + 1); assert.equal(s.bell[0].text, "Reef is empty. 6 animals are in crates.");
  assert.equal(new Set(s.animals.map(a => idx(g, Math.floor(a.x), Math.floor(a.y)))).size, 6, "a tile each");
  w.advance(120); const back = new World(deserialize(serialize(s))); empty(back.state);
  for (const v of [w, back]) {
    assert.equal(v.paint("fence:aquarium", [[31, 25]]), ""); const g = v.state.grid, f = v.state.exhibits[0], at = (x, y) => g.water[idx(g, x, y)];
    assert.deepEqual([f.id, f.name, f.biome, f.water.sea, f.water.murk, f.dry], [e.id, "Reef", "sea", "lime", 0, undefined]);
    assert.deepEqual([at(22, 28), at(22, 27), at(26, 23), at(30, 25), at(28, 28)], [0, W_SHALLOW, W_DEEP, W_DEEP, W_DEEP]); assert.equal(placedDecor(g, idx(g, 30, 25)).type, "kelp");
    assert.ok(v.state.animals.every(a => a.crated && a.ex === f.id)); const a = v.state.animals.find(a => at(Math.floor(a.x), Math.floor(a.y)));
    if (a) assert.equal(v.uncrate(a.id), "", "let out where it sits");
  }
});

test("a tank closed with a wall that doesn't hold water stays dry", () => {
  const w = rich(); assert.equal(w.paint("fence:aquarium", ring(20, 20, 31, 29)), ""); w.decorate("kelp", 25, 25); w.bulldoze([[31, 25]]); assert.equal(w.paint("fence:stone", [[31, 25]]), "");
  assert.equal(w.state.exhibits[0].biome, "none"); assert.ok(!w.state.grid.water.some(Boolean) && !placedDecor(w.state.grid, idx(w.state.grid, 25, 25)));
});

test("a tank opened into a land pen empties, whichever is bigger, and nobody there gets wet; the wall back makes two again", () => {
  for (const far of [27, 60]) {
    const w = rich(), s = w.state, g = s.grid; assert.equal(w.paint("fence:lagoon", ring(20, 20, 34, 31)), ""); const tank = s.exhibits[0];
    assert.equal(w.paint("fence:concrete", ring(34, 20, 34 + far - 20, 31).filter(([x]) => x > 34)), ""); const pen = s.exhibits.find(e => e !== tank);
    assert.equal(w.setBiome(pen.id, "desert"), ""); const land = w.spawn("dime", pen.id), fish = w.spawn("anom", tank.id);
    assert.equal(w.bulldozePlan([[34, 25]]).ask, `Drain ${tank.name}?`); assert.equal(w.bulldoze([[34, 25]]), "");
    w.advance(180);
    assert.deepEqual(s.exhibits.map(e => [e.id, e.biome]), [[pen.id, "desert"]]); assert.ok(!g.water.some(Boolean)); assert.ok(fish.crated && !fish.escaped && !land.crated && !land.escaped && land.ex === pen.id);
    land.x = 36.5; land.y = 25.5; land.path = [];
    assert.equal(w.paint("fence:lagoon", [[34, 25]]), ""); assert.equal(s.exhibits.length, 2); assert.deepEqual(waterOf(w, tank), [W_DEEP]); assert.deepEqual(waterOf(w, pen), [0]); assert.equal(land.ex, pen.id);
  }
});

test("sea animals never go for their walls: a tank that's wrong for them makes them ill", () => {
  const w = rich(), s = w.state, g = s.grid; assert.equal(w.paint("fence:aquarium", ring(20, 20, 41, 33)), ""); const a = w.spawn("mosa", s.exhibits[0].id), acts = new Set(); let least = 100;
  for (let k = 0; k < 24 * 8 && s.animals.length; k++) { a.need.hunger = 0; a.need.enrich = 95; w.advance(30); acts.add(a.act); least = Math.min(least, a.health); }
  assert.ok(!acts.has("test") && !acts.has("maul") && !a.escaped && !a.crated); assert.ok(least < 60, "ill: " + least); assert.ok(g.water.some(Boolean)); assert.deepEqual(s.testing, {});
});

test("the ladder opens with the Aquarium Wall; aquarists, the filter and the Lagoon Wall are each researched after the Aquarium Wall, for 200 points in all", () => {
  const w = newPark(11), s = w.state; s.money = 1e6; s.science.done = ["fence:glass"]; s.science.points = 200;
  for (const why of [w.paint("fence:lagoon", [[5, 30]]), w.paint("ladder", [[5, 30]]), w.placeProblem("filter", 20, 20)]) assert.equal(why, "Not researched yet.");
  const parts = ["aquarists", "water:filter", "fence:lagoon"]; assert.notEqual(w.hire("aquarist"), ""); for (const id of parts) assert.match(w.research(id), /Needs Aquarium Wall/);
  assert.equal(w.research("fence:aquarium"), ""); assert.notEqual(w.hire("aquarist"), ""); assert.equal(w.paint("ladder", [[5, 30]]), "Ladders go on tank walls."); assert.equal(w.placeProblem("filter", 24, 18), "Not researched yet.");
  for (const id of parts) assert.equal(w.research(id), ""); assert.equal(s.science.points, 0); assert.equal(w.hire("aquarist"), "");
  assert.equal(w.paint("fence:lagoon", ring(20, 20, 31, 29)), ""); assert.equal(w.place("filter", 24, 18), "");
  assert.equal(w.paint("fence:palisade", [[5, 30]]), ""); assert.equal(w.paint("ladder", [[5, 30]]), "Ladders go on tank walls."); assert.equal(w.paint("ladder", [[6, 30]]), "Ladders go on tank walls.");
  s.science.done.push("gear:chute"); for (const t of ["gate", "chute"]) assert.equal(w.paint(t, [[31, 25]]), "Not on a tank wall.");
  assert.equal(w.paint("ladder", [[31, 25]]), ""); assert.equal(w.derived.ex.get(s.exhibits[0].id).gates.length, 1); const had = s.money; assert.equal(w.bulldoze([[31, 25]]), ""); assert.ok(s.money > had); assert.equal(s.grid.struct[idx(s.grid, 31, 25)], S_FENCE, "the wall stays");
});

test("an aquarist keeps to tanks: up the ladder, not across a lake or into another tank", () => {
  const { w, e, ex } = tank(), s = w.state, g = s.grid; w.paint("water:deep", line(ex + 4, 30, ex + 12, 38)); assert.equal(w.paint("fence:aquarium", ring(ex + 14, 28, ex + 24, 38)), ""); assert.equal(w.paint("ladder", [[ex + 14, 33]]), "");
  w.spawn("saca", e.id); let inside = 0;
  for (let m = 0; m < DAY_MIN * 2; m++) { w.advance(1); const k = s.staff[0], i = idx(g, Math.floor(k.x), Math.floor(k.y)); if (g.water[i]) { inside++; assert.equal(w.derived.exOf[i], e.id); } }
  assert.ok(inside > 0); assert.equal(s.staff.length, 1);
});

test("an aquarist does a filter's work by hand, and it takes them all day", () => {
  const murk = (role, filters = 0) => {
    const { w, e, ex, top } = tank(), s = w.state; s.staff = []; if (role) assert.equal(aquarist(w), ""); for (let k = 0; k < filters; k++) assert.equal(w.place("filter", ex - 16 + k * 3, top - 2), "");
    const a = w.spawn("dunk", e.id); let busy = 0; e.water.murk = 40;
    for (let m = 0; m < DAY_MIN * 4; m += 5) { w.advance(5); Object.assign(a.need, { hunger: 10, enrich: 10 }); a.stress = 0; const j = s.staff[0] && s.jobs.find(j => j.id === s.staff[0].job); if (j && j.kind === "clean") busy++; }
    return { murk: e.water.murk, busy: busy / (DAY_MIN * 4 / 5) };
  };
  const none = murk(""), hand = murk("aquarist"), one = murk("aquarist", 2);
  assert.ok(none.murk > 70, "nobody: " + none.murk); assert.ok(hand.murk < none.murk - 25, "by hand: " + hand.murk); assert.ok(hand.busy > 0.5, "busy: " + hand.busy); assert.ok(one.murk < 5 && one.busy < 0.1, "filters: " + JSON.stringify(one));
});

test("one aquarist only just keeps a medium tank fed and clean by hand, and a big one is too much", () => {
  const run = n => {
    const { w, e } = tank(), s = w.state, p = s.staff[0]; p.traits = []; p.xp = 0; for (let k = 0; k < n; k++) w.spawn("mosa", e.id);
    let busy = 0, all = 0, most = 0; e.water.murk = 25;
    for (let m = 0; m < DAY_MIN * 6; m += 2) {
      w.advance(2); for (const a of s.animals) { a.stress = Math.min(a.stress, 30); a.need.enrich = 30; }
      if (m > DAY_MIN) { all++; if (p.job) busy++; most = Math.max(most, e.water.murk); }
    }
    return { most, busy: busy / all, hungry: Math.max(...s.animals.map(a => a.need.hunger)) };
  };
  const one = run(1), two = run(2);
  assert.ok(one.most < 50 && one.hungry < 60 && one.busy > 0.8, "medium: " + JSON.stringify(one)); assert.ok(two.most > 60, "big: " + JSON.stringify(two));
});

test("a stressed dangerous sea animal goes for an aquarist in its water, never a calm or a harmless one, and nobody outside", () => {
  const run = (sp, stress) => {
    let hunts = 0, dead = 0, out = 0;
    for (let k = 0; k < 4; k++) {
      const { w, e } = tank(), s = w.state, g = s.grid; s.seed += k * 977; const a = w.spawn(sp, e.id); e.water.murk = 60;
      for (let m = 0; m < DAY_MIN && s.staff.length; m++) { Object.assign(a.need, { hunger: 40, enrich: 40 }); a.stress = stress; a.health = 100; w.advance(1); if (a.act === "hunt") { hunts++; const m = s.staff[0]; if (m && !g.water[idx(g, Math.floor(m.x), Math.floor(m.y))] && !w.derived.exOf[idx(g, Math.floor(m.x), Math.floor(m.y))]) out++; } }
      if (!s.staff.length) dead++; assert.ok(!a.escaped && s.animals.length === 1);
    }
    return { hunts, dead, out };
  };
  const mad = run("dunk", 85); assert.ok(mad.hunts > 0, JSON.stringify(mad)); assert.ok(mad.out <= mad.hunts / 4, "lets go once they're out: " + JSON.stringify(mad));
  assert.equal(run("dunk", 20).hunts, 0); assert.equal(run("saca", 85).hunts, 0);
});

// A tank with a dive about to start and guests round it: one party at the glass, one walking by, one that's had a show here, one far off.
// skip: ids to pass over first, for a Dunkleosteus with another character.
function divePark(stress, skip = 0) {
  const { w, e, ex } = tank(), s = w.state, g = s.grid; s.nextId += skip; const a = w.spawn("dunk", e.id); e.water.murk = 0; s.clock = 400;
  const guest = (id, x, y, more = {}) => ({ id, seed: id, x: x + 0.5, y: y + 0.5, face: 1, fx: 0, fy: 0, path: [], plan: "watch", at: e.id, t: 2, fun: 30, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, gift: false, seen: [], saw: [], miss: [], until: 700, ...more });
  const walk = { plan: "stroll", at: 0, seen: [e.id], path: [40 * g.w + ex, 40 * g.w + ex + 1] };
  s.guests = [guest(9001, ex - 9, 40, { look: [0, -1] }), guest(9002, ex - 1, 40, walk), guest(9003, ex - 1, 40, { ...walk, path: [...walk.path], shows: [e.id] }), guest(9004, ex, g.h - 5, { ...walk, path: [(g.h - 6) * g.w + ex] })];
  const tend = () => { e.food = {}; e.water.murk = 0; Object.assign(a.need, { hunger: 40, enrich: 40 }); a.stress = stress; a.health = 100; for (const m of s.guests) Object.assign(m, { hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0 }); };
  const dive = stop => { for (let k = 0; k < 4000 && !stop(); k++) { tend(); w.advance(0.25); } };
  return { w, e, s, a, dive, diver: s.staff[0], glass: () => s.guests.filter(m => m.plan === "watch" && m.at === e.id && !m.path.length) };
}

test("a feeding dive is a show: those at the glass stay, those near come over even if they've seen the tank, and it's worth something once", () => {
  const { w, s, dive, diver } = divePark(5), [here, near, had, far] = s.guests, hold = () => { if (!diver.show) here.t = 2; };
  dive(() => { hold(); near.t = 5; if (!diver.show) { near.path = [near.path[0] || 0]; near.x = Math.floor(near.x) + 0.5; for (const m of [near, had, far]) m.path = [Math.floor(m.y) * s.grid.w + Math.floor(m.x)]; } return diver.show; });
  assert.equal(diver.show.wet, false, "called over from the ladder"); assert.equal(near.plan, "watch"); assert.notEqual(had.plan, "watch"); assert.notEqual(far.at, here.at);
  dive(() => diver.show.wet); assert.equal(here.wow.how, "heart"); assert.equal(here.plan, "watch");
  const was = near.fun; dive(() => !diver.show);
  assert.ok(here.shows.length === 1 && near.shows.length === 1 && near.fun > was, "the one who came back got the show"); assert.equal(near.saw.length, 0, "but not the tank all over again");
  assert.equal(deserialize(serialize(s)).guests.find(m => m.id === here.id).shows.length, 1);
});

test("the Megalodon eats a diver in a scene of its own: out in the open, never let go, and as long as the picture", () => {
  const S = SPECIES.otod.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(chompLasts * 2, S.mins); near(chompGone * 2, S.down); near(chompSteps[0] * 2, S.steps[0][0]); near(chompSteps[1] * 2, S.steps[0][1]);
  for (const way of [1, -1]) {
    const { w, e, ex } = tank(), s = w.state, m = s.staff[0], a = w.spawn("otod", e.id); s.guests = []; s.clock = 400; a.stress = 90;
    Object.assign(m, { x: ex - 9.5, y: 36.5, path: [], fx: 0, fy: 0 }); Object.assign(a, { x: m.x - way * 4, y: 36.5, act: "hunt", path: [], hunt: { who: m.id, run: true, wind: 10, look: 0 } });
    w.advance(0.02); const c = s.scraps[0]; assert.ok(c && c.kind === "snatch" && c.leap && m.caught === a.id && a.face === way);
    for (let k = 0; k < 400 && c.stage === "strike"; k++) w.advance(0.02);
    assert.equal(c.stage, "snatch"); assert.ok(Math.abs((m.x - a.x) * way - S.reach) < 0.01 && Math.abs(a.y - m.y - S.under) < 0.01); assert.ok(a.y + S.open < 39, "clear of the front rail");
    const from = c.x; for (let k = 0; k < 800 && !c.victim; k++) { a.stress = 90; w.advance(0.02); }
    assert.equal(c.victim.id, m.id); assert.ok(!s.staff.length && s.books.today.killed === 1 && a.act === "snatch"); near((a.x - from) * way, c.leap); assert.ok(a.stress < 90);
    for (let k = 0; k < 800 && a.act === "snatch"; k++) w.advance(0.02);
    assert.ok(!s.scraps.length && a.act !== "snatch"); assert.equal(w.derived.exOf[Math.floor(a.y) * s.grid.w + Math.floor(a.x)], e.id);
  }
  // Darted before the last gulp: they're spat out.
  const { w, e, ex } = tank(), s = w.state, m = s.staff[0], a = w.spawn("otod", e.id); s.guests = [];
  Object.assign(m, { x: ex - 9.5, y: 33.5, path: [] }); Object.assign(a, { x: m.x - 4, y: 33.5, act: "hunt", path: [], stress: 90, hunt: { who: m.id, run: true, wind: 10, look: 0 } });
  w.advance(0.02); assert.equal(a.act, "snatch"); a.act = "idle"; w.advance(0.02); assert.ok(!m.caught && !m.backs && !s.scraps.length && s.staff.includes(m));
});

test("the Mosasaurus thrashes and eats a diver in a scene of its own, and swims off while the air tank it spat out sinks", () => {
  const S = SPECIES.mosa.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(thrashLasts * 2, S.mins); near(thrashGone * 2, S.down); near(thrashAfter * 2, S.after);
  S.steps.forEach(([from, to, by], k) => { near(thrashSteps[k] * 2, from); near(thrashSteps[k + 1] * 2, to); near(by, k ? 1 - thrashPart : thrashPart); });
  for (const way of [1, -1]) {
    const { w, e, ex } = tank(), s = w.state, m = s.staff[0], a = w.spawn("mosa", e.id); s.guests = []; s.clock = 400; a.stress = 90;
    Object.assign(m, { x: ex - 9.5, y: 36.5, path: [], fx: 0, fy: 0 }); Object.assign(a, { x: m.x - way * 4, y: 36.5, act: "hunt", path: [], hunt: { who: m.id, run: true, wind: 10, look: 0 } });
    w.advance(0.02); const c = s.scraps[0]; assert.ok(c && c.kind === "snatch" && c.leap && m.caught === a.id && a.face === way);
    for (let k = 0; k < 400 && c.stage === "strike"; k++) w.advance(0.02);
    assert.equal(c.stage, "snatch"); assert.ok(Math.abs((m.x - a.x) * way - S.reach) < 0.01 && Math.abs(a.y - m.y - S.under) < 0.01);
    const from = c.x; for (let k = 0; k < 800 && !c.victim; k++) { a.stress = 90; w.advance(0.02); }
    assert.equal(c.victim.id, m.id); assert.ok(!s.staff.length && s.books.today.killed === 1 && a.act === "snatch"); near((a.x - from) * way, c.leap);
    for (let k = 0; k < 800 && c.stage === "snatch"; k++) w.advance(0.02);
    assert.ok(c.stage === "after" && s.scraps.includes(c) && a.act !== "snatch"); assert.equal(w.derived.exOf[Math.floor(a.y) * s.grid.w + Math.floor(a.x)], e.id);
    const back = new World(deserialize(serialize(s))); for (const p of [w, back]) { for (let k = 0; k < S.after * 50 + 5; k++) p.advance(0.02); assert.ok(!p.state.scraps.length); }
  }
});

test("the Dunkleosteus bites a diver across the middle in a scene of its own, as long as the picture", () => {
  const S = SPECIES.dunk.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(crunchLasts * 2, S.mins); near(crunchGone * 2, S.down);
  S.steps.forEach(([from, to, by], k) => { near(crunchParts[k][0] * 2, from); near(crunchParts[k][1] * 2, to); near(crunchParts[k][2], by); }); near(S.steps.reduce((n, s) => n + s[2], 0), 1);
  for (const way of [1, -1]) {
    const { w, e, ex } = tank(), s = w.state, m = s.staff[0], a = w.spawn("dunk", e.id); s.guests = []; s.clock = 400; a.stress = 90;
    Object.assign(m, { x: ex - 9.5, y: 36.5, path: [], fx: 0, fy: 0 }); Object.assign(a, { x: m.x - way * 3, y: 36.5, act: "hunt", path: [], hunt: { who: m.id, run: true, wind: 10, look: 0 } });
    w.advance(0.02); const c = s.scraps[0]; assert.ok(c && c.kind === "snatch" && c.leap && m.caught === a.id && a.face === way);
    for (let k = 0; k < 400 && c.stage === "strike"; k++) w.advance(0.02);
    assert.equal(c.stage, "snatch"); assert.ok(Math.abs((m.x - a.x) * way - S.reach) < 0.01 && Math.abs(a.y - m.y - S.under) < 0.01);
    const from = c.x; for (let k = 0; k < 800 && !c.victim; k++) { a.stress = 90; w.advance(0.02); }
    assert.equal(c.victim.id, m.id); assert.ok(!s.staff.length && s.books.today.killed === 1 && a.act === "snatch"); near((a.x - from) * way, c.leap);
    for (let k = 0; k < 800 && a.act === "snatch"; k++) w.advance(0.02);
    assert.ok(!s.scraps.length && a.act !== "snatch"); assert.equal(w.derived.exOf[Math.floor(a.y) * s.grid.w + Math.floor(a.x)], e.id);
  }
});

test("the Helicoprion hauls a diver in bite by bite in a scene of its own, as long as the picture", () => {
  const S = SPECIES.heli.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(hookLasts * 2, S.mins); near(hookGone * 2, S.down);
  S.steps.forEach(([from, to, by], k) => { near(hookParts[k][0] * 2, from); near(hookParts[k][1] * 2, to); near(hookParts[k][2], by); }); near(S.steps.reduce((n, s) => n + s[2], 0), 1);
  for (const way of [1, -1]) {
    const { w, e, ex } = tank(), s = w.state, m = s.staff[0], a = w.spawn("heli", e.id); s.guests = []; s.clock = 400; a.stress = 90;
    Object.assign(m, { x: ex - 9.5, y: 36.5, path: [], fx: 0, fy: 0 }); Object.assign(a, { x: m.x - way * 3, y: 36.5, act: "hunt", path: [], hunt: { who: m.id, run: true, wind: 10, look: 0 } });
    w.advance(0.02); const c = s.scraps[0]; assert.ok(c && c.kind === "snatch" && c.leap && m.caught === a.id && a.face === way);
    for (let k = 0; k < 400 && c.stage === "strike"; k++) w.advance(0.02);
    assert.equal(c.stage, "snatch"); assert.ok(Math.abs((m.x - a.x) * way - S.reach) < 0.01 && Math.abs(a.y - m.y - S.under) < 0.01);
    const from = c.x; for (let k = 0; k < 800 && !c.victim; k++) { a.stress = 90; w.advance(0.02); }
    assert.equal(c.victim.id, m.id); assert.ok(!s.staff.length && s.books.today.killed === 1 && a.act === "snatch"); near((a.x - from) * way, c.leap);
    for (let k = 0; k < 800 && a.act === "snatch"; k++) w.advance(0.02);
    assert.ok(!s.scraps.length && a.act !== "snatch"); assert.equal(w.derived.exOf[Math.floor(a.y) * s.grid.w + Math.floor(a.x)], e.id);
  }
});

test("the Rhizodus rolls with a diver in a scene of its own, as long as the picture, and only with a diver", () => {
  const S = SPECIES.rhiz.snatch, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`); near(rollLasts * 2, S.mins); near(rollGone * 2, S.down);
  S.steps.forEach(([from, to, by], k) => { near(rollParts[k][0] * 2, from); near(rollParts[k][1] * 2, to); near(rollParts[k][2], by); }); near(S.steps.reduce((n, s) => n + s[2], 0), 1);
  for (const role of ["aquarist", "keeper"]) for (const way of [1, -1]) {
    const { w, e, ex } = tank(), s = w.state, m = s.staff[0]; Object.assign(e.water, { sea: "fresh", was: "fresh" }); const a = w.spawn("rhiz", e.id); s.guests = []; s.clock = 400; a.stress = 90; m.role = role;
    Object.assign(m, { x: ex - 9.5, y: 33.5, path: [], fx: 0, fy: 0 }); Object.assign(a, { x: m.x - way * 4, y: 33.5, act: "hunt", path: [], hunt: { who: m.id, run: true, wind: 10, look: 0 } });
    w.advance(0.02); const c = s.scraps[0]; if (role === "keeper") { assert.equal(c.kind, "person"); continue; }
    assert.ok(c && c.kind === "snatch" && c.leap && m.caught === a.id && a.face === way);
    for (let k = 0; k < 400 && c.stage === "strike"; k++) w.advance(0.02);
    assert.equal(c.stage, "snatch"); assert.ok(Math.abs((m.x - a.x) * way - S.reach) < 0.01 && Math.abs(a.y - m.y - S.under) < 0.01);
    const from = c.x; for (let k = 0; k < 800 && !c.victim; k++) { a.stress = 90; w.advance(0.02); }
    assert.equal(c.victim.id, m.id); assert.ok(!s.staff.length && s.books.today.killed === 1 && a.act === "snatch"); near((a.x - from) * way, c.leap);
    for (let k = 0; k < 800 && a.act === "snatch"; k++) w.advance(0.02);
    assert.ok(!s.scraps.length && a.act !== "snatch"); assert.equal(w.derived.exOf[Math.floor(a.y) * s.grid.w + Math.floor(a.x)], e.id);
  }
});

test("fresh from a show, guests want a souvenir from a stand close by, and nobody minds if there's none", () => {
  const run = (at, bad) => {
    const { w, e, s, dive, diver } = divePark(5), here = s.guests[0], g = s.grid, ex = Math.floor(g.w / 2); here.gift = false; here.id = 9001; while (mix(here.id, 83) % 1000 >= SHOW.buy * 1000) here.id++;
    s.guests = [here]; here.until = 700; s.clock = 400;
    if (at === "near") assert.equal(w.place("plush", ex - 12, 41), "");
    if (at === "far") { w.paint("path", line(ex, g.h - 14, ex + 8, g.h - 14)); assert.equal(w.place("plush", ex + 3, g.h - 13), ""); }
    dive(() => { if (!diver.show) here.t = 2; return !!here.shows; }); assert.ok(here.buzz > 0);
    for (let k = 0; k < 400 && s.guests.includes(here); k++) { Object.assign(here, { hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0 }); w.advance(0.25); }
    assert.ok(!here.miss.includes("gift") && !here.miss.includes("line"), here.miss.join()); return !!(here.own && here.own.plush);
  };
  assert.equal(run("near"), true); assert.equal(run("far"), false, "it has to be close"); assert.equal(run(""), false);
});

test("a stressed animal draws the same crowd, circles the diver first, and nobody enjoys what comes next", () => {
  let out = 0, died = 0;
  for (let k = 0; k < 40 && !(out && died); k++) {
    const { w, s, a, dive, diver, glass } = divePark(90, k), here = s.guests[0]; s.seed += k * 977; Object.assign(diver, { traits: ["clumsy"], xp: 0 }); let circled = 0, ran = 0;
    dive(() => { if (!diver.show) here.t = 2; if (a.act === "hunt") { if (a.hunt.run) ran++; else if (a.hunt.circle > 0 && !ran) circled++; } return !s.staff.length || here.miss.includes("attack") || here.shows; });
    if (!s.staff.length) { died++; assert.ok(circled > 0); assert.ok(here.fright && review(s, here).about === "death"); w.advance(0.25); assert.ok(here.panic, "everyone at the glass runs"); }
    else if (here.miss.includes("attack")) { out++; assert.ok(circled > 0 && here.fun < 30 && !here.panic && !here.fright); assert.ok(s.guests.includes(here)); assert.equal(grumbleInfo("attack").text, "Saw a diver attacked."); }
  }
  assert.ok(out && died, `got out ${out}, died ${died}`);
});

test("an older park's tank gates are ladders, its tank chutes are paid back, and it gets the research", () => {
  const { w, e } = tank(), s = w.state, g = s.grid, at = idx(g, s.grid.w / 2 - 4 | 0, 39); g.flags[at] = 2; s.staff[0].role = "keeper"; w.spawn("dunk", e.id);
  s.jobs = [{ id: 9001, key: `feed:${e.id}:fish`, kind: "feed", role: "keeper", ex: e.id, type: "fish", pri: 2, by: 0, why: "", at: 0 }]; s.science.done = ["fence:glass", "fence:lagoon"]; s.version = 26;
  const back = new World(deserialize(serialize(s))), b = back.state; assert.equal(b.grid.flags[at], 0); assert.equal(b.money, s.money + 50); assert.deepEqual(b.science.done.sort(), ["aquarists", "fence:aquarium", "fence:glass", "fence:lagoon", "water:filter"]);
  assert.equal(back.derived.ex.get(e.id).gates.length, 1); back.advance(60); assert.equal(b.jobs.find(j => j.kind === "feed").role, "aquarist"); assert.equal(aquarist(back), ""); back.advance(DAY_MIN / 2); assert.ok(b.exhibits[0].food.fish > 0);
});

// ---- dung (dung.js) ----
const dungPark = (sp, n, days, keeper, fence = "concrete") => {
  const { w, e } = buildPark(fence); if (keeper) { newFaces(w.state); w.hire("keeper"); }
  for (let k = 0; k < n; k++) w.spawn(sp, e.id);
  let most = 0, inside = false;
  for (let m = 0; m < days * DAY_MIN; m += 5) {
    w.advance(5); w.state.grid.cond.fill(100); e.food.meat = e.food.plants = 100;
    for (const a of w.state.animals) { Object.assign(a.need, { hunger: 10, thirst: 10, enrich: 10 }); a.stress = 0; }
    most = Math.max(most, mess(w.state, w.derived, e.id));
    const s = w.state.staff[0], j = s && w.state.jobs.find(j => j.id === s.job);
    if (j && j.kind === "scoop" && w.derived.exOf[Math.floor(s.y) * w.state.grid.w + Math.floor(s.x)] === e.id) inside = true;
  }
  return { w, e, most, inside, n: w.state.dung.length };
};

test("animals leave dung on open ground, a keeper scoops it, and without one it piles up until it dries", () => {
  const left = dungPark("mosc", 4, 6, false), kept = dungPark("mosc", 4, 6, true), g = left.w.state.grid;
  assert.ok(left.n >= 4 * DUNG.aDay * DUNG.lasts * 0.6 && left.n <= 4 * DUNG.aDay * DUNG.lasts * 1.6, "piles left: " + left.n);
  for (const p of left.w.state.dung) { const i = Math.floor(p.y) * g.w + Math.floor(p.x); assert.ok(!g.struct[i] && !g.water[i] && left.w.derived.exOf[i] === left.e.id); }
  assert.ok(kept.w.state.staff[0].done.scoop >= 3 && kept.inside, "the keeper goes in with a shovel");
  assert.ok(kept.n < left.n / 2 && kept.most < DUNG.filthy, `${kept.n} against ${left.n}, ${kept.most}`);
  assert.ok(filthy(left.w.state, left.w.derived, left.e.id));
});

test("a dirty pen makes its animals less happy and less fun to watch, and never ill", () => {
  const { w, e } = dungPark("mosc", 4, 6, false), a = w.state.animals[0];
  updateWellbeing(w.state, w.derived, w.bus); const dirty = [a.happy, a.view], before = a.health;
  updateWellbeing(w.state, w.derived, w.bus); const lost = before - a.health; a.health = before;
  w.state.dung = []; updateWellbeing(w.state, w.derived, w.bus);
  assert.ok(a.happy > dirty[0] + 4 && a.view > dirty[1], `${dirty} then ${a.happy}, ${a.view}`);
  assert.equal(before - a.health, lost, "its health is no different"); assert.equal(e.id, a.ex);
});

test("a dangerous pen is scooped by whoever's in there feeding it, and through the chute once it has one", () => {
  const { w, s, e, ex, penned, run } = onFoot("dime", 5), dirty = () => { s.dung = Array.from({ length: 6 }, (_, k) => ({ x: ex - 14 + k + 0.5, y: 36.5, size: 1, look: 0, at: s.day * DAY_MIN + s.clock })); };
  let went = false, saw = 0; const scooping = () => s.jobs.find(j => j.kind === "scoop");
  dirty(); e.food.meat = 100; run(120, () => { went = went || s.staff.some(penned); return false; });
  assert.ok(!went && !scooping() && s.dung.length >= 6, "nobody goes in just for that");
  dirty(); e.food.meat = 0; run(300, () => { if (scooping() && s.staff.some(penned)) saw++; return s.dung.length === 0; });
  assert.ok(saw && s.dung.length === 0, "all of it, on the feeding trip: " + s.dung.length); run(60, () => !s.staff.some(penned));
  assert.equal(w.paint("chute", [[ex - 9, 39]]), ""); dirty(); e.food.meat = 100; went = false;
  run(400, () => { went = went || s.staff.some(penned); return s.dung.length === 0; });
  assert.ok(went && s.dung.length === 0, "with a chute, a trip of its own while all is calm");
  run(60, () => !s.staff.some(penned)); const cross = onFoot("dime", 95); w.advance(1); assert.equal(cross.w.paint("chute", [[cross.ex - 9, 39]]), "");
  cross.s.dung = Array.from({ length: 6 }, (_, k) => ({ x: cross.ex - 14 + k + 0.5, y: 36.5, size: 1, look: 0, at: cross.s.day * DAY_MIN + cross.s.clock }));
  went = false; cross.run(300, () => { went = went || cross.s.staff.some(cross.penned); return false; }); assert.ok(!went, "and not with one in the mood to hunt");
});

test("a keeper scooping a dangerous pen gets less with something in there in the mood to hunt, and doesn't come back for the rest when chased", () => {
  const got = urge => { const p = onFoot("dime", urge); p.s.dung = Array.from({ length: 8 }, (_, k) => ({ x: p.ex - 14 + k + 0.5, y: 36.5, size: 1, look: 0, at: p.s.day * DAY_MIN + p.s.clock })); let job; p.a.noHunt = 1e9; p.run(300, () => (job = p.s.jobs.find(j => j.kind === "scoop"))); return { ...p, job }; };
  const calm = got(5), wild = got(95); assert.ok(calm.job && wild.job && wild.job.got > calm.job.got);
  const k = wild.s.staff[0]; wild.a.act = "hunt"; wild.a.hunt = { who: k.id, run: true, wind: 60, look: 0 }; wild.w.advance(0.5);
  assert.ok(!wild.s.jobs.includes(wild.job), "dropped it");
});

test("dung survives a save, an older park starts clean, and what's built or flooded over is gone", () => {
  const { w, e } = dungPark("mosc", 4, 3, false), text = serialize(w.state);
  assert.deepEqual(deserialize(text).dung, w.state.dung);
  const old = JSON.parse(text); delete old.dung; for (const a of old.animals) delete a.gut;
  const s = deserialize(JSON.stringify(old)); assert.deepEqual(s.dung, []); assert.equal(s.animals[0].gut, 0);
  const p = w.state.dung[0], t = [Math.floor(p.x), Math.floor(p.y)]; assert.equal(w.paint("water:shallow", [t]), ""); w.advance(16);
  assert.ok(!w.state.dung.includes(p)); assert.ok(e);
});

const dockPark = (sp, urge = 95) => {
  const p = onFoot(sp, urge), { w, s, ex } = p; w.paint("chute", [[ex - 9, 39]]); s.staff = [];
  assert.equal(w.place("dronedock", ex - 5, 34), "");
  const b = s.buildings.find(b => b.type === "dronedock"), drop = n => { w.advance(0.5); s.dung = Array.from({ length: n }, (_, k) => ({ x: ex - 14 + (k % 7) + 0.5, y: 34.5 + Math.floor(k / 7), size: 2, look: 0, at: s.day * DAY_MIN + s.clock })); };
  return { ...p, b, drop };
};
test("a Drone Dock is researched, stands against a land pen, and its drone cleans whatever lives there", () => {
  const p = dockPark("trex"), { w, s, e, ex, b } = p;
  assert.equal(dockPen(s, w.derived, b), e.id); assert.equal(w.placeProblem("dronedock", ex + 8, 30), "Not against an exhibit.");
  const fresh = newPark(5); assert.equal(fresh.placeProblem("dronedock", 20, 20), "Not researched yet."); assert.deepEqual(TECHS[BUILD_TECH.dronedock].needs, []);
  p.drop(2); w.advance(20); assert.equal(b.drone.stage, "home", "not for so little");
  p.drop(6); const seen = new Set(); p.run(120, () => { seen.add(b.drone.stage); return !s.dung.length && b.drone.stage === "home"; });
  assert.deepEqual([...seen].sort(), ["back", "home", "out", "suck"]); assert.equal(s.dung.length, 0); assert.equal(b.drone.total, 6); assert.ok(b.drone.t > 0, "charging");
});
test("a drone goes home full, or when the power goes, and keepers leave its pens alone until then", () => {
  const p = dockPark("dime", 5), { w, s, b } = p; newFaces(s); w.hire("keeper");
  p.drop(14); p.run(200, () => b.drone.stage === "back"); assert.equal(b.drone.got, DUNG.drone.holds);
  p.drop(6); p.e.food.meat = 100; w.advance(16); assert.ok(!s.jobs.some(j => j.kind === "scoop"));
  p.run(200, () => b.drone.stage === "suck"); s.power.on = false; const had = b.drone.total; p.run(60, () => b.drone.stage === "home");
  assert.equal(b.drone.stage, "home"); assert.equal(b.drone.total, had); w.advance(16); assert.ok(s.jobs.some(j => j.kind === "scoop"), "back to the shovel");
});
test("two drones on one pen never go for the same pile, and one out at work survives a save", () => {
  const p = dockPark("dime", 5), { w, s, ex, b } = p; assert.equal(w.place("dronedock", ex - 5, 31), ""); w.advance(0.5); const c = s.buildings.find(x => x.type === "dronedock" && x !== b);
  p.drop(14); let both = 0; p.run(60, () => { const [u, v] = [b.drone.to, c.drone.to]; if (u && v) { both++; assert.ok(u.x !== v.x || u.y !== v.y); } return false; }); assert.ok(both > 5);
  p.drop(6); b.drone.t = 0; p.run(200, () => b.drone.stage === "out"); const back = deserialize(serialize(s)).buildings.find(x => x.id === b.id); assert.deepEqual(back.drone, b.drone);
});

test("an Information Board teaches at the exhibits beside it and nowhere else, and talks add to it", () => {
  const { w, e, ex } = buildPark(), s = w.state, sc = s.science; assert.equal(newPark(1).placeProblem("infoboard", 20, 20), "Not researched yet.");
  sc.done = ["signs"]; assert.equal(readBoard(s, w.derived, e.id), 0, "researched, but none up");
  const g = s.grid, view = w.derived.ex.get(e.id).viewing[0], vx = view % g.w, vy = (view / g.w) | 0;
  const spot = r => { for (let y = vy; y < vy + 20; y++) for (let x = vx - 3; x <= vx + 3; x++) for (let rot = 0; rot < 4; rot++) if (Math.hypot(x - vx, y - vy) >= r && !w.placeProblem("infoboard", x, y, rot) && !w.frontProblem("infoboard", x, y, rot)) return [x, y, rot]; };
  assert.equal(w.place("infoboard", ex + 1, 58, 1), ""); const b = s.buildings.at(-1); assert.deepEqual(boardPens(s, w.derived, b), []); assert.equal(readBoard(s, w.derived, e.id), 0, "too far off");
  const [x, y, rot] = spot(0); assert.equal(w.moveBuilding(b.id, x, y, rot), ""); assert.deepEqual(boardPens(s, w.derived, b), [e.id]);
  assert.equal(readBoard(s, w.derived, e.id), SIGNS.board.learn); assert.equal(b.uses.today, 1);
  sc.done = ["signs", "talks"]; assert.ok(Math.abs(readBoard(s, w.derived, e.id) - SIGNS.board.learn - TECHS.talks.effect.learn) < 1e-9);
  assert.equal(w.bulldoze([[x, y]]), ""); assert.equal(readBoard(s, w.derived, e.id), 0, "gone again");
});

test("guests who pass a Park Map tire slower for a while", () => {
  const { w, ex } = buildPark(), s = w.state; assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), "");
  assert.equal(w.place("parkmap", ex + 2, 50, 1), ""); const b = s.buildings.at(-1), m = { x: ex + 1.5, y: 58.5 };
  assert.equal(wayfinding(s, w.derived, m), 1, "not there yet"); m.y = 50.5; assert.equal(wayfinding(s, w.derived, m), 1 - SIGNS.map.tiredCut); wayfinding(s, w.derived, m); assert.equal(b.uses.today, 1, "one look");
  m.y = 58.5; assert.equal(wayfinding(s, w.derived, m), 1 - SIGNS.map.tiredCut, "still knows the way"); s.clock += SIGNS.map.mins + 1; assert.equal(wayfinding(s, w.derived, m), 1);
});

test("version 29 saves: boards and maps already researched are there to build, and the park is told", () => {
  const s = newPark(1).state; s.version = 29; s.science.done = ["signs", "maps"]; const old = new World(deserialize(serialize(s)));
  assert.equal(old.state.version, SAVE_VERSION); assert.notEqual(old.placeProblem("parkmap", 20, 20), "Not researched yet."); assert.ok(old.state.bell.some(n => /^Information Boards and Park Maps can be built/.test(n.text)));
});

test("some parties stop together to read a sign they walk past, once each, and then carry on", () => {
  const { w, ex } = buildPark(), s = w.state; assert.equal(w.paint("path", line(ex + 1, 41, ex + 1, 60)), ""); assert.equal(w.place("parkmap", ex + 2, 50, 1), ""); const b = s.buildings.at(-1);
  const guest = (id, party) => ({ id, seed: id, party, x: ex + 1.5, y: 57.5, face: 1, fx: 0, fy: 0, path: line(ex + 1, 41, ex + 1, 56).map(([x, y]) => y * s.grid.w + x).reverse(), spot: [ex + 1.5, 41.5], plan: "stroll", t: 3, fun: 0, hunger: 0, thirst: 0, bladder: 0, tired: 0, litter: 0, wet: 0, gift: false, seen: [], saw: [], miss: [], until: 9999, at: 0, own: {} });
  s.clock = minuteAt(12); s.nextId = 1000; let stopped = 0;
  for (let k = 0; k < 40; k++) {
    s.guests = [guest(100 + k * 2, 100 + k * 2), guest(101 + k * 2, 100 + k * 2)]; const pair = s.guests; let reading = 0, times = 0, was = false;
    for (let n = 0; n < 90; n++) { w.advance(0.25); s.clock = minuteAt(12); const on = pair[0].plan === "read"; if (on && !was) times++; was = on; if (pair.every(m => m.plan === "read" && !m.path.length && m.look[0] === 1)) reading++; }
    assert.ok(times <= 1, "once"); if (times) { stopped++; assert.ok(reading > 0, "both of them face it"); assert.notEqual(pair[0].plan, "read", "and move on"); }
  }
  assert.ok(stopped > 5 && stopped < 35, `${stopped} of 40`);
});

// A park with a bin, a restroom and n janitors, and a made-up guest who stands on the path.
function messPark(n = 1) {
  const { w, ex } = buildPark(), s = w.state, g = s.grid;
  assert.equal(w.place("bin", ex - 1, 46, 3), ""); assert.equal(w.place("restroom", ex + 1, 47, 1), "");
  for (let k = 0; k < n; k++) assert.equal(w.hire("janitor"), "");
  const bin = s.buildings.find(b => b.type === "bin"), wc = s.buildings.find(b => b.type === "restroom"), at = (x, y) => y * g.w + x;
  return { w, s, ex, bin, wc, at, janitors: s.staff.filter(m => m.role === "janitor"), guest: (id = 9001, more = {}) => ({ id, x: ex + 0.5, y: 45.5, face: 1, litter: 90, rub: "hunger", miss: [], ...more }) };
}

test("guests look for a bin close by; a full one sends them to another, or gets a pile beside it", () => {
  const { w, s, ex, bin, at, guest } = messPark(0), d = w.derived;
  assert.deepEqual(binsNear(s, at(ex, 44)), [bin]); assert.deepEqual(binsNear(s, at(ex - 18, 40)), [], "too far to carry it");
  const m = guest(); binIt(s, d, m, bin); assert.ok(bin.full === 1 && m.litter === 0 && !s.trash.length);
  bin.full = BUILDINGS.bin.holds; assert.ok(overflowing(bin)); const n = guest(); binIt(s, d, n, bin);
  assert.ok(bin.full === BUILDINGS.bin.holds && s.trash.length === 1 && n.litter === 0, "beside it");
  assert.equal(w.place("bin", ex - 1, 49, 3), ""); assert.deepEqual(binsNear(s, at(ex, 46)).map(b => b.y), [49], "the one with room");
  const few = Array.from({ length: 2000 }, (_, k) => slob({ id: k })).filter(Boolean).length / 2000; assert.ok(Math.abs(few - LITTER.slob) < 0.03);
  const cup = guest(9002, { rub: "thirst" }); dropLitter(s, d, cup); assert.equal(s.trash.at(-1).k, 1);
});

test("guests mind the litter they walk past, not the litter somewhere else, and about half blows away overnight", () => {
  const { s, ex, guest } = messPark(0), near = guest(), far = guest(9002, { x: ex - 15.5, y: 40.5 });
  s.trash = Array.from({ length: 200 }, (_, k) => ({ x: ex + 0.3, y: 44.1 + k % 20 / 10, k: 0 }));
  for (let k = 0; k < 120; k++) { minding(s, near, 1); minding(s, far, 1); }
  assert.ok(near.miss.includes("mess") && grotStars(near) === LITTER.mind.stars); assert.ok(!far.miss.length && grotStars(far) === 0);
  litterNight(s); assert.ok(s.trash.length > 70 && s.trash.length < 130, String(s.trash.length));
});

test("a janitor sweeps, empties and mops, the worst first, and each job leaves it clean", () => {
  const { w, s, ex, bin, wc, janitors: [j] } = messPark(1), seen = [];
  const mess = () => { bin.full = BUILDINGS.bin.holds; wc.grime = 120; s.trash = Array.from({ length: 12 }, (_, k) => ({ x: ex + 0.5, y: 48.3 + k / 4, k: k % 4 })); };
  s.guests = []; s.clock = minuteAt(8) + 5; mess(); const pri = Object.fromEntries(litterJobs(s, w.derived).map(k => [k.kind, k.pri])); assert.ok(pri.wash > pri.empty && pri.empty > pri.sweep);
  w.advance(15); mess();
  for (let k = 0; k < 400 && (s.trash.length || bin.full > 30 || grimeOf(wc)); k++) { w.advance(0.5); const job = s.jobs.find(q => q.id === j.job); if (job && !seen.includes(job.kind)) seen.push(job.kind); }
  assert.ok(!s.trash.length && bin.full < 31 && !grimeOf(wc), `${s.trash.length} ${bin.full} ${wc.grime}`); assert.equal(seen[0], "wash"); assert.ok(seen.includes("empty") && seen.includes("sweep"));
  assert.ok(j.xp > 0 && j.done.wash === 1);
});

test("a restroom gets dirtier with every visit, is shut while it's mopped, and only the desperate brave a filthy one", () => {
  const { w, s, wc, janitors: [j] } = messPark(1);
  assert.deepEqual([0, 30, 60, 100].map(n => { wc.grime = n; return grimeOf(wc); }), [0, 1, 2, 3]);
  assert.ok(!braves({ bladder: 75 }, wc) && braves({ bladder: 95 }, wc)); wc.grime = 60; assert.ok(braves({ bladder: 75 }, wc));
  wc.grime = 100; wc.desks[0] = 77777; let shut = 0, inside = 0;
  for (let k = 0; k < 800 && wc.grime >= 100; k++) { w.advance(0.25); if (isShut(wc)) { shut += 0.25; if (wc.desks.some(Boolean) && j.stage === "work") inside++; } }
  assert.ok(shut > 5 && shut < 60, `shut ${shut}`); assert.equal(inside, 0, "whoever's in there gets to finish"); w.advance(1); assert.ok(!isShut(wc));
  const old = deserialize(serialize({ ...s, version: 33, trash: [{ x: 1, y: 1, k: 0 }] })); assert.equal(old.trash.length, 0); assert.ok(old.hr.applicants.some(a => a.role === "janitor"));
});

test("a park with no janitor hears about it once a day, and someone eaten leaves their shoes and hat", () => {
  const { w, s, wc, bin, ex, guest } = messPark(0), told = () => s.bell.filter(n => /no janitor\.$/.test(n.text)).length;
  wc.grime = 100; w.advance(40); assert.equal(told(), 1); bin.full = BUILDINGS.bin.holds; wc.grime = 100; w.advance(40); assert.equal(told(), 1);
  s.trash = []; remains(s, w.derived, guest()); assert.deepEqual(s.trash.map(p => p.k), [4, 4, 5]);
  s.trash = []; remains(s, w.derived, guest(9003, { x: ex - 11.5, y: 33.5 })); assert.equal(s.trash.length, 0, "nobody sweeps in a pen");
});

for (const [id, name] of [["tapegrass", "tape grass"], ["stonewort", "stonewort"], ["swordplant", "amazon sword"], ["tigerlotus", "red tiger lotus"]]) test(`${name} grows only in a freshwater tank, keeps salt water out, and survives a save`, () => {
  const { w, e } = tank(), s = w.state, g = s.grid, i = w.derived.ex.get(e.id).tiles.find(i => g.water[i] === W_DEEP && !g.struct[i]), x = i % g.w, y = (i / g.w) | 0;
  assert.equal(w.decorate(id, x, y), "Needs fresh water."); assert.equal(placedDecor(g, i), null);
  assert.equal(w.setSea(e.id, "fresh"), ""); w.advance(DAY_MIN + 15);
  assert.equal(w.decorate(id, x, y, 1), ""); assert.ok(walkable(g, i, "swim"));
  const money = s.money; assert.equal(w.setSea(e.id, "modern"), "Freshwater plants grow here."); assert.equal(e.water.sea, "fresh"); assert.equal(s.money, money, "nothing spent");
  const back = deserialize(serialize(s)); assert.deepEqual(placedDecor(back.grid, i), placedDecor(g, i)); assert.equal(placedDecor(back.grid, i).type, id); assert.equal(back.exhibits[0].water.sea, "fresh");
  w.bulldoze([[x, y]]); w.paint("water:deep", [[x, y]]); assert.equal(w.setSea(e.id, "modern"), "", "once it's gone");
});

test("a sunken tree stands only in a freshwater tank, keeps salt water out, lets a Jaekelopterus under it but not a Rhizodus, and survives a save", () => {
  const { w, e, ex, top } = tank(), s = w.state, g = s.grid, x = ex - 14, y = top + 5, at = (u, v) => v * g.w + u;
  assert.equal(w.place("sunkentree", x, y), "Needs fresh water."); assert.notEqual(w.place("sunkentree", ex + 6, 20), "", "on land");
  w.paint("water:deep", line(ex + 5, 20, ex + 14, 24)); assert.equal(w.place("sunkentree", ex + 6, 22), "Sunken Trees go inside an exhibit.", "a pond in the park");
  assert.equal(w.setSea(e.id, "fresh"), ""); w.advance(DAY_MIN + 15);
  const solid = () => [0, 1, 2, 3, 4, 5, 6].map(u => (g.struct[at(x + u, y)] ? "#" : ".")).join("");
  assert.equal(w.place("sunkentree", x, y, 0), ""); assert.equal(solid(), "###..##");
  const b = s.buildings.find(b => b.type === "sunkentree"), cross = sp => wayTo(s, w.derived, { sp, ex: e.id, x: x + 3.5, y: y - 1.5, path: [] }, [at(x + 3, y + 2)]), under = p => [3, 4].some(u => p.includes(at(x + u, y)));
  assert.ok(under(cross("jaek")), "a medium one goes under"); assert.ok(cross("rhiz").length && !under(cross("rhiz")), "a big one goes around");
  const money = s.money; assert.equal(w.setSea(e.id, "modern"), "A sunken tree is in there."); assert.equal(e.water.sea, "fresh"); assert.equal(s.money, money, "nothing spent");
  const back = new World(deserialize(serialize(s))), kept = back.state.buildings.find(b => b.type === "sunkentree"); assert.deepEqual([kept.x, kept.y, kept.rot], [x, y, 0]); back.advance(30); assert.equal(back.setSea(e.id, "modern"), "A sunken tree is in there.");
  assert.equal(w.moveBuilding(b.id, x, y, 1), ""); assert.equal(solid(), "##..###", "turned, the way through turns with it");
  assert.equal(w.bulldoze([[x, y]]), ""); assert.equal(w.setSea(e.id, "modern"), "", "once it's gone");
});

test("a Jaekelopterus swims under a sunken tree for fun, and a Rhizodus never does", () => {
  const { w, e, ex, top } = tank(), s = w.state, g = s.grid, x = ex - 14, y = top + 5; assert.equal(w.setSea(e.id, "fresh"), ""); w.advance(DAY_MIN + 15);
  assert.equal(w.place("sunkentree", x, y, 0), ""); const a = w.spawn("jaek", e.id), b = w.spawn("rhiz", e.id); let under = 0;
  for (let k = 0; k < 900; k++) {
    w.advance(1); for (const m of [a, b]) { m.need.hunger = 0; m.need.enrich = Math.min(m.need.enrich, 20); m.health = 100; }
    const gap = m => Math.floor(m.y) === y && [3, 4].includes(Math.floor(m.x) - x);
    if (a.act === "thread" && gap(a)) under++; assert.ok(b.act !== "thread" && !gap(b), "too big");
  }
  assert.ok(under > 0, "under the trunk on purpose");
});

test("a freshwater tank takes the river swimmers and nothing from the sea, and the other way round", () => {
  const { w, e, ex } = tank(), other = tank(), at = (v, t) => v.derived.ex.get(t.id).tiles.find(i => v.state.grid.water[i] === W_DEEP && !v.state.grid.struct[i]);
  assert.equal(penProblem(w.state, w.derived, "rhiz", e.id), "Needs fresh water."); assert.equal(penProblem(w.state, w.derived, "prio", e.id), "Not an aquatic animal.");
  const i = at(w, e), x = i % w.state.grid.w, y = (i / w.state.grid.w) | 0; assert.equal(w.decorate("kelp", x, y), "");
  assert.equal(w.setSea(e.id, "fresh"), "Saltwater plants grow here."); w.bulldoze([[x, y]]); w.paint("water:deep", [[x, y]]);
  assert.equal(w.setSea(e.id, "fresh"), "", "there from the start, no sample needed"); w.advance(DAY_MIN + 15);
  assert.equal(w.decorProblem("kelp", x, y), "Needs salt water."); assert.equal(penProblem(w.state, w.derived, "dunk", e.id), "Needs salt water.");
  for (const sp of ["rhiz", "jaek"]) { const a = w.spawn(sp, e.id); assert.equal(habitatScore(w.state, sp, w.derived.ex.get(e.id), 1).biome, 1); assert.ok(a.ex === e.id); }
  assert.equal(w.setSea(e.id, "modern"), "Freshwater animals live here."); assert.equal(w.setBiome(e.id, "wetland"), "Aquatic animals live here.");
  w.advance(DAY_MIN * 2); assert.ok(w.state.animals.length === 2 && w.state.animals.every(a => !a.crated && !a.escaped && a.health > 90 && a.need.hunger < 80), "fed by the aquarist, and well");
  other.w.spawn("dunk", other.e.id); assert.equal(other.w.setSea(other.e.id, "fresh"), "Saltwater animals live here.");
  w.bulldoze([[ex - 18, 32]]); assert.ok(w.state.animals.every(a => a.crated), "a hole in the wall: they're in crates, not loose");
});

test("a river swimmer's pond closed with tank walls becomes a freshwater tank", () => {
  const w = rich(), walls = ring(20, 20, 35, 32); assert.equal(w.paint("fence:stone", walls), ""); const [e] = w.state.exhibits;
  assert.equal(w.paint("water:deep", line(21, 21, 34, 31)), ""); w.spawn("rhiz", e.id); assert.equal(w.paint("fence:lagoon", walls), "");
  assert.deepEqual([e.biome, e.water.sea, w.state.animals[0].crated || false], ["sea", "fresh", false]);
});

test("Coastal is a land biome: it makes no tank, holds land animals and no sea ones", () => {
  const w = rich(); assert.equal(w.paint("fence:stone", ring(20, 20, 35, 32)), ""); const [e] = w.state.exhibits;
  assert.equal(w.setBiome(e.id, "coastal"), ""); assert.ok(!w.state.grid.water.some(Boolean)); w.spawn("gauk", e.id);
  assert.equal(habitatScore(w.state, "gauk", w.derived.ex.get(e.id), 1).biome, 1); assert.equal(penProblem(w.state, w.derived, "dunk", e.id), "Needs an aquatic exhibit.");
});

test("Beach Morning Glory lies flat: animals of any size and keepers walk over it", () => {
  const w = rich(); assert.equal(w.paint("fence:stone", ring(20, 20, 37, 32)), ""); const s = w.state, g = s.grid, [e] = s.exhibits; w.setBiome(e.id, "coastal");
  for (let x = 21; x < 37; x += 4) assert.equal(w.place("morningglory", x, 26), "");
  const auk = w.spawn("gauk", e.id), big = w.spawn("scel", e.id); w.hire("keeper");
  const side = { [auk.id]: new Set(), [big.id]: new Set() }; for (const a of [auk, big]) { a.x = 28.5; a.y = 23.5; a.path = []; }
  for (let n = 0; n < 6000 && ![auk, big].every(a => side[a.id].has(-1) && side[a.id].has(0) && side[a.id].has(1)); n++) {
    w.advance(1); for (const a of [auk, big]) { for (const k in a.need) a.need[k] = 0; a.health = 100; a.stress = 0; side[a.id].add(Math.sign(Math.floor(a.y) - 26)); }
  }
  for (const a of [auk, big]) assert.deepEqual([...side[a.id]].sort(), [-1, 0, 1], `${a.sp} gets across`);
  for (let x = 21; x < 37; x++) assert.ok(walkable(g, 26 * g.w + x, "staff"));
});

test("Beach Morning Glory can be bulldozed and moved, though the grid doesn't know it's there", () => {
  const w = rich(), s = w.state, g = s.grid, vines = () => s.buildings.filter(b => b.type === "morningglory"), c = g.w >> 1, x = c + 8, y = 26;
  assert.equal(w.place("morningglory", x, y), ""); const [b] = vines();
  for (let u = 0; u < 4; u++) assert.equal(w.buildingOn(y * g.w + x + u), b);
  assert.equal(w.moveBuilding(b.id, x + 1, y + 2), ""); assert.equal(w.buildingOn(y * g.w + x), undefined); assert.equal(w.buildingOn((y + 2) * g.w + x + 4), b);
  const plan = w.bulldozePlan([[x + 3, y + 2]]); assert.equal(plan.refund, 15); assert.equal(w.planTiles(plan).length, 4, "the whole vine is marked");
  assert.equal(w.bulldoze([[x + 3, y + 2]]), ""); assert.equal(vines().length, 0); assert.equal(w.buildingOn((y + 2) * g.w + x + 4), undefined);
  // Over a path: one tap takes the vine and leaves the path, a box takes both.
  for (const tiles of [[[x, y]], [[x, y], [x + 1, y]]]) {
    assert.equal(w.paint("path", [[x, y]]) || "", ""); assert.equal(w.place("morningglory", x, y), "");
    assert.equal(w.bulldoze(tiles), ""); assert.equal(vines().length, 0); assert.equal(g.struct[y * g.w + x] === S_PATH, tiles.length === 1);
    if (tiles.length === 1) w.bulldoze([[x, y]]);
  }
});

test("the Nothosaurus is a coast animal that needs a lot of water, and one in an older park's tank waits in a crate", () => {
  const { w, e } = tank(), n = w.spawn("noth", e.id), t = w.derived.ex.get(e.id); w.spawn("anom", e.id);
  assert.equal(penProblem(w.state, w.derived, "noth", e.id), "Not an aquatic animal.");
  assert.ok(habitatScore(w.state, "noth", { ...t, biome: "coastal", land: 50, shallow: 25, deep: 25 }, 2).water < 0.7, "half water isn't enough");
  const s = JSON.parse(serialize(w.state)); s.version = 34; const back = new World(deserialize(JSON.stringify(s))), a = back.state.animals.find(a => a.id === n.id);
  assert.ok(a.crated && !a.escaped && a.ex === e.id); assert.ok(!back.state.animals.find(a => a.sp === "anom").crated, "the others stay as they were");
  assert.match(back.state.bell[0].text, /Nothosaurus lives in Coastal exhibits now/);
  const p = back, c = back.state.grid.w >> 1; assert.equal(p.paint("fence:stone", ring(c + 6, 26, c + 24, 39)), ""); assert.equal(p.paint("gate", [[c + 10, 39]]), "");
  const pen = p.state.exhibits.find(x => x.id !== e.id); assert.equal(p.setBiome(pen.id, "coastal"), ""); assert.equal(p.paint("path", line(c + 1, 40, c + 24, 40)), "");
  assert.equal(p.moveAnimal(a.id, c + 14, 32), ""); for (let k = 0; k < 60 && (a.crated || a.ex !== pen.id); k++) p.advance(15);
  assert.ok(!a.crated && a.ex === pen.id, "the aquarist brings it over to the beach");
});

test("an older park's Ornitholestes become Guanlong and its Kentrosaurus Stegosaurus, with all that was known of them", () => {
  const { w, e } = buildPark(), pet = w.spawn("scel", e.id), own = w.spawn("dryo", e.id), steg = w.spawn("steg", e.id), s = JSON.parse(serialize(w.state)), at = id => s.animals.find(a => a.id === id); s.version = 35;
  Object.assign(at(pet.id), { sp: "kent", name: "Kentrosaurus 1" }); Object.assign(at(own.id), { sp: "orni", name: "Biscuit" });
  Object.assign(s.named, { kent: 1, orni: 1 }); const sc = s.science;
  Object.assign(sc.found, { kent: true, orni: true }); Object.assign(sc.genome, { kent: 60, steg: 20, orni: 100 }); sc.early = { kent: 1 }; sc.studied = { orni: 5 };
  sc.clones = [{ id: 9001, sp: "orni", slot: 0, start: 0, end: 1e9 }]; sc.trips = [{ id: 9002, iv: "Jurassic", sp: "kent", slot: 0, start: 0, end: 1e9 }];
  s.guests = [{ ...blankGuest(), id: 9003, seed: 1, x: 1, y: 1, saw: [{ ex: e.id, sp: "orni", how: "heart" }], kill: { by: "orni", how: "love" }, miss: [], studied: { kent: 1 } }];
  const text = JSON.stringify(s), back = new World(deserialize(text)), b = back.state, now = id => b.animals.find(a => a.id === id);
  assert.deepEqual([now(pet.id).sp, now(pet.id).name, now(own.id).sp, now(own.id).name, now(steg.id).name], ["steg", "Stegosaurus 2", "guan", "Biscuit", "Stegosaurus 1"]);
  assert.deepEqual([b.science.genome.steg, b.science.genome.guan, b.science.found.guan, b.science.found.steg], [60, 100, true, true]);
  assert.deepEqual([b.science.clones[0].sp, b.science.trips[0].sp, b.guests[0].saw[0].sp, b.guests[0].kill.by], ["guan", "steg", "guan", "guan"]);
  const { grid, bell, ...rest } = b; assert.ok(!/"(orni|kent)"/.test(JSON.stringify(rest)), "nothing still has an old id");
  assert.ok(bell.some(n => /Ornitholestes has left/.test(n.text)) && bell.some(n => /Kentrosaurus has left/.test(n.text)));
  back.advance(600);
});

test("an animal has a favorite biome and at most one more it likes", () => {
  for (const [id, s] of Object.entries(SPECIES)) assert.ok(s.biomes.length >= 1 && s.biomes.length <= 2 && new Set(s.biomes).size === s.biomes.length && s.biomes.every(b => BIOMES[b]), id);
  const at = k => Object.keys(SPECIES).filter(id => SPECIES[id].biomes[k] === "coastal").sort();
  assert.deepEqual([at(0), at(1)], [["comp", "gauk", "noth", "tany"], ["ambu", "cnot", "dodo", "scel", "spin"]]);
});

test("guests are all laid out alike: nothing in a day gives one a field blankGuest doesn't have", () => {
  const { w, e } = buildPark(), s = w.state, known = new Set(Object.keys(blankGuest())), fields = new Set(); let most = 0;
  w.setBiome(e.id, "desert"); for (let k = 0; k < 4; k++) w.spawn("lyst", e.id); w.hire("keeper");
  for (let n = 0; n < 2 * DAY_MIN; n += 5) { w.advance(5); most = Math.max(most, s.guests.length); for (const m of s.guests) for (const k in m) if (!known.has(k)) fields.add(k); }
  assert.ok(most > 5, "people came");
  assert.deepEqual([...fields], []);
});

test("byId finds what's in a list now: after one is added, taken out, or the list is a new one", () => {
  let list = [{ id: 3 }, { id: 7 }];
  assert.equal(byId(list, 7), list[1]); assert.equal(byId(list, 9), undefined);
  list.push({ id: 9 }); assert.equal(byId(list, 9), list[2]);
  list.splice(0, 1); assert.equal(byId(list, 3), undefined); assert.equal(byId(list, 7), list[0]);
  list.splice(1, 1); list.push({ id: 12 }); assert.equal(byId(list, 9), undefined); assert.equal(byId(list, 12), list[1]);   // one out, one in: as long as before
  list = list.filter(x => x.id !== 7); assert.equal(byId(list, 7), undefined);
});
test("a save with a review in an attack's own words, from when each had some, reads like any other", () => {
  const s = JSON.parse(serialize(newPark(5).state)); s.opinion.reviews = ["slam", "hunger far", "loved"].map((about, id) => ({ id, stars: 1, about, sp: "dodo", kid: 0, at: 0 }));
  const r = deserialize(JSON.stringify(s)).opinion.reviews; assert.deepEqual(r.map(x => x.about), ["death", "hunger far", "loved"]); assert.ok(r.every(x => words(x)));
});
