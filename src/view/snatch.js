// An animal eating a person (sim/hunts.js, kind "snatch"): it scoops them up, throws them, catches them and gulps them down. Slapstick, never gore.
// The animal is its own sheet (tools/sprites/snatch.py). The person is a rag doll: their own front view cut into six pieces that swing about, so it's
// always the one it caught. Everything is in the pixels of a 256 x 176 window facing east; facing west is the whole scene mirrored.
export const PEOPLE = { w: 24, h: 36, front: 9, cheer: 7 };
const EATS = {
  tyrannosaurus: {
    path: "art/effects/tyrannosaurus-snatch.png", w: 256, h: 136, top: 34, cols: 8, lining: 4, anchor: [120, 162], floor: 166, shade: 62,
    frames: ["stand", ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => "e" + n), ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => "t" + n)],
    play: [["stand", 0.35], ["e1", 0.1], ["e2", 0.08], ["e3", 0.12], ["e4", 0.08], ["e5", 0.12], ["e6", 0.12], ["e7", 0.12], ["e8", 0.08], ["e9", 0.08], ["e10", 0.06], ["e11", 0.06],
      ["t2", 0.16], ["t3", 0.24], ["t4", 0.24], ["t5", 0.24], ["t6", 0.24], ["t7", 0.1], ["t9", 0.44], ["t7", 0.08], ["t6", 0.08], ["t5", 0.16], ["t6", 0.04], ["t7", 0.08], ["t9", 0.12],
      ["t8", 0.26], ["t9", 0.16], ["t10", 0.16], ["t11", 0.12], ["t12", 0.12], ["t13", 0.12], ["t14", 0.12], ["t15", 0.12], ["stand", 0.7]],
    // Where the mouth ends in each frame, how far down it points (degrees), how deep the person's middle is in it, and how much they kick.
    hold: { e4: [207, 161, 62, 8, 0.15], e5: [207, 161, 62, 8, 0.2], e6: [205, 160, 62, 7, 0.2], e7: [202, 159, 62, 6, 0.2], e8: [204, 150, 57, 4, 0.35], e9: [207, 136, 45, 3, 0.45], e10: [209, 121, 32, 3, 0.45], e11: [209, 111, 18, 3, 0.45] },
  },
};
export const lasts = name => EATS[name].play.reduce((n, [, d]) => n + d, 0);
const startOf = (S, frame) => { let t = 0; for (const [n, d] of S.play) { if (n === frame) return t; t += d; } return t; };
function frameAt(S, t) { for (const [n, d] of S.play) { if (t < d - 1e-9) return n; t -= d; } return "stand"; }

// ---- the rag doll ---- box in the person's cell, and the joint it swings on.
const PIECES = { legL: [6, 24, 12, 36, 10, 24], legR: [12, 24, 18, 36, 14, 24], armL: [6, 16, 9, 26, 8, 17], armR: [15, 16, 18, 26, 15, 17], torso: [8, 15, 16, 25, 12, 20], head: [5, 0, 19, 17, 12, 16] }, SHOE = [12, 33, 18, 36, 15, 35];
const N = 64, cells = new WeakMap();
let doll = null;
export function cellOf(im, row) {   // a person's front view, as pixels
  let rows = cells.get(im); if (!rows) cells.set(im, rows = new Map());
  if (!rows.has(row)) { const c = document.createElement("canvas"); c.width = PEOPLE.w; c.height = PEOPLE.h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, PEOPLE.front * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, 0, 0, PEOPLE.w, PEOPLE.h); rows.set(row, new Uint32Array(q.getImageData(0, 0, PEOPLE.w, PEOPLE.h).data.buffer)); }
  return rows.get(row);
}
// One piece turned by ang about its joint, which goes to x, y. Whole pixels only, so it stays pixel art.
function turn(out, cell, [l, t, r, b, jx, jy], ang, x, y) {
  const cos = Math.cos(ang), sin = Math.sin(ang), x0 = Math.round(x), y0 = Math.round(y);
  for (let v = -20; v <= 20; v++) for (let u = -20; u <= 20; u++) {
    const sx = Math.floor((u + 0.5) * cos + (v + 0.5) * sin + jx), sy = Math.floor((v + 0.5) * cos - (u + 0.5) * sin + jy), px = x0 + u, py = y0 + v;
    if (sx < l || sx >= r || sy < t || sy >= b || px < 0 || py < 0 || px >= N || py >= N) continue;
    const c = cell[sy * PEOPLE.w + sx]; if (c >>> 24 > 127) out[py * N + px] = c;
  }
}
// draw(out) fills a small picture whose middle goes to x, y.
function stamp(q, x, y, draw) {
  if (!doll) { doll = document.createElement("canvas"); doll.width = doll.height = N; }
  const d = doll.getContext("2d"), pic = d.createImageData(N, N); draw(new Uint32Array(pic.data.buffer)); d.putImageData(pic, 0, 0);
  q.drawImage(doll, Math.round(x) - N / 2, Math.round(y) - N / 2);
}
// x, y: their middle. ang: 0 upright, clockwise. wild: how much they flail. legs: how much of that their legs do.
export function flail(q, cell, x, y, ang, t, wild, legs = 1) {
  const s = (k, p) => Math.sin(t * k + p) * wild, cos = Math.cos(ang), sin = Math.sin(ang);
  const by = { legL: (0.35 * wild + 0.75 * s(13, 0)) * legs, legR: (-0.35 * wild + 0.75 * s(13, 2.2)) * legs, armL: 1.6 * wild + 0.9 * s(17, 1), armR: -1.6 * wild + 0.9 * s(17, 3.4), torso: 0, head: 0.4 * s(9, 0.6) };
  stamp(q, x, y, out => { for (const [k, p] of Object.entries(PIECES)) { const dx = p[4] - 12, dy = p[5] - 20; turn(out, cell, p, ang + by[k], N / 2 + dx * cos - dy * sin, N / 2 + dx * sin + dy * cos); } });
}
// Bent double over something: x, y is their waist. top, legs: which way each half is turned (0 as when upright, clockwise). halves: which to draw. slack: how far their arms swing.
// "body" is the top half without head and arms, for one who's in a mouth that far. kick: how far their legs are swung apart.
// "armL", "armR": one arm on its own, turned by slack.
export function fold(q, cell, x, y, top, legs, halves, slack = 0, kick = 0) {
  stamp(q, x, y, out => {
    const put = (k, ang, turned) => { const p = PIECES[k], dx = p[4] - 12, dy = p[5] - 24, c = Math.cos(ang), s = Math.sin(ang); turn(out, cell, p, turned, N / 2 + dx * c - dy * s, N / 2 + dx * s + dy * c); };
    if (halves.includes("legs")) { put("legL", legs, legs - 0.15 - kick); put("legR", legs, legs + 0.2 + kick); }
    if (halves.includes("body")) put("torso", top, top);
    if (halves.includes("top")) { put("armL", top, slack + 0.15); put("armR", top, slack - 0.15); put("torso", top, top); put("head", top, top + slack * 0.4); }
    for (const k of ["armL", "armR"]) if (halves.includes(k)) put(k, top, slack);
  });
}
// One of their shoes on its own.
export const boot = (q, cell, x, y, ang) => stamp(q, x, y, o => turn(o, cell, SHOE, ang, N / 2, N / 2));
export const oval = (q, x, y, r) => { q.fillStyle = "rgba(38,46,30,0.37)"; for (let v = -2; v <= 2; v++) { const h = Math.round(r * Math.sqrt(1 - v * v / 6.5)); q.fillRect(Math.round(x) - h, y + v, 2 * h, 1); } };

