// The build menu: Move and Bulldoze bottom left, and the dock of six big buttons along the bottom. Each opens a shelf of picture
// cards above it, with tabs when it holds more than one group.
// Built from data, so names and prices follow data.js and config.js. Select is always on underneath: a tool from a shelf stays picked
// while its shelf and tab are showing, and closing them (Esc, the dock button again, another tab) goes back to Select.
import { artUrl } from "./art.js";
import { FENCES, BUILDINGS, BIOMES, DECOR, SPECIES, PERIODS } from "../sim/data.js";
import { PRICE, REFUND, STAFF } from "../sim/config.js";
import { PLANTS } from "../sim/progress.js";
import { hasStars, needsStars, buildProblem, fenceProblem, toolProblem, unlearned, knownAs, genomeOf, plantGenome, plantKnown, plantProblem } from "../sim/science.js";
import { afford } from "../sim/money.js";
import { stars, roleOpen } from "../sim/people.js";
import { esc, fmtMoney as money, ico, animalPic, person, starRow, traitRows } from "./icons.js";

// Every tool and how it takes the pointer: "rect" fills the dragged box, "ring" outlines it, "tile" is one tile,
// "place" puts a building down, "decor" a piece of ground clutter, "click" picks, "move" drags a building, "buy" puts a bought animal in a pen.
export const TOOL_KIND = {
  select: "click", bulldoze: "rect", move: "move", crate: "drop", path: "rect", staffpath: "rect", gate: "tile", ladder: "tile", chute: "tile", "water:shallow": "rect", "water:deep": "rect",
  ...Object.fromEntries(Object.keys(FENCES).map(id => [`fence:${id}`, "ring"])),
  ...Object.fromEntries(Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].fixed).map(id => [`place:${id}`, "place"])),
  ...Object.fromEntries(Object.keys(DECOR).map(id => [`decor:${id}`, "decor"])),
  ...Object.fromEntries(Object.keys(SPECIES).filter(id => SPECIES[id].starter).map(id => [`buy:${id}`, "buy"])),
};

// Icons cut from the game's own sheets, in a box of 40, their size on screen, so the pieces meet on whole pixels. crop: a w x h piece at sx, sy of a W x H sheet, drawn dw wide at x, y.
const crop = (href, W, H, sx, sy, w, h, x, y, dw) => `<svg x="${x}" y="${y}" width="${dw}" height="${dw * h / w}" viewBox="${sx} ${sy} ${w} ${h}"><image href="${href}" width="${W}" height="${H}"/></svg>`;
// Two tiles of a wall seen from the front, by their cells in the fence sheet (tools/sprites/fences.py), and a cell laid over both.
const box = inner => `<svg width="24" height="24" viewBox="0 0 40 40">${inner}</svg>`;
const wall = (f, cells, over) => { const at = (c, k) => (f.tank ? crop(f.sprite, 608, 2592, c * 16, k * 72, 16, 72, 10 + k * 10, -6, 10) : crop(f.sprite, 352, 1440, c * 16, k * 40, 16, 40, 4 + k * 16, -2, 16));
  return box((f.tank ? `<rect x="10" y="${Math.round(39 - f.tank * 0.625)}" width="20" height="${Math.round(f.tank * 0.625) - 4}" fill="${f.color}"/>` : "") + cells.map(at).join("") + (over ? crop(f.sprite, 352, 1440, over * 16, 0, 16, 40, 12, -2, 16) : "")); };
// A patch of ground from the terrain sheet (tools/sprites/ground.py): a path row, or the park's water, with deep water in the middle.
const TERRAIN_H = 16 * (4 + 2 * Object.keys(BIOMES).length);   // two rows of paths, two for the park, two a biome
const PATCH = [1, 3, 2, 5, 15, 10, 4, 12, 8];
const patch = (row, hole, deep) => box(PATCH.map((c, i) => crop("art/ground/terrain.png", 256, TERRAIN_H, (hole ? 15 - c : c) * 16, row * 16, 16, 16, 2 + i % 3 * 12, 2 + Math.floor(i / 3) * 12, 12)).join("")
  + (deep ? [14, 13, 11, 7].map((c, i) => crop("art/ground/terrain.png", 256, TERRAIN_H, c * 16, 48, 16, 16, 10 + i % 2 * 10, 10 + (i >> 1) * 10, 10)).join("") : ""));
