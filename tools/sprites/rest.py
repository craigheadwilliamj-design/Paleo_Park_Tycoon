"""Benches and bins in the stands' timber (carts.py): log posts with green caps on stone feet. The bench faces us, away
and west (the game mirrors that one for east); the bin's back and sides have no flap.

  python3 tools/sprites/rest.py
"""
import os
from PIL import Image
from carts import CREAM, CREAM2, DEEP, EDGE, HI, LOW, OL, PANEL, ROOF, ROOT, SEAM, STONE, STONE2, WOOD, hx

DARK, ROOF_HI, IRON = hx("#1c1512"), hx("#7f9a52"), hx("#4a4440")


class Pic:
    def __init__(self, w, h): self.im = Image.new("RGBA", (w, h)); self.p = self.im.load()
    def box(self, x0, y0, x1, y1, fill, line=OL):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.p[x, y] = line if line and (x in (x0, x1) or y in (y0, y1)) else fill
    def bar(self, x0, x1, y, c):
        for x in range(x0, x1 + 1): self.p[x, y] = c
    def post(self, x, top, bottom):      # 5 wide: a green cap, a lit log, a stone foot
        self.box(x, top, x + 4, bottom, WOOD)
        for y in range(top + 1, bottom): self.p[x + 1, y] = HI; self.p[x + 3, y] = LOW
        self.box(x, top, x + 4, top + 3, ROOF); self.p[x + 1, top + 1] = self.p[x + 2, top + 1] = ROOF_HI
        self.box(x, bottom - 3, x + 4, bottom, STONE); self.p[x + 3, bottom - 1] = self.p[x + 3, bottom - 2] = STONE2
    def plank(self, x0, x1, y, n, knots=()):      # lit along the top, dark along the bottom
        self.box(x0, y, x1, y + n, WOOD); self.bar(x0 + 1, x1 - 1, y + 1, EDGE if n > 3 else HI); self.bar(x0 + 1, x1 - 1, y + n - 1, LOW)
        for a, b in knots: self.bar(a, b, y + 2, PANEL)
    def save(self, name): self.im.save(os.path.join(ROOT, "buildings", name + ".png"))


def turned(art, quarters, cx, cy):      # flat things on the ground, {(x, y): color}, turned clockwise about the middle of what they lie in
    for _ in range(quarters): art = {(round(cx - (y - cy)), round(cy + (x - cx))): c for (x, y), c in art.items()}
    return art


def board_side(a, x, y, foot):      # a sign board from its end, 7 wide: it faces left and runs away from us, from y down; its near post stands at foot
    a.box(x + 1, y + 34, x + 5, foot, WOOD)
    for j in range(y + 35, foot): a.p[x + 2, j] = HI; a.p[x + 4, j] = LOW
    a.box(x, y, x + 6, y + 36, WOOD)
    for j in range(y + 1, y + 36): a.p[x + 1, j] = CREAM; a.p[x + 2, j] = DEEP; a.p[x + 4, j] = EDGE
    a.box(x + 2, y + 22, x + 6, y + 36, LOW); a.bar(x + 3, x + 5, y + 23, EDGE); a.bar(x + 3, x + 5, y + 24, WOOD)


def board_back(a, x0, y0, x1, y1, posts, foot):      # and from behind: planks, on its posts
    a.box(x0, y0, x1, y1, WOOD); a.bar(x0 + 1, x1 - 1, y0 + 1, EDGE)
    for y in range(y0 + 2, y1): a.bar(x0 + 1, x1 - 1, y, LOW if (y - y0) % 5 == 1 else HI if (y - y0) % 5 == 2 else WOOD)
    a.bar(x0 + 1, x1 - 1, y1 - 1, LOW)
    for x in posts:
        a.box(x, y0 + 2, x + 4, foot, WOOD)
        for y in range(y0 + 3, foot): a.p[x + 1, y] = HI; a.p[x + 3, y] = LOW


def bench():
    a = Pic(32, 25)      # facing us
    a.box(14, 17, 17, 23, LOW); a.box(14, 21, 17, 24, STONE)
    a.plank(3, 28, 3, 4, [(8, 12), (20, 23)]); a.plank(3, 28, 8, 4, [(15, 19)])
    a.post(0, 0, 24); a.post(27, 0, 24)
    a.box(1, 14, 30, 19, WOOD); a.bar(2, 29, 15, EDGE); a.bar(2, 29, 16, HI); a.bar(2, 29, 17, OL); a.bar(2, 29, 18, PANEL)
    a.save("bench")
    a = Pic(32, 25)      # from behind: the backrest in front of the seat
    a.box(14, 13, 17, 23, LOW); a.box(14, 21, 17, 24, STONE)
    a.plank(3, 28, 3, 4, [(6, 9), (18, 22)]); a.plank(3, 28, 8, 5, [(12, 15), (23, 25)]); a.box(3, 14, 28, 16, DEEP)
    a.post(0, 0, 24); a.post(27, 0, 24)
    a.save("bench-back")
    a = Pic(16, 41)      # facing west, seen from its near end
    a.post(10, 0, 20)
    a.box(1, 9, 11, 33, WOOD)
    for y in range(10, 33): a.p[2, y] = HI; a.p[3, y] = HI; a.p[6, y] = OL; a.p[7, y] = HI; a.p[10, y] = LOW
    for x, y in ((4, 15), (4, 16), (8, 24), (8, 25), (4, 28)): a.p[x, y] = PANEL
    a.box(1, 33, 11, 36, PANEL); a.bar(2, 10, 34, WOOD)
    a.box(11, 3, 14, 30, WOOD)
    for y in range(4, 30): a.p[12, y] = EDGE
    a.box(2, 36, 5, 40, LOW); a.box(1, 37, 5, 40, STONE)
    a.post(10, 16, 40)
    a.save("bench-side")


def bin_():
    for name, front in (("bin", True), ("bin-plain", False)):
        a = Pic(18, 26)
        a.box(2, 8, 15, 22, PANEL)
        for x in (5, 8, 11): 
            for y in range(9, 22): a.p[x, y] = DEEP
        for x in (1, 13):      # corner logs
            a.box(x, 8, x + 3, 24, WOOD)
            for y in range(9, 24): a.p[x + 1, y] = HI
        a.box(1, 21, 16, 25, STONE); a.bar(2, 15, 24, STONE2); a.p[6, 22] = a.p[6, 23] = a.p[11, 22] = a.p[11, 23] = STONE2
        for y in range(1, 9):      # the shingled lid
            h = [3, 5, 6, 7, 8, 9, 9, 9][y - 1]
            for x in range(9 - h, 9 + h): a.p[x, y] = OL if x in (9 - h, 8 + h) or y in (1, 8) else ROOF_HI if y == 2 else SEAM if y == 5 or (y in (6, 7) and x % 4 == 1) or (y in (3, 4) and x % 4 == 3) else ROOF
        if front:
            a.box(4, 10, 13, 15, DARK); a.bar(5, 12, 11, IRON); a.bar(5, 12, 14, LOW)      # the flap
            a.box(6, 16, 11, 20, CREAM); a.p[8, 17] = a.p[9, 17] = a.p[8, 18] = a.p[9, 18] = ROOF; a.p[8, 19] = SEAM; a.p[9, 19] = SEAM
        a.save(name)


if __name__ == "__main__": bench(); bin_()
