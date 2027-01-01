// Pictures out of the sheets in art/sheets/ (tools/sprites/sheets.py packs them, sheets.js says where each sits). The rest of the view goes on
// asking for a picture by the path of its original ("art/plants/oak.png"). The shared sheets are loaded before anything here is handed out;
// an animal's own sheet loads the first time one of its clips is wanted.
import { CUTS, CLIPS } from "./sheets.js";

const sheets = new Map(), cuts = new Map(), urls = new Map(), mirrored = new Map();
function sheet(name) {   // null until it's loaded
  let im = sheets.get(name);
  if (!im) { im = new Image(); im.src = `art/sheets/${name}.png`; sheets.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}
const arrives = name => new Promise(done => { if (sheet(name)) return done(); const im = sheets.get(name); im.onload = im.onerror = done; });
if (typeof Image !== "undefined") await Promise.all([...new Set(Object.values(CUTS).map(c => c[0]))].map(arrives));

// A canvas that passes for the picture at that path: null if its sheet didn't load, undefined for one that isn't in a sheet.
export function cut(path) {
  const at = CUTS[path]; if (!at) return undefined;
  if (!cuts.has(path)) {
    const [name, x, y, w, h] = at, im = sheet(name); if (!im) return null;
    const c = document.createElement("canvas"); c.width = c.naturalWidth = w; c.height = c.naturalHeight = h; c.src = new URL(path, document.baseURI).href;
    c.getContext("2d").drawImage(im, x, y, w, h, 0, 0, w, h); cuts.set(path, c);
  }
  return cuts.get(path);
}
// The same for the boards' HTML: an address an <img> can show.
export function artUrl(path) {
  if (!urls.has(path)) {
    const c = cut(path); if (!c) return path;
    const bytes = atob(c.toDataURL().split(",")[1]);
    urls.set(path, URL.createObjectURL(new Blob([Uint8Array.from(bytes, b => b.charCodeAt(0))], { type: "image/png" })));
  }
  return urls.get(path);
}

// Every w px wide frame of a picture mirrored where it is: an animal facing west is its east picture (strips.py draws only that one).
export function flipFrames(im, w) {
  const c = document.createElement("canvas"), W = c.width = c.naturalWidth = im.naturalWidth, h = c.height = c.naturalHeight = im.naturalHeight, q = c.getContext("2d");
  q.scale(-1, 1); for (let x = 0; x < W; x += w) q.drawImage(im, x, 0, w, h, -x - w, 0, w, h);
  return c;
}
// One frame of an animal's clip: { im, src: [x, y, w, h] in im, off: [x, y] of that in the whole frame, which is W px wide }.
// null while its sheet loads, or if it has no such clip.
export function clipFrame(name, clip, n, west, W) {
  const at = CLIPS[name]?.[clip], im = at && sheet(name); if (!im) return null;
  const [l, t, w, h] = CLIPS[name].box, row = at[2] ? Math.floor(n / at[2]) : 0, src = [at[0] + (n - row * (at[2] || 0)) * w, at[1] + row * h, w, h];
  if (!west) return { im, src, off: [l, t] };
  if (!mirrored.has(name)) mirrored.set(name, flipFrames(im, w));
  return { im: mirrored.get(name), src, off: [W - l - w, t] };
}
