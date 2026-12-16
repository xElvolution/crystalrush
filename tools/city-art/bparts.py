"""Building facades for the first city. Every function returns (Canvas, meta).

meta: anchor = sprite pixel that sits on the world anchor (bottom centre of the front wall),
solid = collision rect relative to the anchor, door = interaction rect, lights, sortY offset.
Light from the upper left, roofs seen from the south in 3/4 view.
"""
import math
from pix import *

def mul(c, f):
    return (int(c[0]*f[0]), int(c[1]*f[1]), int(c[2]*f[2]), c[3])

SHADOW = (0.62, 0.62, 0.74)

def darken(c, shape, f=SHADOW):
    for p in shape:
        if p in c.col: c.col[p] = mul(c.col[p], f)

def speckle(c, x0, y0, x1, y1, ramp, seed, rate=0.05):
    r = rng(seed)
    for y in range(y0, y1):
        for x in range(x0, x1):
            if r.random() < rate:
                c.put(x, y, ramp[0] if r.random() < 0.45 else ramp[2], ramp)

def wall_plaster(c, x0, y0, x1, y1, ramp, seed=1):
    c.fill(rect(x0, y0, x1, y1), ramp, grp="wall")
    speckle(c, x0, y0, x1, y1, ramp, seed, 0.04)

def wall_stone(c, x0, y0, x1, y1, ramp, bh=7, bw=(10, 17), seed=2, grp="wall"):
    r = rng(seed)
    y = y0; row = 0
    while y < y1:
        h = min(bh, y1 - y)
        x = x0 - (r.randint(0, bw[0]) if row % 2 else 0)
        while x < x1:
            w = r.randint(*bw)
            xa, xb = max(x, x0), min(x + w, x1)
            if xb > xa:
                base = 1 if r.random() < 0.7 else (2 if r.random() < 0.5 else 0)
                for yy in range(y, y + h):
                    for xx in range(xa, xb):
                        t = base
                        if yy == y: t = max(base - 1, 0)
                        if yy == y + h - 2 or xx == xb - 2: t = min(base + 1, 2)
                        if yy == y + h - 1 or xx == xb - 1: t = 3
                        c.put(xx, yy, ramp[t], ramp, grp)
            x += w
        y += h; row += 1

