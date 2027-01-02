// Browser smoke test: serves the repo, opens it in headless Chromium, builds a small park through the page's world
// commands, runs it, and checks there were no errors. `node tests/smoke.js [--shot out.png]`.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("..", import.meta.url));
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

const result = await page.evaluate(() => {
  const w = window.__ppt.world, g = w.state.grid, ex = Math.floor(g.w / 2);
  w.state.science.done = ["fence:stone", "fence:glass", "fence:concrete", "gear:chute"];   // the fences it builds with, open early
  const line = (x0, y0, x1, y1) => { const o = []; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) o.push([x, y]); return o; };
  const ring = (x0, y0, x1, y1) => line(x0, y0, x1, y1).filter(([x, y]) => x === x0 || x === x1 || y === y0 || y === y1);
  const why = [
    w.paint("path", line(ex, 40, ex, g.h - 3)), w.paint("path", line(ex - 20, 40, ex + 20, 40)),
    w.paint("fence:stone", ring(ex - 18, 28, ex - 6, 39)), w.paint("gate", [[ex - 12, 39]]), w.paint("chute", [[ex - 9, 39]]),
    w.paint("water:shallow", line(ex - 16, 30, ex - 14, 32)),
    w.paint("fence:palisade", ring(ex + 4, 28, ex + 16, 39)), w.paint("gate", [[ex + 10, 39]]),
    w.place("shed", ex + 2, 42), w.paint("path", line(ex + 1, 41, ex + 1, 44)), w.place("burger", ex - 4, 41),
  ];
  const [a, b] = w.state.exhibits;
  why.push(w.setBiome(a.id, "desert"), w.setBiome(b.id, "grassland"), w.place("feeder", ex - 10, 35), w.place("feeder", ex + 10, 35),
    (w.spawn("dime", a.id), w.spawn("dime", a.id), ""), w.buyAnimal("lyst", b.id), w.buyAnimal("lyst", b.id), w.buyAnimal("lyst", b.id),
    w.hire("keeper"), w.hire("mechanic"));
  w.advance(720 * 3);
  const sold = w.state.money; why.push(w.bulldoze([[ex - 20, 40]]));   // the far end of the path
  const refunded = w.state.money > sold;
  window.__ppt.ui.selectedEx = a.id;
  const cam = window.__ppt.cam; cam.zoom = 2; cam.x = (ex - 22) * 16; cam.y = 24 * 16;   // frame both pens for the screenshot
  return { why: why.filter(Boolean), day: w.state.day, guests: w.state.books.last.visitors, escaped: w.state.animals.filter(x => x.escaped).length,
           hungry: w.state.animals.filter(x => x.need.hunger > 90).length, refunded };
});
await page.waitForTimeout(800);
if (result.why.length) fails.push("refused commands: " + result.why.join(" | "));
if (result.day !== 4) fails.push("day is " + result.day);
if (!result.guests) fails.push("no guests visited");
if (result.escaped) fails.push(result.escaped + " animals escaped from stone/palisade");
if (result.hungry) fails.push(result.hungry + " animals starving");
if (!result.refunded) fails.push("bulldozing gave nothing back");
// The fastest speed button runs the park about ten times as fast as normal.
const fast = await page.evaluate(async () => {
  const { ui, world: w } = window.__ppt, now = () => w.state.day * 720 + w.state.clock, b = [...document.querySelectorAll("#hud [data-speed]")];
  b.at(-1).click(); const c0 = now(), t0 = performance.now(), speed = ui.speed;
  await new Promise(r => setTimeout(r, 1000));
  const rate = (now() - c0) / ((performance.now() - t0) / 1000);
  b[1].click(); return { speed, rate, back: ui.speed };
});
if (fast.speed !== 10 || fast.back !== 1 || fast.rate < 14 || fast.rate > 26) fails.push("speed buttons: " + JSON.stringify(fast));
// Bulldoze through the page: drag over a path tile, check it went.
const gone = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, g = w.state.grid, ex = Math.floor(g.w / 2), c = document.getElementById("view");
  document.querySelector('[data-tool="bulldoze"]').click();
  const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const at = (x, y) => ({ clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true });
  c.dispatchEvent(new PointerEvent("pointerdown", at(ex + 18, 40))); c.dispatchEvent(new PointerEvent("pointermove", at(ex + 20, 40)));
  const marked = (ui.preview || []).length;
  c.dispatchEvent(new PointerEvent("pointerup", at(ex + 20, 40)));
  document.querySelector('[data-tool="bulldoze"]').click();   // pressing it again goes back to Select
  return { tool: ui.tool, marked, left: [18, 19, 20].filter(d => g.struct[40 * g.w + ex + d]).length };
});
if (gone.marked !== 3 || gone.left || gone.tool !== "select") fails.push("bulldoze tool: " + JSON.stringify(gone));
// Clutter through the page: pick a fern, turn to its other look, tap it down.
const fern = await page.evaluate(async () => {
  const { placedDecor } = await import("./src/sim/decor.js");
  const { ui, world: w, cam } = window.__ppt, g = w.state.grid, x = Math.floor(g.w / 2) + 19, y = 41, c = document.getElementById("view");
  document.querySelector('[data-cat="land"]').click();
  document.querySelector(`[data-shelf="${document.querySelector('[data-tool="decor:fern"]').closest(".cards").dataset.page}"]`).click();
  document.querySelector('[data-tool="decor:fern"]').click();
  const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const at = { clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true };
  c.dispatchEvent(new PointerEvent("pointermove", at));
  const first = ui.ghost.look; document.querySelector("[data-turn]").click(); const look = ui.ghost.look;
  c.dispatchEvent(new PointerEvent("pointerdown", at)); c.dispatchEvent(new PointerEvent("pointerup", at));
  const got = placedDecor(g, y * g.w + x);
  document.querySelector('[data-cat="land"]').click();
  return { got, turned: look !== first, same: got && got.look === look, tool: ui.tool };
});
if (!fern.got || fern.got.type !== "fern" || !fern.turned || !fern.same || fern.tool !== "select") fails.push("clutter tool: " + JSON.stringify(fern));
// Move: drag the snack stand two tiles right.
const moved = await page.evaluate(() => {
  const { world: w, cam } = window.__ppt, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const at = (x, y) => ({ clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true });
  const snack = w.state.buildings.find(b => b.type === "burger"), x0 = snack.x;
  document.querySelector('[data-tool="move"]').click();
  c.dispatchEvent(new PointerEvent("pointerdown", at(snack.x, snack.y + 1))); c.dispatchEvent(new PointerEvent("pointermove", at(snack.x - 2, snack.y + 1)));
  c.dispatchEvent(new PointerEvent("pointerup", at(snack.x - 2, snack.y + 1)));
  document.querySelector('[data-tool="move"]').click();
  return snack.x - x0;
});
if (moved !== -2) fails.push("move tool moved the stand by " + moved);
// Tapping a stand opens its panel over the map, not full size; every build menu picture loads.
const stand = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, s = w.state.buildings.find(b => b.type === "burger");
  const at = { clientX: r.left + ((s.x + 1.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((s.y + 1.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true };
  ui.setTool("select"); c.dispatchEvent(new PointerEvent("pointerdown", at)); c.dispatchEvent(new PointerEvent("pointerup", at)); ui.refresh();
  const side = document.getElementById("side"), out = { text: side.innerText, full: side.classList.contains("full") };
  ui.closePanel();
  const hrefs = [...new Set([...document.querySelectorAll("#build image, #build img")].map(i => i.getAttribute("href") || i.getAttribute("src")))];
  out.pictures = hrefs.length; out.missing = (await Promise.all(hrefs.map(async h => (await fetch(h)).ok ? "" : h))).filter(Boolean);
  return out;
});
if (!/Burger Stand/.test(stand.text) || !/Guests today/.test(stand.text) || stand.full || stand.missing.length || stand.pictures < 20) fails.push("stand panel / menu pictures: " + JSON.stringify(stand));
// Turning: with Move a tap turns a building where it stands; placing, R and the Turn button turn the ghost. Then the Staff Path tool paints.
const turned = await page.evaluate(() => {
  const { world: w, ui, cam } = window.__ppt, g = w.state.grid, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const at = (x, y) => ({ clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true });
  const key = (k, shiftKey = false) => window.dispatchEvent(new KeyboardEvent("keydown", { key: k, shiftKey }));
  const out = {}, snack = w.state.buildings.find(b => b.type === "burger"), rot0 = snack.rot;
  document.querySelector('[data-tool="move"]').click();
  const tap = () => { c.dispatchEvent(new PointerEvent("pointerdown", at(snack.x, snack.y))); c.dispatchEvent(new PointerEvent("pointerup", at(snack.x, snack.y))); };
  tap(); out.tapTurned = snack.rot === ((rot0 + 1) & 3);
  tap(); tap(); tap(); out.back = snack.rot === rot0;
  const right = (x, y, extra = {}) => c.dispatchEvent(new PointerEvent("pointerdown", { ...at(x, y), button: 2, buttons: 2, ...extra }));
  right(snack.x, snack.y); c.dispatchEvent(new PointerEvent("pointerup", { ...at(snack.x, snack.y), button: 2 }));
  out.rightMove = snack.rot === ((rot0 + 1) & 3);
  right(snack.x, snack.y, { shiftKey: true }); c.dispatchEvent(new PointerEvent("pointerup", { ...at(snack.x, snack.y), button: 2 }));
  out.rightBack = snack.rot === rot0;
  const camX = cam.x; right(2, 2); c.dispatchEvent(new PointerEvent("pointermove", { ...at(8, 2), buttons: 2 })); c.dispatchEvent(new PointerEvent("pointerup", { ...at(8, 2), button: 2 }));
  out.rightPans = cam.x !== camX; cam.x = camX;
  // Carrying with the left button held, a right press (a chord) turns it; letting go puts it down turned.
  c.dispatchEvent(new PointerEvent("pointerdown", { ...at(snack.x, snack.y), button: 0, buttons: 1 }));
  c.dispatchEvent(new PointerEvent("pointermove", { ...at(snack.x, snack.y), button: 2, buttons: 3 }));
  c.dispatchEvent(new PointerEvent("pointerup", { ...at(snack.x, snack.y), button: 0 }));
  out.rightCarry = snack.rot === ((rot0 + 1) & 3);
  w.moveBuilding(snack.id, snack.x, snack.y, rot0);
  document.querySelector('[data-tool="move"]').click();
  ui.setTool("place:bench");
  c.dispatchEvent(new PointerEvent("pointermove", at(5, 5)));
  const r0 = ui.ghost && ui.ghost.rot;
  key("r"); out.keyTurned = ui.ghost.rot === ((r0 + 1) & 3);
  key("r", true); out.shiftBack = ui.ghost.rot === r0;
  document.querySelector("#turn [data-turn]").click(); out.buttonTurned = ui.ghost.rot === ((r0 + 1) & 3);
  c.dispatchEvent(new PointerEvent("pointerdown", { ...at(5, 5), button: 2, buttons: 2 })); c.dispatchEvent(new PointerEvent("pointerup", { ...at(5, 5), button: 2 }));
  out.rightPlace = ui.ghost.rot === ((r0 + 2) & 3) && !w.state.buildings.some(b => b.x === 5 && b.y === 5);
  ui.setTool("select"); out.buttonGone = !document.querySelector("#turn [data-turn]");
  document.querySelector('[data-cat="paths"]').click();
  document.querySelector('[data-tool="staffpath"]').click(); out.staffTool = ui.tool === "staffpath";
  c.dispatchEvent(new PointerEvent("pointerdown", at(4, 8))); c.dispatchEvent(new PointerEvent("pointermove", at(6, 8))); c.dispatchEvent(new PointerEvent("pointerup", at(6, 8)));
  out.painted = [4, 5, 6].filter(x => g.struct[8 * g.w + x] === 4).length;
  document.querySelector('[data-cat="paths"]').click();
  return out;
});
if (!turned.tapTurned || !turned.back || !turned.rightMove || !turned.rightBack || !turned.rightPans || !turned.rightCarry || !turned.rightPlace || !turned.keyTurned || !turned.shiftBack || !turned.buttonTurned || !turned.buttonGone || !turned.staffTool || turned.painted !== 3)
  fails.push("turning / staff path: " + JSON.stringify(turned));
// Animals: select a Lystrosaurus, crate it and uncrate it, then Move it with the crate ghost into the other pen; a keeper carries it.
const herd = await page.evaluate(async () => {
  const { bodyBox } = await import("./src/view/renderer.js");
  const { world: w, ui, cam } = window.__ppt, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const at = (x, y) => ({ clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true });
  const press = sel => { const b = document.querySelector("#ring " + sel); if (!b) return false; b.click(); return true; };
  const [pa, pb] = w.state.exhibits, a = w.state.animals.filter(x => x.sp === "lyst").sort((p, q) => q.y - p.y)[0], out = {};
  const [l, t, e, b] = bodyBox(a), nose = at((a.face > 0 ? e - 2 : l + 2) / 16 - 0.5, (t + b) / 32 - 0.5);   // tapped on its nose, away from its feet
  c.dispatchEvent(new PointerEvent("pointerdown", nose)); c.dispatchEvent(new PointerEvent("pointerup", nose)); ui.lastPanel = ""; ui.refresh();
  out.panel = ui.selected === a && /Lystrosaurus/.test(document.querySelector('#side [data-pick-animal][aria-pressed="true"]').getAttribute("aria-label"));
  out.info = press("[data-info]") && /(Permian|Triassic)Favorite biome\s*\w/.test(document.getElementById("side").textContent); press("[data-info]");
  out.sell = press("[data-sell]") && /Sell for \$1,500/.test(document.getElementById("ring").textContent) && press("[data-sell-no]") && w.state.animals.includes(a);
  out.crated = press("[data-crate]") && a.crated; ui.refresh();
  out.uncrated = press("[data-uncrate]") && !a.crated; ui.refresh();
  press("[data-drop]");
  out.tool = ui.tool;
  const spot = w.derived.ex.get(pa.id).tiles.find(i => !w.state.grid.struct[i] && !w.state.grid.water[i] && !w.state.animals.some(m => Math.floor(m.x) + Math.floor(m.y) * w.state.grid.w === i));
  const sx = spot % w.state.grid.w, sy = (spot / w.state.grid.w) | 0;
  c.dispatchEvent(new PointerEvent("pointermove", at(sx, sy)));
  out.ghost = !!(ui.ghost && ui.ghost.crate === a.id && ui.ghost.ok);
  c.dispatchEvent(new PointerEvent("pointerdown", at(sx, sy))); c.dispatchEvent(new PointerEvent("pointerup", at(sx, sy)));
  out.asked = /prey for Dimetrodon/.test(document.getElementById("ask").textContent); document.querySelector("#ask [data-yes]")?.click();   // there are Dimetrodons in there
  out.ordered = w.state.jobs.some(j => j.kind === "haul" && j.animal === a.id) && ui.tool === "select";
  for (let k = 0; k < 200 && (a.crated || a.ex !== pa.id); k++) w.advance(2);
  out.moved = !a.crated && a.ex === pa.id && pb.id !== pa.id;
  ui.selected = null; ui.selectedEx = pa.id; ui.lastPanel = ""; ui.refresh();
  return out;
});
if (!herd.panel || !herd.info || !herd.sell || !herd.crated || !herd.uncrated || herd.tool !== "crate" || !herd.ghost || !herd.asked || !herd.ordered || !herd.moved) fails.push("moving an animal: " + JSON.stringify(herd));
// An animal that goes while its crate is being placed drops the tool, and the game keeps drawing.
const vanished = await page.evaluate(async () => {
  const { world: w, ui } = window.__ppt, wait = () => new Promise(r => setTimeout(r, 400)), a = w.spawn("lyst", w.state.exhibits[1].id);
  ui.startDrop(a.id); ui.dropGhost([5, 5]);
  w.sellAnimal(a.id); await wait();
  const clock = w.state.clock; await wait();
  return { tool: ui.tool, ghost: ui.ghost, running: w.state.clock !== clock };
});
if (vanished.tool !== "select" || vanished.ghost || !vanished.running) fails.push("placing an animal that's gone: " + JSON.stringify(vanished));
// The build menu: a dock button opens its shelf, a tab shows its cards, a card picks its tool; Esc puts the tool down, then closes.
const menu = await page.evaluate(() => {
  const { ui } = window.__ppt, q = s => document.querySelector(s), shown = el => !!el && el.getClientRects().length > 0;
  const esc = () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  q('[data-cat="exhibits"]').click();
  const shelf = shown(q('[data-tool="fence:stone"]')), gateBefore = shown(q('[data-tool="gate"]'));
  q('[data-tool="fence:stone"]').click();
  const picked = ui.tool, pressed = q('[data-tool="fence:stone"]').getAttribute("aria-pressed");
  esc(); const afterEsc1 = ui.tool, shelfStill = shown(q('[data-tray="exhibits"]'));
  esc(); const closed = !shown(q('[data-tray="exhibits"]'));
  // Select is the default: a shelf's tool lasts only while its card is on screen.
  q('[data-cat="exhibits"]').click(); q('[data-shelf="exhibits-1"]').click(); q('[data-tool="gate"]').click(); const gateOn = ui.tool === "gate", crossCursor = q("#view").style.cursor === "crosshair";
  q('[data-shelf="exhibits-0"]').click(); const dropOnTab = ui.tool === "select" && q("#view").style.cursor === "default";
  q('[data-tool="fence:stone"]').click(); q('[data-cat="exhibits"]').click(); const dropOnClose = ui.tool === "select";
  q('[data-cat="exhibits"]').click(); q('[data-tool="fence:stone"]').click(); q('[data-cat="paths"]').click(); const dropOnSwitch = ui.tool === "select";
  q('[data-cat="paths"]').click();
  q('[data-cat="build"]').click(); const shopPrice = q('[data-tray="build"]').textContent.includes("$1,500");
  q('[data-cat="build"]').click();
  q('[data-cat="land"]').click(); [...document.querySelectorAll('[data-tray="land"] [data-shelf]')].find(b => b.textContent === "Jurassic").click();
  const periods = shown(q('[data-tool="place:williamsonia"]')) && !shown(q('[data-tool="place:scaletree"]')) && /Grassland/.test(q('[data-tool="place:williamsonia"]').textContent); q('[data-cat="land"]').click();
  // Animals: a tab a period, oldest first, starting on one with something to buy.
  q('[data-cat="animals"]').click(); const eras = [...document.querySelectorAll('[data-tray="animals"] [data-shelf]')], opensOn = shown(q('[data-tool="buy:arth"]')) && !shown(q('[data-tool="buy:lyst"]'));
  eras.find(b => b.textContent === "Permian").click(); const herds = opensOn && eras[0].textContent === "Cambrian" && eras.at(-1).textContent === "Quaternary" && shown(q('[data-tool="buy:lyst"]')) && !shown(q('[data-tool="buy:arth"]')); q('[data-cat="animals"]').click();
  const sc = window.__ppt.world.state.science, card = id => { ui.menu.refresh(window.__ppt.world.state); const x = q(`[data-tool="place:${id}"]`); return [x.classList.contains("locked"), x.querySelector("b").textContent, x.querySelector(".price").textContent].join(" "); };
  const plants = [card("cycad")]; plants.push(card("puzzle")); sc.plants.puzzle = 40; plants.push(card("puzzle")); sc.plants.puzzle = 100; plants.push(card("puzzle")); delete sc.plants.puzzle; card("puzzle");
  return { plants: plants.join("|"), periods, herds, shelf, gateBefore, picked, pressed, afterEsc1, shelfStill, closed, shopPrice, gateOn, crossCursor, dropOnTab, dropOnClose, dropOnSwitch };
});
// Every card icon cut from a sheet says how big that sheet really is: when a sheet grows and the number doesn't, the pieces come out wrong.
const sheets = await page.evaluate(async () => {
  const said = new Set([...document.querySelectorAll("[data-tray] image")].map(i => [i.getAttribute("href"), i.getAttribute("width"), i.getAttribute("height")].join("|")));
  const wrong = await Promise.all([...said].map(async k => { const [src, w, h] = k.split("|"), im = new Image(); im.src = src; await im.decode(); return im.naturalWidth === +w && im.naturalHeight === +h ? "" : `${src.slice(0, 60)} is ${im.naturalWidth}x${im.naturalHeight}, not ${w}x${h}`; }));
  return { n: said.size, wrong: wrong.filter(Boolean) };
});
if (!sheets.n || sheets.wrong.length) fails.push("icon sheets: " + (sheets.wrong.join(" | ") || "none found"));
// The boards: hire and let go through the Staff shelf and board, set the ticket, buy an animal both ways, flip a switch; a face per member of staff.
const boards = await page.evaluate(() => {
  const { world: w, ui } = window.__ppt, s = w.state, q = x => document.querySelector(x), side = q("#side"), out = {}, keep = s.exhibits[0].id;
  s.money += 50000;
  q('[data-cat="staff"]').click(); const n = s.staff.length; q('[data-shelf="staff-2"]').click(); const job = s.hr.applicants.find(a => a.role === "guard"); q(`[data-hire="${job.id}"]`).click(); out.hired = s.staff.length === n + 1 && s.staff.at(-1).name === job.name && side.textContent.includes(job.name);
  out.faces = document.querySelectorAll("#faces [data-staff]").length === s.staff.length;
  const id = s.staff.at(-1).id; q(`[data-person="${id}"]`).click(); out.page = /Wage/.test(side.textContent) && ui.person === id; q(`[data-fire-ask="${id}"]`).click(); out.asks = s.staff.length === n + 1; q(`[data-fire-yes="${id}"]`).click(); out.fired = s.staff.length === n;
  ui.closePanel(); out.staffClosed = side.innerHTML === "";
  // Tapping someone standing in front of an animal opens their page, not the animal's.
  { const m = s.staff[0], a = s.animals.find(a => !a.crated && !a.carried), was = [a.x, a.y], z = ui.cam.zoom / (window.devicePixelRatio || 1), c = ui.canvas; a.x = m.x; a.y = m.y + 0.1; ui.hooks.center(m.x * 16, m.y * 16);
    const r = c.getBoundingClientRect(), at = { clientX: r.left + (m.x * 16 - ui.cam.x) * z, clientY: r.top + (m.y * 16 - 14 - ui.cam.y) * z, button: 0, pointerId: 1, bubbles: true }; c.setPointerCapture = () => {};
    c.dispatchEvent(new PointerEvent("pointerdown", at)); c.dispatchEvent(new PointerEvent("pointerup", at)); out.tapsPerson = ui.person === m.id && side.textContent.includes(m.name) && !ui.selected; [a.x, a.y] = was; ui.closePanel(); }
  const t = s.ticket; q('[data-board="money"]').click(); q('[data-ticket="5"]').click(); out.ticket = s.ticket === t + 5; w.setTicket(t);
  q('[data-money-day="last"]').click(); out.books = /Profit|Loss/.test(side.textContent) && !/NaN|undefined/.test(side.textContent);
  q('[data-board="messages"]').click(); out.messages = /Day/.test(side.textContent);
  q('[data-board="labs"]').click(); out.labs = side.querySelectorAll("[data-place]").length === 2 && !!q('[data-open="research"]');
  q('[data-board="park"]').click(); q("[data-sandbox]").click(); out.sandbox = s.sandbox; q("[data-sandbox]").click(); q("[data-new]").click(); out.newAsks = !!q("[data-new-yes]"); q("[data-new-no]").click(); q("#side [data-close]").click();
  const pen = s.exhibits[1], heads = () => s.animals.filter(a => a.sp === "lyst").length, h = heads();
  ui.selectedEx = pen.id; ui.refresh(); q("[data-add]").click(); q('[data-tool="buy:lyst"]').click(); out.addAnimal = heads() === h + 1 && ui.tool === "select";
  ui.closePanel(); q('[data-tool="buy:lyst"]').click(); const i = w.derived.ex.get(pen.id).tiles[0]; ui.click([i % s.grid.w, (i / s.grid.w) | 0], "buy"); out.buyTool = heads() === h + 2;
  // A Dimetrodon's crate set down in with Lystrosaurus asks first. So does buying the first Lystrosaurus into its pen, from the map and the shelf; the second doesn't.
  { const ask = () => /Lystrosaurus is prey for Dimetrodon/.test(q("#ask").textContent), at = [i % s.grid.w, (i / s.grid.w) | 0], was = pen.biome, rich = s.sandbox, r = []; s.sandbox = true; w.setBiome(pen.id, "desert");
    const d = w.spawn("dime", pen.id); w.crate(d.id); d.ex = 0; const hauls = () => s.jobs.some(j => j.kind === "haul" && j.animal === d.id), spot = w.derived.ex.get(pen.id).tiles.map(i => [i % s.grid.w, (i / s.grid.w) | 0]).find(t => !w.dropProblem(d.id, ...t));
    ui.startDrop(d.id); ui.drop(spot); r.push(ask() && !hauls()); q("[data-no]").click(); r.push(!ask() && !hauls() && ui.tool === "crate"); ui.drop(spot); q("[data-yes]").click(); r.push(hauls() && ui.tool === "select"); w.cancelMove(d.id);
    const herd = s.animals.filter(a => a.sp === "lyst" && a.ex === pen.id); for (const a of herd) a.ex = -1; d.crated = false; d.ex = pen.id; const n = heads();
    q('[data-cat="animals"]').click(); ui.setTool("buy:lyst"); ui.click(at, "buy"); r.push(ask() && heads() === n && !!ui.preview); q("[data-no]").click(); r.push(!ask() && heads() === n);
    ui.setTool("select"); ui.selectedEx = pen.id; ui.refresh(); q("[data-add]").click(); ui.refresh(); const card = q('[data-tool="buy:lyst"]'); r.push(card.classList.contains("risky")); card.click(); r.push(ask() && heads() === n);
    q("[data-yes]").click(); r.push(heads() === n + 1); card.click(); r.push(heads() === n + 2 && !ask());
    out.preyWarning = r.every(Boolean); if (!out.preyWarning) console.log("prey warning", r.join());
    for (const a of s.animals.filter(a => a === d || a.sp === "lyst" && a.ex === pen.id)) w.sellAnimal(a.id); for (const a of herd) a.ex = pen.id; w.setBiome(pen.id, was); s.sandbox = rich; ui.menu.open(null); ui.closePanel(); q('[data-tool="buy:lyst"]').click(); ui.setTool("select"); }
  q('[data-cat="animals"]').click();
  ui.selectedEx = pen.id; ui.refresh(); q('[data-view="biome"]').click(); q('[data-biome="temperate"]').click(); out.biome = pen.biome === "temperate" && !!q('[data-view="biome"][aria-selected="true"]'); q('[data-view=""]').click(); out.biome &&= /Security/.test(q("#side").textContent); q('[data-view="animals"]').click(); out.biome &&= !/Security/.test(q("#side").textContent);
  { const i = w.derived.ex.get(pen.id).tiles[0]; ui.click([i % s.grid.w, (i / s.grid.w) | 0], "click"); out.biome &&= ui.selectedEx === pen.id && /Security/.test(q("#side").textContent); const m = s.animals.find(m => m.ex === pen.id && !m.crated); if (m) { ui.click([Math.floor(m.x), Math.floor(m.y)], "click", m); out.biome &&= !!q('[data-view="animals"][aria-selected="true"]'); } }   // a tap on the pen opens on the pen, on an animal on its animals
  w.setBiome(pen.id, "grassland"); ui.closePanel();
  { const kept = s.animals; s.animals = kept.filter(a => a.ex !== pen.id); const waters = s.science.waters; s.science.waters = { ...waters, dark: true }; w.setBiome(pen.id, "sea");   // a tank's panel: its water, and the seas to fill it with
    ui.selectedEx = pen.id; ui.refresh(); const r = [/Modern Sea/.test(q("#side").textContent)]; q('[data-view="sea"]').click(); r.push(document.querySelectorAll("[data-sea]").length === 6, /No sample yet/.test(q('[data-sea="chalk"]').textContent)); q('[data-sea="chalk"]').click(); r.push(pen.water.sea === "modern");
    ui.selectedEx = pen.id; ui.refresh(); if (!q('[data-sea="dark"]')) q('[data-view="sea"]').click(); q('[data-sea="dark"]').click(); r.push(pen.water.sea === "dark"); out.seas = r.every(Boolean); if (!out.seas) console.log("seas", r.join());
    w.setBiome(pen.id, "grassland"); s.animals = kept; s.science.waters = waters; ui.closePanel(); }
  ui.selectedEx = keep; ui.refresh();
  return out;
});
for (const [k, ok] of Object.entries(boards)) if (!ok) fails.push("boards: " + k);
// The labs: each opens its panel when tapped, full size; the Time Travel Lab's ribbon, pins and buttons work through the page.
const labs = await page.evaluate(async () => {
  const { world: w, ui } = window.__ppt, out = {};
  out.keep = ui.selectedEx;
  w.state.money += 100000;
  const spots = { timetravel: [12, 10], genetics: [20, 10] };
  for (const [type, [x, y]] of Object.entries(spots)) {
    out[type + "Placed"] = w.place(type, x, y);
    ui.click([x + 1, y + 1], "click"); ui.lastPanel = ""; ui.refresh();
    out[type] = document.getElementById("side").textContent;
    out[type + "Full"] = document.getElementById("side").classList.contains("full");
  }
  // The genome collection: all of it, then a period's alone, still picked after a refresh.
  const genes = () => { const s = document.getElementById("side"); return [s.querySelector('[data-gene-tab][aria-selected="true"]').textContent, s.querySelectorAll(".gene-card").length, s.querySelector(".tally").textContent].join(" "); };
  out.genes = [genes()]; document.querySelector('[data-gene-tab="Triassic"]').click(); ui.lastPanel = ""; ui.refresh(); out.genes.push(genes());
  document.querySelector('[data-gene-tab=""]').click(); ui.refresh(); out.genes.push(genes()); out.genes = out.genes.join("|");
  // Every animal's picture stays inside its card, above its name, and no period's tab is left on a row of its own.
  const was = w.state.science, all = Object.fromEntries([...document.querySelectorAll('[data-genome], [data-tool^="buy:"]')].map(x => [x.dataset.genome || x.dataset.tool.slice(4), 100]));
  w.state.science = { ...was, genome: all, found: all }; ui.lastPanel = ""; ui.refresh();
  const at = el => el.getBoundingClientRect(), tabRows = {}; for (const t of document.querySelectorAll("[data-gene-tab]")) { const y = Math.round(at(t).top); tabRows[y] = (tabRows[y] || 0) + 1; }
  out.geneFit = [...document.querySelectorAll(".gene-card")].filter(c => { const p = c.querySelector(".pic"), r = p && at(p), b = at(c); return p && (r.top < b.top + 4 || r.left < b.left + 4 || r.right > b.right - 4 || r.bottom > at(c.children[1]).top + 2); }).map(c => c.children[1].textContent).concat(Object.values(tabRows).includes(1) ? ["a period's tab is on its own"] : []).join(", ");
  out.genePics = document.querySelectorAll(".gene-card .pic").length; w.state.science = was; ui.lastPanel = ""; ui.refresh();
  // Its two tabs: to the park's crates and back.
  const page = k => { document.querySelector(`#side [data-tab="gn"][data-k="${k}"]`).click(); ui.refresh(); const s = document.getElementById("side"); return [s.querySelector(".pages [aria-selected=true]").textContent.replace(/ \d+$/, ""), s.querySelectorAll(".gene-card").length].join(" "); };
  out.pages = [page("storage"), page("genomes")].join("|");
  // Research: opened from the top bar with no lab; a category, a locked technology that says why, one bought there and then, and a period calibrated.
  const side = document.getElementById("side"), q = x => side.querySelector(x), sc = w.state.science, had = sc.points; ui.closePanel(); sc.points = 200; sc.found.dime = true;
  document.querySelector('#hud [data-board="research"]').click(); ui.refresh();
  out.earns = had > 0; out.research = side.textContent; out.researchFull = side.classList.contains("full");
  q('[data-cat-tab="habitats"]').click(); q('[data-tech="tough2"]').click(); out.locked = /Needs Hardwearing Fences/.test(q(".about").textContent) && q("[data-research]").disabled;
  q('[data-tech="tough"]').click(); out.about = /Fences wear 25% slower/.test(q(".about").textContent); q('[data-research="tough"]').click(); out.bought = sc.done.includes("tough") && sc.points === 140 && !!q('.node.done[data-tech="tough"]') && !!q('.node.now[data-tech="tough2"]');
  q('[data-cat-tab="timetravel"]').click(); q('[data-tech="cal:Cambrian"]').click(); q('[data-research="cal:Cambrian"]').click(); out.calibrated = sc.done.includes("cal:Cambrian") && !!q('.cal.open[data-tech="cal:Cambrian"]');
  document.getElementById("hud").querySelector('[data-board="labs"]').click(); ui.refresh(); q('[data-open="research"]').click(); ui.refresh(); out.fromLabs = side.classList.contains("full") && !!q(".cats"); ui.closePanel();
  ui.click([13, 11], "click"); ui.lastPanel = ""; ui.refresh();
  const { uAt, EPOCHS } = await import("/src/sim/science.js");
  const cis = EPOCHS.find(e => e.name === "Cisuralian"), r = document.querySelector("#side .gt-track").getBoundingClientRect();
  out.dragX = r.left + r.width * uAt(Math.sqrt(cis.from * cis.to)); out.dragY = r.top + r.height / 2;
  return out;
});
// Drag the ribbon from the far left to the Cisuralian with the real mouse.
await page.mouse.move(labs.dragX - 200, labs.dragY); await page.mouse.down();
await page.mouse.move(labs.dragX - 100, labs.dragY, { steps: 4 });
const midDrag = await page.evaluate(() => document.activeElement && document.activeElement.classList.contains("gt-track"));
await page.mouse.move(labs.dragX, labs.dragY, { steps: 4 }); await page.mouse.up();
await page.waitForTimeout(400);   // a refresh or two: the panel must not throw the slider away
const tap = await page.evaluate(() => { const r = document.querySelector('#side [data-period="Cretaceous"]').getBoundingClientRect(); return [r.right - 6, r.bottom - 10]; });   // its late end: a tap goes to the period's first epoch
const cisEpoch = await page.evaluate(() => document.querySelector("#side .gt-epoch").textContent);
await page.mouse.click(...tap); await page.waitForTimeout(300);
const tapped = await page.evaluate(() => document.querySelector("#side .gt-epoch").textContent);
await page.mouse.move(labs.dragX - 40, labs.dragY); await page.mouse.down(); await page.mouse.move(labs.dragX, labs.dragY, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(300);
if (cisEpoch !== "Cisuralian" || tapped !== "Early Cretaceous") fails.push(`ribbon: dragged to ${cisEpoch}, a tap on the Cretaceous went to ${tapped}`);
Object.assign(labs, await page.evaluate(async (keep) => {
  const { world: w, ui } = window.__ppt, out = {}, side = document.getElementById("side");
  out.epoch = side.querySelector(".gt-epoch").textContent;
  out.stillFocused = document.activeElement && document.activeElement.classList.contains("gt-track");
  const href = side.querySelector(".gt-map img").getAttribute("src");
  out.mapOk = await new Promise(r => { const img = new Image(); img.onload = () => r(img.naturalWidth === 260); img.onerror = () => r(false); img.src = href; });
  out.marks = side.querySelectorAll(".gt-map .gt-dot").length;
  out.shut = !!side.querySelector('.gt-bar.shut[data-period="Cretaceous"]') && !side.querySelector('.gt-bar.shut[data-period="Permian"]');
  side.querySelector('[data-send="Permian"]').click();
  out.out = w.state.science.trips.length;
  out.droneCard = /left/.test(side.querySelector(".drone.out").textContent);
  w.advance(720 * 2); ui.refresh();
  out.reports = w.state.science.reports.length; out.once = w.state.science.trips.length === 0;
  side.querySelector('[data-tab="tt"][data-k="reports"]').click();
  out.reportShown = /Permian/.test(side.textContent);
  side.querySelector("[data-report]").click();
  out.reportsAfter = w.state.science.reports.length;
  out.stoneLocked = document.querySelector('[data-tool="fence:hedge"]').classList.contains("locked") === false && document.querySelector('[data-tool="fence:aquarium"]').classList.contains("locked");
  side.querySelector("[data-close]").click(); ui.refresh();   // the × closes it
  out.closed = side.innerHTML === "" && !ui.selectedBld;
  ui.ttTab = "lab"; ui.selectedBld = 0; ui.selectedEx = keep; ui.lastPanel = ""; ui.refresh();
  return out;
}, labs.keep));
if (labs.timetravelPlaced || labs.geneticsPlaced) fails.push("labs not placed: " + JSON.stringify(labs));
if (!labs.researchFull || !labs.timetravelFull || !labs.geneticsFull) fails.push("lab panels not full size");
if (!/Time Travel/.test(labs.research) || !/Habitats/.test(labs.research)) fails.push("research panel: " + labs.research.slice(0, 120));
for (const k of ["earns", "locked", "about", "bought", "calibrated", "fromLabs", "shut", "once"]) if (!labs[k]) fails.push("research and time travel: " + k);
if (!/[\d.,]+ (million )?years ago/.test(labs.timetravel) || !/Drone 1/.test(labs.timetravel)) fails.push("time travel panel: " + labs.timetravel.slice(0, 120));
if (!/^All 100 \d+ of 100\|Triassic 8 \d+ of 8\|All 100 /.test(labs.genes)) fails.push("genome tabs: " + labs.genes);
if (labs.geneFit || labs.genePics < 50) fails.push(`genome cards: ${labs.genePics} pictures, ` + labs.geneFit);
if (!/Geneticists/.test(labs.genetics) || !/Genomes/.test(labs.genetics) || labs.pages !== "Storage 0|Genomes 100") fails.push(`genetics panel: ${labs.pages} ` + labs.genetics.slice(0, 120));
if (labs.epoch !== "Cisuralian" || !midDrag || !labs.stillFocused) fails.push(`time ribbon: at ${labs.epoch}, focused mid-drag ${midDrag}, after ${labs.stillFocused}`);
if (!labs.mapOk || !labs.marks) fails.push(`time travel map: loaded ${labs.mapOk}, ${labs.marks} dots in the Cisuralian (Dimetrodon's)`);
if (labs.out !== 1 || !labs.droneCard) fails.push(`send button sent ${labs.out} drones, drone card ${labs.droneCard}`);
if (labs.reports !== 1 || !labs.reportShown || labs.reportsAfter !== 0) fails.push(`trip reports: ${labs.reports} made, shown ${labs.reportShown}, ${labs.reportsAfter} after Done`);
if (!labs.closed) fails.push("the lab panel's close button left it open");
if (!labs.stoneLocked) fails.push("locked fences not greyed out in the menu");
const okMenu = menu.plants === "false Cycad $90|true ??? |true Monkey Puzzle 40%|false Monkey Puzzle $200" && menu.periods && menu.herds && menu.shelf && !menu.gateBefore && menu.picked === "fence:stone" && menu.pressed === "true" && menu.afterEsc1 === "select" && menu.shelfStill && menu.closed && menu.shopPrice && menu.gateOn && menu.crossCursor && menu.dropOnTab && menu.dropOnClose && menu.dropOnSwitch;
if (!okMenu) fails.push("build menu: " + JSON.stringify(menu));
const panel = await page.textContent("#side");
if (!/Exhibit/.test(panel || "")) fails.push("exhibit panel did not open: " + (panel || "").slice(0, 200));


// Rotated building art: exercise the real renderer and image loading for all guest types.
const buildingArt = await page.evaluate(async () => {
  const { draw } = await import("./src/view/renderer.js");
  const { newPark } = await import("./src/sim/world.js");
  const { BUILDINGS } = await import("./src/sim/data.js");
  const w = newPark(7); w.setSandbox(true);
  const types = ["restroom", "burger", "plush", "bench", "bin", "infoboard", "parkmap"];
  for (let row = 0; row < types.length; row++) for (let rot = 0; rot < 4; rot++) w.place(types[row], 10 + rot * 5, 10 + row * 4, rot);
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext("2d"), original = ctx.drawImage, cam = { x: 0, y: 0, zoom: 2 };
  let calls = [];
  ctx.drawImage = function(im, ...args) {
    if (im.src) calls.push({ path: new URL(im.src).pathname, mirrored: this.getTransform().a < 0, alpha: this.globalAlpha });   // the ground is a canvas, not a sprite
    return original.call(this, im, ...args);
  };
  const render = view => { calls = []; draw(ctx, w, cam, view || {}); return calls; };
  // The renderer loads its images lazily; wait for all twenty placed instances and the entrance to draw sprites.
  for (let n = 0; n < 100 && render().length !== 21; n++) await new Promise(r => setTimeout(r, 10));
  const placed = render(), out = [];
  for (let row = 0; row < types.length; row++) {
    const type = types[row], def = BUILDINGS[type];
    const expected = [def.sprite, def.spriteSide, def.spriteBack, def.spriteSide];
    for (let rot = 0; rot < 4; rot++) {
      const actual = placed[row * 4 + rot];
      if (!actual || actual.path !== "/" + expected[rot] || actual.mirrored !== (rot === 3)) out.push(type + " facing " + rot);
      const b = w.state.buildings.find(b => b.type === type && b.rot === rot);
      const ghost = render({ ghost: { id: b.id, type, x: 35, y: 10, rot, ok: true } }).filter(c => c.alpha < 1);
      if (ghost.length !== 1 || ghost[0].path !== "/" + expected[rot] || ghost[0].mirrored !== (rot === 3)) out.push(type + " ghost " + rot);
      if (!ctx.getTransform().isIdentity || ctx.globalAlpha !== 1) out.push("canvas state leaked");
    }
  }
  return out;
});
if (buildingArt.length) fails.push("building art: " + buildingArt.join(", "));

// Ground art: a pond gets its sheet's bank, and the ground is painted again when the water goes.
const ground = await page.evaluate(async () => {
  const { groundCanvas } = await import("./src/view/ground.js");
  const { newPark } = await import("./src/sim/world.js");
  const w = newPark(7); w.setSandbox(true);
  const pond = [[10, 10], [11, 10], [10, 11], [11, 11]];
  w.paint("water:shallow", pond);
  const colors = () => new Set(new Uint32Array(groundCanvas(w).getContext("2d").getImageData(152, 152, 48, 48).data.buffer)).size;
  let wet = 0;
  for (let n = 0; n < 100 && (wet = colors()) < 8; n++) await new Promise(r => setTimeout(r, 10));
  const blue = () => { const [r, , b] = groundCanvas(w).getContext("2d").getImageData(176, 176, 1, 1).data; return b > r + 12; };
  // Moving water: something is drawn on the pond over a few seconds, and nothing once it's gone.
  const { drawWater } = await import("./src/view/ground.js"), c = document.createElement("canvas"); c.width = c.height = 320;
  const moves = () => { const x = c.getContext("2d"); x.clearRect(0, 0, 320, 320); for (let t = 0; t < 15; t += 0.2) drawWater(x, w, t, { x: 0, y: 0, w: 320, h: 320 }, X => X, Y => Y, 1); return x.getImageData(0, 0, 320, 320).data.some(v => v); };
  const before = blue(), moving = moves(); w.paint("water:none", pond);
  return { wet, before, moving, after: blue(), still: !moves() };
});
if (ground.wet < 8 || !ground.before || ground.after || !ground.moving || !ground.still) fails.push("ground art: " + JSON.stringify(ground));

const shot = process.argv.indexOf("--shot");
if (shot > 0) await page.screenshot({ path: process.argv[shot + 1] });
// Naming an exhibit by typing, and the mark over a damaged fence.
await page.evaluate(() => { const { ui, world: w } = window.__ppt; ui.closePanel(); ui.selectedEx = w.state.exhibits[0].id; ui.refresh(); });
const nameOf = () => page.evaluate(() => window.__ppt.world.state.exhibits[0].name);
const names = [];
for (const [text, how] of [["Dawn <b>Ridge", "Enter"], ["Not this", "Escape"], ["Sail Bay", "ok"], ["Fern Gully", "away"]]) {
  await page.click("#side [data-name]"); await page.keyboard.type(text); await page.waitForTimeout(400);   // it outlives the board's own refreshes
  if (how === "ok") await page.click("#side [data-name-ok]"); else if (how === "away") await page.click("#side .scene"); else await page.keyboard.press(how);
  await page.waitForTimeout(350); names.push(await nameOf(), await page.evaluate(() => document.querySelector("#side h2")?.textContent));
}
if (names.join("|") !== "Dawn <b>Ridge|Dawn <b>Ridge|Dawn <b>Ridge|Dawn <b>Ridge|Sail Bay|Sail Bay|Fern Gully|Fern Gully") fails.push("naming an exhibit: " + names.join("|"));
// Naming an animal on its own page, where its traits show.
await page.evaluate(() => { const { ui, world: w } = window.__ppt, a = w.state.animals.find(a => a.ex && !a.crated && !a.escaped); ui.closePanel(); ui.selected = a; ui.info = true; ui.refresh(); });
await page.click("#side [data-name]"); await page.keyboard.type("Biscuit <i>"); await page.waitForTimeout(400); await page.keyboard.press("Enter"); await page.waitForTimeout(350);
const pet = await page.evaluate(() => { const { ui } = window.__ppt, a = ui.selected; return [a.name, document.querySelector("#side h2")?.textContent, document.querySelectorAll("#side .in .what").length === a.traits.length].join("|"); });
if (pet !== "Biscuit <i>|Biscuit <i>|true") fails.push("naming an animal: " + pet);
const pals = await page.evaluate(() => {
  const { ui, world: w } = window.__ppt, a = ui.selected, b = w.state.animals.find(b => b !== a && b.sp === a.sp && b.ex === a.ex), k = [a.id, b.id].sort((x, y) => x - y).join(":");
  w.state.bonds[k] = { v: 90, c: 1, apart: 0 }; ui.refresh(); return [b.id, document.querySelectorAll("#side .pal").length > 0];
});
if (process.argv.includes("--pet")) await page.evaluate(() => { document.getElementById("side").scrollTop = 400; });
if (process.argv.includes("--pet")) await page.screenshot({ path: process.argv[process.argv.indexOf("--pet") + 1] });
await page.click(`#side .pal[data-pick-animal="${pals[0]}"]`); await page.waitForTimeout(300);
if (!pals[1] || await page.evaluate(() => window.__ppt.ui.selected.id) !== pals[0]) fails.push("going to a friend");
await page.evaluate(() => { const { ui, world: w } = window.__ppt; ui.closePanel(); ui.selectedEx = w.state.exhibits[0].id; ui.refresh(); });
const mark = await page.evaluate(() => {
  const { ui, world: w } = window.__ppt, e = w.state.exhibits[0], f = w.derived.ex.get(e.id).fences[3], count = () => document.querySelectorAll("#bubbles .bad").length, was = w.state.grid.cond[f];
  for (const i of w.derived.ex.get(e.id).fences) w.state.grid.cond[i] = 100; ui.refresh();   // the park has been running: one may have worn down already
  const before = count(); w.state.grid.cond[f] = 5; ui.refresh(); const during = count(), flagged = /Damaged fence/.test(document.getElementById("side").textContent);
  w.state.grid.cond[f] = was; ui.refresh(); return [before, during, flagged, count()];
});
if (mark.join() !== "0,1,true,0") fails.push("damaged fence mark: " + mark);

// Tap a guest for their page, the stars for the park's prestige, the guest count for what guests think, and thoughts over the crowd.
const crowd = await page.evaluate(() => {
  const { ui, world: w, cam } = window.__ppt, s = w.state, side = document.getElementById("side"), out = {}, speed = ui.speed; ui.speed = 0; ui.closePanel(); ui.setTool("select");
  w.advance((420 - s.clock + 720) % 720); const m = s.guests.find(x => x.saw.length), c = ui.canvas, r = c.getBoundingClientRect(), k = cam.zoom / (window.devicePixelRatio || 1);
  if (!m) return { none: true };
  const was = [m.x, m.y]; [m.x, m.y] = [6.5, 6.5]; cam.x = -40; cam.y = -80;   // alone in the corner
  const at = { clientX: r.left + (m.x * 16 - cam.x) * k, clientY: r.top + (m.y * 16 - 14 - cam.y) * k, pointerId: 1, bubbles: true };
  c.dispatchEvent(new PointerEvent("pointerdown", at)); c.dispatchEvent(new PointerEvent("pointerup", at));
  out.page = ui.guest === m.id && /Visit so far/.test(side.textContent) && side.querySelectorAll("[data-see]").length > 0; out.text = side.textContent.slice(0, 80);
  side.querySelector("[data-see]").click(); out.sees = ui.selectedEx === m.saw[0].ex; [m.x, m.y] = was;
  document.getElementById("h-stars").closest("button").click(); out.prestige = ["Score", "Animal appeal", "Guests' own rating", "For "].every(t => side.textContent.includes(t)) && side.querySelectorAll(".part").length === 2;
  document.getElementById("h-guests").closest("button").click(); out.board = /Loved/.test(side.textContent) && /Yesterday/.test(side.textContent);
  ui.closePanel(); ui.openGuest(m.id); s.guests = s.guests.filter(x => x !== m); ui.refresh(); out.goneHome = side.innerHTML === "";
  const x = s.guests.find(q => q.plan !== "protest") || s.guests[0]; if (x.plan === "protest") x.plan = ""; x.kill = { how: "gasp", by: "dime", until: 1e9 }; cam.x = x.x * 16 - 300; cam.y = x.y * 16 - 200; ui.refresh(); out.bubbles = document.querySelectorAll("#bubbles .sm").length; x.kill = null; ui.speed = speed; return out;
});
if (!crowd.page || !crowd.sees || !crowd.prestige || !crowd.board || !crowd.goneHome || !crowd.bubbles) fails.push("guests: " + JSON.stringify(crowd));

// Taps go by a building's picture: its roof, past its footprint; between a tower's legs too, but not the ground beside it. The nearest wins.
const taps = await page.evaluate(async () => {
  const { newPark } = await import("./src/sim/world.js"), { buildingUnder } = await import("./src/view/renderer.js"), { BUILDINGS } = await import("./src/sim/data.js");
  const w = newPark(7), s = w.state; w.setSandbox(true); const why = [w.place("taco", 10, 20, 1), w.place("pizza", 10, 23, 3), w.place("tower", 20, 23), w.place("burger", 20, 18, 0)];
  for (const t of ["taco", "pizza", "tower", "burger"]) for (const k of ["sprite", "spriteSide"]) if (BUILDINGS[t][k]) await new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = BUILDINGS[t][k]; });
  const at = (x, y) => { const h = buildingUnder(s, x, y); return h ? h.b.type : ""; }, until = performance.now() + 5000;
  while (!["taco", "tower"].every((t, k) => at([192, 352][k], [360, 400][k])) && performance.now() < until) await new Promise(r => setTimeout(r, 50));
  return why.concat(at(192, 320 - 12), at(192, 368 - 12), at(192, 340), at(352, 416 - 120), at(352, 416 - 60), at(300, 400), at(162, 320 - 22)).join("|");
});
if (taps !== "||||taco|pizza|taco|tower|tower||") fails.push("taps on buildings: " + taps);

// Weather: each kind changes the picture and shows in the bar, snow lies on the ground but not on the paths, and the sim never notices.
const air = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, { draw } = await import("./src/view/renderer.js"), { forceWeather } = await import("./src/view/weather.js"), c = document.getElementById("view"), ctx = c.getContext("2d");
  const speed = ui.speed, clock = w.state.clock, g = w.state.grid; ui.speed = 0; w.state.clock = 360;
  const before = JSON.stringify([w.state.seed, w.state.animals.length, w.state.money]);
  const path = g.struct.findIndex((s, i) => s === 1 && g.struct[i + 1] === 1 && g.struct[i - 1] === 1), at = i => ctx.getImageData(Math.round(((i % g.w) * 16 + 8 - cam.x) * cam.zoom), Math.round((((i / g.w) | 0) * 16 + 8 - cam.y) * cam.zoom), 1, 1).data.slice(0, 3).join();
  const look = f => { forceWeather({ kind: "", amount: 0, cover: 0, ...f }); draw(ctx, w, cam, {}); ui.refresh(); const d = ctx.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 40) n = (n * 31 + d[i] * 7 + d[i + 1]) | 0; return [n, document.getElementById("h-sky").dataset.is, at(path)]; };
  const out = { clear: look({}), rain: look({ kind: "rain", amount: 0.8 }), snow: look({ kind: "snow", amount: 0.8 }), fog: look({ kind: "fog", amount: 0.8 }), storm: look({ kind: "storm", amount: 0.8 }), lying: look({ cover: 1 }) };
  out.same = before === JSON.stringify([w.state.seed, w.state.animals.length, w.state.money]);
  forceWeather({ kind: "" }); w.state.clock = clock; ui.speed = speed; ui.refresh(); return out;
});
if (new Set(["clear", "rain", "snow", "fog", "storm", "lying"].map(k => air[k][0])).size !== 6 || ["rain", "snow", "fog", "storm"].some(k => air[k][1] !== k) || air.clear[1] !== "sun" || air.lying[2] !== air.clear[2] || !air.same) fails.push("weather: " + JSON.stringify(air));
// Day and night: the same view is darker at night, the lamps are found, and the bar shows the moon.
const sky = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, { draw } = await import("./src/view/renderer.js"), { lampsOf } = await import("./src/view/light.js"), c = document.getElementById("view"), ctx = c.getContext("2d");
  const keep = w.state.clock, speed = ui.speed; ui.speed = 0;
  const look = hour => {
    w.state.clock = hour * 30; draw(ctx, w, cam, ui.view); ui.refresh();
    const d = ctx.getImageData(0, 0, c.width, c.height).data; let sum = 0; for (let i = 0; i < d.length; i += 404) sum += d[i] + d[i + 1] + d[i + 2];
    return [sum / (d.length / 404) / 3, document.getElementById("h-sky").dataset.is, document.getElementById("h-clock").textContent];
  };
  const out = { noon: look(12), night: look(23), lamps: lampsOf(w).length }; w.state.clock = keep; ui.speed = speed; ui.refresh(); return out;
});
if (!(sky.night[0] < sky.noon[0] * 0.8) || sky.noon[1] !== "sun" || sky.night[1] !== "moon" || sky.noon[2] !== "12:00 PM" || sky.night[2] !== "11:00 PM" || !sky.lamps) fails.push("day and night: " + JSON.stringify(sky));

