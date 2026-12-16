#!/usr/bin/env python3
"""Role outfits for the town NPCs, derived from the approved hero64 outfit layers so they keep the same
detail and shading. Each source colour family is remapped onto a new material ramp by luminance rank,
then role details are drawn per frame (the mayor's chain of office and cane, a top hat).
Writes walk sheets into apps/web/public/city/chars/layers."""
import colorsys, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LAY = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "chars", "layers")

def ramp(s): return [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in s.split()]
R = dict(
    navy=ramp("6f82d4 4a5cb0 34448a 242f63 0e1230"), charcoal=ramp("8a8f9e 6a6f7e 4e5260 363844 14151c"),
    black=ramp("5a5660 3c3842 2a2630 1c1820 0a080c"), white=ramp("ffffff ecebe4 cfcabd a8a294 4a463e"),
    gold=ramp("fff0a0 f6c548 d0942a 945f16 452a0a"), teal=ramp("8ee0d0 48b4a8 2c8c86 1f6466 0c2c30"),
    rose=ramp("ffd0e0 ff94b4 e0668e a8436a 4e1e36"), leather=ramp("d8a26a b07a44 875a30 5e3c20 2a1a0c"),
    red=ramp("ff8a76 e84e42 b8352f 82232a 3c1014"), plum=ramp("c09cf0 9670d8 7452b8 54388e 241440"),
    brown=ramp("b47e52 8a5634 683e24 4a2a18 24120a"), cream=ramp("fbf1da efdcb6 d6bd8e ac9065 4e3d28"),
    deepteal=ramp("4cc8bc 2a9c98 1d6c70 154e52 06201f"),
)

def family(rgb, base):
    r, g, b = [v / 255 for v in rgb]
    h, l, s = colorsys.rgb_to_hls(r, g, b); h *= 360
    if l < 0.15: return "ink"
    if base == "fisher":
        if 30 <= h <= 52 and s > 0.45 and l > 0.16: return "coat"
        if 80 <= h <= 100: return "boots"
        if 215 <= h <= 235: return "pants"
        if 255 <= h <= 280: return "accent"
        if s < 0.2 and l > 0.5: return "shirt"
        return "leather"
    if base == "farmer":
        if 70 <= h <= 90: return "overall"
        if s < 0.25 and l > 0.45: return "shirt"
        if 320 <= h <= 340: return "accent"
        return "leather"
    if base == "miner":
        if 210 <= h <= 235: return "shirt"
        if 30 <= h <= 40 and l < 0.5: return "pants"
        return "leather"

def remap(src, base, mapping):
    a = np.array(src.convert("RGBA")); out = a.copy()
    alpha = a[:, :, 3] > 0
    fams = {}
    for y, x in zip(*np.where(alpha)):
        f = family(tuple(a[y, x, :3]), base); fams.setdefault(f, []).append((y, x))
    for f, pts in fams.items():
        tgt = mapping.get(f)
        if tgt is None: continue
        rp = R[tgt]
        lums = np.array([0.3 * a[y, x, 0] + 0.59 * a[y, x, 1] + 0.11 * a[y, x, 2] for y, x in pts])
        uniq = np.unique(lums)
        for (y, x), L in zip(pts, lums):
            q = np.searchsorted(uniq, L) / max(1, len(uniq) - 1)
            k = 0 if q > 0.85 else 1 if q > 0.55 else 2 if q > 0.28 else 3 if q > 0.08 else 4
            out[y, x, :3] = rp[k]
    return Image.fromarray(out)

DIRS = ["down", "left", "up", "right"]

def cells(im):
    for ci, d in enumerate(DIRS):
        for fr in range(4):
            yield d, fr, ci * 64, fr * 64

def bbox(a, x0, y0):
    sub = a[y0:y0 + 64, x0:x0 + 64, 3] > 0
    ys, xs = np.where(sub)
    if not len(xs): return None
    return x0 + xs.min(), y0 + ys.min(), x0 + xs.max(), y0 + ys.max()

def put(a, x, y, c):
    if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x] = list(c) + [255]

