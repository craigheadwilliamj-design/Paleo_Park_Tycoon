"""The water filters from their other sides, built from the front pictures and their colours: <name>-side.png has the window toward the
left (the game mirrors it for the right) and the big pipe coming down the end nearest us; <name>-back.png has no window or door and keeps the
pipe where the front has it, so the game plumbs it in the same way. The front pictures are the user's and are only read.

  python3 tools/sprites/filters.py
"""
from PIL import Image

B = "art/buildings/"
hx = lambda s: tuple(int(s[k:k + 2], 16) for k in (1, 3, 5)) + (255,)
OL, TEAL, STEEL = hx("#0e100e"), [hx(c) for c in "#8fbbc7 #529792 #478682 #316262".split()], [hx(c) for c in "#979cb5 #80869e #68708b #4f566d #2e3343".split()]
CREAM = [hx(c) for c in "#fdf1d8 #eed6b1 #d6b693 #b08f72 #76625a".split()]
STONE = [hx(c) for c in "#b3a59e #7d716e #6a6160".split()]
GLASS, SHINE, RIVET, RIVET2 = map(hx, "#2783b8 #57b5e3 #f6e8d1 #a9907e".split())
load = lambda n: Image.open(f"{B}{n}.png").convert("RGBA")


class Pic:
    def __init__(self, w, h): self.im = Image.new("RGBA", (w, h)); self.p = self.im.load()
    def box(self, x0, y0, x1, y1, c, line=None):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.p[x, y] = line if line and (x in (x0, x1) or y in (y0, y1)) else c
    def put(self, im, x, y): self.im.alpha_composite(im, (x, y)); self.p = self.im.load()
    def rivet(self, x, y): self.p[x, y] = RIVET; self.p[x + 1, y] = RIVET2; self.p[x, y + 1] = RIVET2; self.p[x + 1, y + 1] = STEEL[4]


def fill(p, x0, y0, x1, y1, col):      # each row in the colour it has at column col
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): p[x, y] = p[col, y]


def pipe(a, x, y0, y1, w, cols=TEAL, cap=False):      # upright, lit from the left
    for y in range(y0 + cap, y1 + 1):
        a.p[x, y] = a.p[x + w - 1, y] = OL
        for k in range(1, w - 1): a.p[x + k, y] = cols[0] if k == 1 + (w > 6) else cols[3] if k >= w - 2 - (w > 6) else cols[1] if k < w // 2 else cols[2]
    if cap:      # it bends away from us at the top
        for k in range(1, w - 1): a.p[x + k, y0 - 1] = OL; a.p[x + k, y0] = cols[0] if k < w - 2 else cols[1]


def edge(a):      # a dark line round all of it
    w, h = a.im.size; p = a.p; gap = lambda x, y: not (0 <= x < w and 0 <= y < h) or not p[x, y][3]
    for x, y in [(x, y) for y in range(h) for x in range(w) if p[x, y][3] and (gap(x - 1, y) or gap(x + 1, y) or gap(x, y - 1) or gap(x, y + 1))]: p[x, y] = OL


def collar(a, x0, y0, x1, y1):
    a.box(x0, y0, x1, y1, STEEL[2], OL)
    for x in range(x0 + 1, x1): a.p[x, y0 + 1] = STEEL[0]; a.p[x, y1 - 1] = STEEL[3]


def porthole(a, x, y, h, w=6):      # a round window seen from its edge, standing out to the left: the glass is its left side
    mid = (h - 1) / 2
    for j in range(h):
        t = 1 - ((j - mid) / (mid + .5)) ** 2; l = round(w - 1 - (w - 1) * t ** .5)
        for k in range(l, w): a.p[x + k, y + j] = OL if k == l or j in (0, h - 1) else STEEL[1] if j < h // 3 else STEEL[2] if k < w - 1 else STEEL[4]
        if h * .2 < j < h * .8 and l + 1 < w - 1:
            for k in range(l + 1, min(l + 3, w - 1)): a.p[x + k, y + j] = SHINE if j < h * .36 else GLASS


# ---- Pump House ----
front = load("pumphouse")
back = front.copy(); p = back.load(); cream = hx("#f1dbba")
for y in range(41, 66):      # the tank without its window
    for x in range(49, 77): p[x, y] = cream if x < 75 else hx("#d7ba9d")
