#!/usr/bin/env python3
"""Town Hall design options for review (not wired into the game).
Option A: a white neoclassical mansion (civic, presidential feel) with a giant order portico.
Option B: the sandstone civic hall with a clock tower, small dome and crystal spire.
Both: light from the upper left, warm lights and cool shadows, 1px material outlines, no gradients,
the door sits inside the central bay between the two inner columns."""
import math, os, sys
from bparts import *

IVORY = hexramp("fffdf6 f3eedf dcd3bd b5aa92 4a4236")
IVORY_SH = hexramp("e9e4d6 d8d0bc bfb49c 9a8e76 3e3628")   # recessed wall in the portico (cool shade)
SHUT = hexramp("6f8f86 4b6c66 35514f 243a3a 0c1818")
SLATE = hexramp("a3abc2 7d86a2 606883 474d66 1a1c2e")
TEAL = MAT["teal"]; GOLD = MAT["gold"]; WH = MAT["white"]; STONE = MAT["stone"]; CY = MAT["cyan"]

def crystal(c, cx, base_y, h, w, ramp=None):
    ramp = ramp or CY
    shards = [(cx, base_y, h, w), (cx - w * 0.7, base_y, h * 0.6, w * 0.65), (cx + w * 0.75, base_y, h * 0.55, w * 0.6)]
    for (sx, by, sh, sw) in sorted(shards, key=lambda s: -s[2]):
        pts = [(sx, by - sh), (sx + sw / 2, by - sh * 0.78), (sx + sw / 2, by), (sx - sw / 2, by), (sx - sw / 2, by - sh * 0.78)]
        for (x, y) in poly(pts):
            t = 1 if x + 0.5 < sx else 2
            if x + 0.5 < sx - sw * 0.25: t = 0
            if y < by - sh * 0.78 and x + 0.5 >= sx: t = 1
            c.put(x, y, ramp[t], ramp, "crystal")
        c.vline(int(sx), int(by - sh + 2), int(by), ramp[0], ramp)

