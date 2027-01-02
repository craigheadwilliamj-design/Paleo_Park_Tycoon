// Draws the world onto a canvas. Reads the sim, never writes to it.
// Approved sprites replace placeholders as artwork becomes available.
import { byId } from "../sim/byid.js";
import { isOpen } from "../sim/day.js";
import { TILE, displayPx, personPx, staffRow, noStaffArt, guestLook, KID_SHORT } from "./display.js";
import { spriteOf, isPlaceholder, placeholderImg, drawLabel } from "./placeholder.js";
import { groundCanvas, drawWater, drawFloor, drawDecor, sketchPath } from "./ground.js";
import { hash, placedDecor } from "../sim/decor.js";
import { S_PATH, S_STAFF, S_FENCE, S_BUILDING, W_NONE, W_DEEP, F_GATE, F_CHUTE, DAY_MIN, GUESTS, SHORE } from "../sim/config.js";
import { FENCES, BUILDINGS, DECOR, SPECIES, FOOD_TYPES, BIOMES } from "../sim/data.js";
import { drawGear } from "./playground.js";
import { bldTiles, posed, fenceId, setFence, bldSize, frontTiles } from "../sim/grid.js";
import { condition } from "../sim/exhibits.js";
import { tileOf, kickTime } from "../sim/movers.js";
import { filterWall, mirrored } from "../sim/water.js";
import { lightNow, lampsOf, drawLamp, drawLight } from "./light.js";
import { drawPile, pileBox, drawCloud, cloudIs, closed, glimpses, reach, drawCrumbs, drawBubbles, drawPuddle, drawDrips, drawBurst, BURST } from "./effects.js";
import { drawSnatch, snatchSheet } from "./snatch.js";
import { drawChomp, chompReady, chompStart } from "./chomp.js";
import { drawThrash, thrashReady, thrashStart, thrashSpit, drawAirTank } from "./thrash.js";
import { drawCrunch, crunchReady, crunchStart } from "./crunch.js";
import { drawRoll, rollReady, rollStart } from "./roll.js";
import { drawFish, fishReady } from "./fish.js";
import { drawHook, hookReady, hookStart } from "./hook.js";
import { drawSlam, SLAM } from "./slam.js";
import { drawSwat, swatReady } from "./swat.js";
import { drawButt, buttReady } from "./butt.js";
import { drawPounce, pounceReady } from "./pounce.js";
import { drawPlow, plowReady } from "./plow.js";
import { drawThresh, threshReady } from "./thresh.js";
import { drawDrag, dragReady } from "./drag.js";
import { drawStrike, strikeReady } from "./strike.js";
import { cut, clipFrame, flipFrames } from "./art.js";
import { drawShadows, strength, castAnimal, castPerson, castBox, castBall } from "./shadows.js";
import { ballAt, drawBall, drawAfloat } from "./ball.js";
import { drawRide } from "./rides.js";
import { drawDung, drawShovel } from "./dung.js";
import { drawSweep, drawMop, drawBag, drawFull, drawGrime } from "./mess.js";
import { LITTER } from "../sim/config.js";
import { parked, drawDrone, drawDroneShadow } from "./drone.js";
import { mudAt, inMud, mudDepth, shaking, drawInMud, muddied, drawSpray, drawMudLife } from "./mud.js";
import { seaPens, fillTanks, drawPiece, driftOf, glowSheet, glowPiece, glowGlass, coversTank, tanksShown } from "./sea.js";
import { isUnder } from "../sim/shore.js";
import { settle, sunkOf, swimming, drawSwimmer, drawSunk, logOf, logTick, logDown, drawLog, drawClimber } from "./swim.js";
import { thaw } from "../sim/weather.js";
import { indoors, hidden as inDen, doorway, doorLine } from "../sim/dens.js";
import { reachOf } from "../sim/climate.js";
import { boardPens, mapTiles } from "../sim/signs.js";
import { effect } from "../sim/science.js";
import { drawWarmth, drawBulb, drawMist, spinAt } from "./climate.js";
import { hasUmbrella, eating } from "../sim/shops.js";
import { momentOf, tossOf } from "./moments.js";
import { spotOf } from "../sim/seats.js";
import { UMBRELLAS, BALLOONS, HATS, drawHat, drawHeld, drawSpill, drawLitter, drawFlash, drawTears, signOf, fossil, FINDS, drawHole, drawSand } from "./carry.js";
import { weatherAt, drawAir, drawSplashes, drawSnow, brollyUp, snowOn, SNOWS_ON } from "./weather.js";

