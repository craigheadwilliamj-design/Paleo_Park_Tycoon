"""Draft plants in three looks for the user to pick from: horsetails, cycad, tree fern, monkey puzzle (Araucaria) and scale
tree (Lepidodendron), drawn by rule. Look 1 "fine": separate leaflets, dark outline like the animals and buildings. Look 2
"bold": fewer, solid leaves with a lit edge, same outline. Look 3 "soft": dense leaflets, a green outline and sunlit tops.
Run: python3 tools/sprites/plants.py <out folder>"""
import math, os, random, sys
from PIL import Image

hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
OL = hx("#1f1a12")
RAMP = {"horsetail": ["#2c4a24", "#47702f", "#6b9a3e", "#9cc458"], "cycad": ["#24452c", "#37693a", "#548e48", "#86b858"],
        "fern": ["#264a22", "#3f7430", "#62a03c", "#97cc54"], "puzzle": ["#1c3a30", "#2c5a42", "#437c54", "#6ea468"],
        "scale": ["#2e4a26", "#4c7434", "#74a044", "#a8c860"]}
RAMP = {k: [hx(c) for c in v] for k, v in RAMP.items()}
BARK = [hx(c) for c in ("#3a281c", "#5a402c", "#7c5c40", "#9c7a56")]
GREY = [hx(c) for c in ("#3c342c", "#5c5044", "#7e7060", "#a09280")]


class Plant:
    def __init__(self, w, h, ramp, look, seed):
        self.w, self.h, self.g, self.look, self.R, self.p, self.leaf = w, h, ramp, look, random.Random(seed), {}, set()
    def stamp(self, px, leaf=True):      # paint a part; where it lies over an earlier leaf it gets a dark edge
        for (x, y) in px:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1)):
                if q not in px and q in self.p: self.p[q] = self.g[1 if self.look == 3 else 0] if q in self.leaf else tuple(int(v * .7) for v in self.p[q])
        self.p.update(px)
        if leaf: self.leaf |= set(px)
    def frond(self, x, y, ang, L, droop, W, base=.15, tip=1.0):
        """A feather leaf: a rib that bends by droop radians toward the ground, with leaflets of up to W px each side."""
        px = {}; g = self.g; look = self.look; s = 1 if math.cos(ang) >= 0 else -1; n = int(L * 1.6); step = L / n
        for i in range(n):
            t = i / n; a = ang + s * droop * t * t
            x += math.cos(a) * step; y += math.sin(a) * step
            w = W * max(0, math.sin(math.pi * min(1, base + (tip - base) * t))) ** .7
            if t < .1: w = 0
            for side in (-1, 1):
                nx, ny = math.cos(a + side * 1.15), math.sin(a + side * 1.15); up = ny < 0
                for k in range(1, int(w + .6) + 1):
                    if look == 1 and k > max(1, w * .4) and i % 4 in (0, 1): continue      # notched into leaflets
                    q = (round(x + nx * k), round(y + ny * k)); far = k > w * .55
                    px[q] = g[(3 if up and far else 2 if up else 1) if look < 3 else (3 if up else 2)]
            px[round(x), round(y)] = g[2 if look == 2 else 1 if look == 1 else 3]
        self.stamp(px)
    def trunk(self, pts, w0, w1, ramp, mark):
        px = {}
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(1, int(abs(y1 - y0) + abs(x1 - x0)))
            for i in range(n + 1):
                t = i / n; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; f = (pts[0][1] - y) / max(1, pts[0][1] - pts[-1][1]); w = w0 + (w1 - w0) * f
                for k in range(round(w)):
                    u = k / max(1, w - 1); q = (round(x - w / 2) + k, round(y))
                    c = 3 if u < .28 else 2 if u < .62 else 1
                    if mark(k, q[1]): c = max(0, c - 1)
                    px[q] = ramp[c]
        self.stamp(px, False)
    def image(self):
        im = Image.new("RGBA", (self.w, self.h)); d = im.load(); edge = self.g[0] if self.look == 3 else OL
        ground = self.h - 1
        for (x, y), c in self.p.items():
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in self.p and 0 <= q[0] < self.w and 0 <= q[1] < self.h: d[q] = (edge if (x, y) in self.leaf or self.look == 3 and False else OL) + (255,)
        for (x, y), c in self.p.items():
            if 0 <= x < self.w and 0 <= y <= ground: d[x, y] = c + (255,)
        return im


