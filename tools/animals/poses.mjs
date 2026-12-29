// Four of a species in a pen in the real game, and a close-up of each pose it gets into. Look at every picture.
//   node tools/animals/poses.mjs <species id> <folder for the pictures>
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("../../", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };

const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  try { const body = await readFile(join(root, p || "index.html")); res.writeHead(200, { "content-type": TYPES[extname(p || ".html")] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/index.html`;

const fails = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", e => fails.push("page error: " + e.message));
page.on("console", m => { if (m.type() === "error") fails.push("console: " + m.text()); });
await page.goto(url);
try { await page.waitForFunction(() => window.__ppt && window.__ppt.world, null, { timeout: 15000 }); }
catch { console.log(["the game never started", ...fails].join("\n")); await browser.close(); server.close(); process.exit(1); }


const [ID, OUT] = process.argv.slice(2), S = OUT.replace(/\/*$/, "/");
const r = await page.evaluate(async ID => {
  const { SPECIES } = await import("/src/sim/data.js"), w = window.__ppt.world, g = w.state.grid, ex = Math.floor(g.w / 2);
  w.state.sandbox = true; w.state.prestige.best = 5; w.state.science.done = Object.keys((await import("/src/sim/progress.js")).TECHS);
  const line = (x0, y0, x1, y1) => { const o = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) o.push([x, y]); return o; };
  const why = [w.paint("path", line(ex, 40, ex, g.h - 3)), w.paint("path", line(ex - 24, 40, ex + 20, 40)),
    w.paint("fence:concrete", line(ex - 24, 20, ex + 8, 39).filter(([x, y]) => x === ex - 24 || x === ex + 8 || y === 20 || y === 39)),
    w.paint("gate", [[ex - 12, 39]]), w.paint("chute", [[ex - 9, 39]]), w.place("shed", ex + 2, 42), w.paint("water:shallow", line(ex - 22, 24, ex - 18, 28))];
  const e = w.state.exhibits[0]; why.push(w.setBiome(e.id, SPECIES[ID].biomes[0]), w.place("feeder", ex - 6, 34), w.hire("keeper"), w.hire("mechanic"), w.place("feeder", ex - 2, 26), w.place("scratcher", ex - 14, 25), w.place("forage", ex - 14, 31));
  for (let i = 0; i < 4; i++) w.spawn(ID, e.id);
  const acts = {}; for (let t = 0; t < 60; t += 5) { w.advance(5); for (const a of w.state.animals) acts[a.act] = (acts[a.act] || 0) + 1; }
  // stage one of each pose
  const A = w.state.animals, cam = window.__ppt.cam; cam.zoom = 3; cam.x = (ex - 24) * 16; cam.y = 19 * 16;
  return { why: why.filter(Boolean), acts, escaped: A.filter(a => a.escaped).length, n: A.length, need: A.map(a => [a.act, Math.round(a.need.hunger), Math.round(a.happy ?? a.wellbeing ?? 0)]), };
}, ID);
console.log(JSON.stringify(r)); await page.waitForTimeout(700); await page.screenshot({ path: S + "start.png" });
await page.evaluate(() => { const { cam, world: w } = window.__ppt; const ex = Math.floor(w.state.grid.w / 2); cam.zoom = 3; cam.x = (ex - 24) * 16; cam.y = 19 * 16; });
await page.evaluate(() => window.__ppt.world.advance(45)); await page.waitForTimeout(500); await page.screenshot({ path: S + "park.png" });

for (const pose of ["idle", "eat", "attack", "rest", "lie", "drink", "walk"]) {
  const got = await page.evaluate(pose => { const { world: w, cam, ui } = window.__ppt; ui.speed = 0; const g = w.state.grid, ex = Math.floor(g.w / 2);
    for (let k = 0; k < 4000; k++) { w.advance(.5); const a = w.state.animals.find(a => a.x > ex - 22 && (pose === "walk" ? a.path.length > 2 : a.act === pose && !a.path.length)); if (a) { cam.zoom = 4; cam.x = a.x * 16 - 140; cam.y = a.y * 16 - 100; return a.act; } } return 0; }, pose);
  console.log(pose, got); if (got) { await page.waitForTimeout(350); await page.screenshot({ path: S + `${pose}.png`, clip: { x: 260, y: 160, width: 640, height: 400 } }); }
}
console.log(fails); await browser.close(); server.close();
