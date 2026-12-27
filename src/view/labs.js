// The three labs' boards, open over the whole map (#side.full): research as three trails of steps, the Time Travel Lab's map
// of the Earth with a pin a site and a ribbon of periods under it, the Genetics Lab's incubator tanks and genome collection.
// Every button is a world command, and labAction returns the command's reason when it's refused. What moves with the clock
// (bars, tank levels, times left) is filled in place by labLive, so the board's HTML only changes when something happens.
import { SPECIES, PERIODS, TRACKS, BUILDINGS, FENCES, PERIOD_COLOR, TIMELINE_MAP_SIZE } from "../sim/data.js";
import { SCIENCE, DAY_MIN } from "../sim/config.js";
import { afford } from "../sim/money.js";
import { hasStars, trackStep, trackWhy, stepMinutes, onTrack, crewOf, sitesShown, scoutProblem, expeditionProblem, scoutCost, expeditionCost,
         tripOdds, nextDronePrice, isFound, genomeOf, cloneProblem, cloneMinutes, incubators, nowMin, siteById, sitesIn, siteComplete, siteTripDays,
         EPOCHS, epochsOf, epochOf, yearsAt, uAt } from "../sim/science.js";
import { esc, fmtMoney as money, ico, animalPic, genomePic } from "./icons.js";
import { fencePic } from "./menu.js";

const btn = (label, data, why = "", cls = "o", icon = "") => `<button class="${cls}" ${data}${why ? ` disabled title="${esc(why)}"` : ""}>${icon && ico(icon, 24)}${esc(label)}</button>`;
const count = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"}`;
const span = days => days <= 0 ? "Instant" : days < 1 ? count(Math.max(1, Math.round(days * 24)), "hour") : count(+days.toFixed(1), "day");
const bar = (live, share = 0, cls = "") => `<span class="fill ${cls}"${live ? ` data-p="${live}"` : ""}><i style="width:${Math.round(share * 100)}%"></i></span>`;
const flag = why => why ? `<span class="flag">${esc(why)}</span>` : "";
const head = (type, icon, right) => `<header>${ico(icon, 48)}<div class="lt"><h2>${esc(BUILDINGS[type].name)}</h2><small>${money(BUILDINGS[type].upkeep || 0)} a day</small></div>${right}<button class="x" data-close aria-label="Close">X</button></header>`;
// The lab's own people: how many, their wage, and hiring or letting one go (which asks first: ui.crewAsk).
function crewPlate(ui, state, role, name, note = "") {
  const c = SCIENCE.crew[role], n = crewOf(state, role).length;
  return `<div class="in crew">${ico("guest", 28)}<span>${name} ${n}<small>${note}${money(c.wage)} a day each</small></span>${ui.crewAsk === role
    ? `<span>Let one go?</span><button class="o" data-fire="${role}">Yes</button><button data-crew-no>No</button>`
    : `${n ? `<button class="t" data-crew-ask="${role}">Let go</button>` : ""}${btn(`Hire ${money(c.hire)}`, `data-hire-crew="${role}"`, afford(state, c.hire) ? "" : "Not enough money.")}`}</div>`;
}

