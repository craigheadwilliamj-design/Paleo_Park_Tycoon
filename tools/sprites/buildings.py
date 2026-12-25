"""Buildings drawn by rule to match the guest stands: the food shed and the park entrance.

  python3 tools/sprites/buildings.py

The shed (64 x 68, front, back and side) takes its timber frame and roof from the stands' own art (kiosk-back.png and
kiosk-side.png) and gets plank walls and barn doors. The entrance (80 x 88) is one view: it always stands at the map's
bottom edge facing in, so the camera sees its outside. Its archway is see-through, so guests show as they walk in.
"""
import os
from PIL import Image

DIR = os.path.join(os.path.dirname(__file__), "..", "..", "art")
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
OL = hx("#2b1b12")
WOOD = [hx(c) for c in ("#5c321a", "#7d4524", "#9c5a30", "#b87342")]      # the stands' orange timber, dark to light
PLANK = [hx(c) for c in ("#5a4128", "#7a5a38", "#94714a", "#a8855c")]
CREAM = [hx(c) for c in ("#b89a6c", "#d8bd8c", "#f3dca8", "#fff0c8")]
ROOF = [hx(c) for c in ("#1c2c1c", "#2f4a30", "#40603f", "#4f7350", "#5c8059")]
STONE = [hx(c) for c in ("#5b5650", "#7d776d", "#9c9587", "#b8b0a0", "#d0c9b8")]
PATH = [hx(c) for c in ("#b09a72", "#c8b48a")]      # the park's path color
DARK = hx("#241812"); IRON = hx("#3c3c44"); HAY = [hx("#b08a34"), hx("#d8b450"), hx("#efd27a")]; LEAF = [hx("#3f6f34"), hx("#68a04a")]; MEAT = [hx("#8c3a32"), hx("#c25a4a"), hx("#f0dcc0")]


class Art:
    def __init__(self, im): self.im = im; self.p = im.load()
    def put(self, x, y, c, a=255):
        if 0 <= x < self.im.width and 0 <= y < self.im.height: self.p[x, y] = tuple(c) + (a,)
    def box(self, x0, y0, x1, y1, fill, line=OL):      # inclusive corners, with an outline
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                edge = x in (x0, x1) or y in (y0, y1)
                if edge and line is None: self.put(x, y, fill)
                else: self.put(x, y, line if edge else fill)
    def rows(self, rows, x0, y0, key):
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch in key: self.put(x0 + x, y0 + y, key[ch])
    def planks(self, x0, y0, x1, y1, ramp=PLANK, w=5, shade=2):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                k = (x - x0) % w; b = (x - x0) // w
                v = 0 if k == w - 1 else 3 if k == 0 else 2
                if v and (y * 3 + b * 7) % 23 == 0: v = 1      # a nail or a knot
                if y < y0 + shade: v = max(0, v - 1)
                self.put(x, y, ramp[v])


