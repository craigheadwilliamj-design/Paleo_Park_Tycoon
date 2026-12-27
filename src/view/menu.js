// The build menu: Move and Bulldoze bottom left, and the dock of six big buttons along the bottom. Each opens a shelf of picture
// cards above it, with tabs when it holds more than one group.
// Built from data, so names and prices follow data.js and config.js. Select is always on underneath: a tool from a shelf stays picked
// while its shelf and tab are showing, and closing them (Esc, the dock button again, another tab) goes back to Select.
import { FENCES, BUILDINGS, BIOMES, DECOR, TRACKS, SPECIES } from "../sim/data.js";
import { PRICE, REFUND, STAFF } from "../sim/config.js";
import { hasTech, hasStars, isFound, genomeOf } from "../sim/science.js";
import { afford, buildPrice } from "../sim/money.js";
import { stars } from "../sim/people.js";
import { esc, fmtMoney as money, ico, animalPic, person, starRow, traitRows } from "./icons.js";

// Every tool and how it takes the pointer: "rect" fills the dragged box, "ring" outlines it, "tile" is one tile,
// "place" puts a building down, "decor" a piece of ground clutter, "click" picks, "move" drags a building, "buy" puts a bought animal in a pen.
export const TOOL_KIND = {
  select: "click", bulldoze: "rect", move: "move", crate: "drop", path: "rect", staffpath: "rect", gate: "tile", chute: "tile", "water:shallow": "rect", "water:deep": "rect",
  ...Object.fromEntries(Object.keys(FENCES).map(id => [`fence:${id}`, "ring"])),
  ...Object.fromEntries(Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].fixed).map(id => [`place:${id}`, "place"])),
  ...Object.fromEntries(Object.keys(DECOR).map(id => [`decor:${id}`, "decor"])),
  ...Object.fromEntries(Object.keys(SPECIES).filter(id => SPECIES[id].starter || SPECIES[id].pack).map(id => [`buy:${id}`, "buy"])),
};

// Icons cut from the game's own sheets, in a box of 40, their size on screen, so the pieces meet on whole pixels. crop: a w x h piece at sx, sy of a W x H sheet, drawn dw wide at x, y.
const crop = (href, W, H, sx, sy, w, h, x, y, dw) => `<svg x="${x}" y="${y}" width="${dw}" height="${dw * h / w}" viewBox="${sx} ${sy} ${w} ${h}"><image href="${href}" width="${W}" height="${H}"/></svg>`;
// Two tiles of a wall seen from the front, by their cells in the fence sheet (tools/sprites/fences.py), and a cell laid over both.
const box = inner => `<svg width="24" height="24" viewBox="0 0 40 40">${inner}</svg>`;
const wall = (f, cells, over) => { const at = (c, k) => (f.tank ? crop(f.sprite, 608, 2592, c * 16, k * 72, 16, 72, 10 + k * 10, -6, 10) : crop(f.sprite, 352, 1440, c * 16, k * 40, 16, 40, 4 + k * 16, -2, 16));
  return box((f.tank ? `<rect x="10" y="${Math.round(39 - f.tank * 0.625)}" width="20" height="${Math.round(f.tank * 0.625) - 4}" fill="${f.color}"/>` : "") + cells.map(at).join("") + (over ? crop(f.sprite, 352, 1440, over * 16, 0, 16, 40, 12, -2, 16) : "")); };
// A patch of ground from the terrain sheet (tools/sprites/ground.py): a path row, or the park's water, with deep water in the middle.
const PATCH = [1, 3, 2, 5, 15, 10, 4, 12, 8];
const patch = (row, hole, deep) => box(PATCH.map((c, i) => crop("art/ground/terrain.png", 256, 352, (hole ? 15 - c : c) * 16, row * 16, 16, 16, 2 + i % 3 * 12, 2 + Math.floor(i / 3) * 12, 12)).join("")
  + (deep ? [14, 13, 11, 7].map((c, i) => crop("art/ground/terrain.png", 256, 352, c * 16, 48, 16, 16, 10 + i % 2 * 10, 10 + (i >> 1) * 10, 10)).join("") : ""));
