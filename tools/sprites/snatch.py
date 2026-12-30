"""The sheet of an animal eating a person (src/view/snatch.js), from frames it already has and a few of its own.

  python3 tools/sprites/snatch.py

The T. rex: its stand, the first of its eating frames, and toss-2..15 (PixelLab, one take: head thrown back, jaws to the sky, the gulp).
Writes art/effects/tyrannosaurus-snatch.png, frames in the order of ORDER, COLS across. Every frame is snapped to the animal's own colors, with no
red in its mouth. Below them, in the same order, is the dark inside of the mouth of the frames in OPEN, taken out of the frame itself: the game
draws that first, then the person, then the rest, so they go in between the jaws.
"""
import os
from PIL import Image

ART = os.path.join(os.path.dirname(__file__), "..", "..", "art")
W, H, COLS, DOWN = 256, 136, 8, 54   # a frame, and how much lower the 240 x 120 frames sit in PixelLab's 256 x 176 window
TOP = 176 - H - 6                     # the empty rows above the highest head, left out
ORDER = ["stand"] + [f"eat-{i}" for i in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)] + [f"toss-{i}" for i in range(2, 16)]
OPEN = {"toss-2": 150, "toss-3": 150, "toss-4": 150, "toss-5": 150, "toss-6": 150, "toss-7": 166}   # and the column the mouth starts at
GUM = (74, 30, 30)


def window(im):
    o = Image.new("RGBA", (W, 176)); o.paste(im, (0, DOWN)); return o


def clean(im, pal, memo):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c[3] < 128:
                px[x, y] = (0, 0, 0, 0); continue
            if c[:3] not in memo:
                memo[c[:3]] = min(pal, key=lambda q: sum((a - b) ** 2 for a, b in zip(c, q)))
            r, g, b = memo[c[:3]]
            px[x, y] = (*(GUM if r > 95 and g < r * 0.3 and b > g * 0.8 else (r, g, b)), 255)
    seen = set()   # stray specks
    for y in range(im.height):
        for x in range(im.width):
            if not px[x, y][3] or (x, y) in seen:
                continue
            blob = [(x, y)]; seen.add((x, y))
            for u, v in blob:
                for n in ((u + i, v + j) for i in (-1, 0, 1) for j in (-1, 0, 1)):
                    if 0 <= n[0] < im.width and 0 <= n[1] < im.height and n not in seen and px[n][3]:
                        seen.add(n); blob.append(n)
            if len(blob) < 200:
                for n in blob:
                    px[n] = (0, 0, 0, 0)
    return im


def main():
    name = "tyrannosaurus"
    strip = lambda k: Image.open(os.path.join(ART, "animals", f"{name}-{k}-east.png")).convert("RGBA")
    eat, stand = strip("eat"), strip("stand")
    pal = sorted({p[:3] for im in (eat, stand) for _, p in im.getcolors(99999) if p[3] > 127}); memo = {}
    rows = -(-len(ORDER) // COLS)
    sheet = Image.new("RGBA", (W * COLS, H * rows * 2))
    for n, key in enumerate(ORDER):
        kind, _, i = key.partition("-")
        im = window(stand) if kind == "stand" else window(eat.crop((int(i) * 240, 0, int(i) * 240 + 240, 120))) if kind == "eat" \
            else Image.open(os.path.join(ART, "source", name, key + ".png")).convert("RGBA")
        im = clean(im, pal, memo); at = (n % COLS * W, n // COLS * H)
        assert not im.crop((0, 0, W, TOP)).getbbox(), key + " is taller than the frame"
        if key in OPEN:
            lining = Image.new("RGBA", im.size); a, b = im.load(), lining.load()
            for y in range(38, 86):
                for x in range(OPEN[key], 192):
                    r, g, bl, al = a[x, y]
                    if al and r < 90 and g < 45:
                        b[x, y] = a[x, y]; a[x, y] = (0, 0, 0, 0)
            sheet.paste(lining.crop((0, TOP, W, TOP + H)), (at[0], at[1] + rows * H))
        sheet.paste(im.crop((0, TOP, W, TOP + H)), at)
    sheet.save(os.path.join(ART, "effects", f"{name}-snatch.png"), optimize=True)


if __name__ == "__main__":
    main()