def wall_planks(c, x0, y0, x1, y1, ramp, ph=5, seed=3, grp="wall"):
    r = rng(seed)
    for y in range(y0, y1):
        k = (y - y0) % ph
        for x in range(x0, x1):
            t = 0 if k == 0 else (3 if k == ph - 1 else (2 if k == ph - 2 else 1))
            c.put(x, y, ramp[t], ramp, grp)
    for yy in range(y0, y1, ph):
        for _ in range(max(1, (x1 - x0) // 40)):
            jx = r.randint(x0 + 4, x1 - 4)
            for y in range(yy, min(yy + ph - 1, y1)): c.put(jx, y, ramp[3], ramp, grp)
    speckle(c, x0, y0, x1, y1, ramp, seed + 7, 0.02)

def beam(c, x0, y0, x1, y1, ramp, grp="timber"):
    """Axis aligned timber beam with a lit top/left edge."""
    for y in range(y0, y1):
        for x in range(x0, x1):
            t = 1
            if x == x0 or y == y0: t = 0
            if x == x1 - 1 or y == y1 - 1: t = 2
            c.put(x, y, ramp[t], ramp, grp)

def brace(c, a, b, ramp, w=2):
    c.fill(capsule(a, b, w * 0.5 + 0.2, w * 0.5 + 0.2), ramp, grp="timber")

def window(c, x, y, w, h, frame, arch=False, mull=True, shutters=None, box=None, glass=None, warm=False, sill=True):
    glass = glass or MAT["glass"]
    def inside(xx, yy):
        if not arch: return True
        r = w / 2.0; cy = y + r
        if yy >= cy: return True
        return (xx + 0.5 - (x + r)) ** 2 + (yy + 0.5 - cy) ** 2 <= r * r
    outer = {(xx, yy): 1 for yy in range(y, y + h) for xx in range(x, x + w) if inside(xx, yy)}
    c.fill(outer, frame, grp="frame")
    for (xx, yy) in outer:
        if xx == x or yy == min(p[1] for p in outer if p[0] == xx): c.put(xx, yy, frame[0], frame)
        if xx == x + w - 1: c.put(xx, yy, frame[2], frame)
    gx0, gy0, gx1, gy1 = x + 2, y + 2, x + w - 2, y + h - 2
    for yy in range(gy0, gy1):
        for xx in range(gx0, gx1):
            if not inside(xx, yy - 1) or not inside(xx, yy): continue
            d = (xx - gx0) + (yy - gy0)
            t = 2
            if 3 <= d <= 5 or d == 8: t = 0 if d != 8 else 1
            if yy >= gy1 - 2: t = 3
            col = glass[t]
            if warm and t >= 2: col = (232, 176, 96, 255) if t == 2 else (196, 128, 70, 255)
            c.put(xx, yy, col, glass, "glass")
    if mull:
        mx = x + w // 2
        for yy in range(gy0, gy1):
            if inside(mx, yy): c.put(mx - (0 if w % 2 else 1), yy, frame[1], frame)
        my = gy0 + (gy1 - gy0) // 2 if not arch else y + w // 2 + 1
        for xx in range(gx0, gx1): c.put(xx, my, frame[1], frame)
    if sill:
        for xx in range(x - 2, x + w + 2):
            c.put(xx, y + h, frame[0], frame); c.put(xx, y + h + 1, frame[2], frame)
        c.hline(x - 1, x + w + 1, y + h + 2, mul(frame[3], (0.9, 0.9, 0.9)), frame)
    if shutters is not None:
        sw = max(4, w // 2 - 1)
        for sx in (x - sw - 1, x + w + 1):
            for yy in range(y + (2 if arch else 0), y + h):
                for xx in range(sx, sx + sw):
                    t = 1 if (xx - sx) % 3 else 2
                    if yy == y + (2 if arch else 0): t = 0
                    if xx == sx + sw - 1: t = 2
                    c.put(xx, yy, shutters[t], shutters, "shutter")
            c.put(sx + sw // 2, y + h // 2, shutters[3], shutters)
    if box is not None:
        bx0, bx1, by = x - 2, x + w + 2, y + h + 2
        beam(c, bx0, by, bx1, by + 4, MAT["wood"], grp="box")
        r = rng(x * 7 + y)
        cols = box
        for xx in range(bx0, bx1):
            c.put(xx, by - 1, MAT["leaf"][2 if xx % 2 else 1], MAT["leaf"])
            if r.random() < 0.55:
                c.put(xx, by - 2, MAT["leaf"][1], MAT["leaf"])
            if r.random() < 0.38:
                cc = cols[r.randint(0, len(cols) - 1)]
                c.put(xx, by - 2 - r.randint(0, 1), cc, MAT["leaf"])

def door(c, x, y, w, h, ramp, frame=None, arch=False, double=False, knob=None, studs=False, window_top=False):
    frame = frame or MAT["timber"]
    def inside(xx, yy):
        if not arch: return True
        r = w / 2.0; cy = y + r
        if yy >= cy: return True
        return (xx + 0.5 - (x + r)) ** 2 + (yy + 0.5 - cy) ** 2 <= r * r
    sh = {(xx, yy): 1 for yy in range(y, y + h) for xx in range(x, x + w) if inside(xx, yy)}
    c.fill(sh, frame, grp="doorframe")
    for (xx, yy) in sh:
        if xx < x + 2 or xx >= x + w - 2 or not inside(xx, yy - 2):
            t = 0 if (xx < x + 2) else 2
            c.put(xx, yy, frame[t], frame)
            continue
        k = (xx - x - 2)
        pw = 4
        t = 1
        if k % pw == 0: t = 0
        if k % pw == pw - 1: t = 2
        if yy >= y + h - 2: t = 3
        c.put(xx, yy, ramp[t], ramp, "door")
    if double:
        mx = x + w // 2
        for yy in range(y + 2, y + h): 
            if inside(mx, yy - 2): c.put(mx, yy, ramp[3], ramp); c.put(mx - 1, yy, ramp[2], ramp)
    if studs:
        for yy in range(y + 10, y + h - 4, 7):
            for xx in range(x + 4, x + w - 3, 5):
                if inside(xx, yy - 2): c.put(xx, yy, MAT["gold"][1], MAT["gold"])
    if window_top and arch:
        r = w / 2.0
        for yy in range(y + 2, int(y + r)):
            for xx in range(x + 3, x + w - 3):
                if inside(xx, yy - 2) and (xx + 0.5 - (x + r)) ** 2 + (yy + 0.5 - (y + r)) ** 2 <= (r - 3) ** 2:
                    g = MAT["glass"]; t = 0 if (xx - x + yy - y) % 7 < 2 else 2
                    c.put(xx, yy, g[t], g)
    kc = knob or MAT["gold"]
    ky = y + h // 2 + 2
    if double:
        c.put(x + w // 2 - 3, ky, kc[0], kc); c.put(x + w // 2 + 2, ky, kc[0], kc)
    else:
        c.put(x + w - 5, ky, kc[0], kc); c.put(x + w - 5, ky + 1, kc[2], kc)

def roof(c, x0, y0, x1, y1, ramp, inset=0, row=6, shingle=7, ridge=True, seed=4, fascia=None):
    h = y1 - y0
    r = rng(seed)
    pts = {}
    for y in range(y0, y1):
        f = 1 - (y - y0) / max(h - 1, 1)
        a = x0 + int(round(inset * f)); b = x1 - int(round(inset * f))
        for x in range(a, b): pts[(x, y)] = (a, b)
    for (x, y), (a, b) in pts.items():
        k = (y - y1) % row        # rows counted from the eave
        rowi = (y1 - 1 - y) // row
        off = (rowi % 2) * (shingle // 2)
        sx = (x - x0 + off) % shingle
        t = 1
        if k == row - 1: t = 0
        if sx == shingle - 1: t = 2
        if k == 0: t = 3
        # hips: left lit, right shaded
        if inset and x < a + max(2, int(inset * 0.9 * (1 - (y - y0) / h))) + 1: t = max(t - 1, 0) if t < 3 else 2
        if inset and x >= b - max(2, int(inset * 0.9 * (1 - (y - y0) / h))) - 1: t = min(t + 1, 3)
        if r.random() < 0.03 and t == 1: t = 2
        c.put(x, y, ramp[t], ramp, "roof")
    if ridge:
        a = x0 + inset; b = x1 - inset
        for x in range(a, b):
            c.put(x, y0, ramp[0], ramp); c.put(x, y0 + 1, ramp[1], ramp); c.put(x, y0 + 2, ramp[2], ramp)
            if (x - a) % 6 == 0: c.put(x, y0 + 1, ramp[2], ramp)
    fr = fascia or ramp
    for x in range(x0, x1):
        c.put(x, y1, fr[2], fr); c.put(x, y1 + 1, fr[3], fr)

def eave_shadow(c, x0, x1, y, depth=4):
    darken(c, {(x, yy) for x in range(x0, x1) for yy in range(y, y + depth)}, (0.7, 0.68, 0.78))

def plinth(c, x0, x1, y0, y1, ramp=None):
    wall_stone(c, x0, y0, x1, y1, ramp or MAT["stone"], bh=y1 - y0, bw=(12, 20), seed=x0 + y0, grp="plinth")

def chimney(c, x, y, w, h, ramp):
    wall_stone(c, x, y, x + w, y + h, ramp, bh=4, bw=(4, 7), seed=x, grp="chimney")
    beam(c, x - 1, y - 3, x + w + 1, y, MAT["stone"], grp="chimneycap")

def lantern_wall(c, x, y):
    """Small wall lantern; returns its light centre."""
    iron = MAT["iron"]; g = MAT["gold"]
    c.put(x, y - 3, iron[1], iron); c.put(x + 1, y - 3, iron[1], iron)
    for yy in range(y - 2, y + 4):
        for xx in range(x - 1, x + 3):
            edge = xx in (x - 1, x + 2) or yy in (y - 2, y + 3)
            c.put(xx, yy, iron[2] if edge else (g[0] if yy < y + 1 else g[1]), iron if edge else g)
    return (x + 0.5, y + 1)

def sign_board(c, x, y, w, h, label, board=None, trim=None, txt=(255, 240, 200, 255), shadow=None, font=FONT, ty=None):
    board = board or MAT["wood"]; trim = trim or MAT["gold"]
    beam(c, x, y, x + w, y + h, trim, grp="signtrim")
    for yy in range(y + 1, y + h - 1):
        for xx in range(x + 1, x + w - 1):
            k = (yy - y - 1) % 4
            t = 1 if k else 0
            if yy == y + h - 2: t = 2
            c.put(xx, yy, board[t], board, "sign")
    tw = text_width(label, font)
    th = len(font[label[0]])
    text(c, x + (w - tw) // 2, y + ((h - th) // 2 if ty is None else ty), label, txt, shadow or board[4], font=font)
