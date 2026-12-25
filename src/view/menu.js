// The build menu: Bulldoze and Move, then four big category buttons, down from the top left. Each opens a tray along the bottom (menu A);
// a list in the tray (fence types, water, a building group) opens as a bar above it (menu B), one at a time.
// Built from data, so names and prices follow data.js and config.js. Select is always on underneath: a tool from a tray or list stays
// picked while its tray and list are open, and closing them (×, Esc, another category or list) goes back to Select.
import { FENCES, BUILDINGS, BIOMES, DECOR, TRACKS } from "../sim/data.js";
import { PRICE, REFUND } from "../sim/config.js";
import { hasTech } from "../sim/science.js";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "$" + Math.round(n).toLocaleString("en-US");

// Every tool and how it takes the pointer: "rect" fills the dragged box, "ring" outlines it, "tile" is one tile,
// "place" puts a building down, "decor" a piece of ground clutter, "click" picks, "move" drags a building.
export const TOOL_KIND = {
  select: "click", bulldoze: "rect", move: "move", crate: "drop", path: "rect", staffpath: "rect", gate: "tile", chute: "tile", "water:shallow": "rect", "water:deep": "rect",
  ...Object.fromEntries(Object.keys(FENCES).map(id => [`fence:${id}`, "ring"])),
  ...Object.fromEntries(Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].fixed).map(id => [`place:${id}`, "place"])),
  ...Object.fromEntries(Object.keys(DECOR).map(id => [`decor:${id}`, "decor"])),
};

// Placeholder icons (24 x 24) until the menu art lands.
// Icons cut from the game's own sheets, in a box of 40, their size on screen, so the pieces meet on whole pixels. crop: a w x h piece at sx, sy of a W x H sheet, drawn dw wide at x, y.
const crop = (href, W, H, sx, sy, w, h, x, y, dw) => `<svg x="${x}" y="${y}" width="${dw}" height="${dw * h / w}" viewBox="${sx} ${sy} ${w} ${h}"><image href="${href}" width="${W}" height="${H}"/></svg>`;
// Two tiles of a wall seen from the front, by their cells in the fence sheet (tools/sprites/fences.py), and a cell laid over both.
const box = inner => `<svg width="24" height="24" viewBox="0 0 40 40">${inner}</svg>`;
const wall = (f, cells, over) => { const at = (c, k) => crop(f.sprite, f.tank ? 608 : 352, 1440, c * 16, k * 40, 16, 40, 4 + k * 16, -2, 16);
  return box(cells.map(at).join("") + (over ? crop(f.sprite, 352, 1440, over * 16, 0, 16, 40, 12, -2, 16) : "")); };
// A patch of ground from the terrain sheet (tools/sprites/ground.py): a path row, or the park's water, with deep water in the middle.
const PATCH = [1, 3, 2, 5, 15, 10, 4, 12, 8];
const patch = (row, hole, deep) => box(PATCH.map((c, i) => crop("art/ground/terrain.png", 256, 352, (hole ? 15 - c : c) * 16, row * 16, 16, 16, 2 + i % 3 * 12, 2 + Math.floor(i / 3) * 12, 12)).join("")
  + (deep ? [14, 13, 11, 7].map((c, i) => crop("art/ground/terrain.png", 256, 352, c * 16, 48, 16, 16, 10 + i % 2 * 10, 10 + (i >> 1) * 10, 10)).join("") : ""));
