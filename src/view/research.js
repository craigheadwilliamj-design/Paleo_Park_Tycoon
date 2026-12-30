// The Research board, open over the whole map from the top bar: four categories, each a set of trees read left to right, with periods to calibrate under
// Time Travel's. The strip along the bottom says exactly what the picked technology does, what it needs and what it costs. Buying is a world command
// (research), and works at once. ui.rsCat and ui.rsTech are what's picked.
import { artUrl } from "./art.js";
import { CATEGORIES, TECHS } from "../sim/progress.js";
import { SCIENCE, PRICE, STAFF } from "../sim/config.js";
import { PERIOD_COLOR, BUILDINGS, FENCES } from "../sim/data.js";
import { effect, hasTech, techReady, hasPoints, periodOpen, researchProblem, speciesIn, INTERVALS, nothingNow, nextFind, scouting, samplesOf, qualityOf, pointsRoom, pointsFull } from "../sim/science.js";
import { esc, face, ico } from "./icons.js";
import { fencePic, toolPic } from "./menu.js";

const num = n => Math.floor(n).toLocaleString("en-US");
const pct = v => `${Math.round(v * 100)}%`;
// What each effect does: its picture, and the words for it. was: what it all adds up to without this one.
const SCOUTS = ["Shows how many kinds of animals live in a time.", "Shows the shape of every animal not found yet.", "Names every animal before any of its DNA is found."];
const EFFECT = {
  samples: ["dna", (v, was) => `${SCIENCE.samples + was} to ${SCIENCE.samples + was + v} samples a trip.`],
  quality: ["dna", (v, was) => `A sample is worth about ${SCIENCE.quality + was + v}% of a genome, up from ${SCIENCE.quality + was}%.`],
  plants: ["leaf", (v, was) => was ? `${was} to ${was + v} plant samples a trip.` : `${v} plant sample a trip, on top of the animals. A whole genome puts the plant in the Nature menu.`],
  tripTime: ["sun", (v, was) => `Expeditions take ${pct(was + v)} less time than at first${was ? `, up from ${pct(was)}` : ""}.`],
  autopilot: ["drone", () => "Adds a Repeat button to a drone that's out. Every trip still costs money."],
  lock: ["heart", (v, was) => was ? "Every sample is from the animal you picked, until its genome is complete." : `Pick an animal you have DNA from: ${pct(SCIENCE.lock[1])} of samples are from it, the rest random.`],
  scouting: ["info", (v, was) => SCOUTS[was]],
  precision: ["path", (v, was) => was ? "Drones can be sent to one age of an epoch, like the Maastrichtian." : "Drones can be sent to one epoch, like the Late Cretaceous, in any period that's open."],
  cloneTime: ["dna", v => `Clones take ${pct(v)} less time.`],
  cloneCut: ["coin", (v, was) => `Clones cost ${pct(was + v)} less than at first${was ? `, up from ${pct(was)}` : ""}.`],
  wearCut: ["fence", v => `Fences wear ${pct(v)} slower.`],
  climateReach: ["sun", v => `Both reach ${v} tiles further.`],
  runCut: ["coin", v => `Both cost ${pct(v)} less to run.`],
  fresh: ["ball", v => `Enrichment gets interesting again ${pct(v)} sooner.`],
  heal: ["health", v => `Animals recover health ${pct(v)} faster.`],
  foodTrip: ["leaf", v => `Keepers carry ${pct(v)} more food a trip.`],
  shedRoom: ["crate", v => `Food sheds hold ${pct(v)} more.`],
  staffWalk: ["path", v => `Staff walk ${pct(v)} faster.`],
  fixCut: ["hammer", v => `Mechanics' jobs take ${pct(v)} less time.`],
  aquarists: ["drop", () => `Aquarists can be hired from the Staff shelf, for $${STAFF.hire.aquarist} and $${STAFF.wage.aquarist} a day. Opens the Ladder, their way into a tank.`],
  scientists: ["flask", () => "Scientists can be hired from the Staff shelf."],
  studyCut: ["flask", v => `Observations take ${pct(v)} less time.`],
  studyMore: ["flask", v => `${pct(v)} more research points from each observation.`],
  hold: ["flask", (v, was) => `Holds ${num(SCIENCE.points.hold + was + v)} research points, up from ${num(SCIENCE.points.hold + was)}.`],
  learn: ["info", v => `${pct(v)} more research points from guests.`],
  tiredCut: ["seat", v => `Guests tire ${pct(v)} slower.`],
  serveCut: ["coin", v => `Shops and restrooms serve ${pct(v)} faster.`],
};
const own = t => Object.entries(t.effect || {}).filter(([k]) => EFFECT[k]);
// SHELF: where a building is built from, by its menu.
const shot = b => b.sprite ? `<img src="${artUrl(b.card || b.sprite)}" alt="">` : ico("sun", 40);
const SHELF = { shop: "Buildings, Shops", guest: "Buildings, Guests", enrich: "Fences, Enrichment", climate: "Fences, Climate", exhibits: "Fences, Gates & Feeding" };
const picture = t => t.builds ? shot(BUILDINGS[t.builds]) : t.fence ? `<span class="wall">${fencePic(FENCES[t.fence])}</span>` : t.tool ? `<span class="wall">${toolPic(t.tool)}</span>` : t.role ? face({ role: t.role, look: 3 }).replace("<svg", '<svg style="position:static"') : ico(t.opens ? "sun" : own(t).map(([k]) => EFFECT[k][0])[0] || "flask", 40);
// What comes before this one in its line, whether it's bought or not.
const before = (t, key) => t.needs.reduce((n, id) => n + (TECHS[id].effect?.[key] || 0) + before(TECHS[id], key), 0);
function does(state, t) {
  if (t.builds) { const b = BUILDINGS[t.builds]; return `$${b.price.toLocaleString("en-US")} each, under ${SHELF[b.menu]}.`; }
  if (t.fence) { const f = FENCES[t.fence]; return `Security tier ${f.tier}${f.power ? " with power" : ""}${f.holds ? `, holds ${f.holds === "deep" ? "deep sea" : "sea"} water` : ""}. $${f.price} a tile.`; }
  if (t.tool) return `$${PRICE[t.tool]} each, under Fences, Gates & Feeding. A dangerous pen without one is fed on foot.`;
  if (!t.opens) return own(t).map(([k, v]) => EFFECT[k][1](v, before(t, k))).join(" ");
  const iv = INTERVALS[t.opens], n = speciesIn(iv).length;
  return `Drones can go to the ${t.opens}, for good.${scouting(state) >= 1 ? ` ${n} kinds of animals.` : ""}${!periodOpen(state, t.opens) && nothingNow(state, iv) ? ` Nothing to find there under ${nextFind(state, iv)} ${nextFind(state, iv) === 1 ? "star" : "stars"}.` : ""}`;
}
export const pointsText = state => state.sandbox ? "∞" : num(state.science.points);

