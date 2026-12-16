"""Props: trees, lamps, benches, quest board, signposts, monument fountain, exit gates, stall, crates, fences."""
from bparts import *
from townhall import crystal
from shops import awning

def paint_canopy(c, cx, cy, rx, ry, ramp, seed, lobes=8, clump=None):
    """Paint a crown as overlapping lit clumps, back to front, each shaded from the upper left."""
    r = rng(seed)
    clump = clump or max(6, int(rx * 0.36))
    blobs = []
    # back ring, mid ring, front/top highlights
    for ring, (k, sc, dark) in enumerate(((lobes, 0.62, 1), (max(4, lobes - 2), 0.34, 0), (3, 0.0, 0))):
        for i in range(k):
            a = i / k * 2 * math.pi + r.uniform(-0.35, 0.35) + ring
            bx = cx + math.cos(a) * rx * sc; by = cy + math.sin(a) * ry * sc - ring * 2
            rr = clump * r.uniform(0.85, 1.2) * (1.15 if ring == 0 else 1.0)
            blobs.append((by, bx, rr, dark))
    blobs.sort(key=lambda b: (b[3] == 0, b[0]))   # back first, then by y
    filled = {}
    for by, bx, rr, dark in blobs:
        e = ellipse(bx, by, rr, rr * 0.86)
        for (x, y) in e:
            nx = (x + 0.5 - bx) / rr; ny = (y + 0.5 - by) / (rr * 0.86)
            gl = light((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry)
            v = light(nx, ny) * 0.75 + gl * 0.65
            t = 0 if v > 0.62 else 1 if v > -0.05 else 2 if v > -0.6 else 3
            if dark: t = min(3, t + 1)
            if nx * nx + ny * ny > 0.78 and ny > 0.2: t = min(3, t + 1)   # rim shadow under each clump
            filled[(x, y)] = t
    for (x, y), t in filled.items():
        if r.random() < 0.06 and 0 < t < 3: t += 1
        c.put(x, y, ramp[t], ramp, "leaf")
    # little leaf ticks on the lit side
    pts = [p for p, t in filled.items() if t == 0]
    for _ in range(len(pts) // 20):
        x, y = pts[r.randint(0, len(pts) - 1)]
        c.put(x, y + 1, ramp[1], ramp); c.put(x + 1, y + 1, ramp[1], ramp)
    return filled

def tree(kind="oak", seed=1):
    if kind == "pine":
        W, H = 64, 112
        c = Canvas(W, H)
        cx = W // 2
        c.fill(capsule((cx, H - 22), (cx, H - 6), 3.2, 3.6), MAT["bark"], grp="trunk")
        tiers = [(H - 30, 26, 22), (H - 50, 22, 20), (H - 68, 17, 18), (H - 84, 12, 16), (H - 96, 7, 12)]
        for i, (by, hw, hh) in enumerate(tiers):
            sh = poly([(cx - hw, by), (cx, by - hh - 6), (cx + hw, by), (cx + hw * 0.4, by + 3), (cx - hw * 0.4, by + 3)])
            sh = {p: (0 if p[0] + 0.5 < cx - hw * 0.25 else (1 if p[0] + 0.5 < cx + hw * 0.3 else 2)) if p[1] < by - 1 else 3 for p in sh}
            rr = rng(seed + i)
            for (x, y), t in sh.items():
                if rr.random() < 0.08 and t < 3: t += 1
                c.put(x, y, MAT["pine"][t], MAT["pine"], "leaf")
        c.outline()
        return c, dict(anchor=(cx, H - 6), solid=[(-5, -4, 10, 6)], shadow=(6, -2, 24, 8))
    W, H = 112, 116
    c = Canvas(W, H)
    cx = W // 2
    ramp = {"oak": MAT["leaf"], "warm": MAT["leafwarm"], "blossom": MAT["blossom"]}[kind]
    # trunk with roots
    bark = MAT["bark"]
    tr = union(capsule((cx, H - 44), (cx, H - 10), 4.2, 5.2), poly([(cx - 9, H - 6), (cx - 4, H - 18), (cx + 4, H - 18), (cx + 10, H - 6), (cx, H - 9)]))
    c.fill(tr, bark, grp="trunk")
    for y in range(H - 40, H - 10, 5): c.put(cx + 2, y, bark[3], bark); c.put(cx + 2, y + 1, bark[3], bark)
    c.fill(capsule((cx - 1, H - 46), (cx - 14, H - 58), 2.2, 1.6), bark, grp="branch")
    c.fill(capsule((cx + 1, H - 48), (cx + 13, H - 62), 2.2, 1.6), bark, grp="branch")
    sh = paint_canopy(c, cx, 48, 39, 31, ramp, seed)
    if kind == "blossom":
        r = rng(seed + 9)
        for _ in range(60):
            x, y = list(sh)[r.randint(0, len(sh) - 1)]
            c.put(x, y, (255, 255, 255, 255), ramp)
    if kind == "oak":
        r = rng(seed + 3)   # a few fruit for life
        for _ in range(5):
            x, y = list(sh)[r.randint(0, len(sh) - 1)]
            if sh[(x, y)] <= 1:
                c.put(x, y, MAT["cloth_red"][1], ramp); c.put(x + 1, y, MAT["cloth_red"][2], ramp)
    c.outline()
    return c, dict(anchor=(cx, H - 6), solid=[(-8, -6, 16, 8)], shadow=(8, -4, 46, 14))

def bush(seed=1, ramp=None, flowers=True):
    W, H = 40, 30
    c = Canvas(W, H)
    sh = paint_canopy(c, 20, 16, 13, 8, ramp or MAT["leaf"], seed, lobes=5, clump=7)
    if flowers:
        r = rng(seed)
        for _ in range(9):
            x, y = list(sh)[r.randint(0, len(sh) - 1)]
            if sh[(x, y)] <= 1: c.put(x, y, [MAT["blossom"][1], (255, 255, 255, 255), MAT["gold"][0]][r.randint(0, 2)])
    c.outline()
    return c, dict(anchor=(20, H - 3), solid=[(-14, -8, 28, 8)], shadow=(4, -2, 20, 6))

def lamp():
    W, H = 24, 78
    c = Canvas(W, H)
    cx = 12
    iron = MAT["iron"]; g = MAT["gold"]
    beam(c, cx - 5, H - 8, cx + 5, H - 3, iron, grp="base")
    beam(c, cx - 3, H - 12, cx + 3, H - 8, iron, grp="base2")
    for y in range(18, H - 12):
        c.put(cx - 1, y, iron[0], iron, "pole"); c.put(cx, y, iron[1], iron, "pole"); c.put(cx + 1, y, iron[2], iron, "pole")
    for y in (30, 44): c.hline(cx - 2, cx + 3, y, g[1], g)
    # lantern
    c.fill(poly([(cx - 7, 8), (cx + 7, 8), (cx + 4, 3), (cx - 4, 3)]), iron, grp="cap")
    c.put(cx, 1, g[0], g); c.put(cx, 2, g[1], g)
    for y in range(9, 20):
        for x in range(cx - 6, cx + 6):
            edge = x in (cx - 6, cx + 5) or y in (9, 19)
            if edge: c.put(x, y, iron[2], iron, "frame")
            else:
                t = 0 if y < 13 else (1 if y < 17 else 2)
                c.put(x, y, g[t], g, "flame")
    c.vline(cx, 10, 19, iron[2], iron)
    for x, y in ((cx - 2, 13), (cx + 1, 12)): c.put(x, y, MAT["cyan"][1], MAT["cyan"])
    c.fill(rect(cx - 4, 20, cx + 4, 22), iron, grp="bottom")
    c.inner_edges(); c.outline()
    return c, dict(anchor=(cx, H - 3), solid=[(-5, -5, 10, 5)], lights=[(0, 14 - (H - 3), 64, "warm")], shadow=(3, -1, 10, 4))

def bench():
    W, H = 52, 30
    c = Canvas(W, H)
    wd = MAT["wood"]; iron = MAT["iron"]
    for k, y in enumerate((6, 10)):              # back rest slats
        beam(c, 4, y, W - 4, y + 3, wd, grp="back%d" % k)
    for k, y in enumerate((16, 20)):             # seat slats
        beam(c, 2, y, W - 2, y + 4, wd, grp="seat%d" % k)
    for x in (5, W - 8):
        beam(c, x, 4, x + 3, H - 2, iron, grp="leg")
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-24, -10, 48, 10)], shadow=(3, -1, 24, 5))

