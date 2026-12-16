"""Buildings and landmarks for Crystal Hollow v3, drawn in 3/4 top-down view.
Every building is (front wall) + (roof seen from above). The footprint collider covers the roof depth."""
from kit import *
from props import S, fin

def window(sp, x, y, w, h, frame="white", lit=False, shutters=None, box=None):
    sp.box(x - 1, y - 1, x + w + 1, y + h + 1, frame)
    g = PAL["gold"] if lit else PAL["glass"]
    sp.r(x, y, x + w, y + h, g[1]); sp.r(x, y, x + w, y + 2, g[2])
    sp.line((x + 1, y + h - 2), (x + min(w, h) - 2, y + 2), g[0])
    sp.vl(x + w // 2, y, y + h, C(frame, 2)); sp.hl(x, x + w, y + h // 2, C(frame, 2))
    if shutters:
        sp.box(x - 5, y - 1, x - 1, y + h + 1, shutters); sp.box(x + w + 1, y - 1, x + w + 5, y + h + 1, shutters)
    if box:
        sp.box(x - 2, y + h + 1, x + w + 2, y + h + 4, "wood")
        for i in range(x - 1, x + w + 1, 3):
            sp.p(i, y + h, C(box, 1)); sp.p(i + 1, y + h - 1, C(box, 0))

def door(sp, x, y, w, h, m="darkwood", frame="cream", arch=False, double=False, glass=False):
    sp.box(x - 2, y - 2, x + w + 2, y + h, frame)
    sp.r(x, y, x + w, y + h, C(m, 1)); sp.vl(x, y, y + h, C(m, 0)); sp.vl(x + w - 1, y, y + h, C(m, 2))
    if arch:
        sp.el(x - 2, y - w // 2 - 2, x + w + 2, y + w // 2 + 2, C(frame, 1))
        sp.el(x, y - w // 2, x + w, y + w // 2, C(m, 1))
    if double: sp.vl(x + w // 2, y, y + h, C(m, 3))
    if glass:
        sp.r(x + 2, y + 3, x + w // 2 - 1, y + h - 4, C("glass", 1)); sp.r(x + w // 2 + 1, y + 3, x + w - 2, y + h - 4, C("glass", 1))
        sp.vl(x + 3, y + 4, y + 10, C("glass", 0))
    else:
        sp.p(x + w - 4 if not double else x + w // 2 - 3, y + h // 2 + 2, C("gold", 0))
    sp.r(x - 4, y + h, x + w + 4, y + h + 3, C("stone", 1)); sp.hl(x - 4, x + w + 4, y + h, C("stone", 0))

def shingles(sp, x0, y0, x1, y1, m, row=6):
    rp = PAL[m]
    sp.r(x0, y0, x1, y1, rp[1])
    for k, y in enumerate(range(y0 + row - 1, y1, row)):
        sp.hl(x0, x1, y, rp[2])
        off = 0 if k % 2 else 4
        for x in range(x0 + off, x1, 8): sp.vl(x, y - row + 2, y, rp[2])
    sp.hl(x0, x1, y0, rp[0]); sp.hl(x0, x1, y0 + 1, rp[0])
    sp.r(x0, y1 - 3, x1, y1, rp[3])

def bricks(sp, x0, y0, x1, y1, m, bh=6, bw=12):
    rp = PAL[m]
    sp.r(x0, y0, x1, y1, rp[1])
    for k, y in enumerate(range(y0 + bh - 1, y1, bh)):
        sp.hl(x0, x1, y, rp[2])
        off = 0 if k % 2 else bw // 2
        for x in range(x0 + off, x1, bw): sp.vl(x, y - bh + 1, y, rp[2])

def siding(sp, x0, y0, x1, y1, m, row=5):
    rp = PAL[m]
    sp.r(x0, y0, x1, y1, rp[1])
    for y in range(y0 + row - 1, y1, row): sp.hl(x0, x1, y, rp[2])

def flat_roof(sp, x0, y0, x1, y1, m="stone", lip="cream"):
    sp.r(x0, y0, x1, y1, C(m, 1))
    sp.box(x0, y0, x1, y0 + 4, lip); sp.box(x0, y0, x0 + 4, y1, lip); sp.box(x1 - 4, y0, x1, y1, lip)
    sp.r(x0, y1 - 5, x1, y1, C(lip, 1)); sp.hl(x0, x1, y1 - 5, C(lip, 0)); sp.hl(x0, x1, y1 - 1, C(lip, 2))
    sp.r(x0 + 4, y0 + 4, x1 - 4, y0 + 6, C(m, 2))

def ac_unit(sp, x, y):
    sp.box(x, y, x + 18, y + 12, "iron"); sp.el(x + 3, y + 2, x + 13, y + 11, C("iron", 2))
    sp.line((x + 5, y + 6), (x + 11, y + 6), C("iron", 0)); sp.r(x + 14, y + 3, x + 17, y + 10, C("iron", 2))

def vent(sp, x, y):
    sp.box(x, y, x + 8, y + 8, "iron"); sp.hl(x + 1, x + 7, y + 3, C("iron", 3)); sp.hl(x + 1, x + 7, y + 5, C("iron", 3))

def awning(sp, x0, x1, y, h, m1, m2="white", scallop=True):
    for i, x in enumerate(range(x0, x1, 8)):
        m = m1 if i % 2 == 0 else m2
        sp.r(x, y, min(x + 8, x1), y + h, C(m, 1)); sp.hl(x, min(x + 8, x1), y, C(m, 0))
        if scallop: sp.el(x, y + h - 3, min(x + 8, x1), y + h + 3, C(m, 2 if m != "white" else 1))
    sp.hl(x0, x1, y + h - 1, C(m1, 3))

def plaque(sp, cx, y, label, m="teal", txt="white", font=F5, pad=5):
    w = text_w(label, font) + pad * 2; h = len(font["A"]) + 6
    sp.box(cx - w // 2, y, cx - w // 2 + w, y + h, m); sp.frame(cx - w // 2, y, cx - w // 2 + w, y + h, C(m, 3))
    text_c(sp, cx, y + 3, label, C(txt, 0), font, 1, C(m, 3))

def bldg(im, w, foot_d, door_x=None, col=None, sh_pad=6):
    """anchor at bottom centre of the front wall; collider = footprint; shadow = flat oval under the front"""
    ww, hh = im.width, im.height
    ax, ay = ww // 2, hh - 1
    c = col or (-w // 2 + 2, -foot_d, w - 4, foot_d - 2)
    return S(im, ax, ay, ("rect", -w // 2 - 2, -foot_d + 8, w + sh_pad + 4, foot_d + 2), c)

# ------------------------------------------------------------------ houses
def house(variant=0):
    W, WALL, RD = 160, 60, 70
    roofm = ["terra", "teal", "slate", "terra", "navy"][variant % 5]
    wallm = ["cream", "white", "sand", "cream", "white"][variant % 5]
    sp = Spr(W, WALL + RD + 18)
    top = 18
    # chimney
    cx = 112 if variant % 2 == 0 else 30
    sp.box(cx, 0, cx + 14, top + 22, "stone"); sp.r(cx - 2, 0, cx + 16, 4, C("stone", 2))
    # roof: front slope seen from above, ridge at top
    shingles(sp, 0, top, W, top + RD, roofm)
    sp.r(0, top, 4, top + RD, C(roofm, 0)); sp.r(W - 4, top, W, top + RD, C(roofm, 2))
    # dormer
    if variant % 3 != 2:
        dx = 62
        sp.box(dx, top + 26, dx + 36, top + RD - 2, wallm)
        sp.poly([(dx - 4, top + 28), (dx + 18, top + 12), (dx + 40, top + 28)], C(roofm, 2))
        sp.poly([(dx - 4, top + 28), (dx + 18, top + 12), (dx + 18, top + 28)], C(roofm, 0))
        window(sp, dx + 10, top + 34, 16, 14, "white", lit=variant % 2 == 1)
    y0 = top + RD
    sp.box(0, y0, W, y0 + WALL, wallm)
    if wallm == "sand": siding(sp, 1, y0 + 1, W - 1, y0 + WALL - 1, wallm)
    sp.r(0, y0, W, y0 + 4, C(roofm, 3))
    sp.r(0, y0 + WALL - 7, W, y0 + WALL, C("stone", 2)); sp.hl(0, W, y0 + WALL - 7, C("stone", 1))
    shut = ["teal", "red", "navy", "gold", "teal"][variant % 5]
    window(sp, 22, y0 + 16, 22, 20, "white", shutters=shut, box="rose" if variant % 2 == 0 else "gold")
    window(sp, W - 44, y0 + 16, 22, 20, "white", shutters=shut, box="rose" if variant % 2 == 0 else "gold")
    door(sp, W // 2 - 12, y0 + 14, 24, 39, m=["red", "darkwood", "teal", "navy", "darkwood"][variant % 5], frame="white")
    sp.box(W // 2 - 3, y0 + 7, W // 2 + 3, y0 + 12, "gold")
    return bldg(ink_edges(sp.im), W, 76)

def supermarket():
    W, WALL, RD = 288, 84, 66
    sp = Spr(W, WALL + RD + 26)
    top = 26
    flat_roof(sp, 0, top, W, top + RD, "stone", "white")
    ac_unit(sp, 30, top + 16); ac_unit(sp, 58, top + 14); vent(sp, 230, top + 20); vent(sp, 244, top + 20)
    # solar panels
    for i in range(4):
        x = 110 + i * 26
        sp.box(x, top + 14, x + 22, top + 40, "navy")
        for k in range(1, 4): sp.hl(x + 1, x + 21, top + 14 + k * 6, C("navy", 3))
        sp.vl(x + 11, top + 15, top + 39, C("navy", 3))
    # sign on roof edge
    sp.box(84, 2, 204, top + 12, "emerald" if "emerald" in PAL else "leaf")
    sp.box(84, 2, 204, top + 12, "leaf"); sp.frame(84, 2, 204, top + 12, C("leaf", 3))
    text_c(sp, 144, 9, "SUPERMARKET", C("white", 0), F5, 1, C("leaf", 3))
    sp.p(92, 12, C("gold", 0)); sp.p(196, 12, C("gold", 0))
    y0 = top + RD
    sp.box(0, y0, W, y0 + WALL, "cream")
    sp.r(0, y0, W, y0 + 6, C("leaf", 2)); sp.hl(0, W, y0, C("leaf", 1))
    awning(sp, 4, W - 4, y0 + 6, 12, "leaf")
    # glass storefront
    sp.box(12, y0 + 26, W - 12, y0 + WALL - 8, "iron")
    for i, x in enumerate(range(16, W - 16, 32)):
        sp.r(x, y0 + 30, x + 28, y0 + WALL - 10, C("glass", 1)); sp.r(x, y0 + 30, x + 28, y0 + 33, C("glass", 2))
        sp.line((x + 3, y0 + WALL - 13), (x + 14, y0 + 33), C("glass", 0))
        # shelves seen inside
        for k in range(2):
            yy = y0 + 46 + k * 12
            sp.hl(x + 2, x + 26, yy, C("wood", 2))
            for j in range(x + 3, x + 25, 4): sp.r(j, yy - 4, j + 3, yy, C(["red", "gold", "leaf", "orange"][(i + j + k) % 4], 1))
    door(sp, W // 2 - 20, y0 + 32, 40, 44, m="iron", frame="leaf", double=True, glass=True)
    sp.r(0, y0 + WALL - 6, W, y0 + WALL, C("stone", 2)); sp.hl(0, W, y0 + WALL - 6, C("stone", 1))
    return bldg(ink_edges(sp.im), W, 72)

def tool_shop():
    W, WALL, RD = 224, 76, 64
    sp = Spr(W, WALL + RD + 40)
    top = 40
    sp.box(176, 2, 196, top + 30, "stone"); sp.r(174, 0, 198, 5, C("iron", 2)); sp.r(178, 0, 194, 2, C("orange", 1))
    shingles(sp, 0, top, W, top + RD, "slate")
    sp.r(0, top, 4, top + RD, C("slate", 0)); sp.r(W - 4, top, W, top + RD, C("slate", 2))
    y0 = top + RD
    bricks(sp, 0, y0, W, y0 + WALL, "stone", 8, 16)
    sp.vl(0, y0, y0 + WALL, C("stone", 0)); sp.vl(W - 1, y0, y0 + WALL, C("stone", 3))
    sp.r(0, y0, W, y0 + 4, C("slate", 3))
    # timber band and hanging sign
    sp.box(0, y0 + 4, W, y0 + 12, "darkwood")
    plaque(sp, W // 2, y0 + 14, "TOOL SHOP", "darkwood", "gold")
    # forge window glowing
    window(sp, 22, y0 + 32, 30, 24, "darkwood", lit=True)
    window(sp, W - 52, y0 + 32, 30, 24, "darkwood", lit=False)
    door(sp, W // 2 - 14, y0 + 30, 28, 40, m="darkwood", frame="stone", arch=True)
    # tool rack on wall
    for i, x in enumerate([66, 76, 140, 150]):
        sp.vl(x, y0 + 30, y0 + 54, C("wood", 2)); sp.vl(x + 1, y0 + 30, y0 + 54, C("wood", 1))
        if i % 2 == 0: sp.poly([(x - 4, y0 + 30), (x + 6, y0 + 28), (x + 2, y0 + 33)], C("iron", 0))
        else: sp.r(x - 2, y0 + 28, x + 4, y0 + 32, C("iron", 1))
    sp.r(0, y0 + WALL - 6, W, y0 + WALL, C("stone", 3)); sp.hl(0, W, y0 + WALL - 6, C("stone", 2))
    return bldg(ink_edges(sp.im), W, 70)

def town_hall():
    W = 448
    sp = Spr(W, 330)
    # wings
    for wx in (0, 300):
        flat_roof(sp, wx, 150, wx + 148, 210, "teal", "cream")
        sp.box(wx, 210, wx + 148, 300, "cream")
        sp.r(wx, 210, wx + 148, 216, C("cream", 2))
        for k in range(3):
            window(sp, wx + 18 + k * 42, 226, 22, 30, "white", lit=False)
            sp.el(wx + 16 + k * 42, 218, wx + 42 + k * 42, 234, C("cream", 3)); sp.el(wx + 18 + k * 42, 220, wx + 40 + k * 42, 234, C("glass", 2))
        sp.r(wx, 290, wx + 148, 300, C("stone", 2)); sp.hl(wx, wx + 148, 290, C("stone", 1))
        sp.box(wx, 264, wx + 148, 270, "cream")
    # central block
    flat_roof(sp, 140, 118, 308, 168, "teal", "cream")
    # dome
    sp.el(170, 40, 278, 150, C("teal", 2)); sp.el(170, 40, 272, 144, C("teal", 1)); sp.el(184, 50, 220, 84, C("teal", 0))
    for x in range(184, 268, 14): sp.vl(x, 60, 140, C("teal", 2))
    sp.r(166, 120, 282, 132, C("cream", 1)); sp.hl(166, 282, 120, C("cream", 0)); sp.hl(166, 282, 131, C("cream", 2))
    # crystal spire
    sp.poly([(224, 0), (234, 14), (234, 50), (214, 50), (214, 14)], C("cyan", 2))
    sp.poly([(224, 0), (224, 50), (214, 50), (214, 14)], C("cyan", 1)); sp.vl(216, 14, 48, C("cyan", 0))
    sp.r(208, 48, 240, 54, C("gold", 1)); sp.hl(208, 240, 48, C("gold", 0))
    # clock drum
    sp.box(150, 168, 298, 196, "cream")
    sp.el(206, 146, 242, 182, C("gold", 2)); sp.el(208, 148, 240, 180, C("white", 0))
    sp.line((224, 164), (224, 152), INK); sp.line((224, 164), (233, 164), INK)
    # pediment
    sp.poly([(138, 200), (224, 160), (310, 200)], C("cream", 1)); sp.poly([(138, 200), (224, 160), (224, 200)], C("cream", 0))
    sp.hl(138, 310, 200, C("cream", 3)); sp.poly([(214, 180), (224, 172), (234, 180), (224, 194)], C("cyan", 1))
    sp.box(140, 200, 308, 300, "cream")
    sp.r(140, 200, 308, 208, C("cream", 2))
    plaque(sp, 224, 210, "TOWN HALL", "teal", "white")
    # columns
    for x in range(150, 300, 26):
        sp.r(x, 228, x + 12, 292, C("white", 1)); sp.vl(x, 228, 292, C("white", 0)); sp.vl(x + 10, 228, 292, C("white", 2)); sp.vl(x + 11, 228, 292, C("white", 3))
        sp.box(x - 2, 224, x + 14, 229, "white"); sp.box(x - 2, 288, x + 14, 293, "white")
    door(sp, 206, 246, 36, 46, m="teal", frame="gold", arch=True, double=True)
    # steps
    for k in range(4):
        sp.box(160 - k * 8, 300 + k * 7, 288 + k * 8, 307 + k * 7, "white")
    # banners
    for x in (100, 330):
        sp.box(x, 226, x + 18, 262, "teal"); sp.poly([(x, 262), (x + 9, 256), (x + 18, 262), (x + 18, 268), (x + 9, 262), (x, 268)], C("teal", 1))
        sp.poly([(x + 9, 234), (x + 14, 242), (x + 9, 252), (x + 4, 242)], C("cyan", 0))
        sp.r(x - 2, 224, x + 20, 228, C("gold", 1))
    return S(ink_edges(sp.im), W // 2 + 1, 329, ("rect", -W // 2 - 2, -160, W + 8, 140), None)

def arena():
    """Crystal Arena: oval stadium seen from above-front, pitch, tiered seats, floodlights"""
    W, H = 576, 492
    sp = Spr(W, H)
    cx, cy = W // 2, 230
    RX, RY = 280, 190
    # outer roof ring and front wall
    sp.el(cx - RX, cy - RY + 10, cx + RX, cy + RY + 60, C("cream", 3))  # wall depth
    sp.el(cx - RX, cy - RY + 4, cx + RX, cy + RY + 54, C("cream", 2))
    sp.el(cx - RX, cy - RY, cx + RX, cy + RY, C("cream", 1))
    sp.el(cx - RX + 4, cy - RY + 2, cx + RX - 10, cy + RY - 12, C("cream", 0))
    sp.el(cx - RX + 10, cy - RY + 8, cx + RX - 10, cy + RY - 8, C("cream", 1))
    # tiers
    for i, (m, k) in enumerate([("teal", 18), ("cream", 36), ("teal", 50), ("cream", 66), ("teal", 80), ("white", 96)]):
        sp.el(cx - RX + k, cy - RY + k * 0.68, cx + RX - k, cy + RY - k * 0.68, C(m, 2 if i % 2 == 0 else 1))
        sp.el(cx - RX + k + 2, cy - RY + k * 0.68 + 2, cx + RX - k - 2, cy + RY - k * 0.68, C(m, 1 if i % 2 == 0 else 0))
    # crowd dots on teal tiers
    import math
    for ring, k in enumerate([26, 58, 88]):
        rx, ry = RX - k, RY - k * 0.68
        n = int(rx / 5)
        for j in range(n):
            a = j / n * 2 * math.pi
            x = cx + math.cos(a) * rx; y = cy + math.sin(a) * ry
            col = [C("red", 1), C("gold", 1), C("navy", 1), C("white", 0), C("rose", 1), C("orange", 1)][(j * 7 + ring) % 6]
            sp.r(int(x), int(y), int(x) + 2, int(y) + 2, col)
    # pitch
    PRX, PRY = RX - 110, RY - 80
    sp.el(cx - PRX, cy - PRY, cx + PRX, cy + PRY, C("grass", 2))
    sp.el(cx - PRX + 2, cy - PRY + 2, cx + PRX - 2, cy + PRY - 2, C("grass", 1))
    for i in range(-PRX, PRX, 24):
        sp.r(cx + i, cy - PRY + 6, cx + i + 12, cy + PRY - 6, C("grass2", 1))
    sp.el(cx - PRX + 2, cy - PRY + 2, cx + PRX - 2, cy + PRY - 2, None) if False else None
    # re-mask stripes inside pitch ellipse
    a = np.array(sp.im)
    yy, xx = np.mgrid[0:H, 0:W]
    out = ((xx - cx) / (PRX - 2)) ** 2 + ((yy - cy) / (PRY - 2)) ** 2 > 1
    inner = ((xx - cx) / (PRX + 40)) ** 2 + ((yy - cy) / (PRY + 30)) ** 2 <= 1
    strip = np.all(a[:, :, :3] == np.array(C("grass2", 1)[:3]), axis=2) & out & inner
    a[strip] = C("grass", 2)
    sp.im = Image.fromarray(a); sp.d = ImageDraw.Draw(sp.im)
    lw = C("white", 0)
    sp.r(cx - 110, cy - 60, cx + 110, cy - 59, lw); sp.r(cx - 110, cy + 59, cx + 110, cy + 60, lw)
    sp.r(cx - 110, cy - 60, cx - 109, cy + 60, lw); sp.r(cx + 109, cy - 60, cx + 110, cy + 60, lw)
    sp.r(cx, cy - 60, cx + 1, cy + 60, lw)
    sp.d.ellipse([cx - 18, cy - 14, cx + 18, cy + 14], outline=lw)
    for s in (-1, 1):
        bx = cx + s * 110
        sp.d.rectangle([min(bx, bx - s * 26), cy - 26, max(bx, bx - s * 26), cy + 26], outline=lw)
        sp.r(bx + (s * 1 if s > 0 else -4), cy - 9, bx + (s * 4 if s > 0 else -1), cy + 9, C("white", 1))
    # scoreboard at the back
    sp.box(cx - 54, 20, cx + 54, 64, "navy"); sp.frame(cx - 54, 20, cx + 54, 64, C("navy", 3))
    sp.r(cx - 48, 26, cx + 48, 58, INK)
    text_c(sp, cx - 22, 30, "CRY", C("cyan", 1), F5); text_c(sp, cx + 22, 30, "MIN", C("gold", 1), F5)
    text_c(sp, cx - 22, 44, "3", C("white", 0), F5); text_c(sp, cx + 22, 44, "2", C("white", 0), F5)
    sp.r(cx - 2, 46, cx + 2, 48, C("white", 1))
    sp.box(cx - 40, 64, cx - 34, 80, "iron"); sp.box(cx + 34, 64, cx + 40, 80, "iron")
    # front facade arches along the bottom curve
    for j in range(-9, 10):
        x = cx + j * 26
        t = (x - cx) / RX
        if abs(t) > 0.92: continue
        ybot = cy + RY * math.sqrt(1 - t * t)
        y = int(ybot + 10)
        sp.el(x - 8, y + 6, x + 8, y + 22, C("cream", 3)); sp.r(x - 8, y + 14, x + 8, y + 40, C("cream", 3))
        sp.el(x - 6, y + 8, x + 6, y + 20, INK if False else C("darkwood", 3)); sp.r(x - 6, y + 14, x + 6, y + 40, C("darkwood", 3))
    # main gate
    gy = cy + RY + 6
    sp.box(cx - 52, gy - 10, cx + 52, gy + 52, "cream")
    sp.el(cx - 30, gy + 4, cx + 30, gy + 44, C("gold", 2)); sp.el(cx - 26, gy + 8, cx + 26, gy + 40, C("darkwood", 3))
    sp.r(cx - 26, gy + 24, cx + 26, gy + 52, C("darkwood", 3)); sp.r(cx - 30, gy + 24, cx - 26, gy + 52, C("gold", 2)); sp.r(cx + 26, gy + 24, cx + 30, gy + 52, C("gold", 2))
    plaque(sp, cx, gy - 20, "CRYSTAL ARENA", "navy", "gold")
    # floodlight towers
    for fx, fy in [(cx - RX + 40, cy - RY + 30), (cx + RX - 40, cy - RY + 30), (cx - RX + 26, cy + 60), (cx + RX - 26, cy + 60)]:
        sp.box(fx - 3, fy - 10, fx + 3, fy + 54, "iron")
        sp.box(fx - 14, fy - 26, fx + 14, fy - 8, "iron")
        for k in range(3):
            sp.r(fx - 11 + k * 8, fy - 23, fx - 5 + k * 8, fy - 11, C("cyan", 0)); sp.p(fx - 10 + k * 8, fy - 22, C("white", 0))
    # banners on the outer wall
    for j, x in enumerate([cx - 200, cx - 120, cx + 120, cx + 200]):
        t = (x - cx) / RX; y = int(cy + RY * math.sqrt(1 - t * t)) - 4
        m = ["teal", "gold", "gold", "teal"][j]
        sp.box(x - 7, y + 8, x + 7, y + 34, m); sp.poly([(x - 7, y + 34), (x, y + 29), (x + 7, y + 34), (x + 7, y + 38), (x, y + 33), (x - 7, y + 38)], C(m, 1))
        sp.poly([(x, y + 13), (x + 4, y + 19), (x, y + 26), (x - 4, y + 19)], C("white", 0))
    im = ink_edges(sp.im)
    return S(im, W // 2 + 1, gy + 53, ("ellipse", 0, -RY + 20 - 30, RX + 6, RY + 10), (-RX + 20, -RY * 2 + 30, RX * 2 - 40, RY * 2 - 34))


def town_hall_v2():
    W, H = 576, 430
    sp = Spr(W, H)
    base = 400  # top of the steps / front wall base line
    # ---- wings (two floors)
    for wx, flip in ((0, 0), (376, 1)):
        ww = 200
        flat_roof(sp, wx, 196, wx + ww, 252, "teal", "cream")
        for k in range(3):
            x = wx + 30 + k * 56
            sp.box(x, 206, x + 30, 232, "glass"); sp.hl(x + 1, x + 29, 219, C("glass", 2)); sp.vl(x + 15, 207, 231, C("glass", 2))
        sp.box(wx, 252, wx + ww, base, "cream")
        sp.r(wx, 252, wx + ww, 258, C("cream", 2))
        sp.box(wx, 316, wx + ww, 322, "cream")
        for k in range(4):
            x = wx + 18 + k * 46
            window(sp, x, 268, 22, 32, "white")
            sp.el(x - 2, 260, x + 24, 278, C("cream", 3)); sp.el(x, 262, x + 22, 278, C("glass", 2)); sp.vl(x + 11, 262, 278, C("white", 2))
            window(sp, x, 334, 22, 40, "white")
        sp.r(wx, base - 12, wx + ww, base, C("stone", 2)); sp.hl(wx, wx + ww, base - 12, C("stone", 1))
        # corner pavilion with a small dome
        px = wx + (ww - 56 if flip else 0)
        sp.box(px, 170, px + 56, 252, "cream"); sp.r(px, 170, px + 56, 176, C("cream", 2))
        sp.el(px + 4, 128, px + 52, 186, C("teal", 2)); sp.el(px + 4, 128, px + 49, 182, C("teal", 1)); sp.el(px + 12, 134, px + 26, 150, C("teal", 0))
        sp.r(px, 168, px + 56, 176, C("cream", 1)); sp.hl(px, px + 56, 168, C("cream", 0))
        sp.poly([(px + 28, 114), (px + 33, 124), (px + 28, 134), (px + 23, 124)], C("cyan", 1)); sp.p(px + 27, 120, C("white", 0))
        window(sp, px + 18, 196, 20, 30, "white", lit=True)
    # ---- central block
    cx = W // 2
    flat_roof(sp, 176, 150, 400, 214, "teal", "cream")
    # dome drum and dome
    sp.box(206, 150, 370, 204, "cream")
    for x in range(214, 366, 20): sp.r(x, 160, x + 8, 196, C("cream", 2)); sp.r(x + 1, 161, x + 7, 195, C("glass", 2))
    sp.el(204, 40, 372, 190, C("teal", 2)); sp.el(204, 40, 366, 184, C("teal", 1)); sp.el(222, 52, 268, 98, C("teal", 0))
    for x in range(220, 362, 18): sp.vl(x, 64, 168, C("teal", 2))
    sp.r(198, 146, 378, 160, C("cream", 1)); sp.hl(198, 378, 146, C("cream", 0)); sp.hl(198, 378, 159, C("cream", 2))
    # lantern + crystal spire
    sp.box(272, 30, 304, 52, "cream"); sp.r(276, 34, 284, 48, C("glass", 2)); sp.r(292, 34, 300, 48, C("glass", 2))
    sp.r(268, 26, 308, 32, C("gold", 1)); sp.hl(268, 308, 26, C("gold", 0))
    sp.poly([(cx, 0), (cx + 12, 14), (cx + 12, 28), (cx - 12, 28), (cx - 12, 14)], C("cyan", 2))
    sp.poly([(cx, 0), (cx, 28), (cx - 12, 28), (cx - 12, 14)], C("cyan", 1)); sp.vl(cx - 10, 14, 27, C("cyan", 0)); sp.p(cx - 4, 6, C("white", 0))
    # clock
    sp.el(cx - 22, 166, cx + 22, 210, C("gold", 2)); sp.el(cx - 19, 169, cx + 19, 207, C("white", 0))
    for a in range(12):
        import math
        x = cx + int(round(math.cos(a / 6 * math.pi) * 15)); y = 188 + int(round(math.sin(a / 6 * math.pi) * 15)); sp.p(x, y, C("white", 3))
    sp.line((cx, 188), (cx, 175), INK); sp.line((cx, 188), (cx + 10, 188), INK)
    # pediment
    sp.poly([(168, 250), (cx, 204), (408, 250)], C("cream", 1)); sp.poly([(168, 250), (cx, 204), (cx, 250)], C("cream", 0))
    sp.poly([(184, 246), (cx, 212), (392, 246)], C("cream", 2)); sp.poly([(190, 244), (cx, 216), (386, 244)], C("cream", 1))
    sp.hl(168, 408, 250, C("cream", 3))
    sp.poly([(cx - 12, 232), (cx, 220), (cx + 12, 232), (cx, 244)], C("cyan", 1)); sp.poly([(cx - 12, 232), (cx, 220), (cx, 244)], C("cyan", 0))
    for x in (cx - 50, cx + 34):
        sp.r(x, 232, x + 16, 236, C("gold", 1))
    # front wall
    sp.box(176, 250, 400, base, "cream")
    sp.r(176, 250, 400, 258, C("cream", 2))
    plaque(sp, cx, 260, "TOWN HALL", "teal", "white")
    for x in range(186, 392, 34):
        sp.r(x, 284, x + 16, 390, C("white", 1)); sp.vl(x, 284, 390, C("white", 0)); sp.vl(x + 13, 284, 390, C("white", 2)); sp.vl(x + 15, 284, 390, C("white", 3))
        for y in range(296, 388, 12): sp.p(x + 4, y, C("white", 2))
        sp.box(x - 3, 280, x + 19, 286, "white"); sp.box(x - 3, 386, x + 19, 392, "white")
    door(sp, cx - 24, 322, 48, 66, m="teal", frame="gold", arch=True, double=True)
    window(sp, 226, 316, 18, 30, "white", lit=True); window(sp, 332, 316, 18, 30, "white", lit=True)
    # steps
    for k in range(5):
        sp.box(196 - k * 10, base + k * 6, 380 + k * 10, base + 6 + k * 6, "white")
        sp.hl(196 - k * 10, 380 + k * 10, base + k * 6 + 5, C("white", 2))
    # banners on the wings
    for x in (150, 408):
        sp.box(x, 270, x + 20, 316, "teal"); sp.poly([(x, 316), (x + 10, 309), (x + 20, 316), (x + 20, 324), (x + 10, 317), (x, 324)], C("teal", 1))
        sp.poly([(x + 10, 280), (x + 16, 290), (x + 10, 302), (x + 4, 290)], C("cyan", 0)); sp.p(x + 9, 286, C("white", 0))
        sp.r(x - 3, 266, x + 23, 271, C("gold", 1))
    return S(ink_edges(sp.im), W // 2 + 1, base + 1, ("rect", -W // 2 - 2, -170, W + 8, 172), (-W // 2 + 4, -176, W - 8, 170))

