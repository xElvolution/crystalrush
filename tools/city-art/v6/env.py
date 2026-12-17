"""Approved v6 environment art (trees, Tool Shop, stalls, plaza props, ground textures) wired over the v3 city."""
import os, sys, random
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "v3"))
from cutlib import load, cut_component, scale
from props import S

_c = {}
def _sheet(name):
    if name not in _c: _c[name] = load(name)
    return _c[name]

TREE_BOX = {"oak": (19, 114, 345, 565), "maple": (354, 114, 670, 565), "palm": (679, 129, 993, 565), "blossom": (967, 313, 1262, 566)}
SHOP_BOX = {"shop": (11, 129, 460, 543), "fruit": (472, 244, 737, 542), "fish": (745, 244, 1007, 542), "gems": (1016, 244, 1268, 542)}
PLAZA_BOX = {"fountain": (69, 36, 405, 381), "lamp": (475, 42, 544, 362), "bench": (638, 221, 848, 359), "planter_a": (57, 451, 247, 620), "planter_b": (301, 450, 479, 623)}

def piece(sheet, box):
    key = (sheet, box)
    if key not in _c:
        a = _sheet(sheet)
        if sheet.startswith("trees") and box == TREE_BOX["palm"]:
            # the palm and the blossom bush share a column band: blank the bush before cutting
            a = a.copy(); a[313:, 967:] = 255
        _c[key] = cut_component(a, box)
    return _c[key]

