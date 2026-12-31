"""The dino carousel. The dinosaurs are little carved figures built out of balls in three dimensions and rendered at game
pixels from every heading, so they turn as they go round. The roof and the deck are painted by angle, so they turn too.

  python3 tools/sprites/carousel.py      then sheets.py: it writes art/rides/ and art/buildings/carousel*.png
"""
import math, os
from PIL import Image
from carts import CREAM, EDGE, HI, LOW, OL, PANEL, ROOT, WOOD, STONE, STONE2, hx

TILT = 0.34      # how far we look down: a circle is this much as tall as it is wide
FLAT = math.sqrt(1 - TILT ** 2)
TURNS = 24      # headings drawn, from east, turning away from us (north next)
CW, CH, CX, CY = 52, 50, 26, 40      # a dino's cell, and where the foot of its pole is
SADDLE = 14      # px up the pole

# Each part: its color and balls (forward, right, up, radius) joined up. Mirrored parts are given once, with `both`.
LONGNECK = [("a", [(-6, 0, 9, 4.6), (0, 0, 9.5, 5.4), (6, 0, 9.5, 4.6)]), ("a", [(6, 0, 11, 3.8), (10, 0, 16, 2.7), (12, 0, 22, 2.2), (12.5, 0, 25, 2.2)]),
            ("a", [(12.5, 0, 25.5, 2.7), (16.5, 0, 24.5, 2)]), ("a", [(-8, 0, 9.5, 3.8), (-14, 0, 9, 2.2), (-19, 0, 11.5, 1)]),
            ("a*", [(6, 3, 7, 2.3), (7.5, 3.4, 1.8, 1.9)]), ("a*", [(-6, 3, 7, 2.5), (-7.5, 3.4, 1.8, 2)]), ("k*", [(14.2, 2.4, 26, .8)]), ("d*", [(3, 4, 12.6, .9)]), ("d*", [(-6, 3.4, 12, 1)]), ("d", [(9, -2.3, 17, .8)])]
THREEHORN = [("a", [(-6, 0, 9.5, 4.8), (0, 0, 10, 5.5), (5, 0, 9.5, 4.8)]), ("a", [(-8, 0, 9, 3.6), (-13, 0, 6.5, 2), (-16, 0, 5, 1)]),
             ("a", [(10, 0, 10, 4), (14, 0, 8.2, 2.8), (16.5, 0, 7, 1.7)]), ("d", [(7.5, y, 14.5 - abs(y) * .42, 2.1) for y in (-6, -4, -2, 0, 2, 4, 6)]), ("w", [(6.8, y, 17.2 - abs(y) * .55, .8) for y in (-7, -3.5, 0, 3.5, 7)]),
             ("w*", [(12, 2, 13, 1.2), (16.5, 2.8, 17, .6)]), ("w", [(16, 0, 9.5, 1), (17.5, 0, 12, .5)]), ("a*", [(5.5, 3.2, 7, 2.4), (6, 3.6, 1.8, 2)]), ("a*", [(-6, 3.2, 7, 2.6), (-7, 3.6, 1.8, 2.1)]), ("k*", [(13, 3, 10.8, .8)])]
RAPTOR = [("a", [(-4, 0, 11, 4), (1, 0, 11.5, 4.6), (5, 0, 12.5, 3.6)]), ("a", [(5, 0, 13.5, 3), (9, 0, 17.5, 2.3), (10, 0, 20, 2.3)]), ("a", [(10.5, 0, 21, 3), (14, 0, 20.3, 2.3), (17.5, 0, 19.5, 1.6)]),
          ("a", [(-6, 0, 11.5, 3), (-12, 0, 13, 1.9), (-19, 0, 15.5, .8)]), ("a*", [(-2, 3, 9, 2.7), (-4.5, 3.4, 5, 1.5), (-2, 3.4, 1.6, 1.3)]), ("d*", [(-2, 3.4, 1.2, 1.2), (1, 3.6, 1, .9)]),
          ("a*", [(7, 2.8, 10.5, 1.1), (9.5, 3, 8.6, .8)]), ("d", [(8.6, 0, 22.5, .9), (10, 0, 24, 1), (7.5, 0, 20.5, .8)]), ("k*", [(12.4, 2.4, 21.6, .8)]), ("d", [(-9, 0, 14.6, .8), (-5, 0, 14.9, .8)]), ("w*", [(14, 1.7, 18.5, .5), (17, 1.1, 18.2, .5)])]