// Shade a #rrggbb color: k > 0 lightens, k < 0 darkens (keeps the hue, like a ramp step).
const shades = new Map();
export function shade(hex, k) {
  const key = hex + k;
  if (shades.has(key)) return shades.get(key);
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  const out = "#" + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, "0")).join("");
  shades.set(key, out);
  return out;
}
export function draw(ctx, world, cam, ui) {
  const { state, derived } = world, g = state.grid, z = cam.zoom, T = TILE * z;
  tickAnim(state);
  const sky = weatherAt(state); snowLies = sky.cover;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#26301f"; ctx.fillRect(0, 0, W, H);
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(g.w, Math.ceil((cam.x + W / z) / TILE) + 1), y1 = Math.min(g.h, Math.ceil((cam.y + H / z) / TILE) + 1);
  const sx = x => Math.round((x * TILE - cam.x) * z), sy = y => Math.round((y * TILE - cam.y) * z);
  // What can show in the view, in tiles: the picture of whatever stands at x, y reaches at most `side` tiles either way and `up` above its feet.
  const vx0 = cam.x / TILE, vy0 = cam.y / TILE, vx1 = vx0 + W / z / TILE, vy1 = vy0 + H / z / TILE;
  const shows = (x, y, side, up) => x > vx0 - side && x < vx1 + side && y > vy0 - 1 && y < vy1 + up;
  const personShows = m => m.sit || m.stage === "desk" ? shows(m.x, m.y, 12, 14) : shows(m.x, m.y, m.carry ? 9 : 3, m.carry ? 9 : 5);   // one in a seat or on a ride is drawn there, not where they stand
  const animalShows = a => shows(a.x, a.y, 18, 18);
  // Buildings: some pictures are a good deal bigger than what they stand on. Toys in the pens go on whether or not anyone's looking.
  const bldShows = b => { const def = BUILDINGS[b.type]; if (def.inside && !def.plant) return true; const [w, h] = bldSize(def, b.rot); return b.x < vx1 + 14 && b.x + w > vx0 - 14 && b.y < vy1 + 27 && b.y + h > vy0 - 2; };
  const biomeOf = i => { const id = derived.exOf[i]; const e = id && state.exhibits.find(e => e.id === id); return e ? e.biome : null; };

  // Ground, water and paths, already painted (ground.js): just the part in view.
  ctx.drawImage(groundCanvas(world), x0 * TILE, y0 * TILE, (x1 - x0) * TILE, (y1 - y0) * TILE, sx(x0), sy(y0), (x1 - x0) * T, (y1 - y0) * T);
  drawWater(ctx, world, animT, { x: cam.x, y: cam.y, w: W / z, h: H / z }, X => Math.round((X - cam.x) * z), Y => Math.round((Y - cam.y) * z), z);
  drawSnow(ctx, world, cam, sky.cover);
  for (const p of state.trash) if (p.x > x0 - 1 && p.x < x1 + 1 && p.y > y0 - 1 && p.y < y1 + 1) drawLitter(ctx, p.k, Math.round((p.x * TILE - cam.x) * z), Math.round((p.y * TILE - cam.y) * z), z);
  for (const p of state.dung) if (p.x > x0 - 1 && p.x < x1 + 1 && p.y > y0 - 1 && p.y < y1 + 1) drawDung(ctx, p, Math.round((p.x * TILE - cam.x) * z), Math.round((p.y * TILE - cam.y) * z), z, animT);
  for (const p of state.spills) drawSpill(ctx, p.kind, Math.round((p.x * TILE - cam.x) * z), Math.round((p.y * TILE - cam.y) * z), z, Math.min(1, (state.day * DAY_MIN + state.clock - p.at) / GUESTS.melts));
  drawSplashes(ctx, world, cam, sky, animT);

  toys.clear(); swims.clear();   // who's at something that shows on them (clip, rubs, crumbs)
  for (const a of state.animals) if (a.act === "play" && a.toy && !a.path.length) { const b = byId(state.buildings, a.toy); if (b && ["clip", "rubs", "bubbles"].some(k => BUILDINGS[b.type][k])) { toys.set(a, b); if (g.water[tileOf(g, a)] !== W_NONE) swims.add(a); } }
  const hidden = a => inDen(a) || a.act === "scrap" && state.scraps.some(c => closed(c) && (c.a === a.id || c.b === a.id));   // in a shelter, or inside a cloud of dust
  for (const a of state.animals) if (SPECIES[a.sp].snatch && (a.escaped || a.ex && state.staff.some(m => derived.exOf[tileOf(g, m)] === a.ex))) sceneOf(a.sp)[0]();   // ready before it's needed
  const eaten = m => !!m.caught && state.scraps.some(c => (closed(c) || c.stage === "snatch") && c.who === m.id), eating = a => a.act === "snatch" && state.scraps.find(c => c.stage === "snatch" && c.a === a.id);
  // Whoever swims in a sea pen is drawn inside its water (sea.js), not on top of it.
  const seas = new Map(seaPens(world).map(p => [p.id, p]));
  const under = a => seas.has(derived.exOf[tileOf(g, a)]) && !a.crated && !a.carried && g.water[tileOf(g, a)] !== W_NONE;
  // The water stops a little short of a beach: what stands on the bottom right beside one is drawn that much further in, tiles.
  const dry = (x, y) => g.struct[y * g.w + x] !== S_FENCE && g.water[y * g.w + x] === W_NONE, offShore = (b, def) => [dry(b.x - 1, b.y) ? 0.5 : dry(b.x + def.w, b.y) ? -0.5 : 0, dry(b.x, b.y + def.h) ? -0.5 : 0];
  const sunk = b => (BUILDINGS[b.type].bubbles || BUILDINGS[b.type].water === "sea" || BUILDINGS[b.type].feeds) && seas.has(derived.exOf[b.y * g.w + b.x]);
  const lost = p => seas.has(derived.exOf[tileOf(g, p)]) && g.water[tileOf(g, p)] !== W_NONE;   // a pile on the bottom of one
  settleDivers(state, under, animT);
  for (const a of state.animals) if (!a.crated && !a.carried && !under(a)) settle(g, a, animT, a.path.length > 0, isUnder(state, a), inMud(world, a), !!logOf(world, a), mudDepth(world, a));
  for (const b of state.buildings) if (BUILDINGS[b.type].floats) logTick(world, b, animT);
  const reaches = b => { ctx.fillStyle = BUILDINGS[b.type].climate === "cold" ? "#ff9a3c40" : "#7fd0f540"; for (const i of reachOf(state, derived, b)) ctx.fillRect(sx(i % g.w), sy((i / g.w) | 0), T, T); };   // what a lamp or fan takes care of
  const reads = b => {   // the exhibits a board teaches, or the path a map is read from
    ctx.fillStyle = "#ffd75e55"; const tiles = BUILDINGS[b.type].sign === "map" ? mapTiles(state, b) : boardPens(state, derived, b).flatMap(id => derived.ex.get(id).tiles);
    for (const i of tiles) ctx.fillRect(sx(i % g.w), sy((i / g.w) | 0), T, T);
  };
  const movingId = ui.ghost && ui.ghost.id, lit = lightNow(state, sky).lit, dark = strength(lit, sky);
  const balls = new Map();   // the balls, wherever they've rolled to by now
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type]; if (!def.rolls || b.id === movingId) continue;
    const im = rawImg(def.sprite), plain = rawImg(def.plain), wet = g.water[b.y * g.w + b.x] !== W_NONE;
    if (im && plain) balls.set(b, { ...ballAt(world, b, animT, im, plain, wet), wet, im, path: def.sprite });
  }
  drawShadows(ctx, world, cam, rawImg, dark, movingId, q => {
    const at = m => [Math.round((m.x * TILE - cam.x) * z), Math.round((m.y * TILE - cam.y) * z)];
    const near = m => m.x > x0 - 9 && m.x < x1 + 9 && m.y > y0 - 9 && m.y < y1 + 9;
    for (const b of state.buildings) if ((BUILDINGS[b.type].half && !BUILDINGS[b.type].water || BUILDINGS[b.type].smashed) && b.id !== movingId && near(b)) { const path = iceLook(b), im = path && rawImg(path); if (im) { const [x, y] = at(b); castBall(q, path, im, x + Math.round((BUILDINGS[b.type].w * TILE - im.naturalWidth) / 2) * z, y + T - im.naturalHeight * z, z); } }
    for (const o of balls.values()) if (!o.wet && near(o)) castBall(q, o.path, o.im, ...at(o), z);
    for (const p of state.piles) if (near(p) && !lost(p)) castBox(q, ...at(p), ...pileBox(p), z);
    for (const a of state.animals) if (!a.carried && near(a) && !hidden(a) && !under(a) && !logOf(world, a)) { if (a.crated) { const [w, h] = CRATE.sizes[crateSize(SPECIES[a.sp])], [fx, fy] = at(a); castBox(q, fx, fy + T * 0.25, w, h, z); } else if (indoors(a)) throughDoor(q, state, a, sx, sy, z, false, m => shadeAnimal(q, m, Math.round((m.x * TILE - cam.x) * z), at(a)[1], z, false)); else shadeAnimal(q, a, ...at(a), z, swimming(a)); }
    for (const all of [state.staff, state.guests]) for (const p of all) if (personShows(p) && !eaten(p) && !divers.has(p) && !(p.role && climbs(g, tileOf(g, p)))) { const o = (p.sit || p.stage === "desk") && spotOf(state, p); if (o && o.pit === undefined && o.spot === undefined && (!o.ride || o.deck)) continue; castPerson(q, ...at(o || p), z, p.kid); if (p.carry && p.carry.crate) castHaul(q, p, SPECIES[byId(state.animals, p.carry.crate).sp], ...at(p), z); }
  });

  for (const b of state.buildings) if (BUILDINGS[b.type].drone && !parked(b)) drawDroneShadow(ctx, b, cam, z);
  const running = state.buildings.filter(b => b.on && BUILDINGS[b.type].climate && b.id !== movingId), further = effect(state, "climateReach");
  for (const b of running) { const def = BUILDINGS[b.type]; if (def.bulb) drawWarmth(ctx, b, sx(b.x + def.w / 2), sy(b.y + 0.5), z, animT, def.reach + further, lit); }
  for (const b of [ui.ghost, byId(state.buildings, ui.selectedBld)]) if (b && b.type) { if (BUILDINGS[b.type].climate) reaches(b); else if (BUILDINGS[b.type].sign) reads(b); }

  // Fences with a sprite wait for the walkers' pass below, so an animal behind one is hidden by it. The rest are
  // placeholders: a top and a short front face, both tinted by condition. Gates and chutes are marked.
  const isFence = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.struct[y * g.w + x] === S_FENCE;
  const fallen = (x, y) => condition(g.cond[y * g.w + x]) === "damaged" && !(g.flags[y * g.w + x] & F_GATE) && !isFence(x, y - 1) && !isFence(x, y + 1);
  // What lies on a tile that isn't fence, for a sea wall beside it to hold up: the pen's water or ground (drawFloor), or null outside pens.
  const floorAt = (x, y) => {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h || isFence(x, y)) return null;
    const i = y * g.w + x, biome = biomeOf(i);
    return biome && { biome, level: g.water[i] === W_NONE ? 0 : g.water[i] === W_DEEP ? 2 : 1 };
  };
  const walls = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * g.w + x;
    if (g.struct[i] !== S_FENCE) continue;
    const f = FENCES[fenceId(g, i)], c = condition(g.cond[i]), px = sx(x), py = sy(y);
    const art = f.power && !state.power.on ? f.spriteOff : f.sprite;
    if (art && spriteImg(art)) {
      // A gate sorts from its tile's back edge, so staff passing through stay in front of it.
      walls.push({ k: "f", m: { x, y: y + (g.flags[i] & F_GATE ? 0.3 : 0.6) }, ty: y, art, c });
      continue;
    }
    let col = f.color;
    if (c === "worn") col = shade(col, -0.18); else if (c === "damaged") col = shade(col, -0.4);
    if (f.power && !state.power.on) col = shade(col, -0.3);
    const front = Math.round(T * 0.35);
    ctx.fillStyle = shade(col, 0.12); ctx.fillRect(px, py - front, T, T);                 // top
    ctx.fillStyle = shade(col, -0.28); ctx.fillRect(px, py + T - front, T, front);         // front face
    if (f.power) { ctx.fillStyle = shade(col, -0.45); for (let k = 0; k < 3; k++) ctx.fillRect(px, py - front + (k + 1) * (T / 4), T, z); }
    if (g.flags[i] & F_GATE) { ctx.fillStyle = "#e9e1c8"; ctx.fillRect(px + T * 0.25, py - front + T * 0.25, T * 0.5, T * 0.5); }
    if (g.flags[i] & F_CHUTE) { ctx.fillStyle = "#3b2a1a"; ctx.fillRect(px + T * 0.3, py - front + T * 0.35, T * 0.4, T * 0.3); }
  }

  // The tile grid, on the ground while a build tool is out.
  if (ui.grid) {
    const l = sx(Math.max(0, x0)), r = sx(Math.min(g.w, x1 + 1)), t = sy(Math.max(0, y0)), b = sy(Math.min(g.h, y1 + 1)), line = Math.max(1, Math.round(z / 4));
    ctx.fillStyle = "#ffffff2e";
    for (let x = Math.max(0, x0); x <= Math.min(g.w, x1 + 1); x++) ctx.fillRect(sx(x), t, line, b - t);
    for (let y = Math.max(0, y0); y <= Math.min(g.h, y1 + 1); y++) ctx.fillRect(l, sy(y), r - l, line);
  }

  // Where each ordered move is headed: a faint crate outline.
  for (const j of state.jobs) if (j.kind === "haul") {
    const px = sx(j.tile % g.w), py = sy((j.tile / g.w) | 0);
    ctx.strokeStyle = "#f2d39a99"; ctx.lineWidth = Math.max(1, z / 2); ctx.setLineDash([2 * z, 2 * z]);
    ctx.strokeRect(px + T * 0.15, py + T * 0.15, T * 0.7, T * 0.7); ctx.setLineDash([]);
  }

  // Fences, buildings, walkers and crates, sorted by their feet so nearer ones draw on top. A carried crate rides on
  // its keeper. A building sorts from its back edge: guests on a bench or at a counter stay in front of it.
  // The building being moved draws only as the ghost.
  const weeds = [], stands = [];   // water plants (clutter with its own sprite), a little past the view because they're bigger than a tile
  for (let y = y0; y < Math.min(g.h, y1 + 4); y++) for (let x = Math.max(0, x0 - 2); x < Math.min(g.w, x1 + 2); x++) {
    const own = placedDecor(g, y * g.w + x), d = own && DECOR[own.type];
    if (!d || !d.sprites) continue;
    if (d.water === "sea" && seas.has(derived.exOf[y * g.w + x])) { const im = rawImg(d.shallow && !seas.get(derived.exOf[y * g.w + x]).deep ? d.shallow : d.sprites[own.look % d.sprites.length]); if (im) weeds.push({ x, y, ex: derived.exOf[y * g.w + x], im, flip: own.look >= d.sprites.length, sways: d.sways || 0 }); continue; }   // in the tank, among the animals
    if (d.flat) drawStand(ctx, own.type, own.look, sx(x), sy(y), T, z); else stands.push({ k: "d", m: { x, y: y + 0.9 }, b: standAt(x, y), own });
  }
  for (const b of state.buildings) {   // rocks on the bottom of a tank go in the same way
    const def = BUILDINGS[b.type], im = def.plant && b.id !== movingId && sunk(b) && rawImg(def.sprite); if (!im) continue;
    const [u, v] = offShore(b, def); weeds.push({ x: b.x + u, y: b.y + def.h - 1 + v, w: def.w, ex: derived.exOf[b.y * g.w + b.x], im, flip: !!(b.rot & 1), sways: 0, gaps: def.gap && bldTiles(g, b.x, b.y, def, b.rot, true) });
  }
  for (const c of state.scraps) if (c.leap && c.stage === "strike") { const a = byId(state.animals, c.a), m = state.staff.find(m => m.id === c.who); if (a && m) { const [u, v] = driftOf(m), [x, y] = driftOf(a); apart.set(c, [m.x * TILE + u - a.x * TILE - x, m.y * TILE + v - a.y * TILE - y]); } }
  const water = fillTanks(ctx, world, cam, animT, {
    plants: id => weeds.filter(w => w.ex === id),
    rain: (q, p) => drawSplashes(q, world, cam, sky, animT, p),
    swimmers: id => state.animals.filter(a => derived.exOf[tileOf(g, a)] === id && under(a) && !hidden(a)).map(a => ({ a, box: simBox(a), clear: clearFor(state, a), off: offBottom(a) }))
      .concat([...divers].filter(([m]) => derived.exOf[tileOf(g, m)] === id && !eaten(m)).map(([m, d]) => ({ a: m, box: diverBox(m).map((v, k) => v + d.push[k % 2]), diver: true, ...d }))),
    low: (q, id, sink) => { for (const b of state.buildings) if (sunk(b) && !BUILDINGS[b.type].plant && b.id !== movingId && derived.exOf[b.y * g.w + b.x] === id) { if (!BUILDINGS[b.type].bubbles) { const def = BUILDINGS[b.type], f = feederFrame(state, derived, b), [u, v] = offShore(b, def); sink(b.x + def.w / 2 + u, b.y + def.h + v, 40, (o, x, y) => drawBuilding(o, def, x - def.w * T / 2, y - def.h * T, T, z, b.rot, f), 0.6); continue; } q.globalAlpha = 0.62; drawBuilding(q, BUILDINGS[b.type], sx(b.x), sy(b.y), T, z, b.rot); q.globalAlpha = 1; }
      for (const p of state.piles) if (lost(p) && derived.exOf[tileOf(g, p)] === id) sink(p.x, p.y, 40, (o, x, y) => { castBox(o, x, y, ...pileBox(p), z); o.globalCompositeOperation = "destination-out"; o.globalAlpha = 1 - dark; o.fillRect(0, 0, 80 * z, 80 * z); o.globalCompositeOperation = "source-over"; o.globalAlpha = 1; drawPile(o, spriteImg, p, x, y, z); }); },
    shade: (q, a, x, y) => { if (a.sp) shadeAnimal(q, a, x, y, z, true); else { q.fillStyle = "#06263f"; const w = a.fx && !busy(a) ? 13 : 7; for (const [d, v] of [[4, -3], [1, -2], [0, -1], [0, 0], [1, 1], [4, 2]]) q.fillRect(x - (w - d) * z, y + v * z, 2 * (w - d) * z, z); } }, body: (q, a, x, y) => a.sp ? eating(a) && drawChomping(q, state, eating(a), a, x, y, z) || drawAnimal(q, a, x, y, z, false, true) : swimDiver(q, a, x, y, z, animT), selected: ui.selected,
    loose: (q, id) => { for (const c of state.scraps) if (c.leap && SPECIES[c.sp]?.snatch.after) drawSpat(q, world, c, id, cam); },
  });
  const blds = state.buildings.filter(bldShows);
  const walkers = [
    ...water,
    ...lampsOf(world).filter(l => l.x >= x0 - 1 && l.x <= x1 && l.y >= y0 && l.y < y1 + 3).map(l => ({ k: "l", m: { x: l.x, y: l.y + 0.8 }, b: l })),
    ...walls, ...stands, ...blds.filter(b => BUILDINGS[b.type].den && b.id !== movingId).map(b => ({ k: "ramp", sort: -1, m: b, b })), ...blds.filter(b => b.id !== movingId && !sunk(b)).map(b => BUILDINGS[b.type].plant ? { k: "p", sort: BUILDINGS[b.type].flat ? -1 : undefined, m: { x: b.x, y: b.y + (BUILDINGS[b.type].back || bldSize(BUILDINGS[b.type], b.rot)[1] - 0.1) }, b } : { k: "b", m: balls.get(b) || b, b, sort: endOn(b) ? b.y + BUILDINGS[b.type].w / 2 - 0.6 : undefined }),
    // What stands in front of whoever's in it (front, data.js) goes down again after them.
    ...blds.filter(b => b.id !== movingId && posed(BUILDINGS[b.type], b.rot).front).map(b => { const { h, frontAt } = posed(BUILDINGS[b.type], b.rot); return { k: "p", m: { x: b.x, y: b.y + (frontAt ? frontAt / TILE : h - 0.1) }, b, front: true }; }),
    ...state.piles.filter(p => !lost(p)).map(p => ({ k: "m", m: { x: p.x, y: p.y - 0.2 }, b: p })), ...state.scraps.filter(c => cloudIs(c) > 0).map(c => ({ k: "z", m: { x: c.x, y: c.y + 0.4 }, b: c })),
    ...state.animals.filter(a => !a.carried && animalShows(a) && !hidden(a) && !under(a)).map(a => ({ k: a.crated ? "c" : "a", m: a, sort: indoors(a) ? a.y + 0.45 : undefined })), ...state.staff.filter(s => personShows(s) && !eaten(s) && !divers.has(s)).map(s => ({ k: "s", m: s, sort: climbs(g, tileOf(g, s)) ? Math.floor(s.y) + 0.95 : undefined })), ...drops.map(d => ({ k: "j", m: { x: d.x / TILE, y: d.row }, b: d })), ...state.guests.filter(m => personShows(m) && !eaten(m)).map(gst => { const seat = spotOf(state, gst); return { k: "g", m: gst, seat, sort: seat ? seat.z : gst.gate ? behindArch(state, gst.y) : gst.y }; }).filter(p => !(p.seat && (p.seat.gone || p.seat.deck))),
  ].sort((p, q) => (p.sort ?? p.m.y) - (q.sort ?? q.m.y));
  const put = (ctx, { k, m, ty, art, c, b, own, front, r, seat }) => {
    if (k === "w") { drawPiece(ctx, r, cam); return; }
    if (k === "l") { drawLamp(ctx, b, sx(b.x), sy(b.y), z, lit); return; }
    if (k === "d") {
      const def = standDef(own.type, own.look), wade = DECOR[own.type].water === "edge" && wading(world, b, def, def.flip);
      ctx.globalAlpha = plantFade(state, ui, b, def); if (wade) drawPlant(ctx, def, sx(b.x), sy(b.y), T, z, 0, wade); else drawStand(ctx, own.type, own.look, sx(b.x), sy(b.y), T, z); ctx.globalAlpha = 1; return;
    }
    if (k === "ramp") { drawRamp(ctx, posed(BUILDINGS[b.type], b.rot), sx(b.x), sy(b.y), T, z, doorway(b) < 0 ? 1 : 0); return; }
    if (k === "p" && front) { ctx.globalAlpha = fades.get(b) ?? 1; drawPlant(ctx, { ...BUILDINGS[b.type], sprite: posed(BUILDINGS[b.type], b.rot).front, low: BUILDINGS[b.type].natural ? 2 : BUILDINGS[b.type].low }, sx(b.x), sy(b.y), T, z, BUILDINGS[b.type].plant || b.rot === 3 ? b.rot : 0); ctx.globalAlpha = 1; return; }
    if (k === "p" && BUILDINGS[b.type].flat) { drawPlant(ctx, BUILDINGS[b.type], sx(b.x), sy(b.y), T, z, b.rot); if (BUILDINGS[b.type].mud) drawMudLife(ctx, b, sx(b.x), sy(b.y), z, animT); return; }
    if (k === "p" && BUILDINGS[b.type].floats && spriteImg(BUILDINGS[b.type].sprite)) {
      const def = BUILDINGS[b.type], im = spriteImg(def.sprite); ctx.save(); drawLog(ctx, world, b, im, Math.round(sx(b.x) + (def.w * TILE - (im.naturalWidth || im.width)) / 2 * z), sy(b.y + def.h) + (def.low - 2 - (im.naturalHeight || im.height)) * z, z, animT); ctx.restore(); return;
    }
    if (k === "p") {
      const wade = BUILDINGS[b.type].water === "edge" && wading(world, b, BUILDINGS[b.type], b.rot & 1);
      ctx.globalAlpha = plantFade(state, ui, b); if (wade) drawPlant(ctx, BUILDINGS[b.type], sx(b.x), sy(b.y), T, z, 0, wade); else if (BUILDINGS[b.type].den) drawPlant(ctx, posed(BUILDINGS[b.type], b.rot), sx(b.x), sy(b.y), T, z, doorway(b) < 0 ? 1 : 0); else drawPlant(ctx, BUILDINGS[b.type], sx(b.x), sy(b.y), T, z, b.rot); ctx.globalAlpha = 1; return;
    }
    if (k === "b" && balls.has(b)) { drawBall(ctx, m, b.id, sx(m.x), sy(m.y), z, animT, m.wet); return; }
    if (k === "b" && BUILDINGS[m.type].hung && spriteImg(BUILDINGS[m.type].hung.parts)) { ctx.globalAlpha = plantFade(state, ui, b, endOn(b) ? { ...BUILDINGS[b.type], sprite: BUILDINGS[b.type].spriteSide, w: 1, h: BUILDINGS[b.type].w } : undefined); drawHung(ctx, b, sx(b.x), sy(b.y), T, z); ctx.globalAlpha = 1; return; }
    if (k === "b" && BUILDINGS[m.type].smashed) { drawSmash(ctx, b, sx(b.x), sy(b.y), T, z); return; }
    if (k === "b" && BUILDINGS[m.type].half) { drawIce(ctx, b, sx(b.x), sy(b.y), T, z, state); return; }
    if (k === "b" && BUILDINGS[m.type].cleans) { flips.set(m, drawFilter(ctx, BUILDINGS[m.type], sx(m.x), sy(m.y), z, filterWall(state, derived, m), clogShown(m), m.rot)); return; }
    if (k === "b" && BUILDINGS[m.type].feeds && BUILDINGS[m.type].water) {   // standing on the bottom of a pond
      const def = BUILDINGS[m.type], f = feederFrame(state, derived, m);
      drawSunk(ctx, world, m.y * g.w + m.x, sx(m.x + def.w / 2), sy(m.y + def.h), def.w * TILE + 8, def.high + 4, z, animT, (q, x, y) => drawBuilding(q, def, x - def.w * T / 2, y - def.h * T, T, z, m.rot, f)); return;
    }
    if (k === "b" && BUILDINGS[m.type].ride) {   // with everyone who's on it
      const on = state.guests.filter(p => p.stage === "desk" && p.shop === m.id).map(p => ({ m: p, at: spotOf(state, p) })).filter(p => p.at && p.at.deck);
      if (drawRide(ctx, m, sx(m.x), sy(m.y), z, animT, on, spriteImg, (key, im) => snowLies ? snowOn(key, im, snowLies) : im, isOpen(state) || !!m.ride.on, (p, x, y, look) => {
        const has = carried(state, p.m, sky); Object.assign(has, p.at.on ? { up: null, balloon: null, does: null, sit: true, grip: !!look[0] } : { walk: p.at.walk });
        drawPerson(ctx, p.m, x, y, z, "guests", guestLook(p.m.id, p.m.kid), look, has, animT);
      })) return;
    }
    if (k === "b") { if (BUILDINGS[m.type].windows) drawWindows(ctx, BUILDINGS[m.type], sx(m.x), sy(m.y), z); if (BUILDINGS[m.type].vendor && isOpen(state)) drawVendor(ctx, m, sx(m.x), sy(m.y), z, animT); if (BUILDINGS[m.type].bubbles) ctx.globalAlpha = 0.62; if (BUILDINGS[m.type].tall) ctx.globalAlpha = plantFade(state, ui, b); drawBuilding(ctx, BUILDINGS[m.type], sx(m.x), sy(m.y), T, z, m.rot, BUILDINGS[m.type].frames ? feederFrame(state, derived, m) : m.on && BUILDINGS[m.type].spin ? 1 + spinAt(m, BUILDINGS[m.type].spin.n, animT) : m.on === false ? -1 : 0, BUILDINGS[m.type].hangs ? (m.left || 0) / BUILDINGS[m.type].hangs.n : 1); if (BUILDINGS[m.type].gear) carries.set(m, drawGear(ctx, posed(BUILDINGS[m.type], m.rot), m, sx(m.x), sy(m.y), z, animT, m.desks.map(id => { const who = id && byId(state.guests, id), at = who && spotOf(state, who); return !!at && at.plays === "sit"; })));
      if (BUILDINGS[m.type].lookout) {   // whoever has gone up, behind the near rail
        const def = BUILDINGS[m.type], im = spriteImg(def.sprite), front = spriteImg(def.lookout.front);
        if (im && front) {
          const X = sx(m.x) + Math.floor((def.w * TILE - im.naturalWidth) / 2) * z, Y = sy(m.y) + (def.h * TILE - im.naturalHeight) * z;
          m.desks.forEach((id, k) => { const who = id && byId(state.guests, id), up = who && spotOf(state, who); if (up && up.gone) { const [x, y, look] = def.lookout.at[k], has = carried(state, who, sky); if (has) has.walk = undefined; drawPerson(ctx, who, X + x * z, Y + y * z, z, "guests", guestLook(who.id, who.kid), look, has, animT); } });
          ctx.save(); if (m.rot === 3) { ctx.translate(2 * X + im.naturalWidth * z, 0); ctx.scale(-1, 1); } ctx.drawImage(front, X, Y, im.naturalWidth * z, im.naturalHeight * z); ctx.restore();   // mirrored with its picture
        }
      }
      if (BUILDINGS[m.type].drone && parked(b) && b.id !== movingId) drawDrone(ctx, b, cam, z, animT);
      if (BUILDINGS[m.type].bulb && m.on && b.id !== movingId) drawBulb(ctx, m, sx(m.x + 1), sy(m.y + 1), z, animT, BUILDINGS[m.type].bulb);
      if (BUILDINGS[m.type].holds) drawFull(ctx, m, sx(m.x), sy(m.y), z, animT);
      if (BUILDINGS[m.type].soils) drawGrime(ctx, m, sx(m.x), sy(m.y), z, animT);
      if (BUILDINGS[m.type].loop) drawLoop(ctx, posed(BUILDINGS[m.type], m.rot), sx(m.x), sy(m.y), z, animT + m.id, m.rot === 3); ctx.globalAlpha = 1; return; }
    if (k === "f" && FENCES[fenceId(g, ty * g.w + m.x)].tank) { drawTank(ctx, g, sx(m.x), sy(ty), T, z, m.x, ty, c, isFence, floorAt); return; }
    if (k === "f") { drawFence(ctx, spriteImg(art), sx(m.x), sy(ty), T, z, m.x, ty, c, isFence, g.flags[ty * g.w + m.x], fallen); return; }
    if (k === "m") { drawPile(ctx, spriteImg, b, (b.x * TILE - cam.x) * z, (b.y * TILE - cam.y) * z, z); return; }
    if (k === "a" && eating(m) && drawEating(ctx, state, eating(m), m, Math.round((m.x * TILE - cam.x) * z), Math.round((m.y * TILE - cam.y) * z), z)) return;
    if (k === "j") { drawDrop(ctx, b, cam, z, animT); return; }
    if (k === "z") { drawScrap(ctx, state, b, Math.round((b.x * TILE - cam.x) * z), Math.round((b.y * TILE - cam.y) * z), z, g.water[tileOf(g, b)] !== W_NONE, (seas.get(derived.exOf[tileOf(g, b)]) || {}).water); return; }
    const raft = k === "a" && logOf(world, m), fx = Math.round((m.x * TILE - cam.x) * z), fy = Math.round((m.y * TILE - cam.y) * z) + (raft ? logDown(raft, animT) * z : 0);
    if (k === "a" && derived.slabs.has(tileOf(g, m))) { ctx.save(); if (raft) { const def = BUILDINGS[raft.type]; ctx.beginPath(); ctx.rect(sx(raft.x + 0.4), sy(raft.y) + 16 * z, (def.w - 0.8) * T, def.h * T - 16 * z); ctx.clip(); } ctx.globalAlpha = dark * (1 - 0.85 * inMud(world, m)); shadeAnimal(ctx, m, fx, fy, z, false); ctx.restore(); }   // the rock it's up on covered the first one
    if (k === "a" && indoors(m)) { throughDoor(ctx, state, m, sx, sy, z, true, m2 => drawAnimal(ctx, m2, Math.round((m2.x * TILE - cam.x) * z), fy, z, ui.selected === m, false)); return; }
    if (k === "a" && sunkOf(m)) {
      if (g.water[tileOf(g, m)] === W_NONE && mudAt(world, m)) drawInMud(ctx, world, m, fx, fy, cam, animT, sunkOf(m), (q, x, y) => drawAnimal(q, m, x, y, z, false, false));
      else if (raft) drawClimber(ctx, m, fx, fy, z, sy(raft.y + BUILDINGS[raft.type].h), (q, x, y) => drawAnimal(q, m, x, y, z, false, false));
      else drawSwimmer(ctx, world, m, fx, fy, cam, animT, m.path.length > 0, (q, x, y) => drawAnimal(q, m, x, y, z, false, swimming(m)));
      if (ui.selected === m) { const [l, t, r, b] = bodyBox(m); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.strokeRect(Math.round((l - cam.x) * z) - 2, Math.round((t - cam.y) * z) - 2, (r - l) * z + 4, (b - t) * z + 4); }
    } else if (k === "a") drawAnimal(ctx, m, fx, fy, z, ui.selected === m, false);
    if (k === "a" && shaking(m)) { const sp = spriteOf(m.sp), c = sp.scale || 1, b = sp.box.east; drawSpray(ctx, m.id, fx, fy, z, animT, (b[2] - b[0]) * c / 2, (sp.anchor[1] - b[1]) * c); }
    if (k === "a") return;
    if (k === "c") {
      const [w, h] = drawCrate(ctx, SPECIES[m.sp], fx, fy + T * 0.25, z);
      if (ui.selected === m) { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1, z / 2); ctx.strokeRect(fx - w / 2 - z, fy + T * 0.25 - h - z, w + 2 * z, h + 2 * z); }
    }
    else if (m.carry && m.carry.crate) drawHaul(ctx, m, SPECIES[byId(state.animals, m.carry.crate).sp], fx, fy, z);
    else if (k === "s" && m.role === "janitor") drawJanitor(ctx, state, m, fx, fy, z);
    else if (k === "s") { drawStaff(ctx, g, m, fx, fy, z); if (m.stage === "work" && state.jobs.some(j => j.id === m.job && j.kind === "scoop")) drawShovel(ctx, m, fx, fy, z, animT); }
    else {
      const has = carried(state, m, sky), toss = tossOf(state, m);
      if (seat && has) has.sit = seat.up > 0.6;
      if (seat && seat.pit !== undefined) digging(has, seat, m);
      if (seat && seat.spot !== undefined) has.walk = seat.walk;
      if (seat && seat.spot !== undefined && (seat.plays || kidIn(state, m))) Object.assign(has, { up: null, balloon: null, does: null }, seat.plays === "dig" ? { dig: true, hole: 0.5 } : seat.plays ? { sit: true, grip: seat.plays === "sit" } : null);
      const down = seat && seat.plays === "sit" ? (carries.get(kidIn(state, m)) || [])[seat.spot] || [0, 0] : [0, 0];
      drawPerson(ctx, m, seat ? Math.round((seat.x * TILE - cam.x) * z) + down[0] * z : fx, seat ? Math.round((seat.y * TILE - cam.y) * z) + down[1] * z : fy, z, "guests", guestLook(m.id, m.kid), seat ? seat.look : watchDir(state, derived, m), has, animT);
      if (seat && (seat.plays === "slide" || seat.hid)) {   // the side of the slide, or all of it, goes over them
        const b = kidIn(state, m), { w, h, gear } = posed(BUILDINGS[b.type], b.rot), over = seat.hid ? gear.hide : gear.chute, im = over && spriteImg(over);
        if (im) { ctx.save(); ctx.translate(sx(b.x), sy(b.y + h) - im.naturalHeight * z); if (b.rot === 3) { ctx.translate(w * T, 0); ctx.scale(-1, 1); } ctx.drawImage(im, 0, 0, im.naturalWidth * z, im.naturalHeight * z); ctx.restore(); }
      }
      if (toss) drawLitter(ctx, m.rub === "thirst" ? 1 : m.id % 2 * 2, Math.round((toss.x * TILE - cam.x) * z), Math.round((toss.y * TILE - cam.y) * z), z);
    }
  };
  // After dark the tanks are lit from inside. What of that light can be seen is kept on a sheet of its own (glow): each piece of water adds its share, and whatever stands in front takes its shape out again.
  const glow = lit > 0 && water.length ? glowSheet(ctx) : null, tanks = glow && tanksShown(world, cam, W, H);
  for (const it of walkers) {
    put(ctx, it);
    if (!glow) continue;
    if (it.k === "w") glowPiece(glow, it, cam);
    else if (coversTank(tanks, it.m, it.k === "p" || it.k === "d" ? 9 : 3, it.k === "g" || it.k === "f" || it.k === "l" ? 1.5 : 4)) {
      glow.save(); glow.globalCompositeOperation = "destination-out"; put(glow, it); glow.restore();
      if (it.k === "f") glowGlass(glow, world, it.m.x, it.ty, sx(it.m.x), sy(it.ty), z, q => drawTank(q, g, 0, 56, TILE, 1, it.m.x, it.ty, it.c, isFence, () => null));
    }
  }
  for (const b of state.buildings) { const s = smashes.get(b), age = s ? animT - s.at : 9; if (age < BURST && b.id !== movingId) drawBurst(ctx, BUILDINGS[b.type].bursts, b.id, sx(b.x + BUILDINGS[b.type].w / 2), sy(b.y + BUILDINGS[b.type].h) - 11 * z, z, age, 10); }
  // Bubbles, over whoever's in them.
  for (const b of state.buildings) { const def = BUILDINGS[b.type]; if (def.bubbles && b.id !== movingId) drawBubbles(ctx, b.id, sx(b.x + def.w / 2), sy(b.y + def.h) - def.bubbles.up * z, z, animT, [...toys.values()].includes(b)); }
  for (const b of running) { const def = BUILDINGS[b.type]; if (def.hub) drawMist(ctx, b, sx(b.x + def.w / 2), sy(b.y + 1), z, animT, def.hub, def.reach + further); }
  // Bits flying out of what they're rooting in, from the spot in it nearest each one's nose.
  for (const [a, b] of toys) {
    const def = BUILDINGS[b.type], sp = spriteOf(a.sp); if (!def.crumbs) continue;
    const [bw, bh] = bldSize(def, b.rot), [l, , r] = sp.box[(a.face || 1) > 0 ? "east" : "west"], nose = a.x + (((a.face || 1) > 0 ? r : l) - sp.anchor[0]) * (sp.scale || 1) / TILE;
    const { up = 12, mid } = def.toss || {}, in_ = mid ? bw / 2 - 0.6 : Math.min(0.7, bw / 2), low = endOn(b) ? b.y + bh - def.hung.back / TILE : Math.min(b.y + bh, Math.max(b.y + 1.7, a.y));   // low: beside it, when it runs away from us
    drawCrumbs(ctx, def.smashed && !(b.left > 0) ? def.bursts : def.crumbs, a.id, sx(Math.max(b.x + in_, Math.min(b.x + bw - in_, nose))), sy(low) - up * z, z, animT);
  }

  // Cleaning drones out at work, over everyone's heads.
  for (const b of state.buildings) if (BUILDINGS[b.type].drone && !parked(b)) drawDrone(ctx, b, cam, z, animT);

  drawAir(ctx, cam, sky, animT);
  drawLight(ctx, world, cam, animT, ticking, glow && glow.canvas);   // before the marks, so they stay bright at night

  // The names of those with no art yet, over everything so water and walls don't hide them.
  for (const a of state.animals) if (isPlaceholder(a.sp) && !indoors(a) && !a.crated && !a.carried && a.act !== "scrap") { const b = bodyBox(a); drawLabel(ctx, SPECIES[a.sp].name, Math.round(((b[0] + b[2]) / 2 - cam.x) * z), Math.round((b[1] - cam.y) * z), z); }
  for (const m of state.staff) if (noStaffArt(m.role) && !m.caught) drawLabel(ctx, m.role[0].toUpperCase() + m.role.slice(1), sx(m.x), sy(m.y) - personPx() * z, z);

  // Tool preview and hover.
  if (ui.preview && ui.sketch && ui.sketch.tiles === ui.preview) drawSketch(ctx, world, ui.sketch, cam, T, z, floorAt);
  else if (ui.preview) for (const [x, y] of ui.preview) { ctx.fillStyle = ui.previewOk === "warn" ? "#ffb02e66" : ui.previewOk ? "#ffffff55" : "#ff404055"; ctx.fillRect(sx(x), sy(y), T, T); }
  // Placement ghost: the footprint tinted (white fits, red doesn't) under a see-through copy of the building.
  const boxed = ui.ghost && ui.ghost.crate !== undefined && byId(state.animals, ui.ghost.crate);
  if (boxed) {   // moving an animal: a see-through crate on the tile
    const gh = ui.ghost, px = sx(gh.x), py = sy(gh.y);
    ctx.fillStyle = gh.ok ? "#ffffff40" : "#ff404066"; ctx.fillRect(px, py, T, T);
    ctx.save(); ctx.globalAlpha = 0.6; drawCrate(ctx, SPECIES[boxed.sp], px + T / 2, py + T * 0.75, z); ctx.restore();
    ctx.strokeStyle = gh.ok ? "#ffffffcc" : "#ff4040"; ctx.lineWidth = Math.max(1, z / 2); ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
  } else if (ui.ghost && ui.ghost.decor) {   // clutter
    const gh = ui.ghost, px = sx(gh.x), py = sy(gh.y);
    ctx.fillStyle = gh.ok ? "#ffffff40" : "#ff404066"; ctx.fillRect(px, py, T, T);
    ctx.save(); ctx.globalAlpha = 0.7; (DECOR[gh.decor].sprites ? drawStand(ctx, gh.decor, gh.look, px, py, T, z, DECOR[gh.decor].shallow && !seas.get(derived.exOf[gh.y * g.w + gh.x])?.deep) : drawDecor(ctx, gh.decor, gh.look, px, py, z)); ctx.restore();
    ctx.strokeStyle = gh.ok ? "#ffffffcc" : "#ff4040"; ctx.lineWidth = Math.max(1, z / 2); ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
  } else if (ui.ghost && ui.ghost.type) {
    const gh = ui.ghost, def = BUILDINGS[gh.type], px = sx(gh.x), py = sy(gh.y), [bw, bh] = bldSize(def, gh.rot);
    if (!def.anySide) { ctx.fillStyle = "#ffd76a55"; for (const i of frontTiles(g, gh.x, gh.y, def, gh.rot)) ctx.fillRect(sx(i % g.w), sy((i / g.w) | 0), T, T); }   // where it's used from
    ctx.fillStyle = gh.ok ? "#ffffff40" : "#ff404066"; ctx.fillRect(px, py, bw * T, bh * T);
    ctx.save(); ctx.globalAlpha = 0.55; if (def.vendor && isOpen(state)) drawVendor(ctx, { ...gh, id: gh.id || state.nextId }, px, py, z, animT);   // whoever will mind it, so they don't vanish while it's in hand
    if (def.cleans) drawFilter(ctx, def, px, py, z, filterWall(state, derived, gh), 0, gh.rot); else drawBuilding(ctx, def, px, py, T, z, gh.rot); ctx.restore();
    ctx.strokeStyle = gh.ok ? "#ffffffcc" : "#ff4040"; ctx.lineWidth = Math.max(1, z / 2); ctx.strokeRect(px + 0.5, py + 0.5, bw * T - 1, bh * T - 1);
  }
  if (ui.box) {   // Bulldoze's drag: the whole box, over bare ground too; what goes is marked darker
    const [[ax, ay], [bx, by]] = ui.box, x = sx(Math.min(ax, bx)), y = sy(Math.min(ay, by)), w = sx(Math.max(ax, bx) + 1) - x, h = sy(Math.max(ay, by) + 1) - y, line = Math.max(2, Math.round(z));
    ctx.fillStyle = "#ff404038"; ctx.fillRect(x, y, w, h); ctx.strokeStyle = "#ff4040"; ctx.lineWidth = line; ctx.strokeRect(x + line / 2, y + line / 2, w - line, h - line);
  }
  if (ui.back) {   // a drag back where it began: said above the finger that hides the tile
    const dpr = window.devicePixelRatio || 1, px = sx(ui.back[0]), py = sy(ui.back[1]), up = py - 36 * dpr;
    drawLabel(ctx, "Cancel", px + Math.round(T / 2), up > 90 * dpr ? up : py + T + 60 * dpr, Math.max(z, 3 * dpr), "#ff8a78");
  }
  if (ui.hover && !ui.preview && !ui.ghost && !ui.box) { ctx.strokeStyle = "#ffffff88"; ctx.lineWidth = 1; ctx.strokeRect(sx(ui.hover[0]) + 0.5, sy(ui.hover[1]) + 0.5, T - 1, T - 1); }
  const bld = ui.selectedBld && byId(state.buildings, ui.selectedBld);
  if (bld) {
    const def = BUILDINGS[bld.type], [w, h] = bldSize(def, bld.rot), pic = pictureOf(bld), l = Math.min(0, pic ? pic.x - bld.x * TILE : 0), r = Math.max(w * TILE, pic ? pic.x + pic.w - bld.x * TILE : 0), up = Math.max(0, pic ? pic.h - h * TILE : 0);
    brackets(ctx, sx(bld.x) + l * z, sy(bld.y) - up * z, (r - l) * z, h * T + up * z, z);
  }
  const who = ui.staff ? state.staff.find(m => m.id === ui.staff) : ui.guest && byId(state.guests, ui.guest);
  if (who) { const [l, t, r, b] = personBox(who, state); brackets(ctx, Math.round((l - cam.x) * z), Math.round((t - cam.y) * z), (r - l) * z, (b - t) * z, z); }
  if (ui.selectedEx) {
    const t = derived.ex.get(ui.selectedEx);
    if (t) {
      const all = [...t.tiles, ...t.fences], xs = all.map(i => i % g.w), ys = all.map(i => (i / g.w) | 0), x = Math.min(...xs), y = Math.min(...ys);
      brackets(ctx, sx(x), sy(y) - 14 * z, (Math.max(...xs) + 1 - x) * T, (Math.max(...ys) + 1 - y) * T + 14 * z, z);
      const danger = Math.max(0, ...state.animals.filter(a => a.ex === ui.selectedEx && !a.crated && SPECIES[a.sp].moves !== "swim").map(a => SPECIES[a.sp].danger));
      if (t.weakest >= 0 && danger > t.security) {   // mark the tile that will give way
        ctx.strokeStyle = "#ff5a3a"; ctx.lineWidth = 2; ctx.strokeRect(sx(t.weakest % g.w) + 1, sy((t.weakest / g.w) | 0) + 1, T - 2, T - 2); } }
  }
}

