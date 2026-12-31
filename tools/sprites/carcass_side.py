"""The Carcass Hang from its end: the user's picture of the bare frame (art/source/carcass/side.png) at the scale of the front one, its
outline in the front one's dark brown. carcass-side.png is it with the meat on, under the middle of the beam and behind the near post, where the game swings it.

  python3 tools/sprites/carcass_side.py
"""
import subprocess, sys
from PIL import Image
OUT = "art/buildings/carcass-frame-side.png"
INK, HIGH, BACK = (43, 20, 18, 255), 100, 24      # BACK: how far behind the near post the meat hangs, as hung.back in data.js

subprocess.run([sys.executable, "tools/sprites/shrink_art.py", "art/source/carcass/side.png", OUT, str(HIGH), "--colours", "24", "--rare", "3"], check=True)
im = Image.open(OUT).convert("RGBA"); p = im.load()
for y in range(im.height):
    for x in range(im.width):
        if p[x, y][3] and max(p[x, y][:3]) < 30: p[x, y] = INK
im.save(OUT)
meat = Image.open("art/buildings/carcass-hung.png").convert("RGBA").crop((0, 0, 64, 60))
whole = Image.new("RGBA", (64, HIGH)); whole.alpha_composite(meat, (0, HIGH - 60 - BACK)); whole.alpha_composite(im, (32 - im.width // 2, 0))
whole.crop((16, 0, 48, HIGH)).save("art/buildings/carcass-side.png")
