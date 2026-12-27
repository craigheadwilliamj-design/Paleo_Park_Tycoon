// How fast research and expeditions go with the numbers as they stand, for tuning progress.js and SCIENCE (config.js). Not part of the game or its tests.
//   node tools/balance/progress.mjs points     research points a day in parks of a few sizes, played by the real sim (add 0 to 5 for just one)
//   node tools/balance/progress.mjs genomes    many playthroughs of the expedition and research rules alone: how many trips and days to each animal
import { newPark } from "../../src/sim/world.js";
import { SPECIES, FENCES, PERIODS } from "../../src/sim/data.js";
import { DAY_MIN } from "../../src/sim/config.js";
import { newFaces } from "../../src/sim/people.js";
import { TECHS } from "../../src/sim/progress.js";
import { INTERVALS, incomplete, periodOpen, researchProblem, tripCost, tripProblem, genomeOf, canTarget, scienceTick } from "../../src/sim/science.js";

const box = (x0, y0, x1, y1) => { const o = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
const must = (why, what) => { if (why) throw new Error(`${what}: ${why}`); };
// Pens of 9 x 8 along paths, one species each, kept content so only the visitors matter.
function park(kinds, stars, scientists = 0) {
  const w = newPark(3), s = w.state, g = s.grid, mid = g.w >> 1; s.money = 1e8; s.science.kept = Object.keys(FENCES); s.prestige.best = s.prestige.stars = stars; s.science.done = ["scientists"];
  w.paint("path", box(mid, 9, mid, g.h - 3));
  kinds.forEach((sp, k) => { const x = 2 + (k % 8) * 11 + (k % 8 > 3 ? 4 : 0), y = 1 + (k >> 3) * 12, sea = SPECIES[sp].sea;
    w.paint("path", box(2, y + 9, 91, y + 9)); must(w.paint(sea ? "fence:lagoon" : "fence:concrete", box(x, y, x + 9, y + 8).filter(([a, b]) => a === x || a === x + 9 || b === y || b === y + 8)), "fence");
    const e = s.exhibits.at(-1); w.setBiome(e.id, SPECIES[sp].biomes[0]); if (sea) w.paint("water:deep", box(x + 1, y + 1, x + 8, y + 7)); w.spawn(sp, e.id); w.spawn(sp, e.id); });
  w.place("restroom", mid + 2, 50); w.place("burger", mid + 2, 56);
  for (let i = 0; i < scientists; i++) { newFaces(s); must(w.hire("scientist"), "scientist"); }
  return w;
}
const run = (w, days) => { const s = w.state, out = []; for (let d = 0; d < days; d++) { for (let t = 0; t < DAY_MIN; t += 20) { w.advance(20); for (const a of s.animals) { Object.assign(a.need, { hunger: 5, thirst: 5, rest: 5, enrich: 5 }); a.health = 100; a.happy = 85; a.stress = 0; } } out.push({ ...s.science.earned.last, visitors: s.books.last.visitors, out: s.animals.filter(a => a.escaped).length }); } return out; };

if (process.argv[2] === "points") {
  const all = Object.keys(SPECIES), art = all.filter(k => SPECIES[k].sprite);
  for (const [name, kinds, stars, sci] of [["3 starters, 1 star", ["lyst", "arth", "dryo"], 1, 0], ["6 species, 2 stars", art.slice(0, 6), 2, 0], ["6 species, 2 stars, 2 scientists", art.slice(0, 6), 2, 2], ["14 species, 3 stars", art.slice(0, 14), 3, 0], ["24 species, 4 stars", art.slice(0, 24), 4, 0], ["24 species, 4 stars, 3 scientists", art.slice(0, 24), 4, 3]].filter((_, i) => !process.argv[3] || +process.argv[3] === i)) {
    const d = run(park(kinds, stars, sci), 4).slice(1), avg = k => Math.round(d.reduce((n, x) => n + x[k], 0) / d.length);
    console.log(`${name}: ${avg("visitors")} visitors, ${avg("guests")} points from guests, ${avg("scientists")} from scientists, a day${d.at(-1).out ? ` (${d.at(-1).out} animals got out)` : ""}`);
  }
} else {
  // Genomes are counted past the three starters', which are whole from the start.
  // A made-up player: points grow with the animals found, drones are bought as the days go by, and each goes to the open time with the most left to find,
  // or after the animal nearest to whole once there's a Signature Lock, which it buys first ("genomes wide": only after opening some periods).
  const WIDE = ["scouting1", "quality1", "cal:Cretaceous", "capacity1", "fasttrips", "cal:Triassic", "lock1", "cal:Neogene", "quality2", "precision1", "cal:Paleogene", "capacity2", "scouting2", "cal:Carboniferous", "cal:Devonian", "speed2", "cal:Cambrian", "lock2", "cal:Silurian", "cal:Ordovician", "quality3", "precision2", "capacity3", "speed3"];
  const ORDER = process.argv[3] === "wide" ? WIDE : ["quality1", "lock1", ...WIDE.filter(id => !["quality1", "lock1"].includes(id))];
  const runs = 40, marks = [1, 5, 10, 25, 50, 75, 97], when = marks.map(() => []), trips = marks.map(() => []), cash = [];
  for (let r = 0; r < runs; r++) {
    const w = newPark(100 + r), s = w.state, sc = s.science; s.money = 1e9; s.prestige.best = 5; w.place("timetravel", 5, 5); let flown = 0, last = 0, next = 0;
    for (let q = 0; q < 2000; q++) {
      const day = q / 4, whole = Object.keys(sc.genome).filter(sp => sc.genome[sp] >= 100).length;
      while (next < marks.length && whole >= marks[next]) { when[next].push(day); trips[next].push(flown); next++; }
      if (next >= marks.length) break;
      sc.points += Math.min(350, 60 + whole * 10) / 4;
      while (ORDER.some(id => !researchProblem(s, id))) { const id = ORDER.find(id => !sc.done.includes(id)); if (!id || w.research(id)) break; }
      while (sc.drones < Math.min(5, 1 + Math.floor(day / 6))) w.buyDrone();
      s.money = 1e9;
      while (sc.trips.length < sc.drones) {
        const open = PERIODS.filter(p => periodOpen(s, p.id)).map(p => INTERVALS[p.id]).filter(iv => incomplete(s, iv).length); if (!open.length) break;
        const near = open.flatMap(iv => incomplete(s, iv).filter(sp => canTarget(s, iv, sp) && !sc.trips.some(t => t.sp === sp)).map(sp => [iv, sp])).sort((a, b) => genomeOf(s, b[1]) - genomeOf(s, a[1]))[0];
        const iv = near ? near[0] : open.sort((a, b) => incomplete(s, b).length - incomplete(s, a).length)[0]; if (tripProblem(s, iv, near ? near[1] : "")) break;
        must(w.expedition(iv.id, near ? near[1] : ""), "trip"); sc.trips.at(-1).again = false; flown++; last += tripCost(iv);
      }
      s.clock += DAY_MIN / 4; while (s.clock >= DAY_MIN) { s.clock -= DAY_MIN; s.day++; }
      scienceTick(s, w.bus);
    }
    cash.push(last); if (next < marks.length) console.log(`run ${r}: stopped at ${marks[next - 1]}`);
  }
  const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  marks.forEach((m, i) => console.log(`${m} genomes: day ${mid(when[i])} (${Math.min(...when[i])} to ${Math.max(...when[i])}), ${mid(trips[i])} trips`));
  console.log(`expeditions for all of them: $${mid(cash).toLocaleString("en-US")}; every technology: ${Object.values(TECHS).reduce((n, t) => n + t.cost, 0)} points`);
}
