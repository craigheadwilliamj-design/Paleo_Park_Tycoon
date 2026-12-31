// The parts of a playground (`gear` in data.js) that move: its swings and its seesaw, and how far each carries whoever is on it. In px of its
// footprint. They go only with somebody on them.
const STEEL = "#a9bac2", STEEL_DK = "#647680", INK = "#2b1410", PLANK = ["#2b1410", "#ffba58", "#e08030", "#b05a20", "#2b1410"];
const SWING = { rate: 2.6, back: 7, forth: 4 }, SEESAW = { rate: 1.9, tilt: 0.2, ease: 0.12 };
const tilts = new WeakMap();
// How far down the screen a swing is: toward us it comes down it a little, away it goes up it more. The two are never quite in step.
export const swingAt = (k, t) => { const s = Math.sin(t * SWING.rate * (1 + k * 0.07) + k * 1.9); return Math.round(s > 0 ? s * SWING.forth : s * SWING.back); };
// The seesaw's slope: with two on it rocks, with one it rests on their end, empty it stays as it was left.
export function tiltAt(b, on, t) {
  const now = tilts.get(b) ?? -SEESAW.tilt, want = on[0] && on[1] ? Math.sin(t * SEESAW.rate) * SEESAW.tilt : on[0] ? -SEESAW.tilt : on[1] ? SEESAW.tilt : now;
  const next = now + Math.max(-SEESAW.ease / 4, Math.min(SEESAW.ease / 4, want - now)); tilts.set(b, next); return next;
}
// on: which of its spots have somebody playing there now. Returns how far across and down each spot's kid is moved.
export function drawGear(ctx, def, b, px, py, z, t, on) {
  const { swings, bar, seat, seesaw: [mx, my, half] } = def.gear, down = def.spots.map(() => [0, 0]);
  const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(px + x * z, py + y * z, w * z, h * z); };
  if (def.gear.end) return fromEnd(box, def.gear, b, t, on, down);
  swings.forEach(([x, spot], k) => {
    const o = on[spot] ? swingAt(k, t) : 0, y = seat + o; down[spot] = [0, o];
    for (const d of [-4, 4]) for (let v = bar; v < y; v++) box((v - o + 99) % 3 ? STEEL : STEEL_DK, x + d, v, 1, 1);
    box(INK, x - 5, y, 11, 4); box("#3f7fc4", x - 4, y + 1, 9, 2); box("#7db4e8", x - 4, y + 1, 9, 1);
  });
  const ends = def.gear.ends, k = tiltAt(b, ends.map(([, spot]) => on[spot]), t), at = x => Math.round(my + (x - mx) * k);   // k: down to the right
  for (let x = mx - half; x <= mx + half; x++) PLANK.forEach((c, j) => box(Math.abs(x - mx) === half ? INK : c, x, at(x) + j, 1, 1));
  for (const [x, spot] of ends) {
    const h = x + (x < mx ? 4 : -4); for (let j = 0; j < 8; j++) box(j === 7 ? INK : j > 4 ? STEEL : STEEL_DK, h, at(x) - j, 1, 1);
    down[spot] = [0, at(x) - my];
  }
  return down;
}
// The same from their ends: a swing goes left and right, the seesaw runs away from us.
function fromEnd(box, { swings, seesaw: [mx, my, half], ends }, b, t, on, down) {
  swings.forEach(([x, spot, bar, seat], k) => {
    const o = on[spot] ? swingAt(k * 1.7, t) : 0, up = Math.round(Math.abs(o) / 3), y = seat - up; down[spot] = [o, -up];
    for (let v = bar; v < y; v++) box(v % 3 ? STEEL : STEEL_DK, x + Math.round(o * (v - bar) / (y - bar)), v, 1, 1);
    box(INK, x + o - 3, y, 7, 4); box("#3f7fc4", x + o - 2, y + 1, 5, 2); box("#7db4e8", x + o - 2, y + 1, 5, 1);
  });
  const k = tiltAt(b, ends.map(([, spot]) => on[spot]), t), rise = Math.round(k * 18), a = my - half - rise, z = my + half + rise;   // k: the near end down
  box(INK, mx - 4, a, 9, z - a + 5); box("#e08030", mx - 3, a + 1, 7, z - a); box("#ffba58", mx - 3, a + 1, 1, z - a); box("#b05a20", mx - 3, z + 1, 7, 3);
  for (const [y, spot] of ends) { const s = y < my ? -1 : 1; down[spot] = [0, s * rise]; box(INK, mx - 5, (s < 0 ? a + 7 : z - 7), 11, 2); }
  return down;
}
