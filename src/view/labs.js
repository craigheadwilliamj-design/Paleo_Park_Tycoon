// The labs' boards, open over the whole map (#side.full): the Time Travel Lab's map of the Earth with a ribbon of periods under it and what's known of the time
// picked, and the Genetics Lab's incubator tanks and genome collection. (An old park's Research Lab opens the Research board, research.js.)
// Every button is a world command, and labAction returns the command's reason when it's refused. What moves with the clock
// (bars, tank levels, times left) is filled in place by labLive, so the board's HTML only changes when something happens.
import { SPECIES, PERIODS, BUILDINGS, PERIOD_COLOR, TIMELINE_MAP_SIZE } from "../sim/data.js";
import { SCIENCE, DAY_MIN } from "../sim/config.js";
import { TECHS } from "../sim/progress.js";
import { afford } from "../sim/money.js";
import { crewOf, tripProblem, canRepeat, researchProblem, tripCost, tripDays, tripOdds, samplesOf, qualityOf, lockOdds, precision, scouting, knownAs, isFound, periodOpen, canTarget, recovered, nothingNow, clonePrice, waiting, findable, starsFor, nextFind, speciesIn, plantsIn, plantSamples, plantGenome, plantKnown,
         nextDronePrice, genomeOf, cloneProblem, cloneMinutes, incubators, nowMin, sitesIn, INTERVALS, agesOf, EPOCHS, epochsOf, yearsAt, uAt } from "../sim/science.js";
import { esc, fmtMoney as money, ico, animalPic, genomePic, plantPic } from "./icons.js";
import { researchHtml } from "./research.js";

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