// The temperature in the bar is the sim's, sits between the sky and the day, and a tap switches its unit.
const temp = await page.evaluate(async () => {
  const { ui, world: w } = window.__ppt, { degrees } = await import("./src/sim/weather.js"), { day, clock } = w.state, speed = ui.speed, el = document.getElementById("h-temp"); ui.speed = 0;
  w.state.day = 26; w.state.clock = 90; ui.refresh(); const f = degrees(w.state), out = { f, F: el.textContent, before: el.previousElementSibling.id, after: el.nextElementSibling.textContent };
  el.click(); out.C = el.textContent; el.click(); out.back = el.textContent; Object.assign(w.state, { day, clock }); ui.speed = speed; ui.refresh(); return out;
});
if (temp.F !== temp.f + "°F" || temp.C !== Math.round((temp.f - 32) / 1.8) + "°C" || temp.back !== temp.F || temp.before !== "h-sky" || temp.after !== "Day 26") fails.push("temperature: " + JSON.stringify(temp));

// A filter between two tanks: its panel names both, and a tap on the other one hooks it up there.
const tanks = await page.evaluate(() => {
  const { ui, world: w, cam } = window.__ppt, s = w.state; s.sandbox = true; s.science.done.push("fence:aquarium", "fence:lagoon", "water:filter"); ui.speed = 0;
  const ring = (x0, y0, x1, y1) => { const o = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (x === x0 || x === x1 || y === y0 || y === y1) o.push([x, y]); return o; };
  const have = new Set(s.exhibits.map(e => e.id)), fresh = () => { const e = s.exhibits.find(e => !have.has(e.id)); have.add(e.id); return e; }, why = [];
  why.push(w.paint("fence:lagoon", ring(20, 60, 29, 69))); const a = fresh(); why.push(w.setBiome(a.id, "sea"), w.place("filter", 30, 64)); const f = s.buildings.find(b => b.type === "filter"), wide = s.grid.bld.filter(v => v === f.id).length && Math.max(...[...s.grid.bld.keys()].filter(i => s.grid.bld[i] === f.id).map(i => i % s.grid.w)) - 29;
  why.push(w.paint("fence:lagoon", ring(30 + wide, 60, 39 + wide, 69))); const b = fresh(); why.push(w.setBiome(b.id, "sea"));
  ui.closePanel(); ui.selectedBld = f.id; ui.lastPanel = ""; ui.refresh(); cam.zoom = 2; cam.x = 16 * 16; cam.y = 56 * 16;
  const on = () => [...document.querySelectorAll("#side [data-tank]")].map(x => [Number(x.dataset.tank), x.getAttribute("aria-pressed")]).map(p => p[1]).join();
  const out = { why: why.filter(Boolean), before: on() }; document.querySelector(`#side [data-tank="${b.id}"]`).click(); ui.refresh(); return { ...out, after: on(), hooked: f.tank === b.id };
});
if (tanks.why.length || tanks.before !== "true,false" || tanks.after !== "false,true" || !tanks.hooked) fails.push("filter between two tanks: " + JSON.stringify(tanks));

