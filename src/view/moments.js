// The little things guests do while they watch a pen: point, take a photo, throw their arms up. Looks only: worked out from the park's
// clock and who they are, so nothing is kept and a paused park holds still. What they drop and cry over is the sim's (guests.js).
import { DAY_MIN } from "../sim/config.js";
import { hash } from "../sim/decor.js";
import { animalsIn } from "../sim/animals.js";

const LASTS = 4;   // park minutes
// The share of their turns each takes up: kid, grown up; lively: when an animal there has just been playing.
const OFTEN = { cheer: [0.05, 0.01], lively: [0.45, 0.12], point: [0.2, 0.13], photo: [0.04, 0.2] };
// { pose, left, flash, hop } or null. hands: how many are free (one with a plushie under the arm).
export function momentOf(state, m, hands) {
  const now = state.day * DAY_MIN + state.clock, k = m.kid ? 0 : 1;
  if (m.sob > now) return { pose: "cry" };
  if (m.plan !== "watch" || m.going || m.path.length || m.panic) return null;
  const t = now / LASTS + hash(m.id, 31), turn = Math.floor(t), roll = hash(m.id * 7 + 3, turn), pen = animalsIn(state, m.at); if (!pen.length) return null;
  const cheer = pen.some(a => a.lively > 0) ? OFTEN.lively[k] : OFTEN.cheer[k];
  if (roll < cheer) return hands > 1 ? { pose: "cheer", hop: true } : { hop: true };
  if (!hands) return null;
  if (roll < cheer + OFTEN.point[k]) { const a = pen[Math.floor(hash(m.id, turn + 5) * pen.length)]; return { pose: "point", left: a.x < m.x }; }
  if (hands > 1 && roll < cheer + OFTEN.point[k] + OFTEN.photo[k]) return { pose: "photo", flash: Math.abs(t - turn - 0.55) < 0.035 };
  return null;
}
