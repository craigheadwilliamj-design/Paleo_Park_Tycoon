// The boards on the right: a pen, an animal's own page, a building, the crew, the money, messages, the labs' doors and the park's
// switches. Each is HTML from the state; ui.js puts it up, and turns the buttons' data- attributes into world commands.
import { artUrl } from "./art.js";
import { broken } from "../sim/rides.js";
import { MURK, murkStage, isTank, seaKnown, seaPrice, seaRank, filterPen, filterWalls, filterRate, waterLoad, waterFlags, tankWalls } from "../sim/water.js";
import { filthy, dockPen } from "../sim/dung.js";
import { BIOMES, BUILDINGS, SPECIES, TASTES, SEAS } from "../sim/data.js";
import { grimeOf, overflowing, isShut } from "../sim/litter.js";
import { DEBT, PRESTIGE, STAFF, ANIMAL, SHOPS, NAME_MAX, WATER, DAY_MIN, SIGNS } from "../sim/config.js";
import { habitatScore, minRoom, lowWalls } from "../sim/habitat.js";
import { animalsIn, needsOf, swims, stressedAt } from "../sim/animals.js";
import { hasShelter, roomFor, hidden } from "../sim/dens.js";
import { friendsOf, rivalsOf, leaderOf, isNew } from "../sim/social.js";
import { preysOn, preyFor, sour } from "../sim/hunts.js";
import { condition, worstFence } from "../sim/exhibits.js";
import { tiredOf, canPlay } from "../sim/play.js";
import { crewOf, effect } from "../sim/science.js";
import { runCost, ranToday, climateBill } from "../sim/climate.js";
import { pointsText } from "./research.js";
import { heldIn, shedRoom } from "../sim/stores.js";
import { wages } from "../sim/staff.js";
import { fairTicket, visitStars, moodOf, favorite, review, words, guestName, tasteOf, grumbleInfo } from "../sim/opinions.js";
import { satisfaction, nextStars } from "../sim/prestige.js";
import { parkDraw, ticketPull } from "../sim/guests.js";
import { upkeepOf } from "../sim/upkeep.js";
import { sells, fancy, priceOf, kindPrice, inSight } from "../sim/shops.js";
import { freeSeats } from "../sim/seats.js";
import { boardPens } from "../sim/signs.js";
import { partyOf } from "../sim/parties.js";
import { stars, nextStar, wageOf } from "../sim/people.js";
import { esc, fmtMoney, fmtTemp, ico, foodIcon, FOOD_ICON, pips, animalPic, person, starRow, traitRows, animalTraits, guestPic, guestMug } from "./icons.js";
import { comfortOf } from "../sim/weather.js";
import { spriteOf } from "./placeholder.js";
import { jobOf, stuck } from "./overlay.js";

const cap = s => s[0].toUpperCase() + s.slice(1);
const X = `<button class="x" data-close aria-label="Close">X</button>`;
const title = (t, extra = "") => `<header><h2>${esc(t)}</h2>${extra}${X}</header>`;
// The pencil that renames an exhibit or an animal, and the header with the box to type in once it's pressed.
const pencil = x => `<button class="x g" data-name="${x.id}" aria-label="Rename">${ico("pencil", 24)}</button>`;
const naming = (ui, x, label) => ui.naming !== x.id ? "" : `<header class="naming"><input id="name-box" maxlength="${NAME_MAX}" value="${esc(x.name)}" aria-label="${label}" autocomplete="off" enterkeyhint="done"><button class="x g" data-name-ok aria-label="Save name">${ico("check", 24)}</button>${X}</header>`;
const row = (k, v) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
const note = (icon, text) => `<span class="what">${ico(icon, 24)}<span>${text}</span></span>`;
const need = (label, icon, share) => `<div class="row"><span>${label}</span>${pips(icon, share)}</div>`;
const flag = why => `<span class="flag">${esc(why)}</span>`;

// What an animal is doing, by its action key (animals.js ACTIONS, plus the guards' "held").
const ACT_LABEL = { test: "Testing the fence", eat: "Eating", drink: "Drinking", rest: "Resting", hover: "Hovering", hide: "Hiding", nose: "Poking around", thread: "Swimming through", play: "Playing",
  maul: "Attacking the fence", wander: "Wandering", spat: "Squabbling", shelter: "Sheltering", warm: "Warming up", cool: "Cooling off", huddle: "Huddling", wait: "Waiting for a turn", bask: "Basking", wallow: "Wallowing", dive: "Diving", lurk: "Lurking", refuge: "Hiding", wade: "Wading", idle: "Standing", held: "Held", hunt: "Hunting", flee: "Running away", scrap: "Fighting", snatch: "Eating someone" };
const OUT = { rain: "Soaked", storm: "Soaked", snow: "Cold" };   // caught out in it
const FEEL = { cold: "Too cold", hot: "Too hot" };
const SIZE_NAME = ["", "Tiny", "Small", "Medium", "Large", "Huge"];
// What's wrong with an animal, worst first, a word each.
export function troubles(a) {
  const H = ANIMAL.health, n = a.need, out = [];
  if (n.hunger >= H.starveFrom) out.push("Starving"); else if (n.hunger >= 80) out.push("Hungry");
  if (SPECIES[a.sp].moves !== "swim") { if (n.thirst >= H.starveFrom) out.push("Parched"); else if (n.thirst >= 80) out.push("Thirsty"); }
  if (a.health < H.weak) out.push("Sickly");
  if (a.cramped) out.push("Cramped");
  if (n.enrich >= ANIMAL.boredAt) out.push("Bored");
  if (a.stress >= stressedAt(a.sp)) out.push("Stressed");
  if (a.out) out.push(OUT[a.out]); else if (a.feel) out.push(FEEL[a.feel]);
  if (a.missing) out.push("Sad");
  return out;
}
const mood = a => a.escaped ? "Escaped" : troubles(a)[0] || (a.happy >= 75 ? "Happy" : a.happy >= 40 ? "Content" : "Unhappy");
const moodIcon = a => a.escaped ? "alert" : troubles(a).length || a.happy < 40 ? "meh" : "happy";
const NEED = { hunger: ["Food"], thirst: ["Water", "drop"], enrich: ["Play", "ball"] };
const needRow = (a, k) => need(NEED[k][0], k === "hunger" ? foodIcon(a.sp) : NEED[k][1], 1 - a.need[k] / 100);

