"""The Floating Log from its end, built from the user's side-on drawing (art/rocks/driftlog.png, only read): the same log a quarter turn round,
roots away from us and the splintered end nearest, its grain, knots, claw marks and moss kept. The drawing is lit from above along one long
side, which would be wrong turned, so each part keeps how much lighter or darker it is than the wood round it and the light goes on again:
palest along the top of the trunk, darker down both sides.

  python3 tools/sprites/driftlog_side.py
"""
from PIL import Image

SRC, OUT = "art/rocks/driftlog.png", "art/rocks/driftlog-side.png"
lum = lambda c: c[0] * .3 + c[1] * .59 + c[2] * .11
im = Image.open(SRC).convert("RGBA"); W, H = im.size; p = im.load()
count = {}
for y in range(H):
    for x in range(W):
        if p[x, y][3]: count[p[x, y]] = count.get(p[x, y], 0) + 1
moss = lambda c: c[1] > c[0] * .88 and c[1] > c[2] * 1.45
line = min(count, key=lum)
wood = sorted((c for c in count if not moss(c) and c != line and lum(c) > lum(line) + 8), key=lum); green = sorted((c for c in count if moss(c)), key=lum)
near = lambda c, ramp: min(range(len(ramp)), key=lambda k: abs(lum(ramp[k]) - lum(c)))

# The trunk's top and bottom edge at each place along it.
edge = []
for x in range(W):
    ys = [y for y in range(H) if p[x, y][3]]; edge.append((min(ys), max(ys)) if ys else (0, H - 1))
trunk = range(24, 108)
def sides(x):
    k = min(max(x, trunk[0]), trunk[-1]); return edge[k]
# How light the wood is from its top edge to its bottom one, all along the trunk.
N = 12; sums = [[0, 0] for _ in range(N)]; at = lambda x, y: (y - sides(x)[0]) / max(1, sides(x)[1] - sides(x)[0])
band = lambda t: min(N - 1, max(0, int(t * N)))
for x in trunk:
    for y in range(H):
        c = p[x, y]
        if c[3] and c != line and not moss(c): s = sums[band(at(x, y))]; s[0] += lum(c); s[1] += 1
mean = [a / b if b else 0 for a, b in sums]
END = 110      # from here on its near end, px down the picture
lo, hi = lum(wood[0]), lum(wood[-1])

def lit(t):      # t: across it, 0 its left side, 1 its right: palest a little left of the middle
    d = (t - .44) / (.5 if t < .44 else .56); return lo + (hi - lo) * (.86 - .74 * min(1.2, abs(d)) ** 2.2)

OFF = 6      # room on the left, so the trunk is in the middle of the picture
out = Image.new("RGBA", (H + OFF, W)); q = out.load()
for y in range(H):
    for x in range(W):
        c = p[x, y]
        if not c[3]: continue
        X, Y = H - 1 - y + OFF, x      # a quarter turn clockwise: the roots go to the top
        if c == line or lum(c) <= lum(line) + 8: q[X, Y] = c; continue
        t = at(x, y); want = lit(1 - t) + (lum(c) - mean[band(t)]) * .9
        ramp = green if moss(c) else wood
        if moss(c): want = lum(c) + min(0, lit(1 - t) - (lo + hi) / 2) * .4
        want -= max(0, Y - END) * 5      # the splintered end drops away toward us
        q[X, Y] = min(ramp, key=lambda r: abs(lum(r) - want))
if __name__ == "__main__": out.save(OUT); print(out.size, len(wood), len(green))
