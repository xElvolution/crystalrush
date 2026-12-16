"""More landmarks: exchange, guild hall, cart station, gazebo, stalls and the three gates."""
import math
from kit import *
from props import S, fin
from buildings import window, door, shingles, bricks, siding, flat_roof, ac_unit, vent, awning, plaque, bldg

def exchange():
    W = 320
    sp = Spr(W, 270)
    # flat roof with gold trim and big crystal emblem
    flat_roof(sp, 0, 70, W, 140, "stone", "white")
    vent(sp, 24, 90); vent(sp, 38, 90); ac_unit(sp, 260, 88)
    # pediment
    sp.poly([(20, 150), (160, 92), (300, 150)], C("white", 1)); sp.poly([(20, 150), (160, 92), (160, 150)], C("white", 0))
    sp.hl(20, 300, 150, C("white", 3))
    sp.poly([(146, 128), (160, 108), (174, 128), (160, 146)], C("gold", 2)); sp.poly([(146, 128), (160, 108), (160, 146)], C("gold", 1))
    # giant floating crystal sign on the roof
    cx = 160
    sp.r(cx - 3, 40, cx + 3, 96, C("iron", 2))
    sp.poly([(cx, 0), (cx + 22, 26), (cx, 60), (cx - 22, 26)], C("cyan", 2))
    sp.poly([(cx, 0), (cx, 60), (cx - 22, 26)], C("cyan", 1)); sp.poly([(cx - 3, 8), (cx - 3, 30), (cx - 16, 26)], C("cyan", 0))
    sp.box(0, 150, W, 266, "white")
    sp.r(0, 150, W, 160, C("white", 2))
    plaque(sp, W // 2, 162, "CRYSTAL EXCHANGE", "gold", "white")
    for x in range(22, W - 20, 34):
        if abs(x + 6 - W // 2) < 30: continue
        sp.r(x, 184, x + 12, 254, C("white", 1)); sp.vl(x, 184, 254, C("white", 0)); sp.vl(x + 10, 184, 254, C("white", 2)); sp.vl(x + 11, 184, 254, C("white", 3))
        sp.box(x - 2, 180, x + 14, 185, "white"); sp.box(x - 2, 250, x + 14, 255, "white")
    # ticker board left and right of door
    for bx in (40, 214):
        sp.box(bx, 196, bx + 66, 226, "navy"); sp.r(bx + 3, 199, bx + 63, 223, INK)
        for k in range(3):
            y = 202 + k * 7
            text(sp, bx + 6, y, ["CRY", "GLD", "ORE"][k], C("white", 0), F3)
            up = (k + bx) % 2 == 0
            sp.poly([(bx + 26, y + 4), (bx + 29, y), (bx + 32, y + 4)] if up else [(bx + 26, y), (bx + 29, y + 4), (bx + 32, y)], C("leaf", 0) if up else C("red", 0))
            text(sp, bx + 36, y, ["+12", "+3", "-1"][k] if True else "", C("leaf", 0) if up else C("red", 0), F3)
    door(sp, W // 2 - 20, 210, 40, 50, m="gold", frame="white", double=True, glass=True)
    for k in range(2): sp.box(110 - k * 8, 262 + k * 4, 210 + k * 8, 266 + k * 4, "white")
    return bldg(ink_edges(sp.im), W, 120)

def guild_hall():
    W = 320
    sp = Spr(W, 280)
    top = 70
    # towers
    for tx in (0, 256):
        sp.box(tx, 40, tx + 64, 270, "stone"); bricks(sp, tx + 1, 100, tx + 63, 268, "stone", 8, 16)
        sp.poly([(tx - 4, 44), (tx + 32, 0), (tx + 68, 44)], C("navy", 2)); sp.poly([(tx - 4, 44), (tx + 32, 0), (tx + 32, 44)], C("navy", 1))
        for y in range(10, 44, 6): sp.hl(tx + 32 - (y * 36 // 44) + 2, tx + 32 + (y * 36 // 44) - 2, y, C("navy", 3))
        sp.r(tx, 44, tx + 64, 50, C("stone", 3))
        window(sp, tx + 24, 120, 16, 24, "darkwood", lit=True); window(sp, tx + 24, 180, 16, 24, "darkwood")
        sp.el(tx + 24, 112, tx + 40, 128, C("darkwood", 1)); sp.el(tx + 26, 114, tx + 38, 128, C("gold", 1))
        sp.box(tx + 28, 0, tx + 30, 10, "iron")
    shingles(sp, 64, top, 256, top + 76, "navy")
    sp.r(64, top + 76, 256, top + 82, C("darkwood", 2))
    sp.box(64, top + 82, 256, 270, "cream")
    # timber frame
    for x in range(64, 257, 32): sp.box(x, top + 82, x + 5, 270, "darkwood")
    sp.box(64, top + 130, 256, top + 136, "darkwood")
    # emblem shield with crossed pickaxes
    cx = 160
    sp.poly([(cx - 22, top + 6), (cx + 22, top + 6), (cx + 22, top + 30), (cx, top + 48), (cx - 22, top + 30)], C("gold", 2))
    sp.poly([(cx - 18, top + 10), (cx + 18, top + 10), (cx + 18, top + 29), (cx, top + 43), (cx - 18, top + 29)], C("red", 1))
    sp.line((cx - 12, top + 34), (cx + 10, top + 14), C("wood", 0), 2); sp.line((cx + 12, top + 34), (cx - 10, top + 14), C("wood", 0), 2)
    sp.poly([(cx + 4, top + 12), (cx + 16, top + 18), (cx + 12, top + 12)], C("iron", 0)); sp.poly([(cx - 4, top + 12), (cx - 16, top + 18), (cx - 12, top + 12)], C("iron", 0))
    plaque(sp, cx, top + 88, "MINERS GUILD", "red", "gold")
    window(sp, 86, top + 106, 18, 18, "darkwood", lit=True); window(sp, 216, top + 106, 18, 18, "darkwood", lit=True)
    window(sp, 86, top + 150, 18, 30, "darkwood"); window(sp, 216, top + 150, 18, 30, "darkwood")
    door(sp, cx - 18, top + 146, 36, 54, m="darkwood", frame="stone", arch=True, double=True)
    for x in (122, 190):
        sp.box(x, top + 142, x + 10, top + 176, "red"); sp.poly([(x, top + 176), (x + 5, top + 171), (x + 10, top + 176), (x + 10, top + 180), (x + 5, top + 175), (x, top + 180)], C("red", 2))
        sp.p(x + 5, top + 150, C("gold", 0)); sp.p(x + 4, top + 151, C("gold", 0)); sp.p(x + 6, top + 151, C("gold", 0))
    return bldg(ink_edges(sp.im), W, 110)

def station():
    """Cart station: a canopy over a platform with a ticket kiosk and departure board"""
    W = 320
    sp = Spr(W, 170)
    # platform
    sp.box(0, 120, W, 168, "stone"); sp.r(0, 160, W, 168, C("stone", 3)); sp.hl(0, W, 120, C("stone", 0))
    for x in range(0, W, 32): sp.vl(x, 121, 160, C("stone", 2))
    sp.r(0, 156, W, 158, C("gold", 1))
    for x in range(4, W, 12): sp.r(x, 156, x + 6, 158, INK)
    # posts
    for x in (20, 110, 204, 294):
        sp.box(x, 52, x + 6, 150, "iron"); sp.r(x - 2, 146, x + 8, 150, C("iron", 2))
    # canopy roof
    sp.box(0, 20, W, 58, "teal")
    for x in range(0, W, 16): sp.vl(x, 22, 54, C("teal", 2))
    sp.r(0, 54, W, 60, C("teal", 3)); sp.hl(0, W, 20, C("teal", 0))
    for x in range(0, W, 12): sp.el(x, 56, x + 12, 64, C("teal", 2))
    # sign
    plaque(sp, W // 2, 0, "CART STATION", "navy", "gold")
    # departure board
    sp.box(124, 72, 196, 108, "navy"); sp.r(127, 75, 193, 105, INK)
    text(sp, 131, 79, "MINE", C("gold", 1), F3); text(sp, 167, 79, "2 MIN", C("leaf", 0), F3)
    text(sp, 131, 89, "DEEP", C("gold", 1), F3); text(sp, 167, 89, "9 MIN", C("leaf", 0), F3)
    sp.hl(130, 190, 100, C("cyan", 2))
    # kiosk
    sp.box(232, 74, 286, 148, "cream"); sp.box(228, 66, 290, 76, "red"); sp.r(240, 86, 278, 110, C("glass", 1)); sp.r(240, 86, 278, 89, C("glass", 2))
    text_c(sp, 259, 68, "TICKETS", C("white", 0), F3)
    # benches on platform
    for x in (36, 160):
        sp.box(x, 126, x + 36, 132, "wood"); sp.box(x, 134, x + 36, 138, "wood"); sp.r(x + 2, 138, x + 5, 144, C("iron", 2)); sp.r(x + 31, 138, x + 34, 144, C("iron", 2))
    return S(ink_edges(sp.im), W // 2 + 1, 169, ("rect", -W // 2 - 2, -50, W + 8, 52), (-W // 2 + 2, -46, W - 4, 22))

def mine_cart(m="cyan"):
    sp = Spr(40, 34)
    for cx, top, hw in [(12, 0, 5), (22, 2, 6), (31, 5, 4)]:
        sp.poly([(cx, top), (cx + hw, top + 5), (cx + hw, 16), (cx - hw, 16), (cx - hw, top + 5)], C(m, 2))
        sp.poly([(cx, top), (cx, 16), (cx - hw, 16), (cx - hw, top + 5)], C(m, 1)); sp.vl(cx - hw + 1, top + 5, 15, C(m, 0))
    sp.poly([(0, 12), (40, 12), (36, 28), (4, 28)], C("iron", 1)); sp.hl(0, 40, 12, C("iron", 0)); sp.hl(2, 38, 16, C("iron", 2))
    sp.r(6, 18, 34, 20, C("darkwood", 1)); sp.r(6, 22, 34, 24, C("darkwood", 1))
    for x in (6, 26): sp.el(x, 26, x + 9, 34, C("iron", 3)); sp.el(x + 2, 28, x + 7, 33, C("iron", 1))
    return fin(sp, 20, 34, (0, 0, 18, 3), (-18, -8, 36, 8))

def gazebo():
    W = 128
    sp = Spr(W, 126)
    sp.el(0, 98, W, 126, C("cream", 2)); sp.el(0, 96, W, 122, C("cream", 0))
    for x in (12, 40, 84, 112):
        sp.box(x - 3, 52, x + 3, 112 if x in (12, 112) else 116, "white")
    sp.r(10, 92, W - 10, 96, C("white", 2)); 
    sp.poly([(0, 56), (W // 2, 0), (W, 56)], C("teal", 2)); sp.poly([(0, 56), (W // 2, 0), (W // 2, 56)], C("teal", 1))
    for k in range(1, 5):
        y = k * 11; hw = y * W // 112
        sp.hl(W // 2 - hw + 2, W // 2 + hw - 2, y, C("teal", 3))
    sp.r(0, 54, W, 60, C("white", 1)); sp.hl(0, W, 59, C("white", 2))
    for x in range(0, W, 10): sp.el(x, 58, x + 10, 64, C("white", 1))
    sp.poly([(W // 2, -1), (W // 2 + 5, 8), (W // 2, 14), (W // 2 - 5, 8)], C("cyan", 0))
    return S(ink_edges(sp.im), W // 2 + 1, 120, ("ellipse", 0, -10, W // 2 + 2, 12), (-W // 2 + 6, -26, W - 12, 18))

def stall(kind="fruit"):
    W = 96
    sp = Spr(W, 86)
    m = {"fruit": "red", "fish": "navy", "gems": "purple"}[kind]
    for x in (4, W - 8): sp.box(x, 24, x + 4, 80, "darkwood")
    sp.box(0, 52, W, 84, "wood"); sp.hl(0, W, 60, C("wood", 2)); sp.hl(0, W, 70, C("wood", 2))
    awning(sp, 0, W, 10, 16, m)
    sp.poly([(0, 10), (W // 2, 0), (W, 10)], C(m, 1)); sp.poly([(0, 10), (W // 2, 0), (W // 2, 10)], C(m, 0))
    for i, x in enumerate(range(6, W - 10, 14)):
        if kind == "fruit":
            mm = ["red", "orange", "leaf", "gold", "rose", "red"][i % 6]
            sp.box(x, 40, x + 12, 53, "wood")
            for k in range(3): sp.el(x + 1 + k * 3, 36, x + 6 + k * 3, 42, C(mm, 1)); sp.p(x + 2 + k * 3, 37, C(mm, 0))
        elif kind == "fish":
            sp.box(x, 44, x + 12, 53, "white")
            sp.el(x + 1, 38, x + 11, 44, C("glass", 1)); sp.poly([(x + 10, 41), (x + 13, 37), (x + 13, 45)], C("glass", 2)); sp.p(x + 3, 40, INK)
        else:
            cm = ["cyan", "violet", "gold", "rose"][i % 4]
            sp.box(x, 46, x + 12, 53, "navy")
            sp.poly([(x + 6, 34), (x + 10, 40), (x + 6, 46), (x + 2, 40)], C(cm, 1)); sp.poly([(x + 6, 34), (x + 6, 46), (x + 2, 40)], C(cm, 0))
    return S(ink_edges(sp.im), W // 2 + 1, 85, ("rect", -W // 2, -10, W + 6, 12), (-W // 2 + 2, -26, W - 4, 24))

def gate_arch(label, m="wood", roofm="teal"):
    """signposted town gate used for the Dock and Farm exits (spans a 4 tile road)"""
    W = 176
    sp = Spr(W, 110)
    for x in (0, W - 20):
        sp.box(x, 30, x + 20, 108, "stone"); bricks(sp, x + 1, 40, x + 19, 106, "stone", 8, 10)
        sp.box(x - 2, 26, x + 22, 34, "stone")
        sp.box(x + 4, 6, x + 16, 26, "stone"); sp.box(x + 6, 10, x + 14, 22, "gold"); sp.r(x + 8, 12, x + 12, 20, C("white", 0))
    sp.box(14, 30, W - 14, 52, m); sp.hl(14, W - 14, 38, C(m, 2)); sp.hl(14, W - 14, 46, C(m, 2))
    plaque(sp, W // 2, 34, label, roofm, "white", F5, 6)
    return S(ink_edges(sp.im), W // 2 + 1, 109, None, None)

def mine_arch():
    W = 192
    sp = Spr(W, 150)
    # rock mountain mass
    sp.poly([(0, 150), (14, 60), (52, 26), (96, 6), (140, 22), (176, 52), (192, 150)], C("rock", 2))
    sp.poly([(0, 150), (14, 60), (52, 26), (96, 6), (96, 150)], C("rock", 1))
    sp.poly([(20, 70), (52, 34), (80, 22), (60, 50)], C("rock", 0))
    for x, y, w in [(30, 100, 18), (150, 92, 16), (120, 40, 14), (40, 132, 12)]:
        sp.hl(x, x + w, y, C("rock", 3)); sp.hl(x + 2, x + w - 2, y + 1, C("rock", 3))
    # crystals in the rock
    for x, y, mm in [(28, 78, "cyan"), (162, 70, "violet"), (140, 118, "cyan")]:
        sp.poly([(x, y - 10), (x + 5, y - 3), (x + 5, y + 6), (x - 5, y + 6), (x - 5, y - 3)], C(mm, 2)); sp.poly([(x, y - 10), (x, y + 6), (x - 5, y + 6), (x - 5, y - 3)], C(mm, 1))
    # timber frame mouth
    sp.el(44, 62, 148, 150, C("cave", 3)); sp.r(44, 106, 148, 150, C("cave", 3))
    sp.el(52, 72, 140, 150, INK)
    sp.box(42, 70, 56, 150, "darkwood"); sp.box(136, 70, 150, 150, "darkwood"); sp.box(34, 62, 158, 76, "darkwood")
    plaque(sp, W // 2, 46, "CRYSTAL MINE", "darkwood", "gold")
    sp.box(60, 92, 66, 100, "gold"); sp.r(61, 94, 65, 98, C("white", 0))
    sp.box(126, 92, 132, 100, "gold"); sp.r(127, 94, 131, 98, C("white", 0))
    return S(ink_edges(sp.im), W // 2 + 1, 149, ("rect", -W // 2, -14, W + 4, 16), None)

def well():
    sp = Spr(44, 56)
    sp.el(2, 32, 42, 56, C("stone", 3)); sp.r(2, 38, 42, 50, C("stone", 1)); sp.el(2, 28, 42, 46, C("stone", 0)); sp.el(7, 31, 37, 43, C("water", 2))
    for x in (4, 36): sp.box(x, 6, x + 4, 40, "darkwood")
    sp.poly([(0, 10), (22, 0), (44, 10)], C("terra", 1)); sp.poly([(0, 10), (22, 0), (22, 10)], C("terra", 0))
    sp.r(8, 12, 36, 14, C("darkwood", 1)); sp.box(18, 14, 26, 24, "wood")
    return fin(sp, 22, 55, (0, 0, 21, 4), (-20, -12, 40, 12))
