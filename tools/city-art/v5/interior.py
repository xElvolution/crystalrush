"""Approved v5 cozy wooden house interior as the enterable house scene background."""
import numpy as np
from PIL import Image
from scipy import ndimage
from assets import SRC, scale

IW, IH = 1313, 694          # room size in the game (walls included), fills desktop and phone landscape
STEP = 26                  # doorway step depth below the front wall

def art():
    im = Image.open(SRC + "interior_v5.png").convert("RGB").crop((8, 8, 1273, 701))
    a = np.array(im).astype(int)
    room = a[:668].copy()
    # rounded outer corners: paint the black outside the wooden frame with the indoor backdrop colour
    dark = room.max(2) < 30
    lab, _ = ndimage.label(dark)
    border = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(border))
    room[outside] = (28, 24, 48)
    step = a[668:693, 554:708]
    full = np.zeros((668 + STEP, room.shape[1], 3), int)
    full[:] = (28, 24, 48)
    full[:668] = room
    sx0 = round(554 / 1265 * IW); sx1 = round(708 / 1265 * IW)
    st = np.array(Image.fromarray(step.astype(np.uint8)).resize((sx1 - sx0, STEP), Image.LANCZOS)).astype(int)
    full[668:] = (28, 24, 48)
    big = Image.fromarray(full.astype(np.uint8)).resize((IW, IH + STEP), Image.LANCZOS)
    big = np.array(big).astype(int)
    # rescale the step into the STEP rows
    big[IH:] = (28, 24, 48)
    big[IH:, sx0:sx1] = st
    return Image.fromarray(big.astype(np.uint8)).convert("RGBA"), (sx0, sx1)

def build(s, sid, keep_home_spots):
    img, (sx0, sx1) = art()
    W, H = img.size
    s.W, s.H = W, H
    s.ground_img = img
    s.objs = []; s.anim = {}; s.meta = {}
    s.lights = [[int(W * 0.498), int(IH * 0.47), 96, "forge"], [int(W * 0.06), int(IH * 0.70), 46, "lamp"]]
    s.smoke = []
    wall_bottom = int(IH * 0.335)
    fx0, fx1 = int(W * 0.425), int(W * 0.575)
    cols = [
        [0, 0, W, wall_bottom],                       # back wall and furniture standing against it
        [0, 0, int(W * 0.025), H], [int(W * 0.975), 0, W - int(W * 0.975), H],
        [0, IH - 12, sx0, H - IH + 12], [sx1, IH - 12, W - sx1, H - IH + 12],   # front wall, doorway open
        [0, IH + STEP - 2, W, 2],
        [int(W * 0.03), int(IH * 0.55), int(W * 0.30), int(IH * 0.27)],         # sofa + coffee table
        [int(W * 0.365), int(IH * 0.53), int(W * 0.27), int(IH * 0.27)],        # dining table + chairs
        [int(W * 0.72), int(IH * 0.50), int(W * 0.255), int(IH * 0.20)],        # kitchen counter
        [int(W * 0.745), int(IH * 0.75), int(W * 0.09), int(IH * 0.07)],        # small rug
        [int(W * 0.945), int(IH * 0.86), int(W * 0.04), int(IH * 0.06)],        # plant
    ]
    s.colliders = cols
    dx = (sx0 + sx1) // 2
    s.interact = [dict(id="exit_" + sid, prompt="Go outside", x=dx - 32, y=IH - 22, w=64, h=30, kind="door", to="city", at=None, face="down", title=s.name, back=True)]
    if sid == "home":
        s.interact[0]["at"] = [256, 2086]
        s.interact.append(dict(id="use_bed", prompt="Rest on the sofa", x=int(W * 0.24), y=int(IH * 0.82), w=int(W * 0.10), h=22, kind="bed", title="Sofa"))
        s.interact.append(dict(id="use_chest", prompt="Open your storage chest", x=int(W * 0.70), y=int(IH * 0.71), w=int(W * 0.08), h=22, kind="chest", title="Storage"))
    s.interact.append(dict(id="plaque_" + sid, prompt="Read the House Deed plaque", x=int(W * 0.5) - 26, y=wall_bottom - 4, w=52, h=24, kind="talk", npc="plaque", title="House Deed"))
    s.spawn = (dx, IH - 30)
    s.zones = [dict(name=s.name, x=0, y=0, w=W, h=H)]
    s.extra["view"] = 800; s.extra["charScale"] = 1.9
    s.extra["bg"] = "#1c1830"
