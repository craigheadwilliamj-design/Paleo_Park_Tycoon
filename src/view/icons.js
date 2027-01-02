// Pictures for the UI as HTML: icons from art/ui/icons.png (tools/sprites/icons.py), and animals and people cut from the
// game's own sheets. Sizes are CSS px; whole multiples of the art keep it crisp.
import { SPECIES, BUILDINGS, TRAITS, ANIMAL_TRAITS } from "../sim/data.js";
import { staffRow, STAFF_SHEET, guestLook, GUEST_ROWS, KID_SHORT } from "./display.js";
import { artUrl } from "./art.js";
import { spriteOf, isPlaceholder, placeholderSvg } from "./placeholder.js";

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtMoney = n => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
export const fmtTemp = (f, unit) => `${unit === "C" ? Math.round((f - 32) / 1.8) : f}°${unit}`;   // f: whole °F

// The sheet's cells, left to right.
export const ICONS = "ask check lock dna ticket drone path coin star guest sun meat drop ball heart happy meh bell hammer flask move crate dozer fence paw leaf info gear plus minus alert health moon pencil toilet seat bag sad rain snow fog storm fish broom".split(" ");
export const ico = (name, px = 24, cls = "") => `<i class="ic ${cls}" style="width:${px}px;height:${px}px;background-size:${ICONS.length * px}px ${px}px;background-position:-${ICONS.indexOf(name) * px}px 0"></i>`;
// The arrows on the grid pad, a letter a pixel: a straight one turned to point dx, dy, and a bent one for turning (left, or its mirror).
const pixels = (rows, turn) => `<svg width="${rows[0].length * 3}" height="${rows.length * 3}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true" style="display:block;transform:${turn}"><path fill="currentColor" d="${rows.flatMap((r, y) => [...r].map((c, x) => (c === "X" ? `M${x} ${y}h1v1h-1z` : ""))).join("")}"/></svg>`;
export const arrow = (dx, dy) => pixels(["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", "...XX...", "...XX...", "...XX...", "...XX..."], `rotate(${dx ? dx * 90 : dy > 0 ? 180 : 0}deg)`);
export const bend = dir => pixels(["..X......", ".XX......", "XXXXXX...", "XXXXXXX..", ".XX..XXX.", "..X...XX.", ".....XXX.", ".XXXXXX..", ".XXXXX..."], `scaleX(${-dir})`);
// The picture for each kind of food, and for what a species eats.
export const FOOD_ICON = { greens: "leaf", meat: "meat", fish: "fish" };
export const foodIcon = sp => FOOD_ICON[SPECIES[sp].foodType];

// Five little pictures, as many lit as the share (0 to 1) fills: never none lit while something is left.
export const pips = (icon, share, px = 24) => {
  const on = Math.min(5, Math.ceil(Math.max(0, share) * 5 - 0.05));
  return `<span class="pips" role="img" aria-label="${Math.round(Math.max(0, Math.min(1, share)) * 100)}%">${[0, 1, 2, 3, 4].map(k => ico(icon, px, k < on ? "" : "off")).join("")}</span>`;
};

// A species standing side-on, fitted into w x h in whole pixels where it can. k: never bigger than this many px a map pixel;
// exact: just that big, to stand beside something else. step: 0.5 lets it stop at half sizes too, so one just short of double isn't left tiny.
export function animalPic(sp, w, h, k = 2, exact = false, step = 1) {
  const s = spriteOf(sp), [FW, FH] = Array.isArray(s.frame) ? s.frame : [s.frame, s.frame], [l, t, r, b] = s.box.east;
  const bw = r - l, bh = b - t, fit = Math.min(w / bw, h / bh, k * (s.scale || 1)), z = fit > 1 && !exact ? Math.floor(fit / step) * step : fit;
  return `<svg class="pic" width="${Math.round(bw * z)}" height="${Math.round(bh * z)}" viewBox="${l} ${t} ${bw} ${bh}" aria-hidden="true">${isPlaceholder(sp) ? placeholderSvg(sp) : `<image href="${artUrl(`art/animals/${s.name}-stand-east.png`)}" width="${FW}" height="${FH}"/>`}</svg>`;
}

// A species as its genome fills in: a shadow, colored from the feet up as far as the genome (0 to 100) goes.
export const genomePic = (sp, w, h, g, k = 2, step = 1, pic = animalPic(sp, w, h, k, false, step)) => g >= 100 ? pic
  : `<span class="genome"><span class="shade">${pic}</span>${g > 0 ? `<span class="known" style="clip-path:inset(${100 - g}% 0 0 0)">${pic}</span>` : ""}</span>`;

// The same for a plant, shrunk to stand in a w x h box.
export function plantPic(id, w, h, g) {
  const img = `<img src="${artUrl(BUILDINGS[id].sprite)}" alt="" style="display:block;width:${w}px;height:${h}px;object-fit:contain;object-position:bottom">`;
  return g >= 100 ? img : `<span class="genome"><span class="shade">${img}</span>${g > 0 ? `<span class="known" style="clip-path:inset(${100 - g}% 0 0 0)">${img}</span>` : ""}</span>`;
}

// Staff, front on, from art/people/staff.png (24 x 36 cells, 27 across): the whole person, or head and shoulders. who: a member of
// staff or an applicant ({role, look}).
const staffCut = (who, k, [x, y, w, h]) => `<svg class="pic" width="${w * k}" height="${h * k}" viewBox="${9 * 24 + x} ${staffRow(who.role, who.look) * 36 + y} ${w} ${h}" aria-hidden="true"><image href="art/people/staff.png" width="${STAFF_SHEET[0]}" height="${STAFF_SHEET[1]}"/></svg>`;
export const person = (who, k = 2) => staffCut(who, k, [2, 0, 20, 36]);
// A guest, front on, from art/people/guests.png (same cells): whole, or head and shoulders.
const guestCut = ({ id, kid }, k, [x, y, w, h]) => `<svg class="pic" width="${w * k}" height="${h * k}" viewBox="${9 * 24 + x} ${guestLook(id, kid) * 36 + y} ${w} ${h}" aria-hidden="true"><image href="art/people/guests.png" width="648" height="${GUEST_ROWS * 36}"/></svg>`;
// who: a guest or a review of theirs ({ id, kid }).
export const guestPic = (who, k = 3) => guestCut(who, k, [2, 0, 20, 36]);
export const guestMug = who => guestCut(who, 2, [1, 1 + KID_SHORT[who.kid || 0], 22, 28]);
export const face = who => staffCut(who, 3, [4, 4, 16, 16]);
export const starRow = (n, px = 20) => `<span class="stars" role="img" aria-label="${Math.round(n * 2) / 2} of 5 stars">${[1, 2, 3, 4, 5].map(i => { const has = Math.round(n * 2) / 2 - i + 1; return has >= 1 ? ico("star", px) : has <= 0 ? ico("star", px, "off") : `<span class="half" style="width:${px}px;height:${px}px">${ico("star", px, "off")}${ico("star", px)}</span>`; }).join("")}</span>`;
const traitLines = list => list.map(([i, n]) => `<span class="what">${ico(i, 24)}<span>${esc(n)}</span></span>`).join("");
// A person's favorite animal and traits, a line each, and an animal's traits.
export const animalTraits = a => traitLines(a.traits.map(t => [ANIMAL_TRAITS[t].icon, ANIMAL_TRAITS[t].name]));
export const traitRows = p => traitLines([...(p.loves ? [["paw", `Loves ${SPECIES[p.loves].name}`]] : []), ...p.traits.map(t => [TRAITS[t].icon, TRAITS[t].name])]);