// ---- Research Lab ----
// What a step does, and its picture, from its data: the fence it unlocks, or its effect.
const EFFECT = {
  droneCut: ["drone", v => `Expeditions come back empty ${Math.round(v * 100)}% less often.`],
  tripTime: ["sun", v => `Trips take ${Math.round(v * 100)}% less time.`],
  cloneTime: ["dna", v => `Clones grow ${Math.round(v * 100)}% faster.`],
  wearCut: ["fence", v => `Fences wear ${Math.round(v * 100)}% slower.`],
  foodTrip: ["leaf", v => `Keepers carry ${Math.round(v * 100)}% more food a trip.`],
  shedRoom: ["crate", v => `Food sheds hold ${Math.round(v * 100)}% more.`],
};
const TRACK_ICON = { exhibits: "fence", timetravel: "drone", parkops: "hammer" };
const fenceOf = step => Object.values(FENCES).find(f => f.tech === step.id);
const effectOf = step => Object.entries(step.effect || {}).filter(([k]) => EFFECT[k]);
const stepPic = step => { const f = fenceOf(step); return f ? fencePic(f) : ico((effectOf(step).map(([k]) => EFFECT[k][0])[0]) || "flask", 60); };
const stepText = step => { const f = fenceOf(step); return [f ? `Unlocks the ${f.name} fence.` : "", ...effectOf(step).map(([k, v]) => EFFECT[k][1](v))].filter(Boolean).join(" "); };
const needStars = (state, step) => hasStars(state, step.stars) ? "" : `<span class="stars">${ico("star", 22)}${step.stars}</span>`;
function stepNode(ui, state, id, step, i, at) {
  const done = state.science.done.includes(step.id), now = !!at && at.i === i, going = now && (onTrack(state, id) || (state.science.tracks[id]?.prog || 0) > 0);
  const foot = done ? `${ico("check", 22)}Done` : now ? needStars(state, step) || (going ? bar(`track:${id}`) : "Ready") : ico("lock", 22);
  return `<button class="node ${done ? "done" : now ? going ? "now going" : "now" : "locked"}" data-step="${step.id}" aria-pressed="${ui.rsStep === step.id}"><span class="art">${stepPic(step)}</span><span>${esc(step.name)}</span><span class="foot">${foot}</span></button>`;
}
function researchHtml(ui, state) {
  const crew = crewOf(state, "researcher"), idle = crew.filter(c => !c.track).length, all = Object.entries(TRACKS).flatMap(([id, t]) => t.steps.map((step, i) => ({ id, step, i })));
  if (!all.some(x => x.step.id === ui.rsStep)) {
    const open = Object.keys(TRACKS).filter(id => trackStep(state, id)), id = open.find(id => onTrack(state, id)) || open[0];
    ui.rsStep = id ? trackStep(state, id).step.id : all[0].step.id;
  }
  const trails = Object.entries(TRACKS).map(([id, t]) => {
    const at = trackStep(state, id), n = onTrack(state, id);
    return `<div class="trail"><div class="sign">${ico(TRACK_ICON[id] || "flask", 40)}<b>${esc(t.name)}</b><span class="who"><button class="x" data-assign="${id}" data-d="-1" aria-label="Take a researcher off ${esc(t.name)}" ${n ? "" : "disabled"}>${ico("minus", 20)}</button>${ico("guest", 24)}${n}<button class="x" data-assign="${id}" data-d="1" aria-label="Put a researcher on ${esc(t.name)}" ${at && idle ? "" : "disabled"}>${ico("plus", 20)}</button></span></div>
      <div class="nodes" data-keep="${id}">${t.steps.map((step, i) => `<i class="link"></i>${stepNode(ui, state, id, step, i, at)}`).join("")}</div></div>`;
  }).join("");
  const { id, step, i } = all.find(x => x.step.id === ui.rsStep), at = trackStep(state, id), done = state.science.done.includes(step.id), now = at && at.i === i;
  const why = done ? "" : !hasStars(state, step.stars) ? `Needs ${step.stars} stars.` : now ? trackWhy(state, id) : `Needs ${TRACKS[id].steps[i - 1].name}.`;
  const time = done ? `${ico("check", 24)}Done` : `${ico("sun", 24)}${now ? `<span data-left="track:${id}"></span>` : span(state.sandbox ? 0 : stepMinutes(i) / DAY_MIN)}`;
  return head("research", "flask", crewPlate(ui, state, "researcher", "Researchers", crew.length ? `${idle} idle, ` : ""))
    + `<div class="trails">${trails}</div><div class="in about"><h3>${esc(step.name)}</h3><span>${esc(stepText(step))}</span>${flag(why)}<b>${time}</b></div>`;
}