export const fencePic = f => wall(f, [10, 10]);
const ICON = {
  path: patch(0),
  gate: wall(FENCES.palisade, [16, 10]),
  chute: wall(FENCES.palisade, [10, 10], 18),
  shallow: patch(2, true), deep: patch(2, true, true),
  fence: fencePic,
  building: b => !b.sprite ? box(`<rect x="4" y="${b.h > 1 ? 8 : 14}" width="32" height="${b.h > 1 ? 24 : 16}" fill="${b.color}"/>`) : b.frames ? box(crop(b.sprite, 16 * b.w * b.frames, b.high, 32 * b.w, 0, 16 * b.w, b.high, 4, b.w > 1 ? 7 : 2, 32)) : "",   // the rest are whole pictures (card)
  decor: d => d.sprites ? "" : box(crop("art/ground/details.png", 384, 320, d.looks[0] * 32, (Object.keys(BIOMES).indexOf(d.from) + 1) * 32 + 4, 32, 28, 2, 3, 36)),   // rows: the park, then the biomes
  staffpath: patch(1),
};
const svg = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

// Cards. A tool: {tool, label, cost, unit, icon or img, tip}. The Animals and Staff shelves have their own.
const fenceTools = () => Object.entries(FENCES).map(([id, f]) => ({ tool: `fence:${id}`, label: f.name, cost: f.price, unit: " a tile", icon: ICON.fence(f),
  tip: `Security tier ${f.tier}${f.power ? ", needs power" : ""}${f.holds ? `, holds ${f.holds === "deep" ? "deep sea" : "sea"} water` : ""}.` }));
const buildingTools = group => Object.entries(BUILDINGS).filter(([, b]) => b.menu === group && !b.fixed)
  .map(([id, b]) => ({ tool: `place:${id}`, label: b.short || b.name, cost: b.price, icon: ICON.building(b), img: b.card || b.sprite, tip: b.tip }));
const decorTools = group => Object.entries(DECOR).filter(([, d]) => d.menu === group)
  .map(([id, d]) => ({ tool: `decor:${id}`, label: d.name, cost: d.price ?? PRICE.decor, icon: ICON.decor(d), img: d.sprites && d.sprites[0], tip: d.tip || "Looks only. Goes on bare ground, in a pen or out." }));
// Steps by id, for the "Research: ..." tooltip on a locked tool.
const stepName = id => Object.values(TRACKS).flatMap(t => t.steps).find(s => s.id === id)?.name || id;