// Where every technology of a category goes: a tree for each one that needs nothing first, with a column for how many come before and a row for each branch.
const W = 168, GAP = 44, H = 132, ROW = 12;
function layout(cat) {
  const all = Object.entries(TECHS).filter(([, t]) => t.cat === cat && !t.opens).map(([id]) => id);
  const joins = id => all.some(k => TECHS[k].any && TECHS[k].needs.indexOf(id) > 0);   // another root of the same tree
  return all.filter(id => !TECHS[id].needs.length && !joins(id)).sort((a, b) => !!TECHS[b].fence - !!TECHS[a].fence).map(root => {   // the fences first
    const at = {}; let row = 0;
    const put = (id, col) => {
      const kids = all.filter(k => TECHS[k].needs[0] === id), next = k => !!TECHS[k].level && Object.keys(TECHS[k].effect)[0] === Object.keys(TECHS[id].effect)[0]; at[id] = { col, row };
      kids.sort((a, b) => next(b) - next(a)).forEach((k, i) => { if (i) row++; put(k, col + 1); });
    };
    put(root, 0);
    for (const k of Object.keys(at)) if (TECHS[k].any) for (const n of TECHS[k].needs) if (!at[n]) at[n] = { col: at[k].col - 1, row: ++row };
    return { root, at, rows: row + 1, cols: 1 + Math.max(...Object.values(at).map(p => p.col)) };
  });
}
const LAYOUT = Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, layout(c)]));
const left = p => p.col * (W + GAP), top = p => p.row * (H + ROW);
const status = (state, id) => { const t = TECHS[id]; return t.opens ? periodOpen(state, t.opens) ? "done" : "now" : hasTech(state, id) ? "done" : techReady(state, t) ? "now" : "locked"; };
const cost = (state, id) => `${ico("flask", 20)}<span class="${!hasPoints(state, TECHS[id].cost) ? "short" : ""}">${TECHS[id].cost}</span>`;
function node(ui, state, id, p) {
  const t = TECHS[id], is = status(state, id);
  return `<button class="node tech ${is}" style="left:${left(p)}px;top:${top(p)}px" data-tech="${id}" aria-pressed="${ui.rsTech === id}"><span class="art">${picture(t)}</span><span>${esc(t.name)}</span><span class="foot">${is === "done" ? `${ico("check", 20)}Done` : `${is === "locked" ? ico("lock", 20) : ""}${cost(state, id)}`}</span></button>`;
}
function tree(ui, state, { root, at, rows, cols }) {
  const ids = Object.keys(at), w = cols * (W + GAP) - GAP, h = rows * (H + ROW) - ROW;
  const links = ids.flatMap(id => TECHS[id].needs.map(n => { const a = at[n], b = at[id], x0 = left(a) + W, y0 = top(a) + H / 2, x1 = left(b), y1 = top(b) + H / 2, m = (x0 + x1) / 2;
    return `<path class="${hasTech(state, n) ? "on" : ""}" d="M${x0} ${y0}H${m}V${y1}H${x1}"/>`; })).join("");
  return `<div class="tree" data-keep="tree-${root}"${cols > 3 ? ' style="grid-column:1/-1"' : ""}><div class="grow" style="width:${w}px;height:${h}px"><svg width="${w}" height="${h}" aria-hidden="true">${links}</svg>${ids.map(id => node(ui, state, id, at[id])).join("")}</div></div>`;
}
const times = (ui, state) => `<h3>Temporal Calibration</h3><div class="cals">${Object.entries(TECHS).filter(([, t]) => t.opens).map(([id, t]) => { const open = periodOpen(state, t.opens);
  return `<button class="cal${open ? " open" : ""}" data-tech="${id}" aria-pressed="${ui.rsTech === id}"><i class="stripe" style="background:${PERIOD_COLOR[t.opens]}"></i><b>${t.opens}</b><span class="foot">${open ? `${ico("check", 20)}Open` : cost(state, id)}</span></button>`; }).join("")}</div>`;