// The scene t seconds in. fx, fy: the animal's feet on screen. im: the animal's sheet; people, posed: the sheets the person is on (posed may be null), and their row.
export function drawSnatch(ctx, name, t, im, people, posed, row, fx, fy, z, east) {
  const S = EATS[name], n = frameAt(S, t), at = S.frames.indexOf(n), cell = cellOf(people, row), G = S.floor, away = startOf(S, "t2"), land = startOf(S, "t7"), shut = startOf(S, "t9"), out = startOf(S, "t8") + 0.26;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-S.anchor[0], -S.anchor[1]);
  const part = lining => ctx.drawImage(im, at % S.cols * S.w, (Math.floor(at / S.cols) + (lining ? S.lining : 0)) * S.h, S.w, S.h, 0, S.top, S.w, S.h), animal = () => { part(true); part(false); };
  const f = (x, y, ang, spin, wild) => flail(ctx, cell, x, y, ang, t * spin, wild);
  if (t < startOf(S, "e4")) {   // hands up
    const x = 205 + (t > 0.12 ? Math.round(Math.sin(t * 40)) : 0), pic = posed || people;
    oval(ctx, 205, G - 1, 7); ctx.drawImage(pic, (posed ? PEOPLE.cheer : PEOPLE.front) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, x - 12, G - 34, PEOPLE.w, PEOPLE.h); animal();
  } else if (t < away) {
    const [x, y, down, deep, kick] = S.hold[n], d = down * Math.PI / 180; f(x - deep * Math.cos(d), y - deep * Math.sin(d), d - Math.PI / 2, 1.4, kick); animal();
  } else if (t < land) {   // up, round and round, and down head first
    const u = (t - away) / (land - away), x = 186 - 5 * u + 9 * Math.sin(Math.PI * u), y = 66 - 4 * u - 472 * u * (1 - u), ang = -1.26 + u * (Math.PI * 7 + 1.81);
    oval(ctx, x, G - 1, Math.max(3, 8 - 24 * u * (1 - u))); part(true); if (u > 0.8) f(x, y, ang, 1, 1); part(false); if (u <= 0.8) f(x, y, ang, 1, 1);
  } else if (t < shut) { part(true); f(180, 62, -2.25, 1.6, 0.7); part(false); }
  else if (t < shut + 0.44) { f(190, 63, -1.85, 1.8, 0.7); animal(); }   // legs sticking out
  else if (t < shut + 0.8 - 1e-6) {   // it throws its head back to get the rest down
    const u = (t - shut - 0.44) / 0.44, v = Math.max(0, (u - 0.3) / 0.7); part(true); f(186 - 8 * u - 18 * v * v, 62 - 14 * u * (1 - u) + 12 * v * v, -1.85 - 0.75 * Math.min(1, u * 2), 1.8, 0.8 * (1 - v * 0.7)); part(false);
  } else animal();
  if (t >= out) {   // and spits out a shoe
    const u = t - out, y0 = 58, hit = (55 + Math.sqrt(3025 + 1040 * (G - 1 - y0))) / 520, v = u - hit, hop = v > 0 ? Math.max(0, 38 * v - 150 * v * v) : 0;
    const x = 186 + Math.min(u, hit + 0.25) * 46; oval(ctx, x, G - 1, 4);
    stamp(ctx, x, v > 0 ? G - 1 - hop : y0 - 55 * u + 260 * u * u, o => turn(o, cell, SHOE, v <= 0 ? u * 14 : hop ? hit * 14 : 0, N / 2, N / 2));
  }
  ctx.restore();
}
export const snatchSheet = name => EATS[name].path;