// The ghost of a fence or path being dragged out: each tile tinted (white fits, red doesn't) under a see-through copy of what it would
// become. Drawn solid on a canvas of its own first, so tall walls that overlap don't show through each other.
let sheer = null;
function drawSketch(ctx, world, sk, cam, T, z, floorAt) {
  const g = world.state.grid, sx = X => Math.round((X - cam.x) * z), sy = Y => Math.round((Y - cam.y) * z);
  const at = i => [sx((i % g.w) * TILE), sy(((i / g.w) | 0) * TILE)];
  ctx.fillStyle = sk.ok ? "#ffffff40" : "#ff404066"; for (const i of sk.on) ctx.fillRect(...at(i), T, T);
  if (sk.on.size) {
    const W = ctx.canvas.width, H = ctx.canvas.height; sheer = sheer || document.createElement("canvas");
    if (sheer.width !== W || sheer.height !== H) { sheer.width = W; sheer.height = H; }
    const q = sheer.getContext("2d"); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false;
    if (!sk.tool.startsWith("fence:")) sketchPath(q, world, sk.tool === "path" ? S_PATH : S_STAFF, sk.on, sx, sy, z);
    else sketchFence(q, world.state, sk, at, T, z, floorAt);
    ctx.save(); ctx.globalAlpha = 0.6; ctx.drawImage(sheer, 0, 0); ctx.restore();
  }
  ctx.fillStyle = "#ff404066"; for (const i of sk.blocked) ctx.fillRect(...at(i), T, T);
  if (sk.price) {   // what it costs, in the middle of the part in view
    const mid = (k, off, full) => { const v = sk.tiles.map(t => t[k]), lo = (Math.min(...v) * TILE - off) * z, hi = ((Math.max(...v) + 1) * TILE - off) * z; return Math.round((Math.max(0, Math.min(full, lo)) + Math.max(0, Math.min(full, hi))) / 2); };
    const big = Math.max(z, 3 * (window.devicePixelRatio || 1)), half = 7.5 * Math.max(1, Math.round(big / 2));
    drawLabel(ctx, sk.price, mid(0, cam.x, ctx.canvas.width), mid(1, cam.y, ctx.canvas.height) + half, big, sk.ok ? undefined : "#ff8a78");
  }
}
function sketchFence(q, { grid: g, power }, sk, at, T, z, floorAt) {
  const id = sk.tool.slice(6), f = FENCES[id], im = spriteImg(f.power && !power.on ? f.spriteOff : f.sprite), isFence = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && (sk.on.has(y * g.w + x) || g.struct[y * g.w + x] === S_FENCE);
  const xs = sk.tiles.map(t => t[0]), ys = sk.tiles.map(t => t[1]), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // The grid with the new wall in it, and the inside of the ring as a full tank, so a tank's far wall shows its back.
  const now = f.tank && { ...g, struct: g.struct.slice(), fence: g.fence.slice(), flags: g.flags.slice() };
  if (now) for (const i of sk.on) setFence({ ...now, cond: [], water: [], ex: [] }, i, id);
  const floor = (x, y) => (x > l && x < r && y > t && y < b ? { level: 2 } : floorAt(x, y));
  for (const i of [...sk.on].sort((a, b) => a - b)) {
    const x = i % g.w, y = (i / g.w) | 0, [px, py] = at(i);
    if (px < -T || px > q.canvas.width || py < -T || py > q.canvas.height + 5 * T) continue;
    if (!im) { q.fillStyle = f.color; q.fillRect(px, py, T, T); } else if (f.tank) drawTank(q, now, px, py, T, z, x, y, "good", isFence, floor); else drawFence(q, im, px, py, T, z, x, y, "good", isFence, 0, () => false);
  }
}

