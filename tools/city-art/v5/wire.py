
"""Wire the approved v5 farm illustration and v5 boats into the farm and dock scenes."""
import math
import numpy as np
from PIL import Image
import farm as F
import plots as PL
import assets as V5
from props import S

PLOT_STATES = ["grass", "tilled", "seeded", "sprout", "grow_wheat", "grow_carrot", "ripe_wheat", "ripe_carrot"]

def plot_sprite(state):
    im = Image.fromarray(PL.plot(state), "RGBA")
    # pad above so tall crops are not clipped, anchor at the diamond centre
    pad = 8
    c = Image.new("RGBA", (im.width, im.height + pad), (0, 0, 0, 0))
    c.alpha_composite(im, (0, pad))
    return S(c, c.width // 2, pad + PL.HH + 1, None, None)

def build_farm(s):
    keep_names = ("plot_", "community_board_farmer", "exit_arrow", "hen_")
    objs, anim, meta = [], {}, {}
    for i, o in enumerate(s.objs):
        if o[0].startswith(keep_names):
            if i in s.anim: anim[len(objs)] = s.anim[i]
            if i in s.meta: meta[len(objs)] = s.meta[i]
            objs.append(o)
    s.objs, s.anim, s.meta = objs, anim, meta
    s.ground_img = F.ground()
    s.W, s.H = s.ground_img.size
    s.colliders = F.colliders() + [[0, 0, s.W, 16]]
    for k in PLOT_STATES:
        s.sprite("plot_" + k, plot_sprite(k))
    centres = F.plot_centres()
    pi = 0
    newobjs = []
    for o in s.objs:
        if o[0] == "plot_grass":
            x, y = centres[pi]; pi += 1
            o = ("plot_grass", int(x), int(y) + PL.HH, o[3], False)
        elif o[0] == "community_board_farmer":
            o = (o[0], 534, 180, o[3], o[4])
        elif o[0] == "exit_arrow":
            o = (o[0], 30, 318, o[3], o[4])
        elif o[0].startswith("hen_"):
            hx, hy = [(1049, 395), (1104, 420), (1064, 445), (1129, 385)][sum(1 for q in newobjs if q[0].startswith("hen_")) % 4]
            o = (o[0], hx, hy, o[3], o[4])
        newobjs.append(o)
    # re-map animation indices (order preserved, so indices unchanged only if all kept) -> rebuild anim mapping safely
    s.objs = newobjs
    for it in s.interact:
        if it["id"].startswith("plot_"):
            x, y = centres[int(it["id"].split("_")[1])]
            it["x"], it["y"], it["w"], it["h"] = int(x - 24), int(y - 14), 48, 30
        elif it["id"] == "board_community_farm":
            it["x"], it["y"] = 534 - 31, 180 - 36
        elif it["id"] == "talk_grower":
            it["x"], it["y"] = 764 - 22, 318
    for n in s.npcs:
        if n.get("id") == "juno":
            n["route"] = [[764, 300]]
    return s

def bob_frames(im, pad=3):
    w, h = im.size
    frames = []
    for dy in (0, 1, 2, 1):
        c = Image.new("RGBA", (w, h + pad * 2), (0, 0, 0, 0))
        c.alpha_composite(im, (0, pad + dy))
        frames.append(c)
    return frames

def boat_sprites(width_row=132, width_skiff=128):
    rb, sk = V5.boats()
    rb = V5.scale(rb, width_row); sk = V5.scale(sk, width_skiff)
    out = []
    for im in (rb, sk):
        fr = bob_frames(im)
        out.append([S(f, f.width // 2, f.height - 3, None, None) for f in fr])
    return out  # rowboat frames, skiff frames

def build_dock(s):
    row, skiff = boat_sprites()
    objs, anim = [], {}
    for i, o in enumerate(s.objs):
        if o[0] in ("boat", "boat2"):
            continue
        if i in s.anim: anim[len(objs)] = s.anim[i]
        objs.append(o)
    s.objs, s.anim = objs, anim
    # left of the pier: classic rowboat; right of the pier: lantern skiff
    s.put_anim("boat_v5_row", row, 300, 520, fps=2.2, collide=False, shadow=False)
    s.put_anim("boat_v5_skiff", skiff, 735, 560, fps=1.8, collide=False, shadow=False)
    # warm lantern glow on the skiff (lantern hangs near the mast, upper part of the sprite)
    sk = skiff[0].im
    lx = 735 + int((0.515 - 0.5) * sk.width); ly = 560 - sk.height + int(sk.height * 0.47)
    s.lights.append([lx, ly, 58, "lamp"])
    return s