// ---- Time Travel Lab ----
// "375 million years ago", "12,000 years ago": two significant figures under a million years, then millions.
function yearsAgo(y) {
  if (y >= 1e7) return `${Math.round(y / 1e6)} million years ago`;
  if (y >= 1e6) return `${+(y / 1e6).toFixed(1)} million years ago`;
  const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(y)) - 1)), r = Math.round(y / step) * step;
  return r >= 1e6 ? "1 million years ago" : `${r.toLocaleString("en-US")} years ago`;
}
const span2 = iv => iv.to >= 1e6 ? `${+(iv.from / 1e6).toFixed(1)} to ${+(iv.to / 1e6).toFixed(1)} million years ago` : iv.to > 100 ? `${yearsAgo(iv.from).replace(" ago", "")} to ${yearsAgo(iv.to)}` : `${yearsAgo(iv.from).replace(" ago", "")} ago to today`;
const middle = iv => uAt(Math.sqrt(iv.from * iv.to));
const epochU = e => (e.pi + (e.ej + 0.5) / PERIODS[e.pi].epochs.length) / PERIODS.length;
// Where the ribbon opens: on the newest open period with a genome left to finish.
const ttStart = state => { const p = PERIODS.filter(p => periodOpen(state, p.id)).reverse(), at = p.find(p => !nothingNow(state, INTERVALS[p.id])) || p[0]; return at ? periodU(at.id) : 0.5; };
// A period's first epoch with anything living in it.
const periodU = id => epochU(epochsOf(id).find(e => speciesIn(INTERVALS[e.name]).length) || epochsOf(id)[0]);
// Where a drone would go: the whole period the ribbon is in, or its epoch or age, as finely as was picked (ui.ttFine) and Temporal Precision allows.
function ttAim(ui, state) {
  const { years, epoch: e } = yearsAt(ui.ttU), fine = Math.min(ui.ttFine || 0, precision(state));
  return fine >= 2 && agesOf(e.name).find(a => years <= a.from && years > a.to) || INTERVALS[fine ? e.name : e.period];
}
// Keep the animal a drone is after one it can be sent after.
function ttSettle(ui, state) { if (ui.ttPick && !canTarget(state, ttAim(ui, state), ui.ttPick)) ui.ttPick = ""; }
// The map, with a dot where each animal found so far is known from. Only to look at: drones go by time.
function ttMapHtml(ui, state) {
  const now = yearsAt(ui.ttU), e = now.epoch, [W, H] = TIMELINE_MAP_SIZE;
  const dots = sitesIn(e).map(s => { const found = s.fauna.filter(sp => isFound(state, sp)); if (!found.length) return ""; const [x, y] = s.at[e.map];
    return `<i class="gt-dot" style="left:${(x + 1) / W * 100}%;top:${(y + 1) / H * 100}%" role="img" title="${esc(`${s.name}, ${s.where}: ${found.map(sp => SPECIES[sp].name).join(", ")}`)}"></i>`; }).join("");
  return `<div class="gt-when"><h2 class="gt-epoch">${esc(e.name)}</h2><span>${yearsAgo(now.years)}</span></div>
    <div class="gt-map${periodOpen(state, e.period) ? "" : " shut"}"><img src="art/timeline/${e.map}.png" alt="Map of the Earth, ${esc(e.name)}" draggable="false">${dots}</div>
    <small class="gt-credit">Maps: Scotese and Wright (2018), CC BY 4.0</small>`;
}
function ttTrackHtml(ui, state) {
  const now = yearsAt(ui.ttU), p = now.epoch.period;
  return `<div class="gt-track" role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="${Math.round(ui.ttU * 1000)}" aria-valuetext="${esc(now.epoch.name + ", " + yearsAgo(now.years))}">
    ${PERIODS.map(x => { const open = periodOpen(state, x.id); return `<span class="gt-bar${x.id === p ? " on" : ""}${open ? "" : " shut"}" data-period="${x.id}" title="${esc(x.id)}${open ? "" : ", not calibrated"}" style="background-color:${PERIOD_COLOR[x.id]};color:${x.id === "Triassic" ? "#fff" : "#1c130e"}">${open ? "" : ico("lock", 20)}<b>${esc(x.id.slice(0, 3))}</b>${open && recovered(state, INTERVALS[x.id]) ? ico("check", 20) : ""}</span>`; }).join("")}</div>`;
}
// The period's epochs, and the epoch's ages once drones can be that precise. Without precision they still move the map, and drones go to the whole period.
function ttEpochsHtml(ui, state) {
  const e = yearsAt(ui.ttU).epoch, aim = ttAim(ui, state), fine = precision(state), ages = fine >= 2 ? agesOf(e.name).filter(a => speciesIn(a).length) : [];
  const b = (attr, name, on) => `<button ${attr} aria-pressed="${on}">${esc(name)}</button>`;
  return `<div>${fine ? b(`data-fine="0"`, `All ${e.period}`, aim.level === 0) : ""}${epochsOf(e.period).map(x => b(`data-epoch="${EPOCHS.indexOf(EPOCHS.find(y => y.name === x.name))}"`, x.name.replace(" " + x.period, ""), fine ? aim.level > 0 && x.name === e.name : x.name === e.name)).join("")}</div>`
    + (ages.length && aim.level ? `<div class="ages">${ages.map(a => b(`data-age="${esc(a.id)}"`, a.id, aim.id === a.id)).join("")}</div>` : "");
}
// The stars an animal there is waiting for, if the park hasn't had them.
const gate = (state, sp) => findable(state, sp) ? "" : `${ico("star", 18)}${starsFor(state, sp)}`;
// What's known of the animals there: those with DNA, then what scouting shows of the rest.
function ttPool(ui, state, iv) {
  const all = speciesIn(iv), known = all.filter(sp => knownAs(state, sp) === 2), shapes = all.filter(sp => knownAs(state, sp) === 1), have = all.filter(sp => genomeOf(state, sp) >= 100).length;
  const tile = sp => { const g = genomeOf(state, sp), aim = canTarget(state, iv, sp), on = ui.ttPick === sp, inner = `<span class="art">${genomePic(sp, 76, 40, g, 2)}</span><b>${esc(SPECIES[sp].name)}</b><span class="foot">${g >= 100 ? `${ico("check", 18)}Complete` : g > 0 ? `${bar("", g / 100, "dna")}${Math.floor(g)}%` : gate(state, sp) || "No DNA"}</span>`;
    return aim ? `<button class="kind" data-aim="${sp}" aria-pressed="${on}" title="${on ? "Any animal" : "Look for this one"}">${inner}</button>` : `<div class="kind">${inner}</div>`; };
  const later = waiting(state, iv), found = plantSamples(state) ? "animals" : "found";
  const count = scouting(state) >= 1 ? `${all.filter(sp => isFound(state, sp)).length} of ${all.length} ${found}` : `${all.filter(sp => isFound(state, sp)).length} ${found}`;
  const rest = all.length > known.length + shapes.length ? `<div class="kind dark"><span class="art">${ico("ask", 36)}</span><b>${scouting(state) >= 1 ? `${all.length - known.length} more` : "Unknown"}</b></div>` : "";
  return `<div class="row"><span>${count}</span><span>${ico("dna", 20)}${have} complete</span></div>${later.length ? `<div class="row"><span>${scouting(state) >= 1 ? `${later.length} more` : "More"} at higher stars</span><span>${ico("star", 20)}${nextFind(state, iv)}</span></div>` : ""}<div class="kinds" data-keep="kinds">${known.sort((a, b) => genomeOf(state, b) % 100 - genomeOf(state, a) % 100).map(tile).join("")}${shapes.map(sp => `<div class="kind dark"><span class="art">${SPECIES[sp].sprite ? `<span class="genome"><span class="shade">${animalPic(sp, 76, 40)}</span></span>` : ico("ask", 36)}</span><b>?</b><span class="foot">${gate(state, sp)}</span></div>`).join("")}${rest}${plantTiles(state, iv)}</div>`;
}
// The plants there, once drones bring their DNA back.
const plantTiles = (state, iv) => !plantSamples(state) ? "" : plantsIn(iv).map(id => { const g = plantGenome(state, id), known = plantKnown(state, id);
  return `<div class="kind plant${g ? "" : " dark"}"><span class="art">${plantPic(id, 76, 44, g)}</span><b>${known ? esc(BUILDINGS[id].short || BUILDINGS[id].name) : "?"}</b>${known ? `<span class="foot">${g >= 100 ? `${ico("check", 18)}Complete` : g > 0 ? `${bar("", g / 100, "dna")}${Math.floor(g)}%` : "No DNA"}</span>` : ""}</div>`; }).join("");