SEAT = [("s", [(-3.4, 0, 14, 2.6), (0, 0, 13.2, 3), (3, 0, 13.6, 2.6)]), ("g*", [(0, 5.2, 11, 1), (0, 5.4, 8.5, 1)])]
RIDES = [(LONGNECK, "#4f94c8", "#2f5f94", "#d8402f"), (THREEHORN, "#e08436", "#9c3f28", "#3f7a4a"), (RAPTOR, "#6cab4c", "#e8c040", "#7a4aa0"),
         (LONGNECK, "#a878c4", "#6c4490", "#e8b030"), (THREEHORN, "#4fae9c", "#28705f", "#d8402f"), (RAPTOR, "#d85c54", "#f4c860", "#3f6fb0")]
tone = lambda c, f: tuple(max(0, min(255, round(v * f + (max(0, f - 1) * 70)))) for v in c[:3]) + (255,)


def balls(parts):
    for col, pts in parts:
        for side in ((1, -1) if col.endswith("*") else (1,)):
            for a, b in zip(pts, pts[1:] or pts):
                n = max(1, int(3 * math.dist(a[:3], b[:3])))
                for k in range(n + 1): t = k / n; f, r, u, q = (a[i] + (b[i] - a[i]) * t for i in range(4)); yield col[0], f, r * side, u, q


def carve(kind, turn):
    """One dinosaur facing `turn`: the whole of it, and just what is nearer to us than its rider."""
    parts, body, trim, saddle = RIDES[kind]; INK = {"a": hx(body), "d": hx(trim), "s": hx(saddle), "g": hx("#f0c850"), "w": hx("#fff4dc"), "k": hx("#1c1512")}
    a = 2 * math.pi * turn / TURNS; c, s = math.cos(a), math.sin(a); depth, px = {}, {}
    for col, f, r, u, q in balls(parts + SEAT):
        x, y = f * c + r * s, -f * s + r * c      # y: toward us
        u -= SADDLE; sx, sy, d = CX + x, CY - SADDLE - u * FLAT + y * TILT, y * FLAT + u * TILT
        for j in range(math.floor(sy - q), math.ceil(sy + q) + 1):
            for i in range(math.floor(sx - q), math.ceil(sx + q) + 1):
                nx, ny = (i + .5 - sx) / q, (j + .5 - sy) / q; m = nx * nx + ny * ny
                if m > 1 or not (0 <= i < CW and 0 <= j < CH): continue
                nz = math.sqrt(1 - m); z = d + nz * q + (.7 if col == "k" else 0)
                if z <= depth.get((i, j), -99): continue
                depth[i, j] = z; up = -ny * FLAT + nz * TILT; lit = up * .75 - nx * .45 + nz * .25
                px[i, j] = INK[col] if col in "k" else tone(INK[col], 1.22 if lit > .78 else 1 if lit > .05 else .76 if lit > -.45 else .6)
    whole = Image.new("RGBA", (CW, CH)); near = Image.new("RGBA", (CW, CH)); w, n = whole.load(), near.load(); out = {}
    for (i, j), col in px.items():
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (i + a, j + b)
            if q not in px: out[q] = max(out.get(q, -99), depth[i, j])
            elif depth[q] - depth[i, j] > 4: col = tone(col, .55)      # a leg or a neck in front of the rest
        w[i, j] = col
    for q, z in out.items():
        if 0 <= q[0] < CW and 0 <= q[1] < CH: w[q] = OL; depth[q] = z
    for q, z in depth.items():
        if z > 6.2: n[q] = w[q]
    return whole, near


