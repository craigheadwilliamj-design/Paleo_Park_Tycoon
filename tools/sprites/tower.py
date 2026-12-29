"""The observation tower: a stone foot with the door in it, log legs with the stairs going up between them, and a railed
deck under a green shingled roof. It looks the same from every side. tower-front.png is what stands in front of whoever is
up there: the near rail and the posts. Where they stand is `lookout` in data.js.

  python3 tools/sprites/tower.py
"""
from carts import DEEP, EDGE, HI, LOW, OL, PANEL, ROOF, SEAM, STONE, STONE2, WOOD, hx
from rest import Pic, ROOF_HI

W, H = 76, 176
ST_HI, ST_DK, DIM, DIM2, GLASS, GLOW = map(hx, "#ecca9c #6e4c38 #7a4424 #5c3420 #ffd860 #fff2b0".split())
EAVE, DECK, FOOT = 33, 69, 141      # rows: under the roof, the deck's floor, the top of the stone
MID = 37.5


def log(p, x0, y0, x1, y1, w=6, dim=False):      # an upright, leaning a little: from (x0, y0) down to (x1, y1)
    for y in range(y0, y1 + 1):
        x = round(x0 + (x1 - x0) * (y - y0) / max(1, y1 - y0))
        for k in range(w):
            p[x + k, y] = OL if k in (0, w - 1) else (DIM2 if k > w - 3 else DIM) if dim else HI if k == 1 else LOW if k == w - 2 else WOOD
        if not dim and (y * 7 + x0) % 23 < 2: p[x + 2, y] = PANEL


def roof(a):
    p = a.p; top = 5
    for y in range(top, EAVE - 3):
        t = (y - top) / (EAVE - 4 - top); half = 13 + 23.5 * t ** .92; row = (y - top) // 5; k = (y - top) % 5
        l, r = round(MID - half), round(MID + half)
        for x in range(l, r + 1):
            hip = abs(x - MID) / half      # shingles in courses; the far right side turns out of the light
            c = SEAM if k == 4 or (x + row * 4) % 8 == 0 else ROOF_HI if k == 0 and x < MID + 8 else ROOF
            if hip > .72 and x > MID and c == ROOF: c = hx("#4c6231")
            p[x, y] = OL if x in (l, r) or y == top else c
    a.box(22, 3, 53, 7, ROOF); a.bar(23, 52, 4, ROOF_HI)      # the ridge
    a.box(0, EAVE - 4, W - 1, EAVE, WOOD); a.bar(1, W - 2, EAVE - 3, EDGE); a.bar(1, W - 2, EAVE - 1, LOW)      # the board along the eaves


def rail(a, x0, x1, y, near=True):      # its top, its foot, and the bars between
    p = a.p; wood, lit, dark = (WOOD, EDGE, LOW) if near else (DIM, DIM, DIM2)
    if near:
        for x in range(x0 + 3, x1 - 1, 6):
            for j in range(y + 3, DECK): p[x, j] = p[x + 2, j] = OL; p[x + 1, j] = HI
        a.box(x0, DECK - 4, x1, DECK - 1, LOW)
    a.box(x0, y, x1, y + 3, wood); a.bar(x0 + 1, x1 - 1, y + 1, lit); a.bar(x0 + 1, x1 - 1, y + 2, dark if near else wood)


def stairs(a):      # flights from side to side, each turning on a landing; every other one is the far side's
    p = a.p; rise = 18
    for n in (1, 3, 0, 2):
        far = n % 2; y0 = FOOT - 2 - n * rise; wood, top, dark, line = (DIM, hx("#a05c30"), DIM2, hx("#3a2014")) if far else (WOOD, EDGE, LOW, OL)
        if y0 - rise < DECK + 2: rise_n = y0 - DECK - 3
        else: rise_n = rise
        for i in range(34):
            x = 21 + i if not far else 54 - i; step = i // 3; y = y0 - round(step * rise_n / 11)
            p[x, y - 1] = line; p[x, y] = top; p[x, y + 1] = wood; p[x, y + 2] = dark; p[x, y + 3] = line
            r = y0 - round(i * rise_n / 33) - 9      # the handrail
            p[x, r] = wood; p[x, r + 1] = line
            if i % 8 == 4:
                for j in range(r + 2, y - 1): p[x, j] = dark


