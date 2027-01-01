// What guests carry and wear: umbrellas, and the balloons, plushies and park hats they bought (m.own, shops.js). Small pictures made
// here once each, drawn over a guest from art/people/guests-hold.png, whose raised fist is at FIST.
import { SPECIES, BUILDINGS } from "../sim/data.js";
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

// ---- food and drink ----
const FOOD = {
  burger: [".oooo..", "ohHhho.", "ogggGo.", "ommmmo.", "obbbbo.", ".oooo.."],
  slice: ["oooooo.", "obBBbo.", "oyryyo.", ".oyyo..", ".oryo..", "..oo..."],
  taco: ["..ggr..", ".orgro.", "ohhhhho", "ohbbbbo", ".ooooo."],
  fries: [".y.y.y.", ".yYyYy.", "oyYyYyo", "orrrrro", ".orwro.", ".orrro.", "..ooo.."],
  hotdog: [".......", ".oooooo", "obyryBo", "orryrro", "obbbbbo", ".ooooo."],
  popcorn: [".wyww..", "wwwywwo", "oywwywo", "orwrwro", "orwrwro", ".orwro.", "..ooo.."],
  floss: ["..ooo..", ".oPPpo.", "oPPpppo", "oPppppo", "oppppqo", ".opqqo.", "..owo..", "...w..."],
  cone: ["..ooo..", ".oPPpo.", "oPppppo", "owwwwwo", ".obBbo.", "..obo..", "..obo..", "...o..."],
  cup: ["....r..", "...r...", "oooooo.", "owwwwo.", "occCdo.", "occCdo.", ".occo..", ".oooo.."],
  mug: ["..s....", "...s...", "ooooo..", "oWWWoo.", "occdo.o", "occdoo.", "occdo..", ".ooo..."],
  bottle: ["..oo...", "..wo...", ".oiio..", ".oiio..", ".oBBo..", ".oiio..", ".oiio..", ".oooo.."],
};
const BITE = { o: INK, h: "#f2b45c", H: "#ffd28c", b: "#d8913c", B: "#f0b868", g: "#7cc850", G: "#4c9a3c", m: "#6b3420", r: "#d8382c", y: "#ffd84c", Y: "#ffee94", w: "#fff6e4", W: "#f4efe2", P: "#ffc8e0", p: "#f29ab4", q: "#dc78a8", s: "#ffffffb0", i: "#a8e0f4" };
export const food = type => { const [kind, c = "#5fa0e0"] = BUILDINGS[type].hand; return picture("f" + type, 7, FOOD[kind].length, put => rows(put, FOOD[kind], { ...BITE, c, C: tone(c, 1.2), d: tone(c, 0.74), ...(kind === "bottle" ? { B: "#3f8fc8" } : {}) })); };
// Dropped on the path at x, y: a cone upside down in a puddle that spreads, then dries up. age: 0 fresh, 1 gone.
export function drawSpill(q, type, x, y, z, age) {
  const pink = BUILDINGS[type].hand[0] === "cone", w = Math.round(4 + 5 * Math.min(1, age * 4)), box = (a, b, n, m, col) => { q.fillStyle = col; q.fillRect(x + a * z, y + b * z, n * z, m * z); };
  q.save(); q.globalAlpha *= Math.min(1, (1 - age) * 3);
  box(-w + 1, 0, 2 * w - 1, 1, "#f6b4c8"); box(-w, 1, 2 * w + 1, 2, "#f29ab4"); box(-w + 2, 3, 2 * w - 4, 1, "#dc86a4"); box(-w + 3, 1, 2, 1, "#ffe0ec");
  if (pink) { box(-3, -1, 7, 2, "#fff0dc"); box(-2, -2, 5, 1, INK); box(-3, -1, 1, 1, INK); box(3, -1, 1, 1, INK); box(-1, -5, 3, 3, "#e8a850"); box(0, -7, 1, 2, "#e8a850"); box(1, -4, 1, 2, "#c07c30"); box(-2, -4, 1, 2, INK); box(2, -4, 1, 2, INK); box(-1, -6, 1, 1, INK); box(1, -6, 1, 1, INK); box(0, -8, 1, 1, INK); }
  else { box(-3, -1, 6, 2, "#ffc8e0"); box(2, -2, 4, 1, "#f4efe2"); }
  q.restore();
}

// ---- what kids dig up: an ammonite, a big tooth, a bone, a trilobite, a claw ----
const FOSSILS = [["..ooo..", ".obBbo.", "obooobo", "obobobo", "obobBbo", ".obooo.", "..o...."], ["..oo...", ".obBo..", ".obBbo.", ".obbbo.", "..obbdo", "...obdo", "....oo."], [".oo.oo.", "obBoBbo", ".obBbo.", "..obo..", "..obo..", ".obbdo.", ".odobo.", "..o.o.."],
  ["..ooo..", ".obBbo.", "obbobbo", "obdododo", ".obobo.", ".odbdo.", "..ooo.."], ["...ooo.", "..obBbo", ".obBbdo", ".obbdo.", "obbdo..", "obdo...", ".oo...."]];