// ---- Time Travel Lab ----
// "375 million years ago", "12,000 years ago": two significant figures under a million years, then millions.
function yearsAgo(y) {
  if (y >= 1e7) return `${Math.round(y / 1e6)} million years ago`;
  if (y >= 1e6) return `${+(y / 1e6).toFixed(1)} million years ago`;
  const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(y)) - 1)), r = Math.round(y / step) * step;
  return r >= 1e6 ? "1 million years ago" : `${r.toLocaleString("en-US")} years ago`;
}
const siteWindow = s => s.to >= 1e6 ? `${+(s.from / 1e6).toFixed(1)} to ${+(s.to / 1e6).toFixed(1)} million years ago` : `${yearsAgo(s.from).replace(" ago", "")} to ${yearsAgo(s.to)}`;
const siteName = (state, s) => state.science.seen[s.id] ? s.name : "Unscouted site";
const siteU = s => uAt(Math.sqrt(s.from * s.to));
const epochU = e => (e.pi + (e.ej + 0.5) / PERIODS[e.pi].epochs.length) / PERIODS.length;
// Where the ribbon opens: on the newest scouted site, else the newest one the park's rating can dig at, else the first.
function ttStart(state) {
  const shown = sitesShown(), sc = state.science;
  const s = shown.filter(x => sc.seen[x.id]).pop() || shown.filter(x => x.fauna.some(sp => SPECIES[sp] && hasStars(state, SPECIES[sp].stars))).pop() || shown[0];
  return s ? siteU(s) : 0.5;
}
// Keep the picked site one of the epoch's, and the picked animal one of the site's ("?" for one still undiscovered).
// Nothing left to bring back: every animal found and its genome complete.
const siteDone = (state, s) => siteComplete(state, s) && s.fauna.every(sp => !SPECIES[sp] || genomeOf(state, sp) >= 100);
const targetsOf = (state, s) => { const all = s.fauna.filter(sp => SPECIES[sp]), known = all.filter(sp => state.science.found[sp]); return known.length < all.length ? [...known, "?"] : known; };
function ttSettle(ui, state) {
  const here = sitesIn(yearsAt(ui.ttU).epoch);
  if (!here.some(s => s.id === ui.ttSite)) ui.ttSite = here[0] ? here[0].id : "";
  const s = siteById(ui.ttSite), t = s ? targetsOf(state, s) : [];
  if (!t.includes(ui.ttPick)) ui.ttPick = t.find(sp => sp === "?" || genomeOf(state, sp) < 100) || t[0] || "";
}
// The map with its pins. A pin's foot stands on the site; heads that would overlap (PIN map pixels) spread out side by side.
const PIN = 20;
function ttMapHtml(ui, state) {
  const now = yearsAt(ui.ttU), e = now.epoch, [W, H] = TIMELINE_MAP_SIZE, groups = [];
  for (const s of sitesIn(e).sort((a, b) => a.at[e.map][0] - b.at[e.map][0])) {
    const near = groups.find(g => g.some(o => Math.hypot(o.at[e.map][0] - s.at[e.map][0], o.at[e.map][1] - s.at[e.map][1]) < PIN));
    if (near) near.push(s); else groups.push([s]);
  }
  const pins = groups.map(g => {
    const mid = g.reduce((n, s) => n + s.at[e.map][0], 0) / g.length, top = Math.min(...g.map(s => s.at[e.map][1]));
    return g.map((s, i) => { const [x, y] = s.at[e.map], seen = state.science.seen[s.id];
      return `<i class="stem" style="left:${(x + 1) / W * 100}%;top:${top / H * 100}%;height:calc(${(y - top + 1) / H * 100}% + 24px)"></i><button class="round gt-site${seen ? " seen" : ""}" data-site="${s.id}" aria-pressed="${ui.ttSite === s.id}" aria-label="${esc(siteName(state, s))}" title="${esc(siteName(state, s))}" style="left:calc(${(mid + 1) / W * 100}% + ${(i - (g.length - 1) / 2) * 56}px);top:${top / H * 100}%">${ico(!seen ? "ask" : siteDone(state, s) ? "check" : "paw", 36)}</button>`; }).join("");
  }).join("");
  return `<div class="gt-when"><h2 class="gt-epoch">${esc(e.name)}</h2><span>${yearsAgo(now.years)}</span></div>
    <div class="gt-map"><img src="art/timeline/${e.map}.png" alt="Map of the Earth, ${esc(e.name)}" draggable="false">${pins}</div>
    <small class="gt-credit">Maps: Scotese and Wright (2018), CC BY 4.0</small>`;
}
const periodSites = id => epochsOf(id).flatMap(sitesIn);
function ttTrackHtml(ui) {
  const now = yearsAt(ui.ttU), p = now.epoch.period;
  return `<div class="gt-track" role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="${Math.round(ui.ttU * 1000)}" aria-valuetext="${esc(now.epoch.name + ", " + yearsAgo(now.years))}">
    ${PERIODS.map(x => `<span class="gt-bar${x.id === p ? " on" : ""}" data-period="${x.id}" title="${esc(x.id)}" style="background:${PERIOD_COLOR[x.id]};color:${x.id === "Triassic" ? "#fff" : "#1c130e"}">${esc(x.id.slice(0, 3))}${periodSites(x.id).length ? "<i></i>" : ""}</span>`).join("")}</div>`;
}
const ttEpochsHtml = (ui, state) => { const e = yearsAt(ui.ttU).epoch; return epochsOf(e.period).map(x => { const here = sitesIn(x);
  return `<button data-epoch="${EPOCHS.findIndex(y => y.name === x.name)}" aria-pressed="${x.name === e.name}">${here.length ? ico(here.some(s => !state.science.seen[s.id]) ? "ask" : "paw", 20) : ""}${esc(x.name.replace(" " + x.period, ""))}</button>`; }).join(""); };
