"""Fishing Dock v6: golden beach shoreline ground + plank pier with striped pavilion."""
import numpy as np
from PIL import Image
from scipy import ndimage
from cutlib import SRC, load

W, H = 1280, 768
SHORE = 470            # water starts below this row in the scene
PS = 0.7               # pier scale
PX, PY = 227, 260      # where the pier sheet's (0,0) lands in the scene

def beach():
    b = Image.open(SRC + "beach_shore_v6.png").convert("RGB")
    g = Image.new("RGB", (W, H))
    g.paste(b, (0, 0))
    # extend the open sea downward by mirroring the deepest water rows
    strip = b.crop((0, 720 - (H - 720), W, 720)).transpose(Image.FLIP_TOP_BOTTOM)
    g.paste(strip, (0, 720))
    return g

def pier_rgba():
    a = load("pier_pavilion_v6.png")
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    white = a.min(2) > 225
    water = (B > R + 20) & (B > G - 30)
    sand = (R > 185) & (G > 135) & (B < 175) & (R - B > 45)
    foam = (a.min(2) > 170) & (B >= R - 10)
    wet = (a.mean(2) > 140) & (R > G) & (G > B)
    rem = white | ((water | sand | foam) & (np.arange(a.shape[0])[:, None] > 170))
    fg = ndimage.binary_opening(~rem, iterations=1)
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    main = int(np.argmax(sizes)) + 1
    ys = np.array([sl[0].start for sl in ndimage.find_objects(lab)])
    keep_ids = [main] + [i + 1 for i in range(n) if ys[i] < 170 and sizes[i] > 60]
    keep = ndimage.binary_fill_holes(np.isin(lab, keep_ids))
    # wash out leftover foam and wet sand around the foot of the ramp: only wood, rope and dark ink survive down there
    low = np.arange(a.shape[0])[:, None] > 470
    woody = ((R > G + 6) & (G >= B - 6)) | (a.max(2) < 80)
    keep = keep & ~(low & (~woody | wet))
    keep = ndimage.binary_opening(keep, iterations=1) | (keep & ~low)
    lab2, n2 = ndimage.label(keep)
    if n2 > 1:
        sz = ndimage.sum(keep, lab2, range(1, n2 + 1)); ys2 = [sl[0].start for sl in ndimage.find_objects(lab2)]
        keep = np.isin(lab2, [i + 1 for i in range(n2) if sz[i] > 300 or (ys2[i] < 170 and sz[i] > 60)])
    keep = keep & ~arch_pockets(a, keep)
    return Image.fromarray(np.dstack([a.astype(np.uint8), (keep * 255).astype(np.uint8)]), "RGBA")

def arch_pockets(a, keep):
    """the white background trapped inside the open pavilion arches and between the railing balusters
    (the cutout filled those holes); the white canopy stripes sit above this band and are untouched"""
    h = a.shape[0]
    yy = np.arange(h)[:, None]
    band = (yy >= 200) & (yy <= 300)   # pavilion arches and railing, below the canopy hem
    whiteish = (a.min(2) > 195) & keep & band
    lab, n = ndimage.label(whiteish)
    out = np.zeros_like(keep)
    for i, sl in enumerate(ndimage.find_objects(lab)):
        comp = lab == i + 1
        if comp.sum() < 6: continue
        # grow into the pale anti-aliased rim, but never into wood, ink or the blue canopy
        rim = ndimage.binary_dilation(comp, iterations=2) & keep & band & (a.min(2) > 165) & ~((a[..., 2] > a[..., 0] + 25))
        out |= rim
    return out

def pier_scaled():
    p = pier_rgba()
    w, h = round(p.width * PS), round(p.height * PS)
    a = np.array(p.resize((w, h), Image.NEAREST))
    return Image.fromarray(a, "RGBA")

def S(x, y):
    """pier sheet coordinate -> scene coordinate"""
    return int(PX + x * PS), int(PY + y * PS)