// A little view of a biome: its ground, and clutter from its row of the ground sheet.
const BIOME_IDS = Object.keys(BIOMES);
const tuft = (biome, look, x, y) => `<svg class="tuft" style="left:${x}%;top:${y}%" width="64" height="64" viewBox="${look * 32} ${(BIOME_IDS.indexOf(biome) + 1) * 32} 32 32" aria-hidden="true"><image href="art/ground/details.png" width="384" height="576"/></svg>`;
const scene = (biome, inner) => `<div class="scene" style="background-color:${BIOMES[biome].ground}">${tuft(biome, 0, 4, 8)}${tuft(biome, 2, 76, 52)}${tuft(biome, 4, 19, 0)}${tuft(biome, 1, 2, 60)}${inner}</div>`;

const tankRows = (s, derived, e) => { if (!isTank(e)) return ""; const l = waterLoad(s, derived, e); return row("Dirt", `${Math.round(l.dirt)} a day`) + row("Filters clean", `${Math.round(l.cleans)} a day`); };
export function exhibitPanel(ui, e) {
  const w = ui.world, s = w.state, t = w.derived.ex.get(e.id), here = animalsIn(s, e.id);
  if (!t) return "";
  const crates = s.animals.filter(a => a.crated && !a.carried && a.ex === e.id), a = here.includes(ui.selected) ? ui.selected : here[0];
  const wrong = [];
  if (e.protest) wrong.push("Protesters.");
  if (e.biome === "none") wrong.push("No biome.");
  if (!t.gates.length) wrong.push(isTank(e) ? "No ladder." : "No keeper gate.");
  if (isTank(e) && here.length && !s.staff.some(m => m.role === "aquarist")) wrong.push("No aquarist.");
  if (here.length && !t.feeders.length) wrong.push("No feeder.");
  if (here.some(a => SPECIES[a.sp].moves !== "swim" && !hasShelter(s, t, a.sp))) wrong.push(t.shelters.length ? "Shelter too small." : "No shelter.");
  else if (!roomFor(s, t, here.filter(a => SPECIES[a.sp].moves !== "swim").length) && t.shelters.length) wrong.push("Not enough shelter.");
  for (const a of here) if (a.need.enrich >= ANIMAL.boredAt) {
    const toys = s.buildings.filter(b => t.props.includes(b.id) && canPlay(a.sp, b.type));
    wrong.push(!toys.length ? "Nothing to play with." : toys.every(b => BUILDINGS[b.type].hangs && !(b.left > 0)) ? "Out of treats." : "Tired of the same toys.");
  }
  if (!t.viewing.length) wrong.push("No viewing.");
  if (Math.max(0, ...here.map(a => (swims(a.sp) ? 0 : SPECIES[a.sp].danger))) > t.security) wrong.push("Fence too weak.");
  if (here.some(a => lowWalls(s, t, a.sp))) wrong.push("Walls too low.");
  if (worstFence(s, w.derived, e.id) >= 0) wrong.push("Damaged fence.");
  for (const sp of new Set(here.map(a => a.sp))) {
    const n = here.filter(a => a.sp === sp).length, [lo, hi] = SPECIES[sp].group;
    if (n < lo) wrong.push(`Too few ${SPECIES[sp].name}.`); else if (n > hi) wrong.push(`Too many ${SPECIES[sp].name}.`);
  }
  const kinds = [...new Set(here.map(a => a.sp))];
  for (const sp of kinds) { const by = kinds.filter(k => k !== sp && preysOn(k, sp)); if (by.length) wrong.push(preyFor(sp, by)); }
  for (const j of s.jobs) if (j.ex === e.id && j.why) wrong.push(j.why);
  for (const sp of new Set(here.filter(sour).map(a => a.sp))) wrong.push(`${SPECIES[sp].name} on edge.`);
  wrong.push(...waterFlags(s, w.derived, e));
  if (filthy(s, w.derived, e.id)) wrong.push("Dung everywhere.");
  const flags = [...new Set(wrong)].map(flag).join("");
  const weak = t.weakest >= 0 ? condition(s.grid.cond[t.weakest]) : "";
  let body;
  if (ui.exView === "biome") {
    body = `<div class="biomes">${BIOME_IDS.filter(id => id !== "none" && (!BIOMES[id].sea || isTank(e) || tankWalls(s, t))).map(id => `<button class="card" data-biome="${id}" data-ex="${e.id}" aria-pressed="${id === e.biome}"><span class="swatch" style="background-color:${BIOMES[id].ground}">${tuft(id, 0, 8, 0)}${tuft(id, 2, 50, 0)}</span>${esc(BIOMES[id].name)}</button>`).join("")}</div>`;
  } else if (ui.exView === "sea" && isTank(e)) {
    body = seaCards(ui, e, t, kinds);
  } else if (ui.exView !== "animals") {
    const food = Object.entries(e.food || {}).filter(([, n]) => n > 0).map(([k, n]) => `${cap(k)} ${Math.round(n)}`).join(", ") || "None";
    body = `<div class="in">${row("Size", `${t.tiles.length} tiles`)}${row("Water", `${Math.round(100 * (t.shallow + t.deep) / Math.max(1, t.tiles.length))}%`)}${isTank(e) ? row("Walls", { good: "Good", worn: "Worn", damaged: "Damaged" }[weak] || "None") : row("Security", `Tier ${t.security}${weak && weak !== "good" ? ", " + weak : ""}`)}${tankRows(s, w.derived, e)}${row("Food", food)}</div>`
      + (isTank(e) ? `<div class="in"><h3>${esc(SEAS[e.water.sea].name)}</h3>${e.water.turn > 0 ? row("Changing", `${Math.round(100 * (1 - e.water.turn / (WATER.turnDays * DAY_MIN)))}%`) : ""}${need(MURK[murkStage(e)], "drop", 1 - e.water.murk / 100)}${SEAS[e.water.sea].trouble === "crash" ? need("Oxygen", "heart", e.water.air / 100) : ""}</div>` : "")
      + [...new Set(here.map(a => a.sp))].map(sp => {
        const h = habitatScore(s, sp, t, here.filter(a => a.sp === sp).length);
        return `<div class="in"><h3>${esc(SPECIES[sp].name)}</h3>${need("Biome", "leaf", h.biome)}${need("Space", "fence", h.space)}${need("Water", "drop", h.water)}${h.depth ? flag(h.depth) : ""}${need("Group", "paw", h.group)}</div>`;
      }).join("");
  } else {
    body = (here.length + crates.length ? `<div class="tiles">${here.map(x => `<button class="card" data-pick-animal="${x.id}" aria-pressed="${x === a}" aria-label="${esc(x.name)}, ${mood(x)}">${animalPic(x.sp, 80, 44)}${ico(moodIcon(x), 24, "mood")}</button>`).join("")}${crates.map(x => `<button class="card" data-pick-animal="${x.id}" aria-pressed="${x === ui.selected}" aria-label="${esc(x.name)} in a crate">${animalPic(x.sp, 80, 44)}${ico("crate", 24, "mood")}</button>`).join("")}</div>` : "")
      + (a ? `<div class="in"><h3>${esc(a.name)}</h3>${needsOf(SPECIES[a.sp]).map(k => needRow(a, k)).join("")}${need("Home", "heart", habitatScore(s, a.sp, t, here.filter(x => x.sp === a.sp).length).overall)}</div>` : "");
  }
  const at = ui.exView === "sea" && !isTank(e) ? "" : ui.exView;
  const tabs = [["", "Exhibit"], ["animals", "Animals"], ["biome", "Biome"], ...(isTank(e) ? [["sea", "Water"]] : [])];
  return (naming(ui, e, "Exhibit name") || title(e.name, pencil(e)))
    + scene(e.biome, a ? `${animalPic(a.sp, 260, 100)}${ui.exView === "animals" ? `<span class="tag">${ico(moodIcon(a), 24)}${mood(a)}</span>` : ""}` : `<span class="none">Empty</span>`)
    + (flags ? `<div class="flags">${flags}</div>` : "")
    + `<div class="tabs even" role="tablist" aria-label="Exhibit">${tabs.map(([v, name]) => `<button role="tab" data-view="${v}" aria-selected="${v === at}">${name}</button>`).join("")}</div>` + body
    + `<footer class="one"><button class="o" data-add="${e.id}">${ico("paw", 36)}Add animal</button></footer>`;
}