const ICON = {
  bulldoze: '<g transform="matrix(-1 0 0 1 24 0)"><path d="M2 9h2.5v11H2z" fill="currentColor"/><path d="M4.5 13l4-1M4.5 17h4" stroke="currentColor" stroke-width="1.6"/><path d="M8 11h4V5h6l2 6h1v6H8z" fill="currentColor"/><rect x="7.5" y="17.5" width="15" height="5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/></g>',
  move: '<path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="2"/><path d="M12 2l-3.5 3.5h7zM12 22l-3.5-3.5h7zM2 12l3.5-3.5v7zM22 12l-3.5-3.5v7z" fill="currentColor"/>',
  path: patch(0),
  gate: wall(FENCES.palisade, [16, 10]),
  chute: wall(FENCES.palisade, [10, 10], 18),
  shallow: patch(2, true), deep: patch(2, true, true),
  fence: f => wall(f, [10, 10]),
  building: b => b.frames ? box(crop(b.sprite, 16 * b.frames, 18, 32, 0, 16, 18, 4, 2, 32)) : `<image href="${b.sprite}" width="24" height="24"/>`,
  decor: d => d.sprites ? ICON.building({ sprite: d.sprites[0] }) : box(crop("art/ground/details.png", 384, 320, d.looks[0] * 32, (Object.keys(BIOMES).indexOf(d.from) + 1) * 32 + 4, 32, 28, 2, 3, 36)),   // rows: the park, then the biomes
  // the four categories
  build: '<path d="M3 11l9-7 9 7M5 10v10h14V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6" fill="currentColor"/>',
  land: '<g transform="translate(12 12) rotate(40) scale(1.2) translate(-12 -12)"><path d="M9 1.5h6v3.5H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 5h2v9h-2z" fill="currentColor"/><path d="M7.5 13.5h9v4.5c0 2.5-2 4-4.5 5-2.5-1-4.5-2.5-4.5-5z" fill="currentColor"/></g>',
  exhibits: '<path d="M5 3v18M19 3v18M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2"/>',
  staffpath: patch(1),
  paths: '<path d="M8 21c0-5 6-5 6-9s-5-5-5-9M15 21c0-5 6-5 6-9s-5-5-5-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
const svg = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

// Menu entries. A tool: {tool, label, cost, unit, icon, tip}. A list: {label, icon, list: [tools]}; its price is the range of theirs.
const range = ps => { const lo = Math.min(...ps), hi = Math.max(...ps); return lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`; };
const priceOf = it => it.list ? range(it.list.map(t => t.cost)) + (it.list[0].unit || "") : money(it.cost) + (it.unit || "");
const fenceTools = () => Object.entries(FENCES).map(([id, f]) => ({ tool: `fence:${id}`, label: f.name, cost: f.price, unit: "/tile", icon: ICON.fence(f),
  tip: `Security tier ${f.tier}${f.power ? ", needs power" : ""}${f.holds ? `, holds ${f.holds === "deep" ? "deep sea" : "sea"} water` : ""}.` }));
const buildingTools = group => Object.entries(BUILDINGS).filter(([, b]) => b.menu === group && !b.fixed)
  .map(([id, b]) => ({ tool: `place:${id}`, label: b.name, cost: b.price, icon: ICON.building(b), tip: b.tip }));
const decorTools = group => Object.entries(DECOR).filter(([, d]) => d.menu === group)
  .map(([id, d]) => ({ tool: `decor:${id}`, label: d.name, cost: d.price ?? PRICE.decor, icon: ICON.decor(d), tip: d.tip || "Looks only. Goes on bare ground, in a pen or out." }));
const asList = (label, list, icon) => ({ label, list, icon: icon || list[0].icon });
const GROUPS = [["guest", "Guest"], ["staff", "Staff"], ["science", "Science"]];
// Steps by id, for the "Research: ..." tooltip on a locked tool.
const stepName = id => Object.values(TRACKS).flatMap(t => t.steps).find(s => s.id === id)?.name || id;

function categories() {
  return [
    { id: "build", label: "Buildings", items: GROUPS.map(([g, label]) => buildingTools(g).length && asList(label, buildingTools(g))).filter(Boolean) },
    { id: "land", label: "Landscaping", items: [asList("Prehistoric Plants", buildingTools("plants")), asList("Modern Plants", buildingTools("modern")), asList("Rocks", buildingTools("rock")), asList("Water Plants", decorTools("water")), asList("Grasses", decorTools("grass")), asList("Ferns & Leaves", decorTools("leaves")), asList("Rocks & Sticks", decorTools("rocks")), asList("Water", [
      { tool: "water:shallow", label: "Shallow", cost: PRICE.water, unit: "/tile", icon: ICON.shallow, tip: "Animals wade and drink." },
      { tool: "water:deep", label: "Deep", cost: PRICE.water, unit: "/tile", icon: ICON.deep, tip: "Swimmers only. Staff can't cross it." },
    ])] },
    { id: "exhibits", label: "Exhibits", items: [
      asList("Fence Types", fenceTools(), ICON.fence(FENCES.palisade)),
      { tool: "gate", label: "Gate", cost: PRICE.gate, icon: ICON.gate, tip: "Keepers walk in through it. Goes on a fence." },
      { tool: "chute", label: "Feeding Chute", cost: PRICE.chute, icon: ICON.chute, tip: "Keepers feed dangerous animals through it from outside. Goes on a fence." },
      ...buildingTools("exhibits"),
    ] },
    { id: "paths", label: "Paths", items: [
      { tool: "path", label: "Guest Path", cost: PRICE.path, unit: "/tile", icon: ICON.path, tip: "Guests only walk on paths." },
      { tool: "staffpath", label: "Staff Path", cost: PRICE.staffpath, unit: "/tile", icon: ICON.staffpath, tip: "Staff only. Guests never walk on it." },
    ] },
  ];
}

const toolBtn = t => `<button class="srow" data-tool="${esc(t.tool)}" aria-pressed="false"${t.tip ? ` title="${esc(t.tip)}" data-tip="${esc(t.tip)}"` : ""}>${svg(t.icon)}<b>${esc(t.label)}</b><span class="price">${esc(priceOf(t))}</span></button>`;
const entry = (it, k) => it.list
  ? `<div class="sitem" data-list="${k}"><button class="srow head" aria-expanded="false">${svg(it.icon)}<b>${esc(it.label)}</b><span class="price">${esc(priceOf(it))}</span><i class="chev"></i></button>
     <div class="ssub"><button class="xclose" data-close="b" aria-label="Close list">×</button>${it.list.map(toolBtn).join("")}</div></div>`
  : toolBtn(it);

export class BuildMenu {
  // el: the element to fill. pick(tool) is called when a tool button is pressed.
  constructor(el, pick) {
    this.el = el; this.pick = pick; this.cat = null; this.tool = "select";
    this.render();
    el.addEventListener("click", e => this.onClick(e));
    el.addEventListener("wheel", e => { const bar = e.target.closest(".traya, .ssub"); if (bar && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bar.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }
  render() {
    const cats = categories();
    this.el.innerHTML = `<div class="lefttools">
        <div class="smallrow"><button class="tbtn sm" data-tool="bulldoze" aria-pressed="false" title="Bulldoze: ${Math.round(REFUND * 100)}% back" aria-label="Bulldoze">${svg(ICON.bulldoze)}</button>
        <button class="tbtn sm" data-tool="move" aria-pressed="false" title="Move: drag a building to a new spot; tap or right click it to turn it" aria-label="Move">${svg(ICON.move)}</button></div>
        ${cats.map(c => `<button class="tbtn big" data-cat="${c.id}" aria-expanded="false" title="${esc(c.label)}" aria-label="${esc(c.label)}">${svg(ICON[c.id])}</button>`).join("")}
      </div>
      ${cats.map(c => `<section class="tray" data-tray="${c.id}" hidden><div class="tray-tab">${esc(c.label)}</div><button class="xclose a" data-close="a" aria-label="Close menu">×</button>
        <div class="traya">${c.items.map((it, k) => entry(it, `${c.id}-${k}`)).join("")}</div></section>`).join("")}`;
  }
  onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) { if (this.el.querySelector(`.lefttools [data-tool="${CSS.escape(this.tool)}"]`)) this.pick("select"); this.open(this.cat === b.dataset.cat ? null : b.dataset.cat); }
    else if (b.dataset.close === "a") this.open(null);
    else if (b.dataset.close === "b") this.openList(null);
    else if (b.classList.contains("head")) { const it = b.parentNode; this.openList(it.classList.contains("open") ? null : it); }
    else if (b.dataset.tool) this.pick(b.dataset.tool);
  }
  open(cat) {
    this.cat = cat;
    this.el.querySelectorAll("[data-cat]").forEach(x => x.setAttribute("aria-expanded", x.dataset.cat === cat));
    this.el.querySelectorAll(".tray").forEach(t => { t.hidden = t.dataset.tray !== cat; });
    this.openList(null);
  }
  openList(item) {
    this.el.querySelectorAll(".sitem").forEach(x => { x.classList.toggle("open", x === item); x.firstElementChild.setAttribute("aria-expanded", x === item); });
    if (!this.showing(this.tool)) this.pick("select");
  }
  // Is this tool's button on screen: in the left column, or in the open tray (and its list open, if it sits in one)?
  showing(tool) {
    const b = tool !== "select" && this.el.querySelector(`[data-tool="${CSS.escape(tool)}"]`); if (!b) return true;
    const tray = b.closest(".tray"), item = b.closest(".sitem");
    return !tray || tray.dataset.tray === this.cat && (!item || item.classList.contains("open"));
  }
  // Show the picked tool pressed, and open the tray and list it lives in.
  setTool(tool) {
    this.tool = tool;
    this.el.querySelectorAll("[data-tool]").forEach(x => x.setAttribute("aria-pressed", x.dataset.tool === tool));
    this.el.querySelectorAll(".sitem").forEach(x => x.classList.toggle("picked", !!x.querySelector(`[data-tool="${CSS.escape(tool)}"]`)));
  }
  // Grey out tools that need research, and one-a-park buildings already built. Cheap enough to run on every HUD refresh.
  refresh(state) {
    const key = state.science.done.join() + "|" + state.buildings.map(b => b.type).join();
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.el.querySelectorAll("[data-tool]").forEach(x => {
      const t = x.dataset.tool, f = t.startsWith("fence:") && FENCES[t.slice(6)], d = t.startsWith("place:") && BUILDINGS[t.slice(6)];
      const locked = f && !hasTech(state, f.tech), built = d && d.unique && state.buildings.some(b => b.type === t.slice(6));
      x.classList.toggle("locked", !!(locked || built));
      x.title = locked ? `Research: ${stepName(f.tech)}.` : built ? "Already built." : x.dataset.tip || "";
    });
  }
  // Esc: close the open list first, then the tray. Returns false when nothing was open.
  back() {
    const it = this.el.querySelector(".sitem.open");
    if (it) { this.openList(null); return true; }
    if (this.cat) { this.open(null); return true; }
    return false;
  }
}