// A drone's button: its price, or why it can't go.
const sendBtn = (label, price, data, why) => btn(why && why !== "Not enough money." ? why.replace(/\.$/, "") : `${label} ${money(price)}`, data, why, "o send", "drone");
const cost = (days, odds) => `<div class="row"><b>${ico("sun", 24)}${span(days)}</b>${odds === undefined ? "" : `<b>${ico("star", 24)}${Math.round(odds * 100)}% chance</b>`}</div>`;
function ttCardHtml(ui, state) {
  const s = siteById(ui.ttSite);
  if (!s) return `<div class="scene sand"><span class="none">No sites</span></div>`;
  const seen = !!state.science.seen[s.id], list = targetsOf(state, s), sp = seen ? ui.ttPick : "?", days = siteTripDays(state, s);
  let h = `<div><h3>${esc(siteName(state, s))}</h3><small>${seen ? esc(s.where) : siteWindow(s)}</small></div>`;
  if (seen && list.length > 1) h += `<div class="tabs">${list.map(x => `<button data-pick="${x}" aria-pressed="${x === sp}">${x === "?" ? "?" : esc(SPECIES[x].name)}</button>`).join("")}</div>`;
  if (sp === "?") {
    const why = scoutProblem(state, s);
    return h + `<div class="scene sand">${ico("ask", 96)}</div>${seen ? `<div class="big">Undiscovered</div>` : ""}${cost(days)}${why === "Not enough money." ? flag(why) : ""}${sendBtn("Scout", scoutCost(s), `data-scout="${s.id}"`, why)}`;
  }
  const g = genomeOf(state, sp), why = expeditionProblem(state, s, sp);
  h += `<div class="scene sand">${genomePic(sp, ui.small ? 300 : 330, 168, g, 8)}</div><div class="big">${esc(SPECIES[sp].name)}</div><div class="bar gene">${ico("dna", 28)}${bar("", g / 100, "dna")}<b>${Math.floor(g)}%</b></div>`;
  if (g >= 100) return h + `<div class="row"><b>${ico("check", 24)}Genome complete</b></div>`;
  const out = state.science.trips.find(t => t.kind === "dig" && t.sp === sp);
  if (out) return h + cost(days, tripOdds(state, s, sp)) + `<div class="row"><span>${out.again ? "Goes back until it's done" : "Last trip"}</span><button data-again="${sp}" data-on="${out.again ? "" : 1}">${out.again ? "Stop" : "Repeat"}</button></div>`;
  return h + cost(days, tripOdds(state, s, sp)) + (why === "Not enough money." ? flag(why) : "") + sendBtn("Send a drone", expeditionCost(s, sp), `data-dig="${s.id}" data-sp="${sp}"`, why);
}
function droneCard(state, i) {
  const t = state.science.trips.find(x => x.slot === i), s = t && siteById(t.site);
  return `<div class="in drone${t ? " out" : ""}">${ico("drone", 40)}<span>Drone ${i + 1}<small${t ? ` title="${t.kind === "scout" ? "Scouting" : "Looking for " + esc(SPECIES[t.sp].name)}, ${esc(siteName(state, s))}"` : ""}>${t ? t.kind === "scout" ? "Scouting" : esc(SPECIES[t.sp].name) : "Ready"}</small>${t ? `${bar(`trip:${t.id}`)}<small data-left="trip:${t.id}"></small>` : ""}</span></div>`;
}
function reportHtml(r) {
  const s = siteById(r.site);
  return `<div class="in report" role="status"><small>Day ${r.day}, Drone ${r.slot + 1}</small><h3>${esc(s ? s.name : r.site)}</h3>${r.lines.map(([t, big]) => `<span${big ? ` class="won"` : ""}>${big ? ico("star", 24) : ""}${esc(t)}</span>`).join("")}<button data-report="${r.id}">Done</button></div>`;
}
// The timeline's moving parts, redrawn in place while the ribbon is dragged so it keeps the pointer.
export function ttRefresh(ui, side) {
  const state = ui.world.state, now = yearsAt(ui.ttU), q = s => side.querySelector(s);
  ttSettle(ui, state);
  for (const [id, html] of [["#ttMap", ttMapHtml], ["#ttEpochs", ttEpochsHtml], ["#ttCard", ttCardHtml]]) if (q(id)) q(id).innerHTML = html(ui, state);
  const tr = q(".gt-track");
  if (tr) {
    tr.setAttribute("aria-valuenow", Math.round(ui.ttU * 1000)); tr.setAttribute("aria-valuetext", `${now.epoch.name}, ${yearsAgo(now.years)}`);
    for (const x of tr.children) x.classList.toggle("on", x.dataset.period === now.epoch.period);
  }
  // The board now shows what labHtml would draw, so the refresh loop leaves it (and the ribbon's focus) alone.
  const b = state.buildings.find(b => b.id === ui.selectedBld);
  if (b) ui.lastPanel = labHtml(ui, b);
  labLive(ui, side);
}
function timeTravelHtml(ui, state) {
  const sc = state.science, price = nextDronePrice(state), read = ui.ttTab === "reports";
  if (ui.ttU === undefined) ui.ttU = ttStart(state);
  ttSettle(ui, state);
  const h = head("timetravel", "drone", `<button class="lead" data-tab="tt" data-k="${read ? "lab" : "reports"}" aria-pressed="${read}">${ico("bell", 28)}Reports${sc.reports.length ? ` ${sc.reports.length}` : ""}</button>`);
  if (read) return h + (sc.reports.length ? `<div class="reports">${sc.reports.map(reportHtml).join("")}</div>` : `<div class="in none">No reports</div>`);
  return h + `<div class="gt"><div class="gt-left"><div id="ttMap">${ttMapHtml(ui, state)}</div>${ttTrackHtml(ui)}<div id="ttEpochs" class="epochs">${ttEpochsHtml(ui, state)}</div></div>
    <div class="gt-right"><div id="ttCard" class="in">${ttCardHtml(ui, state)}</div><div class="drones">${Array.from({ length: sc.drones }, (_, i) => droneCard(state, i)).join("")}</div>
      ${sc.drones < SCIENCE.drones.max ? btn(`Buy a drone ${money(price)}`, "data-drone", afford(state, price) ? "" : "Not enough money.", "", "coin") : ""}</div></div>`;
}