// Its friends and rivals, a card each to go to them.
function circle(s, a) {
  const card = icon => b => `<button class="card pal" data-pick-animal="${b.id}">${animalPic(b.sp, 80, 44)}${ico(icon, 24, "mood")}<span>${esc(b.name)}</span></button>`;
  const box = (name, icon, list) => list.length ? `<div class="in"><h3>${name}</h3><div class="tiles">${list.slice(0, 6).map(card(icon)).join("")}</div></div>` : "";
  return box("Friends", "heart", friendsOf(s, a)) + box("Rivals", "storm", rivalsOf(s, a));
}
const toyNames = list => list.map(k => BUILDINGS[k].name).join(", ");
// An animal's own page: a big portrait with a keeper for scale (one who loves it, if there is one) and its mood stamped across, how it is, and what it is.
export function animalPage(ui, a) {
  const sp = SPECIES[a.sp], s = ui.world.state, e = s.exhibits.find(e => e.id === a.ex);
  const job = s.jobs.find(j => j.kind === "haul" && j.animal === a.id);
  const tender = SPECIES[a.sp].sea || isTank(e) ? "aquarist" : "keeper", why = job && (job.why || (!job.by && !s.staff.some(x => x.role === job.role) ? `No ${job.role}.` : ""));
  const where = a.carried ? "Being carried" : a.crated ? `In a crate${e ? ", " + e.name : ""}` : a.escaped ? "Escaped" : hidden(a) ? "In a shelter" : e ? e.name : "Nowhere";
  // One scale for both, so the keeper really is as big beside it as on the map: 34 px of person.
  const look = spriteOf(a.sp), box = look.box.east, k = look.scale || 1, wide = (box[2] - box[0]) * k, z = Math.min(3, Math.max(1, Math.floor(300 / (wide + 34))));
  const t = troubles(a), stale = Object.keys(a.stale).filter(k => tiredOf(a, k));
  return (naming(ui, a, "Animal name") || title(a.name, pencil(a)))
    + `<div class="portrait">${scene(e ? e.biome : "none", `<div class="stand">${animalPic(a.sp, 300, 190, z, true)}${person(s.staff.find(m => m.loves === a.sp) || s.staff.find(m => m.role === tender) || { role: tender, look: 0 }, z)}</div>`)}<span class="stamp ${t.length || a.escaped ? "bad" : ""}">${mood(a)}</span></div>`
    + (why || t.length > 1 || a.missing ? `<div class="flags">${why ? flag(why) : ""}${t.slice(1).filter(x => x !== "Sad").map(x => flag(x + ".")).join("")}${a.missing ? flag(`Misses ${a.missing}.`) : ""}</div>` : "")
    + `<div class="in">${need("Health", "health", a.health / 100)}${need("Happy", "heart", a.happy / 100)}${need("Calm", "sun", 1 - a.stress / 100)}${needsOf(sp).map(k => needRow(a, k)).join("")}</div>`
    + `<div class="in">${animalTraits(a)}${leaderOf(s, a) === a ? note("paw", "Leads the herd") : isNew(s, a) ? note("leaf", "New here") : ""}</div>` + circle(s, a)
    + `<div class="in">${row("Species", sp.name)}${row("Where", where)}${job ? row("Moving to", s.exhibits.find(e => e.id === job.ex)?.name || "Storage") : ""}${a.crated ? "" : row("Doing", a.act === "snatch" && sp.snatch.doing || ACT_LABEL[a.act] || a.act)}${row("Period", sp.period)}${row("Favorite biome", BIOMES[sp.biomes[0]].name)}${sp.biomes.length > 1 ? row("Also likes", sp.biomes.slice(1).map(id => BIOMES[id].name).join(", ")) : ""}${sp.moves === "swim" ? "" : row("Comfortable", comfortOf(a.sp).map(f => fmtTemp(f, ui.unit)).join(" to "))}${row("Eats", cap(sp.foodType))}${row("Loves", toyNames(sp.toys || []))}${stale.length ? row("Tired of", toyNames(stale)) : ""}${row("Active", sp.active === "night" ? "Night" : "Day")}${row("Danger", `${sp.danger} of 5`)}${row("Size", SIZE_NAME[sp.size] || "?")}${row("Minimum space", `${minRoom(a.sp)} tiles`)}${row("Group", sp.group[0] === sp.group[1] ? sp.group[0] : `${sp.group[0]} to ${sp.group[1]}`)}</div>`;
}

