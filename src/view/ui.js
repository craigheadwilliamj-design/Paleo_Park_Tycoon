// The top bar, the word under it, the board on the right and mouse, touch and keyboard input. The build menu is menu.js, the boards' HTML
// panels.js and labs.js, what floats over the map overlay.js. Every change goes through a world command;
// a refused command shows its reason in the tool bar.
import { weatherAt } from "./weather.js";
import { degrees } from "../sim/weather.js";
import { hourOf, isDay } from "../sim/day.js";
import { TILE } from "./display.js";
import { BUILDINGS, DECOR, SPECIES } from "../sim/data.js";
import { hash } from "../sim/decor.js";
import { PRICE } from "../sim/config.js";
import { bldSize, nextRot, turns, FACING } from "../sim/grid.js";
import { uncrateProblem, penProblem } from "../sim/animals.js";
import { preyWarning } from "../sim/hunts.js";
import { bodyBox, buildingUnder, personBox, pictureOf } from "./renderer.js";
import { spotOf } from "../sim/seats.js";
import { sellPrice } from "../sim/world.js";
import { BuildMenu, TOOL_KIND } from "./menu.js";
import { pointsFull } from "../sim/science.js";
import { researchHtml, pointsText } from "./research.js";
import { labHtml, labAction, labLive, labBind, sellBtn } from "./labs.js";
import { priceOf } from "../sim/shops.js";
import { afford, isClosed } from "../sim/money.js";
import { exhibitPanel, animalPage, buildingPanel, staffPanel, personPage, guestPage, prestigePanel, guestsPanel, moneyPanel, messagesPanel, labsPanel, parkPanel, closedPanel } from "./panels.js";
import { Overlay } from "./overlay.js";
import { arrow, bend, esc, fmtMoney, fmtTemp, ico } from "./icons.js";
export { esc };

