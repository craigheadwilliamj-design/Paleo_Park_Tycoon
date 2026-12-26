"""What a dead animal leaves: a heap of meat and bones, drawn by rule (no PixelLab). Writes art/effects/piles.png.

  python3 tools/sprites/piles.py            writes the sheet
  python3 tools/sprites/piles.py out.png    also writes it blown up, over grass, to look at

Cells are 64 x 40, the heap's foot at (32, 36). Columns: meaty, picked at, bones. Rows: small, medium, large for land
animals, the same three for sea animals (paler meat, a fish's backbone), and one for the crawly ones: broken shell, no bones. src/view/effects.js draws them.
"""
import math, os, random, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
W, H, FX, FY = 64, 40, 32, 36
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
LINE = hx("#24100f")
MEAT = [hx(c) for c in ("#561820", "#86242a", "#b23a36", "#d45f4e", "#ec9078")]
FISH = [hx(c) for c in ("#6e3440", "#a2525a", "#cc7a74", "#e6a294", "#f6cdb8")]
SHELL = [hx(c) for c in ("#43200f", "#74381a", "#a8582a", "#cf8242", "#ecb56e")]
BONE = [hx(c) for c in ("#8d7a5c", "#c3b189", "#e8dcb8", "#fbf6e2")]
FAT = hx("#f3d9bd")
SIZES = [(11, 7), (17, 11), (27, 17)]   # half width and height of the heap


class Pic:
    def __init__(self): self.p = {}
    def put(self, x, y, c):
        if 0 <= x < W and 0 <= y < H: self.p[x, y] = c
    def shape(self, inside):
        """Lay down a shape {(x, y): color} with a dark line round it, over what's there."""
        for (x, y) in inside:
            for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + d[0], y + d[1]) not in inside: self.put(x + d[0], y + d[1], LINE)
        for (x, y), c in inside.items(): self.put(x, y, c)


def chunk(pic, cx, cy, rx, ry, ramp, seed):
    """A lump of meat lit from the upper left, with a seam of fat."""
    r, out = random.Random(seed), {}
    tilt, ph = r.uniform(-.35, .35), r.uniform(0, 6)
    for y in range(int(cy - ry - 2), int(cy + ry + 3)):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            u, v = (x - cx) / rx, (y - cy) / ry
            d = math.hypot(u, v) / (1 + .07 * math.sin(3 * math.atan2(v, u) + ph))
            if d > 1 or y > FY - 1: continue
            lit = -.55 * u - .8 * v + .25 * (1 - d)
            k = 4 if lit > .82 else 3 if lit > .42 else 2 if lit > -.15 else 1 if lit > -.65 else 0
            seam = abs(v - tilt * u - .12 * math.sin(3 * u + ph))
            if rx > 4 and seam < .5 / ry and -.6 < u < .5: out[x, y] = FAT if k > 1 else ramp[3]
            else: out[x, y] = ramp[k]
    pic.shape(out)


def bar(pts, thick):
    """A thick line through points: {(x, y)}."""
    out = set()
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            for a in range(thick):
                for b in range(thick): out.add((round(x) + a, round(y) + b))
    return out


def bone_fill(pts):
    return {(x, y): BONE[3] if (x, y - 1) not in pts else BONE[1] if (x, y + 1) not in pts else BONE[2] for x, y in pts if y < FY}


def long_bone(pic, x0, y0, x1, y1, thick=2):
    pts, L = bar([(x0, y0), (x1, y1)], thick), math.hypot(x1 - x0, y1 - y0)
    nx, ny = -(y1 - y0) / L, (x1 - x0) / L
    for x, y in ((x0, y0), (x1, y1)):   # two knobs at each end
        for s in (-1, 1):
            cx, cy = round(x + nx * s * thick * .7), round(y + ny * s * thick * .7)
            pts |= {(cx + a, cy + b) for a in range(thick) for b in range(thick)}
    pic.shape(bone_fill(pts))


def rib(pic, x, y, h, lean, thick):
    pts = [(x + lean * h * (.75 * math.sin(t * 2.3)), y - h * math.sin(t * 1.75) ** .9 if t else y) for t in (i / 10 for i in range(9))]
    pic.shape(bone_fill(bar(pts, thick)))


def skull(pic, x, y, s, sea):
    """Facing east, s px long."""
    out, h = {}, s * .62
    for j in range(int(-h), 1):
        for i in range(0, int(s) + 1):
            u, v = i / s, -j / h
            top = 1 - 1.05 * max(0, u - .42) ** 1.2 - 2.2 * max(0, .2 - u) ** 1.3
            if v <= top and not (v < .3 and u < .3): out[x + i, y + j] = BONE[3] if v > top - .22 else BONE[1] if v < .2 else BONE[2]
    pic.shape(out)
    e = max(1, round(s / 6))
    for a in range(e + (s > 9)):
        for b in range(e): pic.put(round(x + s * .42) + a, round(y - h * .62) + b, LINE)
    for i in range(2, int(s * .55), 2): pic.put(round(x + s * .42) + i, y, LINE)   # teeth
    if s > 9: pic.put(round(x + s * .82), round(y - h * .42), LINE)


