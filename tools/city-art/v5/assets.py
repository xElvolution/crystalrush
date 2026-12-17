"""Approved v5 image assets (Spellborne-grade) prepared as game sprites."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "v3"))
from props import S

SRC = "/workspace/crystalrush-city/captures/v5_assets/"

def _border_bg(mask):
    lab, _ = ndimage.label(mask)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border))

def _strip_light_edge(rgb, al, iters=3, thr=165, sat=70, extra=None):
    mn = rgb.min(2); mx = rgb.max(2)
    light = (mn > thr) & ((mx - mn) < sat)
    if extra is not None: light = light | extra
    for _ in range(iters):
        edge = al & ndimage.binary_dilation(~al)
        al = al & ~(edge & light)
    return al

def cut_white(im):
    rgb = np.array(im.convert("RGB")).astype(int)
    bg = _border_bg(rgb.min(2) > 230)
    al = _strip_light_edge(rgb, ~bg)
    img = Image.fromarray(np.dstack([rgb.astype(np.uint8), np.where(al, 255, 0).astype(np.uint8)]), "RGBA")
    return img.crop(img.getbbox())

def scale(img, width=None, height=None):
    if width is None: width = round(img.width * height / img.height)
    h = round(img.height * width / img.width)
    a = np.array(img).astype(float); al = a[..., 3:] / 255
    pm = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3]]).astype(np.uint8), "RGBA")
    s = np.array(pm.resize((width, h), Image.LANCZOS)).astype(float)
    sal = s[..., 3:] / 255
    rgb = np.where(sal > 0, s[..., :3] / np.maximum(sal, 1e-3), 0)
    A = s[..., 3] >= 110
    A = _strip_light_edge(rgb, A, iters=1, thr=190)
    out = np.dstack([np.clip(rgb, 0, 255), np.where(A, 255, 0)]).astype(np.uint8)
    im = Image.fromarray(out, "RGBA")
    return im.crop(im.getbbox())

_cache = {}
def supermarket(width=372):
    if "s" not in _cache: _cache["s"] = cut_white(Image.open(SRC + "supermarket_v5.png"))
    im = scale(_cache["s"], width)
    w, h = im.size
    return S(im, w // 2, h - 1, ("rect", -w // 2 + 6, -8, w - 12, 12), (-w // 2 + 4, -int(h * 0.42), w - 8, int(h * 0.42) - 4))

HOUSE_ART = {"cottage": "house_cottage_v5", "manor": "house_manor_v5", "villa": "house_villa_v5"}
def house(kind, width=172):
    key = "h" + kind
    if key not in _cache:
        hs = Image.open(SRC + "houses_v5.png")
        box = {"cottage": (0, 424), "manor": (424, 846), "villa": (846, 1280)}[kind]
        _cache[key] = cut_white(hs.crop((box[0], 0, box[1], hs.height)))
    im = scale(_cache[key], width)
    w, h = im.size
    return S(im, w // 2, h - 1, ("rect", -w // 2 + 4, -6, w - 8, 10), (-w // 2 + 6, -int(h * 0.36), w - 12, int(h * 0.36) - 2))

def boats():
    """returns (rowboat, lantern skiff) cut out of boats_v5 with the painted water removed"""
    if "b" in _cache: return _cache["b"]
    a = np.array(Image.open(SRC + "boats_v5.png").convert("RGB")).astype(int)
    white = a.min(2) > 236
    water = (a[..., 2] > a[..., 0] + 25) & (a[..., 2] > 90) & ~white
    fg = ndimage.binary_opening(~_border_bg(white | water), iterations=1)
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=2))
    out = []
    for i in range(1, n + 1):
        if (lab == i).sum() < 5000: continue
        m = ndimage.binary_fill_holes((lab == i) & fg)
        al = _strip_light_edge(a, m, iters=3, thr=170, extra=(a[..., 2] > a[..., 0] + 30))
        img = Image.fromarray(np.dstack([a.astype(np.uint8), np.where(al, 255, 0).astype(np.uint8)]), "RGBA")
        out.append(img.crop(img.getbbox()))
    out.sort(key=lambda im: -im.height)   # skiff with mast is taller
    _cache["b"] = (out[1], out[0])
    return _cache["b"]
