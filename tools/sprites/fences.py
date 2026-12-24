"""Draws the fence sheets by rule: art/fences/<name>.png. `python3 tools/sprites/fences.py`

A sheet is 20 cells across and 12 down, each cell 16 x 40 with the tile's own ground in the bottom 16 rows
(what stands above it covers the tile behind). Columns 0-15: which neighbours are fence (north 1, east 2,
south 4, west 8). 16, 17: a gate in a wall running across, then up and down the map. 18, 19: the feeding
chute the same two ways, drawn over the plain cell. Rows: four variants (x odd 1, y odd 2) for good,
then four for worn, then four for damaged.
"""
import math, os, random
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../../art/fences/")
H = 40; BASE = H - 16
rgb = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
OL = rgb("#2a1a14")
WOOD = [rgb(c) for c in ("#4a2818", "#6e3d20", "#8f5429", "#ad6c36", "#c98a4c")]
OLD = [rgb(c) for c in ("#45352c", "#62503f", "#7d6a54", "#96826a", "#ad9a80")]     # weathered wood
CUT = [rgb("#b98a55"), rgb("#dcb47c")]; OLDCUT = [rgb("#9a8a72"), rgb("#bcab90")]
CREAM = [rgb("#b99c72"), rgb("#e6cfa0"), rgb("#f6e7c4")]
IRON = [rgb("#2e2c33"), rgb("#4a4851"), rgb("#6c6a75"), rgb("#94929c")]
GREY = [rgb(c) for c in ("#4b4a4c", "#66655f", "#828078", "#9d9a8e", "#b8b4a4")]
MOSS = [rgb("#4c6b32"), rgb("#648a40")]
N, E, So, W = 1, 2, 4, 8


class Cell:
    def __init__(s): s.im = Image.new("RGBA", (16, H)); s.p = s.im.load()
    def put(s, x, y, c):      # tile space: y 0-15 is the tile's ground, negative stands above it
        if 0 <= x < 16 and 0 <= y + BASE < H: s.p[x, y + BASE] = tuple(c) + (255,)
    def solid(s, x, y): return 0 <= x < 16 and 0 <= y + BASE < H and s.p[x, y + BASE][3] == 255


def shadow(c, foot):
    for y in range(16):
        for x in range(16):
            if not foot(x, y) and not c.solid(x, y) and (foot(x, y - 1) or foot(x - 1, y) or foot(x - 1, y - 1) or foot(x, y - 2)):
                c.p[x, y + BASE] = (20, 24, 10, 80)


# ---------- log palisade: sharpened stakes with a rope along them ----------
def stake(c, cx, gy, ht, tone, wood, cut):
    l, top = cx - 2, gy - ht
    ramp = [max(0, min(4, v + tone)) for v in (3, 2, 1)]
    for y in range(top, gy + 1):
        d = y - top; half = d * 0.8 + 0.4
        for i in range(5):
            if abs(i - 2) > half: continue
            if abs(i - 2) > half - 1 or i in (0, 4) or d == 0 or y == gy: c.put(l + i, y, OL)
            elif d <= 3: c.put(l + i, y, cut[1] if i <= 2 else cut[0])
            else: c.put(l + i, y, wood[ramp[i - 1]])


def stump(c, cx, gy, ht, tone, R):      # snapped off: a splintered top
    l = cx - 2; up = [R.choice((0, 1, 2, 3)) for _ in range(3)]
    ramp = [max(0, min(4, v + tone)) for v in (3, 2, 1)]
    for i in range(5):
        top = gy - ht - (0 if i in (0, 4) else up[i - 1])
        for y in range(top, gy + 1):
            c.put(l + i, y, OL if i in (0, 4) or y in (top, gy) else OLDCUT[1] if y == top + 1 else OLD[ramp[i - 1]])