def mayor_details(img):
    a = np.array(img); G = R["gold"]; CY = [(212, 252, 255), (114, 230, 244), (56, 184, 216)]
    for d, fr, x0, y0 in cells(img):
        bb = bbox(a, x0, y0)
        if not bb: continue
        bx0, by0, bx1, by1 = bb; cx = (bx0 + bx1) // 2
        if d == "down":
            for i in range(6):   # chain of office: a gold V across the chest with a crystal medallion
                put(a, cx - 6 + i, by0 + 2 + i // 2 + i % 2, G[1 if i % 2 else 0]); put(a, cx + 6 - i, by0 + 2 + i // 2 + i % 2, G[2 if i % 2 else 1])
            put(a, cx - 1, by0 + 6, CY[0]); put(a, cx, by0 + 6, CY[1]); put(a, cx - 1, by0 + 7, CY[1]); put(a, cx, by0 + 7, CY[2])
        # cane in the leading hand
        if d != "up":
            kx = bx1 + 2 if d in ("down", "right") else bx0 - 2
            top = by0 + 12
            for y in range(top, by1 + 1): put(a, kx, y, R["darkwood"][1] if "darkwood" in R else (90, 58, 36))
            put(a, kx, top - 1, G[0]); put(a, kx - (1 if d != "left" else -1), top - 1, G[1]); put(a, kx, by1, (32, 24, 46))
    return Image.fromarray(a)

def hat_tophat(beanie):
    """top hat drawn on the beanie footprint for every frame"""
    a = np.array(beanie); out = np.zeros_like(a)
    K = R["black"]; B = R["teal"]
    for d, fr, x0, y0 in cells(beanie):
        bb = bbox(a, x0, y0)
        if not bb: continue
        bx0, by0, bx1, by1 = bb
        brim_y = by1 - 1
        top = max(y0 + 1, by0 - 5)
        for x in range(bx0 - 2, bx1 + 3): put(out, x, brim_y, K[2]); put(out, x, brim_y + 1, K[4])
        for y in range(top + 1, brim_y):
            for x in range(bx0 + 1, bx1):
                k = 1
                if x == bx0 + 1: k = 0
                if x >= bx1 - 2: k = 2
                if y == top + 1: k = 0 if x < bx1 - 2 else 1
                put(out, x, y, K[k])
            put(out, bx0, y, K[4]); put(out, bx1, y, K[4])
        for x in range(bx0, bx1 + 1): put(out, x, top, K[4])
        for x in range(bx0 + 1, bx1):
            put(out, x, brim_y - 2, B[1]); put(out, x, brim_y - 1, B[2])
        put(out, bx0 - 3, brim_y, K[4]); put(out, bx1 + 3, brim_y, K[4])
    return Image.fromarray(out)

R["darkwood"] = ramp("9a6a44 7a4e30 5a3820 3e2616 1c100a")
ROLES = [
    ("mayor", "m", "fisher", dict(coat="navy", pants="charcoal", boots="black", shirt="white", accent="gold", leather="white"), mayor_details),
    ("councillor", "m", "fisher", dict(coat="deepteal", pants="charcoal", boots="black", shirt="white", accent="gold", leather="darkwood"), None),
    ("cashier", "f", "farmer", dict(overall="teal", shirt="rose", accent="gold"), None),
    ("smith", "m", "farmer", dict(overall="leather", shirt="red", accent="gold"), None),
    ("clerk", "f", "fisher", dict(coat="plum", pants="charcoal", boots="brown", shirt="white", accent="teal", leather="brown"), None),
    ("usher", "m", "fisher", dict(coat="red", pants="navy", boots="black", shirt="white", accent="gold", leather="charcoal"), None),
]

if __name__ == "__main__":
    for role, bt, base, mapping, extra in ROLES:
        src = Image.open(os.path.join(LAY, "outfit_%s_%s_walk.png" % (base, bt)))
        im = remap(src, base, mapping)
        if extra: im = extra(im)
        im.save(os.path.join(LAY, "outfit_%s_%s_walk.png" % (role, bt)))
        print(role)
    hat_tophat(Image.open(os.path.join(LAY, "hat_beanie_walk.png")).convert("RGBA")).save(os.path.join(LAY, "hat_tophat_walk.png"))