fill(p, 50, 66, 78, 73, 57)
for y in range(50, 80):      # the wall without its door
    for x in range(12, 35): p[x, y] = cream if x < 33 or y < 58 else hx("#d7ba9d")
fill(p, 11, 80, 35, 86, 10)
bare = back.copy()
a = Pic(96, 87); a.put(back, 0, 0)
a.box(14, 55, 31, 70, STEEL[2], OL)      # a vent in the wall
for y in range(57, 69, 3): a.box(16, y, 29, y, STEEL[4]); a.box(16, y + 1, 29, y + 1, STEEL[0])
for x in (58, 69): a.box(x, 32, x + 2, 80, STEEL[2], OL)      # a ladder up the tank
for y in range(35, 80, 5): a.box(61, y, 68, y + 1, STEEL[1]); a.box(61, y + 2, 68, y + 2, STEEL[4])
a.im.save(B + "pumphouse-back.png")

H = 118; a = Pic(52, H); foot = H - 1
a.box(3, foot - 48, 48, foot, STONE[0], OL)      # the slab it all stands on, running back
a.box(4, foot - 5, 47, foot - 1, STONE[1]); a.box(4, foot - 2, 47, foot - 1, STONE[2])
top = foot - 88; a.box(6, top + 8, 45, foot - 44, cream, OL)      # the building behind: its end wall, then its roof from above
for x in (7, 40): a.box(x, top + 8, x + 4, foot - 45, STEEL[2]); a.box(x + 4, top + 8, x + 4, foot - 45, STEEL[4])
a.box(3, top - 28, 48, top + 9, STEEL[2], OL); a.box(4, top - 27, 47, top - 26, STEEL[0]); a.box(4, top - 25, 5, top, STEEL[1]); a.box(46, top - 25, 47, top, STEEL[3])
a.box(4, top + 1, 47, top + 1, TEAL[0]); a.box(4, top + 2, 47, top + 6, STEEL[3]); a.box(4, top + 7, 47, top + 8, STEEL[4])
tank = bare.crop((41, 15, 85, 80)); q = tank.load()      # round, so it's the same from here, without the pipe at its side
for y in range(tank.height):
    for x in range(tank.width):
        X, Y = x + 41, y + 15; c = q[x, y][:3]
        if Y < 34 and X > 80 and (c in [t[:3] for t in TEAL + STEEL] or X > 82): q[x, y] = (0, 0, 0, 0)
        if Y in (33, 34) and X < 42 or X == 84 or Y < 18 and X < 50: q[x, y] = (0, 0, 0, 0)
for y in range(20, 65):
    if q[0, y][3] or y < 57: q[0, y] = OL if y < 60 else (0, 0, 0, 0)
    if 20 <= y < 62: q[42, y] = OL
a.put(tank, 4, foot - 72)
porthole(a, 0, foot - 46, 26, 8)
a.put(front.crop((10, 33, 30, 41)), 16, top - 17)      # where the pipe comes out of the roof, and over to the tank
pipe(a, 21, top - 20, foot - 72, 9, cap=True); a.put(front.crop((58, 15, 70, 25)), 20, foot - 73)
a.put(front.crop((32, 0, 47, 16)), 18, top - 7)
collar(a, 20, foot - 56, 31, foot - 50); pipe(a, 21, foot - 49, foot - 9, 9); collar(a, 20, foot - 40, 31, foot - 36); collar(a, 19, foot - 10, 32, foot - 3)
edge(a); a.im.save(B + "pumphouse-side.png")

# ---- Sand Filter ----
front = load("sandfilter"); T2 = [hx(c) for c in "#76b8bc #6e8396 #516b7a #316a69".split()]
back = front.copy(); p = back.load()
fill(p, 19, 15, 30, 37, 17); fill(p, 31, 15, 41, 37, 42)
a = Pic(64, 48); a.put(back, 0, 0)
a.box(23, 19, 37, 32, STEEL[2], OL); a.box(24, 20, 36, 20, STEEL[0]); a.box(24, 31, 36, 31, STEEL[3])      # a bolted plate
for x in (25, 34):
    for y in (21, 28): a.rivet(x, y)
a.box(28, 25, 32, 26, STEEL[4])
a.im.save(B + "sandfilter-back.png")

