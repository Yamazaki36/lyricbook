# Draws the 行间 icon: a hand-built 行 (rounded strokes, no font) on the page's dark paper, with an accent line under it.
import sys
from PIL import Image, ImageDraw
S = 4096  # supersampled; 1024-unit design * 4
k = S / 1024
BG, INK, CUE = (26, 23, 20), (237, 230, 222), (212, 163, 115)
img = Image.new('RGB', (S, S), BG)
d = ImageDraw.Draw(img)
def stroke(pts, w, col):
    pts = [(x * k, y * k) for x, y in pts]
    r = w * k / 2
    d.line(pts, fill=col, width=int(w * k), joint='curve')
    for x, y in pts:
        d.ellipse((x - r, y - r, x + r, y + r), fill=col)
W = 58
dx, dy = -18, -44
def P(*xy): return [(x + dx, y + dy) for x, y in xy]
# 彳
stroke(P((372, 262), (262, 372)), W, INK)
stroke(P((388, 430), (232, 584)), W, INK)
stroke(P((318, 516), (318, 790)), W, INK)
# 亍
stroke(P((480, 300), (790, 300)), W, INK)
stroke(P((444, 458), (826, 458)), W, INK)
stroke(P((654, 458), (654, 780)), W, INK)
# accent: the "line" under the line
stroke([(316, 858), (708, 858)], 20, CUE)
out = sys.argv[1]
for size in (1024, 512, 192, 180):
    img.resize((size, size), Image.LANCZOS).save(f'{out}/icon-{size}.png', optimize=True)
