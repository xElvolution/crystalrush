"""Approved v5 Sunfield Farm illustration as the farm scene ground, with interactive plots blended into its crop beds."""
import numpy as np
from PIL import Image, ImageDraw
from assets import SRC

FW, FH = 1280, 768
K = FH / 720.0
OX = (1280 * K - FW) / 2.0

def P(x, y):
    """farm_v5 pixel -> scene pixel"""
    return (x * K - OX, y * K)

def _scaled():
    im = Image.open(SRC + "farm_v5.png").convert("RGB")
    big = im.resize((round(1280 * K), FH), Image.LANCZOS)
    x0 = round(OX)
    return big.crop((x0, 0, x0 + FW, FH)).convert("RGBA")

def ground():
    # the illustration's left edge is already open grass between the beds where the town path arrives,
    # so keep the painting untouched for clean edges
    return _scaled()

# 18 interactive plots laid over the painted crop beds (centres in farm_v5 pixels)
PLOTS_SCENE = [
    (229, 345), (299, 375),
    (429, 205), (499, 235),
    (589, 315), (659, 345),
    (379, 445), (449, 475),
    (612, 470), (674, 475), (744, 505),
    (854, 505), (929, 535),
    (249, 545), (319, 575),
    (434, 660),
    (679, 655), (749, 680),
]

def plot_centres():
    return list(PLOTS_SCENE)

# painted obstacles in farm_v5 pixels (x0, y0, x1, y1)
BLOCKS = [
    (690, 0, 1090, 290),     # silo + barn
    (1100, 230, 1200, 300),  # produce crates by the barn
    (600, 60, 680, 200),     # well
    (990, 300, 1050, 390),   # scarecrow
    (0, 0, 1280, 30),        # top tree line
]
FENCE_LINES = [  # polyline points along the painted fences
    [(110, 250), (330, 140), (560, 30)],
    [(960, 20), (1130, 110), (1270, 190)],
    [(20, 330), (60, 520), (150, 640), (330, 715)],
    [(1180, 330), (1100, 520), (960, 640), (800, 715)],
]
TREES = [(60, 60, 60), (200, 40, 60), (330, 70, 50), (40, 200, 50), (1230, 60, 60), (1130, 640, 70), (60, 660, 70), (1240, 420, 50)]

def colliders():
    cols = []
    for x0, y0, x1, y1 in BLOCKS:
        a = P(x0, y0); b = P(x1, y1)
        cols.append([int(a[0]), int(a[1]), int(b[0] - a[0]), int(b[1] - a[1])])
    for line in FENCE_LINES:
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            n = int(max(abs(bx - ax), abs(by - ay)) / 12) + 1
            for k in range(n + 1):
                x, y = P(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)
                cols.append([int(x - 8), int(y - 6), 16, 12])
    for tx, ty, r in TREES:
        x, y = P(tx, ty)
        cols.append([int(x - r * K * 0.4), int(y + r * K * 0.5), int(r * K * 0.8), int(r * K * 0.4)])
    # keep the west gate open
    return cols
