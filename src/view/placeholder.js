// Stand-ins for species with no art yet: a plain labelled block, as long as the species' body and `tall` times that high (data.js).
// spriteOf hands out a species' own sprite, or one of these in the same format, so whatever draws animals never has to ask which it got.
import { SPECIES } from "../sim/data.js";
import { TILE } from "./display.js";

const INK = "#1c1512", PRE = "~", made = new Map(), blocks = new Map();
const tone = (hex, f) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");

export const isPlaceholder = sp => !SPECIES[sp].sprite;
export function spriteOf(sp) {
  const s = SPECIES[sp]; if (s.sprite) return s.sprite;
  if (!made.has(sp)) {
    const w = s.body[0] * TILE - 2, h = Math.max(8, Math.round(w * (s.tall || 0.42)));
    made.set(sp, { name: PRE + sp, frame: [w, h], frames: 1, anchor: [w / 2, h - 1], cycle: 1, box: { east: [0, 0, w, h], west: [0, 0, w, h] } });
  }
  return made.get(sp);
}
// The block's parts as [color, x, y, w, h], facing east: an outline, its color, a lit back, and an eye at the front.
function parts(sp) {
  const [w, h] = spriteOf(sp).frame, c = SPECIES[sp].color, e = Math.max(1, Math.round(h * 0.12));
  return [[INK, 0, 0, w, h], [c, 1, 1, w - 2, h - 2], [tone(c, 1.3), 1, 1, w - 2, Math.max(1, Math.round(h * 0.15))], ["#ffffff", w - 3 - 2 * e, Math.round(h * 0.28), 2 * e, 2 * e], [INK, w - 3 - e, Math.round(h * 0.28), e, 2 * e]];
}
const PATH = /^art\/animals\/~(\w+)-(\w+)-(east|west)\.png$/;
// The picture behind a placeholder's path: a canvas for its standing frame, null for any other strip, undefined for a path that isn't a placeholder's.
export function placeholderImg(path) {
  if (!path.startsWith("art/animals/" + PRE)) return undefined;
  const [, sp, strip, side] = PATH.exec(path) || []; if (strip !== "stand") return null;
  if (!blocks.has(path)) {
    const [w, h] = spriteOf(sp).frame, c = document.createElement("canvas"), q = c.getContext("2d");
    c.width = c.naturalWidth = w; c.height = c.naturalHeight = h;
    for (const [col, x, y, pw, ph] of parts(sp)) { q.fillStyle = col; q.fillRect(side === "east" ? x : w - x - pw, y, pw, ph); }
    blocks.set(path, c);
  }
  return blocks.get(path);
}
// Its name over the block on the map, at a size that can be read at any zoom. x: its middle, y: its top, on screen.
export function drawLabel(ctx, sp, x, y, z) {
  const size = 15 * Math.max(1, Math.round(z / 2));   // whole multiples keep the font crisp
  ctx.save(); ctx.font = `${size}px "Jersey 15", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.lineJoin = "round";
  ctx.lineWidth = size / 4; ctx.strokeStyle = INK; ctx.strokeText(SPECIES[sp].name, x, y - 2); ctx.fillStyle = "#fff6e4"; ctx.fillText(SPECIES[sp].name, x, y - 2);
  ctx.restore();
}
// The same block for the boards, as the inside of an svg. It says NO ART and never the name, which a card may still be keeping quiet.
export function placeholderSvg(sp) {
  const [w, h] = spriteOf(sp).frame, size = Math.min(h * 0.5, w * 0.24);
  return parts(sp).map(([c, x, y, pw, ph]) => `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${c}"/>`).join("")
    + `<text x="${w * 0.42}" y="${h * 0.6}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" fill="#fff6e4" stroke="${INK}" stroke-width="${size * 0.14}" paint-order="stroke" font-family="'Jersey 15', monospace">NO ART</text>`;
}