// An animal's Sell button, or the "Are you sure?" that replaces its buttons once it's pressed (ui.sellAsk).
const sellSure = (ui, a) => ui.sellAsk === a.id
  ? `<span>Are you sure?</span><button class="o" data-sell-yes="${a.id}">Yes</button><button data-sell-no>No</button>` : "";
export const sellBtn = (a, price) => `<button data-sell="${a.id}">Sell $${price.toLocaleString("en-US")}</button>`;

// ---- Genetics Lab ----
const tank = c => `<div class="tank"><i class="lid"></i><div class="glass">${c ? `<i class="goo" data-level="clone:${c.id}"></i>${animalPic(c.sp, 164, 120, 8)}` : ""}<i class="shine"></i></div><i class="foot"></i><span>${c ? esc(SPECIES[c.sp].name) : "Empty"}</span><small${c ? ` data-left="clone:${c.id}"` : ""}>${c ? "" : "Ready"}</small></div>`;
function genomeCard(state, sp) {
  const g = genomeOf(state, sp), known = isFound(state, sp) || g > 0, ready = g >= 100, why = ready ? cloneProblem(state, sp) : "";
  return `<div class="in gene-card${ready ? " ready" : ""}"><span class="art">${genomePic(sp, 168, 88, g, 8)}</span><span>${known ? esc(SPECIES[sp].name) : "?"}</span>${ready
    ? `<small>${ico("sun", 20)}${span(cloneMinutes(state, sp) / DAY_MIN)}</small>${btn(`Clone ${money(SPECIES[sp].price)}`, `data-clone="${sp}"`, why)}`
    : `<span class="gene">${known ? `${ico("dna", 24)}${Math.floor(g)}%` : ico("lock", 24)}</span>`}</div>`;
}
function geneticsHtml(ui, state) {
  const sc = state.science, crates = state.animals.filter(a => a.crated), all = Object.keys(SPECIES), inc = incubators(state), boxes = ui.gnTab === "crates";
  const where = a => a.carried ? "Being carried" : state.exhibits.find(e => e.id === a.ex)?.name || "Outside";
  const right = boxes
    ? `<div class="row"><h3>Crates</h3><b class="tally">${crates.length}</b></div>${crates.length ? crates.map(a => `<div class="in boxed"><span class="art">${animalPic(a.sp, 112, 64)}</span><span>${esc(a.name)}<small>${esc(where(a))}</small></span><span class="btns">${a.carried ? "" : sellSure(ui, a) || ui.crateBtns(a)}</span></div>`).join("") : `<div class="in none">No crates</div>`}`
    : `<div class="row"><h3>Genome collection</h3><b class="tally">${all.filter(sp => genomeOf(state, sp) >= 100).length} of ${all.length}</b></div><div class="genes">${all.map(sp => genomeCard(state, sp)).join("")}</div>`;
  return head("genetics", "dna", crewPlate(ui, state, "geneticist", "Geneticists") + `<button class="lead" data-tab="gn" data-k="${boxes ? "clone" : "crates"}" aria-pressed="${boxes}">${ico("crate", 28)}Crates ${crates.length}</button>`)
    + `<div class="gn${boxes ? " boxes" : ""}"><div><h3>Incubators</h3>${inc ? `<div class="tanks">${Array.from({ length: inc }, (_, i) => tank(sc.clones.find(x => x.slot === i))).join("")}</div>` : `<div class="in none">No geneticists</div>`}</div><div>${right}</div></div>`;
}

