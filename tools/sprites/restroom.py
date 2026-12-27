"""The restroom: the roof and gable of the user's picture snapped to game pixels (art/source/restroom/base.png) in the
stands' colors, on walls made tall enough for a person to walk through the doors. A man on one door, a woman on the other.

  python3 tools/sprites/restroom.py
"""
import os
from PIL import Image
from carts import CREAM, DEEP, EDGE, HI, LOW, OL, PANEL, ROOF, ROOT, SEAM, STONE, STONE2, WOOD, hx

W, H, WALL = 63, 62, 26      # the row the walls start on
IRON, GLOW, DARK, RIDGE = hx("#4a4440"), hx("#ffe060"), hx("#1c1512"), hx("#728a48")
PALETTE = [OL, ROOF, SEAM, RIDGE, WOOD, LOW, DEEP]
MAN = ["..XXX..", "..XXX..", ".......", ".XXXXX.", "X.XXX.X", "X.XXX.X", "X.XXX.X", "..XXX..", "..X.X..", "..X.X..", "..X.X.."]
WOMAN = ["..XXX..", "..XXX..", ".......", "..XXX..", ".XXXXX.", "X.XXX.X", "X.XXX.X", ".XXXXX.", "XXXXXXX", "..X.X..", "..X.X.."]


def box(p, x0, y0, x1, y1, fill, line=OL):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): p[x, y] = line if line and (x in (x0, x1) or y in (y0, y1)) else fill


def roof():      # its left half, mirrored
    src = Image.open(os.path.join(ROOT, "source", "restroom", "base.png")).convert("RGBA").load(); im = Image.new("RGBA", (W, H)); p = im.load()
    for y in range(WALL):
        for x in range(32):
            c = src[x, y]
            if c[3]:
                c = min(PALETTE, key=lambda q: sum((a - b) ** 2 for a, b in zip(q[:3], c[:3]))); p[x, y] = p[W - 1 - x, y] = c
    return im, p


def boards(p, x0, x1):      # plank walls on a stone foot
    for y in range(WALL, H):
        for x in range(x0, x1 + 1): p[x, y] = OL if y == H - 1 else (STONE2 if y == H - 5 or (x * 2 + y // 2 * 5) % 11 == 0 else STONE) if y >= H - 6 else OL if y == H - 7 else LOW if y == WALL else DEEP if (y - WALL) % 5 == 0 else PANEL


def posts(p):
    for x in (3, W - 9):
        box(p, x, WALL, x + 5, H - 8, WOOD)
        for y in range(WALL + 1, H - 8): p[x + 1, y] = HI; p[x + 4, y] = LOW
        box(p, x - 1, H - 9, x + 6, H - 1, WOOD)
        for i in range(x, x + 6): p[i, H - 8] = HI


def lamp(p, x, y):
    for j, l in enumerate(["..o..", ".oio.", "oiiio", "oyYyo", "oyWyo", "oyYyo", "oiiio", ".ooo."]):
        for i, c in enumerate(l):
            if c != ".": p[x + i, y + j] = {"o": OL, "i": IRON, "y": hx("#ffb000"), "Y": GLOW, "W": hx("#fff8c8")}[c]


def door(p, x, who, color, handle, open_=False):      # 15 wide
    box(p, x, 28, x + 14, H - 1, WOOD); box(p, x - 1, 27, x + 15, 31, WOOD)
    for i in range(x, x + 15): p[i, 28] = HI
    box(p, x + 2, 31, x + 12, H - 1, LOW)
    for y in range(32, H - 1):
        for i in (x + 5, x + 9): p[i, y] = DEEP
        p[x + 3, y] = PANEL
    for i in range(x + 3, x + 12): p[i, H - 2] = p[i, H - 3] = DEEP
    box(p, x + 3, 34, x + 11, 48, CREAM, None)
    for i in range(x + 3, x + 12): p[i, 33] = p[i, 49] = DEEP
    for j, l in enumerate(who):
        for i, c in enumerate(l):
            if c == "X": p[x + 4 + i, 36 + j] = color
    for y in range(51, 55): p[x + (10 if handle > 0 else 4), y] = hx("#d8d0c8") if y < 54 else IRON


def vent(p, x, y, w, h):
    box(p, x, y, x + w - 1, y + h - 1, WOOD)
    for j in range(y + 2, y + h - 1, 2):
        for i in range(x + 1, x + w - 1): p[i, j] = DARK


def front():
    im, p = roof(); boards(p, 8, 54); posts(p); vent(p, 28, 14, 7, 8)
    door(p, 14, MAN, hx("#2c5c98"), 1); door(p, 34, WOMAN, hx("#b8344c"), -1); lamp(p, 9, 34); lamp(p, 49, 34)
    return im


def back():
    im, p = roof(); boards(p, 8, 54); posts(p); vent(p, 28, 14, 7, 8)
    for x in (13, 41): vent(p, x, 32, 9, 8)
    return im


def side():      # the front end on the left
    im = Image.new("RGBA", (W, H)); p = im.load(); boards(p, 8, 54); posts(p); vent(p, 14, 33, 9, 8); vent(p, 40, 33, 9, 8)
    for y in range(3, WALL + 3):
        ins = max(0, 6 - (y - 3) * 6 // 20)
        for x in range(ins, W - ins): p[x, y] = OL if x in (ins, W - ins - 1) or y in (3, WALL + 2) else RIDGE if y < 6 else SEAM if y == 6 or y >= WALL or (x - 31) % 7 == 0 else ROOF
    return im


if __name__ == "__main__":
    for name, im in (("", front()), ("-back", back()), ("-side", side())): im.save(os.path.join(ROOT, "buildings", f"restroom{name}.png"))
