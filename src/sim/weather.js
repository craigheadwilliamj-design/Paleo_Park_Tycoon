// The weather: rain, storms, snow and fog. What the sky does follows from the day and the hour alone, so nothing is saved and a
// park has the same weather after a reload. The view draws it (view/weather.js); the animals mind it (animals.js), as exposure() and feels() say.
import { hash } from "./decor.js";
import { hourOf, isDay } from "./day.js";
import { WEATHER, HEAT, W_NONE } from "./config.js";
import { SPECIES, BIOMES } from "./data.js";
import { quirk } from "./quirks.js";
import { tileOf } from "./movers.js";

// ---- the year ----
// 28 days, 7 a season, from spring. Never shown: the bar only counts days.
const SEASON_DAYS = 7, STRETCH = 8, FROM = 4, RAMP = 1;   // days, then clock hours
const SEASONS = [   // wet, fog: the share of stretches with rain or snow in them, and with fog. storm: the share of rains that are storms. mean: °F over a usual day
  { name: "Spring", wet: 0.34, storm: 0.3, fog: 0.15, mean: 57 },
  { name: "Summer", wet: 0.16, storm: 0.6, fog: 0.05, mean: 80 },
  { name: "Fall", wet: 0.22, storm: 0.25, fog: 0.4, mean: 55 },
  { name: "Winter", wet: 0.5, storm: 0.1, fog: 0.15, mean: 26 },
];
const seasonNo = day => Math.floor((day - 1) / SEASON_DAYS);
export const seasonOn = day => SEASONS[seasonNo(day) % SEASONS.length];

// ---- how warm it is ----
const TURN = 3, SWING = 8, WARMEST = 14;   // days a new season's warmth takes to come in, °F either side of the mean, and the hour that peaks
const CHILL = { rain: 4, storm: 4, fog: 3 };   // °F it's colder under the heaviest of each
const SNOWS = 36, SNOWY = 33;   // °F: rain that would start or end colder than this is snow, and it's never much warmer than that while snow falls
function dryTemp(t) {   // °F with nothing falling. t: clock hours since midnight before day 1
  const day = Math.floor(t / 24) + 1, n = seasonNo(day), now = seasonOn(day).mean, before = n ? SEASONS[(n - 1) % SEASONS.length].mean : now;
  const x = Math.min(1, (t / 24 - n * SEASON_DAYS) / TURN);
  return before + (now - before) * x * x * (3 - 2 * x) + SWING * Math.cos((t - WARMEST) / 12 * Math.PI);
}
function tempWith(t, sky) {
  const f = dryTemp(t);
  return sky.kind === "snow" ? f + (Math.min(f, SNOWY) - f) * Math.min(1, sky.amount / 0.4) : f - (CHILL[sky.kind] || 0) * sky.amount;
}
const thawAt = f => Math.max(0.03, (f - 32) * 0.0065);   // how much of a full cover of snow goes in an hour at this °F

// ---- what the sky is doing ----
// The day is cut into three stretches of 8 hours from 4 AM, and each may hold one spell. Fog only comes with the first, so it burns
// off through the morning. The cold decides whether what falls is rain or snow.
const SETTLE = 0.2, WASH = 0.25;   // how much snow an hour of heavy snowfall lays, and an hour of heavy rain takes

function spellIn(n) {   // the spell in stretch n of the park's life: { kind, from, to, peak } in hours, or null
  if (n < 3) return null;   // a new park opens dry
  const day = Math.floor((n * STRETCH + FROM) / 24) + 1, s = seasonOn(day), roll = hash(n * 7 + 13, 4099), fog = n % 3 ? 0 : s.fog;
  const from = n * STRETCH + hash(n, 811) * 2, to = (n + 1) * STRETCH - hash(n, 977) * 2;
  const kind = roll < s.wet ? (Math.min(dryTemp(from + FROM), dryTemp(to + FROM)) < SNOWS ? "snow" : hash(n, 313) < s.storm ? "storm" : "rain") : roll < s.wet + fog ? "fog" : "";
  return kind && { kind, from, to, peak: kind === "storm" ? 0.85 + hash(n, 577) * 0.15 : 0.45 + hash(n, 577) * 0.55 };
}
export const wetSky = kind => kind === "rain" || kind === "storm";
function skyOver(t) {   // t: clock hours since 4 AM on day 1
  const n = Math.floor(t / STRETCH), s = spellIn(n);
  if (!s) return { kind: "", amount: 0 };
  return { kind: s.kind, amount: s.peak * Math.max(0, Math.min(1, (t - s.from) / RAMP, (s.to - t) / RAMP)) };
}
let laid = { hour: -1, now: 0, next: 0 };
function coverAt(t) {   // how much snow lies, 0 to 1: the snowfall so far less what melted
  const hour = Math.floor(t);
  if (laid.hour !== hour) {
    let c = 0, now = 0;
    for (let h = Math.max(0, hour - 24 * 2 * SEASON_DAYS); h <= hour; h++) {   // back past the start of any winter
      now = c;
      const sky = skyOver(h), { kind, amount } = sky;
      c = Math.max(0, Math.min(1, c + (kind === "snow" ? SETTLE * amount : -thawAt(tempWith(h + FROM, sky)) - (wetSky(kind) ? WASH * amount : 0))));
    }
    laid = { hour, now, next: c };
  }
  return laid.now + (laid.next - laid.now) * (t - hour);
}