def tree(kind, height):
    im = scale(piece("trees_palms_v6.png", TREE_BOX[kind]), height=height)
    w, h = im.size
    tw = max(8, int(w * 0.14))
    return S(im, w // 2, h - 3, (0, -2, int(w * 0.36), max(4, int(h * 0.06))), (-tw // 2, -8, tw, 7))

def bush(width=30):
    im = scale(piece("trees_palms_v6.png", TREE_BOX["blossom"]), width=width)
    w, h = im.size
    return S(im, w // 2, h - 2, (0, -1, w // 2, 4), (-w // 2 + 3, -8, w - 6, 7))

def tool_shop(width=226):
    im = scale(piece("toolshop_stalls_v6.png", SHOP_BOX["shop"]), width=width)
    w, h = im.size
    return S(im, w // 2, h - 1, ("rect", -w // 2 + 4, -8, w - 8, 12), (-w // 2 + 4, -int(h * 0.36), w - 8, int(h * 0.36) - 4))

def stall(kind, width=100):
    im = scale(piece("toolshop_stalls_v6.png", SHOP_BOX[kind]), width=width)
    w, h = im.size
    return S(im, w // 2, h - 2, ("rect", -w // 2 + 4, -6, w - 8, 9), (-w // 2 + 4, -26, w - 8, 24))

def prop(kind, width):
    im = scale(piece("plaza_props_v6.png", PLAZA_BOX[kind]), width=width)
    w, h = im.size
    if kind == "lamp": return S(im, w // 2, h - 2, (0, -1, 6, 3), (-4, -6, 8, 5))
    if kind == "bench": return S(im, w // 2, h - 2, (0, -1, w // 2, 4), (-w // 2 + 2, -10, w - 4, 9))
    if kind.startswith("planter"): return S(im, w // 2, h - 2, (0, -1, w // 2, 5), (-w // 2 + 2, -int(h * 0.45), w - 4, int(h * 0.45) - 1))
    return S(im, w // 2, h - 2, ("ellipse", 0, -int(h * 0.16), w // 2 - 2, int(h * 0.16)), (-w // 2 + 6, -int(h * 0.34), w - 12, int(h * 0.34) - 4))

def fountain_geometry(spr, x, y):
    """runtime fountain fx (ripples, jets, crystal shimmer) fitted to the painted v6 water"""
    a = np.array(spr.im).astype(int)
    water = (a[..., 3] > 0) & (a[..., 2] > a[..., 0] + 50) & (a[..., 1] > a[..., 0] + 30)
    lab, n = ndimage.label(ndimage.binary_closing(water, iterations=2))
    comps = sorted([(ndimage.sum(water, lab, i), i) for i in range(1, n + 1)], reverse=True)
    def ell(i):
        ys, xs = np.nonzero(lab == i)
        return (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min()) / 2, (ys.max() - ys.min()) / 2
    px, py, prx, pry = ell(comps[0][1])
    bx, by, brx, bry = ell(comps[1][1]) if len(comps) > 1 else (px, py - 30, prx * 0.4, pry * 0.4)
    ys = np.nonzero(a[..., 3].any(1))[0]
    ox, oy = x - spr.ax, y - spr.ay
    return dict(kind="fountain", x=int(ox + px), y=int(oy + py), rx=int(prx * 0.86), ry=int(pry * 0.8), bx=int(ox + bx), by=int(oy + by),
                brx=int(brx * 0.8), bry=int(bry * 0.8), top=int(oy + ys.min() + 6), cx0=int(ox + px - 14), cx1=int(ox + px + 14), sort=int(y))

# ------------------------------------------------------------------ ground textures
def _crop(sheet, box, s=0.5):
    a = _sheet(sheet)
    im = Image.fromarray(a[box[1]:box[3], box[0]:box[2]].astype(np.uint8))
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)

def grass_texture(size=1024):
    if "grass" in _c: return _c["grass"]
    src = np.array(_crop("plaza_props_v6.png", (930, 420, 1215, 660))).astype(float)
    base = np.median(src.reshape(-1, 3), axis=0)
    out = np.tile(base, (size, size, 1)).astype(float)
    rnd = random.Random(7)
    P = 56; f = 10
    m = np.ones((P, P)); r = np.minimum(np.arange(P), np.arange(P)[::-1]) / f
    m = np.clip(np.minimum.outer(r, r), 0, 1)[..., None]
    for _ in range(int((size / P) ** 2 * 3.2)):
        sx, sy = rnd.randrange(0, src.shape[1] - P), rnd.randrange(0, src.shape[0] - P)
        x, y = rnd.randrange(0, size), rnd.randrange(0, size)
        patch = src[sy:sy + P, sx:sx + P]
        xs = (np.arange(P) + x) % size; ys = (np.arange(P) + y) % size
        reg = out[np.ix_(ys, xs)]
        out[np.ix_(ys, xs)] = reg * (1 - m) + patch * m
    _c["grass"] = out.clip(0, 255).astype(np.uint8)
    return _c["grass"]

def cobble_texture():
    if "cobble" in _c: return _c["cobble"]
    t = np.array(_crop("plaza_props_v6.png", (562, 418, 852, 664)))
    t2 = np.concatenate([t, t[:, ::-1]], 1)
    _c["cobble"] = np.concatenate([t2, t2[::-1]], 0)
    return _c["cobble"]

def patch_tiles():
    import tiles as TL
    from kit import T
    GREENS = TL.GREENS
    orig = TL.Tiles.tile
    def tile(self, t, nb, tx, ty):
        if t in ("g", "y"): tex = grass_texture()
        elif t == "p": tex = cobble_texture()
        else: return orig(self, t, nb, tx, ty)
        th, tw = tex.shape[:2]
        x0, y0 = (tx * T) % tw, (ty * T) % th
        xs = (np.arange(T) + x0) % tw; ys = (np.arange(T) + y0) % th
        a = tex[np.ix_(ys, xs)].astype(float)
        if t in ("g", "y"):
            up, rt, dn, lf = nb[:4]
            edge = lambda n: n is not None and n not in GREENS
            if edge(up): a[0:2] *= 0.7
            if edge(dn): a[-1:] *= 0.75
            if edge(lf): a[:, 0:2] *= 0.7
            if edge(rt): a[:, -1:] *= 0.75
        else:
            up, rt, dn, lf = nb[:4]
            if up is not None and up != "p": a[0:1] *= 0.72
            if lf is not None and lf != "p": a[:, 0:1] *= 0.72
        return Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert("RGBA")
    TL.Tiles.tile = tile

# ------------------------------------------------------------------ city pass
def apply_city(s):
    swap = {}
    oak_l, maple_l = tree("oak", 116), tree("maple", 116)
    oak_m, maple_m = tree("oak", 100), tree("maple", 100)
    oak_s = tree("oak", 74)
    for k in list(s.sprites):
        if k in ("tree_a", "pine"): swap[k] = oak_m
        elif k == "tree_b": swap[k] = maple_m
        elif k.startswith("tree_oak_"): swap[k] = oak_l if int(k[-1]) % 2 == 0 else maple_l
        elif k.startswith("tree_hang_"): swap[k] = maple_l
        elif k.startswith("tree_small_"): swap[k] = oak_s
        elif k in ("flower_bush", "flower_bush2"): swap[k] = bush(30)
        elif k == "lamp": swap[k] = prop("lamp", 18)
        elif k == "bench": swap[k] = prop("bench", 40)
        elif k in ("planter_a", "round_bed"): swap[k] = prop("planter_a", 58)
        elif k in ("planter_b", "round_bed2"): swap[k] = prop("planter_b", 56)
        elif k == "tool_shop": swap[k] = tool_shop()
        elif k.startswith("stall_") and k[6:] in SHOP_BOX: swap[k] = stall(k[6:])
        elif k == "fountain": swap[k] = prop("fountain", 186)
    # register under v6 names: other scenes still export the old procedural art under the old names
    s.sprites.update({k + "_v6": v for k, v in swap.items()})
    s.objs = [((o[0] + "_v6"),) + tuple(o[1:]) if o[0] in swap else o for o in s.objs]
    # pine names keep the canopy sway rule (tree/pine prefix); fountain fx follows the new painted pools
    for name, x, y, *_ in s.objs:
        if name == "fountain_v6":
            s.extra["fx"] = [fountain_geometry(s.sprites["fountain_v6"], x, y)]
        if name == "tool_shop_v6":
            sp = s.sprites[name]
            door_x = x - sp.ax + int(sp.im.width * 0.235)
            for it in s.interact:
                if it["id"] == "door_tools": it["x"] = door_x - it["w"] // 2; it["y"] = y - 18
    # coastal touch: palms along the river bank west of Market Street and Lantern Lane
    palm = tree("palm", 112)
    for x, y in [(56, 1500), (60, 1630), (52, 1980), (58, 2140)]:
        s.put("tree_palm_v6", palm, x, y)
    return s