export const fencePic = f => wall(f, [10, 10]);
export const toolPic = tool => ICON[tool];
const ICON = {
  path: patch(0),
  gate: wall(FENCES.palisade, [16, 10]),
  chute: wall(FENCES.palisade, [10, 10], 18),
  ladder: `<g fill="none" stroke="#1c2a33" stroke-width="4"><path d="M6 6v17M14 6v17M3 6h19"/></g><g fill="none" stroke="#c3d0d6" stroke-width="2"><path d="M6 7v15M14 7v15M6 12h8M6 17h8"/></g><path d="M3 5h15v2H3z" fill="#eef4f6"/><path d="M18 5h4v2h-4z" fill="#ecc23f"/>`,
  shallow: patch(2, true), deep: patch(2, true, true),
  fence: fencePic,
  building: b => !b.sprite ? box(`<rect x="4" y="${b.h > 1 ? 8 : 14}" width="32" height="${b.h > 1 ? 24 : 16}" fill="${b.color}"/>`) : b.frames ? box(crop(artUrl(b.sprite), 16 * b.w * b.frames, b.high, 32 * b.w, 0, 16 * b.w, b.high, 4, b.w > 2 ? 20 - 16 * b.high / (16 * b.w) : b.w > 1 ? 7 : 2, 32)) : "",   // the rest are whole pictures (card)
  decor: d => d.sprites ? "" : box(crop("art/ground/details.png", 384, 576, d.looks[0] * 32, (Object.keys(BIOMES).indexOf(d.from) + 1) * 32 + 4, 32, 28, 2, 3, 36)),   // rows: the park, then the biomes
  staffpath: patch(1),
};
const svg = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

// Cards. A tool: {tool, label, cost, unit, icon or img, tip, tag (a biome, named on the card)}. The Animals and Staff shelves have their own.
const fenceTools = () => Object.entries(FENCES).map(([id, f]) => ({ tool: `fence:${id}`, label: f.name, cost: f.price, unit: " a tile", icon: ICON.fence(f),
  tip: `Security tier ${f.tier}${f.power ? ", needs power" : ""}${f.holds ? `, for ${f.holds === "deep" ? "the biggest aquatic" : "aquatic"} animals` : ""}.` }));
const buildingTools = (group, biome) => Object.entries(BUILDINGS).filter(([, b]) => b.menu === group && !b.fixed && (!biome || b.biome === biome))
  .map(([id, b]) => ({ tool: `place:${id}`, label: b.short || b.name, cost: b.price, icon: ICON.building(b), img: b.card || b.sprite, tip: b.tip, period: b.period, biome: b.biome }));
const decorTools = (group, biome) => Object.entries(DECOR).filter(([, d]) => d.menu === group && (!biome || d.biome === biome))
  .map(([id, d]) => ({ tool: `decor:${id}`, label: d.name, cost: d.price ?? PRICE.decor, icon: ICON.decor(d), img: d.sprites && d.sprites[0], tip: d.tip || "Looks only. Goes on bare ground, in a pen or out." }));