// The seas a tank can be filled with: what each does wrong, and who here likes it (a heart, or a smile for a second choice).
function seaCards(ui, e, t, kinds) {
  const s = ui.world.state, cost = seaPrice(t);
  return `<div class="biomes seas">${Object.entries(SEAS).map(([id, sea]) => {
    const known = seaKnown(s, id), mine = id === e.water.sea, likes = kinds.filter(sp => seaRank(sp, id) >= 0);
    return `<button class="card" data-sea="${id}" data-ex="${e.id}" aria-pressed="${mine}"><span class="swatch" style="background:linear-gradient(${sea.water[0]} 50%,${sea.water[1]} 50%)">${known ? likes.map(sp => `<span class="who">${animalPic(sp, 40, 28)}${ico(seaRank(sp, id) ? "happy" : "heart", 24)}</span>`).join("") : ico("lock", 36)}</span>${esc(sea.name)}<small>${known ? esc(sea.says) : "No sample yet"}</small>${mine || !known ? "" : `<small>${fmtMoney(cost)}</small>`}</button>`;
  }).join("")}</div>`;
}
// A water filter: how clogged it is and the tank it's on, with a pick of them where it stands against more than one.
function filterPanel(ui, b, def) {
  const s = ui.world.state, e = s.exhibits.find(e => e.id === filterPen(s, ui.world.derived, b)), why = !e ? "No tank." : !s.power.on ? "No power." : b.clog >= WATER.clogged ? "Clogged." : "";
  const near = filterWalls(s, ui.world.derived, b).sort((p, q) => p.dx - q.dx || p.dy - q.dy).map(w => s.exhibits.find(e => e.id === w.ex));
  return title(def.name) + `<div class="scene shopfront"><img src="${artUrl(def.sprite)}" alt="" style="width:96px"><span class="tag">${ico(why ? "meh" : "happy")}${why ? "Trouble" : "Working"}</span></div>` + (why ? `<div class="flags">${flag(why)}</div>` : "")
    + `<div class="in">${row("Tank", e ? e.name : "None")}${near.length > 1 ? `<div class="days" style="flex-wrap:wrap">${near.map(x => `<button data-tank="${x.id}" data-filter="${b.id}" aria-pressed="${x === e}">${esc(x.name)}</button>`).join("")}</div>` : ""}${need("Flow", "gear", 1 - (b.clog || 0) / 100)}${row("Cleans", `${Math.round(filterRate(s, b))} a day`)}${row("Upkeep", fmtMoney(def.upkeep) + " a day")}</div>`;
}

// A drone dock: the pen it looks after, and what its drone is up to.
const DRONE = { home: "On its pad", out: "On its way", suck: "Cleaning", back: "Coming home" };
function dronePanel(ui, b, def) {
  const s = ui.world.state, e = s.exhibits.find(e => e.id === dockPen(s, ui.world.derived, b)), why = !e ? "No exhibit." : !s.power.on ? "No power." : "", d = b.drone || { stage: "home", total: 0 };
  return title(def.name) + `<div class="scene shopfront"><img src="${artUrl(def.card)}" alt="" style="width:96px"><span class="tag">${ico(why ? "meh" : "happy")}${why ? "Trouble" : "Working"}</span></div>` + (why ? `<div class="flags">${flag(why)}</div>` : "")
    + `<div class="in">${row("Exhibit", e ? e.name : "None")}${row("Drone", DRONE[d.stage])}${row("Piles cleaned up", d.total.toLocaleString("en-US"))}${row("Upkeep", fmtMoney(def.upkeep) + " a day")}</div>`;
}

// A heat lamp or misting fan: whether it's on, and what that costs.
function climatePanel(ui, b, def) {
  const s = ui.world.state, why = s.power.on ? "" : "No power.", tag = why ? "Off" : b.on ? "On" : "Standing by";
  return title(def.name) + `<div class="scene shopfront" style="height:174px"><img src="${artUrl(b.on || !def.off ? def.sprite : def.off)}" alt="" style="width:${def.off ? 68 : 80}px"><span class="tag">${ico(why ? "meh" : "happy")}${tag}</span></div>` + (why ? `<div class="flags">${flag(why)}</div>` : "")
    + `<div class="in">${row("Reach", `${def.reach + effect(s, "climateReach")} tiles`)}${row("Running cost", fmtMoney(runCost(s, b.type)) + " a day")}${row("Spent today", fmtMoney(ranToday(s, b)))}</div>`;
}