def crate(a, x, y, w=9, h=8):
    a.box(x, y, x + w - 1, y + h - 1, PLANK[2]); 
    for i in range(1, w - 1): a.put(x + i, y + 1, PLANK[3]); a.put(x + i, y + h // 2, PLANK[0])


def sack(a, x, y):
    a.rows([".ooo.", "oCCco", ".oco.", "oCccBo"[:6], "CCccBo", "oCcBBo", ".oooo."], x, y, {"o": OL, "C": CREAM[2], "c": CREAM[1], "B": CREAM[0]})


def barn_door(a, x0, y0, x1, y1):
    a.planks(x0, y0, x1, y1, w=4, shade=0)
    n, m = x1 - x0, y1 - y0
    for k in range(m + 1):      # the brace
        x = x0 + round(n * k / m)
        a.put(x, y1 - k, CREAM[2]); a.put(min(x1, x + 1), y1 - k, CREAM[1])
    for y in range(y0, y1 + 1): a.put(x0, y, CREAM[2]); a.put(x1, y, CREAM[1])
    for x in range(x0, x1 + 1): a.put(x, y0, CREAM[2]); a.put(x, y1, CREAM[1])
    for y in range(y0, y1 + 1): a.put(x0 - 1, y, OL); a.put(x1 + 1, y, OL)


def shed():
    load = lambda n: Image.open(os.path.join(DIR, "buildings", n + ".png")).convert("RGBA")
    # Front: sliding barn doors half open on the stores.
    f = Art(load("kiosk-back")); f.planks(11, 40, 53, 60)
    f.box(22, 42, 42, 66, DARK)
    for x in range(23, 42): f.put(x, 43, (12, 8, 6)); f.put(x, 66, PLANK[1]); f.put(x, 65, PLANK[2])
    crate(f, 24, 56); crate(f, 33, 57, 8, 8); crate(f, 27, 49, 9, 8); sack(f, 36, 51)
    f.rows([".gG.g.", "gGgGgG"], 28, 47, {"g": LEAF[0], "G": LEAF[1]})
    for x in range(12, 53): f.put(x, 40, IRON); f.put(x, 41, OL)      # the rail
    barn_door(f, 13, 42, 21, 64); barn_door(f, 43, 42, 51, 64)
    for x in (15, 19, 45, 49): f.put(x, 41, IRON); f.put(x, 42, IRON)
    f.box(22, 26, 42, 37, CREAM[2])      # the sign: a leaf and a ham
    for x, y in ((22, 26), (42, 26), (22, 37), (42, 37)): f.put(x, y, WOOD[1])
    f.rows(["...gg", ".gGGg", "gGGgg", "gGgg.", "ggg..", "o...."], 25, 29, {"g": LEAF[0], "G": LEAF[1], "o": LEAF[0]})
    f.rows([".mmm...", "mMMMm..", "mMMMmw.", ".mmm.ww", "......w"], 33, 29, {"m": MEAT[0], "M": MEAT[1], "w": OL})
    # Back: planks and a shuttered hatch.
    b = Art(load("kiosk-back")); b.planks(11, 40, 53, 60)
    b.box(25, 43, 39, 54, CREAM[2]); b.planks(27, 45, 37, 52, w=6, shade=0)
    for x in range(27, 38): b.put(x, 48, PLANK[0])
    # Side: planks, a barred window, and feed stacked against the wall.
    s = Art(load("kiosk-side")); s.planks(11, 39, 53, 61)
    s.box(17, 43, 31, 53, CREAM[2]); s.box(19, 45, 29, 51, DARK)
    for x in (22, 26): 
        for y in range(46, 51): s.put(x, y, CREAM[1])
    for x, y in ((37, 58), (45, 58), (41, 51)):      # hay bales
        s.box(x, y, x + 8, y + 7, HAY[1])
        for i in range(1, 8): s.put(x + i, y + 1, HAY[2]); s.put(x + i, y + 6, HAY[0])
        for k in range(1, 7): s.put(x + 2, y + k, WOOD[1]); s.put(x + 6, y + k, WOOD[1])
    for n, a in (("shed", f), ("shed-back", b), ("shed-side", s)): a.im.save(os.path.join(DIR, "buildings", n + ".png"))


FONT = {"P": ["###.", "#..#", "#..#", "###.", "#...", "#...", "#..."], "A": [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
        "L": ["#...", "#...", "#...", "#...", "#...", "#...", "####"], "E": ["####", "#...", "#...", "###.", "#...", "#...", "####"],
        "O": [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."], "R": ["###.", "#..#", "#..#", "###.", "##..", "#.#.", "#..#"],
        "K": ["#..#", "#.#.", "##..", "##..", "#.#.", "#..#", "#..#"]}


def entrance():
    W, H = 80, 88; a = Art(Image.new("RGBA", (W, H)))
    gy = H - 1
    for y in range(H - 32, H):      # paving through the arch, on the footprint
        for x in range(21, 59):
            a.put(x, y, PATH[0] if (x * 7 + y * 13 + x * y) % 97 == 0 else PATH[1])
    for x0 in (1, 57):      # a stone gatehouse each side, 22 wide
        x1 = x0 + 21
        a.box(x0 + 2, 46, x1 - 2, gy - 1, WOOD[2])
        for y in range(47, gy - 1):      # stonework
            r = (y - 47) // 5
            for x in range(x0 + 3, x1 - 2):
                q = (x + (r % 2) * 4) % 8; seam = q == 7 or (y - 47) % 5 == 4
                v = 0 if seam else 3 if (y - 47) % 5 == 0 or q == 0 else 2
                if x > x1 - 7: v = max(0, v - 1)
                if y < 50: v = max(0, v - 1)
                a.put(x, y, STONE[v])
        a.box(x0 + 1, gy - 5, x1 - 1, gy, CREAM[2])      # plinth
        for x in range(x0 + 2, x1 - 1): a.put(x, gy - 1, CREAM[0]); a.put(x, gy - 4, CREAM[3])
        for px in (x0 + 2, x1 - 5):      # corner posts, with the stands' cream bindings
            for y in range(46, gy - 4):
                for i in range(4): a.put(px + i, y, OL if i in (0, 3) else WOOD[3 if i == 1 else 2])
            for y in (56, 57, 59, 60):
                for i in range(-1, 5): a.put(px + i, y, OL if i in (-1, 4) else CREAM[3 if i < 2 else 1])
        # Ticket window, its counter at a guest's chest.
        a.box(x0 + 6, 58, x1 - 6, 71, CREAM[2]); a.box(x0 + 7, 59, x1 - 7, 69, DARK)
        for x in range(x0 + 8, x1 - 7): a.put(x, 60, hx("#c0504d") if (x - x0) % 4 < 2 else CREAM[3]); a.put(x, 61, hx("#8c3a32") if (x - x0) % 4 < 2 else CREAM[1])
        for i, c in ((9, hx("#e0a83c")), (12, hx("#4f81bd"))): 
            for y in (66, 67, 68): a.put(x0 + i, y, c); a.put(x0 + i + 1, y, c)
        a.box(x0 + 5, 70, x1 - 5, 72, CREAM[3])
        # A pitched roof in the stands' green, its eaves past the walls.
        for y in range(24, 47):
            t = (y - 24) / 22; half = round(5 + 6.5 * t); cx = x0 + 10.5
            l, r = round(cx - half), round(cx + half)
            for x in range(l, r + 1):
                row = (y - 24) % 5
                v = 1 if row == 4 else 4 if row == 0 else 3 if x < cx else 2
                a.put(x, y, ROOF[0] if x in (l, r) or y in (24, 46) or row == 4 and (x + y) % 6 < 5 else ROOF[v])
        for x in range(x0 - 1, x1 + 2): 
            if (x - x0) % 4 < 2: a.put(x, 47, ROOF[0])
        for y in range(20, 25):
            for i in range(4): a.put(x0 + 9 + i, y, OL if i in (0, 3) or y == 20 else WOOD[3 if i == 1 else 2])
    # Two log beams across, and the name board hung on them.
    for y0 in (30, 47):
        for y in range(y0, y0 + 5):
            for x in range(20, 60):
                k = y - y0; v = 3 if k == 1 else 1 if k == 3 or (x * 5 + y) % 17 == 0 else 2
                a.put(x, y, OL if k in (0, 4) else WOOD[v])
    a.box(14, 33, 65, 48, CREAM[2])
    for x in range(15, 65): a.put(x, 34, CREAM[3]); a.put(x, 47, CREAM[1])
    for x, y in ((14, 33), (65, 33), (14, 48), (65, 48)): a.p[x, y] = tuple(WOOD[1]) + (255,)
    x = 16
    for word in ("PALEO", "PARK"):
        for ch in word:
            for y, r in enumerate(FONT[ch]):
                for i, q in enumerate(r):
                    if q == "#": a.put(x + i, 37 + y, hx("#3a5a34"))
            x += 5
        x += 3
    # A sail-backed Dimetrodon standing on the top beam, cut from the game's own.
    d = Image.open(os.path.join(DIR, "animals", "dimetrodon-stand-east.png")).convert("RGBA"); d = d.crop(d.getbbox())
    w, h = round(d.width * .56), round(d.height * .56); m = {}
    for y in range(h):
        for x in range(w):
            box = [(i, j) for i in range(int(x / .56), min(d.width, int((x + 1) / .56) + 1)) for j in range(int(y / .56), min(d.height, int((y + 1) / .56) + 1))]
            if sum(d.getpixel(q)[3] > 127 for q in box) * 2 >= len(box): m[x, y] = 1
    x0, y0 = 40 - w // 2, 31 - h
    for (x, y) in m:      # an outline all round, then bronze: lit along the top, dark underneath, ribs in the sail
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + i, y + j) not in m and y0 + y + j < 31: a.put(x0 + x + i, y0 + y + j, OL)
    for (x, y) in m:
        above = next(k for k in range(1, 40) if (x, y - k) not in m); below = next(k for k in range(1, 40) if (x, y + k) not in m)
        sail = above + below > 14 and y < h * .55
        a.put(x0 + x, y0 + y, hx("#e8c06a") if above == 1 else hx("#8a672c") if below <= 2 or sail and x % 3 == 0 else hx("#b98d42"))
    a.im.save(os.path.join(DIR, "buildings", "entrance.png"))


if __name__ == "__main__":
    shed(); entrance()
