#!/usr/bin/env python3
"""Build the Crystal Hollow city: baked ground, sprites, map.json and tileset for apps/web/public/city."""
import os, sys, json, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pix import MAT
import tiles as TL
from townhall import town_hall
from shops import supermarket, smithy, house
import props as P

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "apps", "web", "public", "city")
SPR = os.path.join(OUT, "sprites")
os.makedirs(SPR, exist_ok=True)
W, H = 2048, 1536
R = random.Random(7)

# ------------------------------------------------------------------ helpers
def tiled(tex):
    reps = (math.ceil(H / tex.shape[0]), math.ceil(W / tex.shape[1]), 1)
    return np.tile(tex, reps)[:H, :W].astype(np.float32)

def lowfreq(seed, cell):
    rng = np.random.default_rng(seed)
    g = rng.random((H // cell + 3, W // cell + 3)).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize(((W // cell + 3) * cell, (H // cell + 3) * cell), Image.BICUBIC)
    return np.asarray(im, np.float32)[:H, :W] / 255.0

BAYER = np.tile(TL.BAYER, (H // 4, W // 4))
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)

def seg_dist(ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    t = np.clip(((XX - ax) * dx + (YY - ay) * dy) / max(L2, 1e-6), 0, 1)
    return np.hypot(XX - (ax + t * dx), YY - (ay + t * dy))

def rrect(x0, y0, x1, y1, r):
    cx = np.clip(XX, x0 + r, x1 - r); cy = np.clip(YY, y0 + r, y1 - r)
    return np.hypot(XX - cx, YY - cy) <= r

def ell(cx, cy, rx, ry):
    return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2

wob = (lowfreq(3, 24) - 0.5) * 7 + (lowfreq(4, 8) - 0.5) * 3

# ------------------------------------------------------------------ ground layers
grassA = tiled(TL.grass_texture(11)); grassB = tiled(TL.grass_texture(12))
mix = lowfreq(5, 96) + (BAYER - 0.5) * 0.12
ground = np.where((mix > 0.5)[..., None], grassA, grassB)
# lighter sunlit meadow patches
sun = lowfreq(6, 160)
ground = ground * np.where(sun[..., None] > 0.62, 1.05, 1.0)

dirt = tiled(TL.dirt_texture(21))
sandc, _, _ = TL.cobble_texture(31, "sand", 11)
whitec, _, _ = TL.cobble_texture(37, "white", 9)
bluec, _, _ = TL.cobble_texture(41, "bluestone", 10)
def soften(t, k):
    t = t.astype(np.float32); return t * (1 - k) + t.reshape(-1, 3).mean(0) * k
sandc = tiled(soften(sandc, 0.38)); whitec = tiled(soften(whitec, 0.3)); bluec = tiled(soften(bluec, 0.25))

MON = (1024, 880)          # monument basin centre
PLAZA = (352, 520, 1696, 1124)

roads = [((0, 912), (380, 912), 32), ((1668, 912), (W, 912), 32), ((1290, 600), (1290, -10), 25),
         ((1024, 1100), (1024, 1390), 30), ((120, 1388), (1930, 1388), 26)]
rd = np.full((H, W), 1e9, np.float32)
for (a, b, hw) in roads:
    rd = np.minimum(rd, seg_dist(a[0], a[1], b[0], b[1]) - hw)
# short door paths for the side houses
for (x, y0, y1) in ((176, 850, 900), (1872, 850, 900)):
    rd = np.minimum(rd, seg_dist(x, y0, x, y1) - 14)
road = rd + wob * 0.6 < 0
plaza = rrect(*PLAZA, 72)
plaza_in = ndimage.binary_erosion(plaza, iterations=5)
curb = plaza & ~plaza_in

ground = np.where(road[..., None], dirt, ground)
# road rims: darker soil fringe and grass blades poking in
rim = road & ~ndimage.binary_erosion(road, iterations=2)
ground = np.where(rim[..., None], ground * 0.86, ground)
ground = np.where(plaza_in[..., None], sandc, ground)

# monument ring and the inner white court
e = ell(MON[0], MON[1], 230, 158)
inner = e < 1.0
band = (e >= 1.0) & (e < 1.13)
ground = np.where((inner & plaza_in)[..., None], whitec, ground)
teal = np.array(MAT["teal"][1][:3], np.float32); teald = np.array(MAT["teal"][3][:3], np.float32)
gold = np.array(MAT["gold"][1][:3], np.float32)
ang = np.arctan2((YY - MON[1]) / 158, (XX - MON[0]) / 230)
seg = ((ang + math.pi) / (2 * math.pi) * 64).astype(int)
bandcol = np.where(((seg % 2) == 0)[..., None], teal, teal * 0.86 + teald * 0.14)
ground = np.where(band[..., None], bandcol, ground)
eb = (e >= 1.0) & (e < 1.018) | (e >= 1.112) & (e < 1.13)
ground = np.where(eb[..., None], teald, ground)
mid = (np.abs(e - 1.065) < 0.012) & (seg % 4 == 0)
ground = np.where(mid[..., None], gold, ground)
# radial spokes of white stone from the ring to the plaza corners
for a in (0.25, 0.75, 1.25, 1.75):
    th = a * math.pi
    ex, ey = MON[0] + math.cos(th) * 900, MON[1] + math.sin(th) * 620
    sp = (seg_dist(MON[0], MON[1], ex, ey) < 15) & plaza_in & (e >= 1.13)
    ground = np.where(sp[..., None], whitec, ground)
# town hall forecourt axis in blue stone
fc = rrect(950, 520, 1098, 724, 10) & ~inner
ground = np.where(fc[..., None], bluec, ground)
fce = fc & ~ndimage.binary_erosion(fc, iterations=2)
ground = np.where(fce[..., None], np.array(MAT["bluestone"][3][:3], np.float32), ground)

# curb: lit top-left, shaded bottom-right
st = MAT["stone"]
dy = ndimage.sobel(plaza.astype(np.float32), 0); dx = ndimage.sobel(plaza.astype(np.float32), 1)
lit = (dx + dy) > 0
curbcol = np.where(lit[..., None], np.array(st[1][:3], np.float32), np.array(st[2][:3], np.float32))
joints = ((XX + YY).astype(int) % 14 == 0)
curbcol = np.where(joints[..., None], np.array(st[3][:3], np.float32), curbcol)
ground = np.where(curb[..., None], curbcol, ground)
outer = ndimage.binary_dilation(plaza, iterations=1) & ~plaza
ground = np.where(outer[..., None], np.array(st[4][:3], np.float32) * 0.9 + ground * 0.1, ground)

# ------------------------------------------------------------------ decor baked into the ground
img = ground.copy()
FLOWERS = [MAT["blossom"][1], MAT["gold"][0], (255, 255, 255, 255), MAT["cloth_red"][1], (176, 150, 255, 255)]
def flower_bed(cx, cy, rx, ry, seed):
    rng = random.Random(seed)
    m = ell(cx, cy, rx, ry) < 1
    soil = np.array(TL.SOIL[3], np.float32)
    img[m] = soil * 0.9 + img[m] * 0.1
    edge = m & ~ndimage.binary_erosion(m, iterations=1)
    img[edge] = np.array(MAT["stone"][2][:3], np.float32)
    for _ in range(int(rx * ry * 0.75)):
        a = rng.random() * 2 * math.pi; rr = math.sqrt(rng.random()) * 0.85
        x = int(cx + math.cos(a) * rx * rr); y = int(cy + math.sin(a) * ry * rr)
        lv = np.array(MAT["leaf"][2][:3], np.float32)
        img[y + 1, x] = lv; img[y + 1, x - 1] = np.array(MAT["leaf"][3][:3], np.float32)
        col = np.array(FLOWERS[rng.randint(0, len(FLOWERS) - 1)][:3], np.float32)
        img[y, x] = col; img[y, x + 1] = col * 0.82
def tufts(n, box, seed):
    rng = random.Random(seed)
    x0, y0, x1, y1 = box
    for _ in range(n):
        x = rng.randint(x0, x1 - 3); y = rng.randint(y0 + 3, y1 - 1)
        if road[y, x] or plaza[y, x]: continue
        g = TL.GRASS
        for k, (ddx, h) in enumerate(((0, 3), (1, 4), (2, 3))):
            for j in range(h):
                img[y - j, x + ddx] = g[0] if j == h - 1 else g[2]
        img[y + 1, x:x + 3] = g[4]
        if rng.random() < 0.25:
            img[y - 4, x + 1] = np.array(FLOWERS[rng.randint(0, 4)][:3], np.float32)
tufts(900, (0, 0, W, H), 9)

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
    objects.append(dict(s=name, x=x, y=y, sort=y if sort is None else sort))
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

# buildings along the north edge of the plaza
place("town_hall", town_hall, 1024, 560, door=dict(id="townhall", prompt="Enter Town Hall", kind="townhall"))
place("supermarket", supermarket, 560, 560, door=dict(id="supermarket", prompt="Enter Supermarket", kind="shop"))
place("tool_shop", smithy, 1488, 560, door=dict(id="toolshop", prompt="Enter Tool Shop", kind="smithy"))
HOUSES = [("timber", 176, 860, "Willow House"), ("plank", 1872, 860, "Harbor Lodge"),
          ("stone", 260, 1350, "Rosewood Cottage"), ("timber", 520, 1350, "Amberleaf House"), ("plank", 800, 1350, "Tidewater Home"),
          ("stone", 1248, 1350, "Lantern Cottage"), ("timber", 1528, 1350, "Copperbell House"), ("plank", 1788, 1350, "Sunfield Lodge")]
for i, (style, x, y, nm) in enumerate(HOUSES):
    place("house_%s_%d" % (style, i % 3), (lambda st=style, sd=i % 3: house(st, sd)), x, y,
          door=dict(id="house%d" % i, prompt="Knock on the door", kind="house", title=nm))

# monument
place("monument", P.monument, MON[0], MON[1])
interact.append(dict(id="monument", kind="monument", prompt="Inspect the Heartstone", x=MON[0] - 110, y=MON[1] + 40, w=220, h=40))

# quest board on the forecourt edge
place("quest_board", P.quest_board, 820, 690, door=dict(id="taskboard", prompt="Read the Task Board", kind="board"))
# market stalls on the plaza wings
place("stall_fruit", lambda: P.market_stall("fruit"), 470, 720)
interact.append(dict(id="stall_fruit", kind="shop", prompt="Browse the fruit stall", x=430, y=720, w=80, h=24))
place("stall_fish", lambda: P.market_stall("fish"), 1580, 720)
interact.append(dict(id="stall_fish", kind="shop", prompt="Browse the fish stall", x=1540, y=720, w=80, h=24))
for (k, x, y) in (("apples", 412, 728), ("cabbage", 528, 730), ("fish", 1636, 728), ("carrots", 1524, 731)):
    place("crate_" + k, (lambda kk=k: P.crate(kk)), x, y)
for (x, y) in ((1650, 574), (1668, 580), (1326, 590)):
    place("barrel", P.barrel, x, y)
for (k, x, y) in (("apples", 392, 578), ("carrots", 412, 584), ("cabbage", 740, 588)):
    place("crate_" + k, (lambda kk=k: P.crate(kk)), x, y)

# lamps: ring around the monument plus the plaza corners and roads
lamp_pts = []
for i in range(8):
    th = (i + 0.5) / 8 * 2 * math.pi
    lamp_pts.append((MON[0] + math.cos(th) * 262, MON[1] + math.sin(th) * 182))
lamp_pts += [(392, 620), (1656, 620), (392, 1080), (1656, 1080), (330, 870), (1718, 870),
             (330, 960), (1718, 960), (980, 1170), (1068, 1170), (600, 1420), (1450, 1420)]
for (x, y) in lamp_pts:
    place("lamp", P.lamp, round(x), round(y))
# benches facing the monument
for (x, y) in ((716, 900), (1332, 900), (880, 1086), (1168, 1086)):
    place("bench", P.bench, x, y)

# exits
place("mine_arch", P.mine_arch, 1290, 150)
interact.append(dict(id="exit_mine", kind="exit", prompt="Travel to the Crystal Mine", title="Crystal Mine", x=1262, y=140, w=56, h=50))
place("sign_mine", lambda: P.signpost([("MINE", "up"), ("PLAZA", "right")]), 1356, 520, sort=520)
for (x, y) in ((60, 868), (60, 968)):
    place("gate_pillar", P.gate_pillar, x, y)
place("sign_dock", lambda: P.signpost([("FISHING DOCK", "left"), ("PLAZA", "right")]), 150, 958)
interact.append(dict(id="exit_dock", kind="exit", prompt="Travel to the Fishing Dock", title="Fishing Dock", x=0, y=878, w=60, h=70))
for (x, y) in ((1988, 868), (1988, 968)):
    place("gate_pillar", P.gate_pillar, x, y)
place("sign_farm", lambda: P.signpost([("FARM", "right"), ("PLAZA", "left")]), 1900, 958)
interact.append(dict(id="exit_farm", kind="exit", prompt="Travel to the Farm", title="Sunfield Farm", x=1988, y=878, w=60, h=70))
place("sign_plaza", lambda: P.signpost([("MINE", "up"), ("DOCK", "left"), ("FARM", "right")]), 1024, 1236)

# gardens, fences, well
place("well", P.well, 170, 1110)
for x in range(380, 1660, 76):
    if 900 < x < 1150: continue
    place("fence_h", P.fence_h, x, 1186)
bush_spots = [(372, 545), (750, 548), (1300, 548), (1676, 548), (372, 1140), (1676, 1140), (930, 1200), (1118, 1200),
              (306, 640), (1742, 640), (350, 1000), (1700, 1000)]
for i, (x, y) in enumerate(bush_spots):
    place("bush_%d" % (i % 3), (lambda sd=i % 3: P.bush(sd + 1)), x, y)
for (cx, cy, rx, ry, sd) in ((612, 1196, 60, 9, 1), (1436, 1196, 60, 9, 2), (300, 1180, 36, 10, 3), (1750, 1180, 36, 10, 4),
                             (170, 1010, 50, 14, 5), (1870, 1010, 50, 14, 6), (1024, 1026, 40, 8, 7)):
    pass

# trees: border forest and shade trees
def ok_tree(x, y, pad=10):
    if road[min(H - 1, max(0, y)), min(W - 1, max(0, x))]: return False
    if plaza[min(H - 1, max(0, y)), min(W - 1, max(0, x))]: return False
    for o in objects:
        s = sprites[o["s"]]
        ox0 = o["x"] - s["ax"]; ox1 = ox0 + s["w"]
        if o["s"].startswith(("tree", "pine")):
            if abs(o["x"] - x) < 46 and abs(o["y"] - y) < 30: return False
        elif ox0 - 24 < x < ox1 + 24 and o["y"] - 40 < y < o["y"] + 26:
            return False
    return True
tree_kinds = [("tree_oak_1", lambda: P.tree("oak", 1)), ("tree_oak_2", lambda: P.tree("oak", 5)), ("tree_warm", lambda: P.tree("warm", 2)),
              ("tree_blossom", lambda: P.tree("blossom", 3)), ("pine_1", lambda: P.tree("pine", 4)), ("pine_2", lambda: P.tree("pine", 8))]
def plant(x, y, kinds=None):
    k = (kinds or tree_kinds)[R.randint(0, len(kinds or tree_kinds) - 1)]
    if ok_tree(x, y): place(k[0], k[1], x, y)
# top band behind the buildings
for row, yy in enumerate((70, 150, 230, 320, 420)):
    for x in range(10 + row * 25, W, 62):
        jx = x + R.randint(-12, 12); jy = yy + R.randint(-14, 14)
        if 1230 < jx < 1350: continue
        if row >= 4 and 360 < jx < 1700: continue
        plant(jx, jy)
# left and right bands
for x0 in (16, 2030):
    for y in range(500, 1500, 54):
        if 840 < y < 990: continue
        plant(x0 + R.randint(-10, 10), y + R.randint(-10, 10))
for y in range(1460, 1560, 60):
    for x in range(10, W, 58):
        plant(x + R.randint(-14, 14), y + R.randint(-8, 8))
# feature trees near the houses and lane
for (x, y, k) in ((100, 640, 3), (300, 1070, 3), (1760, 1070, 3), (1960, 1110, 2), (60, 1250, 0), (1990, 1260, 1),
                  (960, 1300, 3), (1090, 1300, 3), (420, 1460, 2), (1640, 1460, 2), (1750, 700, 0), (300, 520, 1), (1720, 470, 0)):
    if ok_tree(x, y): place(tree_kinds[k][0], tree_kinds[k][1], x, y)
# shade trees on the plaza edges (used for the y-sorting view)
for (x, y, k) in ((396, 1000, 0), (1652, 1000, 1), (700, 1100, 3), (1348, 1100, 3)):
    place(tree_kinds[k][0], tree_kinds[k][1], x, y)

# ------------------------------------------------------------------ baked shadows
shade = np.ones((H, W), np.float32)
def soft_ellipse(cx, cy, rx, ry, k):
    x0, x1 = int(cx - rx - 2), int(cx + rx + 3); y0, y1 = int(cy - ry - 2), int(cy + ry + 3)
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
    if x0 >= x1 or y0 >= y1: return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = ((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2
    a = np.where(d < 0.7, k, np.where(d < 1.0, k * 0.55, 0))
    a = np.where((d >= 0.7) & (d < 1.0) & (TL.BAYER[yy % 4, xx % 4] > 0.5), k, a)
    shade[y0:y1, x0:x1] = np.minimum(shade[y0:y1, x0:x1], 1 - a)
def soft_poly(pts, k):
    from PIL import ImageDraw
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, y0 = max(0, int(min(xs))), max(0, int(min(ys))); x1, y1 = min(W, int(max(xs)) + 1), min(H, int(max(ys)) + 1)
    m = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(m).polygon([(p[0] - x0, p[1] - y0) for p in pts], fill=255)
    a = np.asarray(m, np.float32) / 255 * k
    shade[y0:y1, x0:x1] = np.minimum(shade[y0:y1, x0:x1], 1 - a)
for (name, x, y) in shadow_jobs:
    s = sprites[name]; m = s["meta"]
    if name in ("town_hall", "supermarket", "tool_shop") or name.startswith("house"):
        dx, dy, w, h = m["solid"][0]
        L, Rr = x + dx, x + dx + w
        soft_poly([(L + 6, y), (Rr, y), (Rr + 26, y + 10), (L + 30, y + 10)], 0.34)
        soft_poly([(Rr, y - 70), (Rr + 30, y - 52), (Rr + 30, y + 10), (Rr, y)], 0.30)
    elif m.get("shadow"):
        sx, sy, rx, ry = m["shadow"]
        soft_ellipse(x + sx, y + sy, rx, ry, 0.30)
    elif name == "monument":
        soft_ellipse(x + 10, y + 10, 96, 50, 0.22)
    elif name == "mine_arch":
        for px in (-51, 41): soft_ellipse(x + px + 10, y - 2, 14, 5, 0.3)
tint = np.array([0.80, 0.78, 0.92], np.float32)
shade3 = 1 - (1 - shade[..., None]) * (1 - tint * 0.5) / 0.5 * 0.5
img = img * np.clip(np.where(shade[..., None] < 1, shade[..., None] * tint / tint.max() + (1 - tint / tint.max()) * 0.15, 1), 0, 1)

# flower beds on top of shadows are fine; draw them after
for (cx, cy, rx, ry, sd) in ((176, 1010, 44, 12, 5), (1872, 1010, 44, 12, 6)):
    flower_bed(cx, cy, rx, ry, sd)

Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB").save(os.path.join(OUT, "ground.png"), optimize=True)

# ------------------------------------------------------------------ tileset export (32px seamless tiles)
TL.tileset_png(os.path.join(OUT, "tileset.png"), dict(grass=TL.grass_texture(11), grass2=TL.grass_texture(12), dirt=TL.dirt_texture(21),
               cobble=TL.cobble_texture(31, "sand", 11)[0], court=TL.cobble_texture(37, "white", 9)[0], bluestone=TL.cobble_texture(41, "bluestone", 10)[0]))

# ------------------------------------------------------------------ map bounds and zones
colliders += [[0, -40, W, 40], [0, H, W, 40], [-40, 0, 40, H], [W, 0, 40, H]]
# forest edges: keep players on the town grounds
colliders += [[0, 0, 1262, 60], [1318, 0, W - 1318, 60], [0, 60, 24, 818], [0, 952, 24, H], [W - 24, 60, 24, 818], [W - 24, 952, 24, H], [0, H - 60, W, 60]]
zones = [dict(name="Town Hall Plaza", x=352, y=520, w=1344, h=600), dict(name="Mine Trail", x=1240, y=0, w=110, h=520),
         dict(name="Dockside Road", x=0, y=600, w=352, h=420), dict(name="Farm Road", x=1696, y=600, w=352, h=420),
         dict(name="Hearth Lane", x=0, y=1120, w=W, h=420)]

# NPC routes on the plaza and lanes (feet positions)
npcs = [
    dict(name="Ada", sheet="npc_1", route=[[700, 820], [760, 1010], [900, 1110], [700, 980]]),
    dict(name="Kofi", sheet="npc_2", route=[[1340, 820], [1420, 980], [1250, 1060], [1300, 900]]),
    dict(name="Mira", sheet="npc_3", route=[[560, 600], [470, 760], [640, 640]], idle=2.5),
    dict(name="Tunde", sheet="npc_4", route=[[1024, 1160], [1024, 1300], [700, 1395], [1400, 1395], [1024, 1300]]),
    dict(name="Zara", sheet="npc_5", route=[[860, 735]], idle=99),
    dict(name="Bryn", sheet="npc_6", route=[[1440, 600], [1560, 760], [1400, 700]], idle=3),
    dict(name="Lumi", sheet="npc_2", route=[[1200, 760], [1160, 1060], [880, 1070], [860, 800]]),
    dict(name="Obi", sheet="npc_1", route=[[300, 912], [600, 900], [380, 940]], idle=1.5),
]

spr_out = {k: dict(w=v["w"], h=v["h"], ax=v["ax"], ay=v["ay"]) for k, v in sprites.items()}
objects.sort(key=lambda o: o["sort"])
data = dict(width=W, height=H, city="Crystal Hollow", spawn=[1024, 700], sprites=spr_out, objects=objects,
            colliders=[[round(v) for v in c] for c in colliders], interact=interact, lights=lights, smoke=smoke, water=water, zones=zones, npcs=npcs)
json.dump(data, open(os.path.join(OUT, "map.json"), "w"), separators=(",", ":"))
print("objects", len(objects), "sprites", len(sprites), "lights", len(lights), "colliders", len(colliders))