// A guest building's trade, or the food shed's stock.
const priceRow = (label, data, price) => `<div class="row price">${label}<button ${data} data-by="-1" aria-label="Lower"${price <= 0 ? " disabled" : ""}>${ico("minus")}</button><b>${fmtMoney(price)}</b><button ${data} data-by="1" aria-label="Raise"${price >= SHOPS.most ? " disabled" : ""}>${ico("plus")}</button></div>`;
export function buildingPanel(ui, b) {
  if (BUILDINGS[b.type].cleans) return filterPanel(ui, b, BUILDINGS[b.type]);
  if (BUILDINGS[b.type].drone) return dronePanel(ui, b, BUILDINGS[b.type]);
  if (BUILDINGS[b.type].climate) return climatePanel(ui, b, BUILDINGS[b.type]);
  const s = ui.world.state, def = BUILDINGS[b.type], why = ui.world.buildingProblem(b), shop = sells(def), k = shop && kindPrice(s, b.type), many = s.buildings.filter(x => x.type === b.type).length;
  const price = shop ? `<div class="in">${priceRow(`<span>Price</span>`, `data-price="${b.id}"`, priceOf(s, b))}
    <div class="row"><span>Same price at all${many > 1 ? " " + many : ""}</span><button data-sync="${b.type}" data-from="${b.id}" aria-pressed="${k.sync}">${k.sync ? "On" : "Off"}</button></div>${row("Costs you", fmtMoney(def.cost) + " each")}</div>` : "";
  const slow = shop && !def.rain && def.warm && fancy(s, {}, def) < 0.6 ? def.warm > 0 ? "Too cold for it." : "Too warm for it." : "";
  const lost = b.lost || { price: 0, line: 0 };
  const held = !why && b.ride && b.ride.held;   // a mechanic is on it
  const grime = grimeOf(b), foul = [grime >= 3 && "Filthy.", overflowing(b) && "Overflowing."].filter(Boolean); if (foul.length && !s.staff.some(m => m.role === "janitor")) foul.push("No janitor.");
  const body = b.stock
    ? row("Stored", `${Math.round(heldIn(b)).toLocaleString("en-US")} of ${shedRoom(s).toLocaleString("en-US")}`) + Object.entries(b.stock).map(([k, n]) => `<div class="row"><span>${cap(k)} <b>${Math.round(n)}</b></span>${pips(FOOD_ICON[k], n / shedRoom(s))}</div>`).join("")
    : (def.soils ? row("Inside", ["Clean", "Grubby", "Dirty", "Filthy"][grime]) : "") + (def.holds ? row("In it", `${b.full || 0} of ${def.holds}`) : "") + (def.ride ? need("Condition", "gear", b.ride.cond / 100) + row("On the ride", `${b.desks.filter(Boolean).length} of ${def.lanes}`) : "") + (def.sees ? row("Exhibits in view", inSight(s, ui.world.derived, b).length) : "") + (def.sign === "board" ? row("Exhibits beside it", boardPens(s, ui.world.derived, b).length) + row("Guests learn", `${Math.round((SIGNS.board.learn + effect(s, "learn")) * 100)}% more`) : def.sign === "map" ? row("Guests tire", `${Math.round(SIGNS.map.tiredCut * 100)}% slower`) + row("Lasts", `${SIGNS.map.mins / 60} hours`) : "") + (def.lanes ? row("In line now", b.line.length) : "") + (def.seats ? row("Seats taken", `${def.seats - freeSeats(s, b).length} of ${def.seats}`) : "") + row("Guests today", b.uses.today) + row("Guests yesterday", b.uses.last)
      + (shop ? row("Profit today", fmtMoney(b.till.today)) + row("Profit yesterday", fmtMoney(b.till.last)) + row("Too pricey for", lost.price) : "") + (def.lanes ? row("Gave up on the line", lost.line) : "");
  return title(def.name) + `<div class="scene shopfront"${def.natural && def.w > 2 ? ` style="height:174px"` : ""}>${def.sprite ? `<img src="${artUrl(def.card || def.sprite)}" alt=""${def.natural ? ` style="width:${def.w > 2 ? 126 : 78}px"` : ""}>` : ""}<span class="tag">${ico(why || foul.length ? "meh" : "happy")}${why ? "Closed" : isShut(b) ? "Being cleaned" : held ? "Being serviced" : def.serves && !def.sign ? "Open" : "Working"}</span></div>`
    + (why || slow || foul.length ? `<div class="flags">${why ? flag(why) : ""}${foul.map(flag).join("")}${slow ? flag(slow) : ""}</div>` : "") + price + `<div class="in">${body}${def.upkeep ? row("Upkeep", fmtMoney(def.upkeep) + " a day") : ""}</div>`;
}

const JOB_ICON = { feed: "meat", hang: "meat", haul: "crate", repair: "hammer", unclog: "gear", scrub: "drop", clean: "drop", scoop: "paw", service: "gear", catch: "paw", sweep: "broom", empty: "broom", wash: "toilet" };
const DONE = { feed: "Meals served", hang: "Treats put out", repair: "Fences fixed", unclog: "Filters unclogged", scrub: "Tanks scrubbed", clean: "Water cleaned by hand", scoop: "Pens scooped", service: "Rides serviced", haul: "Animals moved", catch: "Animals caught", sweep: "Paths swept", empty: "Bins emptied", wash: "Restrooms cleaned", study: "Observations" };
// What someone is up to: an icon, and the words.
function doing(state, s) {
  const j = jobOf(state, s), m = s.mind, pen = state.exhibits.find(e => e.id === (j ? j.ex : m && m.ex));
  if (j) {
    const a = j.animal && state.animals.find(a => a.id === j.animal), bld = state.buildings.find(b => b.id === j.bld);
    return [JOB_ICON[j.kind] || "hammer", j.kind === "feed" ? `Feeding ${pen ? pen.name : ""}` : j.kind === "hang" ? `Restocking the ${BUILDINGS[(state.buildings.find(b => b.id === j.bld) || {}).type]?.name || "treats"}` : j.kind === "repair" ? "Fixing a fence" : j.kind === "unclog" ? "Unclogging a filter" : j.kind === "sweep" ? "Sweeping up" : j.kind === "empty" ? "Emptying a bin" : j.kind === "wash" ? "Mopping a restroom" : j.kind === "scrub" || j.kind === "clean" ? `${j.kind === "scrub" ? "Scrubbing" : "Cleaning"} ${pen ? pen.name : "a tank"}` : j.kind === "scoop" ? `Scooping ${pen ? pen.name : "a pen"}` : j.kind === "service" ? `${bld && broken(bld) ? "Mending" : "Servicing"} ${bld ? "the " + BUILDINGS[bld.type].name : "a ride"}` : `${j.kind === "haul" ? "Moving" : "Catching"} ${a ? a.name : "an animal"}`];
  }
  const here = pen ? animalsIn(state, pen.id) : [], a = here.find(a => a.sp === s.loves) || here[0];
  if (m && m.do === "watch" && a) return ["heart", `Watching ${a.name}`];
  if (m && m.do === "study" && a) return ["flask", `Studying ${pen.name}`];
  return m && m.do === "check" ? ["fence", "Checking the fences"] : m && m.do === "guests" ? ["guest", "With the guests"] : m && m.do === "tidy" ? ["broom", "Waiting for a mess"] : ["sun", "On a stroll"];
}
// Work for these roles that nobody can get to, and why.
const stuckFlags = (state, roles) => {
  const out = stuck(state).filter(j => roles.includes(j.role)).map(j => { const e = state.exhibits.find(e => e.id === j.ex), b = ["service", "empty", "wash"].includes(j.kind) && state.buildings.find(b => b.id === j.bld); return `${e ? e.name : b ? BUILDINGS[b.type].name : j.kind === "repair" ? "Fence" : j.kind === "sweep" ? "Litter" : "Animal"}: ${j.why}`; });
  return out.length ? `<div class="flags">${[...new Set(out)].slice(0, 4).map(flag).join("")}</div>` : "";
};