// A drone's button: its price, or why it can't go.
const sendBtn = (label, price, data, why) => btn(why && why !== "Not enough money." ? why.replace(/\.$/, "") : `${label} ${money(price)}`, data, why, "o send", "drone");
function ttCardHtml(ui, state) {
  const iv = ttAim(ui, state), open = periodOpen(state, iv.period), top = `<div><h3>${esc(iv.id)}</h3><small>${span2(iv)}</small></div>`;
  if (!speciesIn(iv).length && !(plantSamples(state) && plantsIn(iv).length)) return `${top}<div class="scene sand"><span class="none">No animals known</span></div>`;
  if (!open) {
    const id = `cal:${iv.period}`, why = researchProblem(state, id);
    return `${top}<div class="scene sand shut">${ico("lock", 72)}</div><div class="big">Not calibrated</div>${scouting(state) >= 1 ? ttPool(ui, state, iv) : ""}${why ? flag(why) : ""}${btn(`Calibrate ${TECHS[id].cost}`, `data-research="${id}"`, why, "o send", "flask")}`;
  }
  const why = tripProblem(state, iv, ui.ttPick), done = why === "Fully recovered.", odds = lockOdds(state);
  let h = top + ttPool(ui, state, iv);
  if (done) return `${h}<div class="big">${ico("check", 28)}Fully recovered</div>`;
  h += `<div class="facts"><span title="Expedition time">${ico("sun", 22)}${span(tripDays(state, iv))}</span><span title="Chance it brings anything back">${ico("star", 22)}${Math.round(tripOdds(iv) * 100)}%</span><span title="Samples a trip, and how much of a genome each is worth">${ico("dna", 22)}${samplesOf(state)} x ${qualityOf(state)}%</span>${plantSamples(state) ? `<span title="Plant samples a trip">${ico("leaf", 22)}${plantSamples(state)}</span>` : ""}</div>`;
  if (odds) h += `<div class="row"><span>Looking for</span><b>${ui.ttPick ? `${esc(SPECIES[ui.ttPick].name)} ${Math.round(odds * 100)}%` : "Any animal"}</b>${ui.ttPick ? `<button data-aim="" aria-label="Any animal">X</button>` : ""}</div>`;
  return h + (why === "Not enough money." ? flag(why) : "") + sendBtn("Send a drone", tripCost(iv), `data-send="${esc(iv.id)}"`, why);
}
function droneCard(state, i) {
  const t = state.science.trips.find(x => x.slot === i);
  return `<div class="in drone${t ? " out" : ""}">${ico("drone", 40)}<span>Drone ${i + 1}<small${t ? ` title="${esc(t.iv)}${t.sp ? ", " + esc(SPECIES[t.sp].name) : ""}"` : ""}>${t ? esc(t.sp ? SPECIES[t.sp].name : t.iv) : "Ready"}</small>${t ? `${bar(`trip:${t.id}`)}<small data-left="trip:${t.id}"></small>${canRepeat(state) ? `<button class="t" data-again="${t.id}" data-on="${t.again ? "" : 1}">${t.again ? "Stop repeating" : "Repeat"}</button>` : ""}` : ""}</span></div>`;
}
function reportHtml(r) {
  return `<div class="in report${[...r.got, ...(r.plants || [])].some(g => g.fresh) ? " new" : ""}" role="status"><small>Day ${r.day}, Drone ${r.slot + 1}${r.sp ? `, after ${esc(SPECIES[r.sp].name)}` : ""}</small><h3>${esc(r.iv)}</h3>${r.failed ? `<span>Came back empty handed.</span>` : ""}${r.got.map(g => `<div class="got"><span class="art">${genomePic(g.sp, 84, 48, g.to, 2)}</span><span>${g.fresh ? `<em>Discovered</em>` : ""}${g.to >= 100 ? `<em class="whole">Genome complete</em>` : ""}<b>${esc(SPECIES[g.sp].name)}</b><small>${count(g.n, "sample")}, ${Math.floor(g.from)}% to ${Math.floor(g.to)}%</small></span></div>`).join("")}${(r.plants || []).map(g => `<div class="got"><span class="art">${plantPic(g.id, 84, 64, g.to)}</span><span>${g.fresh ? `<em>Discovered</em>` : ""}${g.to >= 100 ? `<em class="whole">Genome complete</em>` : ""}<b>${esc(BUILDINGS[g.id].name)}</b><small>${count(g.n, "sample")}, ${Math.floor(g.from)}% to ${Math.floor(g.to)}%</small></span></div>`).join("")}<button data-report="${r.id}">Done</button></div>`;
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
  return h + `<div class="gt"><div class="gt-left"><div id="ttMap">${ttMapHtml(ui, state)}</div>${ttTrackHtml(ui, state)}<div id="ttEpochs" class="epochs">${ttEpochsHtml(ui, state)}</div></div>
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
  const g = genomeOf(state, sp), as = knownAs(state, sp), known = as === 2, ready = g >= 100, why = ready ? cloneProblem(state, sp) : "";
  return `<div class="in gene-card${ready ? " ready" : ""}"><span class="art">${as && (known || SPECIES[sp].sprite) ? genomePic(sp, 168, 88, g, 8, 0.5) : ico("ask", 56)}</span><span>${known ? esc(SPECIES[sp].name) : "?"}</span>${ready
    ? `<small>${ico("sun", 20)}${span(cloneMinutes(state, sp) / DAY_MIN)}</small>${btn(`Clone ${money(clonePrice(state, sp))}`, `data-clone="${sp}"`, why)}`
    : `<span class="gene">${known ? `${ico("dna", 24)}${Math.floor(g)}%` : ico("lock", 24)}</span>`}</div>`;
}
// The collection's tabs: every animal, or one period's (ui.gnPeriod, "" for all), oldest first like the Animals shelf.
const geneTabs = at => `<div class="tabs eras" role="tablist" aria-label="Period">${["", ...PERIODS.map(p => p.id)].map(p => `<button role="tab" data-gene-tab="${p}" aria-selected="${p === at}">${p || "All"}</button>`).join("")}</div>`;
function geneticsHtml(ui, state) {
  const sc = state.science, crates = state.animals.filter(a => a.crated), at = ui.gnPeriod || "", all = Object.keys(SPECIES).filter(sp => !at || SPECIES[sp].period === at), inc = incubators(state), boxes = ui.gnTab === "storage";
  const where = a => a.carried ? "Being carried" : state.exhibits.find(e => e.id === a.ex)?.name || "Outside";
  const page = (k, icon, label, on) => `<button role="tab" data-tab="gn" data-k="${k}" aria-selected="${on}">${ico(icon, 24)}${label}</button>`;
  const pages = `<div class="tabs pages" role="tablist" aria-label="Genetics Lab">${page("genomes", "dna", "Genomes", !boxes)}${page("storage", "crate", `Storage${crates.length ? ` ${crates.length}` : ""}`, boxes)}</div>`;
  const right = boxes
    ? `<div class="row">${pages}</div>${crates.length ? crates.map(a => `<div class="in boxed"><span class="art">${animalPic(a.sp, 112, 64)}</span><span>${esc(a.name)}<small>${esc(where(a))}</small></span><span class="btns">${a.carried ? "" : sellSure(ui, a) || ui.crateBtns(a)}</span></div>`).join("") : `<div class="in none">No crates</div>`}`
    : `<div class="row">${pages}<b class="tally">${all.filter(sp => genomeOf(state, sp) >= 100).length} of ${all.length}</b></div>${geneTabs(at)}<div class="genes">${all.map(sp => genomeCard(state, sp)).join("")}</div>`;
  return head("genetics", "dna", crewPlate(ui, state, "geneticist", "Geneticists"))
    + `<div class="gn"><div><h3>Incubators</h3>${inc ? `<div class="tanks">${Array.from({ length: inc }, (_, i) => tank(sc.clones.find(x => x.slot === i))).join("")}</div>` : `<div class="in none">No geneticists</div>`}</div><div>${right}</div></div>`;
}

export function labHtml(ui, b) {
  const lab = BUILDINGS[b.type].lab, state = ui.world.state;
  return lab === "research" ? researchHtml(ui) : lab === "timetravel" ? timeTravelHtml(ui, state) : geneticsHtml(ui, state);
}

// Fill the moving bars, tanks and times: data-p, data-level and data-left name "trip:<id>" or "clone:<id>".
export function labLive(ui, side) {
  const state = ui.world.state, sc = state.science, now = nowMin(state);
  const timed = x => x && [(now - x.start) / ((x.end - x.start) || 1), `${span((x.end - now) / DAY_MIN)} left`];
  const of = key => { const [k, id] = key.split(":"); return timed((k === "trip" ? sc.trips : sc.clones).find(x => x.id === +id)); };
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
  if (d.geneTab !== undefined) { ui.gnPeriod = d.geneTab; return ""; }
  if (d.catTab) { ui.rsCat = d.catTab; return ""; }
  if (d.tech) { ui.rsTech = d.tech; return ""; }
  if (d.research) return w.research(d.research);
  if (d.fine) { ui.ttFine = Number(d.fine); return ""; }
  if (d.epoch) { ui.ttU = epochU(EPOCHS[Number(d.epoch)]); ui.ttFine = 1; return ""; }
  if (d.age) { ui.ttU = middle(INTERVALS[d.age]); ui.ttFine = 2; return ""; }
  if (d.aim !== undefined) { ui.ttPick = ui.ttPick === d.aim ? "" : d.aim; return ""; }
  if (d.hireCrew) return w.hireCrew(d.hireCrew);
  if (d.fire) return w.fireCrew(d.fire);
  if (d.drone !== undefined) return w.buyDrone();
  if (d.again) return w.repeatTrip(Number(d.again), !!d.on);
  if (d.send) return w.expedition(d.send, ui.ttPick || "");
  if (d.report) return w.dismissReport(Number(d.report));
  if (d.clone) return w.clone(d.clone);
  if (d.sell) { ui.sellAsk = Number(d.sell); return ""; }
  if (d.sellNo !== undefined) { ui.sellAsk = 0; return ""; }
  if (d.sellYes) { ui.sellAsk = 0; return w.sellAnimal(Number(d.sellYes)); }
  return "";
}

// The ribbon: drag along it or use the keys for any time; a tap on a period aims at all of it. Bound once on #side.
export function labBind(ui, side) {
  side.addEventListener("pointerdown", ev => {
    const tr = ev.target.closest(".gt-track"); if (!tr) return;
    const x0 = ev.clientX; let moved = false;
    const go = x => { const r = tr.getBoundingClientRect(); ui.ttU = Math.max(0, Math.min(1, (x - r.left) / r.width)); ttRefresh(ui, side); };
    try { tr.setPointerCapture(ev.pointerId); } catch { /* not a live pointer */ } tr.focus(); ui.holdPanel = true; go(x0);
    const mv = e => { if (moved || Math.abs(e.clientX - x0) > 4) { moved = true; go(e.clientX); } };
    const up = () => {
      tr.removeEventListener("pointermove", mv); tr.removeEventListener("pointerup", up); tr.removeEventListener("pointercancel", up); ui.holdPanel = false;
      if (!moved) { ui.ttU = periodU(yearsAt(ui.ttU).epoch.period); ui.ttFine = 0; ttRefresh(ui, side); }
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