// Corner marks around what's selected, so nothing on it is covered.
function brackets(ctx, x, y, w, h, z) {
  const t = Math.max(2, z), n = Math.min(8 * z, w / 3, h / 3), pad = 2 * z; x -= pad; y -= pad; w += 2 * pad; h += 2 * pad;
  for (const [grow, col] of [[Math.max(1, z / 2), "#1d2419"], [0, "#ffffff"]]) {
    ctx.fillStyle = col;
    for (const r of [0, 1]) for (const b of [0, 1]) {
      const cx = r ? x + w : x, cy = b ? y + h : y;
      ctx.fillRect(r ? cx - n - grow : cx - t - grow, b ? cy - grow : cy - t - grow, n + t + 2 * grow, t + 2 * grow);
      ctx.fillRect(r ? cx - grow : cx - t - grow, b ? cy - n - grow : cy - t - grow, t + 2 * grow, n + t + 2 * grow);
    }
  }
}

// One fence tile from its sheet (laid out in tools/sprites/fences.py): the cell follows which neighbours are fence,
// the row its condition and where the tile is. A gate has its own cell; a chute goes over the wall.
const FENCE_CELL = [16, 40], TANK_CELL = [16, 72];
function drawFence(ctx, im, px, py, T, z, x, y, cond, isFence, flags, damaged) {
  const n = isFence(x, y - 1), e = isFence(x + 1, y), s = isFence(x, y + 1), w = isFence(x - 1, y), [cw, ch] = FENCE_CELL;
  const row = (cond === "damaged" ? 24 : cond === "worn" ? 12 : 0) + 4 * Math.floor(hash(x, y) * 3) + (x & 1) + 2 * (y & 1), down = (n || s) && !(e && w) ? 1 : 0;
  const cell = col => ctx.drawImage(im, col * cw, row * ch, cw, ch, px, py + T - Math.round(ch * z), T, Math.round(ch * z));
  if (flags & F_GATE) return cell(16 + down);
  cell((n ? 1 : 0) + (e ? 2 : 0) + (s ? 4 : 0) + (w ? 8 : 0));
  if (cond === "damaged" && !n && !s) {   // broken ends against what still stands
    if (w && !damaged(x - 1, y)) cell(20);
    if (e && !damaged(x + 1, y)) cell(21);
  }
  if (flags & F_CHUTE) cell(18 + down);
}

// Which place along a sea wall's front a tile has (the four variants in its sheet): a post every fourth tile, but none right beside the corner.
function placeIn(x, y, isFence) {
  let a = 0, b = 0; while (isFence(x - a - 1, y)) a++; while (isFence(x + b + 1, y)) b++;
  return a % 4 || (b > 0 && b < 2) ? a % 4 || 2 : 0;
}
// Which way the water is from a tank wall's tile, and where its ladder has you, in map px from the middle of the tile's bottom edge: foot (on the
// ground outside), top (on the platform, at the ladder), edge (where they step off), water (where they go in, on the surface).
function ladderAt(g, i) {
  const wet = [[0, -1], [0, 1], [1, 0], [-1, 0]].find(([x, y]) => { const k = i + y * g.w + x; return g.struct[k] !== S_FENCE && g.water[k] !== W_NONE; });
  const [dx, dy] = wet || (g.struct[i + 1] === S_FENCE ? [0, -1] : [1, 0]), tall = FENCES[fenceId(g, i)].tank;
  if (dx) return { dx, dy, foot: [-12 * dx, -5], top: [-10 * dx, 3 - tall], edge: [5 * dx, 3 - tall], water: [18 * dx, 8 - tall] };
  return dy < 0 ? { dx, dy, foot: [0, 0], top: [0, -tall - 4], edge: [0, -tall - 7], water: [0, -tall - 20] } : { dx, dy, foot: [0, -16], top: [0, -tall - 4], edge: [0, -tall - 2], water: [0, 24 - tall] };
}
// The ladder over a tank wall: steel, up to a platform on the rim with a yellow edge on the water's side. Behind a back wall only its top shows.
const STEEL = { line: "#1c2a33", lit: "#eef4f6", mid: "#b3c1c8", dark: "#73858f", slot: "#4c5d67", edge: "#ecc23f" };
function drawLadder(ctx, g, i, px, py, T, z) {
  const { dx, dy, foot, top, edge } = ladderAt(g, i), X = px + T / 2, Y = py + T, at = top[0], deck = top[1] + 2;
  const box = (x, y, w, h, c) => { ctx.fillStyle = STEEL[c]; ctx.fillRect(Math.round(X + x * z), Math.round(Y + y * z), Math.round(w * z), Math.round(h * z)); };
  const [l, r] = dx ? [Math.min(-14 * dx, 7 * dx), Math.max(-14 * dx, 7 * dx)] : [-10, 10], back = deck - 7, u = dx ? foot[0] : at;
  if (dy <= 0) {   // up the outside, from the ground
    box(u - 5, deck, 10, foot[1] - deck, "line"); for (let v = foot[1] - 4; v > deck + 1; v -= 4) { box(u - 4, v, 8, 1, "lit"); box(u - 4, v + 1, 8, 1, "dark"); }
    box(u - 4, deck, 2, foot[1] - deck - 1, "mid"); box(u + 2, deck, 2, foot[1] - deck - 1, "mid"); box(u - 4, deck, 1, foot[1] - deck - 1, "lit"); box(u + 2, deck, 1, foot[1] - deck - 1, "lit");
  }
  for (const x of dx ? [l, r - 2] : [l, r - 2]) { box(x - 1, back - 7, 4, 9, "line"); box(x, back - 6, 2, 8, "mid"); box(x, back - 6, 1, 8, "lit"); }   // the posts at the far side, with a rail between them
  if (dx) { box(l - 1, back - 8, r - l + 2, 3, "line"); box(l, back - 7, r - l, 1, "lit"); }
  box(l - 1, back - 1, r - l + 2, 11, "line"); box(l, back, r - l, 6, "mid"); box(l, back, r - l, 1, "lit");
  for (let x = l + 2; x < r - 2; x += 3) for (const v of [2, 4]) box(x, back + v, 2, 1, "slot");
  box(l, back + 6, r - l, 1, "lit"); box(l, back + 7, r - l, 2, "dark");
  if (dx) box(dx > 0 ? r - 2 : l, back, 2, 6, "edge"); else box(l, dy < 0 ? back : back + 5, r - l, 1, "edge");
  if (!dx) for (const x of [l, r - 2]) { box(x - 1, deck - 8, 4, 10, "line"); box(x, deck - 7, 2, 8, "mid"); box(x, deck - 7, 1, 8, "lit"); }
}
// One tile of a sea wall. The pen is drawn as a raised tank: a rim at the wall's height with the pen's water up to it,
// and along the front a window. Each half of the tile is front or back depending on which side its pen is. Where a
// wall of another height joins one running down the map, that half shows it running in behind this one.
function drawTank(ctx, g, px, py, T, z, x, y, cond, isFence, floorAt) {
  const i = y * g.w + x, id = fenceId(g, i), me = FENCES[id], [cw, ch] = TANK_CELL, half = Math.floor(T / 2), flags = g.flags[i];
  const n = isFence(x, y - 1), s = isFence(x, y + 1), row = ((cond === "damaged" ? 24 : cond === "worn" ? 12 : 0) + 4 * Math.floor(hash(x, y) * 3) + placeIn(x, y, isFence)) * ch;
  const sides = [-1, 1].map(d => {
    const f = isFence(x + d, y) ? FENCES[fenceId(g, i + d)] : null;
    return { d, joined: f === me, other: (n || s) && f && f !== me && f.tank ? f : null, on: !!f, below: f && (s ? floorAt(x + d, y + 1) : floorAt(x, y + 1) || floorAt(x + d, y + 1)) };
  });
  const [w, e] = sides, mask = (n ? 1 : 0) + (e.joined || (e.on && !e.other) ? 2 : 0) + (s ? 4 : 0) + (w.joined || (w.on && !w.other) ? 8 : 0);
  // Halves left to right: a half with nothing beside it follows the other one.
  const part = (im, col, r, k) => im && ctx.drawImage(im, col * cw + k * 8, r, 8, ch, px + k * half, py + T - Math.round(ch * z), k ? T - half : half, Math.round(ch * z));
  const down = (n || s) && !(e.on && w.on) ? 1 : 0;
  for (const k of [0, 1]) {
    const it = sides[k], floor = it.on ? it.below : sides[1 - k].below, kind = it.other || me, rise = Math.round((kind.tank - 16) * z);
    if (it.on && floor && !floor.level) drawFloor(ctx, floor, x * TILE + k * 8, y * TILE - (kind.tank - 16), 8, kind.tank, px + k * half, py - rise, z);
    if (it.other) part(spriteImg(kind.sprite), floor ? 26 : 10, row % (12 * ch), k);
  }
  const im = spriteImg(me.sprite), backs = [0, 1].map(k => !!(sides[k].on ? sides[k].below : sides[1 - k].below));
  for (const k of [0, 1]) part(im, mask + (backs[k] ? 16 : 0), row, k);
  if (flags & F_GATE) drawLadder(ctx, g, i, px, py, T, z);
  if (flags & F_CHUTE) for (const k of [0, 1]) part(im, down ? 37 : backs[k] ? 36 : 35, row, k);
}

