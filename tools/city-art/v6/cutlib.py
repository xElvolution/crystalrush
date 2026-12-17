"""Shared cutout helpers for the approved v6 environment art."""
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = "/workspace/crystalrush-city/captures/v6_env/"

def load(name):
    return np.array(Image.open(SRC + name).convert("RGB")).astype(int)

def border_bg(mask):
    lab, _ = ndimage.label(mask)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border))

def strip_light_edge(rgb, al, iters=3, thr=200, sat=40):
    mn = rgb.min(2); mx = rgb.max(2)
    light = (mn > thr) & ((mx - mn) < sat)
    for _ in range(iters):
        edge = al & ndimage.binary_dilation(~al)
        al = al & ~(edge & light)
    return al

def rgba(rgb, al):
    im = Image.fromarray(np.dstack([rgb.astype(np.uint8), np.where(al, 255, 0).astype(np.uint8)]), "RGBA")
    return im.crop(im.getbbox())

def cut_component(rgb, box, thr=232):
    """white-background cutout of the sprite whose bounding box is box=(x0,y0,x1,y1) in the sheet"""
    x0, y0, x1, y1 = box
    sub = rgb[y0:y1, x0:x1]
    white = sub.min(2) > thr
    bg = border_bg(white)
    fg = ~bg
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=2))
    if n > 1:
        sizes = ndimage.sum(fg, lab, range(1, n + 1))
        big = int(np.argmax(sizes)) + 1
        fg = fg & (lab == big)
    fg = ndimage.binary_fill_holes(fg) & ~(bg & (sub.min(2) > 245))
    al = strip_light_edge(sub, fg)
    al = ndimage.binary_opening(al, iterations=1) | (al & ndimage.binary_erosion(al))
    return rgba(sub, al)

def scale(img, width=None, height=None):
    """premultiplied downscale with a hard alpha cut, so edges stay crisp and never go white"""
    if width is None: width = round(img.width * height / img.height)
    h = max(1, round(img.height * width / img.width))
    a = np.array(img).astype(float); al = a[..., 3:] / 255
    pm = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3]]).astype(np.uint8), "RGBA")
    s = np.array(pm.resize((width, h), Image.LANCZOS)).astype(float)
    sal = s[..., 3:] / 255
    rgb = np.where(sal > 0, s[..., :3] / np.maximum(sal, 1e-3), 0)
    A = s[..., 3] >= 120
    A = strip_light_edge(np.clip(rgb, 0, 255), A, iters=1, thr=215)
    out = np.dstack([np.clip(rgb, 0, 255), np.where(A, 255, 0)]).astype(np.uint8)
    im = Image.fromarray(out, "RGBA")
    return im.crop(im.getbbox())
