"""Town Hall: the landmark of the plaza."""
from bparts import *

def column(c, x, y0, y1, w=12):
    wh = MAT["white"]; g = MAT["gold"]
    for y in range(y0, y1):
        for xx in range(x, x + w):
            k = xx - x
            t = 1
            if k in (0, 1): t = 0
            if k in (4, 8): t = 2
            if k == w - 1: t = 3
            c.put(xx, y, wh[t], wh, "column")
    beam(c, x - 2, y0 - 6, x + w + 2, y0, g, grp="capital")
    for xx in range(x - 2, x + w + 2): c.put(xx, y0 - 7, g[0], g)
    beam(c, x - 2, y1, x + w + 2, y1 + 4, wh, grp="colbase")

def crystal(c, cx, base_y, h, w, ramp=None):
    ramp = ramp or MAT["cyan"]
    # main shard plus two side shards, faceted: left face lit, right face shaded
    shards = [(cx, base_y, h, w), (cx - w * 0.7, base_y, h * 0.6, w * 0.65), (cx + w * 0.75, base_y, h * 0.55, w * 0.6)]
    for (sx, by, sh, sw) in sorted(shards, key=lambda s: -s[2]):
        pts = [(sx, by - sh), (sx + sw / 2, by - sh * 0.78), (sx + sw / 2, by), (sx - sw / 2, by), (sx - sw / 2, by - sh * 0.78)]
        s = poly(pts)
        for (x, y) in s:
            t = 1 if x + 0.5 < sx else 2
            if x + 0.5 < sx - sw * 0.25: t = 0
            if y < by - sh * 0.78 and x + 0.5 >= sx: t = 1
            c.put(x, y, ramp[t], ramp, "crystal")
        c.vline(int(sx), int(by - sh + 2), int(by), ramp[0], ramp)