R, L = 14, 42; H = 82; a = Pic(32, H); foot = H - 1; cx, cy = 16, foot - 8 - R      # a barrel of radius R seen from its end, L long
a.box(3, foot - 30, 29, foot, STONE[0], OL); a.box(4, foot - 2, 28, foot - 1, STONE[2])
for x in (6, 21): a.box(x, foot - 11, x + 5, foot - 3, STEEL[2], OL); a.box(x + 1, foot - 10, x + 1, foot - 4, STEEL[1])
half = [round((max(0, (R + .4) ** 2 - (k - R) ** 2)) ** .5) for k in range(2 * R + 1)]      # how tall it is at each column, up and down from its middle
for k in range(2 * R + 1):
    x = cx - R + k; hi, lo = cy - half[k], cy + half[k]; tone = 2 if k < 3 else 1 if k < 8 else 0 if k < 11 else 1 if k < 18 else 2 if k < 24 else 3
    for y in range(hi - L, lo + 1):
        s = hi - y      # how far back along its top; below 0 it's the round end
        if s >= 0: c = CREAM[tone]
        else:
            d = ((k - R) ** 2 + (y - cy) ** 2) ** .5; c = CREAM[1] if y < cy + 3 else CREAM[2] if y < cy + 9 else CREAM[3]
            if k > 22 and y >= cy - 6: c = CREAM[3 if y > cy + 2 else 2]
            if s > -2: c = CREAM[2]      # the edge of it
        for at in (4, L - 9):
            if at <= s < at + 5: c = STEEL[4] if s == at else STEEL[1 if tone < 2 and k > 2 else 2 if tone < 3 else 3]
        a.p[x, y] = OL if y in (hi - L, lo) or k in (0, 2 * R) else c
for at in (4, L - 9):
    for k in (6, 21): a.rivet(cx - R + k, cy - half[k] - at - 3)
porthole(a, 0, cy - 30, 20, 5)
y = cy - R - 21; collar(a, 7, y - 5, 24, y + 3)      # the cap on top
for x in (9, 21): a.rivet(x, y - 2)
pipe(a, 12, y - 8, foot - 8, 8, T2, cap=True); collar(a, 11, cy - R + 1, 20, cy - R + 5); collar(a, 10, foot - 8, 21, foot - 3)
a.put(front.crop((54, 19, 64, 30)), 11, cy - 5)
edge(a); a.im.save(B + "sandfilter-side.png")

# ---- Water Filter ----
front = load("filter"); p = front.load(); T3 = [hx(c) for c in "#abd0e1 #54b7bb #388e91 #29696f".split()]
def shut(im):      # without its window
    p = im.load()
    for y in range(12, 25):
        for x in range(11, 24): p[x, y] = hx("#eee0c4") if x < 20 else hx("#dfd0b6") if x < 22 else hx("#c7b7a3")
a = Pic(32, 33); a.put(front, 0, 0); shut(a.im); a.p = a.im.load()
a.box(13, 14, 20, 21, hx("#607c96"), hx("#36495d")); a.box(14, 15, 19, 15, hx("#9cb4ca")); a.box(15, 18, 18, 18, hx("#36495d"))
a.im.save(B + "filter-back.png")
a = Pic(32, 33); shut_im = front.copy(); shut(shut_im); body = shut_im.crop((8, 0, 27, 30)); q = body.load()
for y in range(30):      # only the tank: no pump on its left, no pipe on its right
    for x in range(19):
        if x + 8 > 21 and y < 6 or x + 8 > 24 and y < 9 or x + 8 > 26 or x + 8 < 9: q[x, y] = (0, 0, 0, 0)
a.put(front.crop((0, 30, 29, 33)), 2, 30); a.put(body, 7, 0)
OL3 = hx("#1e1414")
for y in range(9, 29): a.p[8, y] = a.p[24, y] = OL3; a.p[25, y] = (0, 0, 0, 0)
for x, y in ((21, 6), (22, 7), (23, 8)): a.p[x, y] = OL3
porthole(a, 5, 12, 12, 5)
pipe(a, 14, 6, 27, 6, T3, cap=True); collar(a, 13, 25, 20, 29); a.put(front.crop((26, 14, 32, 19)), 14, 14)
a.im.save(B + "filter-side.png")