def palisade(mask, vx, vy, cond):
    c = Cell(); R = random.Random(vx * 7 + vy * 13 + 5)
    across = mask & (E | W) or not mask & (N | So); P = []
    if across:
        P += [(x, 10) for k, x in enumerate((2, 6, 10, 14)) if (k < 2 and mask & W) or (k > 1 and mask & E) or k in (1, 2) or not mask]
    if mask & (N | So):
        P += [(8, y) for y in (2, 6, 10, 14) if (y < 10 and mask & N) or (y > 10 and mask & So) or (y == 10 and not across)]
    P.sort(key=lambda p: p[1])
    extra = [R.choice((0, 0, 1, 2)) for _ in P]      # uneven heights
    Q = random.Random(vx * 31 + vy * 17 + mask + 3)
    bad = set(Q.sample(range(len(P)), min(len(P) - 1, {"good": 0, "worn": 1, "damaged": max(1, len(P) // 2)}[cond]))) if len(P) > 1 else ({0} if cond == "damaged" else set())
    ropeless = set()
    for k, (x, y) in enumerate(P):
        old = cond == "damaged" or (cond == "worn" and Q.random() < 0.6)
        if cond == "damaged" and k in bad: stump(c, x, y, Q.choice((3, 5, 6)), 0, Q); ropeless.add(x)
        else: stake(c, x, y, 15 + extra[k] - (5 if k in bad else 0), 0, OLD if old else WOOD, OLDCUT if old else CUT)
    if across:
        for x in range(16):
            if mask and ((x < 4 and not mask & W) or (x > 12 and not mask & E)): continue
            if any(abs(x - r) <= 2 for r in ropeless) or (mask & So and 6 <= x <= 10): continue
            if cond == "worn" and 5 + 4 * vx <= x <= 7 + 4 * vx: continue            # the rope has frayed through
            for y, col in ((3, CREAM[1]), (4, CREAM[0])):
                if c.solid(x, y): c.put(x, y, col if x % 4 else WOOD[0])
    F = set(P); shadow(c, lambda x, y: any(abs(x - a) <= 2 and y == b for a, b in F)); return c.im


# ---------- stone wall: mossy boulders ----------
def voronoi(seed, n, w, h, sx, sy, relax=6):      # rounded stones that repeat every w x h
    R = random.Random(seed); P = [(R.random() * w, R.random() * h) for _ in range(n)]
    def near(x, y): return min(((min(abs(x - a), w - abs(x - a)) / sx) ** 2 + (min(abs(y - d), h - abs(y - d)) / sy) ** 2, i) for i, (a, d) in enumerate(P))[1]
    for _ in range(relax):
        acc = [[0, 0, 0] for _ in P]
        for y in range(h):
            for x in range(w):
                i = near(x + .5, y + .5); a, d = P[i]
                acc[i][0] += (x + .5 - a + w / 2) % w - w / 2; acc[i][1] += (y + .5 - d + h / 2) % h - h / 2; acc[i][2] += 1
        P = [((a + t[0] / max(1, t[2])) % w, (d + t[1] / max(1, t[2])) % h) for (a, d), t in zip(P, acc)]
    return [[near(x + .5, y + .5) for x in range(w)] for y in range(h)]


def stones(ids, w, h, seed, hi):      # light from the top left, dark joints: indexes into GREY
    R = random.Random(seed); tone = {}; T = [[0] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            i = ids[y][x]; tone.setdefault(i, R.choice((0, 0, 0, 1, -1)))
            if ids[(y + 1) % h][x] != i or ids[y][(x + 1) % w] != i: v = 0
            elif ids[(y - 1) % h][x] != i or ids[y][(x - 1) % w] != i: v = 3 + hi + min(0, tone[i])
            else: v = 2 + hi + tone[i]
            T[y][x] = max(0, min(4, v))
    return T


FRONT = stones(voronoi(11, 9, 32, 14, 1.2, 1), 32, 14, 3, 0)
TOP_ID = voronoi(12, 18, 32, 32, 1.1, 1); TOP = stones(TOP_ID, 32, 32, 8, 2)
WALL_H = 11


def stone(mask, vx, vy, cond):
    c = Cell(); Q = random.Random(vx * 31 + vy * 17 + 3)
    def foot(x, y):
        ix, iy = 2 <= x < 14, 3 <= y < 13
        return (ix and iy) or (ix and ((y < 3 and mask & N) or (y >= 13 and mask & So))) or (iy and ((x < 2 and mask & W) or (x >= 14 and mask & E)))
    # whole stones knocked out of the top: a few when worn, many and deeper when damaged
    gone, deep = {"good": (0, 0), "worn": (4, 3), "damaged": (9, 7)}[cond]
    out = set(random.Random(21).sample(range(18), gone))
    tall = lambda x, y: WALL_H - (deep if TOP_ID[(y + 16 * vy) % 32][(x + 16 * vx) % 32] in out else 0)
    for y in range(16):
        for x in range(16):
            if not foot(x, y): continue
            h = tall(x, y); X, Y = x + 16 * vx, y + 16 * vy
            side = not foot(x - 1, y) or not foot(x + 1, y)
            for d in range(1, h + 1):      # the face below the top
                v = 0 if d == 1 else max(0, FRONT[(WALL_H - h + d - 1) % 14][X % 32] - (1 if d < h - 1 else 2))
                c.put(x, y - h + d, OL if side or (d == h and not foot(x, y + 1)) else GREY[v])
            col = GREY[TOP[Y % 32][X % 32] if h == WALL_H else max(0, TOP[Y % 32][X % 32] - 1)]
            m = math.sin(X * math.pi / 8 + 1) + math.sin(Y * math.pi / 8 + X * math.pi / 16) + Q.random() * .5
            if h == WALL_H and m > 1: col = MOSS[1] if m > 1.35 else MOSS[0]
            c.put(x, y - h, OL if side or not foot(x, y - 1) else col)
    # moss hanging down the face, thicker with neglect
    lim = {"good": 1.75, "worn": 1.2, "damaged": 1.0}[cond]
    if not mask & So:
        for x in range(3 if not mask & W else 0, 13 if not mask & E else 16):
            for y in range(3, 12):
                m = math.sin((x + 16 * vx) * math.pi / 8 + 1) + math.sin(y * math.pi / 8 + (x + 16 * vx) * math.pi / 16) + Q.random() * .5
                if m > lim and tall(x, 12) == WALL_H and c.solid(x, y): c.put(x, y, MOSS[0])
    shadow(c, foot); return c.im


# ---------- gates and chutes ----------
def post(c, kind, x0, w, top, gy, cond):
    wood = OLD if cond != "good" else WOOD
    for y in range(top, gy + 1):
        for i in range(w):
            if i in (0, w - 1) or y in (top, gy): col = OL
            elif kind == "palisade": col = CREAM[2 if y == top + 1 else 1] if y <= top + 2 else wood[0] if y == top + 3 else wood[4 if i == 1 else 2 if i < w - 2 else 1]
            else: col = GREY[4 if y <= top + 2 else 0 if y == top + 3 or (y - top) % 5 == 3 else 3 if i == 1 else 2 if i < w - 2 else 1]
            c.put(x0 + i, y, col)


def gate(kind, down, cond):
    c = Cell(); wood = OLD if cond != "good" else WOOD; gy = 10 if kind == "palisade" else 12
    if not down:      # a plank door between two posts
        for y in range(gy - 14, gy):
            for x in range(3, 13):
                if cond == "damaged" and x in (6, 7) and y < gy - 7 + x % 2: continue      # a plank has gone
                k = x % 3; col = wood[1] if k == 2 else wood[4] if k == 0 else wood[3]
                if y in (gy - 14, gy - 1): col = OL
                elif y in (gy - 11, gy - 4): col = IRON[1]
                elif y in (gy - 10, gy - 3): col = IRON[0]
                c.put(x, y, col)
        for x in (10, 11): c.put(x, gy - 8, CREAM[2]); c.put(x, gy - 7, CREAM[0])
        post(c, kind, 0, 4, gy - 17, gy, cond); post(c, kind, 12, 4, gy - 17, gy, cond)
        shadow(c, lambda x, y: y == gy)
    else:      # the same door seen along its top edge, a post at each end
        x0, x1 = (5, 12) if kind == "palisade" else (3, 13)
        post(c, kind, x0, x1 - x0, -17, 0, cond)
        a, b = (6, 11) if kind == "palisade" else (5, 11)
        for y in range(-12, 14):
            for x in range(a, b):
                col = OL if x in (a, b - 1) else IRON[2 if x == a + 1 else 1] if y in (-10, -5) else wood[4 if x == a + 1 else 3]
                if cond == "damaged" and y in (-8, -7) and x > a + 1: col = OL
                c.put(x, y, col)
        post(c, kind, x0, x1 - x0, -3, 15, cond)
        shadow(c, lambda x, y: a <= x < b)
    return c.im


def chute(kind, down):      # a steel hatch in the wall with a tray for the food
    c = Cell(); top = -5 if kind == "palisade" else 1
    if not down:
        for y in range(top - 1, top + 9):
            for x in range(3, 13):
                edge = x in (3, 12) or y in (top - 1, top + 8)
                col = OL if edge else IRON[3] if y == top or x == 4 else IRON[1] if x == 11 else IRON[0] if y < top + 5 else IRON[3 if y == top + 5 else 2]
                if not edge and 4 < x < 11 and top < y < top + 5: col = (18, 14, 16)
                c.put(x, y, col)
    else:
        z = 0 if kind == "palisade" else -2
        for y in range(z - 8, z + 2):
            for x in range(3, 14 if kind == "palisade" else 13):
                r = 13 if kind == "palisade" else 12
                edge = x in (3, r) or y in (z - 8, z + 1)
                c.put(x, y, OL if edge else (18, 14, 16) if 5 < x < r - 2 and z - 6 < y < z - 1 else IRON[3] if y == z - 7 or x == 4 else IRON[2 if y < z else 1])
    return c.im


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in (("palisade", palisade), ("stone", stone)):
        a = Image.new("RGBA", (16 * 20, H * 12))
        for r, cond in enumerate(("good", "worn", "damaged")):
            for v in range(4):
                y = (r * 4 + v) * H
                for m in range(16): a.paste(fn(m, v & 1, v >> 1, cond), (m * 16, y))
                for k in (0, 1): a.paste(gate(name, k, cond), ((16 + k) * 16, y)); a.paste(chute(name, k), ((18 + k) * 16, y))
        a.save(OUT + name + ".png")