def quest_board():
    W, H = 96, 96
    c = Canvas(W, H)
    wd = MAT["wood"]; tim = MAT["timber"]; teal = MAT["teal"]; g = MAT["gold"]
    for px in (10, W - 16):
        beam(c, px, 20, px + 6, H - 3, tim, grp="post")
    roof(c, 2, 4, W - 2, 18, teal, inset=6, row=4, shingle=6, ridge=True, seed=101, fascia=MAT["timber"])
    beam(c, 14, 24, W - 14, 72, wd, grp="board")
    for y in range(26, 70):
        for x in range(16, W - 16):
            c.put(x, y, MAT["timber"][1] if (y // 4) % 2 else MAT["timber"][0], MAT["timber"], "boardin")
    # header plank
    beam(c, 18, 26, W - 18, 36, MAT["cloth_teal"], grp="header")
    text(c, W // 2 - text_width("TASKS") // 2, 28, "TASKS", g[0], (8, 40, 40, 255))
    notes = [(20, 40, 16, 14, MAT["parchment"]), (40, 39, 14, 18, MAT["white"]), (58, 41, 18, 13, MAT["parchment"]),
             (22, 56, 18, 12, MAT["white"]), (44, 60, 14, 9, MAT["parchment"]), (62, 56, 14, 13, hexramp("fff2b0 f8de80 d8b850 a88a30 4a3a10"))]
    for i, (x, y, w, h, m) in enumerate(notes):
        beam(c, x, y, x + w, y + h, m, grp="note%d" % i)
        for ly in range(y + 3, y + h - 2, 2): c.hline(x + 2, x + w - 3, ly, m[3], m)
        c.put(x + w // 2, y + 1, MAT["cloth_red"][1], MAT["cloth_red"])
    crystal(c, W // 2, 84, 10, 5)
    c.fill(rect(W // 2 - 6, 84, W // 2 + 6, 88), MAT["stone"], grp="gembase")
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 3), solid=[(-38, -8, 76, 8)], door=(-30, 0, 60, 26), shadow=(4, -2, 40, 6))

def arrow_board(c, x, y, w, label, direction, icon=None):
    wd = MAT["wood"]
    h = 13
    if direction == "right":
        pts = [(x, y), (x + w, y), (x + w + 6, y + h / 2), (x + w, y + h), (x, y + h)]
    elif direction == "left":
        pts = [(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x - 6, y + h / 2)]
    else:
        pts = [(x, y + 3), (x + w / 2, y - 4), (x + w, y + 3), (x + w, y + h), (x, y + h)]
    s = poly(pts)
    for (px, py) in s:
        t = 0 if py == min(q[1] for q in s if q[0] == px) else (2 if py >= y + h - 1 else 1)
        c.put(px, py, wd[t], wd, "arrow%d" % y)
    tw = text_width(label)
    text(c, x + (w - tw) // 2 + (2 if icon else 0), y + 3, label, (255, 244, 214, 255), wd[4])

def signpost(labels):
    """labels: list of (text, direction). Directions: up, left, right."""
    W, H = 84, 40 + 16 * len(labels)
    c = Canvas(W, H)
    cx = W // 2
    beam(c, cx - 3, 6, cx + 3, H - 3, MAT["timber"], grp="post")
    c.fill(poly([(cx - 4, 6), (cx, 1), (cx + 4, 6)]), MAT["timber"], grp="postcap")
    for i, (lab, d) in enumerate(labels):
        w = text_width(lab) + 10
        x = cx - w // 2 + (6 if d == "right" else (-6 if d == "left" else 0))
        arrow_board(c, x, 10 + i * 16, w, lab, d)
    c.fill(ellipse(cx, H - 4, 7, 2.5), MAT["stone"], grp="footing")
    c.inner_edges(); c.outline()
    return c, dict(anchor=(cx, H - 3), solid=[(-5, -4, 10, 5)], shadow=(3, -1, 10, 3))

def monument():
    W, H = 200, 200
    c = Canvas(W, H)
    cx, cy = W // 2, H - 52
    st = MAT["sand"]; wh = MAT["white"]; g = MAT["gold"]; wa = MAT["water"]
    rx, ry = 90, 46
    # basin: outer rim, inner water, front rim face
    outer = ellipse(cx, cy, rx, ry)
    inner = ellipse(cx, cy - 2, rx - 10, ry - 8)
    for p in outer: c.put(p[0], p[1], st[outer[p]], st, "rim")
    for (x, y) in inner:
        nx = (x + 0.5 - cx) / (rx - 10); ny = (y + 0.5 - cy + 2) / (ry - 8)
        d = nx * nx + ny * ny
        t = 1 if d < 0.5 else 2
        if ny < -0.62: t = 3
        rd = math.sqrt(d)
        if abs((rd * 6) % 1 - 0.5) < 0.05 and (x * 7 + y * 3) % 5 < 3: t = 0
        c.put(x, y, wa[t], wa, "water")
    for x in range(cx - rx, cx + rx + 1):          # front face of the rim
        ty = None
        for y in range(cy + ry, cy - 1, -1):
            if (x, y) in outer: ty = y; break
        if ty is None: continue
        for k in range(1, 7):
            t = 1 if k < 3 else 2
            if (x - cx) % 18 == 0: t = 3
            c.put(x, ty + k, st[t], st, "rimface")
    # mosaic dots on the rim
    for i in range(36):
        a = i / 36 * 2 * math.pi
        x = cx + math.cos(a) * (rx - 5); y = cy + math.sin(a) * (ry - 4)
        c.put(int(x), int(y), MAT["teal"][1] if i % 2 else g[1])
    # central plinth and crystal
    def drum(y_top, y_bot, r_, ramp, grp):
        for y in range(y_top, y_bot + 1):
            for x in range(cx - r_, cx + r_ + 1):
                nx = (x + 0.5 - cx) / r_
                c.put(x, y, ramp[tone_t(-0.9 * nx)], ramp, grp)
        top = ellipse(cx, y_top, r_, r_ * 0.32)
        for p in top: c.put(p[0], p[1], ramp[0] if p[1] < y_top else ramp[1], ramp, grp)
        bot = ellipse(cx, y_bot, r_, r_ * 0.32)
        for p in bot:
            if p[1] > y_bot: c.put(p[0], p[1], ramp[2], ramp, grp)
    drum(cy - 2, cy + 6, 32, st, "ped0")
    drum(cy - 14, cy - 3, 22, wh, "ped1")
    drum(cy - 28, cy - 16, 16, wh, "ped2")
    drum(cy - 32, cy - 29, 19, g, "pedcap")
    for i in range(10):
        a = i / 10 * math.pi
        c.put(int(cx - math.cos(a) * 18), int(cy - 9 + math.sin(a) * 4), MAT["teal"][1], MAT["teal"])
    crystal(c, cx, cy - 32, 84, 30)
    # water spouts: little arcs falling into the basin
    for sx in (-1, 1):
        for i in range(10):
            x = cx + sx * (24 + i * 1.6); y = cy - 18 + (i * i) * 0.28
            c.put(int(x), int(y), wa[0], wa); c.put(int(x), int(y) + 1, wa[1], wa)
    c.inner_edges(); c.outline()
    solid = [(-rx + 6, -ry + 10, 2 * rx - 12, 2 * ry - 14), (-rx + 22, -ry + 2, 2 * rx - 44, 8), (-rx + 22, ry - 6, 2 * rx - 44, 10)]
    return c, dict(anchor=(cx, cy), solid=solid, lights=[(0, -70, 120, "crystal")], water=(cx - rx + 10, cy - ry + 6, 2 * rx - 20, 2 * ry - 18), shadow=None)

def mine_arch():
    W, H = 132, 116
    c = Canvas(W, H)
    tim = MAT["timber"]; wd = MAT["wood"]; g = MAT["gold"]
    for px in (10, W - 20):
        beam(c, px, 26, px + 10, H - 3, tim, grp="post%d" % px)
        c.fill(ellipse(px + 5, H - 4, 9, 3), MAT["stone"], grp="footing%d" % px)
        brace(c, (px + (10 if px < 50 else 0), 44), (px + (26 if px < 50 else -16), 30), tim)
    beam(c, 2, 20, W - 2, 32, tim, grp="lintel")
    sign_board(c, W // 2 - 30, 2, 60, 22, "MINE", board=wd, trim=MAT["iron"], txt=(255, 244, 214, 255))
    for x in (W // 2 - 26, W // 2 + 25): c.vline(x, 18, 22, MAT["iron"][1])
    lights = []
    for lx in (30, W - 31):
        c.vline(lx, 32, 38, MAT["iron"][2])
        lights.append(lantern_wall(c, lx - 1, 42))
    crystal(c, W // 2, 2, 0.1, 0.1)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 3), solid=[(-56, -6, 20, 7), (36, -6, 20, 7)], lights=[(x - W // 2, y - (H - 3), 46, "warm") for x, y in lights], shadow=None)

def gate_pillar(label=None):
    W, H = 40, 92
    c = Canvas(W, H)
    cx = W // 2
    wall_stone(c, cx - 10, 26, cx + 10, H - 6, MAT["sand"], bh=6, bw=(6, 11), seed=W + H, grp="pillar")
    beam(c, cx - 13, H - 8, cx + 13, H - 3, MAT["stone"], grp="pbase")
    beam(c, cx - 13, 20, cx + 13, 27, MAT["white"], grp="pcap")
    crystal(c, cx, 20, 18, 8)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(cx, H - 3), solid=[(-12, -8, 24, 8)], lights=[(0, 10 - (H - 3), 52, "crystal")], shadow=(4, -2, 14, 4))

def market_stall(kind="fruit"):
    W, H = 88, 80
    c = Canvas(W, H)
    tim = MAT["timber"]
    for px in (8, W - 12):
        beam(c, px, 18, px + 4, H - 4, tim, grp="spost")
    awning(c, 4, W - 4, 10, 12, MAT["cloth_red"] if kind == "fruit" else MAT["cloth_teal"], MAT["cream"])
    c.fill(poly([(4, 10), (W // 2, 2), (W - 4, 10)]), MAT["cloth_red"] if kind == "fruit" else MAT["cloth_teal"], grp="peak")
    beam(c, 6, H - 30, W - 6, H - 22, MAT["wood"], grp="counter")
    wall_planks(c, 8, H - 22, W - 8, H - 4, MAT["wood"], ph=4, seed=W, grp="cfront")
    r = rng(5 if kind == "fruit" else 9)
    cols = [MAT["cloth_red"], MAT["gold"], MAT["leaf"], hexramp("ffc070 f08a30 c86418 904008 401a04")] if kind == "fruit" else [MAT["glass"], MAT["water"], MAT["stone"]]
    for bx in range(10, W - 16, 17):
        beam(c, bx, H - 36, bx + 15, H - 30, MAT["wood"], grp="box%d" % bx)
        m = cols[r.randint(0, len(cols) - 1)]
        for k in range(14):
            x = bx + 1 + r.randint(0, 12); y = H - 38 - r.randint(0, 3)
            c.put(x, y, m[r.randint(0, 2)], m)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 3), solid=[(-40, -12, 80, 12)], shadow=(4, -2, 40, 6))

def crate(kind="apples"):
    W, H = 24, 24
    c = Canvas(W, H)
    wall_planks(c, 2, 8, W - 2, H - 2, MAT["wood"], ph=4, seed=W + len(kind), grp="crate")
    beam(c, 2, 6, W - 2, 9, MAT["wood"], grp="rim")
    m = {"apples": MAT["cloth_red"], "cabbage": MAT["leaf"], "carrots": hexramp("ffc070 f08a30 c86418 904008 401a04"), "fish": MAT["glass"]}[kind]
    r = rng(len(kind))
    for k in range(26):
        x = 3 + r.randint(0, W - 7); y = 3 + r.randint(0, 4)
        c.put(x, y, m[r.randint(0, 2)], m); c.put(x + 1, y, m[1], m)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-10, -8, 20, 8)], shadow=(2, -1, 10, 3))

def barrel():
    W, H = 20, 26
    c = Canvas(W, H)
    s = union(ellipse(10, 13, 8, 10), rect(2, 6, 18, 22))
    s = {p: tone_t(light((p[0] + 0.5 - 10) / 8, 0)) for p in s}
    c.fill(s, MAT["wood"], grp="barrel")
    for y in (7, 19): c.hline(2, 18, y, MAT["iron"][2], MAT["iron"])
    c.fill(ellipse(10, 5, 7, 2.5), MAT["wood"], grp="lid", tone=0)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(10, H - 3), solid=[(-8, -6, 16, 6)], shadow=(2, -1, 8, 3))

def fence_h(length=64):
    W, H = length + 4, 26
    c = Canvas(W, H)
    wd = MAT["white"]
    for y in (10, 17): beam(c, 0, y, W, y + 3, wd, grp="rail%d" % y)
    for x in range(2, W - 2, 8):
        beam(c, x, 4, x + 4, H - 2, wd, grp="picket%d" % x)
        c.put(x + 1, 3, wd[0], wd); c.put(x + 2, 3, wd[0], wd)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-W // 2, -6, W, 6)], shadow=(2, -1, W // 2, 3))

def fence_v(length=64):
    W, H = 8, length + 22
    c = Canvas(W, H)
    wd = MAT["white"]
    beam(c, 2, 4, 6, H - 2, wd, grp="vrail")
    for y in range(6, H - 4, 16):
        beam(c, 1, y, 7, y + 6, wd, grp="vpost%d" % y)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-3, -length - 4, 6, length + 4)], shadow=None)

def well():
    W, H = 56, 76
    c = Canvas(W, H)
    cx = W // 2
    for px in (8, W - 12):
        beam(c, px, 14, px + 4, H - 20, MAT["timber"], grp="wpost%d" % px)
    roof(c, 2, 4, W - 2, 16, MAT["terra"], inset=6, row=4, shingle=5, seed=7, fascia=MAT["timber"])
    c.hline(10, W - 10, 26, MAT["timber"][1]); c.vline(cx, 26, 40, MAT["iron"][1])
    beam(c, cx - 3, 38, cx + 3, 44, MAT["wood"], grp="bucket")
    wall_stone(c, 6, H - 26, W - 6, H - 4, MAT["stone"], bh=6, bw=(7, 11), seed=8, grp="wellwall")
    c.fill(ellipse(cx, H - 27, 22, 5), MAT["stone"], grp="wellrim", tone=0)
    c.fill(ellipse(cx, H - 27, 17, 3), MAT["water"], grp="wellwater", tone=3)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(cx, H - 3), solid=[(-24, -16, 48, 16)], shadow=(4, -2, 24, 5))

def planter(w=64, flowers=("blossom", "gold", "white")):
    """Stone flower planter box seen from the south, flowers in tidy rows."""
    W, H = w + 4, 36
    c = Canvas(W, H)
    st = MAT["sand"]; soil = MAT["soil"]
    wall_stone(c, 2, 14, W - 2, H - 3, st, bh=6, bw=(9, 14), seed=w, grp="pwall")
    beam(c, 0, 10, W, 16, st, grp="prim")
    c.fill(rect(4, 11, W - 4, 15), soil, grp="psoil", tone=2)
    cols = {"blossom": MAT["blossom"], "gold": MAT["gold"], "white": MAT["white"], "red": MAT["cloth_red"], "teal": MAT["teal"]}
    leaf = MAT["leaf"]
    xs = list(range(9, W - 7, 9))
    for i, x in enumerate(xs):
        m = cols[flowers[i % len(flowers)]]
        for dx in (-2, 2): c.put(x + dx, 9, leaf[2], leaf); c.put(x + dx, 10, leaf[3], leaf)
        c.put(x, 10, leaf[1], leaf)
        for dx, dy in ((0, 0), (-1, -1), (1, -1), (0, -2), (-1, 0), (1, 0)): c.put(x + dx, 6 + dy, m[1], m)
        c.put(x, 5, m[0], m)
        c.put(x, 6, m[3], m)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-W // 2 + 2, -8, W - 4, 8)], shadow=(3, -1, W // 2, 3))

def hedge(length=64):
    W, H = length + 2, 24
    c = Canvas(W, H)
    lf = MAT["leaf"]
    for y in range(6, H - 2):
        for x in range(1, W - 1):
            t = 0 if y < 9 else 1 if y < 15 else 2 if y < H - 4 else 3
            if (x // 6 + (y // 4)) % 3 == 0 and y > 8 and (x % 6) in (1, 2): t = min(3, t + 1)
            if y < 9 and (x % 6) in (2, 3): t = 0
            c.put(x, y, lf[t], lf, "hedge")
    for x in range(1, W - 1):
        if x % 8 == 4: c.put(x, 5, lf[1], lf)
    c.inner_edges(); c.outline()
    return c, dict(anchor=(W // 2, H - 2), solid=[(-W // 2, -8, W, 8)], shadow=(3, -1, W // 2, 3))