// A finger placing: a tap sets the ghost down and builds nothing, dragging it moves it, Cancel drops it, Place or a tap on it builds it. The grid shows with a build tool only.
const finger = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, { placedDecor } = await import("./src/sim/decor.js");
  ui.closePanel(); ui.setTool("select"); cam.zoom = 2; cam.x = 4 * 16; cam.y = 66 * 16; w.state.money += 5000;
  const send = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, pointerType: "touch", button: 0, bubbles: true }));
  const tap = (x, y) => { send("pointerdown", x, y); send("pointerup", x, y); send("pointerleave", x, y); }, n = () => w.state.buildings.length, at = () => ui.ghost && [ui.ghost.x, ui.ghost.y].join(), had = n(), out = { off: ui.view.grid };
  ui.setTool("place:burger"); out.grid = ui.view.grid; tap(12, 76); out.held = at() === "11,75" && n() === had && !!document.querySelector("#held [data-put]");
  send("pointerdown", 12, 76); send("pointermove", 15, 78); send("pointerup", 15, 78); send("pointerleave", 15, 78); out.carried = at() === "14,77" && n() === had; await new Promise(r => setTimeout(r, 300)); out.stays = at() === "14,77";
  document.querySelector("#held [data-drop]").click(); out.dropped = !ui.ghost && !document.querySelector("#held button") && n() === had;
  tap(12, 76); document.querySelector("#held [data-put]").click(); const b = w.state.buildings.at(-1); out.placed = n() === had + 1 && b.x === 11 && b.y === 75 && !ui.ghost;
  tap(12, 76); out.red = !ui.ghost.ok && document.querySelector("#held [data-put]").disabled; tap(12, 76); out.refused = n() === had + 1 && !!ui.ghost;
  ui.setTool("decor:fern"); out.cleared = !ui.ghost; const g = w.state.grid, i = 80 * g.w + 20; tap(20, 80); const first = !placedDecor(g, i); tap(20, 80); out.fern = first && !!placedDecor(g, i);
  ui.setTool("select"); return out;
});
if (finger.off || Object.entries(finger).some(([k, v]) => k !== "off" && !v)) fails.push("placing with a finger: " + JSON.stringify(finger));

