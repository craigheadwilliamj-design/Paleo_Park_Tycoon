// What guests carry and wear: umbrellas, and the balloons, plushies and park hats they bought (m.own, shops.js). Small pictures made
// here once each, drawn over a guest from art/people/guests-hold.png, whose raised fist is at FIST.
import { SPECIES } from "../sim/data.js";
import { KID_SHORT } from "./display.js";

const INK = "#1c1512", made = new Map();
// Where the fist is from the middle of the feet, in each view (side facing east, front, back), and the frames where the body is a pixel up.
const FIST = [[4, -18], [6, -18], [-7, -18]], UP = [[2, 3, 6, 7], [3, 7], [3, 7]];
export const fistAt = (view, frame, kid = 0) => [FIST[view][0], FIST[view][1] + KID_SHORT[kid] - (UP[view].includes(frame) ? 1 : 0)];

function picture(key, w, h, paint) {
  if (made.has(key)) return made.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d");
  paint((x, y, col, n = 1, m = 1) => { q.fillStyle = col; q.fillRect(x, y, n, m); });
  made.set(key, c); return c;
}
const tone = (hex, f) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f + (f > 1 ? (f - 1) * 60 : 0)))).toString(16).padStart(2, "0")).join("");
const rows = (put, art, ink, x0 = 0, y0 = 0) => art.forEach((r, y) => [...r].forEach((ch, x) => { if (ink[ch]) put(x0 + x, y0 + y, ink[ch]); }));

// ---- umbrellas ----
export const UMBRELLAS = [["#d9553f"], ["#f2c14e"], ["#5bb5d6"], ["#7cb75a"], ["#56657f"], ["#e88fb0"], ["#3f7a4a", "#f4e8cc"]];   // the last is the park's own
const DOME = [2, 5, 7, 8, 9, 9];   // half its width, a row
export const umbrella = k => picture("u" + k, 21, 10, put => {
  const [a, b = a] = UMBRELLAS[k], mid = 10;
  put(mid, 0, INK);
  DOME.forEach((h, r) => { put(mid - h - 1, r + 1, INK, 2 * h + 3); });
  DOME.forEach((h, r) => {
    for (let x = -h; x <= h; x++) {
      const t = x / (h + 0.5), panel = t < -0.62 ? 0 : t < -0.2 ? 1 : t < 0.24 ? 2 : t < 0.64 ? 3 : 4, col = panel % 2 ? b : a;
      put(mid + x, r + 1, tone(col, (r === 0 ? 1.12 : 1) * [1.12, 1.05, 1, 0.84, 0.7][panel] * (r > 4 ? 0.88 : 1)));
    }
  });
  for (let x = -10; x <= 10; x++) { const s = (x + 10) % 5; if (s) put(mid + x, 7, INK); else put(mid + x, 6, INK); }   // scallops
});

// ---- balloons ----
export const BALLOONS = ["#e2483c", "#f0b428", "#4a9ad8", "#6cba50", "#e874a8"];
export const balloon = k => picture("b" + k, 11, 14, put => {
  const c = BALLOONS[k], R = [[3, 5], [2, 7], [1, 9], [1, 9], [1, 9], [1, 9], [1, 9], [2, 7], [3, 5], [4, 3]];
  R.forEach(([x, w], y) => put(x - 1, y + 1, INK, w + 2)); put(3, 0, INK, 5); put(4, 11, INK, 3);
  R.forEach(([x, w], y) => { put(x, y + 1, c, w); const n = Math.max(1, Math.round(w * 0.28)); put(x + w - n, y + 1, tone(c, 0.76), n); });
  put(3, 3, "#fff6ec", 1, 3); put(4, 2, "#fff6ec"); put(5, 12, tone(c, 0.76)); put(4, 12, INK); put(6, 12, INK); put(5, 13, INK);
});