export function staffPanel(ui) {
  const s = ui.world.state, crew = s.staff.map(m => {
    const [icon, what] = doing(s, m);
    return `<button class="card member${jobOf(s, m) ? " busy" : ""}" data-person="${m.id}"><span class="mug ${m.role}">${person(m)}</span><span class="bio"><h3>${esc(m.name)}</h3>${starRow(stars(m))}<span class="what">${ico(icon, 24)}${esc(what)}</span></span></button>`;
  }).join("");
  return title("Your crew") + stuckFlags(s, Object.keys(STAFF.hire)) + (crew || `<div class="in none">Nobody yet</div>`)
    + `<div class="row sum"><span>Wages tonight</span><b>${ico("coin", 24)}${fmtMoney(wages(s))}</b></div>`;
}

// One member of staff's own page: with their favorite if they have one, their stars and traits, and what they've done.
export function personPage(ui, m) {
  const s = ui.world.state, [, what] = doing(s, m), sp = m.loves && SPECIES[m.loves], pen = m.mind && s.exhibits.find(e => e.id === m.mind.ex);
  const done = Object.entries(DONE).filter(([k]) => m.done[k]).map(([k, n]) => row(n, m.done[k])).join("");
  return title(m.name)
    + `<div class="portrait small">${scene(pen ? pen.biome : sp ? sp.biomes[0] : "none", `<div class="stand">${person(m, 3)}${sp ? animalPic(m.loves, 200, 110, 3) : ""}</div>`)}</div>` + stuckFlags(s, [m.role])
    + `<div class="in"><div class="row"><span>${cap(m.role)}</span>${starRow(stars(m), 24)}</div>${stars(m) < 5 ? `<div class="bar"><span class="long">Next star</span><i class="fill"><i style="width:${Math.round(100 * nextStar(m))}%"></i></i></div>` : ""}</div>`
    + `<div class="in">${traitRows(m)}</div><div class="in">${row("Doing", what)}${done}${row("Here since", `Day ${m.since}`)}${row("Wage", fmtMoney(wageOf(m)) + " a day")}</div>`
    + `<footer>${ui.fireAsk === m.id ? `<button class="o" data-fire-yes="${m.id}">Let go</button><button data-fire-no>Keep</button>` : `<button data-goto="${m.id}">Go to</button><button class="t" data-fire-ask="${m.id}">Let go</button>`}</footer>`;
}