let forced = null;
export const forceWeather = w => { forced = w; };   // for tests and pictures: { kind, amount, cover, temp (°F) }, or null for the real thing
const clockHours = state => Math.max(0, (state.day - 1) * 24 + hourOf(state.clock) - FROM);
// Just what's falling now, for the sim: { kind, amount }.
export function skyNow(state) {
  if (forced) return { kind: "", amount: 0, ...forced };
  return skyOver(clockHours(state));
}
// The weather now: { kind: "" | "rain" | "storm" | "snow" | "fog", amount, cover, season }. amount and cover run from 0 to 1.
export function weatherAt(state) {
  const season = seasonOn(state.day).name;
  if (forced) return { kind: "", amount: 0, cover: 0, season, ...forced };
  const t = clockHours(state), sky = skyOver(t);
  return { kind: sky.amount ? sky.kind : "", amount: sky.amount, cover: coverAt(t), season };
}

// How hard rain is coming down, 0 to 1.
export const pouring = state => { const { kind, amount } = weatherAt(state); return (kind === "rain" || kind === "storm") && amount >= WEATHER.from ? amount : 0; };
// The temperature, °F.
export const tempNow = state => (forced && forced.temp !== undefined ? forced.temp : tempWith((state.day - 1) * 24 + hourOf(state.clock), skyNow(state)));
// The same in whole degrees, for the top bar.
export const degrees = state => Math.round(tempNow(state));
// The same from 0 (freezing) to 1 (hot), by WEATHER.degrees; a mild day is about a half. For what people fancy, and for basking and bathing.
export const warmth = state => { const [cold, hot] = WEATHER.degrees; return Math.max(0, Math.min(1, (tempNow(state) - cold) / (hot - cold))); };
// How much of what's frozen melts in an hour, of a full cover of snow.
export const thaw = state => thawAt(tempNow(state));

// ---- what animals make of it ----
// How much an animal minds being out in this sky: 0 not at all, 1 a lot, below 0 it likes it. Its species' own feelings
// (SPECIES.weather) go before the usual ones, and its nerves count. In the water nothing falling bothers it.
export function minds(a, sky) {
  const s = SPECIES[a.sp];
  if (s.moves === "swim" || sky.amount < WEATHER.from) return 0;
  return ((s.weather || {})[sky.kind] ?? WEATHER.minds[sky.kind] ?? 0) * quirk(a, sky.kind);
}
// Is it standing under a roof its size?
export const underRoof = (state, derived, a) => derived.roofs.has(tileOf(state.grid, a));
// The same, for where it is now: 0 under a roof, or in the water for one that swims.
export function exposure(state, derived, a, sky) {
  if (!sky.kind || underRoof(state, derived, a)) return 0;
  const n = minds(a, sky);
  return n > 0 && SPECIES[a.sp].moves !== "land" && state.grid.water[tileOf(state.grid, a)] !== W_NONE ? 0 : n;
}

// ---- heat and cold ----
// What's comfortable for a species, [from, to] in °F: its own (`comfort`), else its favorite biome's.
export const comfortOf = sp => SPECIES[sp].comfort || BIOMES[SPECIES[sp].biomes[0]].comfort;
// How it takes the air in the open: 0 fine, down to -1 much too cold, up to 1 much too hot. The sun takes the edge off the cold. Swimmers don't feel it.
export function airFor(state, a) {
  const s = SPECIES[a.sp]; if (s.moves === "swim") return 0;
  const [lo, hi] = comfortOf(a.sp), f = tempNow(state), sun = isDay(state) && !skyNow(state).kind ? HEAT.sun : 0;
  const off = f > hi ? f - hi : Math.min(0, f + sun - lo), n = Math.max(-1, Math.min(1, off / HEAT.full));
  return Math.abs(n) < HEAT.from ? 0 : n;
}
// The same where it is now: nothing under a roof or in the water, and or by a heat lamp or misting fan that's on (climate.js), and no heat in the shade of a tree or with mud on.
export function feels(state, derived, a, air = airFor(state, a)) {
  const i = tileOf(state.grid, a);
  return !air || derived.roofs.has(i) || state.grid.water[i] !== W_NONE || derived.eased[air < 0 ? "cold" : "hot"].has(i) || air > 0 && (derived.shade.has(i) || a.mud > 0) ? 0 : air;
}