def spine(pic, x0, x1, y, h, tail):
    """A fish's backbone lying along the ground: ribs up and down off a line, a tail fin at the west end."""
    pts = bar([(x0, y), (x1, y)], 1 if h < 5 else 2)
    for i, x in enumerate(range(x0 + 3, x1 - 1, 3 if h < 5 else 4)):
        k = h * math.sin(math.pi * (.25 + .7 * (x - x0) / (x1 - x0)))
        pts |= bar([(x, y), (x - k * .45, y - k)], 1) | bar([(x, y), (x - k * .35, y + min(k * .6, FY - 1 - y))], 1)
    for k in (-1, 1): pts |= bar([(x0, y), (x0 - tail, y + k * tail * .8)], 2 if h > 5 else 1)
    pic.shape(bone_fill(pts))


def heap(size, stage, sea):
    pic, (rx, ry), r = Pic(), SIZES[size], random.Random(size * 7 + sea)
    ramp, t = FISH if sea else MEAT, 1 if size == 0 else 2
    k = (1, .72, 0)[stage]
    if sea and stage: spine(pic, FX - rx + (4 if size == 2 else 0), FX + round(rx * .55), FY - 2 - round(ry * (.35 if stage == 2 else .75)), ry * (.6 if stage == 2 else .7), max(3, rx // 4))
    n = (3, 4, 5)[size]
    if not sea:   # ribs stand out of the back of the heap, more of them the less meat there is
        h = ry * (1.25, 1.35, 1.0)[stage]
        for i in range(n):
            x = FX - rx * .5 + i * rx * (.9 / (n - 1)); rib(pic, x, FY - 2 - (ry * .3 if stage < 2 else 0), h * (1 - .28 * abs(i - n / 2 + .5) / n * 2), .32 if size else .12, t)
    if stage < 2:
        lumps = [(-.55, .42, .42, .46), (.5, .4, .46, .44), (0, .72, .46, .4), (-.78, .2, .3, .3), (.8, .2, .28, .28), (.18, .3, .48, .4), (-.3, .22, .4, .32)][:7]
        if size == 0: lumps = lumps[:3] + lumps[5:6]
        for i, (u, v, a, b) in enumerate(lumps):
            if stage and i in (2, 3): continue
            chunk(pic, FX + u * rx * (1 if not stage else .95), FY - 1 - v * ry * k, max(3, a * rx * (.95 if stage else 1)), max(2.4, b * ry * (.9 if stage else 1.1)), ramp, size * 50 + i + sea * 9)
        if size and not sea: long_bone(pic, FX - rx * .95, FY - ry * .75 * k - 2, FX - rx * .35, FY - ry * .35, t)
    elif not sea:
        long_bone(pic, FX - rx, FY - 3, FX - rx * .3, FY - 2 - t, t)
        if size: long_bone(pic, FX - rx * .1, FY - 2 - t, FX + rx * .45, FY - 3, t)
    if stage or size: skull(pic, round(FX + rx * (.5 if not sea else .5)), FY - 2, (7, 10, 15)[size], sea)
    im = Image.new("RGBA", (W, H)); [im.putpixel(q, c) for q, c in pic.p.items()]
    return im


def shell(stage):
    pic = Pic()
    if stage < 2:
        for i, (x, y) in enumerate(((-5, 5), (4, 5), (0, 7))[stage:]): chunk(pic, FX + x, FY - y, 5, 3.2, FISH, 80 + i)
    plates = ((-9, 4), (-4, 5), (2, 5), (7, 4)) if stage < 2 else ((-10, 3), (-3, 4), (5, 3), (11, 2))
    for i, (x, h) in enumerate(plates):   # curved plates standing in a broken row, hollow underneath
        out = {}
        for a in range(-3, 4):
            top = round(h * math.sqrt(1 - (a / 3.6) ** 2))
            for b in range(top + 1):
                if b == 0 and abs(a) < 2: continue
                out[FX + x + a, FY - 1 - b] = SHELL[4 if b == top and a < 1 else 3 if b == top else 2 if a < 1 else 1]
        pic.shape(out)
    for x in (-7, -1, 4, 9):   # legs
        pic.shape({(FX + x + a, FY - 1): SHELL[3] for a in range(2)}) if stage == 2 else None
    im = Image.new("RGBA", (W, H)); [im.putpixel(q, c) for q, c in pic.p.items()]
    return im


def main():
    sheet = Image.new("RGBA", (W * 3, H * 7))
    for sea in (0, 1):
        for size in range(3):
            for stage in range(3): sheet.paste(heap(size, stage, sea), (stage * W, (sea * 3 + size) * H))
    for stage in range(3): sheet.paste(shell(stage), (stage * W, 6 * H))
    os.makedirs(os.path.join(ROOT, "art", "effects"), exist_ok=True)
    sheet.save(os.path.join(ROOT, "art", "effects", "piles.png"))
    if len(sys.argv) > 1:
        bg = Image.new("RGBA", sheet.size, hx("#a3a04a")); bg.paste(hx("#3aa6c4"), (0, H * 3, W * 3, H * 7)); bg.alpha_composite(sheet)
        bg.resize((W * 3 * 5, H * 7 * 5), 0).save(sys.argv[1])


if __name__ == "__main__": main()
