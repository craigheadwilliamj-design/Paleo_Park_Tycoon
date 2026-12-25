// What floats over the map in the page rather than on the canvas: the staff's faces down the left, a thought bubble over any animal
// with something on its mind or a damaged fence, and the ring of buttons around the animal that's picked. refresh() says what's there, a few times a
// second; place() moves the bubbles and the ring onto their animals every frame.
import { TILE } from "./display.js";
import { SPECIES } from "../sim/data.js";
import { hash } from "../sim/decor.js";
import { worstFence } from "../sim/exhibits.js";
import { sellPrice } from "../sim/world.js";
import { bodyBox } from "./renderer.js";
import { troubles } from "./panels.js";
import { esc, fmtMoney, ico, face } from "./icons.js";

export const JOB_LABEL = { feed: "Feeding", haul: "Moving", repair: "Fixing", catch: "Catching" };
const IDLE_LABEL = { watch: "Watching", check: "Checking", guests: "Chatting", stroll: "Strolling" };
export const jobOf = (state, s) => state.jobs.find(j => j.id === s.job && j.by === s.id);
// Jobs nobody can do as things stand.
export const stuck = state => state.jobs.filter(j => j.why && !j.by);
const MOST_FACES = 6;   // more staff than this and they stand together by job
const WANT = { Starving: "meat", Hungry: "meat", Parched: "drop", Thirsty: "drop", Bored: "ball", Cramped: "fence", Sickly: "meh", Stressed: "meh" };
// What's in an animal's bubble: what it's missing, or now and then a heart when all is well.
function thought(state, a) {
  if (a.carried || a.crated) return "";
  if (a.escaped) return "alert";
  const t = troubles(a)[0];
  if (t) return WANT[t] || "meh";
  return a.happy >= 75 && hash(a.id * 13, state.day * 32 + Math.floor(state.clock / 30)) < 0.15 ? "heart" : "";
}