export function researchHtml(ui) {
  const state = ui.world.state, sc = state.science, cat = ui.rsCat = CATEGORIES[ui.rsCat] ? ui.rsCat : "timetravel";
  if (!TECHS[ui.rsTech] || TECHS[ui.rsTech].cat !== cat) { const ids = LAYOUT[cat].flatMap(t => Object.keys(t.at)); ui.rsTech = ids.find(id => status(state, id) === "now") || ids[0]; }
  const id = ui.rsTech, t = TECHS[id], done = status(state, id) === "done", why = done ? "" : researchProblem(state, id), e = sc.earned, sum = d => Math.floor(d.guests + d.scientists);
  const from = d => `${Math.floor(d.guests)} from guests${d.scientists >= 1 || hasTech(state, "scientists") ? `, ${Math.floor(d.scientists)} from scientists` : ""}`;
  return `<header>${ico("flask", 48)}<div class="lt"><h2>Research</h2><small title="${esc(from(e.today))}">+${sum(e.today)} today, +${sum(e.last)} yesterday</small></div><div class="in rp" title="Research points: guests earn them by looking at animals">${ico("flask", 32)}<b${pointsFull(state) ? ' class="short"' : ""}>${pointsText(state)}${state.sandbox ? "" : `<small> / ${num(pointsRoom(state))}</small>`}</b></div><button class="x" data-close aria-label="Close">X</button></header>
    <div class="cats" role="tablist">${Object.entries(CATEGORIES).map(([k, c]) => `<button role="tab" data-cat-tab="${k}" aria-selected="${k === cat}" aria-pressed="${k === cat}">${ico(c.icon, 24)}${c.name}</button>`).join("")}</div>
    <div class="trees"><div class="grove">${LAYOUT[cat].map(t => tree(ui, state, t)).join("")}</div>${cat === "timetravel" ? times(ui, state) : ""}</div>
    <div class="in about"><div class="what"><h3>${esc(t.name)}</h3><small>${t.line ? esc(t.line) + (t.level ? `, level ${t.level}` : "") : CATEGORIES[t.cat].name}${t.needs.length ? `. After ${esc(t.needs.map(n => TECHS[n].name).join(t.any ? " or " : " and "))}` : ""}</small><span>${esc(t.about)} <b>${esc(does(state, t))}</b></span></div>
      ${done ? `<b class="own">${ico("check", 28)}${t.opens ? "Open" : "Done"}</b>` : `<div class="buy">${why ? `<span class="flag">${esc(why)}</span>` : ""}<button class="o" data-research="${id}"${why ? " disabled" : ""}>${ico("flask", 24)}${state.sandbox ? "Research" : `Research ${t.cost}`}</button></div>`}</div>`;
}