const price = (cost, unit = "") => `<span class="price" data-cost="${cost}">${ico("coin")}${money(cost)}${unit}</span>`;
const toolCard = t => `<button class="scard" data-tool="${esc(t.tool)}" aria-pressed="false"${t.tip ? ` title="${esc(t.tip)}" data-tip="${esc(t.tip)}"` : ""}><span class="art">${t.icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg>` : `<img src="${artUrl(t.img)}" alt="">`}</span><b>${esc(t.label)}</b>${t.tag ? `<span class="biotag" style="--at:${BIOMES[t.tag].ground}">${BIOMES[t.tag].name}</span>` : ""}${price(t.cost, t.unit)}</button>`;
const sold = s => (!s.starter ? 0 : s.stars ? 1 : 2);
const animalCard = ([id, s]) => sold(s)
  ? `<button class="scard" data-tool="buy:${id}" aria-pressed="false">${ico("alert", 24, "risk")}<span class="art">${animalPic(id, 108, 76)}</span><b>${esc(s.name)}</b>${price(s.price)}</button>`
  : `<button class="scard" data-genome="${id}"><span class="art">${animalPic(id, 108, 76)}</span><b></b><span class="price"></span></button>`;
// Someone who wants the job: their face, stars and traits, and what taking them on costs.
const hireCard = a => `<div class="app"><span class="mug ${a.role}">${person(a, 4)}</span><span class="bio"><h3>${esc(a.name)}</h3>${starRow(stars(a))}${traitRows(a)}<button class="o" data-hire="${a.id}" data-cost="${a.cost}">Hire $${a.cost}</button></span></div>`;

// The dock, left to right, and each shelf's tabs: [name, its cards], or [name, tabs of its own] (one level down, no deeper).
const cards = list => list.map(toolCard).join("");
// A tab for each period with plants, oldest first. Their cards carry the biome the plant suits.
const periodTabs = group => PERIODS.map(p => [p.id, cards(buildingTools(group).filter(t => t.period === p.id).map(t => ({ ...t, tag: t.biome })))]).filter(([, html]) => html);
// A tab for each biome with something of this menu group growing in it, in the order pens list them.
const biomeTabs = group => Object.entries(BIOMES).map(([id, b]) => [b.name, cards([...buildingTools(group, id), ...decorTools(group, id)])]).filter(([, html]) => html);
// The animals of each period, oldest period first, the ones for sale ahead of the rest. The shelf starts on the first period (first) that sells one from the start.
const HERDS = PERIODS.map(p => [p.id, Object.entries(SPECIES).filter(([, s]) => s.period === p.id).sort(([, a], [, b]) => sold(b) - sold(a))]).filter(([, list]) => list.length);
const HIRES = Object.keys(STAFF.hire).sort((a, b) => !!STAFF.needs[a] - !!STAFF.needs[b]);   // those who have to be researched last
const shelves = () => [
  { id: "exhibits", label: "Fences", icon: "fence", tabs: [["Fences", cards(fenceTools())], ["Gates & Feeding", cards([
    { tool: "gate", label: "Gate", cost: PRICE.gate, icon: ICON.gate, tip: "Keepers walk in through it. Goes on a fence." },
    { tool: "ladder", label: "Ladder", cost: PRICE.ladder, icon: ICON.ladder, tip: "Aquarists climb in over it. Goes on an aquarium or lagoon wall." },
    { tool: "chute", label: "Feeding Chute", cost: PRICE.chute, icon: ICON.chute, tip: "Keepers feed dangerous animals through it from outside, not on foot. Goes on a fence, not on a tank." },
    ...buildingTools("exhibits")])], ["Enrichment", cards(buildingTools("enrich"))], ["Shelters", cards(buildingTools("shelter"))], ["Climate", cards(buildingTools("climate"))]] },
  { id: "build", label: "Buildings", icon: "hammer", tabs: [["Shops", cards(buildingTools("shop"))], ["Guests", cards(buildingTools("guest"))], ["Staff", cards(buildingTools("staff"))], ["Science", cards(buildingTools("science"))]] },
  { id: "land", label: "Nature", icon: "leaf", tabs: [["Prehistoric", periodTabs("plants")], ["Modern", biomeTabs("modern")], ["Rocks", cards(buildingTools("rock"))], ["Water", cards([
    { tool: "water:shallow", label: "Shallow", cost: PRICE.water, unit: " a tile", icon: ICON.shallow, tip: "Animals wade and drink." },
    { tool: "water:deep", label: "Deep", cost: PRICE.water, unit: " a tile", icon: ICON.deep, tip: "For swimmers and divers. Staff can't cross it." },
    ...decorTools("water"), ...buildingTools("sea")])], ["Grasses", cards(decorTools("grass"))], ["Ferns", cards(decorTools("leaves"))], ["Pebbles & Sticks", cards(decorTools("rocks"))]] },
  { id: "paths", label: "Paths", icon: "path", tabs: [["Paths", cards([
    { tool: "path", label: "Guest Path", cost: PRICE.path, unit: " a tile", icon: ICON.path, tip: "Guests only walk on paths." },
    { tool: "staffpath", label: "Staff Path", cost: PRICE.staffpath, unit: " a tile", icon: ICON.staffpath, tip: "Staff only. Guests never walk on it." }])]] },
  { id: "animals", label: "Animals", icon: "paw", tabs: HERDS.map(([p, list]) => [p, list.map(animalCard).join("")]), first: Math.max(0, HERDS.findIndex(([, list]) => sold(list[0][1]) === 2)) },
  { id: "staff", label: "Staff", icon: "guest", tabs: HIRES.map(r => [r[0].toUpperCase() + r.slice(1) + "s", ""]), note: "New faces every morning" },
];

export class BuildMenu {
  // el: the element to fill. on.pick(tool): a tool was pressed; on.act(data): a hire or genome card was; on.opened(shelf or null).
  constructor(el, on) {
    this.el = el; this.on = on; this.cat = null; this.tool = "select"; this.tab = {}; this.inner = {};
    this.render();
    el.addEventListener("click", e => this.onClick(e));
    el.addEventListener("wheel", e => { const bar = e.target.closest(".cards, .tabs"); if (bar && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bar.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    // Pictures go on their card at a whole multiple of their pixels when they fit, else shrunk to fit.
    el.addEventListener("load", e => { const i = e.target; if (i.tagName !== "IMG") return; const w = i.naturalWidth, h = i.naturalHeight, k = Math.min(108 / w, 84 / h); const z = k >= 1.5 ? Math.min(2, k) : Math.min(1, k); i.style.width = Math.round(w * z) + "px"; i.style.height = Math.round(h * z) + "px"; }, true);
  }
  render() {
    const all = shelves(), page = (id, html) => `<div class="cards" data-page="${id}">${html}</div>`;
    this.el.innerHTML = `<div class="hand">
        <button class="sq" data-tool="move" aria-pressed="false" title="Move: drag a building to a new spot; tap or right click it to turn it" aria-label="Move">${ico("move", 36)}</button>
        <button class="sq" data-tool="bulldoze" aria-pressed="false" title="Bulldoze: ${Math.round(REFUND * 100)}% back" aria-label="Bulldoze">${ico("dozer", 36)}</button></div>
      <nav class="dock">${all.map(c => `<button data-cat="${c.id}" aria-expanded="false">${ico(c.icon, 36)}<span>${c.label}</span></button>`).join("")}</nav>
      ${all.map(c => `<section class="tray" data-tray="${c.id}" hidden>${c.tabs.length > 1 ? `<div class="tabs${c.tabs.length > 8 ? " many" : ""}" role="tablist">${c.tabs.map(([n], k) => `<button role="tab" data-shelf="${c.id}-${k}">${esc(n)}</button>`).join("")}${c.note ? `<span class="tabnote">${c.note}</span>` : ""}</div>` : ""}
        ${c.tabs.map(([n, in_], k) => typeof in_ === "string" ? page(`${c.id}-${k}`, in_) : `<div class="tabs inner" role="tablist" aria-label="${esc(n)}" data-inner="${c.id}-${k}">${in_.map(([m], j) => `<button role="tab" data-shelf="${c.id}-${k}-${j}">${esc(m)}</button>`).join("")}</div>${in_.map(([, html], j) => page(`${c.id}-${k}-${j}`, html)).join("")}`).join("")}</section>`).join("")}`;
    for (const c of all) this.showTab(c.id, c.first || 0);
  }
  onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) { if (this.el.querySelector(`.hand [data-tool="${CSS.escape(this.tool)}"]`)) this.on.pick("select"); this.open(this.cat === b.dataset.cat ? null : b.dataset.cat); }
    else if (b.dataset.shelf) { const [cat, k, j] = b.dataset.shelf.split("-"); this.showTab(cat, Number(k), j && Number(j)); this.drop(); }
    else if (b.dataset.tool) this.on.pick(b.dataset.tool);
    else this.on.act(b.dataset);
  }
  // j: the tab inside tab k, if it has any; left out, the one that was open last.
  showTab(cat, k, j) {
    const at = `${cat}-${k}`, tray = this.el.querySelector(`[data-tray="${cat}"]`), nested = !!tray.querySelector(`[data-inner="${at}"]`);
    this.tab[cat] = k; if (nested) this.inner[at] = j ?? this.inner[at] ?? 0;
    const open = nested ? `${at}-${this.inner[at]}` : at;
    for (const x of tray.querySelectorAll("[data-shelf]")) x.setAttribute("aria-selected", x.dataset.shelf === at || x.dataset.shelf === open);
    for (const x of tray.querySelectorAll("[data-inner]")) x.hidden = x.dataset.inner !== at;
    for (const x of tray.querySelectorAll("[data-page]")) x.hidden = x.dataset.page !== open;
    this.reveal(tray);
  }
  // Scroll a row of tabs too long for the shelf to the picked one.
  reveal(tray) { for (const x of tray.querySelectorAll('.tabs [aria-selected="true"]')) { const bar = x.parentElement, a = x.getBoundingClientRect(), b = bar.getBoundingClientRect(); bar.scrollLeft += (a.left + a.right - b.left - b.right) / 2; } }
  open(cat) {
    this.cat = cat;
    this.el.classList.toggle("open", !!cat);
    this.el.querySelectorAll("[data-cat]").forEach(x => x.setAttribute("aria-expanded", x.dataset.cat === cat));
    this.el.querySelectorAll(".tray").forEach(t => { t.hidden = t.dataset.tray !== cat; if (!t.hidden) this.reveal(t); });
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
  // Every HUD refresh: prices past the bank, tools that need more stars, one-a-park buildings already built, and what's known of each animal.
  refresh(state) {
    const apps = state.hr.applicants, ids = apps.map(a => a.id).join();
    if (ids !== this.lastApps) { this.lastApps = ids; HIRES.forEach((r, k) => { this.el.querySelector(`[data-page="staff-${k}"]`).innerHTML = roleOpen(state, r) ? apps.filter(a => a.role === r).map(hireCard).join("") : `<div class="in none">Not researched yet</div>`; }); }
    this.el.querySelectorAll("[data-cost]").forEach(x => x.classList.toggle("poor", !afford(state, Number(x.dataset.cost))));
    const key = [state.science.done, state.buildings.map(b => b.type), JSON.stringify([state.science.genome, state.science.plants]), Object.keys(state.science.found), state.prestige.best, state.sandbox].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.el.querySelectorAll("[data-tool]").forEach(x => {
      const t = x.dataset.tool, f = t.startsWith("fence:") && FENCES[t.slice(6)], d = t.startsWith("place:") && BUILDINGS[t.slice(6)];
      const beast = t.startsWith("buy:") && SPECIES[t.slice(4)], early = beast ? hasStars(state, beast.stars) ? "" : needsStars(beast.stars) : d ? buildProblem(state, t.slice(6), d) : f ? fenceProblem(state, t.slice(6)) : toolProblem(state, t), built = d && d.unique && state.buildings.some(b => b.type === t.slice(6));
      x.classList.toggle("locked", !!(early || built)); x.classList.toggle("unlearned", !!d && unlearned(state, t.slice(6)));
      if (early || built || x.dataset.tip) x.title = early || (built ? "Already built." : x.dataset.tip);
    });
    // A prehistoric plant is a shape until it's found, then its genome, then its price.
    for (const id of Object.keys(PLANTS)) {
      const x = this.el.querySelector(`[data-tool="place:${id}"]`), left = plantProblem(state, id), known = !left || plantKnown(state, id), b = BUILDINGS[id];
      x.classList.toggle("unknown", !known); x.querySelector("b").textContent = known ? b.short || b.name : "???";
      const tag = x.querySelector(".price"); tag.classList.toggle("poor", !left && !afford(state, b.price));
      if (left) delete tag.dataset.cost; else tag.dataset.cost = b.price;
      tag.innerHTML = left ? plantGenome(state, id) ? `${ico("dna")}${Math.floor(plantGenome(state, id))}%` : ico("lock") : `${ico("coin")}${money(b.price)}`;
    }
    this.el.querySelectorAll("[data-genome]").forEach(x => {
      const sp = x.dataset.genome, as = knownAs(state, sp), known = as === 2, g = Math.floor(genomeOf(state, sp));
      x.classList.toggle("unknown", !known); x.classList.toggle("dark", !as || as === 1 && !SPECIES[sp].sprite); x.classList.toggle("ready", g >= 100);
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
