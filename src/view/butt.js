// A loose Carnotaurus after somebody (sim/hunts.js): the bull with teeth. It runs them down, and this starts in mid-stride: head down, horns into
// them, and it skids to a stop while they fly, clean out of their shoes and onto their back. It strolls over and eats them feet first while they wave.
// The animal is its own walk, attack and eat clips. The person is the rag doll of view/snatch.js. Everything is in park pixels from where the animal's
// feet are when it hits them, facing east; facing west is the whole scene mirrored. The sim runs both of them up to here, and moves the animal (data: snatch.run, snatch.steps).
import { PEOPLE, cellOf, flail, oval } from "./snatch.js";
import { clipFrame } from "./art.js";
import { disc, burst, stars } from "./swat.js";
import { SPEED, CROWD } from "../sim/config.js";

const G = 3, STANDS = 62, FRAME = [320, 160, 101, 0.5], TILE = 16, STRIDE = 42, FLEES = SPEED.guest * CROWD.run;   // their ground, where they stand, the clips' frame (width, feet, scale), and how far a loop of the walk goes
// ---- the timeline: clip, frame, seconds ("stroll" is the walk, by how far it's gone) ----
const PLAY = [["eat", 14, 0.06], ["eat", 13, 0.06],
  ["eat", 13, 0.26], ["eat", 14, 0.14], ["eat", 15, 0.12], ["walk", 0, 0.56], ["stroll", 0, 1.3], ["walk", 0, 0.24],
  ["eat", 1, 0.1], ["eat", 2, 0.1], ["eat", 3, 0.34], ["eat", 4, 0.06], ["eat", 5, 0.2], ["eat", 6, 0.1], ["eat", 7, 0.1], ["eat", 14, 0.1],
  ["eat", 15, 0.09], ["walk", 0, 0.09], ["eat", 15, 0.09], ["walk", 0, 0.09], ["eat", 15, 0.09], ["walk", 0, 0.09],
  ["attack", 1, 0.09], ["attack", 2, 0.08], ["attack", 3, 0.16], ["attack", 1, 0.17], ["attack", 3, 0.15], ["attack", 1, 0.17], ["attack", 4, 0.15], ["attack", 1, 0.5], ["attack", 3, 0.13], ["attack", 1, 0.12],
  ["walk", 0, 0.55], ["attack", 1, 0.32], ["walk", 0, 0.6]];
const LIST = PLAY.map(([c, n], i) => c + n + (PLAY[i - 1] || [])[0]), when = i => PLAY.slice(0, i).reduce((n, p) => n + p[2], 0);
const find = (key, from = 0) => LIST.findIndex((k, i) => i >= from && k.startsWith(key));
const HIT_AT = 2, STROLL = find("stroll"), BITE = find("eat5"), SHAKE = find("eat15", BITE), UP = find("attack1"), GAPE = find("attack3"), LAST = PLAY.length - 1;
const HIT = when(HIT_AT), OFF = HIT + 0.12, WALKS = when(STROLL), THERE = when(STROLL + 1), CHOMP = when(BITE), LIFTS = when(SHAKE), TOSS = when(UP), CATCH = when(GAPE), GONE = when(LAST - 2), BURP = when(LAST - 1);
export const buttLasts = when(PLAY.length), buttBites = CHOMP, LUNGE = 1.2, SKID = 0.8, buttSteps = [[0, HIT, LUNGE], [OFF, OFF + 0.3, SKID, true], [WALKS, THERE, STRIDE / TILE]];
const at = t => { let i = 0; for (; i < PLAY.length - 1 && t >= PLAY[i][2] - 1e-9; i++) t -= PLAY[i][2]; return [i, t]; };
// Over backwards, once round, onto their back, and a bounce: seconds, how far, how high, and which way up they come down (clockwise).
const HOPS = [[0.44, 38, 16, Math.PI * 2.5], [0.18, 11, 4, Math.PI * 2.5], [0.2, 6, 0, Math.PI * 2.5]], DOWN = HOPS.reduce((n, h) => n + h[0], OFF);
function flight(t) {
  let from = OFF, x = STANDS, ang = 0.4;
  for (const [d, far, high, turn] of HOPS) {
    const u = Math.min(1, (t - from) / d); if (u < 1) return [x + far * u, 4 * high * u * (1 - u), ang + (turn - ang) * u];
    from += d; x += far; ang = turn;
  }
  return [x, 0, ang];
}
const middle = ang => 5 + 10 * Math.abs(Math.cos(ang)), ease = u => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;
// Where the feet are held in each frame of the meal, from the animal's own feet.
const MOUTH = { eat5: [46, -4], eat6: [46, -4], eat7: [48, -8], eat14: [51, -14], eat15: [52, -25], walk0: [52, -26], attack1: [44, -30], attack2: [41, -29], attack3: [38, -32], attack4: [38, -32] };
// How far they've gone down after each time it opens wide, and how far their feet are past the front of the mouth.
const DEEP = [6, 13, 23, 40];

