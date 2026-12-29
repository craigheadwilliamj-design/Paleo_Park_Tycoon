// Placeholders for the attractions with `block` (data.js), until their pictures exist. All still; px, py is the footprint's top left.
export function drawAttraction(ctx, def, px, py, z) {
  const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(px + x * z, py + y * z, w * z, h * z); };
  const W = def.w * 16, H = def.h * 16;
  if (def.block === "play") {
    box("#a8874e", 2, 6, W - 4, H - 8); box(def.color, 4, 8, W - 8, H - 12);
    box("#8a5a3a", 14, 12, 3, 26); box("#8a5a3a", 28, 12, 3, 26); box("#c8452f", 12, 10, 21, 4); for (let k = 0; k < 14; k++) box("#e8b83c", 31 + k, 18 + k, 4, 8);   // slide
    box("#5b6b76", 54, 8, 36, 3); for (const x of [54, 88]) box("#5b6b76", x, 8, 2, 30); for (const x of [62, 76]) { box("#2f3a40", x, 11, 1, 18); box("#2f3a40", x + 7, 11, 1, 18); box("#3f7fc4", x - 1, 29, 10, 3); }   // swings
    box("#8a8f96", 34, 52, 2, 14); box("#3f9a5c", 16, 50, 38, 4); box("#2f7444", 16, 54, 38, 2);   // seesaw
    box("#8a6238", 62, 52, 26, 20); box("#e6cf8c", 64, 54, 22, 16); box("#d8402f", 70, 60, 5, 5);   // sandpit
  }
}
