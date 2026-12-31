// What animals leave behind, and the shovel a keeper scoops it with (sim/dung.js). Small pictures made in code, like the litter (carry.js).
const PILES = [
  [["..o..", ".odo.", "odmdo", ".ooo."], [".oo...", "odmoo.", ".oodmo", "...oo."]],
  [["...oo...", "..olmo..", ".odmdoo.", "odlmmddo", "oddmdddo", ".oooooo."], ["....oo...", "...olmo..", ".oodmddo.", "olmmdoddo", "oddddmddo", ".ooooooo."]],
  [[".....oo.....", "....olmo....", "...odmmdo...", "..oodddooo..", ".olmmmddddo.", ".oddmdddddo.", "olmmddmmdddo", "oddddddddddo", ".oooooooooo."],
    ["....ooo......", "...olmdo.....", "...odddooo...", "..olmmmdddo..", ".oodddddddoo.", "olmmmddmmdddo", "odddmddddmddo", "odddddddddddo", ".ooooooooooo."]],
];
const COLORS = { o: "#3a2616", d: "#6b4526", m: "#855a33", l: "#a87a4a" };
const paint = (q, rows, x, y, z) => rows.forEach((r, v) => [...r].forEach((c, u) => { if (c !== ".") { q.fillStyle = COLORS[c]; q.fillRect(x + u * z, y + v * z, z, z); } }));

// A pile with its foot at x, y, and the flies about it.
export function drawDung(q, p, x, y, z, t) {
  const rows = PILES[p.size][p.look % 2], w = rows[0].length, h = rows.length;
  paint(q, rows, x - (w >> 1) * z, y - h * z, z);
  q.fillStyle = "#1c1a18";
  for (let k = 0; k <= p.size; k++) {
    const a = t * (2.3 + k * 0.7) + p.at * 1.7 + k * 2.1, u = Math.round(Math.cos(a) * (w / 2 + 1) + Math.sin(a * 2.7) * 2), v = Math.round(-h - 2 + Math.sin(a * 1.6) * 3);
    q.fillRect(x + u * z, y + v * z, z, z);
  }
}

// The shovel in the hands of a keeper standing at x, y: down into it, up, and over the shoulder.
export function drawShovel(q, m, x, y, z, t) {
  const k = (t * 0.9 + m.id * 0.37) % 1, side = m.fx < 0 ? -1 : 1, lift = k < 0.35 ? 0 : k < 0.6 ? (k - 0.35) / 0.25 : k < 0.8 ? 1 : (1 - k) / 0.2;
  const hx = 3, hy = -11, bx = 11 - 3 * lift, by = -1 - 15 * lift, n = 14, dot = (u, v, w, h, c) => { q.fillStyle = c; q.fillRect(x + (side > 0 ? u : -u - w) * z, y + v * z, w * z, h * z); };
  for (let i = 0; i <= n; i++) dot(Math.round(hx + (bx - hx) * i / n), Math.round(hy + (by - hy) * i / n), 2, 2, "#3a2616");
  for (let i = 0; i <= n; i++) dot(Math.round(hx + (bx - hx) * i / n), Math.round(hy + (by - hy) * i / n), 1, 1, "#d8a860");
  const X = Math.round(bx), Y = Math.round(by);
  dot(X - 1, Y - 1, 7, 4, "#2b2f36"); dot(X, Y, 5, 2, "#aeb8c2"); dot(X, Y, 5, 1, "#dfe6ec");
  if (k > 0.3 && k < 0.7) { dot(X, Y - 3, 5, 3, COLORS.o); dot(X + 1, Y - 3, 3, 2, COLORS.m); }
  if (k >= 0.7 && k < 0.95) { const f = (k - 0.7) / 0.25; dot(Math.round(X - 20 * f), Math.round(Y - 4 - 34 * f * (1 - f) + 14 * f * f), 3, 3, COLORS.d); }   // over the shoulder
}