const price = (cost, unit = "") => `<span class="price" data-cost="${cost}">${ico("coin")}${money(cost)}${unit}</span>`;
const toolCard = t => `<button class="scard" data-tool="${esc(t.tool)}" aria-pressed="false"${t.tip ? ` title="${esc(t.tip)}" data-tip="${esc(t.tip)}"` : ""}><span class="art">${t.icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg>` : `<img src="${t.img}" alt="">`}</span><b>${esc(t.label)}</b>${price(t.cost, t.unit)}</button>`;
const sold = s => (s.starter ? 2 : s.pack ? 1 : 0);
const animalCard = ([id, s]) => sold(s)
  ? `<button class="scard" data-tool="buy:${id}" aria-pressed="false">${ico("alert", 24, "risk")}<span class="art">${animalPic(id, 108, 76)}</span><b>${esc(s.name)}</b>${s.pack ? price(s.pack.price, ` for ${s.pack.n}`) : price(s.price)}</button>`
  : `<button class="scard" data-genome="${id}"><span class="art">${animalPic(id, 108, 76)}</span><b></b><span class="price"></span></button>`;
// Someone who wants the job: their face, stars and traits, and what taking them on costs.
const hireCard = a => `<div class="app"><span class="mug ${a.role}">${person(a, 4)}</span><span class="bio"><h3>${esc(a.name)}</h3>${starRow(stars(a))}${traitRows(a)}<button class="o" data-hire="${a.id}" data-cost="${a.cost}">Hire $${a.cost}</button></span></div>`;

// The dock, left to right, and each shelf's tabs: [name, its cards].
const cards = list => list.map(toolCard).join("");
const HIRES = Object.keys(STAFF.hire);
const shelves = () => [
  { id: "exhibits", label: "Fences", icon: "fence", tabs: [["Fences", cards(fenceTools())], ["Gates & Feeding", cards([
    { tool: "gate", label: "Gate", cost: PRICE.gate, icon: ICON.gate, tip: "Keepers walk in through it. Goes on a fence." },
    { tool: "chute", label: "Feeding Chute", cost: PRICE.chute, icon: ICON.chute, tip: "Keepers feed dangerous animals through it from outside. Goes on a fence." },
    ...buildingTools("exhibits")])], ["Enrichment", cards(buildingTools("enrich"))], ["Shelters", cards(buildingTools("shelter"))]] },
  { id: "build", label: "Buildings", icon: "hammer", tabs: [["Shops", cards(buildingTools("shop"))], ["Guests", cards(buildingTools("guest"))], ["Staff", cards(buildingTools("staff"))], ["Science", cards(buildingTools("science"))]] },
  { id: "land", label: "Nature", icon: "leaf", tabs: [["Prehistoric", cards(buildingTools("plants"))], ["Modern", cards(buildingTools("modern"))], ["Rocks", cards(buildingTools("rock"))], ["Water", cards([
    { tool: "water:shallow", label: "Shallow", cost: PRICE.water, unit: " a tile", icon: ICON.shallow, tip: "Animals wade and drink." },
    { tool: "water:deep", label: "Deep", cost: PRICE.water, unit: " a tile", icon: ICON.deep, tip: "Swimmers only. Staff can't cross it." },
    ...decorTools("water"), ...buildingTools("sea")])], ["Grasses", cards(decorTools("grass"))], ["Ferns", cards(decorTools("leaves"))], ["Pebbles & Sticks", cards(decorTools("rocks"))]] },
  { id: "paths", label: "Paths", icon: "path", tabs: [["Paths", cards([
    { tool: "path", label: "Guest Path", cost: PRICE.path, unit: " a tile", icon: ICON.path, tip: "Guests only walk on paths." },
    { tool: "staffpath", label: "Staff Path", cost: PRICE.staffpath, unit: " a tile", icon: ICON.staffpath, tip: "Staff only. Guests never walk on it." }])]] },
  { id: "animals", label: "Animals", icon: "paw", tabs: [["Animals", Object.entries(SPECIES).sort(([, a], [, b]) => sold(b) - sold(a)).map(animalCard).join("")]] },
  { id: "staff", label: "Staff", icon: "guest", tabs: HIRES.map(r => [r[0].toUpperCase() + r.slice(1) + "s", ""]), note: "New faces every morning" },
];

export class BuildMenu {
  // el: the element to fill. on.pick(tool): a tool was pressed; on.act(data): a hire or genome card was; on.opened(shelf or null).
  constructor(el, on) {
    this.el = el; this.on = on; this.cat = null; this.tool = "select"; this.tab = {};
    this.render();
    el.addEventListener("click", e => this.onClick(e));
    el.addEventListener("wheel", e => { const bar = e.target.closest(".cards"); if (bar && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bar.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    // Pictures go on their card at a whole multiple of their pixels when they fit, else shrunk to fit.
    el.addEventListener("load", e => { const i = e.target; if (i.tagName !== "IMG") return; const w = i.naturalWidth, h = i.naturalHeight, k = Math.min(108 / w, 84 / h); const z = k >= 1 ? Math.min(2, Math.floor(k)) : k; i.style.width = Math.round(w * z) + "px"; i.style.height = Math.round(h * z) + "px"; }, true);
  }
  render() {
    const all = shelves();
    this.el.innerHTML = `<div class="hand">
        <button class="sq" data-tool="move" aria-pressed="false" title="Move: drag a building to a new spot; tap or right click it to turn it" aria-label="Move">${ico("move", 36)}</button>
        <button class="sq" data-tool="bulldoze" aria-pressed="false" title="Bulldoze: ${Math.round(REFUND * 100)}% back" aria-label="Bulldoze">${ico("dozer", 36)}</button></div>
      <nav class="dock">${all.map(c => `<button data-cat="${c.id}" aria-expanded="false">${ico(c.icon, 36)}<span>${c.label}</span></button>`).join("")}</nav>
      ${all.map(c => `<section class="tray" data-tray="${c.id}" hidden>${c.tabs.length > 1 ? `<div class="tabs" role="tablist">${c.tabs.map(([n], k) => `<button role="tab" data-shelf="${c.id}-${k}">${esc(n)}</button>`).join("")}${c.note ? `<span class="tabnote">${c.note}</span>` : ""}</div>` : ""}
        ${c.tabs.map(([, html], k) => `<div class="cards" data-page="${c.id}-${k}">${html}</div>`).join("")}</section>`).join("")}`;
    for (const c of all) this.showTab(c.id, 0);
  }
  onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) { if (this.el.querySelector(`.hand [data-tool="${CSS.escape(this.tool)}"]`)) this.on.pick("select"); this.open(this.cat === b.dataset.cat ? null : b.dataset.cat); }
    else if (b.dataset.shelf) { const [cat, k] = b.dataset.shelf.split("-"); this.showTab(cat, Number(k)); this.drop(); }
    else if (b.dataset.tool) this.on.pick(b.dataset.tool);
    else this.on.act(b.dataset);
  }
  showTab(cat, k) {
    this.tab[cat] = k;
    for (const x of this.el.querySelectorAll(`[data-tray="${cat}"] [data-shelf]`)) x.setAttribute("aria-selected", x.dataset.shelf === `${cat}-${k}`);
    for (const x of this.el.querySelectorAll(`[data-tray="${cat}"] [data-page]`)) x.hidden = x.dataset.page !== `${cat}-${k}`;
  }
  open(cat) {
    this.cat = cat;
    this.el.classList.toggle("open", !!cat);
    this.el.querySelectorAll("[data-cat]").forEach(x => x.setAttribute("aria-expanded", x.dataset.cat === cat));
    this.el.querySelectorAll(".tray").forEach(t => { t.hidden = t.dataset.tray !== cat; });
    this.drop(); this.on.opened(cat);
  }
  // Put down a tool whose card went off screen (Move and Bulldoze are always on it).
  drop() { if (!this.showing(this.tool)) this.on.pick("select"); }
  showing(tool) {
    const b = tool !== "select" && this.el.querySelector(`[data-tool="${CSS.escape(tool)}"]`); if (!b) return true;
    const tray = b.closest(".tray");
    return !tray || tray.dataset.tray === this.cat && !b.closest(".cards").hidden;
  }
  setTool(tool) {
    this.tool = tool;
    this.el.querySelectorAll("[data-tool]").forEach(x => x.setAttribute("aria-pressed", x.dataset.tool === tool));
  }
  // Animals that would hunt, or be hunted, in the pen Add animal opened the shelf for get a red mark. warn(species): what it would set off, or "".
  risks(warn) {
    this.el.querySelectorAll('[data-tool^="buy:"]').forEach(x => { const t = warn(x.dataset.tool.slice(4)); x.classList.toggle("risky", !!t); if (x.title !== t) x.title = t; });
  }
  // Every HUD refresh: prices past the bank, tools that need research, one-a-park buildings already built, and what's known of each animal.
  refresh(state) {
    const apps = state.hr.applicants, ids = apps.map(a => a.id).join();
    if (ids !== this.lastApps) { this.lastApps = ids; HIRES.forEach((r, k) => { this.el.querySelector(`[data-page="staff-${k}"]`).innerHTML = apps.filter(a => a.role === r).map(hireCard).join(""); }); }
    this.el.querySelectorAll('[data-tool^="place:"] [data-cost]').forEach(x => {   // the first of each essential is free
      const n = buildPrice(state, x.closest("[data-tool]").dataset.tool.slice(6)); if (Number(x.dataset.cost) !== n) { x.dataset.cost = n; x.innerHTML = ico("coin") + (n ? money(n) : "Free"); }
    });
    this.el.querySelectorAll("[data-cost]").forEach(x => x.classList.toggle("poor", !afford(state, Number(x.dataset.cost))));
    const key = [state.science.done, state.buildings.map(b => b.type), JSON.stringify(state.science.genome), Object.keys(state.science.found), state.prestige.best, state.sandbox].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.el.querySelectorAll("[data-tool]").forEach(x => {
      const t = x.dataset.tool, f = t.startsWith("fence:") && FENCES[t.slice(6)], d = t.startsWith("place:") && BUILDINGS[t.slice(6)];
      const beast = t.startsWith("buy:") && SPECIES[t.slice(4)], early = beast && !hasStars(state, beast.stars), locked = early || f && !hasTech(state, f.tech), built = d && d.unique && state.buildings.some(b => b.type === t.slice(6));
      x.classList.toggle("locked", !!(locked || built));
      if (locked || built || x.dataset.tip) x.title = early ? `Needs ${beast.stars} ${beast.stars === 1 ? "star" : "stars"}.` : locked ? `Research: ${stepName(f.tech)}.` : built ? "Already built." : x.dataset.tip;
    });
    this.el.querySelectorAll("[data-genome]").forEach(x => {
      const sp = x.dataset.genome, known = isFound(state, sp), g = Math.floor(genomeOf(state, sp));
      x.classList.toggle("unknown", !known); x.classList.toggle("ready", g >= 100);
      x.children[1].textContent = known ? SPECIES[sp].name : "???";
      x.children[2].innerHTML = known ? `${ico("dna")}${g}%` : ico("lock");
    });
  }
  // Esc: put the shelf's tool down first, then close the shelf. Returns false when nothing was open.
  back() {
    if (!this.cat) return false;
    if (this.tool !== "select") this.on.pick("select"); else this.open(null);
    return true;
  }
}