// Grid: the building starts in view, the pad walks and turns it, holding an arrow goes on stepping, and after Place the next step lands beside it.
const walk = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), at = () => [ui.ghost.x, ui.ghost.y], n = () => w.state.buildings.length, had = n(), out = {};
  cam.zoom = 2; cam.x = 4 * 16; cam.y = 66 * 16; w.state.money += 9000;
  const step = s => $(`#held [data-step="${s}"]`).click(), by = (s, dx, dy) => { const [x, y] = at(); step(s); const [u, v] = at(); return u - x === dx && v - y === dy; };
  ui.setTool("place:burger"); out.plain = !ui.ghost; $("[data-grid]").click(); out.up = !!ui.ghost && !!$("#held .pad") && n() === had;
  out.steps = by("1,0", 1, 0) && by("-1,0", -1, 0) && by("0,-1", 0, -1) && by("0,1", 0, 1);
  const r0 = ui.ghost.rot; step("right"); out.right = ui.ghost.rot === ((r0 + 1) & 3); step("left"); step("left"); out.left = ui.ghost.rot === ((r0 + 3) & 3); step("right");
  const x0 = ui.ghost.x; $('#held [data-step="1,0"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); await wait(700); window.dispatchEvent(new PointerEvent("pointerup")); const x1 = ui.ghost.x; await wait(250); out.repeats = x1 - x0 >= 3 && ui.ghost.x === x1;
  ui.hold([24, 86]); const [px, py] = at(); $("#held [data-put]").click(); const b = w.state.buildings.at(-1); out.placed = n() === had + 1 && b.x === px && b.y === py && !ui.ghost && !!$("#held .pad") && $("#held [data-put]").disabled;
  step("1,0"); out.beside = ui.ghost.x === px + 4 && ui.ghost.y === py;
  for (let k = 0; k < 60; k++) step("1,0"); const s = (ui.ghost.x * 16 - cam.x) * cam.zoom / (window.devicePixelRatio || 1); out.follows = s > 0 && s < innerWidth;
  $("#held [data-drop]").click(); out.dropped = !ui.ghost && !$("#held button"); $("[data-grid]").click(); ui.setTool("select"); out.off = !ui.gridOn && !$("[data-grid]"); return out;
});
if (Object.values(walk).some(ok => !ok)) fails.push("grid pad: " + JSON.stringify(walk));

