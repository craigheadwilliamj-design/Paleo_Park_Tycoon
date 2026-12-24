"""Draws the fence sheets by rule: art/fences/<name>.png. `python3 tools/sprites/fences.py`

A sheet is 22 cells across and 36 down, each cell 16 x 40 with the tile's own ground in the bottom 16 rows
(what stands above it covers the tile behind). Columns 0-15: which neighbours are fence (north 1, east 2,
south 4, west 8). 16, 17: a gate in a wall running across, then up and down the map. 18, 19: the feeding
chute the same two ways, drawn over the plain cell. 20, 21 (damaged only): the broken west and east
end of a wall running across, drawn over the plain cell beside a tile that still stands. Rows: 12 for good, 12 for worn, 12 for damaged,
each three sets (picked per tile, so wear doesn't repeat) of four variants (x odd 1, y odd 2).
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


def palisade(mask, vx, vy, cond, pick=0):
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


def boulder(c, cx, gy, w, h, tone=0, moss=False):      # one loose stone, its foot on gy
    x0 = cx - w // 2; r = 2 if w > 5 and h > 5 else 1
    inside = lambda i, j: 0 <= i < w and 0 <= j < h and min(i, w - 1 - i) + min(j, h - 1 - j) >= r
    for j in range(h):
        for i in range(w):
            if not inside(i, j): continue
            edge = not all(inside(i + a, j + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            v = 4 if i + j < (w + h) * 0.42 else 3 if i + j < (w + h) * 0.62 else 2 if j < h - 2 else 1
            col = MOSS[1 if i < w // 2 else 0] if moss and j <= 2 else GREY[max(0, v - tone)]
            c.put(x0 + i, gy - h + 1 + j, OL if edge else col)


def stone(mask, vx, vy, cond, pick=0, end=0):
    c = Cell(); Q = random.Random(vx * 31 + vy * 17 + 3)
    def foot(x, y):
        ix, iy = 2 <= x < 14, 3 <= y < 13
        return (ix and iy) or (ix and ((y < 3 and mask & N) or (y >= 13 and mask & So))) or (iy and ((x < 2 and mask & W) or (x >= 14 and mask & E)))
    across, down = mask & (E | W), mask & (N | So)
    # Damaged: a wall running across falls to a low heap, so one tile is a breach and a row of them one long
    # ruin; `end` 1 or 2 is the broken west or east end, laid over it beside a wall still standing. One running down the map caves in along the whole tile, as its near end would hide anything less.
    # Big loose stones lie in the break. Corners and junctions stay up, cracked.
    fell = cond == "damaged" and not (across and down)
    mid = (8, 7, 9)[pick]
    chip = {1: 11 - 6 * vx} if cond == "worn" and not down else {}      # worn, second look: a stone gone from the top
    def tall(x, y):
        if fell and down: return 4
        if fell:
            e = x if end == 1 else 15 - x
            return 4 + round(1.4 * math.sin((x + 16 * vx) * math.pi / 8 + pick * 2)) if not end else WALL_H if e < 2 else 4
        if pick in chip and abs(x - chip[pick]) <= 3 and y < 9 - abs(x - chip[pick]): return WALL_H - min(3, 4 - abs(x - chip[pick]))
        return WALL_H
    heap = []
    if fell and down:
        k = 1 if pick % 2 else -1
        heap = [(8 - 3 * k, 5, 7, 6, 0, False), (8 + 3 * k, 7, 6, 5, 1, False), (8 - k, 10, 7, 6, 0, True), (8 + 2 * k, 13, 6, 5, 0, False), (8 + 7 * k, 9 + pick, 5, 5, 0, False)]
    elif fell and not end:
        heap = [(mid - 1, 7, 7, 6, 1, False), (mid + 3, 10, 6, 5, 0, pick == 1), (mid - 3, 11, 7, 6, 0, pick == 0), (mid + 1, 13, 7, 6, 0, pick == 2), (mid + (6 if pick == 1 else -5), 15, 5, 4, 0, False)]
    for y in range(16):
        for x in range(16):
            if not foot(x, y): continue
            h = tall(x, y); X, Y = x + 16 * vx, y + 16 * vy
            side = not foot(x - 1, y) or not foot(x + 1, y)
            for d in range(1, h + 1):      # the face below the top
                v = 0 if d == 1 else max(0, FRONT[(WALL_H - h + d - 1) % 14][X % 32] - (1 if d < h - 1 else 2))
                c.put(x, y - h + d, OL if side or (d == h and not foot(x, y + 1)) else GREY[v])
            col = GREY[TOP[Y % 32][X % 32]]
            m = math.sin(X * math.pi / 8 + 1) + math.sin(Y * math.pi / 8 + X * math.pi / 16) + Q.random() * .5
            if h == WALL_H and m > 1: col = MOSS[1] if m > 1.35 else MOSS[0]
            c.put(x, y - h, OL if side or not foot(x, y - 1) or (end and h == WALL_H and tall(x + (1 if end == 1 else -1), y) < h) else col)
        for b in heap:
            if b[1] == y: boulder(c, *b)
    # moss hanging down the face
    if not mask & So:
        for x in range(3 if not mask & W else 0, 13 if not mask & E else 16):
            for y in range(3, 12):
                m = math.sin((x + 16 * vx) * math.pi / 8 + 1) + math.sin(y * math.pi / 8 + (x + 16 * vx) * math.pi / 16) + Q.random() * .5
                if m > 1.75 and tall(x, 12) == WALL_H and c.solid(x, y): c.put(x, y, MOSS[0])
    # Worn: jagged cracks, and grass in the joints. Which of the two shows most differs by set.
    if cond == "worn" or (cond == "damaged" and not fell):
        rock = lambda x, y: c.solid(x, y) and c.p[x, y + BASE][:3] != OL
        dark = rgb("#2f2c2e")
        def crack(x, y, path):      # each step moves by (dx, dy); lit on its right side
            for dx, dy in path:
                if not rock(x, y): return
                c.put(x, y, dark)
                x += dx; y += dy
        DOWN = [(0, 1), (0, 1), (1, 0), (0, 1), (0, 1), (1, 0), (0, 1), (-1, 0), (0, 1), (0, 1), (-1, 0), (0, 1), (-1, 0), (0, 1), (0, 1), (1, 0), (0, 1), (0, 1)]
        flip = lambda path: [(-a, b) for a, b in path]
        if (across or not down) and pick != 1: crack(6 + 3 * vx, -7, DOWN if vy else flip(DOWN))
        if (across or not down) and pick == 0: crack(8 + 3 * vx, 2, [(1, 0), (0, 1), (1, 0), (1, 0), (0, 1), (0, 1), (1, 0)])
        if down and pick != 1: crack(4 + pick, -7 + 3 * vy, [(1, 0), (1, 0), (0, 1), (1, 0), (0, 1), (1, 0), (1, 0), (0, -1), (1, 0), (1, 0)][:10 - 2 * pick])
        for k in range(1 if pick == 0 else 2):      # tufts
            x, y = 4 + (5 * k + 3 * vx + 2 * pick) % 8, (-6, 1, -2)[(k + pick + vy) % 3]
            for i, j, m in ((0, 0, 0), (1, 0, 0), (-1, 0, 0), (2, 0, 0), (0, -1, 1), (1, -1, 0), (-1, -1, 1), (-1, -2, 1), (1, -2, 1)):
                if rock(x + i, y + j): c.put(x + i, y + j, MOSS[m])
    shadow(c, foot); return c.im


# ---------- hedge: clipped, flat on top ----------
LEAF_OL = rgb("#16240f")
LEAF = [rgb(c) for c in ("#233d1a", "#335726", "#467433", "#5e9240", "#83b354")]
DRY = [rgb(c) for c in ("#3b2c18", "#5a4322", "#7d5f2e", "#a07e3f", "#bf9e58")]


def leaves(seed, n, w, h):      # small leaf clusters, lit from the top left
    ids = voronoi(seed, n, w, h, 1.15, 1, 4); R = random.Random(seed); tone = [R.choice((0, 0, 1, -1)) for _ in range(n)]
    v = lambda x, y: 1 if ids[(y + 1) % h][x] != ids[y][x] else 4 if ids[(y - 1) % h][x] != ids[y][x] or ids[y][(x - 1) % w] != ids[y][x] else 3
    return [[max(0, min(4, v(x, y) + min(0, tone[ids[y][x]]))) for x in range(w)] for y in range(h)]


LEAF_TOP, LEAF_FACE = leaves(4, 95, 32, 32), leaves(9, 42, 32, 14)


def block(mask, mx, my):      # the ground a thick wall stands on
    def f(x, y):
        ix, iy = mx <= x < 16 - mx, my <= y < 16 - my
        return (ix and iy) or (ix and ((y < my and mask & N) or (y >= 16 - my and mask & So))) or (iy and ((x < mx and mask & W) or (x >= 16 - mx and mask & E)))
    return f


def hedge(mask, vx, vy, cond, pick=0, end=0):
    c = Cell(); f = block(mask, 2, 3); full = 12; Q = random.Random(vx * 5 + vy * 11 + pick * 101 + mask + 8)
    across, down = mask & (E | W), mask & (N | So)
    fell = cond == "damaged" and not (across and down)      # trampled down and dying; corners only wither
    def tall(x, y):
        if not fell: return full
        if end: return full if (x if end == 1 else 15 - x) < 2 else 4
        return 5 if down else 5 + round(1.3 * math.sin((x + 16 * vx) * math.pi / 8 + pick * 2))
    # dry patches: soft-edged blobs, one or two a tile when worn, nearly everything when damaged
    blobs = {"good": [], "worn": [(4 + 7 * (pick % 2), (3, 8, 12)[pick], 4.2)] + ([(12, 13 - 3 * vy, 3)] if pick != 1 else []), "damaged": [(8, 8, 30)]}[cond]
    def dry(x, y): return any(math.hypot(x - a, (y - b) * .9) + (LEAF_TOP[(y * 3) % 32][(x * 3 + 16 * vx) % 32] - 2) * .7 < q for a, b, q in blobs)
    live = lambda x, y: fell and LEAF_TOP[(y // 2 + 9 * pick) % 32][(x // 2 + 8 * vx) % 32] == 4      # a few green leaves left
    for y in range(16):
        for x in range(16):
            if not f(x, y): continue
            X, Y, h = x + 16 * vx, y + 16 * vy, tall(x, y); side = not f(x - 1, y) or not f(x + 1, y)
            for d in range(1, h + 1):
                v = max(0, LEAF_FACE[(full - h + d) % 14][X % 32] - (2 if d > 1 else 3) - (1 if d > h - 4 else 0))
                ramp = DRY if dry(x, y - h + d + 11) and not live(x, y + d) else LEAF
                c.put(x, y - h + d, LEAF_OL if side or (d == h and not f(x, y + 1)) else ramp[v])
            v = min(4, LEAF_TOP[Y % 32][X % 32] + (1 if not f(x - 2, y) or not f(x, y - 2) else 0))
            edge = side or not f(x, y - 1) or (end and h == full and tall(x + (1 if end == 1 else -1), y) < h)
            c.put(x, y - h, LEAF_OL if edge else (DRY if dry(x, y) and not live(x, y) else LEAF)[v])
    if end: return c.im
    if cond == "worn":      # sprigs nobody has clipped, sticking out of the top
        for k in range(2):
            x = 3 + (5 * k + 4 * pick + 3 * vx) % 10; y0 = 3 - full if not mask & N else 4 - full + 4 * k
            for i, j, v in ((0, 0, 2), (0, -1, 3), (0, -2, 3), (-1, -3, 4), (1, -2, 4), (1, -1, 2)): c.put(x + i, y0 + j, LEAF[v])
    if fell:      # snapped twigs poking up, leaves on the ground
        for k in range(3):
            x = 2 + (5 * k + 3 * pick + 2 * vx) % 12; y0 = (3 if across or not down else 2 + 5 * k) - 5; lean = Q.choice((-1, 1))
            for j in range(Q.choice((4, 5, 6))): c.put(x + (lean if j > 2 else 0), y0 - j, DRY[1 if j < 3 else 2])
            c.put(x - lean, y0 - 2, DRY[2])
        for k in range(4):
            x, y = (Q.randrange(16), Q.choice((14, 15))) if not down else (Q.choice((0, 1, 14, 15)), Q.randrange(16))
            c.put(x, y, DRY[Q.choice((2, 3, 4))])
    shadow(c, f); return c.im


# ---------- glass wall: clear panes in a steel frame ----------
STEEL = [rgb(c) for c in ("#1d2126", "#46525a", "#6b7a83", "#a9b6bd")]      # outline, then dark to light
RUST = [rgb("#1d2126"), rgb("#6b3a22"), rgb("#94532d"), rgb("#b9774a")]
GLASS, SHINE, GRIME, RIM = (150, 208, 220), (236, 250, 252), (104, 120, 70), (222, 243, 247)
GLASS_H, GLASS_GY = 19, 11


def tint(c, x, y, col, a):      # see-through: animals behind the wall show
    if not (0 <= x < 16 and 0 <= y + BASE < H): return
    p = c.p[x, y + BASE]
    c.p[x, y + BASE] = tuple(round(col[i] * a / 255 + p[i] * (1 - a / 255)) for i in range(3)) + (255,) if p[3] == 255 else tuple(col) + (a,)


def glass(mask, vx, vy, cond, pick=0, end=0):
    c = Cell(); n, e, s, w = mask & N, mask & E, mask & So, mask & W; gy, top = GLASS_GY, GLASS_GY - GLASS_H
    across = e or w or not (n or s); Q = random.Random(vx * 5 + vy * 11 + pick * 101 + 4)
    post = not ((n and s and not (e or w) and vy) or (e and w and not (n or s) and vx))      # every other tile, and every corner
    rusty = lambda k: cond != "good" and (k * 7 + pick * 5 + 3 * vx + vy) % 11 < (3 if cond == "worn" else 6)
    metal = lambda k, v: (RUST if rusty(k // 2) else STEEL)[v]
    a, b = top + 4, gy - 4                       # the pane's top and bottom rows
    if across:
        x0, x1 = 0 if w else 5, 16 if e else 11
        hole = lambda x, y: False
        if cond == "damaged":      # smashed: jagged teeth left in the frame, more of them toward the tile's edges
            up, dn = ((5, 2, 4), (1, 6, 2), (3, 1, 5))[pick], ((4, 7, 2), (6, 2, 5), (2, 5, 7))[pick]
            tooth = lambda L, x: round(L[min(2, x // 5)] * (1 - abs(min(x, 14) % 5 - 2 + .4) / 2.9))
            hole = lambda x, y: a + tooth(up, x) <= y <= b - tooth(dn, x)
        for y in range(a, b + 1):
            for x in range(x0, x1):
                if hole(x, y): continue
                if cond == "damaged": tint(c, x, y, RIM if hole(x + 1, y) else GLASS, 215 if hole(x + 1, y) else 165); continue      # a lit edge on one side
                if (x + 16 * vx + y) % 32 in (3, 4, 5, 8): tint(c, x, y, SHINE, 150)
                else: tint(c, x, y, GLASS, 74)
                if cond != "good" and b - y < 2 + (1 + math.sin((x + 16 * vx) * math.pi / 8 + pick)) * 1.6: tint(c, x, y, GRIME, 120)      # algae creeping up
        if cond == "worn" and pick != 1:      # a star crack
            sx, sy = (4, 12)[(pick // 2 + vx) % 2], a + 4 + vy
            for dx, dy in ((0, 0), (1, -1), (2, -2), (-1, -1), (-1, 1), (-2, 2), (1, 1), (2, 1), (0, 2), (-3, 2), (0, 3)):
                if x0 <= sx + dx < x1 and a <= sy + dy <= b: tint(c, sx + dx, sy + dy, RIM, 235)
        for y in (top, gy - 3):
            for x in range(x0, x1):
                for k, v in enumerate((0, 3, 2, 0)): c.put(x, y + k, metal((x + 16 * vx + (5 if y > top else 0)) // 3, v) if v else STEEL[0])
    def strip(y0, y1):      # running down the map only the top rail and the pane's edge show
        for y in range(y0, y1):
            gone = cond == "damaged" and 3 <= (y + pick * 2) % 16 <= 12
            for i, v in enumerate((0, 3, 0, 2, 0)):
                c.put(6 + i, y - GLASS_H, STEEL[0] if v == 0 and i in (0, 4) else ((28, 32, 36) if gone and (y + i) % 5 else RIM if gone else (150, 170, 140) if cond == "worn" and (y + pick) % 6 < 3 else (190, 226, 232)) if i == 2 else metal(y // 3 + 4, v))
    if n: strip(0, 8)
    if s: strip(8, 16)
    if post: steel_post(c, 6, 5, top - 2, gy, rusty)
    if cond == "damaged":      # broken glass on the ground
        for k in range(2):
            x, y = (2 + 7 * k + Q.randrange(5), Q.choice((13, 14, 15))) if across else (Q.choice((2, 3, 12, 13)), Q.randrange(1, 15))
            c.put(x, y, SHINE); c.put(x + 1, y, GLASS)
    shadow(c, lambda x, y: (y == gy and ((x < 8 and w) or (x >= 8 and e) or 6 <= x <= 10)) or (6 <= x <= 10 and ((y < gy and n) or (y > 8 and s)))); return c.im


def steel_post(c, x0, w, top, gy, rusty=lambda k: False):
    for y in range(top, gy + 1):
        for i in range(w): c.put(x0 + i, y, STEEL[0] if i in (0, w - 1) or y in (top, gy) else (RUST if rusty(y // 3) else STEEL)[3 if i == 1 else 2 if i < w - 2 else 1])


def glass_gate(down, cond):
    c = Cell(); gy = GLASS_GY; rusty = lambda k: cond != "good" and k % 4 < (1 if cond == "worn" else 3)
    if not down:      # a glazed door with a cream handle
        for y in range(-4, gy - 3):
            for x in range(4, 12):
                if cond == "damaged" and -1 <= y + (x * 5) % 3 <= 4: continue
                tint(c, x, y, SHINE if (x + y) % 16 in (3, 4) else GLASS, 150 if (x + y) % 16 in (3, 4) else 90)
        for x in range(3, 13):
            for y0 in (-7, gy - 4):
                for k, v in enumerate((0, 3, 2, 0)): c.put(x, y0 + k, (RUST if v and rusty(x // 2) else STEEL)[v])
        for y in range(-5, gy - 2):
            for x in (4, 11): c.put(x, y, STEEL[2])
        for y in (0, 1, 2): c.put(9, y, CREAM[2 if y == 0 else 1])
        steel_post(c, 0, 4, -10, gy, rusty); steel_post(c, 12, 4, -10, gy, rusty)
        shadow(c, lambda x, y: y == gy)
    else:
        steel_post(c, 4, 9, -24, -18, rusty)      # a collar at each end, the door's top edge between them
        for y in range(-17, -7):
            for i in range(7):
                col = STEEL[0] if i in (0, 6) else CREAM[2 if i == 2 else 1] if y in (-13, -12) and i in (2, 3) else (RUST if rusty(y // 2) else STEEL)[3 if i == 1 else 1 if i == 5 else 2]
                c.put(5 + i, y, (28, 32, 36) if cond == "damaged" and i == 3 and y > -11 else col)
        steel_post(c, 4, 9, -8, -3, rusty)
        shadow(c, lambda x, y: 6 <= x <= 10)
    return c.im


# ---------- concrete: plain poured slabs ----------
SLAB_OL = rgb("#26262a")
SLAB = [rgb(c) for c in ("#5c5a58", "#7d7a75", "#9a968e", "#b5b1a6", "#cfcbbf")]
STAIN = [rgb("#6e5a48"), rgb("#8a7058")]
_q = random.Random(3); PITS = {(_q.randrange(32), _q.randrange(32)) for _ in range(26)}


def chunk(c, cx, gy, w, h):      # a broken lump of slab: square, one corner gone
    x0 = cx - w // 2
    for j in range(h):
        for i in range(w):
            if i + j < 1 or (i == w - 1 and j == 0): continue
            edge = i in (0, w - 1) or j in (0, h - 1) or i + j == 1
            c.put(x0 + i, gy - h + 1 + j, SLAB_OL if edge else SLAB[4 if j <= h // 2 - 1 else 2 if i < w - 2 else 1])


def concrete(mask, vx, vy, cond, pick=0, end=0):
    c = Cell(); f = block(mask, 2, 3); full = 14; Q = random.Random(vx * 5 + vy * 11 + pick * 101 + 60)
    across, down = mask & (E | W), mask & (N | So); fell = cond == "damaged" and not (across and down)
    ragged = ((0, 2, 1, -1), (1, -1, 2, 0), (-1, 1, 0, 2))[pick]
    def tall(x, y):
        if not fell: return full
        if end: return full if (x if end == 1 else 15 - x) < 2 else 5
        return 5 if down else 5 + ragged[x // 4]      # snapped off in blocks
    for y in range(16):
        for x in range(16):
            if not f(x, y): continue
            X, Y, h = x + 16 * vx, y + 16 * vy, tall(x, y); side = not f(x - 1, y) or not f(x + 1, y)
            for d in range(1, h + 1):
                e = d + full - h      # rows counted from the whole wall's top, so what's left keeps its marks
                v = 0 if d == 1 else 1 if e > full - 3 or d == 2 else 2
                if (X * 7 + e * 3) % 23 == 0 and e > 3: v = 1
                if X % 16 == 0 and across: v = 0
                if X % 16 == 1 and across and d > 1: v = 3
                if X % 16 in (4, 12) and e in (5, 11): v = 0
                col = SLAB[v]
                if cond != "good" and X % 16 in (4, 12) and 5 < e < (9 if X % 32 > 15 else 11) and e != 11: col = STAIN[1 if e > 7 else 0]      # rust run down from the tie holes
                c.put(x, y - h + d, SLAB_OL if side or (d == h and not f(x, y + 1)) else col)
            v = 2 if (X, Y) in PITS or not f(x + 2, y) or not f(x, y + 2) else 4 if not f(x - 2, y) or not f(x, y - 2) else 3
            if (across and not down and X % 16 == 0) or (down and not across and Y % 16 == 0): v = 1
            if fell and not end and v > 2 and (X * 5 + Y * 3) % 7 == 0: v = 2
            edge = side or not f(x, y - 1) or (end and h == full and tall(x + (1 if end == 1 else -1), y) < h)
            c.put(x, y - h, SLAB_OL if edge else SLAB[v])
    if end: return c.im
    if cond != "good" and not fell:
        hit = lambda x, y: c.solid(x, y) and c.p[x, y + BASE][:3] != SLAB_OL
        def crack(x, y, path):
            for dx, dy in path:
                if not hit(x, y): return
                c.put(x, y, rgb("#3a3836"))
                if dy and hit(x + 1, y): c.put(x + 1, y, SLAB[4 if y < 3 else 3])
                x += dx; y += dy
        ZIG = [(0, 1), (0, 1), (1, 0), (0, 1), (1, 0), (0, 1), (0, 1), (-1, 0), (0, 1), (-1, 0), (0, 1), (0, 1), (1, 0), (1, 0), (0, 1), (0, 1)]
        flip = lambda path: [(-a, b) for a, b in path]
        if (across or not down) and (pick != 1 or cond == "damaged"): crack((6, 9, 10)[pick], -10, ZIG if vx else flip(ZIG))
        if down and (pick != 2 or cond == "damaged"): crack(4 if vy else 11, -8 + 3 * pick, [(1, 0), (1, 0), (0, 1), (1, 0), (0, 1), (1, 0), (1, 0), (0, 1)] if vy else [(-1, 0), (-1, 0), (0, 1), (-1, 0), (0, 1), (-1, 0), (-1, 0)])
        if pick == 1 or cond == "damaged":      # weeds in a joint
            x, y = 5 + 4 * vx, -5
            for i, j, m in ((0, 0, 0), (1, 0, 0), (-1, 0, 0), (0, -1, 1), (1, -1, 0), (-1, -2, 1), (1, -2, 1)):
                if hit(x + i, y + j): c.put(x + i, y + j, MOSS[m])
    if fell:      # bent steel rods standing out of the break, and lumps of slab
        for k, x in enumerate((4 + pick, 11 + pick) if not down else (5, 10)):
            y0 = (6 if not down else 4 + 6 * k) - 5; lean = Q.choice((-1, 0, 1)); n = Q.choice((5, 6, 8))
            for j in range(n):
                X = x + (lean if j > 2 else 0) + (lean if j > 5 else 0)
                c.put(X, y0 - j, RUST[2 if j % 4 else 1]); c.put(X + 1, y0 - j, SLAB_OL)
        L = [(5, 13, 7, 5), (12, 15, 5, 4)] if not down else [(5 + 5 * vy, 9, 6, 5), (14 - 13 * vy, 12, 5, 4)]
        for cx, gy, w, h in L: chunk(c, (cx + 3 * pick) % 14 + 1 if not down else cx, gy, w, h)
    shadow(c, f); return c.im


# ---------- electric: steel posts and bare wires ----------
WARN = [rgb("#a87a22"), rgb("#d9a62e"), rgb("#f2cc55")]; INK = rgb("#2a2826")
WIRE_H = 22


def electric(mask, vx, vy, cond, pick=0, live=True):
    c = Cell(); n, e, s, w = mask & N, mask & E, mask & So, mask & W; gy, top = 11, 11 - WIRE_H
    across = e or w or not (n or s); live = live and cond != "damaged"      # a broken fence is a dead one
    post = not ((n and s and not (e or w) and vy) or (e and w and not (n or s) and vx))
    rusty = lambda k: cond != "good" and (k * 5 + pick * 3 + vy) % 7 < (2 if cond == "worn" else 4)
    hot = lambda x: (WARN[1] if x % 8 < 5 else WARN[2]) if live else (STEEL[1] if x % 8 < 5 else STEEL[2])
    wires = (top + 3, top + 8, top + 13, top + 18); x0, x1 = 0 if w else 8, 16 if e else 9
    slack = {"good": (), "worn": ((1,), (2,), (0,))[pick], "damaged": ()}[cond]
    cut = ((0, 1, 2), (0, 2, 3), (1, 2, 3))[pick] if cond == "damaged" else ()
    def lines(a, b):      # running down the map: a wire on each arm, and the top one
        for y in range(a, b):
            for x, z in ((4, 20), (11, 20), (8, 22)):
                if cond == "damaged" and x == (4, 11)[pick % 2] and 2 < y < 13: continue
                sag = 1 if cond == "worn" and x == (4, 11)[pick % 2] and 4 < y < 12 else 0
                c.put(x + (sag if x < 8 else -sag), y - z, STEEL[3] if x == 8 else WARN[1] if live else STEEL[1])
                tint(c, x + 1, y - z, (20, 24, 26), 130)
    if n: lines(0, 8)
    if across:
        for k, y in enumerate(wires):
            for x in range(x0, x1):
                Y = y
                if k in slack: Y += round(2.6 * math.sin(math.pi * x / 15))
                if k in cut:      # snapped: both ends hang
                    g = min(x, 15 - x)
                    if g > 5 - k % 2: continue
                    Y += round(g * g / 5)
                c.put(x, Y, hot(x + 16 * vx)); tint(c, x, Y + 1, (20, 24, 26), 150)
    if s: lines(8, 16)
    if post:
        if n or s:
            for x in range(3, 14):
                for k, v in enumerate((0, 3, 0)): c.put(x, 8 - 21 + k, (RUST if v and rusty(x // 3) else STEEL)[v])
        steel_post(c, 6, 5, top, gy, rusty)
        if across:      # white insulators
            for y in wires:
                for i in (5, 11):
                    if (w if i < 8 else e):
                        for j, v in ((0, 2), (1, 0), (-1, 1)): c.put(i, y + j, CREAM[v])
        lamp = (WARN[2], rgb("#fff3b0"), WARN[1]) if live else (IRON[1], IRON[2], IRON[0])
        for i, j, col in ((1, 0, OL), (2, 0, OL), (3, 0, OL), (1, -1, lamp[0]), (2, -1, lamp[1]), (3, -1, lamp[2]), (2, -2, lamp[0])): c.put(6 + i, top + j, col)
    if across and vx and e and w and not (n or s):      # warning sign; hanging by one corner once broken
        drop = 3 if cond == "damaged" else 0
        for j in range(7):
            for i in range(7):
                c.put(4 + i, top + 7 + j + (drop + i // 2 if drop else 0), SLAB_OL if i in (0, 6) or j in (0, 6) else INK if (i, j) in ((4, 1), (3, 2), (3, 3), (2, 3), (4, 3), (3, 4), (2, 5)) else (RUST[3] if cond != "good" and (i + j * 2 + pick) % 9 == 0 else WARN[2 if j < 2 else 1]))
    shadow(c, lambda x, y: (6 <= x <= 10 and y == gy and post) or (across and y == gy and x % 3 == 0 and x0 <= x < x1)); return c.im


def steel_gate(kind, down, cond):      # a ribbed steel door; the electric one wears a warning band
    c = Cell(); thick = kind == "concrete"; gy = 13 if thick else 11; band = not thick
    rusty = lambda k: cond != "good" and k % 7 < (1 if cond == "worn" else 3)
    paint = lambda k, v: (RUST if v and rusty(k) else STEEL)[v]
    if not down:
        for y in range(gy - 15, gy):
            for x in range(3, 13):
                col = STEEL[0] if y in (gy - 15, gy - 1) else paint(x // 3 * 2 + y // 4 * 5 + 40, 3 if x == 3 or y == gy - 14 else 2 if (x - 3) % 4 else 1)
                if band and gy - 9 <= y <= gy - 6: col = WARN[1] if (x + y) % 6 < 3 else INK
                if cond == "damaged" and (x, y - gy) in ((5, -12), (6, -12), (6, -11), (7, -11), (8, -4), (7, -4), (8, -3), (9, -3)): col = STEEL[0]      # dents
                c.put(x, y, col)
        for y in (gy - 5, gy - 4): c.put(10, y, CREAM[2])
        steel_post(c, 0, 4, gy - 19, gy, rusty); steel_post(c, 12, 4, gy - 19, gy, rusty)
        shadow(c, lambda x, y: y == gy)
    else:
        z = 14 if thick else 19; a, w = (2, 12) if thick else (4, 9)
        steel_post(c, a, w, -z - 5, 1 - z, rusty)
        for y in range(2 - z, 12 - z):
            for i in range(w - 2):
                c.put(a + 1 + i, y, STEEL[0] if i in (0, w - 3) else (WARN[1] if (i + y) % 6 < 3 else INK) if band else paint(i // 3 * 2 + y // 4 * 5 + 40, 3 if i == 1 else 1 if y % 4 == 0 else 2))
        steel_post(c, a, w, 11 - z, 15 if thick else 16 - z, rusty)
        shadow(c, lambda x, y: a <= x < a + w)
    return c.im


def broken_end(kind, vx, vy, pick, east):
    im = Image.new("RGBA", (16, H))
    if kind in THICK:
        w = 2; box = (16 - w, 0, 16, H) if east else (0, 0, w, H)
        im.paste(THICK[kind](E | W, vx, vy, "damaged", pick, 2 if east else 1).crop(box), box[:2])
    return im


THICK = {"stone": stone, "hedge": hedge, "concrete": concrete}      # cave in when damaged


# ---------- gates and chutes ----------
def post(c, kind, x0, w, top, gy, cond):
    wood = OLD if cond != "good" else WOOD
    for y in range(top, gy + 1):
        for i in range(w):
            if i in (0, w - 1) or y in (top, gy): col = OL
            elif kind != "stone": col = CREAM[2 if y == top + 1 else 1] if y <= top + 2 else wood[0] if y == top + 3 else wood[4 if i == 1 else 2 if i < w - 2 else 1]
            else: col = GREY[4 if y <= top + 2 else 0 if y == top + 3 or (y - top) % 5 == 3 else 3 if i == 1 else 2 if i < w - 2 else 1]
            c.put(x0 + i, y, col)


def gate(kind, down, cond):
    if kind == "glass": return glass_gate(down, cond)
    if kind in ("concrete", "electric"): return steel_gate(kind, down, cond)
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
    c = Cell(); thin = kind in ("palisade", "glass", "electric"); top = -5 if thin else 1
    if not down:
        for y in range(top - 1, top + 9):
            for x in range(3, 13):
                edge = x in (3, 12) or y in (top - 1, top + 8)
                col = OL if edge else IRON[3] if y == top or x == 4 else IRON[1] if x == 11 else IRON[0] if y < top + 5 else IRON[3 if y == top + 5 else 2]
                if not edge and 4 < x < 11 and top < y < top + 5: col = (18, 14, 16)
                c.put(x, y, col)
    else:
        z = -8 if kind in ("glass", "electric") else 0 if thin else -2
        for y in range(z - 8, z + 2):
            for x in range(3, 14 if thin else 13):
                r = 13 if thin else 12
                edge = x in (3, r) or y in (z - 8, z + 1)
                c.put(x, y, OL if edge else (18, 14, 16) if 5 < x < r - 2 and z - 6 < y < z - 1 else IRON[3] if y == z - 7 or x == 4 else IRON[2 if y < z else 1])
    return c.im


# ---------- sea walls: the pen is a raised tank ----------
# A thin white rim with the water filled up to it, and along the front one long window into the water. Whether a run
# across is the front (window) or the back (rim only) depends on which side the pen is on, which the renderer knows,
# half a tile at a time. Columns 0-15: front, by neighbours; 16-31: back; 32-34: gate in a front run, a back run and
# one down the map; 35-37: chute the same three ways, drawn over the plain cell. Rows as in the other sheets.
PALE = [rgb(c) for c in ("#8d9296", "#b4b9bb", "#d3d7d7", "#e9ecea", "#fbfcf9")]
PLINTH = [rgb(c) for c in ("#363d45", "#4d565f", "#98a3aa")]
SAND = [rgb("#cdbd8c"), rgb("#e6d9ab")]
TANK_OL, FOAM, WEED = rgb("#10202c"), rgb("#f3fbfc"), rgb("#3e8454")
TANKS = {"aquarium": (20, (110, 212, 226), (20, 112, 150)), "lagoon": (28, (60, 150, 190), (9, 42, 78))}      # height, water at the top and the bottom
mix = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
RIM_W, TANK_GY = 7, 13


def lay(c, x, y, col, a=255):      # set a see-through pixel
    if 0 <= x < 16 and 0 <= y + BASE < H: c.p[x, y + BASE] = tuple(round(v) for v in col) + (round(a),)


def tank(kind, mask, vx, vy, back, cond, pick):
    h, T0, T1 = TANKS[kind]; big = h > 24; gy = TANK_GY; top = gy - h
    c = Cell(); n, e, s, w = mask & N, mask & E, mask & So, mask & W
    across = e or w or not (n or s); x0, x1 = 0 if w else 5, 16 if e else 11; a = 5
    def rim(i, k):      # i across it from the outer (lit) side, k along it
        if i in (0, RIM_W - 1): return TANK_OL
        v = 4 if i == 1 else 3 if i < RIM_W - 2 else 1
        if cond != "good" and math.sin(k * math.pi / 8 + pick * 2.1) + .7 * math.sin(k * math.pi / 4 + pick) - (RIM_W - 2 - i) * .42 > (.0 if cond == "worn" else -.35): return mix(PALE[max(0, v - 1)], ALGAE, .5)      # patches creeping up from the water side
        return PALE[v]
    def side(y0, y1):
        for y in range(y0, y1):
            for i in range(RIM_W): c.put(a + i, y + top - 8 + 3, tuple(round(q) for q in rim(i, y + 16 * vy)))
    if n: side(0, 8)
    if across and not back:
        base, r0 = 4, top + 6
        for y in range(r0, gy + 1):
            for x in range(x0, x1):
                X = x + 16 * vx; t = (y - r0) / (gy - base - r0); edge = (x == x0 and not w) or (x == x1 - 1 and not e)
                if y > gy - base: c.put(x, y, TANK_OL if y == gy or edge else PLINTH[2] if y == gy - base + 1 else PLINTH[1]); continue
                if edge: c.put(x, y, TANK_OL); continue
                col, al = mix(T0, T1, min(1, t * 1.05)), 150 + 75 * t
                ray = (X + y * .6) % 32      # light shafts from the surface
                if (3 < ray < 7 or 14 < ray < 16.5 or 22 < ray < 25) and t < .72: col = mix(col, (205, 245, 250), .34 * (1 - t / .75))
                if y == r0: col, al = FOAM, 235
                elif y == r0 + 1: col, al = mix(T0, FOAM, .45), 215
                floor = 1.5 + math.sin(X * math.pi / 16) * 1.1 + (1 if big else .4)
                if gy - base - y < floor: col, al = mix(SAND[1 if gy - base - y >= floor - 1 else 0], T1, .45 if big else .22), 255
                if cond != "good" and y > r0 + 1:      # algae: up from the floor and out from the pillars
                    film = 2.2 + 1.6 * math.sin(X * math.pi / 8 + pick * 2) + (2 if big else 0) + (2 if (X + 4) % 32 in range(8, 17) else 0)
                    if gy - base - y < film + 1.5: col, al = mix(col, ALGAE, .6), max(al, 215)
                    elif (X * 7 + y * 5 + pick) % 17 == 0: col = mix(col, ALGAE, .5)
                lay(c, x, y, col, al)
        if w and e:      # weeds and bubbles
            for q, (px, ln) in enumerate(((4, 9 if big else 5), (6, 6 if big else 3), (12, 7 if big else 0)) if vx else ((10, 8), (12, 5))):
                for j in range(ln): lay(c, px + round(math.sin(j * .8 + q) * .9), gy - base - 2 - j, mix(WEED, T1, .35 if big else .1))
            if not vx:
                for k in range(3): lay(c, 4 + k % 2, gy - base - 6 - k * 4, FOAM, 210)
        if cond != "good":
            glassy = lambda x, y: x0 < x < x1 - 1 and r0 < y <= gy - base
            sx, sy = ((13, 3, 14)[pick] if not vx else (8, 5, 10)[pick]), r0 + (5 if big else 3) + pick % 2
            arms = ((1, -1, 3), (-1, 1, 3)) if cond == "worn" else ((1, -1, 5), (-1, -1, 4), (1, 1, 5), (-1, 1, 5), (0, 1, 5), (1, 0, 4), (-1, 0, 4))
            if cond == "damaged" or pick != 1:
                for dx, dy, ln in arms:
                    for k in range(ln):
                        x, y = sx + dx * k + (1 if k > 2 and not dx else 0), sy + dy * k + (1 if k > 2 and not dy else 0)
                        if glassy(x, y): lay(c, x, y, FOAM, 240)
        if not vx or not (e and w):      # pillars
            p = 3 if big else 2
            for y in range(r0, gy + 1):
                for i in range(-p, p + 1): c.put(8 + i, y, TANK_OL if abs(i) == p or y == gy else PALE[4 if i == 1 - p else 3 if i < p - 1 else 1])
    if across and back:
        for x in range(x0, x1): lay(c, x, top + 7, TANK_OL, 70); lay(c, x, top + 8, TANK_OL, 35)
    if across:
        for x in range(x0, x1):
            for i in range(RIM_W): c.put(x, top + i, TANK_OL if (x == x0 and not w) or (x == x1 - 1 and not e) else tuple(round(q) for q in rim(i, x + 16 * vx)))
    if s: side(8, 16)
    if (n or s) and across:
        for i in range(1, RIM_W - 1):
            for k in range(1, RIM_W - 1): c.put(a + i, top + k, PALE[3])
    if across and not back:
        for x in range(x0, x1): lay(c, x, 14, (20, 24, 10), 80); lay(c, x, 15, (20, 24, 10), 40)
    if cond == "damaged":
        sx = (13, 3, 14)[pick] if not vx else (8, 5, 10)[pick]
        if across and not back and x0 < sx - 1 and sx + 1 < x1 - 1:      # a jet from the crack, and a puddle on the path side
            sy = top + 6 + (5 if big else 3) + pick % 2
            for y in range(sy, 15):
                q = (y - sy) / 6; d = round(q * q) if q < 2 else 3
                X = sx + (d if pick != 0 else -d)
                lay(c, X, y, FOAM, 245); lay(c, X + 1, y, mix(T0, FOAM, .35), 235)
            for y in (13, 14, 15):
                for x in range(16):
                    if abs(x - sx) < (4, 6, 5)[y - 13]: lay(c, x, y, mix(T0, FOAM, .55) if (x + y * 2) % 5 == 0 else T0, 220)
        # a piece out of the rim, water through the gap, cracks beside it
        if across and back and not (n or s):
            m = (11, 5, 9)[pick] if vx else (4, 12, 3)[pick]
            for x in range(m - 2, m + 3):
                if x0 < x < x1 - 1:
                    for i in range(RIM_W):
                        lay(c, x, top + i, TANK_OL if abs(x - m) + (i % 3 == 1) >= 2 else FOAM if i == 0 else mix(T0, T1, .3))
            for k in range(4): c.put(m + 3 + k, top + 2 + (k + pick) % 3, TANK_OL if k % 2 else PALE[0])
        elif not across and pick != 1:
            m = (5, 9, 12)[pick]
            for y in range(m - 2, m + 3):
                for i in range(RIM_W): lay(c, a + i, y + top - 5, TANK_OL if abs(y - m) + (i % 3 == 1) >= 2 else FOAM if y == m and i % 4 == 0 else mix(T0, T1, .3))
    return c.im


def tank_gate(kind, way, cond):      # way 0: a steel door in the front window; 1, 2: a gangway plate over the rim
    h = TANKS[kind][0]; gy = TANK_GY; top = gy - h; c = Cell(); rusty = lambda k: cond != "good" and k % 7 < (1 if cond == "worn" else 3)
    paint = lambda x, y, v: (RUST if v and rusty(x // 3 * 2 + y // 4 * 5 + 40) else STEEL)[v]
    if way == 0:
        c.im.paste(tank(kind, E | W, 1, 0, False, "good" if cond == "good" else "worn", 1)); c.p = c.im.load()
        for y in range(top + 6, gy + 1):
            for x in range(1, 15):
                if x in (1, 14, 3, 12) or y == gy: col = TANK_OL
                elif x in (2, 13): col = PALE[4 if x == 2 else 1]
                else: col = paint(x, y, 3 if x == 4 else 1 if (y - top) % 6 == 0 else 2)
                c.put(x, y, col)
        m = (top + 6 + gy) // 2      # a wheel to open it
        for i, j in ((0, -2), (1, -2), (-1, -1), (2, -1), (-1, 0), (2, 0), (0, 1), (1, 1)): c.put(7 + i, m + j, CREAM[2 if j < 0 else 0])
        for i, j in ((0, -1), (1, -1), (0, 0), (1, 0)): c.put(7 + i, m + j, TANK_OL)
    else:
        c.im.paste(tank(kind, E | W if way == 1 else N | So, 1, 0, True, "good" if cond == "good" else "worn", 1)); c.p = c.im.load()
        X0, X1, Y0, Y1 = (3, 12, top - 2, top + 9) if way == 1 else (2, 14, top - 1, top + 8)
        for y in range(Y0, Y1):
            for x in range(X0, X1 + 1):
                step = (y - Y0) % 3 if way == 1 else (x - X0) % 3
                c.put(x, y, TANK_OL if x in (X0, X1) or y in (Y0, Y1 - 1) else CREAM[1] if (x in (X0 + 1, X1 - 1) if way == 1 else y in (Y0 + 1, Y1 - 2)) else paint(x, y, 1 if step == 0 else 3 if step == 1 else 2))
    return c.im


def tank_chute(kind, way):      # a steel hopper sitting on the rim
    top = TANK_GY - TANKS[kind][0]; c = Cell()
    for y in range(top - 2, top + 9):
        for x in range(3, 14):
            edge = x in (3, 13) or y in (top - 2, top + 8)
            c.put(x, y, OL if edge else (18, 14, 16) if 5 <= x <= 11 and top <= y <= top + 4 else IRON[3] if y == top - 1 or x == 4 else IRON[1] if x == 12 else IRON[2])
    return c.im


def tank_sheet(kind):
    a = Image.new("RGBA", (16 * 38, H * 36))
    for r in range(9):
        cond, pick = ("good", "worn", "damaged")[r // 3], r % 3
        for v in range(4):
            y = (r * 4 + v) * H
            for m in range(16):
                for b in (0, 1): a.paste(tank(kind, m, v & 1, v >> 1, b, cond, pick), ((m + 16 * b) * 16, y))
            for k in range(3): a.paste(tank_gate(kind, k, cond), ((32 + k) * 16, y)); a.paste(tank_chute(kind, k), ((35 + k) * 16, y))
    return a


ALGAE = rgb("#4f7f3f")
ART = {"hedge": hedge, "palisade": palisade, "glass": glass, "stone": stone, "concrete": concrete, "electric": electric,
       "electric-off": lambda *a: electric(*a, live=False)}      # drawn while the park's power is off

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name in TANKS: tank_sheet(name).save(OUT + name + ".png")
    for name, fn in ART.items():
        kind = name.split("-")[0]
        a = Image.new("RGBA", (16 * 22, H * 36))
        for r in range(9):
            for v in range(4):
                y = (r * 4 + v) * H; cond, pick = ("good", "worn", "damaged")[r // 3], r % 3
                for m in range(16): a.paste(fn(m, v & 1, v >> 1, cond, pick), (m * 16, y))
                if cond == "damaged":
                    for k in (0, 1): a.paste(broken_end(kind, v & 1, v >> 1, pick, k), ((20 + k) * 16, y))
                for k in (0, 1): a.paste(gate(kind, k, cond), ((16 + k) * 16, y)); a.paste(chute(kind, k), ((18 + k) * 16, y))
        a.save(OUT + name + ".png")