// A janitor, side on with whatever they're working with in both hands, or walking about with their broom.
function drawJanitor(ctx, state, m, fx, fy, z) {
  const job = m.job && state.jobs.find(j => j.id === m.job), busy = m.stage === "work" && !m.path.length && !m.fled, face = m.face || 1;
  if (!job || !busy) { drawPerson(ctx, m, fx, fy, z, "staff", staffRow("janitor", m.look)); if (job && job.kind === "wash" && m.stage === "wait") drawMop(ctx, m, fx, fy, z, animT, false); return; }
  if (job.kind === "wash") drawMop(ctx, m, fx, fy, z, animT, true);
  drawPerson(ctx, m, fx, fy, z, "staff", staffRow("janitor", m.look, "Push"), [face, 0]);
  if (job.kind === "sweep") drawSweep(ctx, m, fx, fy, z, animT); else if (job.kind === "empty") drawBag(ctx, m, fx, fy, z, animT, Math.max(0, Math.min(1, 1 - m.t / LITTER.bin.mins)));
}
// A member of staff. On a tank wall: up its ladder, across the platform and a big step into the water; or out of it, and down.
function drawStaff(ctx, g, m, fx, fy, z) {
  const c = climbOf(g, m), row = staffRow(m.role, m.look, m.carry ? "Full" : ""); if (!c) { drawPerson(ctx, m, fx, fy, z, "staff", row); return; }
  const X = Math.round(fx + (c.x - m.x * TILE) * z), Y = Math.round(fy + (c.y - m.y * TILE) * z), line = Math.round(fy + (c.line - m.y * TILE) * z);
  ctx.save(); if (c.line !== undefined) { ctx.beginPath(); ctx.rect(X - 60 * z, line - 200 * z, 120 * z, 200 * z); ctx.clip(); }
  if (c.cell === undefined) drawPerson(ctx, m, X, Y, z, "staff", row); else drawDiver(ctx, m, X, Y, z, c.cell);
  ctx.restore();
}
// Where the ladder has whoever's on it: { x, y: their feet on the map, px, cell: of divers.png, or none while they walk the platform, line: nothing
// under this row shows }. How far across the wall's tile they are is how far through it all they are.
const CLIMB = { up: 0.5, step: 0.68, out: 0.72, hop: 13, under: 15 };
function climbOf(g, m) {
  const i = tileOf(g, m); if (!climbs(g, i)) return null;
  const { dx, dy, foot, top, edge, water } = ladderAt(g, i), X = (i % g.w + 0.5) * TILE, Y = (Math.floor(i / g.w) + 1) * TILE;
  const u = 0.5 + (dx ? (m.x - Math.floor(m.x) - 0.5) * dx : (m.y - Math.floor(m.y) - 0.5) * dy), into = m.fx * dx + m.fy * dy >= 0;
  const on = (a, b, k) => ({ x: X + a[0] + (b[0] - a[0]) * k, y: Y + a[1] + (b[1] - a[1]) * k });
  if (u < CLIMB.up) { const p = on([top[0] && foot[0], foot[1]], top, u / CLIMB.up); if (top[0]) p.x = X + (u > CLIMB.up * 0.85 ? top[0] : foot[0]); return { ...p, cell: (dy > 0 ? 32 : 28) + Math.floor((Y - p.y) / 4) % 4, line: dy > 0 ? Y + top[1] + 3 : undefined }; }
  const sink = [water[0], water[1] + CLIMB.under], line = Y + water[1] + 2;
  if (into) {
    if (u < CLIMB.step) return on(top, edge, (u - CLIMB.up) / (CLIMB.step - CLIMB.up));
    const k = (u - CLIMB.step) / (1 - CLIMB.step), p = on(edge, sink, k); return { x: p.x, y: p.y - 4 * CLIMB.hop * k * (1 - k), cell: (dx ? 36 : dy > 0 ? 38 : 40) + (k > 0.55 ? 1 : 0), line: k > 0.5 ? line : undefined };
  }
  if (u < CLIMB.out) return on(top, edge, (u - CLIMB.up) / (CLIMB.out - CLIMB.up));
  const k = (u - CLIMB.out) / (1 - CLIMB.out), p = on(edge, sink, k); return { ...p, cell: (dy > 0 ? 28 : 32) + Math.floor(k * 6) % 4, line: k > 0.35 ? line : undefined };
}
// An aquarist off the ground: art/people/divers.png (tools/sprites/people.py), 44 x 36 cells: swimming side on, towards us and away, 8 each,
// then at work, up a ladder, and up one facing us, 4 each, and the jump: side on, towards us and away, 2 each. A row a look, then the same with a pail.
const DIVER = { w: 44, h: 36, foot: 35, side: [-20, -29, 15, -11], up: [-8, -32, 8, -1], cycle: 1.3 };
const busy = m => !m.path.length && !m.backs;   // backs: swimming on ahead of what has it (sim/hunts.js)
const divers = new Map();   // those in a tank now -> { up: how near its surface the ladder has them, 0 to 1, top: how high that is, face: 1 east, -1 west }
const diverBox = m => { const [l, t, r, b] = !busy(m) && m.fx ? DIVER.side : DIVER.up, x = m.x * TILE, y = m.y * TILE, back = m.fx < 0 && !busy(m); return [x + (back ? -r : l), y + t, x + (back ? -l : r), y + b]; };
function drawDiver(ctx, m, fx, fy, z, cell) {
  const im = spriteImg("art/people/divers.png"); if (!im) return;
  ctx.save(); ctx.translate(fx, fy); if ((cell < 8 || cell === 36 || cell === 37) && m.fx < 0 || cell >= 24 && cell < 28 && divers.get(m).face < 0) ctx.scale(-1, 1);
  ctx.drawImage(im, cell * DIVER.w, (m.look + (m.carry ? 10 : 0)) * DIVER.h, DIVER.w, DIVER.h, -DIVER.w / 2 * z, -DIVER.foot * z, DIVER.w * z, DIVER.h * z); ctx.restore();
}
function swimDiver(ctx, m, fx, fy, z, animT) {
  let w = steps.get(m); if (!w) steps.set(m, w = { x: m.x, y: m.y, d: 0 });
  w.d += Math.hypot(m.x - w.x, m.y - w.y); w.x = m.x; w.y = m.y;
  const cell = divers.get(m).falls || (busy(m) ? 24 + Math.floor(animT * 4 + m.id) % 4 : (m.fx ? 0 : m.fy < 0 ? 16 : 8) + Math.floor(w.d / DIVER.cycle * 8) % 8);
  drawDiver(ctx, m, fx, fy, z, cell);
}
// Who's in the water of a tank, and how near the surface: they come up to a ladder they're off to, and drop from where they jumped in.
const cameIn = new WeakMap(), drops = [];   // the ladder they came by; splashes: { x, y (map px), row, big, t }
function settleDivers(state, under, t) {
  const g = state.grid; divers.clear(); while (drops.length && t - drops[0].t > SPLASH) drops.shift();
  for (const m of state.staff) {
    if (m.role !== "aquarist") continue;
    const i = tileOf(g, m), was = wasOn.get(m), on = climbs(g, i); wasOn.set(m, on ? i : under(m) ? -1 : -2);
    const wet = k => { const { water } = ladderAt(g, k); drops.push({ x: (k % g.w + 0.5) * TILE + water[0], y: (Math.floor(k / g.w) + 1) * TILE + water[1], row: ladderAt(g, k).dy < 0 ? Math.floor(k / g.w) : Math.floor(k / g.w) + 0.9, big: !on, t }); };
    if (on) { cameIn.set(m, i); if (was === -1) wet(i); continue; }
    if (!under(m)) { cameIn.delete(m); continue; }
    if (was >= 0 && climbs(g, was)) wet(was);
    const from = cameIn.get(m), gap = k => Math.max(0, Math.hypot(k % g.w + 0.5 - m.x, Math.floor(k / g.w) + 0.5 - m.y) - 0.5), off = m.path.find(k => climbs(g, k));
    if (from !== undefined && gap(from) > 2.2) cameIn.delete(m);
    const at = off !== undefined && gap(off) < 2.2 ? off : from !== undefined && gap(from) < 2.2 ? from : undefined, near = at === undefined ? 0 : 1 - gap(at) / 2.2, l = at !== undefined && ladderAt(g, at);
    // At a job they face what they're working on: the thing it's for, or the nearest feeder.
    const job = busy(m) && m.job && state.jobs.find(j => j.id === m.job), mid = b => b.x + BUILDINGS[b.type].w / 2 - m.x, span = b => Math.abs(mid(b)) + Math.abs(b.y - m.y);
    const it = job && (job.bld ? byId(state.buildings, job.bld) : job.kind === "feed" && state.buildings.filter(b => BUILDINGS[b.type].feeds).sort((a, b) => span(a) - span(b))[0]);
    divers.set(m, { face: (it && Math.sign(mid(it))) || m.fx || 1, up: near, top: l ? Math.max(0, climbs(g, at) - 16 - CLIMB.under) : 0, push: l ? [l.dx * 10 * near, l.dy * (l.dy < 0 ? 19 : 10) * near] : [0, 0], falls: l && from === at && off === undefined && gap(at) < 0.35 ? (l.dx ? 37 : l.dy > 0 ? 39 : 41) : 0 });
  }
}
// The splash where one jumps in: a crown of drops thrown up and falling back, and rings going out. A small one where they climb out.
const wasOn = new WeakMap(), SPLASH = 0.9;
function drawDrop(ctx, { x, y, big, t: from }, cam, z, t) {
  const k = (t - from) / SPLASH, X = Math.round((x - cam.x) * z), Y = Math.round((y - cam.y) * z), n = big ? 13 : 5; if (k < 0 || k > 1) return;
  const px = (u, v, w, h) => ctx.fillRect(X + Math.round(u) * z, Y + Math.round(v) * z, w * z, h * z);
  ctx.save(); ctx.fillStyle = "#d8f6fb";
  for (const lag of big ? [0, 0.22] : [0]) { const q = k - lag; if (q < 0) continue; const rx = 5 + q * (big ? 20 : 10), ry = rx * 0.4; ctx.globalAlpha = 0.8 * (1 - k); for (let a = 0; a < 26; a++) if (hash(a, 3) > q * 0.6) px(Math.cos(a / 26 * 6.283) * rx, Math.sin(a / 26 * 6.283) * ry, 2, 1); }
  ctx.globalAlpha = Math.min(1, 2.4 * (1 - k));
  for (let a = 0; a < n; a++) { const v = (a / (n - 1) * 2 - 1) * (big ? 15 : 7), up = (big ? 15 + hash(a, 7) * 15 : 7) * (1 - 0.35 * Math.abs(v) / 15), h = 4 * up * Math.min(1, k * 1.25) * (1 - k * 1.25); if (h < 0) continue; ctx.fillStyle = a % 3 ? "#d8f6fb" : "#ffffff"; px(v * (0.4 + k), -h, a % 2 ? 1 : 2, a % 2 ? 2 : 3); }
  // The spout in the middle: thin jets of uneven height, tallest in the middle, that thin out as they fall.
  if (big && k < 0.4) for (let c = -5; c <= 5; c++) {
    const rise = Math.sin(Math.min(1, k / 0.4 + 0.12) * 3.14), h = Math.round((17 - Math.abs(c) * 2.4 - hash(c + 9, 5) * 6) * rise); if (h < 2 || k > 0.2 && hash(c + 9, 8) < (k - 0.2) * 4) continue;
    ctx.globalAlpha = 0.9; ctx.fillStyle = c % 3 === 0 ? "#a9e4ee" : c % 2 ? "#d8f6fb" : "#ffffff"; px(c, -h, 1, h - (k > 0.2 ? Math.round((k - 0.2) * 40 * hash(c + 9, 2)) : 0));
  }
  ctx.restore();
}
const climbs = (g, i) => g.struct[i] === S_FENCE && FENCES[fenceId(g, i)].tank || 0;   // how tall the wall is that they're on

// An animal's crate, standing on fx, fy: timber, or a glass tank for one that lives in water, in three sizes by its size
// class. Returns its width and height on screen.
const crateSize = spec => (spec.size <= 2 ? 0 : spec.size === 3 ? 1 : 2);
const CRATE = { cell: 24, sizes: [[12, 12], [16, 15], [22, 20]] };
function drawCrate(ctx, spec, fx, fy, z) {
  const n = crateSize(spec), [w, h] = CRATE.sizes[n], c = CRATE.cell, im = spriteImg("art/buildings/crates.png");
  if (im) ctx.drawImage(im, n * c, spec.water > 0.5 ? c : 0, c, c, Math.round(fx - c / 2 * z), Math.round(fy - c * z), Math.round(c * z), Math.round(c * z));
  else { ctx.fillStyle = "#9c6e3a"; ctx.fillRect(fx - w / 2 * z, fy - h * z, w * z, h * z); }
  return [w * z, h * z];
}

// A keeper moving a crate: a small one rides on their head, a bigger one on a cart they push ahead of them. The wheels turn
// with the ground covered (turn: px of travel for the half turn after which a wheel looks the same).
const CART = { w: 32, h: 18, bed: 8, ahead: 24, turn: 9.4 };
function drawHaul(ctx, m, spec, fx, fy, z) {
  if (!crateSize(spec)) { drawPerson(ctx, m, fx, fy, z, "staff", staffRow(m.role, m.look)); drawCrate(ctx, spec, fx, fy - (personPx() - 3) * z, z); return; }
  const im = spriteImg("art/buildings/cart.png"), dir = m.fx, up = !dir && m.fy < 0, step = steps.get(m);
  const cart = (cx, cy, cell) => {
    if (im) { ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, cell * CART.w, 0, CART.w, CART.h, -CART.w / 2 * z, -CART.h * z, CART.w * z, CART.h * z); ctx.restore(); }
    drawCrate(ctx, spec, cx, cy - CART.bed * z, z);
  };
  if (up) cart(fx, fy - 9 * z, 5);
  if (dir) cart(fx + dir * CART.ahead * z, fy, Math.floor(((step ? step.d : 0) * TILE / CART.turn % 1) * 4));
  drawPerson(ctx, m, fx, fy, z, "staff", staffRow(m.role, m.look, "Push"));
  if (!dir && !up) cart(fx, fy + 11 * z, 4);
}

function castHaul(q, m, spec, fx, fy, z) {
  const n = crateSize(spec); if (!n) return;
  const [x, y] = m.fx ? [m.fx * CART.ahead, 0] : m.fy < 0 ? [0, -9] : [0, 11];
  castBox(q, fx + x * z, fy + y * z, 28, CART.bed + CRATE.sizes[n][1], z);
}

// Which picture of the feeder strip to show: 0 empty, then half and full of the food its exhibit has most of.
function feederFrame(state, derived, b) {
  const id = derived.exOf[b.y * state.grid.w + b.x], e = state.exhibits.find(q => q.id === id), t = derived.ex.get(id);
  if (!e || !t) return 0;
  const have = FOOD_TYPES.map(k => e.food[k] || 0), most = Math.max(...have);
  return most < 1 ? 0 : 1 + have.indexOf(most) * 2 + (most > t.holds * 0.5 ? 1 : 0);
}

// How solid a plant draws: it fades while an animal is behind it, or the spot a tool is over, so neither gets lost. Eases over a few frames.
const fades = new WeakMap(), FADE = { to: 0.4, step: 0.04 };
function plantFade(state, ui, b, def = BUILDINGS[b.type]) {
  if (def.den) def = posed(def, b.rot);
  const im = spriteImg(def.sprite); if (!im || def.flat) return 1;
  const cx = b.x + def.w / 2, foot = b.y + def.h, w = im.naturalWidth / TILE / 2, top = foot - im.naturalHeight / TILE;
  const behind = (x, y) => Math.abs(x - cx) < w && y < (def.top ? b.y + def.back : foot - 0.1) && y > top + 0.4;
  const tool = ui.hover && (ui.ghost || ui.preview) && behind(ui.hover[0] + 0.5, ui.hover[1] + 0.5);
  const busy = def.den && state.animals.some(a => a.den === b.id && indoors(a) && !inDen(a));   // solid while someone's in the doorway
  const want = !busy && (tool || state.animals.some(a => !a.carried && !inDen(a) && behind(a.x, a.y))) ? FADE.to : 1, now = fades.get(b) ?? want;
  const next = now < want ? Math.min(want, now + FADE.step) : Math.max(want, now - FADE.step);
  fades.set(b, next); return next;
}
// A plant at its own size, its middle over its footprint's and its foot just above the bottom edge. Odd turns flip it.
// What a shelter turned end-on has on the ground by its doorway: animals walk over it.
function drawRamp(ctx, def, px, py, T, z, flip) { const im = def.ramp && spriteImg(def.ramp); if (im) drawPlant(ctx, def, px, py, T, z, flip, im); }
function drawPlant(ctx, def, px, py, T, z, rot = 0, im = spriteImg(def.sprite)) {
  const fx = Math.round(px + def.w * T / 2), fy = Math.round(py + def.h * T + ((def.low || 0) - 2) * z);
  if (!im) { ctx.fillStyle = def.color; ctx.fillRect(px, py, def.w * T, def.h * T); return; }
  const w = (im.naturalWidth || im.width) * z, h = (im.naturalHeight || im.height) * z;
  ctx.save(); ctx.translate(fx, fy - h); if (rot & 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, 0, w, h); ctx.restore();
}

// A plant with its feet in the water (water: "edge"): its picture, turned already, with the end of each root that comes down on a wet tile
// under the surface and a light line where it goes in. null: it's all on land.
const waders = new Map(), WADE = { deep: 3, reach: 8, round: [0.45, 0.7, 0.88] };   // px of each foot under water; how far off the bottom of the picture a foot may end; how far out from a trunk's middle the line steps up
function wading({ state: { grid: g, exhibits }, derived }, b, def, flip) {
  const im = spriteImg(def.sprite); if (!im) return null;
  const at = b.y * g.w + b.x, wet = Array.from({ length: def.w }, (_, n) => g.water[at + n] !== W_NONE); if (!wet.includes(true)) return null;
  const biome = exhibits.find(e => e.id === derived.exOf[at])?.biome || "none", key = [def.sprite, flip, wet, biome].join();
  if (!waders.has(key)) {
    const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    const q = c.getContext("2d"); if (flip) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(im, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0);
    const px = q.getImageData(0, 0, w, h).data, solid = (x, y) => x >= 0 && x < w && px[(y * w + x) * 4 + 3] > 0, off = (def.w * TILE - w) / 2, blue = BIOMES[biome].water[0];
    const dips = x => wet[Math.max(0, Math.min(def.w - 1, Math.floor((x + off) / TILE)))];   // one a little past the footprint goes by the tile it's nearest
    const foot = x => { for (let y = h - 1; x < w && y >= h - WADE.reach; y--) if (solid(x, y)) return y; return -1; };
    for (let x = 0, to; x < w; x = to + 1) {   // one root (or a whole trunk) at a time: the line is level across a root, and curves up round the sides of a wide trunk
      let low = -1; for (to = x; foot(to) >= 0; to++) low = Math.max(low, foot(to));
      if (low < 0) continue;
      const mid = (x + to - 1) / 2, half = (to - x) / 2, up = u => (half < 10 ? 0 : WADE.round.filter(n => Math.abs(u - mid) / half > n).length);
      for (let u = x - 1; u <= to; u++) {
        const line = low - WADE.deep - up(u); if (!dips(u) || ![u - 1, u, u + 1].some(v => solid(v, line))) continue;
        q.save(); q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.72; q.fillStyle = blue; q.fillRect(u, line + 1, 1, h - line); q.restore();
        q.fillStyle = shade(blue, 0.32); q.fillRect(u, line, 1, 1);
      }
    }
    waders.set(key, c);
  }
  return waders.get(key);
}

// Water plants: clutter with its own sprite, drawn like a plant one tile wide. A flat one lies centred on its tile.
const standDefs = new Map(), spots = new Map();
function standDef(type, look, young) {
  const d = DECOR[type], k = type + look + (young ? "y" : ""), n = d.sprites.length;
  if (!standDefs.has(k)) standDefs.set(k, { sprite: young ? d.shallow : d.sprites[look % n], color: d.color, w: 1, h: 1, flip: look >= n ? 1 : 0 });
  return standDefs.get(k);
}
const standAt = (x, y) => { const k = x + "," + y; if (!spots.has(k)) spots.set(k, { x, y }); return spots.get(k); };   // the same object every frame, for plantFade
function drawStand(ctx, type, look, px, py, T, z, young = false) {
  const def = standDef(type, look, young), im = DECOR[type].flat && spriteImg(def.sprite);
  drawPlant(ctx, def, px, py + (im ? Math.round((im.naturalHeight - TILE) / 2 + 2) * z : 0), T, z, def.flip);
}

