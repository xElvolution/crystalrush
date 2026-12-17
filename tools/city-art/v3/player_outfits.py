#!/usr/bin/env python3
"""Three outfit colourways per occupation for the player, derived from the approved hero64 outfit layers.
Only the cloth families change hue (shading steps kept by lightness); leather, boots, skin-adjacent browns and
metal stay as drawn. Writes outfit_<occ>_b_<bt>_<action>.png and outfit_<occ>_c_<bt>_<action>.png."""
import colorsys, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LAY = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "chars", "layers")

def hls(rgb):
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in rgb]); return h * 360, l, s

def rehue(rgb, hue, sat_mul=1.0, l_mul=1.0):
    h, l, s = hls(rgb)
    s = min(1.0, max(s, 0.35) * sat_mul) if s < 0.3 else min(1.0, s * sat_mul)
    l = min(0.95, l * l_mul)
    r, g, b = colorsys.hls_to_rgb(hue / 360, l, s)
    return (round(r * 255), round(g * 255), round(b * 255))

def target(base, variant, rgb):
    h, l, s = hls(rgb)
    if base == "miner":
        shirt = s < 0.14 and 200 <= h <= 245 and l > 0.12
        if not shirt: return None
        return rehue(rgb, 188 if variant == "b" else 8, 1.0)      # b: deep teal overalls, c: ember red overalls
    if base == "fisher":
        coat = 34 <= h <= 52 and s > 0.6
        if not coat: return None
        return rehue(rgb, 160 if variant == "b" else 212, 0.85)    # b: sea green slicker, c: harbour blue slicker
    if base == "farmer":
        ov = 70 <= h <= 100 and s > 0.2
        if not ov: return None
        return rehue(rgb, 222 if variant == "b" else 350, 1.05)    # b: denim overalls, c: berry overalls
    return None

def main():
    for base in ["miner", "fisher", "farmer"]:
        for bt in ["m", "f"]:
            for act in ["walk", "mine", "fish", "farm"]:
                src = os.path.join(LAY, f"outfit_{base}_{bt}_{act}.png")
                a = np.array(Image.open(src).convert("RGBA"))
                for variant in ["b", "c"]:
                    o = a.copy()
                    cache = {}
                    for y, x in zip(*np.where(a[:, :, 3] > 0)):
                        k = tuple(int(v) for v in a[y, x, :3])
                        if k not in cache: cache[k] = target(base, variant, k)
                        if cache[k] is not None: o[y, x, :3] = cache[k]
                    Image.fromarray(o).save(os.path.join(LAY, f"outfit_{base}_{variant}_{bt}_{act}.png"), optimize=True)
    print("ok")

if __name__ == "__main__":
    main()
