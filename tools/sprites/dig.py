"""The fossil dig: a sand pit in a rim of logs, a skeleton half out of the sand and a board with a bone on it, in the
stands' timber. It looks the same from every side: kids step over the rim. Where they dig is `pits` in data.js.

  python3 tools/sprites/dig.py
"""
import math, random
from carts import CREAM, DEEP, EDGE, HI, LOW, OL, PANEL, WOOD, hx
from rest import Pic

W, UP, H = 80, 14, 94      # five tiles square, and the board standing up out of it
SAND, SAND_HI, SAND_LO, SAND_DK = hx("#e6c98e"), hx("#f3dda8"), hx("#d3b070"), hx("#b8935a")
BONE, BONE_HI, BONE_LO, HOLE = hx("#f0e6cc"), hx("#fffaea"), hx("#c9b893"), hx("#8a6638")
SKULL = ["....oooooo......", "..oohhhhhhoo....", ".ohhbbbbbbbhoo..", ".obbooobbbbbbho.", "obbbooobboobbbbo", "obbbooobbbbbbbbo", ".obbbbbbbllllloo", ".olbbblowowowo..", "..olbbloooooo...", "..olbbbbbbbbo...", "...olllllllo....", "....ooooooo....."]
BONE_SIGN = [".oo......oo.", "obbo....obbo", "obbboooobbbo", ".obbbbbbbbo.", "obbboooobbbo", "obbo....obbo", ".oo......oo."]


def rows(p, art, x0, y0, ink):
    for y, r in enumerate(art):
        for x, c in enumerate(r):
            if c in ink: p[x0 + x, y0 + y] = ink[c]


def pit():
    a = Pic(W, H); p = a.p; R = random.Random(4)
    for y in range(UP + 3, H - 3):      # sand, raked in low waves and in shade under the back and left logs
        for x in range(3, W - 3):
            w = (y + round(1.6 * math.sin(x / 7 + y // 9))) % 9
            p[x, y] = SAND_LO if y < UP + 13 or x < 9 else SAND_HI if w == 0 and (x // 5 + y) % 4 else SAND
    for _ in range(70):
        x, y = R.randrange(10, W - 9), R.randrange(UP + 15, H - 10); p[x, y] = R.choice((SAND_DK, SAND_LO, SAND_HI))
    skeleton(p)
    for x in (1, W - 7):      # the side logs
        a.box(x, UP + 5, x + 5, H - 5, WOOD)
        for y in range(UP + 6, H - 5): p[x + 1, y] = HI; p[x + 4, y] = LOW
        for y in range(UP + 14, H - 9, 13): p[x + 2, y] = p[x + 2, y + 1] = PANEL
    a.plank(4, W - 5, UP + 4, 6, [(10, 15), (60, 66)])      # the back one, and the front one we look over
    a.plank(4, W - 5, H - 8, 7, [(14, 20), (37, 41), (58, 65)])
    for x in (0, W - 5): a.post(x, UP - 1, UP + 14); a.post(x, H - 17, H - 1)
    for x in (24, 51): a.box(x, 6, x + 4, UP + 12, WOOD); [p.__setitem__((x + 1, y), HI) for y in range(7, UP + 12)]      # the board
    a.box(20, 0, 59, 17, WOOD); a.bar(21, 58, 1, EDGE); a.bar(21, 58, 16, LOW); a.box(22, 2, 57, 15, CREAM, DEEP)
    rows(p, BONE_SIGN, 26, 5, {"o": OL, "b": hx("#d8c49a")})
    rows(p, [".....oo.", "....obbo", "...obbo.", "oooobo..", "ommoo...", "ommmo...", "ommmo...", ".ooo...."], 44, 5, {"o": OL, "b": WOOD, "m": hx("#a8b0b4")})      # a trowel
    rows(p, ["..oooo..", ".o....o.", "oooooooo", "orrrrRRo", "ohrrrRRo", ".orrrRo.", ".orrrRo.", "..oooo.."], 64, UP + 13, {"o": OL, "r": hx("#d8402f"), "R": hx("#a02c22"), "h": hx("#f07860")})      # a bucket
    a.save("dig")


def skeleton(p):      # its head to the right, the ribs standing up out of the sand
    y0 = UP + 29
    spine = lambda x: y0 + round(((x - 31) / 12) ** 2 * (1.1 if x < 31 else -.3))
    for x in range(11, 49):      # the backbone, a knob every three
        y = spine(x); n = 1 if x < 17 else 2
        for k in range(-n, n + 1): p[x, y + k] = OL if abs(k) == n else BONE_LO if x % 3 == 0 else BONE_HI if k < 0 or n == 1 else BONE
    for i, x in enumerate(range(24, 45, 5)):      # ribs, longest in the middle
        n = (8, 11, 12, 11, 8)[i]; y = spine(x)
        for k in range(2, n):
            q = x - round((k / n) ** 2 * 3)
            p[q - 1, y + k] = p[q + 2, y + k] = OL; p[q, y + k] = BONE_HI; p[q + 1, y + k] = BONE_LO
        for d in range(-2, 4): p[x - 3 + d, y + n] = SAND_DK if d in (-2, 3) else HOLE      # where they go into the sand
    for x, n in ((17, 8),):      # a leg
        for k in range(1, n):
            q = x - k // 3; p[q - 1, spine(x) + 1 + k] = p[q + 2, spine(x) + 1 + k] = OL; p[q, spine(x) + 1 + k] = BONE_HI; p[q + 1, spine(x) + 1 + k] = BONE
        for d in range(-3, 3): p[x - 2 + d, spine(x) + n + 1] = HOLE
    rows(p, SKULL, 45, y0 - 9, {"o": OL, "h": BONE_HI, "b": BONE, "l": BONE_LO, "w": BONE_HI})
    for x in range(47, 59): p[x, y0 + 3] = SAND_DK if x in (47, 58) else HOLE


if __name__ == "__main__": pit()