// Building sprites share the footprint width and sit on its bottom edge; other buildings keep placeholders.
// Buildings select their front, back or shared side sprite by rot (grid.js); east mirrors the west side.
// Missing directions keep the placeholder. It marks its front: a door in the wall facing the camera, a door on
// the side it faces, or an awning along the back, and a doorstep on the ground in front (not for anySide buildings).
// What goes all at once (a melon): whole, then a burst, then what's left of it. It shakes while an animal's at it.
const smashes = new WeakMap();
function drawSmash(ctx, b, px, py, T, z) {
  const def = BUILDINGS[b.type], im = spriteImg(iceLook(b)), s = smashes.get(b) || { left: b.left, at: -9 }; if (!im) return;
  if (s.left > 0 && !(b.left > 0)) s.at = animT;
  s.left = b.left; smashes.set(b, s);
  const shake = b.left > 0 && [...toys.values()].includes(b) ? Math.round(Math.sin(animT * 9)) : 0;
  ctx.drawImage(im, px + (Math.round((def.w * TILE - im.naturalWidth) / 2) + shake) * z, py + def.h * T - im.naturalHeight * z, im.naturalWidth * z, im.naturalHeight * z);
}
// Melting ice: whole, half gone, then just the puddle.
const iceLook = b => { const def = BUILDINGS[b.type], share = (b.left || 0) / def.hangs.n; return def.smashed ? (share > 0 ? def.sprite : def.smashed) : share > 0.55 ? def.sprite : share > 0 ? def.half : ""; };
function drawIce(ctx, b, px, py, T, z, state) {
  const def = BUILDINGS[b.type], look = iceLook(b), im = look && spriteImg(look), x = px + def.w * T / 2, y = py + def.h * T - 2 * z;
  if (def.water) { if (im) drawAfloat(ctx, im, b.id, x - im.naturalWidth / 2 * z, y + 2 * z - im.naturalHeight * z, z, animT, { line: 24, dip: 3 }); return; }
  drawPuddle(ctx, b.id, x, y, z, 1 - (b.left || 0) / def.hangs.n);
  if (!im) return;
  const w = im.naturalWidth, h = im.naturalHeight;
  ctx.drawImage(im, x - w / 2 * z, y + 2 * z - h * z, w * z, h * z);
  drawDrips(ctx, b.id, x, y + z, z, animT, w / 2, look === def.half ? 14 : 24, thaw(state));
}
// An item with something hung on it: the frame, and what's left swinging from its beam, further the lower down it is. It swings while an animal's at it and settles after.
// Turned, its beam runs away from us: it hangs under the middle of it, `back` px behind the near post, which hides some of it.
const swings = new WeakMap(), endOn = b => !!BUILDINGS[b.type].hung && !!(b.rot & 1);
function drawHung(ctx, b, px, py, T, z) {
  const def = BUILDINGS[b.type], { frame, end, back, parts, from } = def.hung, side = endOn(b), fr = spriteImg(side ? end : frame), im = spriteImg(parts); if (!fr || !im) return;
  const w = fr.naturalWidth, [bw, bh] = bldSize(def, b.rot), foot = py + bh * T, h = im.naturalHeight, y = foot - (h + (side ? back : 0)) * z, mid = px + bw * T / 2, s = swings.get(b) || { far: 0, t: animT }, busy = [...toys.values()].includes(b);
  s.far += ((busy ? 6 : 0) - s.far) * Math.min(1, (animT - s.t) * (busy ? 2.5 : 0.8)); s.t = animT; swings.set(b, s);
  const share = (b.left || 0) / def.hangs.n, look = share > 0.6 ? 0 : share > 0 ? 1 : 2, lean = Math.sin(animT * 3.6 + b.id) * s.far;
  const n = im.naturalWidth / 3;
  for (let r = from; r < h; r++) ctx.drawImage(im, look * n, r, n, 1, mid - n / 2 * z + Math.round(lean * (r - from) / (h - from - 8)) * z, y + r * z, n * z, z);
  ctx.drawImage(fr, mid - Math.floor(w / 2) * z, foot - fr.naturalHeight * z, w * z, fr.naturalHeight * z);
}
// full: what's left of the food on it, 1 to 0 (hangs).
// A water filter, plumbed into the tank wall it stands against: turned so its big pipe is on that side, and a branch of it run to a collar on the wall.
const PIPE = ["#1e1414", "#54b7bb", "#388e91", "#29696f", "#1e1414"], COLLAR = ["#1e1414", "#9cb4ca", "#839eb5", "#536e87"];
const flips = new WeakMap();   // filter -> whether its picture is mirrored
// What's in a filter's round window (`pane`: its box in the picture): blue, green by the time a mechanic comes, brown when it's clogged. Rinsing one clears it over a second.
const SLUDGE = [[0, 39, 131, 184], [20, 44, 140, 160], [45, 74, 140, 74], [75, 112, 92, 44], [100, 70, 50, 32]], panes = new Map(), clogs = new WeakMap();
function clogShown(b) {
  const now = b.clog || 0, was = clogs.get(b) || { at: now, t: animT }, at = Math.max(now, was.at - 60 * Math.max(0, animT - was.t));
  clogs.set(b, { at: was.at < now ? now : at, t: animT }); return clogs.get(b).at;
}
function paneOf(def, clog) {
  const step = Math.round(clog / 4) * 4, key = def.sprite + step; if (panes.has(key)) return panes.get(key);
  const im = rawImg(def.sprite); if (!im) return null;
  const [l, t, r, b] = def.pane, w = r - l + 1, h = b - t + 1, c = document.createElement("canvas"); c.width = w; c.height = h;
  const q = c.getContext("2d"); q.drawImage(im, -l, -t); const d = q.getImageData(0, 0, w, h), p = d.data, light = i => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
  const k = Math.max(1, SLUDGE.findIndex(s => s[0] >= step)), a = SLUDGE[k - 1], z = SLUDGE[k], f = (step - a[0]) / (z[0] - a[0]), to = [1, 2, 3].map(n => a[n] + (z[n] - a[n]) * f);
  const seen = []; for (let i = 0; i < p.length; i += 4) if (p[i + 2] > p[i] + 60) seen.push(light(i)); seen.sort((m, n) => m - n); const mid = seen[seen.length >> 1] || 110;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 2] <= p[i] + 60) { p[i + 3] = 0; continue; }   // the ring round it is greyer than the glass
    const s = Math.min(1.5, light(i) / mid); for (let n = 0; n < 3; n++) p[i + n] = Math.min(255, to[n] * s);
  }
  q.putImageData(d, 0, 0); panes.set(key, c); return c;
}
function drawFilter(ctx, type, px, py, z, wall, clog = 0, rot = 0) {
  const def = posed(type, rot), [bw, bh] = bldSize(type, rot), side = rot & 1, T = TILE * z, im = spriteImg(def.sprite); if (!im) return false;
  const P = def.pipe, reach = bw * TILE + 5, left = Math.floor((bw * TILE - im.naturalWidth) / 2), top = bh * TILE - im.naturalHeight, flip = mirrored(wall, rot);
  const dot = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); };
  const across = (from, y) => {   // a pipe to a wall on the right
    PIPE.forEach((c, k) => dot(c, from + (k === 0 || k === 4 ? 1 : 0), y + k, reach - 3 - from, 1));
    dot(COLLAR[0], reach - 4, y - 2, 4, 9); COLLAR.slice(1).forEach((c, k) => dot(c, reach - 3, y - 1 + k * 2 + (k ? 1 : 0), 3, k ? 2 : 3));
  };
  if (side && wall && wall.dx) {   // out from behind it, to whichever side the wall's on
    ctx.save(); ctx.translate(px + (wall.dx < 0 ? bw * T : 0), py); ctx.scale(wall.dx < 0 ? -z : z, z); across(bw * TILE / 2, wall.row * TILE - 1); ctx.restore();
  }
  ctx.save(); ctx.translate(px + (flip ? bw * T : 0), py); ctx.scale(flip ? -z : z, z);
  ctx.drawImage(im, left, top);
  const pane = clog > 2 && def.pane && paneOf(def, clog); if (pane) ctx.drawImage(pane, left + def.pane[0], top + def.pane[1]);
  if (wall && wall.dx) { if (!side) across(P.x, top + (wall.end ? P.lo : P.hi)); }
  else if (wall && wall.dy < 0) {
    const at = top + (P.from || 0);
    PIPE.forEach((c, k) => dot(c, P.up + k, at - 6, 1, P.deep + (k === 0 || k === 4 ? 0 : 2)));
    dot(COLLAR[0], P.up - 2, at - 9, 9, 4); COLLAR.slice(1).forEach((c, k) => dot(c, P.up - 1 + k * 2 + (k ? 1 : 0), at - 8, k ? 2 : 3, 2));
  }
  ctx.restore(); return flip;
}
// The part of a building's picture that moves, laid over it.
function drawLoop(ctx, def, px, py, z, t, flip) {
  const { sprite, at, frame: [w, h], n, cols, fps } = def.loop, all = rawImg(sprite), im = rawImg(def.sprite); if (!all || !im) return;
  const k = Math.floor(t * fps) % n, x = px + Math.floor((def.w * TILE - im.naturalWidth) / 2) * z, y = py + (def.h * TILE - im.naturalHeight) * z;
  ctx.save(); if (flip) { ctx.translate(2 * x + im.naturalWidth * z, 0); ctx.scale(-1, 1); } ctx.drawImage(all, k % cols * w, Math.floor(k / cols) * h, w, h, x + at[0] * z, y + at[1] * z, w * z, h * z); ctx.restore();
}
function drawBuilding(ctx, def, px, py, T, z, rot = 0, frame = 0, full = 1) {
  if (def.den) { const side = posed(def, rot), flip = doorway({ rot }) < 0 ? 1 : 0; drawRamp(ctx, side, px, py, T, z, flip); return drawPlant(ctx, side, px, py, T, z, flip); }
  if (def.plant) return drawPlant(ctx, def, px, py, T, z, rot);
  if (def.still) rot = 0;
  const [bw, bh] = bldSize(def, rot), w = bw * T, h = bh * T, front = Math.round(def.anySide ? h * 0.4 : Math.min(h * 1.2, T * 2.2));   // walls taller than people
  if (def.spin && frame > 0) {
    const im = spriteImg(def.spin.sprite), w = im && im.naturalWidth / def.spin.n;
    if (im) { ctx.drawImage(im, (frame - 1) * w, 0, w, im.naturalHeight, px + Math.floor((bw * TILE - w) / 2) * z, py + h - im.naturalHeight * z, w * z, im.naturalHeight * z); return; }
  }
  const path = frame < 0 && def.off ? def.off : rot === 0 ? def.sprite : rot === 2 ? def.spriteBack : def.spriteSide;
  const im = path && spriteImg(path);
  if (im && def.frames) {
    const sw = im.naturalWidth / def.frames, height = Math.round(w * im.naturalHeight / sw);
    ctx.drawImage(im, frame * sw, 0, sw, im.naturalHeight, px, py + h - height, w, height); return;
  }
  if (im && def.natural) {   // at its picture's own size: the eaves stand out past the footprint
    const W = im.naturalWidth * z, H = im.naturalHeight * z, x = px + Math.floor((bw * TILE - im.naturalWidth) / 2) * z, y = py + h - H;
    if (rot === 3) { ctx.save(); ctx.translate(x + W, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, W, H); ctx.restore(); } else ctx.drawImage(im, x, y, W, H);
    return;
  }
  if (im) {
    const height = Math.round(w * im.naturalHeight / im.naturalWidth);
    if (rot === 3) {   // east mirrors the west-facing side; keep the reflection inside this draw
      ctx.save(); ctx.translate(px + w, py + h - height); ctx.scale(-1, 1);
      ctx.drawImage(im, 0, 0, w, height); ctx.restore();
    } else ctx.drawImage(im, px, py + h - height, w, height);
    return;
  }
  if (full < 1) {   // dwindling: a lower block, down to a stain
    const rise = Math.round((h + front * 0.3) * full / z) * z, side = Math.min(front, rise);
    ctx.fillStyle = shade(def.color, -0.45); ctx.fillRect(px, py + h - 3 * z, w, 3 * z);
    if (rise > 0) { ctx.fillStyle = def.color; ctx.fillRect(px, py + h - rise, w, rise); ctx.fillStyle = shade(def.color, -0.3); ctx.fillRect(px, py + h - side, w, side); }
    return;
  }
  ctx.fillStyle = shade(def.color, -0.3); ctx.fillRect(px, py + h - front, w, front);
  ctx.fillStyle = def.color; ctx.fillRect(px, py - front * 0.3, w, h - front * 0.7);
  if (!def.anySide) {
    const dw = Math.round(T * (def.fixed ? 2 : 1)), u = Math.max(1, Math.round(z)), step = Math.round(T * 0.25);
    ctx.fillStyle = shade(def.color, -0.6);
    if (rot === 0) ctx.fillRect(px + (w - dw) / 2, py + h - front * 0.85, dw, front * 0.85);
    else if (rot === 2) { ctx.fillStyle = shade(def.color, 0.35); ctx.fillRect(px, py - front * 0.3, w, 2 * u); }
    else ctx.fillRect(rot === 1 ? px : px + w - 2 * u, py + h - front - dw, 2 * u, dw + front * 0.85);
    ctx.fillStyle = "#d8c9a0";   // the doorstep
    if (rot === 0) ctx.fillRect(px + (w - dw) / 2, py + h, dw, step);
    else if (rot === 2) ctx.fillRect(px + (w - dw) / 2, py - front * 0.3 - step, dw, step);
    else ctx.fillRect(rot === 1 ? px - step : px + w, py + h - front - dw, step, dw);
  }
  if (z >= 2 && bw > 1) { ctx.fillStyle = "#fff8"; ctx.font = `${6 * z}px sans-serif`; ctx.fillText(def.name, px + 2 * z, py + 7 * z); }
}


// Animal sprites: art/animals/<name>-walk-<facing>.png (a strip of `frames` frames, each `frame` px
// square or [w, h]) and <name>-stand-<facing>.png, with the animal's feet at `anchor`. Facings follow the
// step (fx, fy): east and west (the east picture mirrored) in profile, the four diagonals, and straight up or down the map north or
// south. A sprite may instead have up/down views turned a little to one side (north_r/north_l,
// south_r/south_l); that side alternates with each new run up or down. Views the sprite lacks (its box
// lists the ones it has) fall back to the profile.
const swims = new Set();   // those of them in water
const toys = new Map();   // this frame's animals at an item that shows on them (clip, rubs, bubbles), and the item
const spriteImgs = new Map();
let snowLies = 0;   // how much snow lies this frame, 0 to 1
// An animal facing west is its east picture mirrored (art.js).
const snowy = new Map();   // path -> whether snow lies on it
const WEST = /^art\/animals\/(.+)-west\.png$/, flipped = new Map();
function rawImg(path) {   // null until it's loaded
  const block = placeholderImg(path); if (block !== undefined) return block;
  const west = WEST.exec(path);
  if (west) {
    if (!flipped.has(path)) { const im = rawImg(path.replace("-west.", "-east.")); if (!im) return null; flipped.set(path, flipFrames(im, im.naturalWidth)); }
    return flipped.get(path);
  }
  const own = cut(path); if (own !== undefined) return own;
  let im = spriteImgs.get(path);
  if (!im) { im = new Image(); im.src = path; spriteImgs.set(path, im); }
  return im.complete && im.naturalWidth ? im : null;
}
function spriteImg(path) {
  const im = rawImg(path);
  if (!im || !snowLies) return im;
  let on = snowy.get(path); if (on === undefined) snowy.set(path, on = SNOWS_ON.test(path));
  return on ? snowOn(path, im, snowLies) : im;
}
function facingOf(m, sp, w) {
  const side = (m.face || 1) > 0 ? "east" : "west", ns = m.fy < 0 ? "north" : "south";
  let v = side;
  if (m.fy && m.fx) { w.fy = 0; v = ns + (m.fx > 0 ? "east" : "west"); }
  else if (m.fy) {
    if (m.fy !== w.fy) { w.fy = m.fy; w.lean = -w.lean; }   // a new run up or down: lean the other way
    v = sp.box[ns] ? ns : ns + (w.lean > 0 ? "_r" : "_l");
  } else w.fy = 0;
  return sp.box[v] ? v : side;
}
// The walk frame follows the distance walked (one cycle every `cycle` tiles), so the feet don't
// slide whatever the game speed. View-only bookkeeping, never saved; ids offset the start so a
// group doesn't step in time.
const walked = new WeakMap();
function walkState(a, sp) {
  let w = walked.get(a);
  if (!w) { w = { x: a.x, y: a.y, d: ((a.id * 0.37) % 1) * sp.cycle, fy: 0, lean: a.id % 2 ? 1 : -1, fresh: true }; walked.set(a, w); }
  return w;
}
// Standing and resting loops run on a view clock: real seconds, but only while the park clock moves, so
// they freeze on pause and don't race when it's sped up. Lying down and getting up follow the park clock instead
// (the rest action's minutes), so the animal is up before it walks off at any speed.
let animT = 0, lastNow = 0, lastClock = -1, ticking = false;
function tickAnim(state) {
  const now = performance.now(), key = state.day * 1e4 + state.clock;
  ticking = key !== lastClock;
  if (ticking && lastNow) animT += Math.min(0.25, (now - lastNow) / 1000);
  lastNow = now; lastClock = key;
}
// How one at this item looks: once it's smashed, eating the pieces.
const clipAt = b => { const def = BUILDINGS[b.type]; return def.smashed && !(b.left > 0) ? "eat" : def.clip; };
// Which strip and frame a still animal shows: [strip, frame].
function stillFrame(a, sp, w) {
  const loop = (k, off) => Math.floor(((animT / sp[k].s + off) % 1) * sp[k].frames);
  const off = (a.id * 0.618) % 1;
  const left = a.act === "wallow" ? a.t - SHORE.shake : a.t;   // up in time to shake itself
  if ((a.act === "rest" || a.act === "bask" || a.act === "wallow" && left > 0) && sp.rest) {
    if (w.restFrom === undefined) w.restFrom = w.fresh ? Infinity : left;   // a park loaded mid-nap is already down
    const p = Math.min(1, (w.restFrom - left) / sp.lie.min, left / sp.lie.min);
    return p < 1 ? ["lie", Math.max(0, Math.round(p * (sp.lie.frames - 1)))] : ["rest", loop("rest", off)];
  }
  w.restFrom = undefined;
  const act = toys.has(a) && clipAt(toys.get(a)) || a.act, feed = act === "drink" && !sp.drink ? "eat" : act;   // drinking borrows the eating loop unless it has its own
  if (toys.has(a) && act === "attack" && sp.attack) return ["attack", loop("attack", off)];
  if ((feed === "eat" || feed === "drink") && sp[feed]) return [feed, loop(feed, off)];
  if (a.act === "hunt" && a.hunt && a.hunt.run) return ["walk", Math.floor(w.d / sp.cycle * sp.frames) % sp.frames];   // between one look at the way and the next: no break in its stride
  if (a.act === "snatch") return SPECIES[a.sp].snatch.run || SPECIES[a.sp].snatch.leaps ? ["walk", Math.floor(w.d / sp.cycle * sp.frames) % sp.frames] : ["stand", 0];
  if (a.act === "scrap" && sp.attack) return ["attack", loop("attack", 0)];
  if ((a.act === "maul" || a.act === "spat" && a.spat && a.spat.on) && sp.attack) return ["attack", loop("attack", off)];   // biting at the fence, or squabbling
  return sp.idle ? ["idle", loop("idle", off)] : ["stand", 0];
}
function walkFrame(a, sp, w) {
  w.d += Math.hypot(a.x - w.x, a.y - w.y); w.x = a.x; w.y = a.y;
  return Math.floor((w.d / sp.cycle) * sp.frames) % sp.frames;
}
// One that walks on two legs as well as four (sprite.upright): its strip of walking upright has as many frames and the same cycle as `walk`, so the
// legs carry on in step when it changes over on the move. It's up for `share` of its walks, whenever it runs something down or runs away, and in
// `clips`. Standing still or setting off it goes through `rise`, backward to get down again. Takes and gives back [strip, frame].
function onLegs(a, sp, w, moving, [strip, frame]) {
  const U = sp.upright; if (!U) return [strip, frame];
  if (moving && !w.going) w.trip = (w.trip || 0) + 1;
  const went = w.going, walks = strip === "walk", runs = a.from || a.hunt && a.hunt.run, up = walks ? !!runs || moving && (a.id * 0.37 + (w.trip || 0) * 0.618) % 1 < U.share : U.clips.includes(strip);
  w.going = moving;
  if (w.up === undefined) w.up = up;
  if (w.up !== up) { w.up = up; w.turn = moving && went || (strip === "lie" || strip === "rest") && frame > 1 ? undefined : animT; }
  const p = w.turn === undefined ? 1 : (animT - w.turn) / (U.rise.s * (moving ? 0.5 : 1));   // quicker on the move, or its feet slide
  if (p < 1) { const n = Math.floor(p * U.rise.frames); return ["rise", up ? n : U.rise.frames - 1 - n]; }
  w.turn = undefined;
  return [walks && up ? U.strip : strip, frame];
}
// One that goes by kicks (data darts): the frame for so many minutes into one.
function kickFrame(sp, t) {
  let f = 0;
  for (const [n, mins] of sp.kick) { if (t < mins) return f + Math.floor(t / mins * n); f += n; t -= mins; }
  return f - 1;
}
// How far off the bottom a bottom dweller is, 0 to 1: one that goes by kicks floats up and settles again.
const ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
function offBottom(a) {
  const D = SPECIES[a.sp].darts, sp = spriteOf(a.sp); if (!D || !sp.afloat) return 0;
  const run = a.hunt || !a.kick, w = walked.get(a); if (run && !(w && a.path && a.path.length)) return 0;
  const t = run ? kickTime(D, (w.d / sp.cycle) % 1) : a.kick.t, [up, top, sink, down] = sp.afloat;
  return ease((t - up) / (top - up)) * (1 - ease((t - sink) / (down - sink)));
}
// Moving through water, a sprite with a swim strip swims instead of walking (the Tiktaalik), on the same distance.
function swimFrame(sp, w) {
  return Math.floor((w.d / sp.swim.cycle) * sp.swim.frames) % sp.swim.frames;
}