export function labHtml(ui, b) {
  const lab = BUILDINGS[b.type].lab, state = ui.world.state;
  return lab === "research" ? researchHtml(ui, state) : lab === "timetravel" ? timeTravelHtml(ui, state) : geneticsHtml(ui, state);
}

// Fill the moving bars, tanks and times: data-p, data-level and data-left name "track:<id>", "trip:<id>" or "clone:<id>".
export function labLive(ui, side) {
  const state = ui.world.state, sc = state.science, now = nowMin(state);
  const timed = x => x && [(now - x.start) / ((x.end - x.start) || 1), `${span((x.end - now) / DAY_MIN)} left`];
  const of = key => {
    const [k, id] = key.split(":");
    if (k !== "track") return timed((k === "trip" ? sc.trips : sc.clones).find(x => x.id === +id));
    const at = trackStep(state, id); if (!at) return null;
    const prog = sc.tracks[id]?.prog || 0, n = onTrack(state, id), full = state.sandbox ? 0 : stepMinutes(at.i);
    return [full ? prog / full : 0, n && full ? `${span((full - prog) / n / DAY_MIN)} left` : prog ? `${Math.round(prog / full * 100)}% done` : span(full / DAY_MIN)];
  };
  const pct = v => Math.round(Math.max(0, Math.min(1, v[0])) * 100) + "%";
  for (const el of side.querySelectorAll("[data-p]")) { const v = of(el.dataset.p); if (v) el.firstElementChild.style.width = pct(v); }
  for (const el of side.querySelectorAll("[data-level]")) { const v = of(el.dataset.level); if (v) el.style.height = pct(v); }
  for (const el of side.querySelectorAll("[data-left]")) { const v = of(el.dataset.left); if (v && el.textContent !== v[1]) el.textContent = v[1]; }
}