// ---- plushies: a few shapes in the animal's own color ----
const SHAPES = {
  biter: ["...oooo...", "..otttto..", "..otettto.", "..otttwwo.", "o..ottoo..", "tooottso..", "ottttsso..", ".ottttoo..", "..oto.oto.", "..ooo.ooo."],
  neck: [".ooo......", "ottto.....", "oteto.....", ".oto......", ".otto.....", ".otttttoo.", ".otttttttt", ".ottssttoo", ".oto..oto.", ".ooo..ooo."],
  sail: ["...ouo....", "..ouuuo...", ".ouuuuuo..", ".ouuuuuooo", "ottttttttt", "tttttttteo", "ottssttttt", ".oto..otoo", ".ooo..ooo."],
  horns: ["......ow..", "...oooow..", "ooouuotto.", "ttouuotetw", "tttouotttw", "ttttootttO", "tsstttoo..", "oto.oto...", "ooo.ooo..."],
  furry: ["..oo..oo..", ".ottootto.", ".otttttto.", ".otettteto", ".ottssstto", "..otwwto..", ".otttttto.", "ottsssstto", ".otssssto.", ".oto..oto.", ".ooo..ooo."],
  bird: ["...ooo....", "..otttoo..", "..otetyyy.", "o.ottoyy..", "toottto...", "otttttto..", ".otssttto.", "..osssto..", "...oyoy...", "...yy.yy.."],
  fish: [".....o....", "....oto...", "o..otttoo.", "tootttttto", "ottttttteo", "ttoossstto", "o..oosssso", "....ootoo.", "......o..."],
  bug: ["y...........", ".oooooo.....", "ottuttuooo..", "tttuttuttto.", "tssusuuttuto", "ssousousutte", "oo.o.o.ousst", "y..y..y..ooo"],
  tusks: ["...oooo...", ".oottttoo.", "ottttttttoo", "otttttteoto", "ottttttttto", "ossttttwott", "ossssttowot", ".oto.oto.ot", ".ooo.ooo.oo"],
  lizard: ["......ooo.", ".oooootteo", "ottttttttt", "tttsssttto", "too.oto.o.", "o...ooo..."],
};
const byForm = s => (s.legs === "many" ? "bug" : s.moves === "swim" ? "fish" : s.size > 2 ? "biter" : "lizard");
export const plush = sp => { const s = SPECIES[sp], art = SHAPES[s.plush] || SHAPES[byForm(s)], c = tone(s.color, 1.35); return picture("p" + sp, Math.max(...art.map(r => r.length)), art.length, put => rows(put, art, { o: INK, O: INK, t: c, s: tone(c, 1.3), u: tone(c, 0.66), e: "#0c0808", w: "#fff6e4", y: "#f0b03c" })); };

// ---- park hats, side, front and back ----
export const HATS = [["#4f9a4a", "#f09a3a"], ["#4a86c8", "#f6d24c"], ["#e07848", "#fbe2b4"], ["#e8d09a", "#c8443c"]];   // three with a dinosaur's spikes, and a straw one
const SPIKY = [
  ["....o..o......", "...oyooyo.....", "..oyokkkyoo...", "..ookkkkkkko..", ".oykkkkwekko..", "..okkkkkkkkko.", "..okKKKKKwKwo.", "...oooooooooo."],
  ["......oo......", ".....oyyo.....", "....ooyyoo....", "...okkyykkko..", "..owekkkkewo..", "..okkkkkkkko..", "..oKwKwKwKwo..", "..oooooooooo.."],
  ["......oo......", ".....oyyo.....", "....ooyyoo....", "...okkyykkko..", "..okkkyykkko..", "..okkkyykkko..", "..oKKKyyKKKo..", "..oooooooooo.."]];
const STRAW = [["....oooooo....", "...okkkkkko...", "...okkkkkKo...", "...oyyyyyyo...", ".ookkkkkkkkoo.", "okkkkkkkkkkkKo", ".oooooooooooo."]];
export const hat = (k, view) => picture("h" + k + view, 14, 8, put => { const [c, y] = HATS[k]; rows(put, k < 3 ? SPIKY[view] : STRAW[0], { o: INK, k: c, K: tone(c, 0.76), y, e: "#0c0808", w: "#fff6e4" }, 0, k < 3 ? 0 : 1); });

// ---- on a guest ----
// Drawn with the middle of their feet at 0, 0, x to the way they face. up: the thing in the hand: { kind, k }.
export function drawHat(q, k, view, frame, kid, z) { const [, y] = fistAt(view, frame, kid); q.drawImage(hat(k, view), -7 * z, (y - 13) * z, 14 * z, 8 * z); }
export function drawHeld(q, up, view, frame, kid, z, sway = 0) {
  const [x, y] = fistAt(view, frame, kid), im = up.kind === "umbrella" ? umbrella(up.k) : up.kind === "balloon" ? balloon(up.k) : plush(up.k), pic = (px, py) => q.drawImage(im, px * z, py * z, im.width * z, im.height * z), box = (px, py, w, h, col) => { q.fillStyle = col; q.fillRect(px * z, py * z, w * z, h * z); };
  if (up.kind === "umbrella") {   // the pole up out of the fist, the hook under it, and the top over their head
    const lean = view === 0 ? -2 : x > 0 ? -3 : 3, top = y - 19;
    box(x - 1, top + 6, 3, 13, INK); box(x, top + 6, 1, 13, "#d4d8da");
    box(x - 1, y + 2, 3, 3, INK); box(x, y + 2, 1, 2, "#b87838"); box(x + 1, y + 3, 2, 2, INK); box(x + 1, y + 3, 1, 1, "#b87838");
    pic(x + lean - 10, top);
  } else if (up.kind === "balloon") {
    const n = 14; for (let k = 0; k < n; k++) box(Math.round(x + sway * (k / n) ** 2 * 2), y - 1 - k, 1, 1, "#f4efe2");
    pic(Math.round(x + sway * 2) - 5, y - n - 14);
  } else if (view !== 2) pic(view ? x - 8 : x - 3, y - 2);   // hugged to the chest; from behind you can't see it
}
