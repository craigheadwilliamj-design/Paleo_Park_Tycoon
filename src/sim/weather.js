// The weather: rain, storms, snow and fog. What the sky does follows from the day and the hour alone, so nothing is saved and a
// park has the same weather after a reload. The view draws it (view/weather.js); the animals mind it (animals.js), as exposure() says.
import { hash } from "./decor.js";
import { hourOf } from "./day.js";
import { WEATHER, W_NONE } from "./config.js";
import { SPECIES } from "./data.js";
import { quirk } from "./quirks.js";
import { tileOf } from "./movers.js";

// ---- what the sky is doing ----
// The day is cut into three stretches of 8 hours from 4 AM, and each may hold one spell. odds: the share of stretches with
// one. Fog only comes with the first, so it burns off through the morning.
const SEASON_DAYS = 4, STRETCH = 8, FROM = 4, RAMP = 1;   // days, then clock hours
const SEASONS = [
  { name: "Spring", rain: 0.34, storm: 0.3, snow: 0, fog: 0.15, melt: 0.2 },
  { name: "Summer", rain: 0.16, storm: 0.6, snow: 0, fog: 0.05, melt: 0.3 },
  { name: "Fall", rain: 0.22, storm: 0.25, snow: 0, fog: 0.4, melt: 0.2 },
  { name: "Winter", rain: 0.05, storm: 0, snow: 0.45, fog: 0.15, melt: 0.035 },   // melt: how much of a full cover goes in an hour. storm: the share of rains that are storms
];
const SETTLE = 0.2, WASH = 0.25;   // how much snow an hour of heavy snowfall lays, and an hour of heavy rain takes
export const seasonOn = day => SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];

function spellIn(n) {   // the spell in stretch n of the park's life: { kind, from, to, peak } in hours, or null
  if (n < 3) return null;   // a new park opens dry
  const day = Math.floor((n * STRETCH + FROM) / 24) + 1, s = seasonOn(day), roll = hash(n * 7 + 13, 4099), fog = n % 3 ? 0 : s.fog;
  const kind = roll < s.rain ? (hash(n, 313) < s.storm ? "storm" : "rain") : roll < s.rain + s.snow ? "snow" : roll < s.rain + s.snow + fog ? "fog" : "";
  return kind && { kind, from: n * STRETCH + hash(n, 811) * 2, to: (n + 1) * STRETCH - hash(n, 977) * 2, peak: kind === "storm" ? 0.85 + hash(n, 577) * 0.15 : 0.45 + hash(n, 577) * 0.55 };
}
export const wetSky = kind => kind === "rain" || kind === "storm";
function skyOver(t) {   // t: clock hours since 4 AM on day 1
  const n = Math.floor(t / STRETCH), s = spellIn(n);
  if (!s) return { kind: "", amount: 0 };
  return { kind: s.kind, amount: s.peak * Math.max(0, Math.min(1, (t - s.from) / RAMP, (s.to - t) / RAMP)) };
}
let laid = { hour: -1, now: 0, next: 0 };
function coverAt(t) {   // how much snow lies, 0 to 1: the last few days' snowfall less what melted
  const hour = Math.floor(t);
  if (laid.hour !== hour) {
    let c = 0, now = 0;
    for (let h = Math.max(0, hour - 120); h <= hour; h++) {
      now = c;
      const { kind, amount } = skyOver(h), melt = seasonOn(Math.floor((h + FROM) / 24) + 1).melt;
      c = Math.max(0, Math.min(1, c + (kind === "snow" ? SETTLE * amount : -melt - (wetSky(kind) ? WASH * amount : 0))));
    }
    laid = { hour, now, next: c };
  }
  return laid.now + (laid.next - laid.now) * (t - hour);
}

let forced = null;
export const forceWeather = w => { forced = w; };   // for tests and pictures: { kind, amount, cover }, or null for the real thing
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
// How warm it is, 0 (freezing) to 1 (hot): the season, the hour and what's falling. The usual is about a half.
const WARM = { Spring: 0.5, Summer: 0.85, Fall: 0.4, Winter: 0.1 }, CHILL = { rain: 0.2, storm: 0.25, snow: 0.3, fog: 0.1 };
function seasonWarm(day, h) {   // a new season comes in from 4 AM to noon of its first day, not all at once at midnight
  const now = WARM[seasonOn(day).name], before = WARM[seasonOn(Math.max(1, day - 1)).name];
  return before + (now - before) * Math.max(0, Math.min(1, (h - FROM) / STRETCH));
}
export function warmth(state) {
  const sky = weatherAt(state), h = hourOf(state.clock);
  return Math.max(0, Math.min(1, seasonWarm(state.day, h) + 0.15 * Math.cos((h - 14) / 12 * Math.PI) - (CHILL[sky.kind] || 0) * sky.amount));
}
// The same on a thermometer, in whole °F.
export const degrees = state => { const [cold, hot] = WEATHER.degrees; return Math.round(cold + (hot - cold) * warmth(state)); };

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