// The part of the map an animal's picture covers, in map pixels: [left, top, right, bottom]. For taps.
export function bodyBox(a) { const [u, y] = driftOf(a), x = u + (a.within || 0) * (a.gone || 0) * TILE, b = simBox(a); const d = y + sunkOf(a); return [b[0] + x, b[1] + d, b[2] + x, b[3] + d]; }   // a swimmer in a sea pen drifts about, one in fresh water sits low
function simBox(a) {
  const sp = spriteOf(a.sp), k = sp.scale || 1, b = sp.box[(a.face || 1) > 0 ? "east" : "west"], x = a.x * TILE - sp.anchor[0] * k, y = a.y * TILE - sp.anchor[1] * k;
  return [x + b[0] * k, y + b[1] * k, x + b[2] * k, y + b[3] * k];
}

// What an animal shows now: { im, src, off } as in art.js (its standing picture while its own sheet loads), a key for that very frame, the way it faces, and how far down it's lying (0 to 1). im is null until there's something to show.
function poseOf(a, sp, wet) {
  const moving = a.path && a.path.length > 0, w = walkState(a, sp), facing = facingOf(a, sp, w), f = walkFrame(a, sp, w);
  const D = SPECIES[a.sp].darts, run = a.hunt || a.from, kick = D && sp.kick && !run && a.kick, going = D && sp.kick && (kick ? kick.t >= 0 && (moving || !D.glide) : moving), stroke = going && kickFrame(sp, kick ? kick.t : run ? kickTime(D, (w.d / sp.cycle) % 1) : D.from || 0);
  if (going) { w.calm = animT; w.stroke = stroke; }   // hanging still starts from the pose the kick leaves it in
  const calm = () => Math.floor(((animT - (w.calm || 0)) / sp.idle.s * sp.idle.frames + (sp.idle.into ? sp.idle.into[w.stroke || 0] : sp.idle.from)) % sp.idle.frames), still = () => { const s = stillFrame(a, sp, w); return s[0] === "idle" && D && w.calm !== undefined ? ["idle", calm()] : s; };
  const [strip, frame] = onLegs(a, sp, w, moving, going ? ["walk", stroke] : kick && !D.glide ? ["idle", calm()] : !moving ? still() : wet && sp.swim ? ["swim", swimFrame(sp, w)] : ["walk", f]);
  w.fresh = false;
  const [W, H] = frameSize(sp), clip = strip !== "stand" && clipFrame(sp.name, strip, frame, facing === "west", W), path = `art/animals/${sp.name}-${clip ? strip : "stand"}-${facing}.png`;
  return { ...clip || { im: rawImg(path), src: [0, 0, W, H], off: [0, 0] }, key: path + (clip ? frame : 0), facing, down: !clip ? 0 : strip === "rest" ? 1 : strip === "lie" ? frame / (sp.lie.frames - 1) : 0 };
}
function frameSize(sp) { return Array.isArray(sp.frame) ? sp.frame : [sp.frame, sp.frame]; }
// At something to glide at (data glide: a bubble jet, a floating block) it goes in till its nose is there and out again, bobbing; away from it, what's left of that fades. In screen pixels.
const glides = new WeakMap();
function glide(a, sp, z) {
  const b = toys.get(a), at = b && swims.has(a) && !SPECIES[a.sp].seabed && BUILDINGS[b.type].glide; let s = glides.get(a);
  if (!s) { if (!at) return [0, 0]; glides.set(a, s = { x: 0, y: 0, t: animT, from: animT }); }
  const dt = Math.min(0.25, animT - s.t); s.t = animT;
  if (at && !s.on) s.from = animT;
  s.on = !!at; let x = 0, y = 0;
  if (at) {
    const east = (a.face || 1) > 0, box = sp.box[east ? "east" : "west"], nose = a.x * TILE + ((east ? box[2] : box[0]) - sp.anchor[0]) * (sp.scale || 1), far = (b.x + BUILDINGS[b.type].w / 2) * TILE + (east ? at.past : -at.past) - nose;
    const mouth = a.y * TILE + sunkOf(a) - (sp.anchor[1] - (box[1] + box[3]) / 2) * (sp.scale || 1), down = at.up ? Math.max(0, Math.min(32, (b.y + BUILDINGS[b.type].h) * TILE - at.up - mouth)) : 0, near = 0.5 - 0.5 * Math.cos((animT - s.from) * 1.5);
    x = Math.max(-40, Math.min(40, far)) * near; y = down * near + Math.sin(animT * 2.8 + a.id) * 2;
  }
  s.x += (x - s.x) * Math.min(1, dt * 5); s.y += (y - s.y) * Math.min(1, dt * 5);
  if (!at && Math.abs(s.x) < 0.5 && Math.abs(s.y) < 0.5) { glides.delete(a); return [0, 0]; }
  return [Math.round(s.x) * z, Math.round(s.y) * z];
}
// A shelter's picture without its doorway and what's outside it, kept for each picture (snow on it makes another).
const wallsOf = new WeakMap();
function wallOf(def) {
  const im = spriteImg(def.sprite), mask = rawImg(def.den.mask); if (!im || !mask) return null;
  if (!wallsOf.has(im)) {
    const c = document.createElement("canvas"); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    const q = c.getContext("2d"); q.drawImage(im, 0, 0); q.globalCompositeOperation = "destination-out"; q.drawImage(mask, 0, 0); wallsOf.set(im, c);
  }
  return wallsOf.get(im);
}
// One going in or out of a shelter: where it has got to, walking, and only the part of it that's still outside the doorway's dark.
const goers = new WeakMap();
// over: with the wall round the doorway (mask) laid back over it.
function throughDoor(q, state, a, sx, sy, z, over, draw) {
  const b = byId(state.buildings, a.den); if (!b) return;
  if (!goers.has(a)) goers.set(a, {});
  const m = Object.assign(goers.get(a), a, { x: a.x + a.within * a.gone, path: [0], act: "wander" }), line = Math.round(sx(doorLine(b)));
  q.save(); q.beginPath(); q.rect(doorway(b) > 0 ? line : line - 9999, -9999, 9999, 99999); q.clip(); draw(m); q.restore();
  const def = posed(BUILDINGS[b.type], b.rot), wall = over && def.den.mask && wallOf(def); if (wall) { q.globalAlpha = fades.get(b) ?? 1; drawPlant(q, def, sx(b.x), sy(b.y), TILE * z, z, doorway(b) < 0 ? 1 : 0, wall); q.globalAlpha = 1; }
}
function shadeAnimal(q, a, fx, fy, z, wet) {
  const sp = spriteOf(a.sp), len = displayPx(SPECIES[a.sp].len), pose = poseOf(a, sp, wet);
  if (!pose.im) { castBox(q, fx, fy, len, len * 0.42, z); return; }
  const [w, h] = frameSize(sp), scale = sp.scale || 1; fx += glide(a, sp, z)[0];
  if (swimming(a)) return;
  const line = sp.anchor[1] - Math.round(sunkOf(a) / 2) * 2 / scale, [u, v, sw, sh] = pose.src, tall = Math.min(sh, Math.round(line - pose.off[1])); if (tall <= 0) return;   // wading, only what's out of the water throws one; a swimmer throws none
  castAnimal(q, { key: pose.key + (tall < sh ? "/" + tall : ""), im: pose.im, src: [u, v, sw, tall], off: pose.off, w, h, anchor: [sp.anchor[0], line], scale }, fx, fy, z);
}
function drawAnimal(ctx, a, fx, fy, z, sel, wet) {
  const s = SPECIES[a.sp], sp = spriteOf(a.sp);
  const pose = poseOf(a, sp, wet), { facing, src: [, , w, h], off: [ox, oy] } = pose; let { im, src: [u, v] } = pose;
  const dirty = im && a.mud && muddied(a, sp, im, pose.src, pose.off, facing, pose.down); if (dirty) { im = dirty; u = v = 0; }
  if (im) {
    // scale: the sprite drawn smaller than its pixels (a drawing too big for the size curve). Crisp from zoom 2;
    // at zoom 1 its pixels are under a screen pixel, so that one draw is smoothed instead of dropping every other one.
    const at = toys.get(a), [gx, gy] = glide(a, sp, z); fx += gx; fy += gy;
    const k = z * (sp.scale || 1);
    const x = fx - sp.anchor[0] * k, y = fy - sp.anchor[1] * k, [b0, b1, b2, b3] = sp.box[facing];
    if (k < 1) ctx.imageSmoothingEnabled = true;
    const rock = shaking(a) ? Math.sin(animT * 26) * 2.6 : at && BUILDINGS[at.type].rubs ? Math.sin(animT * 3.4 + a.id) * 2.4 : 0;
    if (!rock) ctx.drawImage(im, u, v, w, h, x + ox * k, y + oy * k, w * k, h * k);
    else for (let n = 0, deep = Math.max(1, Math.ceil((sp.anchor[1] - b1) / 4)); n * deep < oy + h; n++) {   // rubbing, or shaking itself: its body rocks over its planted feet, in bands
      const top = Math.max(oy, n * deep), tall = Math.min((n + 1) * deep, oy + h) - top, up = Math.max(0, Math.min(1, (sp.anchor[1] - n * deep - deep) / (sp.anchor[1] - b1)));
      if (tall > 0) ctx.drawImage(im, u, v + top - oy, w, tall, x + ox * k + Math.round(rock * up) * z, y + top * k, w * k, tall * k);
    }
    ctx.imageSmoothingEnabled = false;
    if (a.escaped || sel) { ctx.strokeStyle = a.escaped ? "#ff3a2a" : "#ffffff"; ctx.lineWidth = 1;
      ctx.strokeRect(x + b0 * k - 2, y + b1 * k - 2, (b2 - b0) * k + 4, (b3 - b1) * k + 4); }
    return;
  }
  drawBlock(ctx, a, s, fx, fy, z, sel);
}

// An animal with a scene of its own, and whoever it has (a species' snatch.scene). False until the pictures are in.
const SCENES = { eat: [name => rawImg(snatchSheet(name)), drawSnatch], slam: [() => rawImg(SLAM.path), drawSlam], swat: [swatReady, drawSwat], butt: [buttReady, drawButt], pounce: [pounceReady, drawPounce], plow: [plowReady, drawPlow], thresh: [threshReady, drawThresh], drag: [dragReady, drawDrag], strike: [strikeReady, drawStrike], fish: [fishReady, drawFish], chomp: [chompReady, drawChomp, chompStart], thrash: [thrashReady, drawThrash, thrashStart], crunch: [crunchReady, drawCrunch, crunchStart], roll: [rollReady, drawRoll, rollStart], hook: [hookReady, drawHook, hookStart] };
const sceneOf = sp => { const [ready, draw] = SCENES[SPECIES[sp].snatch.scene], name = spriteOf(sp).name; return [() => ready(name), draw]; };
function drawEating(ctx, state, c, a, fx, fy, z) {
  const name = spriteOf(a.sp).name, who = c.victim || [...state.guests, ...state.staff].find(m => m.id === c.who), [ready, draw] = sceneOf(a.sp), im = ready(), sheet = who && (who.role ? "staff" : "guests"), people = who && rawImg(`art/people/${sheet}.png`);
  if (!im || !people) return false;
  draw(ctx, name, (SPECIES[a.sp].snatch.mins - c.t) / 2, im, people, who.role ? null : rawImg("art/people/guests-pose.png"), who.role ? staffRow(who.role, who.look) : guestLook(who.id), fx, fy, z, (a.face || 1) > 0, Math.abs(a.x - c.x));
  return true;
}
// The same in a tank (chomp.js, thrash.js, crunch.js, roll.js, hook.js), inside its water. apart: how far they were drawn from it just before, so nobody jumps as it starts.
const apart = new WeakMap();
function clearFor(state, a) { const c = a.act === "snatch" && state.scraps.find(c => c.a === a.id && c.leap && c.stage !== "after"); return !c ? 0 : c.stage === "strike" ? Math.max(0, 1 - c.t) * 0.4 : Math.min(1, 0.4 + (SPECIES[a.sp].snatch.mins - c.t) * 0.8, c.t); }
function drawChomping(q, state, c, a, fx, fy, z) {
  const who = c.victim || state.staff.find(m => m.id === c.who), im = rawImg("art/people/divers.png"), name = spriteOf(a.sp).name, [ready, draw, start] = SCENES[SPECIES[a.sp].snatch.scene]; if (!who || !im || !ready(name)) return false;
  const way = a.face || 1, [u, v] = apart.get(c) || [way * start[0], start[1]];
  draw(q, name, (SPECIES[a.sp].snatch.mins - c.t) / 2, im, who.look || 0, fx, fy, z, way > 0, Math.abs(a.x - c.x), c.leap, [way * u - start[0], v - start[1]]);
  return true;
}
// The air tank one of them spat out: from where its mouth was then, on its own once it has swum off (scrap.stage "after"). It turns before the glass.
const spat = new WeakMap();
function drawSpat(q, world, c, id, cam) {
  const { state, derived } = world, g = state.grid, z = cam.zoom, S = SPECIES[c.sp].snatch, s = (S.mins + (c.stage === "after" ? S.after : 0) - c.t) / 2 - thrashSpit; if (c.stage === "strike" || s < 0) return;
  const way = c.to[2], x = c.x + way * c.leap, wet = (u, v) => u >= 0 && v >= 0 && u < g.w && v < g.h && derived.exOf[Math.floor(v) * g.w + Math.floor(u)] === id && !!g.water[Math.floor(v) * g.w + Math.floor(u)]; if (!wet(x, c.y)) return;
  if (!spat.has(c)) {
    const a = c.stage === "after" ? null : byId(state.animals, c.a), row = c.y - 2.3; let ahead = 0, above = 0; while (ahead < 14 && wet(x + way * (ahead + 0.5), row)) ahead += 0.5; while (above < 9 && wet(x + way * 6, c.y - above - 0.5)) above += 0.5;
    spat.set(c, { at: a ? driftOf(a) : [0, 0], ahead: ahead * TILE, above: above * TILE });
  }
  const { at: [u, v], ahead, above } = spat.get(c); drawAirTank(q, s, Math.round((x * TILE + u - cam.x) * z), Math.round((c.y * TILE + v - cam.y) * z), z, way > 0, ahead, above);
}
// A hunt's end or a fight: the cloud, and whoever's head or tail is out of it just now.
let dyed = null;
function drawScrap(ctx, state, c, fx, fy, z, wet, water) {
  const pair = [c.a, c.b].map(id => byId(state.animals, id));
  if (closed(c)) for (const p of glimpses(c, pair, animT)) {
    const sp = spriteOf(p.m.sp);
    const { tip, cut, mid } = reach(c, pair, p), k = sp.scale || 1, east = p.face > 0, b = sp.box[east ? "east" : "west"], end = endOf(sp, east, p.head); if (end === null) continue;
    const x = tip - ((p.side > 0 ? b[2] : b[0]) - sp.anchor[0]) * k, y = mid - (end.mid - sp.anchor[1]) * k, tall = Math.ceil(end.half * k + 3) * z, at = fy + Math.round(mid) * z;   // its feet, so its tip and its height land there
    const line = fx + Math.round(cut) * z, m = { ...p.m, face: p.face, path: [], fx: 0, fy: 0, act: "scrap" };
    ctx.save(); ctx.beginPath(); ctx.rect(p.side > 0 ? line : line - 999 * z, at - tall, 999 * z, 2 * tall); ctx.clip();
    const X = fx + Math.round(x) * z, Y = fy + Math.round(y) * z;
    if (!water) drawAnimal(ctx, m, X, Y, z, false, wet);
    else {   // in a tank: with the water's color over it
      const w = 480 * z, h = 300 * z; dyed = dyed || document.createElement("canvas"); if (dyed.width !== w || dyed.height !== h) { dyed.width = w; dyed.height = h; }
      const q = dyed.getContext("2d"); q.clearRect(0, 0, w, h); q.imageSmoothingEnabled = false; drawAnimal(q, m, w / 2, h * 0.7, z, false, wet);
      q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.4; q.fillStyle = `rgb(${water[1].map(Math.round)})`; q.fillRect(0, 0, w, h); q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
      ctx.drawImage(dyed, X - w / 2, Y - h * 0.7);
    }
    ctx.restore();
  }
  drawCloud(ctx, c, pair, fx, fy + 3 * z, z, animT, wet);
}
// Where its head or the tip of its tail is in its picture: the middle row, and rows to either side of that.
const ends = new Map();
function endOf(sp, east, head) {
  const key = sp.name + east + head; if (ends.has(key)) return ends.get(key);
  const im = rawImg(`art/animals/${sp.name}-stand-${east ? "east" : "west"}.png`); if (!im) return null;
  const b = sp.box[east ? "east" : "west"], w = Math.max(3, Math.round((b[2] - b[0]) * 0.18)), h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
  const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, -(east === head ? b[2] - w : b[0]), 0);
  const px = q.getImageData(0, 0, w, h).data, tip = east === head ? w - 1 : 0, step = tip ? -1 : 1; let top = -1, low = -1;
  // Inward from the tip, keeping to what joins on to it: a foot or a sail in the same columns isn't part of the head.
  for (let x = tip, was = null; x >= 0 && x < w; x += step) {
    let run = null, from = -1;
    for (let y = 0; y <= h; y++) {
      const on = y < h && px[(y * w + x) * 4 + 3] > 128;
      if (on && from < 0) from = y;
      if (!on && from >= 0) { if (was ? from <= was[1] + 1 && y - 1 >= was[0] - 1 : !run) run = run ? [run[0], y - 1] : [from, y - 1]; from = -1; }
    }
    if (!run) { if (was) break; continue; }
    if (top < 0) [top, low] = run; else { top = Math.min(top, run[0]); low = Math.max(low, run[1]); }
    was = run;
  }
  ends.set(key, { mid: (top + low) / 2, half: (low - top) / 2 }); return ends.get(key);
}