const BOARDS = { staff: staffPanel, prestige: prestigePanel, guests: guestsPanel, money: moneyPanel, messages: messagesPanel, labs: labsPanel, park: parkPanel, research: researchHtml };
const SKETCHED = tool => tool === "path" || tool === "staffpath" || tool.startsWith("fence:");   // the paint tools with a ghost
const hasPanel = b => { const d = BUILDINGS[b.type]; return !!(d.lab || d.serves || d.cleans || d.climate || b.stock); };
const SPEEDS = [0, 1, 4, 10];   // the top bar's speed buttons, times normal speed (main.js); 0 is pause
const UNIT_KEY = "ppt2-unit";   // which unit this browser shows the temperature in: a taste, not part of the park
const GRID_KEY = "ppt2-grid", savedGrid = () => { try { return localStorage.getItem(GRID_KEY) === "1"; } catch (e) { return false; } };
const savedUnit = () => { try { return localStorage.getItem(UNIT_KEY) === "C" ? "C" : "F"; } catch (e) { return "F"; } };
const $ = id => document.getElementById(id);
const fmtClock = c => { const t = hourOf(c), h = Math.floor(t), m = Math.floor((t % 1) * 6 + 1e-6) * 10; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

export class UI {
  constructor(world, canvas, cam, hooks) {
    this.world = world; this.canvas = canvas; this.cam = cam; this.hooks = hooks;
    this.gridOn = savedGrid(); this.tool = "select"; this.drag = null; this.hover = null; this.preview = null; this.previewOk = true; this.sketch = null; this.ghost = null;
    this.selected = null; this.person = 0; this.selectedEx = 0; this.selectedBld = 0; this.speed = 1; this.lastPanel = null;
    this.unit = savedUnit(); this.board = ""; this.info = false; this.exView = ""; this.sellAsk = 0; this.fireAsk = 0; this.buyInto = 0;
    this.buildTools(); this.bindInput();
    this.overlay = new Overlay(this, $("faces"), $("over"));
    for (const id of ["side", "over", "faces"]) $(id).addEventListener("pointerdown", () => { this.pressing = true; });
    const up = () => { if (this.pressing) setTimeout(() => { this.pressing = false; }, 0); };   // after the click lands
    window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
  }
  get small() { return window.innerWidth <= 760; }
  // How much of the map's right side the open board covers (on a phone it comes up from the bottom instead).
  sideWidth() { return this.small || !this.lastPanel ? 0 : $("side").offsetWidth + 16; }
  get view() { return { grid: !["click", "buy"].includes(TOOL_KIND[this.tool]), box: this.drag && this.tool === "bulldoze" && !this.drag.back && [this.drag.from, this.drag.to], back: this.drag && this.drag.back && this.drag.from, preview: this.preview, previewOk: this.previewOk, sketch: this.sketch, ghost: this.ghost, hover: this.hover, selected: this.ringOn ? null : this.selected, selectedEx: this.selectedEx, selectedBld: this.selectedBld, staff: this.person, guest: this.guest }; }

  say(why) { $("why").textContent = why || ""; clearTimeout(this.whyT); if (why) this.whyT = setTimeout(() => ($("why").textContent = ""), 2500); }

  // The word under the top bar: why a click was refused, the money back while bulldozing, a yes/cancel when it asks.
  buildTools() {
    const bar = $("tools");
    bar.innerHTML = `<span id="why"></span><span id="stat"></span><span id="turn"></span><span id="held"></span><span id="ask"></span>`;
    bar.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.yes !== undefined) { const go = this.asking; this.cancelAsk(); if (go) go(); }
      if (b.dataset.no !== undefined) this.cancelAsk();
      if (b.dataset.turn !== undefined) this.turn(1);
      if (b.dataset.put !== undefined) this.putHeld();
      if (b.dataset.drop !== undefined) this.dropHeld();
      if (b.dataset.grid !== undefined) this.toggleGrid();
      if (b.dataset.step && !e.detail) this.step(b.dataset.step);   // from the keyboard; a press steps as it lands, below
    };
    // A pad button steps when pressed and goes on stepping while it's held down.
    bar.addEventListener("pointerdown", e => {
      const b = e.target.closest("[data-step]"); if (!b || b.disabled || e.button) return;
      const go = () => this.step(b.dataset.step); this.stopSteps(); go();
      if (b.dataset.step.includes(",")) this.stepT = setTimeout(() => { this.stepT = setInterval(go, 110); }, 350);
    });
    for (const ev of ["pointerup", "pointercancel", "blur"]) window.addEventListener(ev, () => this.stopSteps());
    this.menu = new BuildMenu($("build"), {
      pick: tool => this.pickTool(tool),
      act: d => { if (d.hire) { this.say(this.world.hire(Number(d.hire))); this.refresh(); } else if (d.genome) this.say("Clone it at the Genetics Lab."); },
      opened: cat => { this.cancelAsk(); if (cat !== "animals") this.buyInto = 0; if (cat === "staff") this.openBoard("staff"); else if (this.board === "staff") this.closePanel(); },
    });
  }
  // A card on the shelf: an animal card goes straight into the pen whose Add animal opened the shelf.
  pickTool(tool) {
    if (tool.startsWith("buy:") && this.buyInto && this.selectedEx === this.buyInto) { this.buy(tool.slice(4), this.buyInto); return; }
    this.setTool(tool);
  }
  // Pick a tool; picking the one already on goes back to Select. The cursor says which: an arrow for Select, a hand for Move, a crosshair to build.
  setTool(tool) {
    const next = tool === this.tool ? "select" : tool;
    if (next === this.tool && tool === "select") return;
    this.tool = next;
    this.cancelAsk(); this.dropHeld(); this.preview = null; this.ghost = null; this.drag = null; this.moving = null; this.rot = null; this.look = null; $("stat").textContent = "";
    if (this.tool !== "crate") this.dropId = 0;
    this.canvas.style.cursor = this.tool === "select" ? "default" : this.tool === "move" ? "grab" : "crosshair";
    this.menu.setTool(this.tool);
    this.turnBar(); if (this.walking) this.startWalk();
  }
  get placing() { return ["place", "decor"].includes(TOOL_KIND[this.tool]); }
  get walking() { return this.gridOn && (this.placing || this.tool === "move"); }
  get canTurn() { return this.lifted ? turns(BUILDINGS[this.lifted.type]) : this.placing && (TOOL_KIND[this.tool] === "decor" ? DECOR[this.tool.slice(6)].looks.length > 1 : turns(BUILDINGS[this.tool.slice(6)])); }
  // Beside the word: Turn (the pad has its own while Grid is on) and Grid.
  turnBar() {
    const turn = !this.canTurn || this.gridOn ? "" : TOOL_KIND[this.tool] === "place" ? `<button data-turn title="Turn it (R or right click)">Turn</button>` : `<button data-turn title="Another look (R or right click)">Next look</button>`;
    $("tools").classList.toggle("up", this.walking && !this.placing);   // clear of the Move button on a phone
    $("turn").innerHTML = this.placing || this.tool === "move" ? `${turn}<button data-grid aria-pressed="${this.gridOn}" title="Move it a tile at a time">Grid</button>` : "";
  }

  // Bulldoze: mark what would go and show the money back; a plan that asks first waits for Yes in the tool bar.
  doomed(tiles) {
    const plan = this.world.bulldozePlan(tiles);
    const doomed = this.world.planTiles(plan);
    this.preview = doomed.length ? doomed : null; this.previewOk = false;
    $("stat").textContent = doomed.length ? `${fmtMoney(plan.refund)} back` : "";
    return plan;
  }
  bulldoze(tiles) {
    const plan = this.world.bulldozePlan(tiles);
    if (!plan.ask) { this.say(this.world.bulldoze(tiles)); return; }
    this.ask(plan.ask, "Bulldoze", () => this.say(this.world.bulldoze(tiles)));
  }
  // A question in the tool bar: go runs on yes.
  ask(text, yes, go) {
    this.asking = go;
    $("ask").innerHTML = `${esc(text)} <button class="o" data-yes>${yes}</button><button data-no>Cancel</button>`;
  }
  cancelAsk() { if (this.asking) this.preview = this.ghost = null; this.asking = null; $("ask").innerHTML = ""; $("stat").textContent = ""; }

  // Move: press on a building to pick it up, drag it, let go to put it down. It turns red where it won't fit.
  buildingAt(t, at) { const b = this.hitAt(t, at); return b && !BUILDINGS[b.type].fixed ? b : null; }
  // The building under the pointer: by its picture (at, map px), roof and all, or by the tile it stands on, whichever is nearer.
  hitAt([x, y], at) {
    const g = this.world.state.grid, on = x >= 0 && y >= 0 && x < g.w && y < g.h && this.world.buildingOn(y * g.w + x) || null, pic = at && buildingUnder(this.world.state, ...at);
    return pic && !(on && on.y > pic.b.y) ? pic.b : on;
  }
  footprint(type, x, y, rot) { const [w, h] = bldSize(BUILDINGS[type], rot), out = []; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) out.push([xx, yy]); return out; }
  // With Grid on, a tap picks the building up and it waits (lifted, held) for the pad: Move puts it down, Cancel leaves it where it was.
  lift(t, at) {
    const b = this.pickUp(t, at); if (!b) return;
    this.dropHeld(); this.preview = null; this.lifted = { id: b.id, type: b.type, tank: b.tank, rot: b.rot || 0 };
    this.hold([b.x, b.y]); this.follow();
  }
  pickUp(t, at) {
    const b = this.buildingAt(t, at);
    if (!b) { const g = this.world.state.grid, id = t[0] >= 0 && t[1] >= 0 && t[0] < g.w && t[1] < g.h && g.bld[t[1] * g.w + t[0]]; this.say(id ? "Can't move that." : "Nothing to move."); }
    return b;
  }
  grab(t, at) {
    const b = this.pickUp(t, at); if (!b) return;
    this.moving = { id: b.id, type: b.type, dx: t[0] - b.x, dy: t[1] - b.y, x: b.x, y: b.y, rot: b.rot || 0, from: t, moved: false };
    this.moveGhost(t);
  }
  moveGhost(t) {
    const m = this.moving; if (!t) return;
    if (t[0] !== m.from[0] || t[1] !== m.from[1]) m.moved = true;
    m.x = t[0] - m.dx; m.y = t[1] - m.dy; this.preview = null; this.last = t;
    const why = this.world.spotProblem(m.type, m.x, m.y, m.id, m.rot);
    this.ghost = { id: m.id, tank: m.tank, type: m.type, x: m.x, y: m.y, rot: m.rot, ok: !why };
    $("stat").textContent = why || this.world.frontProblem(m.type, m.x, m.y, m.rot);
  }
  // Let go: a tap (no drag, no turn) turns the building a quarter turn where it stands; otherwise it goes down where the ghost is.
  putDown() {
    const m = this.moving; this.moving = null; this.ghost = null; $("stat").textContent = "";
    const b = this.world.state.buildings.find(b => b.id === m.id);
    this.say((!m.moved && b && m.rot === (b.rot || 0) ? this.world.rotateBuilding(m.id, 1) : this.world.moveBuilding(m.id, m.x, m.y, m.rot)) || this.idle(b));
  }
  // What a building that just went down is missing, for the status bar.
  idle(b) { const why = b && this.world.buildingProblem(b); return why ? `${BUILDINGS[b.type].name}: ${why}` : ""; }
  // R (Shift+R back), or the Turn button: turn the building being placed or carried a quarter turn. Placing, it faces a path on its own until turned.
  turn(dir) {
    if (this.lifted) { if (this.canTurn) { this.lifted.rot = nextRot(BUILDINGS[this.lifted.type], this.lifted.rot, dir); this.hold(this.last); } return; }
    const kind = this.moving ? this.moving.type : TOOL_KIND[this.tool] === "place" && this.tool.slice(6);
    if (kind && !turns(BUILDINGS[kind])) { $("stat").textContent = "Can't turn that."; return; }
    if (this.moving) {
      const m = this.moving, [w, h] = bldSize(BUILDINGS[m.type], (m.rot = nextRot(BUILDINGS[m.type], m.rot, dir)));
      m.dx = Math.min(m.dx, w - 1); m.dy = Math.min(m.dy, h - 1); m.moved = true; this.moveGhost(this.last || m.from); return;
    }
    if (TOOL_KIND[this.tool] === "decor") {
      const n = DECOR[this.tool.slice(6)].looks.length, t = this.held ? this.last : this.hover || this.last;
      this.look = ((this.ghost ? this.ghost.look : this.look ?? 0) + (dir < 0 ? n - 1 : 1)) % n;
      if (t) this.decorGhost(t);
      return;
    }
    if (TOOL_KIND[this.tool] !== "place") return;
    const t = this.held ? this.last : this.hover || this.last;
    const now = this.rot ?? (this.ghost ? this.ghost.rot : 0);
    this.rot = nextRot(BUILDINGS[this.tool] || {}, now, dir);
    if (t) this.placeGhost(t); else $("stat").textContent = `Faces ${FACING[this.rot]}.`;
  }
  // Right click turns whatever building is in hand: the placing ghost, the carried one, or (Move tool) the one under the cursor.
  // Anywhere else it still pans. Returns true when it turned something.
  rightTurn(t, back, at) {
    const dir = back ? -1 : 1;
    if (this.moving || this.lifted || this.placing) { this.turn(dir); return true; }
    const b = this.tool === "move" && this.buildingAt(t, at);
    if (!b) return false;
    this.say(this.world.rotateBuilding(b.id, dir)); this.moveHover(t, at); return true;
  }
  // Place: the building follows the cursor, centred the way click() puts it down, red with the reason where it won't go.
  // Facing: the player's turn (this.rot) or, until they turn it, toward a path (World.facing).
  placeCorner(type, [x, y], rot = this.rot ?? 0) { const [w, h] = bldSize(BUILDINGS[type], rot); return [x - Math.floor((w - 1) / 2), y - Math.floor((h - 1) / 2)]; }
  placeRot() { return this.rot ?? undefined; }
  placeGhost(t) {
    if (!t) { this.ghost = null; $("stat").textContent = ""; return; }
    this.last = t;
    const type = this.tool.slice(6), [x, y] = this.placeCorner(type, t), rot = this.world.facing(type, x, y, this.placeRot());
    const why = this.world.placeProblem(type, x, y, rot);
    this.ghost = { type, x, y, rot, ok: !why };
    $("stat").textContent = why || this.world.frontProblem(type, x, y, rot);
  }
  // A finger has no cursor to show the ghost under, so a tap sets the ghost down and it stays (held): drag it to move it, tap it or
  // press Place to build it there. A tap anywhere else brings it over; dragging the map still pans.
  aim(t) {
    const m = this.lifted;
    if (m) {   // t is its corner
      const why = this.world.spotProblem(m.type, t[0], t[1], m.id, m.rot); this.last = t; this.ghost = { ...m, x: t[0], y: t[1], ok: !why };
      $("stat").textContent = why || this.world.frontProblem(m.type, t[0], t[1], m.rot);
    } else if (TOOL_KIND[this.tool] === "decor") this.decorGhost(t); else this.placeGhost(t);
  }
  hold(t) {
    if (this.lifted && !this.world.state.buildings.some(b => b.id === this.lifted.id)) { this.dropHeld(); return; }   // gone meanwhile
    this.held = true; this.aim(t);
    const id = this.tool.slice(6), cost = this.lifted ? 0 : this.tool.startsWith("decor:") ? DECOR[id].price ?? PRICE.decor : BUILDINGS[id].price;
    const key = (step, pic, name, off) => `<button data-step="${step}" aria-label="${name}" title="${name}"${off ? " disabled" : ""}>${pic}</button>`, fixed = !this.canTurn;
    const pad = this.gridOn ? `<div class="pad">${key("left", bend(-1), "Turn left", fixed)}${key("0,-1", arrow(0, -1), "Up")}${key("right", bend(1), "Turn right", fixed)}${key("-1,0", arrow(-1, 0), "Left")}<span></span>${key("1,0", arrow(1, 0), "Right")}<span></span>${key("0,1", arrow(0, 1), "Down")}</div>` : "";
    const html = `${pad}<div class="put"><button class="o" data-put>${this.lifted ? "Move" : `Place ${fmtMoney(cost)}`}</button><button data-drop>Cancel</button></div>`;
    if (html !== this.heldHtml) $("held").innerHTML = this.heldHtml = html;   // left alone while it's the same, so a press isn't lost
    $("held").querySelector("[data-put]").disabled = !this.ghost.ok;
  }
  // Grid: the building starts in the middle of the map in view and a pad walks it a tile at a time, so no finger has to land on a tile.
  // Once it's placed the pad stays (ghost null, held still on), and the next step sets another one down right beside it.
  toggleGrid() {
    this.gridOn = !this.gridOn; try { localStorage.setItem(GRID_KEY, this.gridOn ? "1" : "0"); } catch (e) { /* storage can be unavailable */ }
    this.turnBar();
    if (this.lifted && !this.gridOn) this.dropHeld(); else if (this.held && this.ghost) { this.hold(this.last); this.follow(); } else if (this.gridOn) this.startWalk(); else { this.dropHeld(); $("stat").textContent = ""; }
  }
  startWalk() {
    if (!this.placing) { $("stat").textContent = "Pick a building."; return; }
    const k = (window.devicePixelRatio || 1) / this.cam.zoom;
    for (let n = 0; n < 2; n++) {   // twice: the pad takes some of the view once it's up
      const [l, t, r, b] = this.openMap(); this.hold(this.onMap([Math.floor(((l + r) / 2 * k + this.cam.x) / TILE), Math.floor(((t + b) / 2 * k + this.cam.y) / TILE)]));
    }
    this.follow();
  }
  onMap([x, y]) { const g = this.world.state.grid; return [Math.max(0, Math.min(g.w - 1, x)), Math.max(0, Math.min(g.h - 1, y))]; }
  step(way) {
    if (!this.held) return;
    if (way === "left" || way === "right") { this.turn(way === "left" ? -1 : 1); if (!this.lifted) this.hold(this.last); this.follow(); return; }
    const [dx, dy] = way.split(",").map(Number), def = BUILDINGS[this.tool.slice(6)], [w, h] = this.ghost || !def ? [1, 1] : bldSize(def, this.put);
    this.hold(this.onMap([this.last[0] + dx * w, this.last[1] + dy * h])); this.follow();
  }
  stopSteps() { clearTimeout(this.stepT); clearInterval(this.stepT); }
  // The part of the map nothing covers, in CSS px: left, top, right, bottom.
  openMap() {
    const c = this.canvas.getBoundingClientRect(), bar = $("tools").getBoundingClientRect(), low = [...document.querySelectorAll(".tray")].map(x => x.getBoundingClientRect()).find(q => q.height) || { height: 0 };   // the shelf that's open
    const t = this.small ? 104 : bar.bottom - c.top, b = Math.min(c.height, low.height ? low.top - c.top : c.height, this.small && bar.height ? bar.top - c.top : c.height);
    return [8, t, c.width - (this.small ? 56 : this.sideWidth() + 8), Math.max(t + 40, b - 8)];
  }
  // Keep the ghost in sight while it walks.
  follow() {
    const gh = this.ghost; if (!gh) return;
    const [l, t, r, b] = this.openMap(), k = this.cam.zoom / (window.devicePixelRatio || 1), [w, h] = gh.type ? bldSize(BUILDINGS[gh.type], gh.rot) : [1, 1];
    const fit = (at, size, off, lo, hi) => { const a = (at * TILE - off) * k, z = a + size * TILE * k; return z > hi && a > lo ? Math.min(z - hi, a - lo) / k : a < lo && z < hi ? Math.max(a - lo, z - hi) / k : 0; };
    this.cam.x += fit(gh.x, w, this.cam.x, l, r); this.cam.y += fit(gh.y, h, this.cam.y, t, b); this.hooks.clamp();
  }
  onHeld([x, y], [mx, my]) {
    const gh = this.ghost; if (!this.held || !gh) return false;
    const [w, h] = gh.type ? bldSize(BUILDINGS[gh.type], gh.rot) : [1, 1], pic = gh.type && pictureOf(gh);
    return x >= gh.x && y >= gh.y && x < gh.x + w && y < gh.y + h || !!pic && mx >= pic.x && my >= pic.y && mx < pic.x + pic.w && my < pic.y + pic.h;
  }
  putHeld() {
    if (!this.held) return;
    if (this.lifted) {
      const m = this.lifted, [x, y] = this.last, why = this.world.moveBuilding(m.id, x, y, m.rot);
      if (why) this.hold(this.last); else this.dropHeld();
      this.say(why || this.idle(this.world.state.buildings.find(b => b.id === m.id))); return;
    }
    const t = this.last, why = this.click(t, TOOL_KIND[this.tool]);
    this.put = this.ghost && this.ghost.rot;
    if (why) this.hold(t); else if (!this.gridOn) this.dropHeld(); else { this.ghost = null; $("stat").textContent = ""; $("held").querySelector("[data-put]").disabled = true; }
  }
  dropHeld() { if (this.held) { this.ghost = null; $("stat").textContent = ""; } this.held = false; this.carry = this.lifted = null; this.stopSteps(); $("held").innerHTML = this.heldHtml = ""; }
  // Fences and paths: what the tiles under the cursor or the drag would become, and the ones it can't go on. The renderer
  // draws ui.sketch only while its tiles are the preview.
  sketchTiles(tiles) {
    const w = this.world, plan = w.paintPlan(this.tool, tiles), broke = plan.ops.size && !afford(w.state, plan.cost);
    this.preview = tiles; this.previewOk = true;
    this.sketch = { tiles, tool: this.tool, ok: !broke, on: new Set(plan.ops.keys()), blocked: plan.blocked, price: this.drag && plan.cost ? fmtMoney(plan.cost) : "" };
    $("stat").textContent = broke ? "Not enough money." : plan.ops.size ? "" : plan.why;
  }
  // A drag back on the tile it began on (drag.back): letting go there does nothing. What it would build turns red; for Bulldoze,
  // whose marks are red already, the tile turns white.
  cancelTile(tiles) {
    if (SKETCHED(this.tool)) { this.sketchTiles(tiles); Object.assign(this.sketch, { ok: false, blocked: new Set(tiles.map(([x, y]) => y * this.world.state.grid.w + x)), price: "" }); }
    else { this.preview = tiles; this.previewOk = this.tool === "bulldoze"; }
    $("stat").textContent = "Let go to cancel.";
  }
  // Clutter: the piece follows the cursor. Its look varies from tile to tile until the player picks one.
  decorGhost(t) {
    this.last = t;
    const type = this.tool.slice(6), look = this.look ?? Math.floor(hash(t[0] + 53, t[1] + 17) * DECOR[type].looks.length);
    const why = this.world.decorProblem(type, t[0], t[1], look);
    this.ghost = { decor: type, look, x: t[0], y: t[1], ok: !why };
    $("stat").textContent = why;
  }
  // Move an animal: a crate follows the cursor, red with the reason where a keeper can't take it; a click sends one.
  startDrop(id) {
    this.closePanel();   // clear the map to pick from
    this.tool = "select"; this.setTool("crate"); this.dropId = id;
    $("stat").textContent = "Pick a spot.";
  }
  // The animal being placed can go while the tool is on (sold, dead, a new park): back to Select.
  dropGone() {
    if (this.tool !== "crate" || this.world.state.animals.some(a => a.id === this.dropId)) return false;
    this.setTool("select"); return true;
  }
  dropGhost(t) {
    if (this.dropGone() || this.asking) return;
    if (!t) { this.ghost = null; return; }
    const why = this.world.dropProblem(this.dropId, t[0], t[1]);
    this.ghost = { crate: this.dropId, x: t[0], y: t[1], ok: !why };
    $("stat").textContent = why || this.dropWarning(t).text;
  }
  // What setting the animal down here would set off (hunts.js).
  dropWarning(t) {
    const ex = this.penUnder(t), a = this.world.state.animals.find(a => a.id === this.dropId);
    return ex && a && ex !== a.ex ? preyWarning(this.world.state, a.sp, ex) : { text: "", fresh: false };
  }
  // Buying: the pen under the cursor lights up, red with the reason if the animal can't live there, amber if something in there would get eaten;
  // a tap buys one into it, and asks first the first time that kind would be hunter or prey there.
  penUnder(t) { const g = this.world.state.grid; return t && t[0] >= 0 && t[1] >= 0 && t[0] < g.w && t[1] < g.h ? this.world.derived.exOf[t[1] * g.w + t[0]] : 0; }
  buy(sp, ex) {
    const w = this.world, go = () => { this.say(this.world.buyAnimal(sp, ex)); this.refresh(); }, warn = preyWarning(w.state, sp, ex);
    this.cancelAsk();
    if (!warn.fresh || penProblem(w.state, w.derived, sp, ex)) { go(); return; }
    this.say(""); this.ask(warn.text, "Buy", go);
  }
  buyHover(t) {
    if (this.asking) return;
    const ex = this.penUnder(t), pen = ex && this.world.derived.ex.get(ex), w = this.world.state.grid.w;
    const why = pen ? penProblem(this.world.state, this.world.derived, this.tool.slice(4), ex) : "";
    this.preview = pen ? pen.tiles.map(i => [i % w, (i / w) | 0]) : null; this.previewOk = !why;
    const warn = pen && !why ? preyWarning(this.world.state, this.tool.slice(4), ex).text : "";
    if (warn) this.previewOk = "warn";
    $("stat").textContent = why || warn;
  }
  moveHover(t, at) {
    const b = t && this.buildingAt(t, at);
    this.preview = b ? this.footprint(b.type, b.x, b.y, b.rot) : null; this.previewOk = true;
  }

  // The animal or crate under the pointer, the nearest to the camera first. Small ones get a little room around them.
  animalAt(ev) {
    const [x, y] = this.mapAt(ev), pad = 4;
    return this.world.state.animals.filter(a => {
      if (a.carried || a.within >= 1) return false;   // (out of sight in a shelter)
      const [l, t, e, b] = a.crated ? [a.x * TILE - 12, a.y * TILE - 20, a.x * TILE + 12, a.y * TILE + 8] : bodyBox(a);
      return x > l - pad && x < e + pad && y > t - pad && y < b + pad;
    }).sort((a, b) => b.y - a.y)[0];
  }
  mapAt(ev) {
    const r = this.canvas.getBoundingClientRect(), k = (window.devicePixelRatio || 1) / this.cam.zoom;
    return [(ev.clientX - r.left) * k + this.cam.x, (ev.clientY - r.top) * k + this.cam.y];
  }
  // The member of staff under the pointer. They're small beside most animals, so they win a tap that lands on both.
  staffAt(ev, list = this.world.state.staff) {
    const [x, y] = this.mapAt(ev), pad = ev.pointerType === "touch" ? 6 : 3;
    return list.filter(m => !(spotOf(this.world.state, m) || {}).gone).filter(m => { const [l, t, r, b] = personBox(m, this.world.state); return x > l - pad && x < r + pad && y > t - pad && y < b + pad; }).sort((a, b) => b.y - a.y)[0];
  }
  guestAt(ev) { return this.staffAt(ev, this.world.state.guests); }
  tileAt(ev) {
    const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const px = (ev.clientX - r.left) * dpr, py = (ev.clientY - r.top) * dpr;
    return [Math.floor((px / this.cam.zoom + this.cam.x) / TILE), Math.floor((py / this.cam.zoom + this.cam.y) / TILE)];
  }
  dragTiles(a, b, kind) {
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])], [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])], out = [];
    if (kind === "tile") return [b];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      if (kind === "rect" || x === x0 || x === x1 || y === y0 || y === y1) out.push([x, y]);
    return out;
  }

  bindInput() {
    const c = this.canvas;
    this.touches = new Map();
    c.addEventListener("contextmenu", e => e.preventDefault());
    c.addEventListener("pointerdown", e => {
      c.setPointerCapture(e.pointerId);
      if (e.pointerType === "touch") { this.touches.set(e.pointerId, [e.clientX, e.clientY]); if (this.touches.size > 1) { this.startPinch(); return; } }
      if (e.button === 2 && this.rightTurn(this.tileAt(e), e.shiftKey, this.mapAt(e))) return;
      if (e.button === 2 || e.button === 1 || this.tool === "select" && e.shiftKey) { this.pan = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y }; return; }
      const t = this.tileAt(e), kind = TOOL_KIND[this.tool];
      if (kind === "move" && !this.gridOn) { this.grab(t, this.mapAt(e)); return; }
      if ((e.pointerType === "touch" || this.gridOn) && ["place", "decor", "move"].includes(kind)) {
        const at = this.mapAt(e);
        if (this.onHeld(t, at)) this.carry = { from: t, dx: t[0] - this.last[0], dy: t[1] - this.last[1], moved: false };
        else this.pan = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, click: true, tap: () => (kind === "move" ? this.lift(t, at) : this.hold(t)) };
        return;
      }
      if (["drop", "click", "place", "decor", "buy"].includes(kind)) {
        const at = this.mapAt(e), hid = kind === "click" && buildingUnder(this.world.state, ...at), seen = m => m && !(hid && hid.solid && m.y < hid.b.y && !spotOf(this.world.state, m)) && m;   // seen: not behind a building right there
        const who = kind === "click" && seen(this.staffAt(e)), near = !who && seen(this.animalAt(e)), g0 = kind === "click" && !who && seen(this.guestAt(e)), gst = g0 && !(near && near.y > g0.y) && g0, a = !gst && near, tap = () => kind === "drop" ? this.drop(t) : who ? this.openPerson(who.id) : gst ? this.openGuest(gst.id) : this.click(t, kind, a, at);
        this.pan = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, click: true };
        if (e.pointerType === "touch") this.pan.tap = tap; else tap();   // a finger may be about to pan or pinch: its tap waits until it lifts
        return;
      }
      this.cancelAsk();
      this.drag = { from: t, to: t, kind };
      if (this.tool === "bulldoze") this.doomed([t]); else if (SKETCHED(this.tool)) this.sketchTiles(this.dragTiles(t, t, kind)); else { this.preview = this.dragTiles(t, t, kind); this.previewOk = true; }
    });
    c.addEventListener("pointermove", e => {
      if (this.touches.has(e.pointerId)) { this.touches.set(e.pointerId, [e.clientX, e.clientY]); if (this.pinch) { this.movePinch(); return; } }
      this.hover = this.tileAt(e);
      if (e.button === 2 && (e.buttons & 2) && this.moving) { this.turn(e.shiftKey ? -1 : 1); return; }   // right pressed while carrying (a chord: no pointerdown)
      if (this.carry) {
        const k = this.carry, [x, y] = this.hover; k.moved = k.moved || x !== k.from[0] || y !== k.from[1];
        if (k.moved) this.hold([x - k.dx, y - k.dy]);
        return;
      }
      if (this.held && !this.gridOn && e.pointerType !== "touch" && !this.pan) this.dropHeld();   // a mouse has taken over
      if (this.pan) {
        const dpr = window.devicePixelRatio || 1, dx = e.clientX - this.pan.x, dy = e.clientY - this.pan.y;
        if (this.pan.click && Math.hypot(dx, dy) < 6) return;
        this.pan.click = false; this.pan.tap = null;
        this.cam.x = this.pan.cx - (dx * dpr) / this.cam.zoom; this.cam.y = this.pan.cy - (dy * dpr) / this.cam.zoom; this.hooks.clamp();
      } else if (this.moving) this.moveGhost(this.hover);
      else if (this.walking && (this.placing || this.held)) return;   // the pad has it, not the cursor
      else if (TOOL_KIND[this.tool] === "place") this.placeGhost(this.hover);
      else if (TOOL_KIND[this.tool] === "decor") this.decorGhost(this.hover);
      else if (this.tool === "crate") this.dropGhost(this.hover);
      else if (TOOL_KIND[this.tool] === "buy") this.buyHover(this.hover);
      else if (this.tool === "move") this.moveHover(this.hover, this.mapAt(e));
      else if (this.drag) {
        const d = this.drag, tiles = this.dragTiles(d.from, this.hover, d.kind), home = this.hover[0] === d.from[0] && this.hover[1] === d.from[1];
        d.to = this.hover; d.left = d.left || !home; d.back = d.left && home && d.kind !== "tile";   // one-tile tools (gates, chutes) just follow the finger
        if (d.back) this.cancelTile(tiles); else if (this.tool === "bulldoze") this.doomed(tiles); else if (SKETCHED(this.tool)) this.sketchTiles(tiles); else { this.preview = tiles; this.previewOk = true; $("stat").textContent = ""; }
      } else if (this.tool === "bulldoze" && !this.asking) this.doomed([this.hover]);
      else if (SKETCHED(this.tool) && !this.asking) this.sketchTiles([this.hover]);
      else if (this.preview && !this.asking) this.preview = null;
    });
    const lift = e => { this.touches.delete(e.pointerId); if (!this.pinch) return false; if (!this.touches.size) this.pinch = null; return true; };
    c.addEventListener("pointercancel", e => { lift(e); this.pan = this.drag = this.moving = this.carry = null; if (!this.held) this.ghost = null; if (!this.asking) this.preview = null; });
    c.addEventListener("pointerup", e => {
      if (lift(e)) return;
      const tap = this.pan && this.pan.tap; this.pan = tap ? null : this.pan; if (tap) tap();
      if (this.moving) this.putDown();
      if (this.carry) { const tapped = !this.carry.moved; this.carry = null; if (tapped) this.putHeld(); }
      if (this.drag) {
        const tiles = this.dragTiles(this.drag.from, this.hover || this.drag.from, this.drag.kind);
        if (this.drag.back) this.say(""); else if (this.tool === "bulldoze") this.bulldoze(tiles); else this.say(this.world.paint(this.tool, this.preview));
        this.drag = null; if (!this.asking) { this.preview = null; $("stat").textContent = ""; }
      }
      this.pan = null;
    });
    c.addEventListener("pointerleave", () => { this.hover = null; if (!this.moving && !this.asking && !this.held) this.ghost = null; if (!this.drag && !this.asking && !this.moving && !this.held) { this.preview = null; $("stat").textContent = ""; } });
    c.addEventListener("wheel", e => { e.preventDefault(); this.hooks.zoom(e.deltaY < 0 ? 1 : -1, e); }, { passive: false });
    window.addEventListener("keydown", e => {
      if (e.target.closest && e.target.closest("input,select,.gt-track")) return;
      const step = 48 / this.cam.zoom;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") this.cam.x -= step; else if (k === "arrowright" || k === "d") this.cam.x += step;
      else if (k === "arrowup" || k === "w") this.cam.y -= step; else if (k === "arrowdown" || k === "s") this.cam.y += step;
      else if (k === " ") { this.speed = this.speed ? 0 : 1; e.preventDefault(); }
      else if (k === "r" && (this.moving || this.lifted || this.placing)) this.turn(e.shiftKey ? -1 : 1);
      else if (k === "escape") {   // drop Bulldoze or Move first, then close the list, then the tray (a tool in them goes with it), then the panel
        if (this.asking && this.tool !== "bulldoze") this.cancelAsk();
        else if (["bulldoze", "move", "crate"].includes(this.tool)) this.setTool("select");
        else if (!this.menu.back()) { if (this.selected && !this.selectedEx && !this.info) this.selected = null; this.closePanel(); }
      }
      else return;
      this.hooks.clamp();
    });
  }

  // Two fingers: zoom a step each time they spread or close enough, about the point between them, and pan along with it.
  startPinch() {
    this.pan = this.drag = this.moving = this.carry = null; this.cancelAsk(); if (!this.held) this.ghost = null; this.preview = null;
    this.pinch = this.fingers();
  }
  fingers() { const [[ax, ay], [bx, by]] = [...this.touches.values()]; return { d: Math.max(1, Math.hypot(ax - bx, ay - by)), x: (ax + bx) / 2, y: (ay + by) / 2 }; }
  movePinch() {
    if (this.touches.size < 2) return;
    const p = this.pinch, f = this.fingers(), dpr = window.devicePixelRatio || 1;
    this.cam.x -= (f.x - p.x) * dpr / this.cam.zoom; this.cam.y -= (f.y - p.y) * dpr / this.cam.zoom; p.x = f.x; p.y = f.y;
    const step = (this.cam.zoom + 0.6) / this.cam.zoom, dir = f.d > p.d * step ? 1 : f.d < p.d / step ? -1 : 0;
    if (dir) { this.hooks.zoom(dir, { clientX: f.x, clientY: f.y }); p.d = f.d; }
    this.hooks.clamp();
  }

  drop([x, y]) {
    if (this.dropGone()) return;
    this.cancelAsk();
    const id = this.dropId, bad = this.world.dropProblem(id, x, y), warn = this.dropWarning([x, y]), go = () => {
      const why = this.world.moveAnimal(id, x, y);
      if (why) { this.say(why); this.dropGhost([x, y]); return; }
      this.setTool("select"); this.lastPanel = null;
    };
    if (bad || !warn.fresh) { go(); return; }
    this.dropGhost([x, y]); $("stat").textContent = ""; this.ask(warn.text, "Move", go);
  }
  click([x, y], kind, a, at) {
    this.cancelAsk();
    const w = this.world, g = w.state.grid;
    if (kind === "place") { const type = this.tool.slice(6); const why = w.place(type, ...this.placeCorner(type, [x, y]), this.placeRot()); this.say(why || this.idle(w.state.buildings.at(-1))); this.placeGhost([x, y]); return why; }
    if (kind === "buy") { const ex = this.penUnder([x, y]); if (!ex) { this.say("Not in an exhibit."); return; } this.buyHover([x, y]); $("stat").textContent = ""; const lit = this.preview; this.buy(this.tool.slice(4), ex); this.preview = lit; return; }
    if (kind === "decor") { this.decorGhost([x, y]); const why = w.decorate(this.tool.slice(6), x, y, this.ghost.look); this.decorGhost([x, y]); this.say(why); if (!why) $("stat").textContent = ""; return why; }
    // Select (staff went to openPerson already): the animal or crate under the cursor (a), else a building with a panel (labs, guest buildings, the shed), else the exhibit.
    const on = x >= 0 && y >= 0 && x < g.w && y < g.h, hit = !a && this.hitAt([x, y], at), b = hit && hasPanel(hit) && hit;
    this.board = ""; this.sellAsk = this.fireAsk = this.person = 0; this.info = this.info && !!a; this.buyInto = 0;
    if (this.menu.cat === "staff") this.menu.open(null);
    this.selected = a || null;
    this.selectedBld = b ? b.id : 0;
    const ex = a ? (a.crated || a.escaped || this.small ? 0 : a.ex) : b ? 0 : on ? w.derived.exOf[y * g.w + x] : 0;   // on a phone the board would cover the animal: just its ring
    if (a) this.exView = "animals"; else if (ex !== this.selectedEx || this.exView === "animals") this.exView = "";   // a tap on the pen itself is about the pen
    this.selectedEx = ex;
    this.refresh();
  }

  // ---- The top bar and the board, refreshed a few times a second ----
  // The bar is built once; refresh() only updates its numbers, so buttons never get replaced mid-click.
  buildHud() {
    const sq = (board, icon, label) => `<button class="sq" data-board="${board}" aria-label="${label}" title="${label}">${ico(icon, 36)}</button>`;
    $("hud").innerHTML = `<div class="left"><div class="plate">${ico("coin", 36)}<b id="h-money"></b><small id="h-in"></small></div><button class="plate" data-board="prestige" title="Prestige">${ico("star", 36)}<b id="h-stars"></b></button><button class="plate" data-board="guests" title="Guests">${ico("guest", 36)}<b id="h-guests"></b></button><button class="plate" data-board="research" title="Research">${ico("flask", 36)}<b id="h-points"></b></button></div>
      <div class="plate mid"><span id="h-sky"></span><button id="h-temp" title="Switch between °F and °C"></button><span>Day <b id="h-day"></b></span><span id="h-clock"></span>${SPEEDS.map(v => `<button data-speed="${v}" aria-label="${v ? `Speed ${v}` : "Pause"}">${v || "II"}</button>`).join("")}</div>
      <div class="right">${sq("labs", "dna", "Labs")}${sq("money", "coin", "Money")}${sq("messages", "bell", "Messages")}${sq("park", "gear", "Park")}</div>`;
    $("hud").onclick = e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.id === "h-temp") { this.unit = this.unit === "F" ? "C" : "F"; try { localStorage.setItem(UNIT_KEY, this.unit); } catch (e) { /* storage can be unavailable */ } }
      if (t.dataset.speed) this.speed = Number(t.dataset.speed);
      if (t.dataset.board) { if (this.board === t.dataset.board) this.closePanel(); else this.openBoard(t.dataset.board); }
      this.refresh();
    };
    this.badge = document.createElement("em"); $("hud").querySelector('[data-board="messages"]').append(this.badge);
  }
  refresh() {
    if (this.held && this.ghost && !this.carry) this.hold(this.last);   // someone may have walked into the spot, or the money changed
    if (!$("h-money")) this.buildHud();
    const s = this.world.state, b = s.books.today, set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
    set("h-money", s.sandbox ? "∞" : fmtMoney(s.money)); $("h-money").classList.toggle("debt", s.money < 0 && !s.sandbox); $("h-money").title = s.sandbox ? "Sandbox: bank " + fmtMoney(s.money) : "";
    const made = Math.round(b.tickets + b.shops); set("h-in", (made < 0 ? "" : "+") + fmtMoney(made)); $("h-in").classList.toggle("debt", made < 0); set("h-stars", s.prestige.stars.toFixed(1)); set("h-guests", String(s.guests.length)); set("h-points", pointsText(s)); $("h-points").classList.toggle("full", pointsFull(s)); set("h-day", String(s.day)); set("h-clock", fmtClock(s.clock)); set("h-temp", fmtTemp(degrees(s), this.unit));
    const air = weatherAt(s), sky = air.kind || (isDay(s) ? "sun" : "moon"); $("h-sky").title = air.season; if ($("h-sky").dataset.is !== sky) { $("h-sky").dataset.is = sky; $("h-sky").innerHTML = ico(sky, 36, "sun"); }
    if (this.board === "messages" || !this.seen || this.seen.park !== s) this.seen = { park: s, note: s.bell[0] };   // the badge counts what came in since the messages were last open
    const at = s.bell.indexOf(this.seen.note), fresh = at < 0 ? s.bell.length : at;
    this.badge.hidden = !fresh; this.badge.textContent = fresh > 9 ? "9+" : fresh;
    document.querySelectorAll("#hud [data-speed]").forEach(x => x.setAttribute("aria-pressed", Number(x.dataset.speed) === this.speed));
    document.querySelectorAll("#hud [data-board]").forEach(x => x.setAttribute("aria-pressed", x.dataset.board === this.board));
    $("stage").classList.toggle("adding", !!this.buyInto && this.selectedEx === this.buyInto);   // on a phone the panel makes room for the shelf
    this.menu.refresh(s); this.menu.risks(sp => this.buyInto && this.selectedEx === this.buyInto ? preyWarning(s, sp, this.buyInto).text : "");
    this.dropGone();
    if (this.selected && !s.animals.includes(this.selected)) { this.selected = null; this.info = false; }
    if (this.person && !s.staff.some(m => m.id === this.person)) this.person = 0;
    if (this.guest && !s.guests.some(m => m.id === this.guest)) this.guest = 0;   // gone home
    this.panel();
    this.overlay.refresh();
  }
  // Every frame: keep the bubbles and the ring on their animals.
  frame() { this.overlay.place(); }

  openBoard(name) {
    this.clearPick(); this.board = name; this.lastPanel = null;
    if (name !== "staff" && this.menu.cat === "staff") this.menu.open(null);
    this.refresh();
  }
  // Someone's own page, with marks around them on the map.
  openPerson(id) {
    this.clearPick(); this.person = id; this.lastPanel = null;
    if (this.menu.cat === "staff") this.menu.open(null);
    this.refresh();
  }
  openGuest(id) { this.openPerson(0); this.guest = id; this.lastPanel = null; this.refresh(); }
  clearPick() { this.cancelAsk(); this.guest = this.naming = this.sellAsk = this.fireAsk = this.person = this.selectedEx = this.selectedBld = this.buyInto = 0; this.selected = null; this.info = this.newArmed = false; this.board = this.exView = this.crewAsk = ""; }
  // Close whatever is open (its X, Esc, or a tap on empty ground).
  closePanel() {
    this.clearPick(); this.lastPanel = null;
    if (this.menu.cat === "staff") this.menu.open(null);
    this.panel(); this.overlay.refresh();
  }

  // The panel is rebuilt when its HTML changes, never mid-press: a button replaced between pointerdown and pointerup
  // loses its click. lastPanel = null forces the next rebuild.
  panel() {
    const w = this.world, s = w.state, side = $("side");
    if (!this.labBound) { labBind(this, side); this.bindPanel(side); this.labBound = true; }
    if (this.naming && (this.naming === this.selectedEx || this.info && this.selected && this.naming === this.selected.id) && document.activeElement === $("name-box")) return;   // a name is being typed
    if (this.holdPanel || this.pressing) { labLive(this, side); return; }   // the slider is being dragged, or a button pressed
    const e = this.selectedEx && s.exhibits.find(e => e.id === this.selectedEx), bld = this.selectedBld && s.buildings.find(b => b.id === this.selectedBld);
    const who = this.person && s.staff.find(m => m.id === this.person), gst = this.guest && s.guests.find(m => m.id === this.guest);
    const isLab = !!(bld && BUILDINGS[bld.type].lab), full = !isClosed(s) && (this.board ? this.board === "research" : isLab);
    const html = isClosed(s) ? closedPanel(this) : this.board ? BOARDS[this.board](this) : bld ? (isLab ? labHtml(this, bld) : buildingPanel(this, bld))
      : who ? personPage(this, who) : gst ? guestPage(this, gst) : this.info && this.selected ? animalPage(this, this.selected) : e ? exhibitPanel(this, e) : "";
    side.className = full ? "full" : this.board; $("stage").classList.toggle("sided", !!html); $("stage").classList.toggle("lab", full);
    if (html !== this.lastPanel) { this.fill(side, html); $("stage").style.setProperty("--side", side.offsetWidth + "px"); }   // the build tools' buttons keep clear of it
    if (full) labLive(this, side);
  }

  // Swap a board's HTML and keep where it, and anything marked data-keep, was scrolled to. A tree opens at the first technology that can be had.
  fill(side, html) {
    const top = side.scrollTop, across = {}; for (const x of side.querySelectorAll("[data-keep]")) across[x.dataset.keep] = [x.scrollLeft, x.scrollTop];
    this.lastPanel = html; side.innerHTML = html; side.scrollTop = top;
    for (const x of side.querySelectorAll("[data-keep]")) { const now = x.querySelector(".now"); [x.scrollLeft, x.scrollTop] = across[x.dataset.keep] || [now ? now.offsetLeft - 60 : 0, 0]; }
  }

  // A button on a board, or on the ring around an animal.
  bindPanel(side) {
    const done = keep => { const id = this.naming, box = $("name-box"); if (!id || !box) return; this.naming = 0; const why = keep && this.world.rename(id, box.value); if (why) this.say(why); this.redraw(); };
    side.addEventListener("keydown", ev => { if (ev.target.id === "name-box" && !ev.isComposing && ["Enter", "Escape"].includes(ev.key)) { ev.stopPropagation(); done(ev.key === "Enter"); } });
    side.addEventListener("focusout", ev => { if (ev.target.id === "name-box") done(true); });
    side.addEventListener("pointerdown", ev => { if (ev.target.closest("[data-name-ok]")) ev.preventDefault(); });
    side.addEventListener("mousedown", ev => { if (ev.target.closest("[data-name-ok]")) ev.preventDefault(); });   // keep the box focused until the click saves it
    side.onclick = ev => {
      const b = ev.target.closest("button"); if (!b || b.disabled) return;
      const w = this.world, d = b.dataset;
      if (d.close !== undefined) { if (this.info && !this.board) this.info = false; else { this.closePanel(); return; } }
      else if (d.pickAnimal) { const a = w.state.animals.find(a => a.id === Number(d.pickAnimal)); this.selected = a || null; this.sellAsk = 0; this.exView = "animals"; if (a) this.hooks.show(a.x * TILE, a.y * TILE); }
      else if (d.name) { this.naming = Number(d.name); this.lastPanel = null; this.pressing = false; this.refresh(); const box = $("name-box"); if (box) { box.focus(); box.select(); } return; }
      else if (d.nameOk !== undefined) { done(true); return; }
      else if (d.view !== undefined) this.exView = d.view;
      else if (d.biome) this.say(w.setBiome(Number(d.ex), d.biome));
      else if (d.tank) this.say(w.setFilterTank(Number(d.filter), Number(d.tank)));
      else if (d.sea) this.say(w.setSea(Number(d.ex), d.sea));
      else if (d.add) { this.setTool("select"); if (this.menu.cat !== "animals") this.menu.open("animals"); this.buyInto = Number(d.add); }
      else if (d.person) { this.openPerson(Number(d.person)); return; }
      else if (d.guest) { const m = w.state.guests.find(m => m.id === Number(d.guest)); if (m) { this.openGuest(m.id); this.hooks.show(m.x * TILE, m.y * TILE); } return; }
      else if (d.goto) { const m = [...w.state.staff, ...w.state.guests].find(m => m.id === Number(d.goto)); if (m) this.hooks.center(m.x * TILE, m.y * TILE); }
      else if (d.see) { const e = w.state.exhibits.find(e => e.id === Number(d.see)), t = e && w.derived.ex.get(e.id); if (t) { this.clearPick(); this.selectedEx = e.id; const i = t.tiles[t.tiles.length >> 1], W = w.state.grid.w; this.hooks.show(i % W * TILE, Math.floor(i / W) * TILE); } }
      else if (d.fireAsk) this.fireAsk = Number(d.fireAsk);
      else if (d.fireYes) { w.fire(Number(d.fireYes)); this.openBoard("staff"); return; }
      else if (d.fireNo !== undefined) this.fireAsk = 0;
      else if (d.ticket) w.setTicket(w.state.ticket + Number(d.ticket));
      else if (d.price) { const x = w.state.buildings.find(x => x.id === Number(d.price)); if (x) this.say(w.setPrice(x.id, priceOf(w.state, x) + Number(d.by))); }
      else if (d.kindPrice) { const x = w.state.buildings.find(x => x.type === d.kindPrice); if (x) this.say(w.setKindPrice(x.type, priceOf(w.state, x) + Number(d.by))); }
      else if (d.sync) w.syncPrices(d.sync, b.getAttribute("aria-pressed") !== "true", Number(d.from));
      else if (d.moneyDay) this.moneyDay = d.moneyDay;
      else if (d.open) { this.openBoard(d.open); return; }
      else if (d.lab) { this.clearPick(); this.selectedBld = Number(d.lab); }
      else if (d.place) { this.closePanel(); this.menu.open("build"); this.menu.showTab("build", 3); this.setTool("place:" + d.place); return; }
      else if (d.power !== undefined) w.setPower(!w.state.power.on);
      else if (d.sandbox !== undefined) w.setSandbox(!w.state.sandbox);
      else if (d.new !== undefined) this.newArmed = true;
      else if (d.newNo !== undefined) this.newArmed = false;
      else if (d.newYes !== undefined) { this.closePanel(); this.hooks.newPark(); }
      else if (["drop", "crate", "uncrate", "cancelMove"].some(k => d[k] !== undefined)) { this.animalAct(d); return; }   // the Genetics Lab's crates
      else { const why = labAction(this, b); if (why) this.say(why); }
      this.redraw();
    };
    // A lab covers the map, so reaching for the dock closes it.
    $("build").addEventListener("click", ev => { if ((this.selectedBld || this.board === "research") && ev.target.closest("[data-cat], [data-tool]")) this.closePanel(); }, true);
  }
  redraw() { this.lastPanel = null; this.refresh(); if (this.pressing) setTimeout(() => this.refresh(), 0); }   // a real press holds rebuilds: go again once it clears
  animalAct(d) {
    const w = this.world, id = Number(d.id);
    if (d.info !== undefined) this.info = !this.info;
    else if (d.drop !== undefined) this.startDrop(id);
    else if (d.crate !== undefined) this.say(w.crate(id));
    else if (d.uncrate !== undefined) this.say(w.uncrate(id));
    else if (d.cancelMove !== undefined) this.say(w.cancelMove(id));
    else if (d.sell !== undefined) this.sellAsk = id;
    else if (d.sellNo !== undefined) this.sellAsk = 0;
    else if (d.sellYes !== undefined) { this.sellAsk = 0; this.say(w.sellAnimal(id)); }
    this.redraw();
  }

  // A crate's buttons in the Genetics Lab: Move (or Cancel move once ordered), Uncrate, Sell.
  crateBtns(a, job = this.world.state.jobs.find(j => j.kind === "haul" && j.animal === a.id)) {
    const w = this.world, d = `data-id="${a.id}"`;
    return (job ? `<button data-cancel-move ${d}>Cancel move</button>` : `<button data-drop ${d}>Move</button>`)
      + `<button data-uncrate ${d} ${uncrateProblem(w.state, w.derived, a) ? "disabled" : ""}>Uncrate</button>` + sellBtn(a, sellPrice(a));
  }
}