def town_hall():
    W, H = 456, 404
    c = Canvas(W, H)
    cx = W // 2
    L, R = 20, W - 20               # wall span (416)
    yb = H - 28                     # front wall bottom
    yw = yb - 134                   # facade top
    sand = MAT["sand"]; wh = MAT["white"]; teal = MAT["teal"]; g = MAT["gold"]
    # --- tower (behind roof) -------------------------------------------------
    tx0, tx1 = cx - 46, cx + 46
    t_top, t_bot = 112, yw - 30
    wall_stone(c, tx0, t_top, tx1, t_bot, sand, bh=7, bw=(9, 15), seed=41)
    beam(c, tx0 - 4, t_top - 8, tx1 + 4, t_top, wh, grp="towercornice")
    for xx in range(tx0 - 4, tx1 + 4, 4): c.put(xx, t_top - 2, wh[3], wh)
    # belfry arches with bells
    for bx in (cx - 30, cx + 8):
        window(c, bx, t_top + 6, 22, 26, wh, arch=True, mull=False, glass=hexramp("3a3048 2c2438 241d30 1c1626 0e0a14"), sill=False)
        c.fill(ellipse(bx + 11, t_top + 22, 5, 5), g, grp="bell")
        c.put(bx + 11, t_top + 27, g[3], g)
    # clock
    ccx, ccy, cr = cx, t_top + 56, 18
    c.fill(ellipse(ccx, ccy, cr + 3, cr + 3), g, grp="clockrim")
    face = ellipse(ccx, ccy, cr, cr)
    for p in face: c.put(p[0], p[1], wh[1] if face[p] != 2 else wh[2], wh, "clock")
    for i in range(12):
        a = math.radians(i * 30)
        x = ccx + math.sin(a) * (cr - 3); y = ccy - math.cos(a) * (cr - 3)
        c.put(int(x), int(y), wh[4] if i % 3 else g[3], wh)
    c.line(ccx, ccy, ccx - 8, ccy + 6, wh[4], wh)        # hour hand (about 7:40)
    c.line(ccx, ccy, ccx + 2, ccy - 14, wh[4], wh)       # minute hand
    c.put(ccx, ccy, g[1], g)
    # spire
    sp_top, sp_bot = 38, t_top - 8
    for y in range(sp_top, sp_bot):
        f = (y - sp_top) / (sp_bot - sp_top)
        half = 10 + f * 44
        for x in range(int(cx - half), int(cx + half)):
            k = (sp_bot - 1 - y) % 6
            t = 1
            if x < cx - half * 0.35: t = 0
            if x > cx + half * 0.3: t = 2
            if k == 0: t = min(t + 1, 3)
            c.put(x, y, teal[t], teal, "spire")
    for yy in (sp_bot - 14, sp_top + 22):
        f = (yy - sp_top) / (sp_bot - sp_top); half = 10 + f * 44
        c.hline(int(cx - half), int(cx + half), yy, g[1], g); c.hline(int(cx - half), int(cx + half), yy + 1, g[2], g)
    beam(c, cx - 12, sp_top - 4, cx + 12, sp_top, g, grp="crown")
    crystal(c, cx, sp_top - 3, 32, 14)
    # --- roof ----------------------------------------------------------------
    yr0, yr1 = yw - 62, yw - 6
    roof(c, L - 6, yr0, R + 6, yr1, teal, inset=30, row=6, shingle=8, seed=43, fascia=MAT["white"])
    for x in range(L + 24, R - 24):           # gold ridge cresting
        if x % 8 == 0: c.put(x, yr0 - 1, g[1], g); c.put(x, yr0 - 2, g[0], g)
    # dormers
    for dx in (L + 62, R - 92):
        c.fill(rect(dx - 2, yr0 + 18, dx + 32, yr0 + 22), teal, grp="dormercap", tone=0)
        c.fill(poly([(dx - 3, yr0 + 19), (dx + 15, yr0 + 6), (dx + 33, yr0 + 19)]), teal, grp="dormercap")
        wall_plaster(c, dx + 2, yr0 + 20, dx + 28, yr0 + 44, wh, seed=dx)
        window(c, dx + 7, yr0 + 22, 16, 18, wh, arch=True, sill=False)
    # pennant flags on the roof corners
    for fx, flip in ((L + 26, 1), (R - 27, -1)):
        c.vline(fx, yr0 - 22, yr0 + 8, MAT["iron"][2], MAT["iron"])
        c.put(fx, yr0 - 23, g[0], g)
        c.fill(poly([(fx + (1 if flip > 0 else 0), yr0 - 21), (fx + flip * 16, yr0 - 17), (fx + (1 if flip > 0 else 0), yr0 - 12)]), MAT["cloth_teal"], grp="flag")
    # --- facade ----------------------------------------------------------------
    wall_stone(c, L, yw, R, yb - 12, sand, bh=7, bw=(11, 18), seed=44)
    plinth(c, L, R, yb - 12, yb, MAT["stone"])
    eave_shadow(c, L, R, yw, 4)
    beam(c, L - 2, yw - 6, R + 2, yw + 2, wh, grp="cornice")
    for xx in range(L, R, 5): c.put(xx, yw + 1, wh[3], wh); c.put(xx + 1, yw + 1, wh[3], wh)
    beam(c, L - 1, yw + 60, R + 1, yw + 64, wh, grp="string")
    pl, pr = cx - 92, cx + 92                 # portico span
    for side in (0, 1):
        xs = [L + 8, L + 40, L + 72] if side == 0 else [pr + 24, pr + 56, pr + 88]
        for x in xs:
            window(c, x, yw + 14, 20, 34, wh, arch=True, shutters=None, box=None)
            window(c, x, yw + 74, 20, 38, wh, arch=True, box=[MAT["blossom"][1], MAT["gold"][0], (255, 255, 255, 255)])
    # banners beside the portico
    for bx in (pl - 20, pr + 6):
        c.hline(bx - 1, bx + 15, yw + 4, g[2], g)
        ban = poly([(bx, yw + 5), (bx + 14, yw + 5), (bx + 14, yw + 50), (bx + 7, yw + 44), (bx, yw + 50)])
        c.fill(ban, MAT["cloth_teal"], grp="banner")
        for (x, y) in ban:
            if x == bx: c.put(x, y, MAT["cloth_teal"][0], MAT["cloth_teal"])
            if x == bx + 13: c.put(x, y, MAT["cloth_teal"][2], MAT["cloth_teal"])
        c.hline(bx, bx + 14, yw + 9, g[1], g); c.hline(bx, bx + 14, yw + 41, g[1], g)
        crystal(c, bx + 7, yw + 32, 16, 6, g)
    # portico: recessed back wall, door, columns, entablature, pediment
    wall_stone(c, pl, yw + 8, pr, yb - 12, hexramp("e6d0a0 cdb07a ad8f5c 82663e 3e2c1a"), bh=7, bw=(11, 18), seed=45)
    darken(c, {(x, y) for x in range(pl, pr) for y in range(yw + 8, yw + 18)}, (0.74, 0.72, 0.82))
    door(c, cx - 23, yb - 66, 46, 66, teal, frame=wh, arch=True, double=True, studs=True, window_top=True)
    for colx in (pl + 8, pl + 40, pr - 52, pr - 20):
        column(c, colx, yw + 14, yb - 16)
    lights = [lantern_wall(c, pl + 34, yb - 56), lantern_wall(c, pr - 37, yb - 56)]
    beam(c, pl - 6, yw - 8, pr + 6, yw + 8, wh, grp="entab")
    c.hline(pl - 6, pr + 6, yw + 7, wh[3], wh)
    tw = text_width("TOWN HALL")
    beam(c, cx - tw // 2 - 6, yw - 6, cx + tw // 2 + 7, yw + 6, hexramp("2f8a84 1f6466 17504f 103c3c 06201f"), grp="plaque")
    c.hline(cx - tw // 2 - 6, cx + tw // 2 + 7, yw - 6, g[1], g); c.hline(cx - tw // 2 - 6, cx + tw // 2 + 7, yw + 5, g[2], g)
    text(c, cx - tw // 2, yw - 3, "TOWN HALL", g[0], (6, 32, 31, 255))
    ped = poly([(pl - 10, yw - 8), (cx, yw - 42), (pr + 10, yw - 8)])
    c.fill(ped, wh, grp="pediment")
    inner = poly([(pl + 6, yw - 11), (cx, yw - 35), (pr - 6, yw - 11)])
    c.fill(inner, teal, grp="tympanum", tone=1)
    for (x, y) in inner:
        if y > yw - 14: c.put(x, y, teal[2], teal)
    c.fill(ellipse(cx, yw - 20, 9, 9), g, grp="emblem")
    crystal(c, cx, yw - 14, 13, 6)
    # steps
    for i, (w, y0) in enumerate(((210, yb), (230, yb + 9), (250, yb + 18))):
        x0 = cx - w // 2
        for y in range(y0, y0 + 9):
            for x in range(x0, x0 + w):
                t = 0 if y == y0 else (1 if y < y0 + 6 else 2)
                if x in (x0, x0 + w - 1): t = 2
                c.put(x, y, MAT["stone"][t], MAT["stone"], "step%d" % i)
    # planters at the portico corners
    for px in (pl - 30, pr + 6):
        beam(c, px, yb - 8, px + 24, yb + 2, MAT["stone"], grp="planter")
        r = rng(px)
        for k in range(26):
            x = px + 1 + r.randint(0, 22); y = yb - 9 - r.randint(0, 4)
            c.put(x, y, MAT["leaf"][r.randint(0, 2)], MAT["leaf"])
            if r.random() < 0.4: c.put(x, y - 1, [MAT["blossom"][1], MAT["gold"][0]][k % 2], MAT["leaf"])
    c.inner_edges()
    c.outline()
    meta = dict(anchor=(cx, yb), solid=[(-208, -118, 416, 118)], door=(-26, 0, 52, 28), lights=[(x - cx, y - yb, 60, "warm") for x, y in lights] + [(0, sp_top - 18 - yb, 110, "crystal")], name="Town Hall")
    return c, meta