export const FINDS = FOSSILS.length;
export const fossil = k => picture("x" + k, 8, FOSSILS[k].length, put => rows(put, FOSSILS[k], { o: INK, b: k % 2 ? "#cfa878" : "#f0e2c0", B: k % 2 ? "#ecd0a4" : "#fffaea", d: k % 2 ? "#a07c50" : "#c4ab80" }));
// A kid's hole, at x, y (their knees), dug toward the way they face: it gets deeper, the pile behind it higher, and something shows at the bottom.
export function drawHole(q, k, x, y, face, z, deep) {
  const box = (a, b, w, h, col) => { q.fillStyle = col; q.fillRect(x + (face > 0 ? a : -a - w) * z, y + b * z, w * z, h * z); }, w = Math.round(3 + 5 * deep);
  box(13 - (w >> 1), -2, w, 4, "#b8935a"); box(14 - (w >> 1), -1, Math.max(1, w - 2), 2, "#8a6638"); if (deep > 0.5) box(12, 0, 3, 1, "#fffaea");
  const n = Math.round(1 + 3 * deep); for (let i = 0; i < n; i++) box(18 - (n - i), -n + 1 + i, 2 * (n - i), 1, i ? "#e6c98e" : "#f3dda8");
}
// Sand off the shovel. t: 0 to 1 through the throw.
export function drawSand(q, x, y, face, z, t) { for (let i = 0; i < 5; i++) { q.fillStyle = i % 2 ? "#f3dda8" : "#c9a368"; q.fillRect(x + Math.round(face * (13 + (5 + i * 1.6) * t)) * z, y + Math.round(-9 - i - 14 * t * (1 - t) * (1 + i / 5) + 9 * t) * z, z, z); } }