// What a guest is up to, in a few words.
function upTo(s, m) {
  const ex = s.exhibits.find(e => e.id === m.at), at = m.plan === "use" && (BUILDINGS[(s.buildings.find(b => b.id === m.shop) || {}).type] || Object.values(BUILDINGS).find(b => b.serves === m.use)), going = m.path && m.path.length;
  if (m.panic) return "Running";
  if (m.plan === "leave") return "Heading home";
  if (m.plan === "protest" && ex) return `Protesting at ${ex.name}`;
  const sign = m.plan === "read" && s.buildings.find(b => b.id === m.at); if (sign) return `${going ? "Off to" : "Reading"} the ${BUILDINGS[sign.type].name}`;
  if (m.plan === "watch" && ex) return `${going ? "Off to" : "Watching"} ${ex.name}`;
  if (at && at.ride && m.stage === "desk") return `Riding the ${at.name}`;
  return at ? `${going ? "Off to" : "At"} the ${at.name}` : "Looking around";
}
// A guest's own page: with the animal they liked best, what they'd say, what bugs them, what they've seen (a ? for what they haven't), and how it's going.
export function guestPage(ui, m) {
  const s = ui.world.state, best = favorite(m), stars = visitStars(s, m), ex = best && s.exhibits.find(e => e.id === best.ex);
  const [stamp, bad] = m.panic ? ["Scared!", 1] : !m.saw.length ? ["Just arrived", 0] : { happy: ["Loving it", 0], fine: ["Not bad", 0], upset: ["Fed up", 1] }[moodOf(stars)];
  const left = s.exhibits.filter(e => !m.saw.some(x => x.ex === e.id) && ui.world.derived.ex.get(e.id)?.viewing.length && animalsIn(s, e.id).length);
  const cards = m.saw.map(x => `<button class="card" data-see="${x.ex}" aria-label="${esc(SPECIES[x.sp].name)}">${animalPic(x.sp, 80, 44)}${ico(x.how, 24, "mood")}</button>`).join("") + left.map(e => `<button class="card unseen" data-see="${e.id}" aria-label="Not seen yet: ${esc(e.name)}">?</button>`).join("");
  const full = n => 1 - (n || 0) / 100;
  return title(guestName(m.id))
    + `<div class="portrait small guest">${scene(ex ? ex.biome : "none", `<div class="stand">${guestPic(m)}${best ? animalPic(best.sp, 190, 104, 3) : ""}</div>`)}<span class="stamp${bad ? " bad" : ""}">${stamp}</span></div>`
    + `<div class="in say">"${esc(words(review(s, m)))}"</div>` + (m.miss.length ? `<div class="flags">${m.miss.map(k => flag(grumbleInfo(k).text)).join("")}</div>` : "")
    + (partyOf(s, m).length ? `<div class="in with"><span>With</span>${partyOf(s, m).map(x => `<button class="face" data-guest="${x.id}" aria-label="${esc(guestName(x.id))}">${guestMug(x)}</button>`).join("")}</div>` : "")
    + (cards ? `<div class="tiles">${cards}</div>` : "")
    + `<div class="in">${m.saw.length ? `<div class="row"><span>Visit so far</span>${starRow(Math.round(stars), 24)}</div>` : ""}${need("Fun", "heart", m.fun / Math.max(10, s.ticket * 1.28))}${need("Food", "meat", full(m.hunger))}${need("Drink", "drop", full(m.thirst))}${need("Restroom", "toilet", full(m.bladder))}${need("Rest", "seat", full(m.tired))}</div>`
    + `<div class="in">${row("Loves", TASTES[tasteOf(m.id)].name)}${row("Doing", upTo(s, m))}${m.own ? row("Bought", Object.entries(m.own).map(([k, v]) => k === "plush" ? SPECIES[v].name + " plushie" : k).join(", ")) : ""}</div>`
    + `<footer class="one"><button data-goto="${m.id}">Go to</button></footer>`;
}
// How good a park this is: its stars, the score and the two parts of it, what the next half star needs, and what costs it the most.
const PARTS = { appeal: ["Animals", "paw"], guests: ["Guests", "happy"] };
export function prestigePanel(ui) {
  const s = ui.world.state, r = ui.world.derived.prestige, p = s.prestige, next = nextStars(s);
  const part = ([k, [name, icon]]) => { const most = PRESTIGE.weights[k], n = r.parts[k]; return `<div class="bar part">${ico(icon, 28)}<span>${name}</span><i class="fill up"><i style="width:${Math.round(100 * n / most)}%"></i></i><b>${Math.round(n)}/${most}</b></div>`; };
  const goal = (icon, name, n, want) => `<div class="line goal"><span class="p">${ico(n >= want ? "check" : icon, 28)}</span><span class="t">${name}</span><b>${n} of ${want}</b></div>`;
  return title("Prestige") + `<div class="big">${starRow(p.stars, 36)}<span>${p.stars.toFixed(1)}</span></div>
    <div class="in"><div class="row total"><span>Score</span><b>${Math.floor(r.score)} of 100</b></div>${Object.entries(PARTS).map(part).join("")}</div>
    <div class="in"><div class="row"><span>Animal appeal</span><b>${Math.round(r.appeal)}</b></div><div class="row"><span>Guests' own rating</span><b>${r.satisfaction === null ? "None yet" : r.satisfaction.toFixed(1)}</b></div></div>`
    + (next ? `<div class="in"><h3>For ${next.stars.toFixed(1)} stars</h3>${next.score ? goal("star", "Score", Math.floor(r.score), next.score) : ""}${r.exhibits ? "" : goal("fence", "Exhibits", 0, 1)}</div>` : "")
    + (r.wrong.length ? `<div class="in"><h3>Holding it back</h3>${r.wrong.map(w => `<div class="line"><span class="p">${ico(w.icon, 28)}</span><span class="t">${esc(w.text)}</span></div>`).join("")}</div>` : "");
}
// What guests think: their own rating, how those here and those gone home feel, the best loved animals, the grumbles and the latest reviews.
export function guestsPanel(ui) {
  const s = ui.world.state, o = s.opinion, last = ui.moneyDay === "last" && o.last, d = last || o.today, n = { happy: d.happy, fine: d.fine, upset: d.upset };
  if (!last) for (const m of s.guests) if (m.saw.length) n[moodOf(visitStars(s, m))]++;
  const top = (list, k) => Object.entries(list).sort((a, b) => b[1] - a[1]).slice(0, k);
  const line = (pic, text, icon, k) => `<div class="line"><span class="p">${pic}</span><span class="t">${esc(text)}</span>${icon ? ico(icon, 24) : ""}<b>${k}</b></div>`;
  const loved = top(d.loved, 4).map(([sp, k]) => line(animalPic(sp, 72, 36), SPECIES[sp].name, "heart", k)).join("");
  const bugs = top(d.grumbles, 4).map(([key, k]) => { const g = grumbleInfo(key); return line(g.art ? `<img src="${artUrl(g.art)}" alt="">` : ico(g.icon, 36), g.text, "", k); }).join("");
  const liked = satisfaction(s);
  return title("Guests") + `<div class="big">${starRow(liked || 0, 36)}<span>${liked === null ? "" : liked.toFixed(1)}</span></div>
    <div class="days"><button data-money-day="today" aria-pressed="${!last}">Today</button><button data-money-day="last" aria-pressed="${!!last}"${o.last ? "" : " disabled"}>Yesterday</button></div>
    <div class="moods">${[["happy", "happy", "Happy"], ["meh", "fine", "So-so"], ["sad", "upset", "Upset"]].map(([i, k, l]) => `<div role="img" aria-label="${l}: ${n[k]}">${ico(i, 36)}${n[k]}</div>`).join("")}</div>`
    + (loved ? `<div class="in"><h3>Loved</h3>${loved}</div>` : "") + (bugs ? `<div class="in"><h3>Grumbles</h3>${bugs}</div>` : "")
    + (o.reviews.slice(0, 4).map(r => `<div class="in rev"><span class="mug">${guestMug(r)}</span><span class="bio"><span class="row"><b>${esc(guestName(r.id))}</b>${starRow(Math.round(r.stars))}</span>"${esc(words(r))}"</span></div>`).join("") || `<div class="in none">Nobody has been yet</div>`);
}

