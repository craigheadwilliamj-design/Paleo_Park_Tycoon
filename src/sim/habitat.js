// How well an exhibit suits a species: one meter per need (0 to 1) and an overall score.
import { SPECIES, FENCES, BIOMES, SEAS } from "./data.js";
import { fenceId } from "./grid.js";
import { ANIMAL, SHORE } from "./config.js";

// Which sea water a sea exhibit's walls can hold: "deep" if every wall is lagoon, "shallow" if every wall holds sea water.
export function seaHeld(state, t) {
  if (t.biome !== "sea" || !t.fences.length) return null;
  const holds = t.fences.map(f => FENCES[fenceId(state.grid, f)]?.holds || null);
  if (holds.every(h => h === "deep")) return "deep";
  if (holds.every(h => h)) return "shallow";
  return null;
}

// A deep sea animal behind walls that only hold a shallow one.
export const lowWalls = (state, t, sp) => !!SPECIES[sp].sea && SPECIES[sp].waterKind === "deep" && seaHeld(state, t) !== "deep";

// Tiles one animal needs to stay well.
export const minRoom = sp => (SPECIES[sp].room || SPECIES[sp].body[0] * SPECIES[sp].body[1]) * ANIMAL.room.min;
// The pen's tiles over what everyone in it needs: under 1 is cramped. count: how many of this species.
export function roomShare(state, sp, t, count) {
  const others = state.animals.filter(a => a.ex === t.id && a.sp !== sp && !a.crated && !a.escaped).reduce((n, a) => n + minRoom(a.sp), 0);
  return (t.land + t.shallow + t.deep) / (minRoom(sp) * Math.max(1, count) + others);
}

export function habitatScore(state, sp, t, count) {
  const s = SPECIES[sp], out = {};
  const pref = t.biome === "sea" && riverSwimmer(sp) ? 0 : s.biomes.indexOf(t.biome);   // a freshwater tank is as good as its favorite
  out.biome = pref === 0 ? 1 : pref > 0 ? 0.7 : 0.2;
  const room = t.land + t.shallow + t.deep;
  out.space = Math.min(1, roomShare(state, sp, t, count) * ANIMAL.room.min / ANIMAL.room.full);
  const wet = room ? (t.shallow + t.deep) / room : 0;
  if (s.sea) {
    const held = seaHeld(state, t), deepOk = held === "deep", shallowOk = held === "shallow" || deepOk;
    const usable = s.waterKind === "deep" ? (deepOk ? t.deep : 0) : (shallowOk ? t.shallow + t.deep : 0);
    out.water = room ? Math.min(1, usable / room / s.water) : 0;
  } else if (s.life) {   // enough water, and of the right depths: what's missing of one is half made up by the other
    const { shallow, deep } = s.life, all = shallow + deep, met = (have, want) => (want ? Math.min(1, have / room / (want / all * s.water)) : 1);
    const [a, b] = room ? [met(t.shallow, shallow), met(t.deep, deep)] : [0, 0], right = (shallow * a + deep * b) / all;
    out.water = right + (Math.min(1, wet / s.water) - right) * SHORE.wrong;
    out.depth = wet >= s.water * 0.9 && out.water < 0.85 ? (b < a ? "Too shallow." : "Too deep.") : "";
  } else {
    out.water = s.water ? Math.min(1, wet / s.water) : 1 - Math.max(0, wet - 0.5);   // land animals mind a pen that's mostly water
  }
  out.group = count < s.group[0] ? count / s.group[0] : count > s.group[1] ? s.group[1] / count : 1;
  out.overall = (out.biome + out.space + out.water + out.group) / 4;
  return out;
}

// Lives in fresh water and never leaves it: a pond or a freshwater tank.
export const riverSwimmer = sp => SPECIES[sp].moves === "swim" && !SPECIES[sp].sea;
// Why a species can't live in that biome, or "". sea: what fills it, if it's a tank. Sea animals need a salt one, river swimmers a fresh one, and
// nothing else goes in one.
export function fitProblem(sp, biome, sea = "modern") {
  const s = SPECIES[sp];
  if (!BIOMES[biome]?.sea) return s.sea ? "Needs an aquatic exhibit." : "";
  if (s.moves !== "swim") return "Not an aquatic animal.";
  return !s.sea === !!SEAS[sea]?.fresh ? "" : s.sea ? "Needs salt water." : "Needs fresh water.";
}
