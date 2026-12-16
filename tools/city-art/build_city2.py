#!/usr/bin/env python3
"""Build Crystal Hollow: a street-grid town around the Town Hall plaza.
Baked ground, sprites, map.json and tileset go to apps/web/public/city."""
import os, sys, json, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pix import MAT, hexramp
import tiles as TL
from townhall import town_hall
from shops import supermarket, smithy, house
import props as P

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "apps", "web", "public", "city")
SPR = os.path.join(OUT, "sprites")
os.makedirs(SPR, exist_ok=True)
W, H = 2048, 1536
YY, XX = np.mgrid[0:H, 0:W]

def C(c): return np.array(c[:3], np.float32)

# ------------------------------------------------------------------ crisp hand-made textures (all aligned to a 32px grid)
GR = hexramp("8ccb62 7cbb56 6aa84c 568f42 3f7338")          # grass
def grass_tex():
    t = np.zeros((H, W, 3), np.float32); t[...] = C(GR[1])
    # tidy tufts on a staggered 32px lattice
    for gy in range(0, H, 32):
        for gx in range(0, W, 32):
            ox = 16 if (gy // 32) % 2 else 0
            x, y = gx + 8 + ox, gy + 20
            if x + 4 >= W: continue
            t[y - 3:y, x] = C(GR[2]); t[y - 4, x] = C(GR[0])
            t[y - 4:y, x + 2] = C(GR[2]); t[y - 5, x + 2] = C(GR[0])
            t[y - 2:y, x + 4] = C(GR[2]); t[y - 3, x + 4] = C(GR[0])
            t[y, x:x + 5] = C(GR[3])
            # small clover dot
            cx, cy = gx + 24 - ox // 2, gy + 8
            if cx + 1 < W:
                t[cy, cx] = C(GR[3]); t[cy, cx + 1] = C(GR[0])
    return t

def lawn_tex():
    """Mown yard lawn: alternating bands with a crisp edge."""
    t = np.zeros((H, W, 3), np.float32)
    band = ((YY // 16) % 2 == 0)
    t[...] = C(GR[1]); t[band] = C(hexramp("86c45e 76b552 64a248 508a3e 3b6e34")[1])
    return t

def stone_tiles(base, sw, sh, stagger=True, hi_line=True):
    """Regular rectangular paving: crisp joints, lit top edge, shaded bottom edge."""
    r = base
    t = np.zeros((H, W, 3), np.float32); t[...] = C(r[1])
    row = YY // sh
    off = np.where(stagger & (row % 2 == 1), sw // 2, 0)
    ly = YY % sh; lx = (XX + off) % sw
    # slight per-stone tone variation, deterministic checker of three tones
    col = ((XX + off) // sw + row * 2) % 5
    t[col == 0] = C(r[0]) * 0.5 + C(r[1]) * 0.5
    t[col == 3] = C(r[1]) * 0.7 + C(r[2]) * 0.3
    if hi_line: t[(ly == 1) & (lx > 0)] = C(r[0])
    t[(ly == sh - 1)] = C(r[2])
    t[(lx == sw - 1)] = C(r[2])
    t[(ly == 0)] = C(r[3])          # horizontal joint
    t[(lx == 0)] = C(r[3])          # vertical joint
    return t

ROAD = hexramp("bdb39f a99e8a 968a78 7b7060 554c40")       # grey-sand setts
SIDE = hexramp("e6dcc4 d8ccb0 c2b494 a3937a 6e604c")       # warm flagstones
PLAZ = hexramp("efe3c6 e2d3b0 ccbb96 b09c78 75644a")
CURB = hexramp("f0e8d6 dcd2bc bfb49c 9a8e78 5e5548")

ground = grass_tex()
lawn = lawn_tex()

# ------------------------------------------------------------------ layout (32px grid, deliberate)
# Plaza: only around the Town Hall
PL = (768, 560, 1280, 1056)
# Streets: (x0, y0, x1, y1) roadway rects
ROADS = {
    "market": (0, 576, W, 640),        # Market Street, east-west in front of the shops
    "south": (0, 1088, W, 1152),       # South Street, east-west below the plaza
    "hearth": (0, 1376, W, 1424),      # Hearth Lane, residential
    "west": (704, 384, 768, 1456),     # West Street, north-south
    "east": (1280, 0, 1344, 1456),     # East Street, north-south, leads to the Mine
    "lane_w": (352, 640, 400, 1088),   # residential lanes
    "lane_e": (1648, 640, 1696, 1088),
}
SIDEWALK = 16
def rectmask(x0, y0, x1, y1): return (XX >= x0) & (XX < x1) & (YY >= y0) & (YY < y1)

plaza = rectmask(*PL)
road = np.zeros((H, W), bool)
for k, r in ROADS.items(): road |= rectmask(*r)
road &= ~plaza
walk = ndimage.binary_dilation(road, structure=np.ones((2 * SIDEWALK + 1, 2 * SIDEWALK + 1), bool)) & ~road & ~plaza
# sidewalks only along streets; the plaza has its own curb
walk_ring_plaza = ndimage.binary_dilation(plaza, structure=np.ones((2 * SIDEWALK + 1, 2 * SIDEWALK + 1), bool)) & ~plaza
walk = walk & ~walk_ring_plaza | (walk_ring_plaza & ~road & walk)
# door paths: stone walk from each door to the sidewalk in front
PATHS = []
for (x, y) in ((176, 544), (528, 544), (1520, 544), (1856, 544), (176, 1056), (544, 1056), (1504, 1056), (1856, 1056),
              (176, 1344), (544, 1344), (864, 1344), (1184, 1344), (1504, 1344), (1856, 1344)):
    PATHS.append((x - 12, y, x + 12, y + 40))
PATHS += [(528 - 14, 544, 528 + 14, 584), (1504 - 50, 544, 1504 - 8, 584)]
path = np.zeros((H, W), bool)
for p in PATHS: path |= rectmask(*p)
path &= ~road

# yards: lawn rectangles (x0, y0, x1, y1)
YARDS = []
HOUSES = []
# north row, facing Market Street: houses north of the street, west and east blocks
for (style, x, nm) in (("timber", 176, "Willow House"), ("stone", 528, "Rosewood Cottage"),
                       ("plank", 1520, "Harbor Lodge"), ("timber", 1856, "Sunfield Lodge")):
    HOUSES.append((style, x, 544, nm))
# middle band, facing South Street: houses between Market Street and South Street
for (style, x, nm) in (("stone", 176, "Fern Cottage"), ("plank", 544, "Amberleaf House"),
                       ("timber", 1504, "Lantern Cottage"), ("stone", 1856, "Copperbell House")):
    HOUSES.append((style, x, 1056, nm))
# south row, facing Hearth Lane
for (style, x, nm) in (("plank", 176, "Tidewater Home"), ("timber", 544, "Brookside House"), ("stone", 864, "Meadow Cottage"),
                       ("plank", 1184, "Orchard House"), ("timber", 1504, "Goldleaf House"), ("stone", 1856, "Hilltop Lodge")):
    HOUSES.append((style, x, 1344, nm))



# ------------------------------------------------------------------ paint ground
road_t = stone_tiles(ROAD, 16, 8)
side_t = stone_tiles(SIDE, 32, 32, stagger=False)
plaza_t = stone_tiles(PLAZ, 32, 16)
ground = np.where(walk[..., None], side_t, ground)
ground = np.where(path[..., None], side_t, ground)
pedge = path & ~ndimage.binary_erosion(path, iterations=1)
ground[pedge] = C(SIDE[3])
ground = np.where(road[..., None], road_t, ground)
ground = np.where(plaza[..., None], plaza_t, ground)

# plaza inner border: a teal inlay band two tiles in, with gold corner studs
teal = C(MAT["teal"][1]); teald = C(MAT["teal"][3]); goldc = C(MAT["gold"][1])
inset = 40
band = plaza & ~rectmask(PL[0] + 6, PL[1] + 6, PL[2] - 6, PL[3] - 6)
ground[band] = C(CURB[1])
ring = rectmask(PL[0] + inset, PL[1] + inset, PL[2] - inset, PL[3] - inset) & ~rectmask(PL[0] + inset + 6, PL[1] + inset + 6, PL[2] - inset - 6, PL[3] - inset - 6)
# keep the north edge of the inlay hidden behind the town hall front
ground[ring] = teal
ringedge = rectmask(PL[0] + inset, PL[1] + inset, PL[2] - inset, PL[3] - inset) & ~rectmask(PL[0] + inset + 1, PL[1] + inset + 1, PL[2] - inset - 1, PL[3] - inset - 1)
ground[ringedge] = teald

MON = (1024, 864)
def ell(cx, cy, rx, ry): return ((XX + 0.5 - cx) / rx) ** 2 + ((YY + 0.5 - cy) / ry) ** 2
e = ell(MON[0], MON[1], 150, 104)
court = plaza & (e < 1.0)
ground[court] = C(hexramp("f6efdc ece2c8 d8ccae bcae8e 7a6c52")[1])
# court paving: concentric rings of joints
rr = np.sqrt(e)
for k in (0.35, 0.68):
    ground[court & (np.abs(rr - k) < 0.012)] = C(hexramp("f6efdc ece2c8 d8ccae bcae8e 7a6c52")[3])
ringm = plaza & (e >= 1.0) & (e < 1.1)
ang = np.arctan2((YY - MON[1]) / 104, (XX - MON[0]) / 150)
seg = ((ang + math.pi) / (2 * math.pi) * 48).astype(int)
ground[ringm] = np.where(((seg % 2) == 0)[ringm][:, None], teal, teald * 0.35 + teal * 0.65)
ground[plaza & (((e >= 1.0) & (e < 1.012)) | ((e >= 1.088) & (e < 1.1)))] = teald
ground[plaza & (np.abs(e - 1.05) < 0.014) & (seg % 4 == 0)] = goldc

# curbs: plaza and streets. Curb band 5px, lit on the north/west faces, shaded on south/east.
def curb_of(mask, width=5):
    return ndimage.binary_dilation(mask, iterations=width) & ~mask
pcurb = curb_of(plaza, 6) & ~road
scurb = curb_of(road | plaza, 4) & ~walk & ~plaza & ~road
# curb colouring by side: compare with mask shifted
def shade_curb(band_mask, inner):
    up = np.zeros_like(inner); up[:-1] = inner[1:]       # inner is below -> this pixel is the north curb
    left = np.zeros_like(inner); left[:, :-1] = inner[:, 1:]
    lit = band_mask & (up | left)
    col = np.zeros((H, W, 3), np.float32); col[...] = C(CURB[2])
    col[lit] = C(CURB[0])
    # joints every 16px
    joint = band_mask & (((XX % 16) == 0) | ((YY % 16) == 0))
    col[joint] = C(CURB[3])
    return col
cc = shade_curb(pcurb, plaza)
ground[pcurb] = cc[pcurb]
cs = shade_curb(scurb, road | plaza)
ground[scurb] = cs[scurb]
# thin dark line outside curbs
pline = ndimage.binary_dilation(pcurb | plaza, iterations=1) & ~(pcurb | plaza) & ~road
ground[pline] = C(CURB[4]) * 0.8 + ground[pline] * 0.2
sline = ndimage.binary_dilation(scurb | road | plaza | walk, iterations=1) & ~(scurb | road | plaza | walk)
ground[sline] = C(GR[3])
# sidewalk edge line against road
swedge = walk & ndimage.binary_dilation(road, iterations=1)
ground[swedge] = C(SIDE[3])
img = ground.copy()

# ------------------------------------------------------------------ objects
sprites = {}; objects = []; colliders = []; interact = []; lights = []; smoke = []; water = []
def sprite(name, fn):
    if name not in sprites:
        c, meta = fn()
        im = c.image(); im.save(os.path.join(SPR, name + ".png"))
        sprites[name] = dict(w=im.width, h=im.height, ax=meta["anchor"][0], ay=meta["anchor"][1], meta=meta)
    return sprites[name]
shadow_jobs = []
def place(name, fn, x, y, solid=True, door=None, sort=None, lights_on=True):
    s = sprite(name, fn); m = s["meta"]
    objects.append(dict(s=name, x=int(x), y=int(y), sort=int(y if sort is None else sort)))
    if solid:
        for (dx, dy, w, h) in m.get("solid", []):
            colliders.append([x + dx, y + dy, w, h])
    if door and m.get("door"):
        dx, dy, w, h = m["door"]
        d = dict(x=x + dx, y=y + dy, w=w, h=h); d.update(door); interact.append(d)
    if lights_on:
        for (lx, ly, r, kind) in m.get("lights", []):
            if kind == "smoke": smoke.append([x + lx, y + ly])
            else: lights.append([round(x + lx), round(y + ly), r, kind])
    if m.get("water"):
        wx, wy, ww, wh = m["water"]; water.append([x - s["ax"] + wx, y - s["ay"] + wy, ww, wh])
    shadow_jobs.append((name, x, y))
    return s

# --- north side of Market Street: Supermarket, Town Hall, Tool Shop
place("supermarket", supermarket, 528, 544, door=dict(id="supermarket", prompt="Enter Supermarket", kind="shop"))
place("town_hall", town_hall, 1024, 560, door=dict(id="townhall", prompt="Enter Town Hall", kind="townhall"))
place("tool_shop", smithy, 1504, 544, door=dict(id="toolshop", prompt="Enter Tool Shop", kind="smithy"))
for i, (style, x, y, nm) in enumerate(HOUSES):
    place("house_%s_%d" % (style, i % 3), (lambda st=style, sd=i % 3: house(st, sd)), x, y,
          door=dict(id="house%d" % i, prompt="Knock on the door", kind="house", title=nm))

# --- plaza furniture
place("monument", P.monument, MON[0], MON[1])
interact.append(dict(id="monument", kind="monument", prompt="Inspect the Heartstone", x=MON[0] - 110, y=MON[1] + 40, w=220, h=40))
place("quest_board", P.quest_board, 872, 672, door=dict(id="taskboard", prompt="Read the Task Board", kind="board"))
# flower planters around the Town Hall
for (x, y, fl) in ((848, 604, ("blossom", "white", "gold")), (1200, 604, ("gold", "white", "blossom")),
                   (812, 760, ("red", "white", "gold")), (1236, 760, ("red", "white", "gold")),
                   (812, 960, ("blossom", "gold", "white")), (1236, 960, ("blossom", "gold", "white")),
                   (912, 1022, ("gold", "blossom", "white")), (1136, 1022, ("gold", "blossom", "white"))):
    place("planter_%d" % len(fl) + "_" + fl[0], (lambda f=fl: P.planter(64, f)), x, y)
for (x, y) in ((880, 1000), (1168, 1000), (836, 860), (1212, 860)):
    place("bench", P.bench, x, y)

# --- market stalls on the sidewalk in front of the shops
place("stall_fruit", lambda: P.market_stall("fruit"), 440, 672)
interact.append(dict(id="stall_fruit", kind="shop", prompt="Browse the fruit stall", x=400, y=672, w=80, h=24))
for (k, x, y) in (("apples", 384, 676), ("cabbage", 496, 678)):
    place("crate_" + k, (lambda kk=k: P.crate(kk)), x, y)
place("stall_fish", lambda: P.market_stall("fish"), 1600, 672)
interact.append(dict(id="stall_fish", kind="shop", prompt="Browse the fish stall", x=1560, y=672, w=80, h=24))
for (k, x, y) in (("fish", 1656, 676), ("carrots", 1544, 678)):
    place("crate_" + k, (lambda kk=k: P.crate(kk)), x, y)
for (k, x, y) in (("apples", 336, 566), ("carrots", 356, 570)):
    place("crate_" + k, (lambda kk=k: P.crate(kk)), x, y)
for (x, y) in ((1656, 566), (1674, 570)):
    place("barrel", P.barrel, x, y)

# --- lamps: plaza corners and regular spacing along streets
lamp_pts = [(792, 640), (1256, 640), (792, 1032), (1256, 1032)]
for x in (96, 288, 480, 640, 1408, 1600, 1792, 1984):
    lamp_pts += [(x, 570), (x, 1082)]
for x in (288, 672, 1376, 1760):
    lamp_pts += [(x, 1370)]
for y in (200, 360, 800, 960, 1264):
    lamp_pts += [(698, y), (1350, y)]
for y in (800, 960):
    lamp_pts += [(346, y), (1702, y)]
for (x, y) in lamp_pts:
    place("lamp", P.lamp, x, y)

# --- exits
place("mine_arch", P.mine_arch, 1312, 150)
interact.append(dict(id="exit_mine", kind="exit", prompt="Travel to the Crystal Mine", title="Crystal Mine", x=1284, y=140, w=56, h=50))
place("sign_mine", lambda: P.signpost([("MINE", "up")]), 1368, 520, sort=520)
GX = 50    # gate at the street mouth, west of the corner houses; mid-screen height keeps it clear of the HUD
# Dock gate on the west end of Market Street, Farm gate on the east end
for y in (576, 668):
    place("gate_pillar", P.gate_pillar, GX, y)
place("sign_dock", lambda: P.signpost([("FISHING DOCK", "left")]), 296, 724, sort=724)
interact.append(dict(id="exit_dock", kind="exit", prompt="Travel to the Fishing Dock", title="Fishing Dock", x=GX - 40, y=592, w=80, h=64))
for y in (576, 668):
    place("gate_pillar", P.gate_pillar, W - GX, y)
place("sign_farm", lambda: P.signpost([("FARM", "right")]), W - 296, 724, sort=724)
interact.append(dict(id="exit_farm", kind="exit", prompt="Travel to the Farm", title="Sunfield Farm", x=W - GX - 40, y=592, w=80, h=64))
place("sign_plaza", lambda: P.signpost([("MINE", "up"), ("DOCK", "left"), ("FARM", "right")]), 1024, 1046)
place("well", P.well, 1024, 1312)

# --- yards: hedges and fences around each house lot
def fence_row(x0, x1, y, gap=None):
    x = x0
    while x + 64 <= x1 + 1:
        if not (gap and gap[0] < x + 32 < gap[1]):
            place("fence_h", P.fence_h, x + 32, y)
        x += 64
# north row lots (in the strip above Market Street): handled by hedges at lot sides
for (style, x, y, nm) in HOUSES:
    s = sprites["house_%s_%d" % (style, HOUSES.index((style, x, y, nm)) % 3)]
    hw = s["meta"]["solid"][0][2] // 2
    if y == 544 and x != 1024:
        pass

# yard fences: white picket in front of each house, either side of the door path
for (style, hx, hy, nm) in HOUSES:
    sp = sprites["house_%s_%d" % (style, HOUSES.index((style, hx, hy, nm)) % 3)]
    hw = sp["meta"]["solid"][0][2] // 2
    fy = hy + 30
    for (x0, x1) in ((hx - hw + 4, hx - 20), (hx + 20, hx + hw - 4)):
        n = int((x1 - x0) // 64)
        if n < 1: continue
        start = x0 + ((x1 - x0) - n * 64) / 2
        for i in range(n):
            place("fence_h", P.fence_h, round(start + i * 64 + 32), fy)

# ------------------------------------------------------------------ trees: ordered rows in the border forest
tree_kinds = {"oak": ("tree_oak_1", lambda: P.tree("oak", 1)), "oak2": ("tree_oak_2", lambda: P.tree("oak", 5)),
              "warm": ("tree_warm", lambda: P.tree("warm", 2)), "blossom": ("tree_blossom", lambda: P.tree("blossom", 3)),
              "pine": ("pine_1", lambda: P.tree("pine", 4)), "pine2": ("pine_2", lambda: P.tree("pine", 8))}
def tree(kind, x, y):
    n, f = tree_kinds[kind]; place(n, f, x, y)
cycle = ["oak", "pine", "blossom", "oak2", "pine2", "warm"]
for row, y in enumerate((72, 168, 264, 360)):
    for i, x in enumerate(range(40 + (row % 2) * 44, W, 88)):
        if 1232 < x < 1392 and y > 60: continue       # mine road corridor
        tree(cycle[(i + row) % len(cycle)], x, y)
for y in range(440, 1500, 88):
    if 840 < y < 1000: continue
    if 520 < y < 700: continue                          # Market Street mouths (Dock west, Farm east)
    tree(cycle[(y // 88) % 6], 36, y); tree(cycle[(y // 88 + 3) % 6], W - 36, y)
for i, x in enumerate(range(40, W, 88)):
    tree(cycle[(i + 1) % 6], x, 1500)
# street trees in yards: one per gap between houses, placed deliberately
for (x, y, k) in ((352, 520, "blossom"), (736 - 24, 520, "oak"), (1336, 520, "blossom"), (1696, 520, "oak2"),
                  (352, 1032, "oak2"), (720, 1032, "blossom"), (1336, 1032, "oak"), (1696, 1032, "blossom"),
                  (352, 1320, "blossom"), (704, 1320, "oak"), (1024, 1320, "oak2"), (1344, 1320, "blossom"), (1696, 1320, "oak")):
    tree(k, x, y)

# ------------------------------------------------------------------ baked shadows (crisp, offset down-right)
# flower beds on the lawns flanking the Town Hall
def bed(x0, y0, x1, y1, seed, flowers):
    img[y0:y1, x0:x1] = C(MAT["soil"][2])
    img[y0:y0 + 2, x0:x1] = C(CURB[0]); img[y1 - 2:y1, x0:x1] = C(CURB[2])
    img[y0:y1, x0:x0 + 2] = C(CURB[0]); img[y0:y1, x1 - 2:x1] = C(CURB[2])
    img[y0 + 2:y0 + 4, x0 + 2:x1 - 2] = C(MAT["soil"][3])
    k = 0
    for yy in range(y0 + 10, y1 - 5, 11):
        for xx in range(x0 + 8 + (5 if (k % 2) else 0), x1 - 6, 11):
            m = flowers[(xx // 11 + yy // 11) % len(flowers)]
            img[yy + 2, xx - 2] = C(MAT["leaf"][2]); img[yy + 2, xx + 2] = C(MAT["leaf"][3]); img[yy + 3, xx] = C(MAT["leaf"][3])
            for dx, dy in ((0, 0), (-1, -1), (1, -1), (0, -2), (-1, 0), (1, 0), (0, 1)):
                img[yy + dy, xx + dx] = C(m[1])
            img[yy - 1, xx] = C(m[0]); img[yy, xx] = C(m[3])
        k += 1
BL = [MAT["blossom"], MAT["gold"], MAT["white"]]
RD = [MAT["cloth_red"], MAT["white"], MAT["gold"]]
for (x0, x1) in ((776, 808), (1240, 1272)):
    bed(x0, 452, x1, 548, 1, BL)
bed(832, 384, 952, 432, 2, RD)
bed(1096, 384, 1216, 432, 3, RD)
# hedges behind the beds, along the back of the Town Hall lawn
for x in range(784, 1264, 64):
    if 960 < x < 1088: continue

shadow = np.zeros((H, W), np.float32)
def sh_poly(pts, k):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
    shadow[...] = np.maximum(shadow, np.asarray(m, np.float32) / 255 * k)
def sh_ell(cx, cy, rx, ry, k):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    shadow[...] = np.maximum(shadow, np.asarray(m, np.float32) / 255 * k)
for (name, x, y) in shadow_jobs:
    s = sprites[name]; m = s["meta"]
    if name in ("town_hall", "supermarket", "tool_shop") or name.startswith("house"):
        dx, dy, w, h = m["solid"][0]
        L, Rr = x + dx, x + dx + w
        sh_poly([(L + 4, y), (Rr, y), (Rr + 20, y + 12), (L + 24, y + 12)], 0.30)
        sh_poly([(Rr, y - 60), (Rr + 20, y - 48), (Rr + 20, y + 12), (Rr, y)], 0.26)
    elif name == "monument":
        sh_ell(x + 12, y + 8, 92, 46, 0.2)
    elif name == "mine_arch":
        for px in (-51, 41): sh_ell(x + px + 8, y - 1, 14, 5, 0.28)
    elif m.get("shadow"):
        sx, sy, rx, ry = m["shadow"]
        sh_ell(x + sx, y + sy, rx, ry, 0.28)
tint = np.array([0.62, 0.66, 0.86], np.float32)
img = img * (1 - shadow[..., None] * (1 - tint))

# ------------------------------------------------------------------ yards: lawns and flower borders baked after shadows? keep before save
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB").save(os.path.join(OUT, "ground.png"), optimize=True)
TL.tileset_png(os.path.join(OUT, "tileset.png"), dict(grass=TL.grass_texture(11)))

colliders += [[0, -40, W, 40], [0, H, W, 40], [-40, 0, 40, H], [W, 0, 40, H]]
colliders += [[0, 0, 1280, 64], [1344, 0, W - 1344, 64], [0, 64, 24, H], [W - 24, 64, 24, H], [0, H - 48, W, 48]]
zones = [dict(name="Town Hall Plaza", x=PL[0], y=PL[1], w=PL[2] - PL[0], h=PL[3] - PL[1]),
         dict(name="Mine Road", x=1280, y=0, w=64, h=560),
         dict(name="Market Street", x=0, y=544, w=W, h=120),
         dict(name="South Street", x=0, y=1060, w=W, h=120),
         dict(name="Hearth Lane", x=0, y=1180, w=W, h=360)]
npcs = [
    dict(name="Ada", sheet="npc_1", route=[[840, 700], [840, 1000], [960, 1000]], idle=2),
    dict(name="Kofi", sheet="npc_2", route=[[1200, 700], [1200, 990], [1100, 1040], [1210, 900]]),
    dict(name="Mira", sheet="npc_3", route=[[560, 660], [440, 664], [600, 656]], idle=2.5),
    dict(name="Tunde", sheet="npc_4", route=[[1024, 1064], [1024, 1120], [700, 1120], [1360, 1120], [1024, 1120]]),
    dict(name="Zara", sheet="npc_5", route=[[872, 700]], idle=99),
    dict(name="Bryn", sheet="npc_6", route=[[1500, 660], [1620, 664], [1440, 656]], idle=3),
    dict(name="Lumi", sheet="npc_2", route=[[1256, 660], [1312, 660], [1312, 1060], [1256, 1060]]),
    dict(name="Obi", sheet="npc_1", route=[[300, 1072], [640, 1072], [300, 1080]], idle=1.5),
]
spr_out = {k: dict(w=v["w"], h=v["h"], ax=v["ax"], ay=v["ay"]) for k, v in sprites.items()}
objects.sort(key=lambda o: o["sort"])
data = dict(width=W, height=H, city="Crystal Hollow", spawn=[1024, 700], sprites=spr_out, objects=objects,
            colliders=[[round(v) for v in c] for c in colliders], interact=interact, lights=lights, smoke=smoke, water=water, zones=zones, npcs=npcs)
json.dump(data, open(os.path.join(OUT, "map.json"), "w"), separators=(",", ":"))
print("objects", len(objects), "sprites", len(sprites), "lights", len(lights), "colliders", len(colliders))