def ashlar(c, x0, y0, x1, y1, ramp, bh=8, bw=(20, 30), seed=2, grp="wall"):
    """calm dressed stone: most blocks the base tone, a few hand placed lighter or darker ones"""
    r = rng(seed)
    y = y0; row = 0
    while y < y1:
        h = min(bh, y1 - y)
        x = x0 - (r.randint(bw[0] // 3, bw[0]) if row % 2 else 0)
        while x < x1:
            w = r.randint(*bw)
            xa, xb = max(x, x0), min(x + w, x1)
            if xb > xa:
                q = r.random()
                base = 1 if q < 0.86 else (0 if q < 0.93 else 2)
                for yy in range(y, y + h):
                    for xx in range(xa, xb):
                        t = base
                        if yy == y and base == 1 and xx > xa: t = 0 if (xx + yy) % 5 else 1
                        if yy == y + h - 1 or xx == xb - 1: t = 2
                        c.put(xx, yy, ramp[t], ramp, grp)
                if r.random() < 0.12 and xb - xa > 8:
                    cx_ = r.randint(xa + 2, xb - 4); cy_ = y + r.randint(2, max(2, h - 3))
                    c.put(cx_, cy_, ramp[2], ramp); c.put(cx_ + 1, cy_, ramp[2], ramp)
            x += w
        y += h; row += 1

def shrub(c, x, y, w=22, seed=0, flowers=None):
    L = MAT["leaf"]; r = rng(seed)
    blobs = [(x + w * 0.25, y - 6, 7, 6), (x + w * 0.75, y - 6, 7, 6), (x + w * 0.5, y - 9, 8, 7)]
    for bx, by, rx, ry in blobs: c.fill(ellipse(bx, by, rx, ry), L, grp="shrub")
    for _ in range(w // 2):
        px = x + r.randint(2, w - 3); py = y - r.randint(3, 13)
        if (px, py) in c.col and c.mat.get((px, py)) is L:
            c.put(px, py, L[2], L); c.put(px + 1, py - 1, L[0] if r.random() < 0.5 else L[1], L)
            if flowers and r.random() < 0.5: c.put(px, py - 1, flowers[r.randint(0, len(flowers) - 1)], L)

def column(c, x, y0, y1, w=14, ionic=True):
    """fluted column: lit left, cool shaded right, capital and base"""
    for y in range(y0, y1):
        for xx in range(x, x + w):
            k = xx - x
            t = 1
            if k <= 1: t = 0
            if k >= 4 and k % 3 == 1 and k < w - 3: t = 2
            if k >= w - 2: t = 2
            if k == w - 1: t = 3
            c.put(xx, y, WH[t], WH, "column")
    # capital: abacus and volutes
    beam(c, x - 3, y0 - 5, x + w + 3, y0 - 1, WH, grp="capital")
    if ionic:
        for vx in (x - 2, x + w):
            for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
                c.put(vx + dx, y0 - 1 + dy, WH[3], WH)
            c.put(vx + (1 if vx < x else 0), y0, WH[2], WH)
    c.hline(x - 1, x + w + 1, y0, WH[2], WH)
    beam(c, x - 2, y1, x + w + 2, y1 + 3, WH, grp="colbase")
    beam(c, x - 3, y1 + 3, x + w + 3, y1 + 6, STONE, grp="plinthb")

def balustrade(c, x0, x1, y, h=14, posts=()):
    """top rail, vase balusters every 4px, bottom rail, solid posts at the given x positions"""
    beam(c, x0, y, x1, y + 3, WH, grp="rail")
    beam(c, x0, y + h - 3, x1, y + h, WH, grp="railb")
    for x in range(x0 + 2, x1 - 2, 4):
        for yy in range(y + 3, y + h - 3):
            m = (yy - y - 3)
            bulge = 1 if 2 <= m <= h - 8 else 0
            c.put(x, yy, WH[0], WH, "bal"); c.put(x + 1, yy, WH[2], WH, "bal")
            if bulge: c.put(x - 1, yy, WH[1], WH, "bal"); c.put(x + 2, yy, WH[3], WH, "bal")
    for px in posts:
        beam(c, px - 3, y - 1, px + 4, y + h, WH, grp="post")

def win_cap(c, x, w, y, kind):
    """window head: 'tri' small pediment, 'seg' segmental arch, 'flat' lintel with keystone"""
    if kind == "tri":
        c.fill(poly([(x - 3, y), (x + w / 2, y - 7), (x + w + 3, y)]), WH, grp="cap")
        c.hline(x - 3, x + w + 3, y, WH[2], WH); c.hline(x - 3, x + w + 3, y + 1, WH[3], WH)
    elif kind == "seg":
        for xx in range(x - 3, x + w + 3):
            f = (xx - (x + w / 2)) / (w / 2 + 3)
            top = int(round(y - 4 * (1 - f * f)))
            for yy in range(top, y + 1): c.put(xx, yy, WH[1] if yy > top else WH[0], WH, "cap")
        c.hline(x - 3, x + w + 3, y + 1, WH[3], WH)
    else:
        beam(c, x - 2, y - 3, x + w + 2, y + 1, WH, grp="cap")
        beam(c, x + w // 2 - 2, y - 4, x + w // 2 + 2, y + 2, WH, grp="key")

def ivy(c, x0, y0, x1, y1, seed):
    r = rng(seed); L = MAT["leaf"]
    stems = [(x0 + r.randint(0, x1 - x0), y1) for _ in range(5)]
    for sx, sy in stems:
        x, y = sx, sy
        top = y0 + r.randint(0, (y1 - y0) // 2)
        while y > top:
            c.put(x, y, L[3], L, "ivy")
            if r.random() < 0.55:
                for (dx, dy) in ((0, 0), (1, 0), (0, -1), (-1, 0), (1, -1)):
                    if r.random() < 0.8: c.put(x + dx, y + dy, L[r.choice((0, 1, 1, 2))], L, "ivy")
            y -= 1; x += r.choice((-1, 0, 0, 1)); x = max(x0, min(x1, x))

def lamp_crystal(c, x, yb):
    """crystal lamp post for the drive"""
    ir = MAT["iron"]
    beam(c, x - 3, yb - 4, x + 4, yb, ir, grp="lampb")
    for y in range(yb - 34, yb - 4): c.put(x, y, ir[1], ir, "lamp"); c.put(x + 1, y, ir[2], ir, "lamp")
    beam(c, x - 4, yb - 37, x + 6, yb - 34, ir, grp="lampc")
    crystal(c, x + 1, yb - 37, 12, 6)
    return (x + 1, yb - 44)

# ======================================================================== option A
def option_a():
    W, H = 600, 420
    c = Canvas(W, H); cx = W // 2
    L, R = 26, W - 26
    yb = H - 40                    # top of the plinth band = foot of the facade
    yw = yb - 150                  # cornice line
    # roof behind the balustrade, with chimneys
    roof(c, L + 10, yw - 46, R - 10, yw - 10, SLATE, inset=44, row=5, shingle=7, seed=11, fascia=SLATE)
    for i, chx in enumerate((L + 64, L + 150, R - 160, R - 72)):
        h = 30 + (i % 2) * 4
        chimney(c, chx, yw - 50 - (i % 2) * 4, 14, h, hexramp("f2e9d6 e0d2b6 c4b291 9c8a6c 40362a"))
        c.hline(chx + 2, chx + 12, yw - 52 - (i % 2) * 4, STONE[3], STONE)
    # flag on the ridge: a teal pennant with a crystal mark
    c.vline(cx, yw - 96, yw - 46, MAT["iron"][1], MAT["iron"]); c.vline(cx + 1, yw - 96, yw - 46, MAT["iron"][3], MAT["iron"])
    c.put(cx, yw - 97, GOLD[0], GOLD); c.put(cx + 1, yw - 97, GOLD[1], GOLD)
    flag = poly([(cx + 2, yw - 94), (cx + 34, yw - 89), (cx + 30, yw - 83), (cx + 34, yw - 77), (cx + 2, yw - 74)])
    c.fill(flag, MAT["cloth_teal"], grp="flag")
    for (x, y) in flag:
        if (x - cx) % 9 in (0, 1) and x > cx + 4: c.put(x, y, MAT["cloth_teal"][2], MAT["cloth_teal"])
    crystal(c, cx + 14, yw - 79, 10, 5, CY)
    # main walls: ivory ashlar, upper storey finer than the rusticated ground floor
    ashlar(c, L, yw, R, yb - 86, IVORY, bh=8, bw=(20, 30), seed=21)
    ashlar(c, L, yb - 86, R, yb, IVORY, bh=9, bw=(26, 38), seed=22)
    # quoins at the corners: alternating long and short blocks
    for k, y in enumerate(range(yw + 2, yb, 10)):
        for qx, d in ((L, 1), (R, -1)):
            wq = 14 if k % 2 == 0 else 9
            x0 = qx if d > 0 else qx - wq
            beam(c, x0, y, x0 + wq, y + 9, WH, grp="quoin")
    eave_shadow(c, L, R, yw + 2, 4)
    beam(c, L - 4, yw - 6, R + 4, yw + 2, WH, grp="cornice")
    for xx in range(L - 2, R + 2, 4): c.put(xx, yw + 1, WH[3], WH); c.put(xx + 1, yw + 1, WH[3], WH)
    beam(c, L - 2, yb - 90, R + 2, yb - 85, WH, grp="string")
    plinth(c, L - 2, R + 2, yb, yb + 10, STONE)
    # bays on each wing
    pl, pr = cx - 112, cx + 112
    lit = {(0, 1), (1, 3), (0, 6), (1, 4), (0, 2)}
    bays = []
    n = 4
    for side in (0, 1):
        a, b = (L + 16, pl - 8) if side == 0 else (pr + 8, R - 16)
        step = (b - a) / n
        for i in range(n): bays.append(int(a + step * i + step / 2))
    for i, bx in enumerate(bays):
        w = 14
        x = bx - w // 2
        # ground floor: tall windows with alternating pediments, dark shutters
        y1w = yb - 70
        window(c, x, y1w, w, 46, WH, shutters=SHUT, warm=(0, i) in lit)
        win_cap(c, x, w, y1w - 2, "tri" if i % 2 == 0 else "seg")
        # upper floor: shorter windows with a flat lintel
        y2w = yw + 18
        window(c, x, y2w, w, 34, WH, shutters=SHUT, warm=(1, i) in lit)
        win_cap(c, x, w, y2w - 1, "flat")
    # balustrade along the roofline (posts above every bay division)
    posts = [L + 2] + [int((bays[i] + bays[i + 1]) / 2) for i in range(n - 1)] + [pl - 2, pr + 2] + [int((bays[n + i] + bays[n + i + 1]) / 2) for i in range(n - 1)] + [R - 3]
    balustrade(c, L, R, yw - 20, 14, posts)
    for ux in (L + 2, R - 3):
        c.fill(ellipse(ux + 0.5, yw - 26, 4, 4), WH, grp="urn"); beam(c, ux - 2, yw - 23, ux + 4, yw - 21, WH, grp="urnb")
    # portico: recessed wall, door and window in the central bay, four giant columns
    ashlar(c, pl + 6, yw + 4, pr - 6, yb, IVORY_SH, bh=9, bw=(22, 34), seed=23, grp="recess")
    darken(c, {(x, y) for x in range(pl + 6, pr - 6) for y in range(yw + 4, yw + 14)}, (0.8, 0.79, 0.88))
    cols = [cx - 98, cx - 41, cx + 27, cx + 84]      # x of each 14px column: central bay is cx-27..cx+27
    ctop, cbot = yw + 9, yb - 6
    # central bay: fanlight door, balcony window above
    dw = 34
    door(c, cx - dw // 2, yb - 62, dw, 56, hexramp("4fb3a6 2f8c84 1f6a66 154a4a 06201f"), frame=WH, arch=True, double=True, studs=False, window_top=True)
    window(c, cx - 9, yw + 22, 18, 36, WH, arch=True, warm=True)
    balustrade(c, cx - 22, cx + 22, yw + 52, 10, (cx - 22 + 3, cx + 22 - 4))
    # outer bays: lanterns and small windows, centred between the columns
    lights = []
    for a, b in ((cols[0] + 14, cols[1]), (cols[2] + 14, cols[3])):
        mx = (a + b) // 2
        window(c, mx - 7, yb - 62, 14, 40, WH, warm=True)
        win_cap(c, mx - 7, 14, yb - 64, "seg")
        window(c, mx - 7, yw + 26, 14, 28, WH)
        lights.append(lantern_wall(c, mx - 1, yb - 76))
    for x in cols:   # columns cast a short cool shadow onto the recessed wall
        darken(c, {(xx, y) for xx in range(x + 14, x + 19) for y in range(ctop, cbot) if c.grp.get((xx, y)) == "recess"}, (0.84, 0.83, 0.92))
    for x in cols: column(c, x, ctop, cbot)
    # entablature with dentils
    beam(c, pl - 6, yw - 6, pr + 6, yw + 9, WH, grp="entab")
    for xx in range(pl - 4, pr + 4, 4): c.put(xx, yw + 6, WH[3], WH); c.put(xx + 1, yw + 6, WH[3], WH)
    c.hline(pl - 6, pr + 6, yw + 2, WH[2], WH)
    # pediment with a crystal emblem in a gold laurel ring
    ped = poly([(pl - 10, yw - 6), (cx, yw - 52), (pr + 10, yw - 6)])
    c.fill(ped, WH, grp="pediment")
    inner = poly([(pl + 8, yw - 9), (cx, yw - 44), (pr - 8, yw - 9)])
    c.fill(inner, IVORY_SH, grp="tympanum", tone=1)
    for (x, y) in inner:
        if y >= yw - 11: c.put(x, y, IVORY_SH[2], IVORY_SH)
    ring = ellipse(cx, yw - 24, 11, 11); hole = ellipse(cx, yw - 24, 8, 8)
    c.fill({p: t for p, t in ring.items() if p not in hole}, GOLD, grp="ring")
    c.fill(hole, TEAL, grp="ringin", tone=3)
    crystal(c, cx, yw - 17, 14, 6)
    for k in range(-3, 4):
        if k: c.put(cx + k * 3, yw - 12, GOLD[2], GOLD)
    # stylobate and steps
    beam(c, pl - 8, yb - 6, pr + 8, yb + 4, STONE, grp="stylo")
    for i, (w, y0) in enumerate(((200, yb + 4), (222, yb + 12), (244, yb + 20), (266, yb + 28))):
        x0 = cx - w // 2
        for y in range(y0, y0 + 8):
            for x in range(x0, x0 + w):
                t = 0 if y == y0 else (1 if y < y0 + 5 else 2)
                if x in (x0, x0 + w - 1): t = 2
                c.put(x, y, STONE[t], STONE, "step%d" % i)
    # ivy on the west corner, a weathered cornerstone on the east corner
    ivy(c, L + 2, yb - 120, L + 30, yb + 2, 5)
    cs = (R - 34, yb - 16)
    for y in range(cs[1], cs[1] + 14):
        for x in range(cs[0], cs[0] + 26):
            t = 1
            if y == cs[1] or x == cs[0]: t = 0
            if x == cs[0] + 25 or y == cs[1] + 13: t = 3
            c.put(x, y, STONE[t], STONE, "corner")
    c.put(cs[0], cs[1], STONE[3], STONE); c.put(cs[0] + 1, cs[1], STONE[2], STONE); c.put(cs[0] + 25, cs[1] + 13, STONE[4], STONE)
    for k, xx in enumerate(range(cs[0] + 4, cs[0] + 22, 4)): c.hline(xx, xx + 3, cs[1] + 6, STONE[3], STONE)
    c.put(cs[0] + 9, cs[1] + 10, STONE[3], STONE); c.put(cs[0] + 17, cs[1] + 3, STONE[2], STONE)
    # foundation shrubs
    for i, bx in enumerate((pl - 34, pr + 10, L + 40, L + 120, R - 150, R - 66)):
        shrub(c, bx, yb + 4, 26, seed=bx, flowers=[MAT["blossom"][1], WH[0]] if i < 2 else None)
    c.inner_edges(); c.outline()
    return c.image(), dict(anchor=(cx, yb + 10), lights=lights, door=(cx, yb))

# ======================================================================== option B
def option_b():
    W, H = 600, 470
    c = Canvas(W, H); cx = W // 2
    L, R = 26, W - 26
    yb = H - 40
    yw = yb - 138
    sand = MAT["sand"]
    # tower with clock, drum, dome and crystal spire
    tx0, tx1 = cx - 44, cx + 44
    t_top, t_bot = yw - 150, yw - 40
    wall_stone(c, tx0, t_top, tx1, t_bot, sand, bh=7, bw=(9, 15), seed=41)
    for k, y in enumerate(range(t_top, t_bot, 8)):
        for qx, d in ((tx0, 1), (tx1, -1)):
            wq = 9 if k % 2 == 0 else 6
            x0 = qx if d > 0 else qx - wq
            beam(c, x0, y, x0 + wq, y + 7, MAT["cream"], grp="tq")
    beam(c, tx0 - 5, t_top - 7, tx1 + 5, t_top, WH, grp="towercornice")
    for xx in range(tx0 - 4, tx1 + 4, 4): c.put(xx, t_top - 2, WH[3], WH)
    # clock in a round stone surround
    ccx, ccy, cr = cx, t_top + 34, 19
    c.fill(ellipse(ccx, ccy, cr + 5, cr + 5), MAT["cream"], grp="clocksur")
    c.fill(ellipse(ccx, ccy, cr + 2, cr + 2), GOLD, grp="clockrim")
    face = ellipse(ccx, ccy, cr, cr)
    for p in face: c.put(p[0], p[1], WH[1] if face[p] != 2 else WH[2], WH, "clock")
    for i in range(12):
        a = math.radians(i * 30)
        c.put(int(ccx + math.sin(a) * (cr - 3)), int(ccy - math.cos(a) * (cr - 3)), WH[4] if i % 3 else GOLD[3], WH)
    c.line(ccx, ccy, ccx - 8, ccy + 5, WH[4], WH); c.line(ccx, ccy, ccx + 3, ccy - 14, WH[4], WH); c.put(ccx, ccy, GOLD[1], GOLD)
    # paired arched belfry openings below the clock
    for bx in (cx - 30, cx + 12):
        window(c, bx, t_top + 64, 18, 30, WH, arch=True, mull=False, glass=hexramp("3a3048 2c2438 241d30 1c1626 0e0a14"), sill=True)
        c.fill(ellipse(bx + 9, t_top + 78, 4, 4), GOLD, grp="bell")
    # drum and dome
    beam(c, cx - 36, t_top - 22, cx + 36, t_top - 7, WH, grp="drum")
    for xx in range(cx - 32, cx + 32, 8): beam(c, xx, t_top - 20, xx + 3, t_top - 9, MAT["cream"], grp="drumcol")
    dome = {(x, y): t for (x, y), t in ellipse(cx, t_top - 22, 34, 30).items() if y < t_top - 22}
    for (x, y), t in dome.items():
        k = (x - cx + 64) % 9
        tt = t
        if k == 0: tt = min(t + 1, 3)
        c.put(x, y, TEAL[tt], TEAL, "dome")
    beam(c, cx - 7, t_top - 58, cx + 7, t_top - 50, GOLD, grp="lantern")
    crystal(c, cx, t_top - 57, 34, 14)
    # main roof (teal tiles) with dormers, chimneys and pennants
    yr0, yr1 = yw - 58, yw - 6
    roof(c, L - 6, yr0, R + 6, yr1, TEAL, inset=34, row=6, shingle=8, seed=43, fascia=WH)
    for x in range(L + 30, R - 30):
        if x % 8 == 0: c.put(x, yr0 - 1, GOLD[1], GOLD); c.put(x, yr0 - 2, GOLD[0], GOLD)
    for chx in (L + 44, R - 60):
        chimney(c, chx, yr0 - 14, 14, 30, MAT["brick"])
    for dx in (L + 92, R - 124):
        c.fill(poly([(dx - 3, yr0 + 21), (dx + 16, yr0 + 6), (dx + 35, yr0 + 21)]), TEAL, grp="dormercap")
        wall_plaster(c, dx + 2, yr0 + 21, dx + 30, yr0 + 46, WH, seed=dx)
        window(c, dx + 8, yr0 + 24, 16, 18, WH, arch=True, sill=False, warm=dx < cx)
    for fx, flip in ((L + 26, 1), (R - 27, -1)):
        c.vline(fx, yr0 - 24, yr0 + 8, MAT["iron"][2], MAT["iron"]); c.put(fx, yr0 - 25, GOLD[0], GOLD)
        c.fill(poly([(fx + (1 if flip > 0 else 0), yr0 - 23), (fx + flip * 17, yr0 - 18), (fx + (1 if flip > 0 else 0), yr0 - 13)]), MAT["cloth_teal"], grp="flag")
    # facade
    ashlar(c, L, yw, R, yb, sand, bh=7, bw=(11, 18), seed=44)
    for k, y in enumerate(range(yw + 2, yb, 9)):
        for qx, d in ((L, 1), (R, -1)):
            wq = 13 if k % 2 == 0 else 8
            x0 = qx if d > 0 else qx - wq
            beam(c, x0, y, x0 + wq, y + 8, MAT["cream"], grp="quoin")
    plinth(c, L - 2, R + 2, yb, yb + 10, STONE)
    eave_shadow(c, L, R, yw, 4)
    beam(c, L - 2, yw - 6, R + 2, yw + 2, WH, grp="cornice")
    for xx in range(L, R, 5): c.put(xx, yw + 1, WH[3], WH); c.put(xx + 1, yw + 1, WH[3], WH)
    beam(c, L - 1, yw + 62, R + 1, yw + 66, WH, grp="string")
    pl, pr = cx - 104, cx + 104
    lit = {3, 8, 10}
    k = 0
    for side in (0, 1):
        a, b = (L + 16, pl - 28) if side == 0 else (pr + 28, R - 16)
        n = 4; step = (b - a) / n
        for i in range(n):
            x = int(a + step * i + step / 2) - 9
            window(c, x, yw + 14, 18, 36, WH, arch=False, warm=k in lit)
            win_cap(c, x, 18, yw + 13, "flat")
            window(c, x, yw + 76, 18, 40, WH, arch=True, box=[MAT["blossom"][1], GOLD[0], (255, 255, 255, 255)], warm=(k + 5) in lit)
            k += 1
    # portico: recessed wall, stained glass above the door, door in the central bay
    wall_stone(c, pl + 4, yw + 8, pr - 4, yb, hexramp("e6d0a0 cdb07a ad8f5c 82663e 3e2c1a"), bh=7, bw=(11, 18), seed=45, grp="recess")
    darken(c, {(x, y) for x in range(pl + 4, pr - 4) for y in range(yw + 8, yw + 18)}, (0.74, 0.72, 0.82))
    cols = [cx - 92, cx - 40, cx + 26, cx + 78]       # central bay cx-26..cx+26
    # stained glass rose window
    rcx, rcy = cx, yw + 40
    c.fill(ellipse(rcx, rcy, 17, 17), WH, grp="rosefr")
    glass = ellipse(rcx, rcy, 14, 14)
    palette = [CY[2], MAT["cloth_red"][1], GOLD[1], MAT["cloth_teal"][2]]
    for (x, y) in glass:
        ang = math.atan2(y + 0.5 - rcy, x + 0.5 - rcx); d = math.hypot(x + 0.5 - rcx, y + 0.5 - rcy)
        seg = int((ang + math.pi) / (2 * math.pi) * 8) % 8
        col = palette[seg % 4] if d > 5 else GOLD[0]
        if abs(((ang + math.pi) / (2 * math.pi) * 8) % 1 - 0) < 0.12 or abs(d - 5) < 0.7: col = WH[3]
        c.put(x, y, col, WH, "rose")
    door(c, cx - 20, yb - 64, 40, 60, TEAL, frame=WH, arch=True, double=True, studs=True, window_top=True)
    lights = []
    for a, b in ((cols[0] + 14, cols[1]), (cols[2] + 14, cols[3])):
        mx = (a + b) // 2
        window(c, mx - 8, yb - 60, 16, 36, WH, arch=True, warm=True)
        lights.append(lantern_wall(c, mx - 1, yb - 74))
    for x in cols: column(c, x, yw + 14, yb - 6, 14, ionic=False)
    beam(c, pl - 6, yw - 8, pr + 6, yw + 8, WH, grp="entab")
    c.hline(pl - 6, pr + 6, yw + 7, WH[3], WH)
    tw = text_width("TOWN HALL")
    beam(c, cx - tw // 2 - 6, yw - 6, cx + tw // 2 + 7, yw + 6, hexramp("2f8a84 1f6466 17504f 103c3c 06201f"), grp="plaque")
    c.hline(cx - tw // 2 - 6, cx + tw // 2 + 7, yw - 6, GOLD[1], GOLD); c.hline(cx - tw // 2 - 6, cx + tw // 2 + 7, yw + 5, GOLD[2], GOLD)
    text(c, cx - tw // 2, yw - 3, "TOWN HALL", GOLD[0], (6, 32, 31, 255))
    ped = poly([(pl - 10, yw - 8), (cx, yw - 44), (pr + 10, yw - 8)])
    c.fill(ped, WH, grp="pediment")
    inner = poly([(pl + 6, yw - 11), (cx, yw - 37), (pr - 6, yw - 11)])
    c.fill(inner, TEAL, grp="tympanum", tone=1)
    for (x, y) in inner:
        if y > yw - 14: c.put(x, y, TEAL[2], TEAL)
    c.fill(ellipse(cx, yw - 21, 9, 9), GOLD, grp="emblem")
    crystal(c, cx, yw - 15, 13, 6)
    # banners
    for bx in (pl - 22, pr + 8):
        c.hline(bx - 1, bx + 15, yw + 4, GOLD[2], GOLD)
        ban = poly([(bx, yw + 5), (bx + 14, yw + 5), (bx + 14, yw + 52), (bx + 7, yw + 46), (bx, yw + 52)])
        c.fill(ban, MAT["cloth_teal"], grp="banner")
        c.hline(bx, bx + 14, yw + 9, GOLD[1], GOLD); c.hline(bx, bx + 14, yw + 43, GOLD[1], GOLD)
        crystal(c, bx + 7, yw + 34, 16, 6, GOLD)
    beam(c, pl - 8, yb - 6, pr + 8, yb + 4, STONE, grp="stylo")
    for i, (w, y0) in enumerate(((196, yb + 4), (218, yb + 12), (240, yb + 20), (262, yb + 28))):
        x0 = cx - w // 2
        for y in range(y0, y0 + 8):
            for x in range(x0, x0 + w):
                t = 0 if y == y0 else (1 if y < y0 + 5 else 2)
                if x in (x0, x0 + w - 1): t = 2
                c.put(x, y, STONE[t], STONE, "step%d" % i)
    ivy(c, R - 34, yb - 110, R - 4, yb + 2, 9)
    for i, bx in enumerate((pl - 34, pr + 10, L + 30, R - 60)):
        shrub(c, bx, yb + 4, 26, seed=bx + 3, flowers=[MAT["blossom"][1], GOLD[0]] if i < 2 else None)
    cs = (L + 8, yb - 16)
    for y in range(cs[1], cs[1] + 14):
        for x in range(cs[0], cs[0] + 26):
            t = 1
            if y == cs[1] or x == cs[0]: t = 0
            if x == cs[0] + 25 or y == cs[1] + 13: t = 3
            c.put(x, y, STONE[t], STONE, "corner")
    for xx in range(cs[0] + 4, cs[0] + 22, 4): c.hline(xx, xx + 3, cs[1] + 6, STONE[3], STONE)
    c.put(cs[0] + 25, cs[1], STONE[4], STONE); c.put(cs[0] + 24, cs[1], STONE[3], STONE)
    c.inner_edges(); c.outline()
    return c.image(), dict(anchor=(cx, yb + 10), lights=lights, door=(cx, yb))


# ======================================================================== option A, large (approved design, 1.35x footprint)
def option_a_large(flag=True):
    """Same design as option A, redrawn at a larger size with the same pixel density:
    five bays per wing, taller storeys, a wider portico with 18px columns."""
    W, H = 800, 540
    c = Canvas(W, H); cx = W // 2
    L, R = 26, W - 26
    yb = H - 52                    # foot of the facade (top of the plinth band)
    yw = yb - 198                  # cornice line
    roof(c, L + 12, yw - 60, R - 12, yw - 12, SLATE, inset=58, row=5, shingle=7, seed=11, fascia=SLATE)
    for i, chx in enumerate((L + 84, L + 200, R - 214, R - 98)):
        hh = 38 + (i % 2) * 5
        chimney(c, chx, yw - 66 - (i % 2) * 5, 16, hh, hexramp("f2e9d6 e0d2b6 c4b291 9c8a6c 40362a"))
        c.hline(chx + 2, chx + 14, yw - 68 - (i % 2) * 5, STONE[3], STONE)
    # flag
    c.vline(cx, yw - 128, yw - 60, MAT["iron"][1], MAT["iron"]); c.vline(cx + 1, yw - 128, yw - 60, MAT["iron"][3], MAT["iron"])
    c.put(cx, yw - 129, GOLD[0], GOLD); c.put(cx + 1, yw - 129, GOLD[1], GOLD)
    if flag:
        fl = poly([(cx + 2, yw - 126), (cx + 42, yw - 120), (cx + 37, yw - 112), (cx + 42, yw - 104), (cx + 2, yw - 101)])
        c.fill(fl, MAT["cloth_teal"], grp="flag")
        for (x, y) in fl:
            if (x - cx) % 10 in (0, 1) and x > cx + 4: c.put(x, y, MAT["cloth_teal"][2], MAT["cloth_teal"])
        crystal(c, cx + 17, yw - 106, 12, 6, CY)
    # walls
    split = yb - 108
    ashlar(c, L, yw, R, split, IVORY, bh=8, bw=(20, 30), seed=21)
    ashlar(c, L, split, R, yb, IVORY, bh=9, bw=(26, 38), seed=22)
    for k, y in enumerate(range(yw + 2, yb, 10)):
        for qx, d in ((L, 1), (R, -1)):
            wq = 16 if k % 2 == 0 else 10
            x0 = qx if d > 0 else qx - wq
            beam(c, x0, y, x0 + wq, y + 9, WH, grp="quoin")
    eave_shadow(c, L, R, yw + 2, 4)
    beam(c, L - 4, yw - 7, R + 4, yw + 2, WH, grp="cornice")
    for xx in range(L - 2, R + 2, 4): c.put(xx, yw + 1, WH[3], WH); c.put(xx + 1, yw + 1, WH[3], WH)
    beam(c, L - 2, split - 4, R + 2, split + 2, WH, grp="string")
    plinth(c, L - 2, R + 2, yb, yb + 12, STONE)
    pl, pr = cx - 142, cx + 142
    lit = {(0, 1), (1, 3), (0, 7), (1, 6), (0, 4), (1, 8)}
    bays = []; n = 5
    for side in (0, 1):
        a, b = (L + 18, pl - 10) if side == 0 else (pr + 10, R - 18)
        step = (b - a) / n
        for i in range(n): bays.append(int(a + step * i + step / 2))
    for i, bx in enumerate(bays):
        w = 16; x = bx - w // 2
        y1w = split + 22
        window(c, x, y1w, w, 60, WH, shutters=SHUT, warm=(0, i) in lit)
        win_cap(c, x, w, y1w - 2, "tri" if i % 2 == 0 else "seg")
        y2w = yw + 26
        window(c, x, y2w, w, 46, WH, shutters=SHUT, warm=(1, i) in lit)
        win_cap(c, x, w, y2w - 1, "flat")
    posts = [L + 2] + [int((bays[i] + bays[i + 1]) / 2) for i in range(n - 1)] + [pl - 2, pr + 2] + [int((bays[n + i] + bays[n + i + 1]) / 2) for i in range(n - 1)] + [R - 3]
    balustrade(c, L, R, yw - 23, 16, posts)
    for ux in (L + 2, R - 3):
        c.fill(ellipse(ux + 0.5, yw - 30, 5, 5), WH, grp="urn"); beam(c, ux - 3, yw - 26, ux + 5, yw - 24, WH, grp="urnb")
    # portico
    ashlar(c, pl + 6, yw + 4, pr - 6, yb, IVORY_SH, bh=9, bw=(22, 34), seed=23, grp="recess")
    darken(c, {(x, y) for x in range(pl + 6, pr - 6) for y in range(yw + 4, yw + 16)}, (0.8, 0.79, 0.88))
    CW = 18
    cols = [cx - 132, cx - 34 - CW, cx + 34, cx + 132 - CW]   # central bay cx-34..cx+34
    ctop, cbot = yw + 11, yb - 7
    dw = 42
    door(c, cx - dw // 2, yb - 78, dw, 71, hexramp("4fb3a6 2f8c84 1f6a66 154a4a 06201f"), frame=WH, arch=True, double=True, studs=False, window_top=True)
    window(c, cx - 11, yw + 26, 22, 50, WH, arch=True, warm=True)
    balustrade(c, cx - 27, cx + 27, yw + 70, 12, (cx - 27 + 3, cx + 27 - 4))
    lights = []
    for a, b in ((cols[0] + CW, cols[1]), (cols[2] + CW, cols[3])):
        mx = (a + b) // 2
        window(c, mx - 8, yb - 80, 16, 54, WH, warm=True)
        win_cap(c, mx - 8, 16, yb - 82, "seg")
        window(c, mx - 8, yw + 30, 16, 38, WH)
        lights.append(lantern_wall(c, mx - 1, yb - 96))
    for x in cols:
        darken(c, {(xx, y) for xx in range(x + CW, x + CW + 6) for y in range(ctop, cbot) if c.grp.get((xx, y)) == "recess"}, (0.84, 0.83, 0.92))
    for x in cols: column(c, x, ctop, cbot, CW)
    beam(c, pl - 7, yw - 7, pr + 7, yw + 11, WH, grp="entab")
    for xx in range(pl - 5, pr + 5, 4): c.put(xx, yw + 8, WH[3], WH); c.put(xx + 1, yw + 8, WH[3], WH)
    c.hline(pl - 7, pr + 7, yw + 3, WH[2], WH)
    ped = poly([(pl - 12, yw - 7), (cx, yw - 66), (pr + 12, yw - 7)])
    c.fill(ped, WH, grp="pediment")
    inner = poly([(pl + 10, yw - 10), (cx, yw - 56), (pr - 10, yw - 10)])
    c.fill(inner, IVORY_SH, grp="tympanum", tone=1)
    for (x, y) in inner:
        if y >= yw - 12: c.put(x, y, IVORY_SH[2], IVORY_SH)
    ring = ellipse(cx, yw - 30, 14, 14); hole = ellipse(cx, yw - 30, 10, 10)
    c.fill({p: t for p, t in ring.items() if p not in hole}, GOLD, grp="ring")
    c.fill(hole, TEAL, grp="ringin", tone=3)
    crystal(c, cx, yw - 21, 18, 8)
    for k in range(-4, 5):
        if k: c.put(cx + k * 3, yw - 14, GOLD[2], GOLD)
    beam(c, pl - 10, yb - 7, pr + 10, yb + 5, STONE, grp="stylo")
    for i in range(5):
        w = 250 + i * 24; y0 = yb + 5 + i * 8; x0 = cx - w // 2
        for y in range(y0, y0 + 8):
            for x in range(x0, x0 + w):
                t = 0 if y == y0 else (1 if y < y0 + 5 else 2)
                if x in (x0, x0 + w - 1): t = 2
                c.put(x, y, STONE[t], STONE, "step%d" % i)
    ivy(c, L + 2, yb - 150, L + 36, yb + 2, 5)
    cs = (R - 40, yb - 18)
    for y in range(cs[1], cs[1] + 16):
        for x in range(cs[0], cs[0] + 30):
            t = 1
            if y == cs[1] or x == cs[0]: t = 0
            if x == cs[0] + 29 or y == cs[1] + 15: t = 3
            c.put(x, y, STONE[t], STONE, "corner")
    c.put(cs[0], cs[1], STONE[3], STONE); c.put(cs[0] + 1, cs[1], STONE[2], STONE); c.put(cs[0] + 29, cs[1] + 15, STONE[4], STONE)
    for xx in range(cs[0] + 4, cs[0] + 26, 4): c.hline(xx, xx + 3, cs[1] + 7, STONE[3], STONE)
    c.put(cs[0] + 9, cs[1] + 12, STONE[3], STONE); c.put(cs[0] + 19, cs[1] + 3, STONE[2], STONE)
    for i, bx in enumerate((pl - 38, pr + 10, L + 46, L + 150, R - 180, R - 76)):
        shrub(c, bx, yb + 4, 28, seed=bx, flowers=[MAT["blossom"][1], WH[0]] if i < 2 else None)
    c.inner_edges(); c.outline()
    return c.image(), dict(anchor=(cx, yb + 12), lights=lights, door=(cx, yb - 7), steps=yb + 45)

def present(im, scale, bg=(232, 236, 226, 255), pad=20):
    bb = im.getbbox(); im = im.crop(bb)
    out = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), bg)
    out.alpha_composite(im, (pad, pad))
    return out.resize((out.width * scale, out.height * scale), Image.NEAREST), bb

if __name__ == "__main__":
    from PIL import Image
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp"
    os.makedirs(out, exist_ok=True)
    which = sys.argv[2].split(",") if len(sys.argv) > 2 else ["a", "b"]
    for name, f in (("a", option_a), ("b", option_b), ("a_large", option_a_large)):
        if name not in which: continue
        im, meta = f()
        bb = im.getbbox(); raw = im.crop(bb)
        raw.save(os.path.join(out, "option_%s_sprite.png" % name))
        ax, ay = meta["anchor"]
        open(os.path.join(out, "option_%s_anchor.txt" % name), "w").write("%d %d\n" % (ax - bb[0], ay - bb[1]))
        p, _ = present(im, 3)
        p.save(os.path.join(out, "option_%s.png" % name))
        print(name, raw.size, ax - bb[0], ay - bb[1])
