"""The entrance: the roofs, posts and braces of the user's picture snapped to game pixels (art/source/entrance/base.png) in
the stands' colors, its left side mirrored, on booths tall enough for a ticket seller, with a way through three tiles wide
that a person fits under. The windows are holes: the game draws the sellers behind them (`vendor`, `windows`). The Dimetrodon on the
beam is the one it always had (art/source/entrance/dimetrodon.png).

  python3 tools/sprites/entrance.py
"""
import os
from PIL import Image
from buildings import FONT
from carts import CREAM, DEEP, HI, LOW, OL, PANEL, ROOF, ROOT, SEAM, STONE, STONE2, WOOD, hx
from restroom import IRON, box, lamp

W, H, TOP, WALL = 112, 84, 22, 49      # the picture starts at row TOP, the booths' walls at WALL
GREEN, STUD = hx("#3a5a34"), hx("#d8d0c8")
PALETTE = [OL, ROOF, SEAM, WOOD, LOW, DEEP]


def picture(p):      # the left booth's roof and its post, brace and beam end
    src = Image.open(os.path.join(ROOT, "source", "entrance", "base.png")).convert("RGBA").load()
    for y in range(28):
        for x in range(35):
            c = src[x, y]
            if c[3]: p[x, y + TOP] = min(PALETTE, key=lambda q: sum((a - b) ** 2 for a, b in zip(q[:3], c[:3])))


def beam(p):
    for x in range(11, 56):
        for k, c in enumerate((OL, HI, WOOD, WOOD, LOW, LOW, OL)): p[x, TOP + 1 + k] = OL if x == 11 else c
    p[11, TOP + 1] = p[11, TOP + 7] = (0, 0, 0, 0)
    box(p, 18, TOP, 23, TOP + 12, WOOD)      # the post it's notched over
    for y in range(TOP + 1, TOP + 12): p[19, y] = HI; p[22, y] = LOW
    for x in range(19, 23): p[x, TOP + 12] = WOOD


def booth(p):
    x0, x1 = 2, 31
    for y in range(WALL, H):      # plank walls on a stone foot
        for x in range(x0, x1 + 1):
            p[x, y] = OL if y in (H - 1, H - 9) or x in (x0, x1) else (STONE2 if y == H - 5 or (x + (y > H - 5) * 3) % 7 == 0 else STONE) if y > H - 9 else LOW if y == WALL else DEEP if (y - WALL) % 5 == 0 else PANEL
    for x in (x0, x1 - 5):
        box(p, x, WALL, x + 5, H - 9, WOOD)
        for y in range(WALL + 1, H - 9): p[x + 1, y] = HI; p[x + 4, y] = LOW
        box(p, x - 1, H - 9, x + 6, H - 1, STONE)
        for i in range(x, x + 6): p[i, H - 5] = STONE2
    box(p, 8, WALL + 3, 25, H - 14, OL)
    for y in range(WALL + 4, H - 14):
        for x in range(9, 25): p[x, y] = (0, 0, 0, 0)
    box(p, 7, H - 15, 26, H - 11, WOOD)      # the counter
    for x in range(8, 26): p[x, H - 14] = HI
    lamp(p, 2, WALL + 5)


def sign(p):
    x0, x1, y0, y1 = 29, 82, TOP + 9, TOP + 25
    for x in (40, 68):      # straps from the beam
        box(p, x, TOP + 3, x + 3, y0 + 2, IRON)
        for y in (TOP + 4, y0 + 1): p[x + 1, y] = p[x + 2, y] = STUD
    box(p, x0, y0, x1, y1, WOOD)
    for x in range(x0 + 1, x1): p[x, y0 + 1] = HI; p[x, y1 - 1] = LOW
    box(p, x0 + 2, y0 + 2, x1 - 2, y1 - 2, CREAM, DEEP)
    for q in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)): p[q] = (0, 0, 0, 0)
    for x in (40, 68):
        box(p, x, TOP + 3, x + 3, y0 + 2, IRON)
        for y in (TOP + 4, y0 + 1): p[x + 1, y] = p[x + 2, y] = STUD
    glyph = {**FONT, "L": [r[:3] for r in FONT["L"][:-1]] + ["###"], "E": ["###", "#..", "#..", "##.", "#..", "#..", "###"]}
    words = [[glyph[c] for c in w] for w in ("PALEO", "PARK")]; n = sum(len(g[0]) + 1 for w in words for g in w) - 1 + 3; x = (W - n) // 2
    for w in words:
        for g in w:
            for j, r in enumerate(g):
                for i, q in enumerate(r):
                    if q == "#": p[x + i, y0 + 5 + j] = GREEN
            x += len(g[0]) + 1
        x += 3


if __name__ == "__main__":
    im = Image.new("RGBA", (W, H)); p = im.load()
    booth(p); picture(p); beam(p)
    im.paste(im.crop((0, 0, W // 2, H)).transpose(Image.FLIP_LEFT_RIGHT), (W // 2, 0)); p = im.load()
    sign(p)
    d = Image.open(os.path.join(ROOT, "source", "entrance", "dimetrodon.png")).convert("RGBA")
    im.alpha_composite(d, ((W - d.width) // 2, TOP + 2 - d.height))
    im.save(os.path.join(ROOT, "buildings", "entrance.png"))