// ---- pictures made once: the open mouth without its inside, so they go in between the jaws, and a person without shoes ----
const jaws = new Map(), barefoot = new WeakMap();
function mouthless(name, n, f) {
  if (jaws.has(name + n)) return jaws.get(name + n);
  const [, , w, h] = f.src, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(f.im, ...f.src, 0, 0, w, h);
  const pic = q.getImageData(0, 0, w, h), px = pic.data, dark = i => px[i + 3] > 127 && px[i] < 95 && px[i] > px[i + 1] * 1.8, todo = [[232 - f.off[0], 36 - f.off[1]]];
  while (todo.length) { const [x, y] = todo.pop(), i = (y * w + x) * 4; if (x < 0 || y < 0 || x >= w || y >= h || !dark(i)) continue; px[i + 3] = 0; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  q.putImageData(pic, 0, 0); jaws.set(name + n, c); return c;
}
const SOCK = 0xffe4ecf0, TOES = 0xff241c1a;   // ABGR
function socks(cell) {
  if (!barefoot.has(cell)) barefoot.set(cell, cell.map((c, i) => { const y = Math.floor(i / PEOPLE.w); return c >>> 24 < 128 || y < 32 ? c : y > 34 ? 0 : y === 34 ? TOES : (c & 0xff) < 32 ? c : SOCK; }));
  return barefoot.get(cell);
}

export const SHOE = ["ooo.....", "oioo....", "obbbooo.", "obbbblbo", "owwwwwwo"], LEATHER = { o: "#1c1512", i: "#0c0908", b: "#7a4a2c", l: "#a86c42", w: "#e8e0cc" };   // one shoe, empty

export const buttReady = name => clipFrame(name, "attack", 0, false, FRAME[0]);
// The scene t seconds in: the same things drawSnatch takes, and how far the animal has come since the scene began (tiles).
export function drawButt(ctx, name, t, im, people, posed, row, fx, fy, z, east, gone) {
  const cell = cellOf(people, row), [i, into] = at(t), [clip, n] = PLAY[i], since = t - HIT, X = (gone - LUNGE) * TILE;   // X: how far the animal is from where it hits them
  const pic = clip === "stroll" ? ["walk", Math.floor((X - SKID * TILE) / STRIDE * 16 + 1e-6) % 16] : [clip, n], [, ax, ay, k] = FRAME, f = clipFrame(name, ...pic, false, FRAME[0]);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(fx, fy); ctx.scale(east ? z : -z, z); ctx.translate(-Math.round(X * z) / z, 0);
  if (since >= 0 && since < 0.2) ctx.translate(0, Math.round(3 * (1 - since / 0.2)) * (Math.floor(since / 0.04) % 2 ? -1 : 1));
  const leap = t < HIT ? 2 : 0;
  const place = (im, src, off) => ctx.drawImage(im, ...src, X + (off[0] - ax) * k, (off[1] - ay) * k - leap, src[2] * k, src[3] * k);
  const animal = () => { if (f) place(f.im, f.src, f.off); }, front = () => { if (!f) return; if (clip === "attack" && n > 1) place(mouthless(name, n, f), [0, 0, f.src[2], f.src[3]], f.off); else animal(); };
  const shoes = () => {   // still standing where they were
    const hop = since < 0.3 ? Math.round(3 * Math.sin(Math.PI * since / 0.3)) : 0; ctx.globalAlpha = Math.min(1, Math.max(0, (buttLasts - t) / 0.5)); oval(ctx, STANDS + 1, G, 9);
    for (const x of [STANDS - 8, STANDS + 1]) SHOE.forEach((line, v) => [...line].forEach((c, u) => { if (c !== ".") { ctx.fillStyle = LEATHER[c]; ctx.fillRect(x + u, G - 5 + v - hop, 1, 1); } }));
    ctx.globalAlpha = 1;
  };
  const puff = (from, x, y, dx, dy, r, d = 0.4, color = "#decea4") => { const u = (t - from) / d; if (u >= 0 && u < 1) disc(ctx, x + dx * (1 - (1 - u) ** 2), y + dy * u, r * (1 - u), color); };
  if (t < OFF) {
    animal();
    if (since < 0) {   // still running
      const x = STANDS + since * 2 * FLEES * TILE; oval(ctx, x, G - 1, 7); ctx.drawImage(people, (since < -0.06 ? 2 : 3) * PEOPLE.w, row * PEOPLE.h, PEOPLE.w, PEOPLE.h, Math.round(x) - 12, G - 33, PEOPLE.w, PEOPLE.h);
    } else {   // folded over its head for a moment
      shoes(); burst(ctx, STANDS - 4, G - 16, 18, "#face48"); burst(ctx, STANDS - 4, G - 16, 12, "#fffad2");
      ctx.save(); ctx.translate(STANDS + 4, G - 16); ctx.scale(0.72, 1.08); flail(ctx, socks(cell), 0, 0, 0.4, 0.2, 0.9); ctx.restore();
    }
    ctx.restore(); return;
  }
  const doll = socks(cell);
  if (t < CHOMP) {
    animal(); shoes();
    let [x, up, ang] = flight(t), kick = t < DOWN ? 1 : 0;
    // Head up: is it gone? It isn't. Back down, and very still.
    const a = t - WALKS - 0.35, peek = a > 0 && a < 0.85 ? Math.min(1, a / 0.25, (0.85 - a) / 0.09) : 0; if (peek) { ang -= 0.62 * peek; }
    oval(ctx, x, G - 1, t < DOWN && up > 3 ? 7 : 13);
    flail(ctx, doll, Math.round(x - 2 * peek), G - middle(ang) - up + (peek ? 3 * peek : 0), ang, t, kick);
    for (let j = 0; j < 6; j++) puff(OFF + HOPS[0][0], STANDS + 38 + (j % 2 ? 8 : -8), G - 2, (j % 2 ? 1 : -1) * (6 + 3 * j), -2 - 2 * (j % 3), 4, 0.45, j % 3 ? "#decea4" : "#c6b488");
    for (let j = 0; j < 8; j++) puff(OFF + j * 0.035, X + (j % 2 ? 16 : -8), G - 2, 10 + 2 * j, -5 - j % 3 * 2, 4.4, 0.45, j % 2 ? "#c6b488" : "#decea4");   // it skids
    if (t > DOWN - 0.1 && t < WALKS + 0.3) stars(ctx, x + 13, G - 14, t);
  } else if (t < GONE) {   // by the feet, a good shake, head back, and down in three
    const key = clip + n, [mx, my] = MOUTH[key] || MOUTH.attack1, s = t - LIFTS; let ang, deep = DEEP[0], wild = 0.9;
    if (t < LIFTS) { const u = ease(Math.min(1, Math.max(0, (t - CHOMP - 0.2) / (LIFTS - CHOMP - 0.2)))); ang = mix(Math.PI / 2, 2.3, u); wild = 0.5 + 0.4 * u; }
    else if (t < TOSS) ang = 2.3 + 0.65 * Math.sin(s * 17);
    else if (t < CATCH) ang = mix(2.3, 1.35, ease((t - TOSS) / (CATCH - TOSS)));
    else { const opens = PLAY.slice(GAPE, i + 1).filter(([c, m]) => c === "attack" && m > 2).length; deep = DEEP[Math.min(3, opens - 1)]; ang = clip === "attack" && n > 1 ? 1.35 : 1.6 + 0.08 * Math.sin(t * 30); }
    const out = 14 - deep, dx = Math.sin(ang), dy = -Math.cos(ang), wide = clip === "attack" && n > 1, x = X + mx + dx * out, y = my + dy * out;
    shoes(); if (t > LIFTS) oval(ctx, x, G - 1, 7); if (wide) animal();
    if (deep < 40) {   // only what's out past the back of the mouth
      ctx.save(); ctx.beginPath(); const c = X + mx - (wide ? 3 : 0) * dx, e = my - (wide ? 3 : 0) * dy;
      ctx.moveTo(c - dy * 60, e + dx * 60); ctx.lineTo(c - dy * 60 + dx * 90, e + dx * 60 + dy * 90); ctx.lineTo(c + dy * 60 + dx * 90, e - dx * 60 + dy * 90); ctx.lineTo(c + dy * 60, e - dx * 60); ctx.closePath(); ctx.clip();
      flail(ctx, doll, x, y, ang, t * 1.5, wild, 0.12); ctx.restore();   // their legs are held
    }
    front();
  } else {   // a burp
    animal(); shoes();
    for (let j = 0; j < 4; j++) puff(BURP + 0.04 + j * 0.05, X + 48, -28, 10 + 5 * j, -5 - 3 * j, 4 - 0.5 * j, 0.6, j % 2 ? "#dcd4be" : "#f4efe0");
  }
  ctx.restore();
}
