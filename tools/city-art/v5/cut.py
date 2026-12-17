"""Cut the approved v5 image assets into clean transparent sprites for Crystal Hollow."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = "/workspace/crystalrush-city/captures/v5_assets/"
HERE = os.path.dirname(os.path.abspath(__file__))

def border_bg(mask):
    lab, _ = ndimage.label(mask)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border))

def despill(rgb, alpha, bg_is_white=True, iters=2):
    """drop halo pixels: semi-light edge pixels next to transparency that lean toward the background colour"""
    a = alpha.copy()
    for _ in range(iters):
        edge = (a > 0) & ndimage.binary_dilation(a == 0, iterations=1)
        mn = rgb.min(2); mx = rgb.max(2)
        halo = edge & (mn > 205) & ((mx - mn) < 40)
        a[halo] = 0
    return a

def cut_white(im):
    rgb = np.array(im.convert("RGB")).astype(int)
    white = rgb.min(2) > 230
    bg = border_bg(white)
    # enclosed near-white pockets touching nothing? keep them (windows are not pure white)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    alpha = despill(rgb, alpha)
    out = np.dstack([rgb.astype(np.uint8), alpha])
    img = Image.fromarray(out, "RGBA")
    return img.crop(img.getbbox())

def save_scaled(img, width, name):
    h = round(img.height * width / img.width)
    s = img.resize((width, h), Image.LANCZOS)
    a = np.array(s)
    # re-harden alpha after resampling, then clear light fringe
    al = np.where(a[..., 3] >= 128, 255, 0).astype(np.uint8)
    rgb = a[..., :3].astype(int)
    al = despill(rgb, al, iters=1)
    a[..., 3] = al
    s = Image.fromarray(a, "RGBA"); s = s.crop(s.getbbox())
    s.save(os.path.join(HERE, name)); return s

if __name__ == "__main__":
    sup = cut_white(Image.open(SRC + "supermarket_v5.png"))
    sup.save(os.path.join(HERE, "supermarket_v5_full.png"))
    hs = Image.open(SRC + "houses_v5.png")
    for (x0, x1), nm in zip([(0, 424), (424, 846), (846, 1280)], ["house_cottage_v5", "house_manor_v5", "house_villa_v5"]):
        c = cut_white(hs.crop((x0, 0, x1, hs.height)))
        c.save(os.path.join(HERE, nm + "_full.png"))
    print("ok")
