"""Rebuild the Fishing Dock scene on the approved v6 beach + pier art, keeping the v5 bobbing boats."""
import numpy as np
from PIL import Image
from scipy import ndimage
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "v3")); sys.path.insert(0, os.path.join(HERE, "..", "v5"))
import dockart as D
from props import S as Spr

CELL = 8

def _overlay(pier, box):
    """a y-sorted copy of the tall parts of the pier (pavilion, flags, lamps) so actors pass behind them"""
    x0, y0, x1, y1 = box
    crop = pier.crop((x0 - D.PX, y0 - D.PY, x1 - D.PX, y1 - D.PY))
    bb = crop.getbbox()
    crop = crop.crop(bb)
    ox, oy = x0 + bb[0], y0 + bb[1]
    # anchor at the bottom row of the box so it sorts by its footing
    return Spr(crop, 0, crop.height - 1, None, None), ox, oy + crop.height - 1

def colliders(pier):
    W, H = D.W, D.H
    walk = np.zeros((H, W), bool)
    pa = np.array(pier)[..., 3] > 0
    walk[D.PY:D.PY + pa.shape[0], D.PX:D.PX + pa.shape[1]] = ndimage.binary_erosion(pa, iterations=5)[:min(pa.shape[0], H - D.PY), :min(pa.shape[1], W - D.PX)]
    rects = []
    for cy in range(D.SHORE - 8, H, CELL):
        run = None
        for cx in range(0, W + CELL, CELL):
            blocked = cx < W and walk[cy:cy + CELL, cx:cx + CELL].mean() < 0.7
            if blocked and run is None: run = cx
            if not blocked and run is not None:
                rects.append([run, cy, cx - run, CELL]); run = None
    static = [
        [0, 0, W, 236],                       # tree line and boardwalk fence
        [95, 300, 44, 34], [615, 292, 44, 34], [915, 300, 44, 34], [1150, 292, 44, 34],   # palm trunks
        [232, 228, 192, 160], [404, 322, 38, 50],   # tiki shack and its barrel
        [470, 300, 125, 95], [985, 296, 125, 100],  # umbrellas and lounge chairs
        [760, 288, 72, 52],                    # beach boulder
        [0, 388, 100, 90], [180, 440, 62, 40], [830, 436, 58, 40], [1150, 410, 130, 80],   # shore rocks
        [672, 450, 176, 70], [606, 432, 68, 46], [850, 452, 42, 48],   # pavilion base, crates, barrel
    ]
    return static + rects

def build_dock(s):
    import wire as V5W
    pier = D.pier_scaled()
    g = D.beach().convert("RGBA"); g.alpha_composite(pier, (D.PX, D.PY))
    s.ground_img = g.convert("RGB"); s.W, s.H = D.W, D.H
    keep = {"community_board_fisher": (1150, 262), "exit_arrow": (1240, 334)}
    objs, anim = [], {}
    for o in s.objs:
        if o[0] in keep:
            x, y = keep[o[0]]; objs.append((o[0], x, y, False, o[4]))
    s.objs, s.anim, s.meta = objs, {}, {}
    # tall pier parts
    for name, box in (("pier_pavilion_v6", (628, 230, 906, 517)), ("pier_lamp_a_v6", (526, 420, 568, 502)), ("pier_lamp_b_v6", (620, 572, 662, 658))):
        sp, x, y = _overlay(pier, box)
        s.put(name, sp, x, y, collide=False, shadow=False)
    row, skiff = V5W.boat_sprites()
    s.put_anim("boat_v5_row", row, 300, 690, fps=2.2, collide=False, shadow=False)
    s.put_anim("boat_v5_skiff", skiff, 1070, 640, fps=1.8, collide=False, shadow=False)
    sk = skiff[0].im
    lx = 1070 + int((0.515 - 0.5) * sk.width); ly = 640 - sk.height + int(sk.height * 0.47)
    s.lights = [[lx, ly, 58, "lamp"], [547, 430, 46, "lamp"], [641, 584, 46, "lamp"]]
    s.colliders = colliders(pier)
    s.water = [[0, 480, 500, 288], [930, 480, 350, 288], [500, 690, 430, 78]]
    for it in s.interact:
        if it["id"] == "fish_end": it.update(x=450, y=648, w=110, h=40, spot=[410, 730])
        elif it["id"] == "fish_side": it.update(x=850, y=520, w=60, h=50, spot=[960, 620])
        elif it["id"] == "board_community_dock": it.update(x=1119, y=244)
        elif it["id"] == "talk_angler": it.update(x=986, y=420)
        elif it["id"] == "exit_dock_town": it.update(x=1216, y=240, w=64, h=220)
    for n in s.npcs:
        if n.get("id") == "rook": n["route"] = [[1010, 425]]; n["face"] = "left"
        elif n.get("name") == "Lumi": n["route"] = [[170, 412], [600, 425], [1130, 418]]
    s.spawn = (1180, 360)
    s.extra["ambient"] = dict(butterflies=[[300, 160], [760, 150], [1080, 170], [540, 420]], birds=True)
    return s