// An animal whose picture is still loading: a stepped side-on block body with a head,
// sized by the display curve, facing its way.
function drawBlock(ctx, a, s, fx, fy, z, sel) {
  const len = displayPx(s.len) * z, h = Math.max(3 * z, Math.round(len * 0.42)), dir = a.face || 1;
  const x = Math.round(fx - len / 2), y = Math.round(fy - h);
  ctx.fillStyle = s.color; ctx.fillRect(x, y + h * 0.25, len, h * 0.55);                      // body
  ctx.fillStyle = shade(s.color, 0.2); ctx.fillRect(x, y + h * 0.25, len, Math.max(z, h * 0.12));   // lit back
  const hw = Math.max(2 * z, len * 0.22);
  ctx.fillStyle = shade(s.color, -0.1); ctx.fillRect(dir > 0 ? x + len - hw * 0.4 : x - hw * 0.6, y, hw, h * 0.45);   // head
  ctx.fillStyle = shade(s.color, -0.3);
  for (const lx of [0.15, 0.7]) ctx.fillRect(x + len * lx, y + h * 0.8, Math.max(z, len * 0.1), h * 0.2);  // legs
  if (a.escaped || sel) { ctx.strokeStyle = a.escaped ? "#ff3a2a" : "#ffffff"; ctx.lineWidth = 1; ctx.strokeRect(x - 2, y - 2, len + 4, h + 4); }
}
// Under the arch: behind its sign, and in front of whoever is further in.
function behindArch(state, y) {
  const arch = state.buildings.find(b => BUILDINGS[b.type].gate); return arch ? Math.min(y, arch.y - 0.01 / (1 + Math.max(0, y - arch.y))) : y;
}
// It's dark in a ticket booth: what shows through its windows behind whoever is in there.
function drawWindows(ctx, def, px, py, z) {
  const { apart, w, up: [lo, hi] } = def.windows; ctx.fillStyle = "#3a2018";
  for (const k of [-0.5, 0.5]) ctx.fillRect(px + (def.w * TILE / 2 + k * apart - w / 2) * z, py + (def.h * TILE - hi) * z, w * z, (hi - lo) * z);
}
// Where a building's picture is on the map, in map px (what drawBuilding does), or null without one.
export function pictureOf(b) {
  const def = BUILDINGS[b.type], rot = def.still ? 0 : b.rot || 0, path = rot === 0 ? def.sprite : rot === 2 ? def.spriteBack : def.spriteSide, im = path && !def.plant && !def.frames && rawImg(path); if (!im) return null;
  const [bw, bh] = bldSize(def, rot), k = def.natural ? 1 : bw * TILE / im.naturalWidth, w = im.naturalWidth * k, h = im.naturalHeight * k;
  return { path, im, k, flip: rot === 3 || !!flips.get(b), x: b.x * TILE + (def.natural ? Math.floor((bw * TILE - w) / 2) : 0), y: (b.y + bh) * TILE - h, w, h };
}
// Which of a picture's pixels are there: 2 drawn, 1 a gap with some of it on both sides (a window, between a tower's legs), 0 past its edge.
const masks = new Map();
function maskOf(path, im) {
  if (masks.has(path)) return masks.get(path);
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
  const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, 0);
  const px = q.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let l = w, r = -1; for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 127) { out[y * w + x] = 2; l = Math.min(l, x); r = x; }
    for (let x = l; x < r; x++) out[y * w + x] ||= 1;
  }
  masks.set(path, out); return out;
}
// The building whose picture is at a spot on the map (map px), the nearest first: { b, solid }, solid when it's drawn right there and not
// a gap in it or faded. Not what's in the pens, nor the entrance: those go by their tiles.
export function buildingUnder(state, x, y) {
  let hit = null;
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type]; if (def.plant || def.inside || def.fixed || hit && b.y < hit.b.y) continue;
    const p = pictureOf(b); if (!p || x < p.x || x >= p.x + p.w || y < p.y || y >= p.y + p.h) continue;
    const u = Math.floor((x - p.x) / p.k), v = Math.floor((y - p.y) / p.k), at = maskOf(p.path, p.im)[v * p.im.naturalWidth + (p.flip ? p.im.naturalWidth - 1 - u : u)];
    if (at) hit = { b, solid: at === 2 && (fades.get(b) ?? 1) === 1 };
  }
  return hit;
}
// Whoever minds a food cart (one) or a stand (two), behind the counter: they bob while they serve and look about when nobody's there. Drawn before the cart,
// whose picture has a hole there. From behind there's a wall. art/people/vendors.png: a row a face, side (east) and front.
function drawVendor(ctx, b, px, py, z, t) {
  const def = BUILDINGS[b.type], im = spriteImg("art/people/vendors.png"), rot = def.still ? 0 : b.rot || 0, [w, h] = bldSize(def, rot), n = def.vendor, apart = def.windows ? def.windows.apart : 20; if (!im || rot === 2) return;
  for (let k = 0; k < n; k++) {
    const T = t + k * 3.1, busy = !!(b.desks && b.desks[k]), q = (T + b.id * 1.7) % 9, glance = busy || q < 5 || q > 6.2 && q < 7.5 ? 0 : q < 6.2 ? 1 : -1;
    const dir = rot === 0 ? glance : (rot === 3 ? 1 : -1) * (glance < 0 ? 0 : 1), bob = busy && Math.floor(T * 2.5) % 2 ? 1 : 0;
    const look = (b.id * 7 + k * 3) % (im.naturalHeight / PERSON.h), out = n > 1 ? (rot ? 12 - k * 9 : 0) : 3, lean = rot === 1 ? -out : rot === 3 ? out : n > 1 ? (k - 0.5) * apart : 0;
    ctx.save(); ctx.translate(px + Math.floor(w * TILE / 2 + lean) * z, py + (h * TILE - PERSON.h + bob + (def.windows ? 0 : n > 1 ? 3 : rot ? -3 : 0)) * z);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, dir ? 0 : PERSON.w, look * PERSON.h, PERSON.w, 21, -PERSON.w / 2 * z, 0, PERSON.w * z, 21 * z);
    ctx.restore();
  }
}
// People: art/people/guests.png and staff.png (tools/sprites/people.py), one row a look and 27 columns: side (east; west
// mirrors it), front and back, each standing then 8 walking frames. The frame follows the distance walked, like the animals'.
const PERSON = { w: 24, h: 36, foot: 35, frames: 8, cycle: 1.6 };
// A member of staff on the map, in map pixels, for taps and the marks around whoever's picked.
export const personBox = (m, state) => { const up = m.role && state && climbOf(state.grid, m); if (up) return [up.x - 8, up.y - 32, up.x + 8, up.y + 1]; if (divers.has(m)) { const [u, v] = driftOf(m), b = diverBox(m); return [b[0] + u, b[1] + v, b[2] + u, b[3] + v]; } const at = state && spotOf(state, m) || m; return [at.x * TILE - 8, at.y * TILE - PERSON.foot + KID_SHORT[m.kid || 0], at.x * TILE + 8, at.y * TILE + 1]; };
const SINK = [3, 3, 3];   // how much lower they are sitting than standing
const KID_STEP = [1, 0.6, 0.45];   // a kid's stride against a grown up's
const steps = new WeakMap();
const POSES = ["point", "photo", "cheer", "cry"];   // the order in guests-pose.png
// What a guest has on and in their hand: the umbrella while it's wet, else a balloon, else a plushie.
function carried(state, m, sky) {
  if (m.plan === "protest") { const e = state.exhibits.find(e => e.id === m.at); return { does: null, balloon: null, up: signOf(Math.floor(hash(m.id, 41) * 64), e && e.protest ? e.protest.about : "sad"), hat: -1 }; }
  const own = m.own || {}, pick = (k, n) => Math.floor(hash(m.id, k) * n);
  const up = hasUmbrella(m) && brollyUp(m.id, sky) ? { kind: "umbrella", k: own.umbrella ? UMBRELLAS.length - 1 : pick(9, UMBRELLAS.length - 1) } : eating(state, m) ? { kind: "food", k: m.had.type } : own.balloon ? { kind: "balloon", k: pick(21, BALLOONS.length) } : own.plush ? { kind: "plush", k: own.plush } : own.fossil ? { kind: "fossil", k: pick(61, FINDS) } : null;
  const does = momentOf(state, m, !up ? 2 : up.kind === "plush" ? 1 : 0);
  return { does, balloon: up && up.kind === "food" && own.balloon ? { kind: "balloon", k: pick(21, BALLOONS.length) } : null, up: does && does.pose && does.pose !== "point" ? null : up, hat: own.hat ? pick(23, HATS.length - (m.kid ? 1 : 0)) : -1 };
}
// Down in the fossil dig: the shovel in their hands, or what they've found.
// The playground somebody is on, and how far down its moving parts have each of its spots.
const kidIn = (state, m) => { const b = m.stage === "desk" && byId(state.buildings, m.shop); return b && BUILDINGS[b.type].gear ? b : null; }, carries = new WeakMap();
function digging(has, { walk, found, dig }, m) {
  has.walk = walk; if (walk !== undefined) return;
  Object.assign(has, { up: null, balloon: null, does: found ? { pose: "cheer", hop: true } : null, find: found ? Math.floor(hash(m.id, 61) * FINDS) : -1, hole: found ? 0 : dig, dig: !found });
}
const KNEEL = [5, 3, 2], FOLD = "art/people/guests-dig.png";   // how far they sink on their knees (people.py)
function drawDigger(ctx, m, face, z, row, has, animT) {
  const t = (animT * 0.9 + m.id * 0.37) % 1, im = spriteImg(FOLD); if (!im) return;
  drawHole(ctx, m.id, 0, 0, face, z, has.hole); ctx.save(); if (face < 0) ctx.scale(-1, 1);
  ctx.drawImage(im, (t < 0.5 ? 0 : 1) * PERSON.w, row * PERSON.h, PERSON.w, PERSON.h, -PERSON.w / 2 * z, -PERSON.foot * z, PERSON.w * z, PERSON.h * z);
  if (has.hat >= 0) { ctx.translate(z, KNEEL[m.kid || 0] * z); drawHat(ctx, has.hat, 0, 0, m.kid || 0, z); }
  ctx.restore(); if (t > 0.5) drawSand(ctx, 0, 0, face, z, (t - 0.5) * 2);
}
function drawPerson(ctx, m, fx, fy, z, sheet, row, stillDir, has, animT = 0) {
  let w = steps.get(m);
  if (!w) steps.set(m, w = { x: m.x, y: m.y, d: 0 });
  w.d += Math.hypot(m.x - w.x, m.y - w.y); w.x = m.x; w.y = m.y;
  const walk = has ? has.walk : undefined, moving = walk !== undefined || !!m.backs || (m.going ?? (m.path && m.path.length > 0)), [dx, dy] = ((!moving || walk !== undefined) && stillDir) || [m.fx, m.fy];
  const view = dx ? 0 : dy < 0 ? 2 : 1, f = moving ? 1 + Math.floor(((walk ?? w.d) / (PERSON.cycle * KID_STEP[m.kid || 0])) * PERSON.frames) % PERSON.frames : 0;
  const does = has && has.does, pose = does && does.pose ? POSES.indexOf(does.pose) : -1, hop = does && does.hop ? Math.round(Math.abs(Math.sin(animT * 7 + m.id)) * 4) : 0, posed = pose >= 0 && spriteImg("art/people/guests-pose.png");
  const sit = has && has.sit && spriteImg("art/people/guests-sit.png"), im = sit || posed || has && has.up && spriteImg(`art/people/${sheet}-hold.png`) || spriteImg(`art/people/${sheet}.png`);
  if (!im) return;
  ctx.save(); ctx.translate(fx, fy);
  if (has && has.dig) { drawDigger(ctx, m, dx, z, row, has, animT); ctx.restore(); return; }
  if (view ? does && does.pose === "point" && does.left : dx < 0) ctx.scale(-1, 1);
  if (hop) ctx.translate(0, -hop * z);
  if (does && does.flash && view === 2) drawFlash(ctx, view, m.kid || 0, z);   // lights up around their head
  ctx.drawImage(im, (sit ? (has.up || has.grip ? 3 : 0) + view : posed ? pose * 3 + view : view * 9 + f) * PERSON.w, row * PERSON.h, PERSON.w, PERSON.h, -PERSON.w / 2 * z, -PERSON.foot * z, PERSON.w * z, PERSON.h * z);
  if (sit) ctx.translate(0, SINK[m.kid || 0] * z);
  if (has && has.hat >= 0) drawHat(ctx, has.hat, view, f, m.kid || 0, z);
  if (does && does.flash && view !== 2) drawFlash(ctx, view, m.kid || 0, z);
  if (does && does.pose === "cry" && view !== 2) drawTears(ctx, m.kid || 0, z, animT);
  if (has && has.find >= 0) ctx.drawImage(fossil(has.find), -4 * z, (-38 + KID_SHORT[m.kid || 0]) * z, 8 * z, fossil(has.find).height * z);
  if (has && has.balloon) drawHeld(ctx, has.balloon, view, f, m.kid || 0, z, Math.sin(animT * 1.3 + m.id));
  if (has && has.up) drawHeld(ctx, has.up, view, f, m.kid || 0, z, Math.sin(animT * (has.up.kind === "sign" ? 3 : 1.3) + m.id));
  ctx.restore();
}
// Which way a guest who has stopped looks: at the exhibit it watches, or the building it uses; otherwise wherever it last walked.
function watchDir(state, derived, gst) {
  if (gst.plan === "protest" && !gst.going) return gst.look;
  if (gst.going || (gst.path && gst.path.length) || !["watch", "use", "wait", "read"].includes(gst.plan)) return null;
  if (gst.look) return gst.look;
  const g = state.grid, x = Math.floor(gst.x), y = Math.floor(gst.y);
  const hit = ([dx, dy]) => {
    const X = x + dx, Y = y + dy;
    if (X < 0 || Y < 0 || X >= g.w || Y >= g.h) return false;
    return gst.plan !== "watch" ? g.struct[Y * g.w + X] === S_BUILDING : isWall(g, X, Y) && derived.exOf[(Y + dy) * g.w + X + dx] === gst.at;
  };
  return [[0, -1], [1, 0], [-1, 0], [0, 1]].find(hit) || null;
}
const isWall = (g, x, y) => g.struct[y * g.w + x] === S_FENCE;