# ---- the ride: the middle of its deck is at MX, MY ----
W, H, MX, MY = 116, 134, 58, 106
R, ORBIT, EAVE, PEAK, FALL = 55, 40, 62, 26, 5      # px: the deck, the dinosaurs' circle, the roof's edge above the deck, its height, and its valance
SLATS = 16      # stripes round the roof
GREEN, GREEN2, GREEN3 = hx("#6f8f44"), hx("#5e763b"), hx("#465a2c")


def deck(turn=0):      # turn: 0 to 1, one stripe on
    im = Image.new("RGBA", (W, H)); p = im.load(); ry = R * TILT
    for y in range(H):
        for x in range(W):
            dx, dy = (x + .5 - MX) / R, (y + .5 - MY) / ry; m = dx * dx + dy * dy
            if m <= 1:
                a = (math.atan2(dy, dx) / (2 * math.pi) * SLATS + turn) % 1; edge = m > .93
                p[x, y] = HI if edge and dy > -.2 else LOW if edge else PANEL if a < .07 / max(.25, math.sqrt(m)) * .6 else hx("#d99a5c") if int((math.atan2(dy, dx) / (2 * math.pi) * SLATS + turn) // 1) % 2 else hx("#cf8d50")
            elif abs(dx) <= 1 and dy > 0:
                k = y - math.floor(MY - .5 + ry * math.sqrt(1 - dx * dx))
                if k <= 3: p[x, y] = WOOD if k < 3 else LOW
                elif k == 4: p[x, y] = OL
                elif k <= 8: p[x, y] = OL if (x + (k > 6) * 5) % 11 == 0 else STONE if k in (5, 7) else STONE2
    outline(im); return im


def outline(im):
    p = im.load(); hit = [(x, y) for y in range(im.height) for x in range(im.width) if not p[x, y][3] and any(0 <= x + a < im.width and 0 <= y + b < im.height and p[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for q in hit: p[q] = OL


def drum():      # the pole in the middle, in timber, with mirrors on it
    im = Image.new("RGBA", (W, H)); p = im.load(); r = 11
    for x in range(MX - r, MX + r):
        d = (x + .5 - MX) / r; dip = round(r * TILT * math.sqrt(1 - d * d)); f = 1.12 if -.7 < d < -.35 else .74 if d > .6 else .88 if d > .3 or d < -.85 else 1
        for y in range(MY - EAVE - 6, MY + dip):
            up = MY + dip - y; c = WOOD if up < 5 or up % 26 in (0, 1, 2) else tone(CREAM, 1) if abs((d + 1) * 2 % 1 - .5) < .4 else PANEL
            if c == tone(CREAM, 1) and 4 < up % 26 < 24: c = hx("#a8d4dc") if (x + y) % 9 > 2 else hx("#d8f0f0")
            p[x, y] = tone(c, f)
    outline(im); return im


def roof(turn=0, glow=0):
    im = Image.new("RGBA", (W, H)); p = im.load(); r0, y0 = R + 2, MY - EAVE
    for y in range(H):
        for x in range(W):
            X, Y = x + .5 - MX, y + .5 - (y0 - PEAK)
            # the cone: at t down from the peak it's an ellipse t * r0 across, t * PEAK down; the nearer (larger) t is the side we see
            A = (r0 * TILT) ** 2 - PEAK ** 2; B = 2 * Y * PEAK; C = -(Y * Y) - (X * TILT) ** 2; D = B * B - 4 * A * C; best = None
            if D >= 0:
                for t in ((-B + math.sqrt(D)) / (2 * A), (-B - math.sqrt(D)) / (2 * A)):
                    if .02 <= t <= 1 and (best is None or t < best): best = t
            if best is not None:
                a = math.atan2((Y - best * PEAK) / TILT, X); k = a / (2 * math.pi) * SLATS + turn; lit = 1.1 if X < -r0 * .25 * best else .82 if X > r0 * .55 * best else 1
                near = min(k % 1, 1 - k % 1) * 2 * math.pi / SLATS * best * r0
                p[x, y] = tone(GREEN2 if int(k // 1) % 2 else CREAM, lit) if near > .5 or best < .2 else tone(GREEN3, lit)
    for x in range(MX - r0, MX + r0):      # the timber edge with its bulbs, and the valance under it, in the same stripes
        d = (x + .5 - MX) / r0; y1 = round(y0 + r0 * TILT * math.sqrt(1 - d * d)); a = math.acos(max(-1, min(1, d))); k = a / (2 * math.pi) * SLATS + turn; s = 1.08 if d < -.3 else .8 if d > .6 else 1
        for j in range(-3, 3): p[x, y1 + j] = OL if j in (-3, 2) else tone((EDGE, HI, WOOD, LOW)[j + 2], s)
        drop = FALL - (0 if .2 < k % 1 < .8 else 1 if .08 < k % 1 < .92 else 2)
        for j in range(3, 3 + drop): p[x, y1 + j] = tone(hx("#d32426") if int(k // 1) % 2 else CREAM, s * (.8 if j == 3 else 1))
    for n in range(SLATS * 2):
        a = (n / 2 + .25 - turn) * 2 * math.pi / SLATS
        if not 0.05 < a % (2 * math.pi) < math.pi - .05: continue
        x = round(MX + r0 * math.cos(a) - .5); d = (x + .5 - MX) / r0; y1 = round(y0 + r0 * TILT * math.sqrt(max(0, 1 - d * d))); on = (n + glow) % 2
        for i, j in ((0, -1), (0, 0), (1, -1), (1, 0)):
            if 0 <= x + i < W: p[x + i, y1 + j] = hx("#fff6b8" if on else "#f4c048")
    outline(im); return im


GOLD = 6
RIDES.append((RAPTOR, "#e8b838", "#b8822c", "#e8b838"))


topper = lambda turn: carve(GOLD, turn)[0]      # a gold raptor on the peak


def brass(q, x, y0, y1):
    for y in range(y0, y1): q[x - 1, y] = hx("#8a5a1c"); q[x, y] = hx("#ffe07c") if (y + x) % 6 else hx("#c89030"); q[x + 1, y] = hx("#6c4414")


BW, BH = 32, 60


def booth(view="front"):      # the operator's, open at the front and the sides: they stand behind it, with the lever and a lamp drawn by the game. side: its front to the left
    im = Image.new("RGBA", (BW, BH)); p = im.load()
    def box(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): p[x, y] = OL if x in (x0, x1) or y in (y0, y1) else c
    for y in range(3, 20) if view == "side" else ():      # the roof from its side: one slope of sheets, ridge to eave
        for x in range(2, 30): p[x, y] = tone(GREEN3 if x % 5 == 1 else GREEN, 1.12 if y == 3 else .82 if y > 17 else 1)
    for y in range(3, 20) if view != "side" else ():      # and from its ends: sheets down either side of a timber gable
        w = 2 + round((y - 3) * .82)
        for x in range(16 - w, 16 + w):
            d = min(x - (16 - w), 16 + w - 1 - x); p[x, y] = tone((GREEN if x < 16 else GREEN2) if d % 5 else GREEN3, 1.08 if y == 3 else 1)
    for y in range(10, 20) if view != "side" else ():
        w = round((y - 9) * .95)
        for x in range(16 - w, 16 + w): p[x, y] = HI if x < 16 - w + 2 else LOW if x > 16 + w - 3 else hx("#3a2018") if y < 18 else WOOD
    if view != "side":
        for y in range(12, 18): p[15, y] = HI; p[16, y] = LOW
    outline(im); box(2, 20, 29, 23, WOOD)      # the beam, posts, counter, boards and stone foot
    for x in range(3, 29): p[x, 21] = EDGE
    for x in (3, 25):
        box(x, 23, x + 3, 53, WOOD)
        for y in range(24, 53): p[x + 1, y] = HI
    box(3, 42, 28, 53, PANEL)
    for y in range(43, 53):
        for x in range(4, 28): p[x, y] = LOW if x % 6 == 3 else WOOD if x % 6 == 4 else PANEL
    if view == "back":      # boarded up to the beam, with the way in
        box(3, 23, 28, 53, PANEL)
        for y in range(24, 53):
            for x in range(4, 28): p[x, y] = LOW if x % 6 == 3 else WOOD if x % 6 == 4 else PANEL
        for x in (3, 25):
            box(x, 23, x + 3, 53, WOOD)
            for y in range(24, 53): p[x + 1, y] = HI
        box(10, 27, 21, 53, WOOD); box(12, 30, 19, 36, hx("#3a2018"))
        for y in range(28, 53): p[11, y] = HI; p[20, y] = LOW
        p[19, 42] = p[19, 43] = hx("#f4c048")
    else:
        l, r = (0, 28) if view == "side" else (1, 30)      # the counter: from the side it stands out in front
        box(l, 39, r, 43, WOOD)
        for x in range(l + 1, r): p[x, 40] = EDGE
    box(2, 53, 29, 59, STONE)
    for y in range(54, 59):
        for x in range(3, 29): p[x, y] = OL if (x + (y > 56) * 4) % 9 == 0 else STONE2 if y in (56, 58) else STONE
    return im


def pieces():      # what src/view/rides.js puts together
    out = os.path.join(ROOT, "rides"); os.makedirs(out, exist_ok=True); a = Image.new("RGBA", (CW * TURNS * 2, CH * len(RIDES)))
    for k in range(len(RIDES)):
        for t in range(TURNS):
            for n, im in enumerate(carve(k, t)): a.paste(im, ((t + n * TURNS) * CW, k * CH))
    a.save(os.path.join(out, "dinos.png")); b = Image.new("RGBA", (W * 8, 50 + 74 * 2 + 76))
    for k in range(8):
        b.paste(deck(k / 4).crop((0, 84, W, 134)), (k * W, 0))
        for g in (0, 1): b.paste(roof(k / 4, g).crop((0, 0, W, 74)), (k * W, 50 + 74 * g))
    b.paste(drum().crop((0, 36, W, 112)), (0, 50 + 74 * 2)); 
    for n, view in enumerate(("front", "side", "back")): b.paste(booth(view), (W + n * BW, 50 + 74 * 2))
    b.save(os.path.join(out, "parts.png"))


BACK = {"front": 0, "side": 26, "back": 28}      # px the booth stands in from the near edge (`booth` in data.js)


def still(view="front"):      # standing empty, for the menu, the hand and its panel. side: facing left. Facing left or away, the booth is on the left
    up = 22; im = Image.new("RGBA", (W, H + up)); im.alpha_composite(deck(), (0, up)); q = im.load(); seats = []
    for k in range(6): a = math.pi / 2 - 2 * math.pi * k / 6; seats.append((MY + ORBIT * TILT * math.sin(a), MX + ORBIT * math.cos(a), k))
    for y, x, k in sorted(seats + [(MY, 0, None)], key=lambda s: s[0]):
        if k is None: im.alpha_composite(drum(), (0, up)); continue
        a = 2 * math.pi * k / 6; x, y = round(x), round(y) + up; brass(q, x + round(4 * math.cos(a)), y - EAVE, y + round(-4 * math.sin(a) * TILT)); im.alpha_composite(carve(k, k * 4)[0], (x - CX, y - CY - 3))
    im.alpha_composite(roof(), (0, up)); im.alpha_composite(topper(0), (MX - CX, up + MY - EAVE - PEAK - CY + 3))
    left = view != "front"; whole = Image.new("RGBA", (W + BW, H + up)); whole.alpha_composite(im, (BW if left else 0, 0)); im = whole; q = im.load(); bx, by = 0 if left else W, H + up - BH - BACK[view]
    if view != "back":
        for y in range(23, 40):
            for x in range(6, 26): q[bx + x, by + y] = hx("#3a2018")
        who = Image.open(os.path.join(ROOT, "people", "vendors.png")).convert("RGBA"); who = who.crop((0, 36, 24, 57)).transpose(Image.FLIP_LEFT_RIGHT) if left else who.crop((24, 36, 48, 57))
        im.alpha_composite(who, (bx + 4, by + 20))
    im.alpha_composite(booth(view), (bx, by)); im.save(os.path.join(ROOT, "buildings", "carousel" + ("" if view == "front" else "-" + view) + ".png"))


if __name__ == "__main__":
    pieces()
    for view in BACK: still(view)