// Every kind of shop in the park and its price; a kind that isn't synced shows the range.
function priceList(s) {
  const rows = Object.entries(BUILDINGS).filter(([, d]) => sells(d)).map(([type, d]) => {
    const all = s.buildings.filter(b => b.type === type).map(b => priceOf(s, b)); if (!all.length) return "";
    const lo = Math.min(...all), hi = Math.max(...all), label = `<img src="${artUrl(d.card || d.sprite)}" alt=""><span>${esc(d.name)}</span>`;
    return kindPrice(s, type).sync ? priceRow(label, `data-kind-price="${type}"`, all[0]) : `<div class="row price">${label}<b>${lo === hi ? fmtMoney(lo) : `${fmtMoney(lo)} to ${fmtMoney(hi)}`}</b></div>`;
  }).join("");
  return rows ? `<div class="in"><h3>Prices</h3>${rows}</div>` : "";
}
export function moneyPanel(ui) {
  const s = ui.world.state, last = ui.moneyDay === "last" && s.books.last, b = last || s.books.today;
  const lines = [["ticket", "Tickets", b.tickets, 1], ["bag", "Shops", b.shops, 1], ["crate", "Sold", b.sold],
    ["hammer", "Building", b.build, 1], ["paw", "Animals", b.animals], ["flask", "Science", b.science], ["guest", "Wages", b.wages, 1], ["fence", "Upkeep", last ? b.upkeep : upkeepOf(s) + climateBill(s), 1], ["alert", "Fines", b.fines], ["leaf", "Food", b.food, 1]];
  const side = (name, list, cls) => {
    const sum = list.reduce((n, l) => n + (l[2] || 0), 0), full = list.reduce((n, l) => n + Math.max(0, l[2] || 0), 0);   // shops can lose money
    return [sum, `<div class="row total"><span>${name}</span><b class="${cls}">${fmtMoney(sum)}</b></div>` + list.filter(l => l[3] || l[2]).map(([i, n, v]) => `<div class="bar">${ico(i)}<span>${n}</span><i class="fill ${cls}"><i style="width:${full ? Math.round(100 * Math.max(0, v || 0) / full) : 0}%"></i></i><b>${fmtMoney(v || 0)}</b></div>`).join("")];
  };
  const pull = ticketPull(s), left = DEBT.days + 1 - s.debt, flags = (s.debt && s.money < 0 ? flag(`In debt. Closes in ${left} ${left === 1 ? "day" : "days"}.`) : "") + (parkDraw(s, ui.world.derived) ? "" : flag("Nothing to see.")) + (pull <= 0 ? flag("Nobody will pay that.") : pull < 0.7 ? flag("Pricey tickets.") : "");
  const [got, a] = side("In", lines.slice(0, 3), "up"), [spent, c] = side("Out", lines.slice(3), "down");
  return title("Money") + `<div class="in ticket">${ico("ticket", 48)}<span>Ticket</span><button data-ticket="-5" aria-label="Lower">${ico("minus")}</button><b>${fmtMoney(s.ticket)}</b><button data-ticket="5" aria-label="Raise">${ico("plus")}</button></div><div class="in">${row("Worth to guests", fmtMoney(fairTicket(s)))}</div>${flags ? `<div class="flags">${flags}</div>` : ""}
    <div class="days"><button data-money-day="today" aria-pressed="${!last}">Today</button><button data-money-day="last" aria-pressed="${!!last}"${s.books.last ? "" : " disabled"}>Yesterday</button></div>
    <div class="in">${a}<hr>${c}</div><div class="profit${got < spent ? " loss" : ""}"><span>${got < spent ? "Loss" : "Profit"}</span><b>${ico("coin", 36)}${fmtMoney(Math.abs(got - spent))}</b></div>${priceList(s)}`;
}

export function messagesPanel(ui) {
  const bell = ui.world.state.bell.slice(0, 20);
  return title("Messages") + (bell.map(n => `<div class="in note${n.urgent ? " urgent" : ""}">${ico(n.urgent ? "alert" : "bell")}<span>${esc(n.text)}<small>Day ${n.day}</small></span></div>`).join("") || `<div class="in none">Nothing yet</div>`);
}

// Research, open to every park, and the labs: a built one opens its board, one that isn't goes in hand to be placed.
export function labsPanel(ui) {
  const s = ui.world.state;
  return title("Labs") + `<button class="card lab" data-open="research">${ico("flask", 72)}<span><h3>Research</h3><span class="what">${ico("flask")}${pointsText(s)} points</span></span></button>` + Object.entries(BUILDINGS).filter(([type, d]) => d.lab && !d.retired).map(([type, d]) => {
    const b = s.buildings.find(b => b.type === type);
    const sub = !b ? `${ico("coin")}${fmtMoney(d.price)}` : type === "timetravel" ? `${ico("drone")}${s.science.drones - s.science.trips.length} of ${s.science.drones} ready` : `${ico("guest")}${crewOf(s, "geneticist").length} on staff`;
    return `<button class="card lab${b ? "" : " locked"}" ${b ? `data-lab="${b.id}"` : `data-place="${type}"`}><img src="${artUrl(d.sprite)}" alt=""><span><h3>${esc(d.name)}</h3><span class="what">${sub}</span></span></button>`;
  }).join("");
}

// The bank shut the park: what's left is a new one, or going on with sandbox money.
export const closedPanel = ui => { const s = ui.world.state;
  return `<header><h2>Park closed</h2></header><div class="in">${row("Lasted", s.closed === 1 ? "1 day" : s.closed + " days")}${row("Best stars", s.prestige.best.toFixed(1))}${row("Debt", fmtMoney(-s.money))}</div><button class="o" data-new-yes>New park</button><button data-sandbox aria-pressed="false">Go on in sandbox</button>`; };

export function parkPanel(ui) {
  const s = ui.world.state, sw = (label, data, on) => `<div class="row"><span>${label}</span><button ${data} aria-pressed="${on}">${on ? "On" : "Off"}</button></div>`;
  return title("Park") + `<div class="in">${sw("Power", "data-power", !!s.power.on)}${sw("Sandbox money", "data-sandbox", !!s.sandbox)}</div>
    ${ui.newArmed ? `<div class="in"><h3>Start over? This park is lost.</h3><div class="days"><button class="o" data-new-yes>Start over</button><button data-new-no>Keep it</button></div></div>` : `<button data-new>New park</button>`}`;
}