export class Overlay {
  constructor(ui, faces, over) {
    this.ui = ui; this.facesEl = faces; this.bubbles = new Map();
    over.innerHTML = `<div id="bubbles"></div><div id="ring" hidden></div>`;
    this.bubblesEl = over.firstElementChild; this.ring = over.lastElementChild;
    faces.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const s = ui.world.state.staff.find(s => s.id === Number(b.dataset.staff));
      if (s) { ui.openPerson(s.id); ui.hooks.show(s.x * TILE, s.y * TILE); } else ui.openBoard("staff");
    };
    this.ring.onclick = e => { const b = e.target.closest("button"); if (b) ui.animalAct(b.dataset); };
  }
  faces(state) {
    const bad = new Set(stuck(state).map(j => j.role));   // a ! on whoever has work they can't get to
    const btn = (who, label, data, n = "") => `<button ${data}><span class="face ${who.role}">${face(who)}</span>${n ? `<em>${n}</em>` : ""}<span class="wood">${label}</span></button>`;
    if (state.staff.length > MOST_FACES || this.ui.small) return ["keeper", "mechanic", "guard"].map(role => {
      const all = state.staff.filter(s => s.role === role), busy = all.filter(s => jobOf(state, s)).length;
      return all.length ? btn(all[0], busy ? `${busy} busy` : "Free", "", bad.has(role) ? "!" : all.length) : "";
    }).join("");
    return state.staff.map(s => { const j = jobOf(state, s); return btn(s, j ? JOB_LABEL[j.kind] || "Working" : IDLE_LABEL[s.mind && s.mind.do] || "Free", `data-staff="${s.id}" aria-label="${esc(s.name)}"`, !j && bad.has(s.role) ? "!" : ""); }).join("");
  }
  ringHtml(a) {
    const { state } = this.ui.world, id = `data-id="${a.id}"`;
    const b = (cls, icon, label, data) => `<div class="${cls}"><button class="round" ${data} ${id} aria-label="${label}">${ico(icon, 36)}</button><span class="wood">${label}</span></div>`;
    if (this.ui.sellAsk === a.id) return `<div class="ask wood">Sell for ${fmtMoney(sellPrice(a.sp))}?</div>${b("w", "coin", "Sell", "data-sell-yes")}${b("e", "plus", "Keep", "data-sell-no")}`;
    if (a.escaped || a.carried) return b("n", "info", "Info", "data-info");
    const job = state.jobs.some(j => j.kind === "haul" && j.animal === a.id);
    return b("nw", "info", "Info", "data-info") + (job ? b("ne", "move", "Stop", "data-cancel-move") : b("ne", "move", "Move", "data-drop"))
      + (a.crated ? b("se", "crate", "Open", "data-uncrate") : b("se", "crate", "Crate", "data-crate")) + b("sw", "coin", "Sell", "data-sell");
  }
  refresh() {
    const ui = this.ui, { state } = ui.world, a = ui.selected;
    if (!ui.pressing) {
      const f = this.faces(state); if (f !== this.lastFaces) this.facesEl.innerHTML = this.lastFaces = f;
      const r = a && ui.tool === "select" && !a.carried && !(ui.small && ui.info) ? this.ringHtml(a) : "";   // on a phone its page covers it
      if (r !== this.lastRing) { this.ring.innerHTML = this.lastRing = r; this.ring.hidden = !r; }
      ui.ringOn = !!r;
    }
    const seen = new Set();
    const pin = (m, t, bad) => {
      seen.add(m);
      let b = this.bubbles.get(m);
      if (!b) { b = document.createElement("div"); b.className = bad ? "bubble bad" : "bubble"; this.bubblesEl.append(b); this.bubbles.set(m, b); }
      if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = ico(t); }
    };
    for (const m of state.animals) {
      const t = m !== a && thought(state, m); if (!t) continue;
      pin(m, t);
    }
    for (const e of state.exhibits) { const i = worstFence(state, ui.world.derived, e.id); if (i >= 0) pin(i, "hammer", true); }   // a tile, not an animal
    for (const [m, b] of this.bubbles) if (!seen.has(m)) { b.remove(); this.bubbles.delete(m); }
    this.place();
  }
  place() {
    const { cam, canvas } = this.ui, k = cam.zoom / (window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    const at = (x, y) => [(x - cam.x) * k, (y - cam.y) * k];
    for (const [m, b] of this.bubbles) {
      const w = this.ui.world.state.grid.w, [l, t, r] = m.id ? bodyBox(m) : [m % w * TILE, Math.floor(m / w) * TILE - 14, m % w * TILE + TILE], [x, y] = at((l + r) / 2 + (m.id ? (m.face > 0 ? 0.2 : -0.35) * (r - l) : 0), t), on = x > -60 && x < W + 10 && y > 0 && y < H + 60;
      b.style.display = on ? "" : "none";
      if (on) b.style.transform = `translate(${Math.round(x)}px,${Math.round(y - 50)}px)`;
    }
    const a = this.ui.selected; if (!a || this.ring.hidden) { this.facesEl.classList.remove("aside"); return; }
    const [l, t, r, b] = a.crated ? [a.x * TILE - 12, a.y * TILE - 20, a.x * TILE + 12, a.y * TILE + 8] : bodyBox(a);
    const [x, y] = at((l + r) / 2, (t + b) / 2), off = x < -40 || x > W + 40 || y < -40 || y > H + 40;
    this.ring.style.visibility = off ? "hidden" : "";   // out of view: gone until the player scrolls back
    // Around the animal, wider for a long one, but always with its buttons on the screen and clear of the panel and the dock.
    const rx = Math.max(92, Math.min(this.ui.small ? 110 : 170, (r - l) * k / 2 + 24)), side = this.ui.sideWidth(), lo = rx + (this.ui.small ? 44 : 60), hi = W - side - rx - (this.ui.small && y < 380 ? 100 : 44);   // clear of a phone's column of buttons
    this.ring.style.setProperty("--rx", rx + "px");
    const rx0 = Math.round(Math.max(lo, Math.min(Math.max(lo, hi), x))), low = this.ui.menu.cat ? 440 : 200;
    this.ring.style.transform = `translate(${rx0}px,${Math.round(Math.max(190, Math.min(H - low, y)))}px)`;
    this.facesEl.classList.toggle("aside", !off && rx0 - rx < (this.ui.small ? 130 : 200));   // the faces step out of its way
  }
}