def tower():
    a = Pic(W, H); p = a.p
    log(p, 22, DECK, 19, FOOT + 2, 5, True); log(p, 49, DECK, 52, FOOT + 2, 5, True)      # the far legs
    for y in (FOOT - 20, FOOT - 38, FOOT - 56): a.box(17, y, 58, y + 3, DIM, hx("#3a2014"))
    stairs(a)
    log(p, 13, DECK, 9, FOOT + 4, 7); log(p, 56, DECK, 60, FOOT + 4, 7)      # the near ones
    for d, x0 in ((-1, 12), (1, 63)):      # and a brace out to the edge of the deck
        for k in range(10):
            for j in range(6): p[x0 + d * k, DECK + 16 - k + j] = OL if j in (0, 5) or k == 9 else HI if j == 1 else LOW if j == 4 else WOOD
    # the stone foot, its courses staggered, and a skirt of shingles over it
    a.box(6, FOOT + 5, 69, H - 1, STONE)
    for y in range(FOOT + 6, H - 1):
        row = (y - FOOT - 6) // 5; k = (y - FOOT - 6) % 5
        for x in range(7, 69):
            seam = k == 4 or (x + row * 6 + (row % 3)) % 12 == 0
            p[x, y] = STONE2 if seam or x > 66 else ST_HI if k == 0 and (x // 12 + row) % 3 else STONE
    a.bar(7, 68, FOOT + 9, ST_DK); a.bar(7, 68, FOOT + 10, STONE2)
    for y in range(FOOT, FOOT + 9):
        o = (y - FOOT) // 2; l, r = 6 - o, 69 + o
        for x in range(l, r + 1): p[x, y] = OL if x in (l, r) or y in (FOOT, FOOT + 8) else ROOF_HI if y == FOOT + 1 else SEAM if y == FOOT + 4 or (x + (y > FOOT + 4) * 4) % 8 == 0 else ROOF
    a.box(26, FOOT + 9, 49, H - 1, WOOD)      # the doorway, open: a frame, dark inside, the first steps up
    for y in range(FOOT + 10, H - 1): p[27, y] = HI; p[48, y] = LOW
    a.bar(27, 48, FOOT + 10, EDGE); a.box(30, FOOT + 12, 45, H - 1, hx("#2a1812"))
    for n, y in enumerate((H - 4, H - 8, H - 12, H - 16)): a.bar(31, 44, y, (LOW, DEEP, DIM2, hx("#40241a"))[n]); a.bar(31, 44, y + 1, hx("#3a2014"))
    for x in (17, 55):      # a lantern on each side
        a.box(x, FOOT + 15, x + 4, FOOT + 22, GLASS); a.bar(x + 1, x + 3, FOOT + 16, OL); p[x + 2, FOOT + 14] = OL; a.box(x + 1, FOOT + 18, x + 3, FOOT + 20, GLOW, GLASS)
    # the deck: what's at its back first
    for y in range(DECK):
        for x in range(W): p[x, y] = (0, 0, 0, 0)      # nothing of the stairs above the floor
    rail(a, 7, 68, DECK - 15, near=False)
    for x in (12, 60):      # the far posts
        for y in range(EAVE + 1, DECK): p[x, y] = p[x + 3, y] = hx("#3a2014"); p[x + 1, y] = p[x + 2, y] = DIM
    a.bar(4, 71, EAVE + 1, hx("#3a2014")); a.bar(5, 70, EAVE + 2, DIM2)
    a.box(1, DECK, W - 2, DECK + 7, WOOD); a.bar(2, W - 3, DECK + 1, EDGE); a.bar(2, W - 3, DECK + 2, HI); a.bar(2, W - 3, DECK + 5, LOW); a.bar(2, W - 3, DECK + 6, LOW)
    for x in (9, 24, 38, 52, 66): p[x, DECK + 3] = p[x, DECK + 4] = OL
    roof(a)
    f = Pic(W, H)
    rail(f, 5, 70, DECK - 14)
    for x in (2, 69):
        f.box(x, EAVE + 1, x + 4, DECK, WOOD)
        for y in range(EAVE + 1, DECK): f.p[x + 1, y] = HI; f.p[x + 3, y] = LOW
    q, metal = f.p, hx("#8fa3ad")      # the coin viewer on the rail
    for y in range(DECK - 11, DECK): q[37, y] = q[40, y] = OL; q[38, y] = metal; q[39, y] = hx("#5f727c")
    for y, r in enumerate(("..ooooooo...", ".ohhhhhhhooo", "oommmmmmmmgo", "odmmmmmmmmgo", ".odddddddooo", "..ooooooo...")):      # side on, looking out to the right
        for x, c in enumerate(r):
            if c != ".": q[33 + x, DECK - 20 + y] = {"o": OL, "h": hx("#c4d4dc"), "m": metal, "d": hx("#5f727c"), "g": hx("#a8e0f0")}[c]
    q[37, DECK - 14] = q[40, DECK - 14] = OL; q[38, DECK - 14] = metal; q[39, DECK - 14] = hx("#5f727c")
    f.save("tower-front"); a.im.alpha_composite(f.im); a.save("tower")


if __name__ == "__main__": tower()