// A click on a lab's board. Returns the refusal, or "" (also for clicks that aren't lab controls).
export function labAction(ui, el) {
  const w = ui.world, d = el.dataset;
  ui.crewAsk = d.crewAsk || "";
  if (d.crewAsk || d.crewNo !== undefined) return "";
  if (d.tab) { if (d.tab === "tt") ui.ttTab = d.k; else ui.gnTab = d.k; return ""; }
  if (d.step) { ui.rsStep = d.step; return ""; }
  if (d.epoch) { const e = EPOCHS[Number(d.epoch)], s = sitesIn(e)[0]; ui.ttU = s && epochOf(Math.sqrt(s.from * s.to)) === e ? siteU(s) : epochU(e); return ""; }
  if (d.site) { ui.ttSite = d.site; ui.ttPick = ""; return ""; }
  if (d.pick) { ui.ttPick = d.pick; return ""; }
  if (d.hireCrew) return w.hireCrew(d.hireCrew);
  if (d.fire) return w.fireCrew(d.fire);
  if (d.assign) { const why = w.assign(d.assign, Number(d.d)), at = trackStep(w.state, d.assign); if (!why && at) ui.rsStep = at.step.id; return why; }
  if (d.drone !== undefined) return w.buyDrone();
  if (d.scout) return w.scout(d.scout);
  if (d.again) return w.repeatTrip(d.again, !!d.on);
  if (d.dig) return w.expedition(d.dig, d.sp);
  if (d.report) return w.dismissReport(Number(d.report));
  if (d.clone) return w.clone(d.clone);
  if (d.sell) { ui.sellAsk = Number(d.sell); return ""; }
  if (d.sellNo !== undefined) { ui.sellAsk = 0; return ""; }
  if (d.sellYes) { ui.sellAsk = 0; return w.sellAnimal(Number(d.sellYes)); }
  return "";
}

// The ribbon: drag along it or use the keys for any time; a tap on a period goes to its first unfinished site. Bound once on #side.
export function labBind(ui, side) {
  side.addEventListener("pointerdown", ev => {
    const tr = ev.target.closest(".gt-track"); if (!tr) return;
    const x0 = ev.clientX; let moved = false;
    const go = x => { const r = tr.getBoundingClientRect(); ui.ttU = Math.max(0, Math.min(1, (x - r.left) / r.width)); ttRefresh(ui, side); };
    try { tr.setPointerCapture(ev.pointerId); } catch { /* not a live pointer */ } tr.focus(); ui.holdPanel = true; go(x0);
    const mv = e => { if (moved || Math.abs(e.clientX - x0) > 4) { moved = true; go(e.clientX); } };
    const up = () => {
      tr.removeEventListener("pointermove", mv); tr.removeEventListener("pointerup", up); tr.removeEventListener("pointercancel", up); ui.holdPanel = false;
      const here = moved ? [] : periodSites(yearsAt(ui.ttU).epoch.period), s = here.find(s => !siteDone(ui.world.state, s)) || here[0];
      if (s) { ui.ttU = siteU(s); ui.ttSite = s.id; ttRefresh(ui, side); }
    };
    tr.addEventListener("pointermove", mv); tr.addEventListener("pointerup", up); tr.addEventListener("pointercancel", up);
  });
  side.addEventListener("keydown", ev => {
    const tr = ev.target.closest(".gt-track"); if (!tr) return;
    const e = yearsAt(ui.ttU).epoch, i = EPOCHS.indexOf(e), slice = 1 / PERIODS.length / PERIODS[e.pi].epochs.length;
    const jump = k => epochU(EPOCHS[Math.max(0, Math.min(EPOCHS.length - 1, i + k))]);
    const to = { ArrowLeft: ui.ttU - slice / 20, ArrowDown: ui.ttU - slice / 20, ArrowRight: ui.ttU + slice / 20, ArrowUp: ui.ttU + slice / 20, PageDown: jump(-1), PageUp: jump(1), Home: 0, End: 1 }[ev.key];
    if (to === undefined) return;
    ev.preventDefault(); ui.ttU = Math.max(0, Math.min(1, to)); ttRefresh(ui, side);
  });
}