def horsetail(look):
    a = Plant(38, 40, RAMP["horsetail"], look, 3); g = a.g; wide = 2 if look != 2 else 3
    for x, h in ((12, 25), (26, 28), (19, 34), (5, 17), (32, 18), (15, 13), (23, 15)):      # jointed stems, a ring of twigs at each joint
        px = {}; lean = (x - 19) * .012; gap = {1: 5, 2: 6, 3: 4}[look]
        for k in range(h):
            y = 38 - k; cx = round(x + lean * k)
            for i in range(wide): px[cx + i, y] = g[(3, 2, 1)[i] if wide == 3 else (3, 1)[i]]
        for k in range(8 if h > 20 else 5, h - 3, gap):
            y = 38 - k; cx = round(x + lean * k); n = max(2, round((1 - k / h) * 6) + 1)
            for i in range(wide): px[cx + i, y + 1] = g[0]
            for j in range(1, n + 1):
                for sx, c in ((-j, 3), (wide - 1 + j, 2)):
                    px[cx + sx, y - j * 2 // 3] = g[c]
                    if look == 2: px[cx + sx, y - j * 2 // 3 + 1] = g[1]
        if h > 20:
            tip = round(x + lean * h)
            for k in range(5):
                for i in range(wide): px[tip + i, 38 - h - k + 1] = hx("#d8b464") if i == 0 else hx("#a07c40")
        a.stamp(px)
    return a.image()


def cycad(look):
    a = Plant(52, 40, RAMP["cycad"], look, 5); cx = 26
    n = {1: 11, 2: 9, 3: 13}[look]; W = {1: 4, 2: 3.2, 3: 3.6}[look]
    order = sorted(range(n), key=lambda i: -abs(math.sin(math.pi * (.03 + .94 * i / (n - 1)))))
    a.trunk([(cx, 38), (cx, 24)], 11, 9, BARK, lambda k, y: (k + y) % 3 == 0 or (k - y) % 4 == 0)
    for i in order:
        an = -math.pi * (.03 + .94 * i / (n - 1)); a.frond(cx, 24, an, 23 - 3 * abs(math.sin(an)), .75 * abs(math.cos(an)) + .2, W, .3)
    cone = {}
    for y in range(8):
        for x in range(-2, 3):
            if abs(x) <= (2 if 1 < y < 7 else 1): cone[cx + x, 17 + y] = hx("#e0a848") if (x + y) % 2 else hx("#b87830")
    a.stamp(cone, False)
    return a.image()


def treefern(look):
    a = Plant(68, 70, RAMP["fern"], look, 8); cx = 34; top = (cx - 1, 24)
    n = {1: 9, 2: 9, 3: 13}[look]; W = {1: 5.5, 2: 4.2, 3: 4.6}[look]
    a.trunk([(cx + 2, 68), (cx, 46), top], 9, 6, BARK, lambda k, y: y % 5 == 0 or (y + k * 2) % 7 == 0)
    order = sorted(range(n), key=lambda i: -math.sin(math.pi * (i + .5) / n))
    for i in order:
        an = -math.pi * (-.02 + 1.04 * i / (n - 1)); a.frond(top[0], top[1], an, 31 - 9 * abs(math.sin(an)), 1.25 * abs(math.cos(an)) + .35, W, .25)
    for s in (-1, 1): a.frond(top[0], top[1], math.pi / 2 - s * 1.1, 17, -.2, W * .8, .25)
    return a.image()


def puzzle(look):
    a = Plant(66, 104, RAMP["puzzle"], look, 4); cx = 33
    a.trunk([(cx, 102), (cx, 10)], 9, 3, GREY, lambda k, y: y % 6 == 0)
    tiers = {1: 8, 2: 7, 3: 9}[look]; W = {1: 3.2, 2: 2.6, 3: 2.8}[look]
    for i in range(tiers):      # up-curved ropes of scale leaves, longest in the lower middle, a dome at the top
        t = i / (tiers - 1); y = 60 - 48 * t; L = 29 * math.sin(math.pi * (.36 + .6 * t)) ** .8 + 3
        for s in (-1, 1):
            an = (.28 - 1.0 * t) if s > 0 else math.pi - (.28 - 1.0 * t)
            a.frond(cx, y + (2 if s > 0 else 0), an, L, -.95 + .5 * t, W, .45, .85)
        if i % 2 == 0:
            for s in (-1, 1): a.frond(cx, y + 3, math.pi / 2 - s * (1.0 + .3 * t), L * .55, -1.0, W, .45, .85)
    for an in (-1.0, -2.1, -1.57): a.frond(cx, 14, an, 11, .3, W, .45, .85)
    return a.image()


def scaletree(look):
    a = Plant(78, 118, RAMP["scale"], look, 6); R = a.R; cx = 39
    a.trunk([(cx, 116), (cx, 46)], 12, 7, GREY, lambda k, y: (k + y) % 4 == 0 or (k - y) % 4 == 0)
    for s in (-1, 1): a.trunk([(cx + s * 9, 116), (cx + s * 3, 109)], 5, 3, GREY, lambda k, y: False)
    ends = []
    def fork(x, y, an, L, w, d):
        x1, y1 = x + math.cos(an) * L, y + math.sin(an) * L
        a.trunk([(x, y), (x1, y1)], w, w - 1, GREY, lambda k, yy: (k + yy) % 4 == 0)
        if d == 0: ends.append((x1, y1, an)); return
        for s in (-1, 1): fork(x1, y1, an + s * (.5 if d == 2 else .42), L * .74, max(2, w - 2), d - 1)
    for s in (-1, 1): fork(cx + s, 47, -math.pi / 2 + s * .52, 15, 5, 2)
    ends.sort(key=lambda e: e[1])
    n = {1: 11, 2: 7, 3: 11}[look]
    for x, y, an in ends:       # a mop of long strap leaves at every tip
        for i in sorted(range(n), key=lambda i: -math.sin(math.pi * (i + .5) / n)):
            b = -math.pi * (-.1 + 1.2 * i / (n - 1)); a.frond(x, y, b, 13, 1.3 * abs(math.cos(b)) + .3, {1: 1, 2: 1.6, 3: 1.4}[look], .4, .9)
    for x, y, an in ends[-3:]:
        a.stamp({(round(x) + i, round(y) + 4 + k): hx("#c09048" if (i + k) % 2 else "#8c6430") for k in range(7) for i in (0, 1, 2) if 0 < k < 6 or i == 1}, False)
    return a.image()


ALL = [horsetail, cycad, treefern, puzzle, scaletree]
if __name__ == "__main__":
    out = sys.argv[1]
    for f in ALL:
        for look in (1, 2, 3): f(look).save(os.path.join(out, f"{f.__name__}-{look}.png"))