// Grid with the Move tool: a tap picks a building up, the pad walks and turns it, Cancel leaves it be, Move puts it down.
const shift = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, $ = s => document.querySelector(s), c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, out = {}, b = w.state.buildings.at(-1), { x, y } = b, rot = b.rot || 0, money = w.state.money;
  cam.zoom = 2; cam.x = (x - 20) * 16; cam.y = (y - 12) * 16;
  const at = () => ({ clientX: r.left + ((b.x + 1.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((b.y + 2.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, pointerType: "touch", button: 0, bubbles: true }), tap = () => { for (const t of ["pointerdown", "pointerup", "pointerleave"]) c.dispatchEvent(new PointerEvent(t, at())); }, step = s => $(`#held [data-step="${s}"]`).click();
  ui.setTool("move"); $("[data-grid]").click(); out.waits = !ui.ghost; tap(); out.lifted = !!ui.ghost && ui.ghost.id === b.id && !!$("#held .pad");
  step("1,0"); step("0,1"); out.walked = ui.ghost.x === x + 1 && ui.ghost.y === y + 1 && ui.ghost.ok && b.x === x && b.y === y; $("#held [data-drop]").click(); out.kept = !ui.ghost && b.x === x && b.y === y;
  tap(); step("1,0"); step("right"); await new Promise(r => setTimeout(r, 300)); $("#held [data-put]").click(); out.moved = b.x === x + 1 && b.y === y && b.rot === ((rot + 1) & 3) && !ui.ghost && !$("#held button") && w.state.money >= money;
  $("[data-grid]").click(); out.off = !ui.gridOn; ui.setTool("select"); return out;
});
if (Object.values(shift).some(ok => !ok)) fails.push("grid pad with Move: " + JSON.stringify(shift));

// An open board has nothing of the build tools on top of it, on a phone or a desktop, and they're back when it closes.
for (const [width, height] of [[390, 664], [768, 1024], [800, 700], [1280, 800]]) {
  await page.setViewportSize({ width, height });
  const over = await page.evaluate(async () => {
    const { ui } = window.__ppt, out = [], bits = () => ["stat", "turn", "held"].map(id => document.getElementById(id)).filter(e => e.offsetParent && e.textContent);
    if (!ui.gridOn) ui.toggleGrid();
    for (const tool of ["move", "place:burger"]) for (const board of ["park", "money", "messages", "labs", "prestige", "guests", "staff", "research"]) {
      ui.closePanel(); if (ui.tool !== tool) ui.setTool(tool); const before = bits().length; ui.openBoard(board); await new Promise(r => setTimeout(r, 20));
      const s = document.getElementById("side").getBoundingClientRect(), hit = ui.tool !== "select" && bits().some(e => { const q = e.getBoundingClientRect(); return s.height && q.left < s.right && q.right > s.left && q.top < s.bottom && q.bottom > s.top; });
      ui.closePanel(); if (hit || !before || ui.tool === tool && !bits().length) out.push([tool, board, hit, before].join(" "));
    }
    ui.setTool("select"); ui.toggleGrid(); return out;
  });
  if (over.length) fails.push(`build tools over a board at ${width} px: ` + over.join("; "));
}
await page.setViewportSize({ width: 1280, height: 800 });

// The ghost of a path and a fence: it follows the cursor and the drag, skips a fence in the way, draws, and lays nothing until let go.
const sketch = await page.evaluate(async () => {
  const { ui, world: w, cam } = window.__ppt, g = w.state.grid, c = document.getElementById("view"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, frame = () => new Promise(r => setTimeout(r, 300));
  const send = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { clientX: r.left + ((x + 0.5) * 16 - cam.x) * cam.zoom / dpr, clientY: r.top + ((y + 0.5) * 16 - cam.y) * cam.zoom / dpr, pointerId: 1, button: 0, bubbles: true }));
  const out = {}, had = g.struct.join();
  ui.closePanel(); cam.zoom = 2; cam.x = 16 * 16; cam.y = 56 * 16;
  ui.setTool("path"); send("pointermove", 25, 72); out.hover = ui.sketch.on.size; out.quiet = ui.sketch.price; await frame();
  send("pointerdown", 25, 71); send("pointermove", 25, 67); out.path = [ui.sketch.on.size, ui.sketch.blocked.size]; out.price = ui.sketch.price; const booked = w.state.books.today.build || 0; await frame(); out.kept = g.struct.join() === had;
  send("pointerup", 25, 67); out.paid = "$" + (w.state.books.today.build - booked); out.wall = g.struct[69 * g.w + 25];
  for (const f of ["hedge", "lagoon"]) { ui.setTool("fence:" + f); send("pointerdown", 20, 72); send("pointermove", 24, 76); out[f] = ui.sketch.on.size; await frame(); send("pointercancel", 24, 76); }
  // Dragged back to where it began, it turns red and letting go builds nothing; out again and it builds; a plain tap lays one tile.
  const now = () => g.struct.join(), spent = () => w.state.books.today.build || 0;
  out.cancel = [];
  for (const tool of ["path", "staffpath", "fence:hedge", "water:shallow"]) {
    ui.setTool(tool); const was = now() + g.water.join(), paid = spent(); send("pointerdown", 20, 73); const tap = !!ui.view.back; send("pointermove", 23, 75); send("pointermove", 20, 73);
    const red = !!ui.view.back && !(tool.startsWith("water") ? ui.previewOk : ui.sketch.ok); await frame(); send("pointerup", 20, 73); out.cancel.push(!tap && red && now() + g.water.join() === was && spent() === paid && !ui.preview && !ui.drag);
  }
  ui.setTool("path"); send("pointerdown", 20, 73); send("pointermove", 22, 73); send("pointermove", 20, 73); send("pointermove", 21, 73); send("pointerup", 21, 73); out.again = [20, 21, 22].map(x => g.struct[73 * g.w + x]).join();
  send("pointerdown", 20, 75); send("pointerup", 20, 75); out.tap = g.struct[75 * g.w + 20];
  // Bulldoze the same: back to the start keeps it all, a tap takes one tile.
  const two = () => [20, 21].map(x => g.struct[73 * g.w + x]).join();
  ui.setTool("bulldoze"); send("pointerdown", 20, 73); send("pointermove", 21, 73); const marked = ui.preview.length; send("pointermove", 23, 76); const box = JSON.stringify(ui.view.box) === "[[20,73],[23,76]]"; await frame(); send("pointermove", 20, 73); const white = box && !ui.view.box && !!ui.view.back && ui.previewOk === true; await frame(); send("pointerup", 20, 73);
  out.spared = [marked, white, two(), !!ui.asking].join(); send("pointerdown", 20, 73); send("pointerup", 20, 73); out.razed = two();
  ui.setTool("select"); out.gone = ui.preview === null; return out;
});
if (sketch.hover !== 1 || sketch.quiet || !sketch.price || sketch.price !== sketch.paid || sketch.path[0] !== 2 || !sketch.kept || sketch.wall !== 2 || sketch.hedge !== 16 || sketch.lagoon !== 16 || sketch.cancel.some(ok => !ok) || sketch.again !== "1,1,0" || sketch.tap !== 1 || sketch.spared !== "2,true,1,1,false" || sketch.razed !== "0,1" || !sketch.gone) fails.push("fence and path ghosts: " + JSON.stringify(sketch));

await browser.close(); server.close();
if (fails.length) { console.log(fails.join("\n")); process.exit(1); }
console.log("smoke ok", JSON.stringify(result));