// ---- protest signs: painted board on a stick, with what the fuss is about ----
const BOARDS = ["#fff6e4", "#ffe08a", "#f4b8a8", "#cfe6f2"];
const SIGNS = {
  hunger: ["....www..", "...wwwww.", "...wwwww.", "...wwwww.", "..kwwww..", ".kk.ww...", "kkk......", ".kk......"],   // a drumstick
  thirst: ["....b....", "...bbb...", "...bbb...", "..bbbbb..", ".bbBbbbb.", ".bBbbbbb.", ".bbbbbbb.", "..bbbbb.."],
  room: ["k.k.k.k.k", "kkkkkkkkk", "k.k.k.k.k", "k.krkrk.k", "k.krrrk.k", "k.k.k.k.k", "kkkkkkkkk", "k.k.k.k.k"],
  play: ["..rrrrr..", ".rrrrwwr.", "rrrrrwwrr", "wwwwwwwww", "wwwwwwwww", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr.."],
  sick: ["...rrr...", "...rrr...", "...rrr...", "rrrrrrrrr", "rrrrrrrrr", "...rrr...", "...rrr...", "...rrr..."],
  sad: ["..ggggg..", ".ggggggg.", "ggkgggkgg", "ggkgggkgg", "ggggggggg", "gggkkkggg", ".gkgggkg.", "..ggggg.."],
  no: ["...k.k...", "...k.k...", "...k.k...", "...k.k...", "...k.k...", ".........", "...k.k...", "...k.k..."],
  heart: [".rr...rr.", "rrrr.rrrr", "rrrrkrrrr", "rrrkrrrrr", ".rrrkrrr.", "..rkrrr..", "...rkr...", "....r...."],
};
const PAINT = { k: INK, w: "#ffffff", r: "#d8382c", b: "#3f8ed0", B: "#bfe4f8", g: "#5fa84a" };
// Half the signs say what's wrong, the rest are a sad dinosaur, a broken heart or two exclamation marks.
export const signOf = (n, about) => ({ kind: "sign", about: n % 2 ? about : ["sad", "heart", "no"][(n >> 1) % 3], k: (n >> 3) % BOARDS.length });
const sign = up => picture("s" + up.about + up.k, 15, 14, put => {
  const c = BOARDS[up.k]; put(0, 0, INK, 15, 14); put(1, 1, c, 13, 12); put(1, 12, tone(c, 0.8), 13); put(13, 1, tone(c, 0.88), 1, 12); put(1, 1, tone(c, 1.1), 12);
  rows(put, SIGNS[up.about], up.about === "hunger" ? { ...PAINT, w: "#b8542c", k: INK } : PAINT, 3, 3);
});

// ---- on a guest ----
// Drawn with the middle of their feet at 0, 0, x to the way they face. up: the thing in the hand: { kind, k }.
export function drawHat(q, k, view, frame, kid, z) { const y = fistAt(view, frame, kid)[1]; q.drawImage(hat(k, view), -7 * z, (y - 13) * z, 14 * z, 8 * z); }
export function drawHeld(q, up, view, frame, kid, z, sway = 0) {
  const [x, y] = fistAt(view, frame, kid), im = up.kind === "umbrella" ? umbrella(up.k) : up.kind === "balloon" ? balloon(up.k) : up.kind === "food" ? food(up.k) : up.kind === "sign" ? sign(up) : up.kind === "fossil" ? fossil(up.k) : plush(up.k), pic = (px, py) => q.drawImage(im, px * z, py * z, im.width * z, im.height * z), box = (px, py, w, h, col) => { q.fillStyle = col; q.fillRect(px * z, py * z, w * z, h * z); };
  if (up.kind === "umbrella") {   // the pole up out of the fist, the hook under it, and the top over their head
    const lean = view === 0 ? -2 : x > 0 ? -3 : 3, top = y - 19;
    box(x - 1, top + 6, 3, 13, INK); box(x, top + 6, 1, 13, "#d4d8da");
    box(x - 1, y + 2, 3, 3, INK); box(x, y + 2, 1, 2, "#b87838"); box(x + 1, y + 3, 2, 2, INK); box(x + 1, y + 3, 1, 1, "#b87838");
    pic(x + lean - 10, top);
  } else if (up.kind === "sign") {   // pumped up and down over their head
    const lift = Math.round(Math.abs(sway) * 3), top = y - 25 - lift;
    box(x - 1, top + 13, 3, 14, INK); box(x, top + 13, 1, 13, "#d8a860");
    pic(x - 7, top); box(x - 1, y, 3, 2, "#e8b088");
  } else if (up.kind === "balloon") {
    const n = 14; for (let k = 0; k < n; k++) box(Math.round(x + sway * (k / n) ** 2 * 2), y - 1 - k, 1, 1, "#f4efe2");
    pic(Math.round(x + sway * 2) - 5, y - n - 14);
  } else if (up.kind === "food" || up.kind === "fossil") { if (view !== 2) pic(x - (view ? 3 : 1), y - im.height + 2); }
  else if (view !== 2) pic(view ? x - 8 : x - 3, y - 2);   // hugged to the chest; from behind you can't see it
}
const LITTER = [[".ww..", "wWww.", ".wWwo"], [".rr..", "ocwco", ".occo"], ["..yo.", "wryww", ".wrw."], ["....n", "yynn.", "ny..."], ["..kk...", ".kBBk..", ".kBBBkk", ".kBbbbk", ".wwwwww"], ["..kkkk..", ".krrrRk.", ".krrrRk.", "kkkkkkkk", "kyyyyYYk", ".kkkkkk."]];   // a wrapper, a cup on its side, a crumpled bag, a stick; a shoe and a hat with nobody in them
const SCRAP = { w: "#f4efe2", W: "#cfc6b4", r: "#d8382c", c: "#5fa0e0", y: "#f6d26a", o: "#7a6c58", n: "#a8793c", k: "#1c1512", b: "#8a5a3a", B: "#a8714a", R: "#a33a2c", Y: "#c98a2b" };
export function drawLitter(q, k, x, y, z) { LITTER[k % LITTER.length].forEach((r, v) => [...r].forEach((c, u) => { if (c !== ".") { q.fillStyle = SCRAP[c]; q.fillRect(x + (u - 2) * z, y + (v - 2) * z, z, z); } })); }
// A camera's flash, and tears flying off someone crying.
export function drawFlash(q, view, kid, z) { const x = view === 0 ? 9 : 0, y = -22 + KID_SHORT[kid]; q.fillStyle = "#ffffff"; for (const [a, b, w, h] of view === 2 ? [[-1, -13, 3, 8], [-12, -1, 24, 3], [-9, -8, 18, 14], [-6, -10, 12, 18]] : [[-1, -5, 3, 11], [-5, -1, 11, 3], [-3, -3, 7, 7]]) q.fillRect((x + a) * z, (y + b) * z, w * z, h * z); }
export function drawTears(q, kid, z, t) { const y = -21 + KID_SHORT[kid]; q.fillStyle = "#8cd4f4"; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const a = (t * 1.6 + k / 2 + (s > 0 ? 0.25 : 0)) % 1; q.fillRect(Math.round(s * (5 + a * 5)) * z, Math.round(y - 3 * a + 9 * a * a) * z, z, 2 * z); } }
