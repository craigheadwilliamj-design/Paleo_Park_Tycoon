"""Feeders beside the plank one (buildings.py), and what animals drink from. Feeders are strips of 7: empty, then half and full
of each food (greens, meat, fish), as feeder.png. Water is always full, so it's one picture.

  python3 tools/sprites/dishes.py    then run sheets.py
"""
import random
from PIL import Image
from buildings import DIR, FEED, IRON, OL, STONE, WOOD
from rest import Pic

hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
op = lambda c: tuple(c)[:3] + (255,)
OUT, IRON, ST, WD = op(OL), op(IRON), [op(c) for c in STONE], [op(c) for c in WOOD]
HOLLOW, WET = hx("#3a332c"), [hx(c) for c in ("#2f6f94", "#4a98bc", "#74bcd4", "#d8f2f6")]
FOOD = [[op(c) for c in (k[a], k[b], k[d])] for k, a, b, d in ((FEED["greens"][1], "g", "l", "L"), (FEED["meat"][1], "r", "R", "P"), (FEED["fish"][1], "s", "S", "W"))]


def oval(a, cx, cy, rx, ry, fill, line=None):   # fill: a color, or f(x, y) of -1 to 1 across it
    inside = lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
    for y in range(a.im.height):
        for x in range(a.im.width):
            if inside(x, y):
                edge = line and not all(inside(x + u, y + v) for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                a.p[x, y] = line if edge else fill((x - cx) / rx, (y - cy) / ry) if callable(fill) else fill


def heap(a, kind, x0, x1, base, high):   # a mound of food from x0 to x1, lit from the upper left
    r, (dark, mid, lit) = random.Random(kind * 97 + x1), FOOD[kind]
    mid_x, half = (x0 + x1) / 2, (x1 - x0) / 2 + 0.6
    for x in range(x0, x1 + 1):
        top = base - round(high * (1 - ((x - mid_x) / half) ** 2) ** 0.6 + (r.random() - 0.4) * (high > 3))
        for y in range(max(0, top), base + 1):
            v = r.random() + (0.35 if y - top < 2 else -0.15) - (x - mid_x) / half * 0.15
            a.p[x, y] = lit if v > 0.85 else mid if v > 0.35 else dark
        if kind == 1 and r.random() < 0.18: a.p[x, max(0, top)] = hx("#fff0d8")   # bone
        if kind == 2 and r.random() < 0.15: a.p[x, max(0, top + 1)] = hx("#1c2830")   # an eye


def water(a, x0, x1, y0, y1):   # ripples on what's already filled in
    for x, y, n in ((x0 + 1, y0 + 1, 3), (x1 - 5, y1 - 1, 3)):
        for k in range(n):
            if x0 <= x + k <= x1: a.p[x + k, y] = WET[3]


def strip(name, w, h, draw, foods=True):
    sheet = Image.new("RGBA", (w * (7 if foods else 1), h))
    for n in range(7 if foods else 1):
        a = Pic(w, h); draw(a, n); sheet.paste(a.im, (w * n, 0))
    sheet.save(f"{DIR}/buildings/{name}.png")


def bowl(wet):   # a round stone bowl, low to the ground
    def draw(a, n):
        oval(a, 7.5, 9, 7.9, 5.4, lambda u, v: ST[1] if v > 0.45 or u > 0.75 else ST[2], OUT)
        oval(a, 7.5, 6.5, 7.9, 4.6, lambda u, v: ST[4] if u + v < -0.5 else ST[3] if u + v < 0.7 else ST[2], OUT)
        oval(a, 7.5, 6.5, 5.6, 2.7, (lambda u, v: WET[0] if v < -0.4 else WET[1] if u + v < 0.6 else WET[2]) if wet else HOLLOW)
        if wet: water(a, 3, 12, 5, 8)
        elif n: heap(a, (n - 1) // 2, 3, 12, 8, 2 if n % 2 else 6)
    return draw


def trough(wet):   # three tiles of planks (food) or stone (water), end posts in iron straps
    body = [ST[1], ST[2], ST[3], ST[4]] if wet else WD
    def draw(a, n):
        for x in (3, 22, 41): a.box(x, 14, x + 4, 18, ST[2], OUT); a.bar(x + 1, x + 3, 15, ST[4])
        a.box(0, 5, 47, 16, body[2], OUT); a.bar(1, 46, 6, body[3]); a.bar(1, 46, 10, OUT); a.bar(1, 46, 11, body[3]); a.bar(1, 46, 13, body[1]); a.bar(1, 46, 15, body[1])
        a.box(2, 7, 45, 9, WET[1] if wet else HOLLOW, None)
        if wet:
            a.bar(2, 45, 7, WET[0])
            for x in (5, 19, 34): a.bar(x, x + 4, 8, WET[3]); a.bar(x + 5, x + 8, 9, WET[2])
            for x, y in ((9, 12), (27, 14), (38, 12), (17, 14)): a.p[x, y] = body[0]; a.p[x + 1, y] = body[0]
        for x in (9, 24, 38):
            for y in range(11, 16): a.p[x, y] = IRON if not wet else body[0]
        if n:
            for x0, x1 in ((3, 17), (16, 31), (30, 44)): heap(a, (n - 1) // 2, x0, x1, 9, 1 if n % 2 else 6)
    return draw


def trough_side(wet):   # end on, running away from us
    body = [ST[1], ST[2], ST[3], ST[4]] if wet else WD
    def draw(a, n):
        for x in (2, 10): a.box(x, 47, x + 3, 51, ST[2], OUT); a.p[x + 1, 48] = ST[4]
        a.box(0, 5, 15, 49, body[2], OUT); a.box(1, 6, 14, 41, body[3], None)
        for y in range(7, 41): a.p[13, y] = a.p[14, y] = body[1]
        a.box(3, 8, 12, 39, WET[1] if wet else HOLLOW, None)
        a.bar(1, 14, 42, OUT); a.bar(1, 14, 43, body[3]); a.bar(1, 14, 46, body[1])
        if wet:
            a.bar(3, 12, 8, WET[0]); a.bar(3, 12, 9, WET[0])
            for x, y in ((4, 13), (8, 22), (5, 31), (8, 36)): a.bar(x, x + 3, y, WET[3]); a.bar(x + 1, x + 4, y + 1, WET[2])
        else:
            for x in (3, 12):
                for y in range(43, 49): a.p[x, y] = IRON
        if n:
            for y in range(14, 39, 6) if n % 2 == 0 else range(12, 39): heap(a, (n - 1) // 2, *((3, 12) if n % 2 == 0 else (5 - y % 2, 10 + y % 3 // 2)), y, 7 if n % 2 == 0 else 0)
    return draw


# The boulder's food is big enough to see each piece: k its dark edge, then dark, mid and lit.
PIECES = [
    [["..k.k..", ".kLkLk.", "kLlLlLk", "klLllgk", ".kglgk.", "..kkk.."], [".kk.kk.", "kLLkLlk", "klLlLgk", ".klggk.", "..kkk.."], ["...k...", "..kLk..", ".kLLlk.", "kLlLlgk", ".kgggk.", "..kkk.."]],
    [["..kkkk..", ".kLLllk.", "kLlllllk", "kllwwlgk", ".kglwgk.", "..kkkk.."], ["ww......", "wwkkkk..", ".kLLllk.", ".kLlllgk", ".kllggk.", "..kkkk.."], [".kkkkk.", "kLLlllk", "kLlllgk", "kwwwggk", ".kkkkk."]],
    [["kk...kkkkk..", "klk.kllllLk.", ".klkLLLLLoLk", "klk.kwwwwwk.", "kk...kkkkk.."], ["..kkkkk...kk", ".kLllllk.klk", "kLoLLLLLklk.", ".kwwwwwk.klk", "..kkkkk...kk"]]]
EDGE = [hx("#2c5226"), hx("#5e1c1c"), hx("#2f4a5e")]


def pile(a, kind, cx, rows, seed):   # rows, from the back: (y of the pieces' feet, half its width, how many)
    r, (dark, mid, lit) = random.Random(seed), FOOD[kind]
    key = {"k": EDGE[kind], "g": dark, "l": mid, "L": lit, "w": hx("#fff0d8") if kind == 1 else hx("#d4e6ea"), "o": hx("#1c2830")}
    for k, (y, half, n) in enumerate(rows):
        side = 1 if k < len(rows) / 2 else -1   # the back rows fall away at the sides, the front ones follow the rim
        order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))   # the middle ones on top
        for i in order:
            art = PIECES[kind][(i + y) % len(PIECES[kind])]; x = round(cx + (0 if n == 1 else half * (2 * i / (n - 1) - 1)) - len(art[0]) / 2 + 0.5)
            up = y + (0 if n == 1 else side * round(2 * abs(2 * i / (n - 1) - 1))) - len(art) + 1 + r.randrange(2)
            for v, row in enumerate(art):
                for u, c in enumerate(row):
                    if c != "." and 0 <= up + v < a.im.height: a.p[x + u, up + v] = key[c]


def slab(a, n):   # a flat boulder worn hollow on top, 2 x 2
    r = random.Random(5)
    oval(a, 15.5, 20, 15.9, 11.4, lambda u, v: ST[0] if v > 0.6 or u > 0.8 else ST[1], OUT)
    oval(a, 15.5, 15, 15.9, 10.4, lambda u, v: ST[4] if u + v < -0.75 else ST[3] if u + v < 0.2 else ST[2], OUT)
    for _ in range(26):
        x, y = r.randrange(3, 29), r.randrange(7, 29)
        if a.p[x, y][3] and a.p[x, y] != OUT: a.p[x, y] = ST[1] if y < 24 else ST[2]
    for x, y in ((4, 25), (5, 26), (5, 27), (24, 25), (24, 26), (25, 27)): a.p[x, y] = OUT      # cracks
    for x, y in ((8, 26), (9, 26), (10, 27), (19, 27), (20, 27), (28, 21), (27, 22)): a.p[x, y] = hx("#6f8a48")      # moss
    oval(a, 15.5, 14.5, 11.6, 6.4, lambda u, v: HOLLOW if v < -0.35 else ST[0])
    if not n: return
    kind = (n - 1) // 2; bed = lambda *at: oval(a, *at, lambda u, v: FOOD[kind][0], EDGE[kind])   # what shows between the pieces
    if n % 2: bed(15.5, 16, 9.6, 4.4); pile(a, kind, 15.5, [(15, 4, 2), (17, 5, 2), (20, 2, 2)] if kind == 2 else [(14, 5, 3), (17, 7, 4), (20, 4, 3)], n)
    else: bed(15.5, 10, 8, 8); bed(15.5, 14.5, 11, 6); pile(a, kind, 15.5, [(6, 0, 1), (9, 3, 2), (12, 5, 2), (15, 6, 3), (18, 5, 2), (20, 0, 1)] if kind == 2 else [(6, 2, 2), (9, 5, 3), (13, 7, 4), (16, 8, 4), (18, 6, 3), (20, 3, 2)], n)


if __name__ == "__main__":
    strip("feeder-dish", 16, 15, bowl(False)); strip("feeder-slab", 32, 32, slab)
    strip("feeder-trough", 48, 19, trough(False)); strip("feeder-trough-side", 16, 52, trough_side(False))
    strip("water-dish", 16, 15, bowl(True), False)
    strip("water-trough", 48, 19, trough(True), False); strip("water-trough-side", 16, 52, trough_side(True), False)
