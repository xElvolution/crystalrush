#!/usr/bin/env python3
"""Small pixel scenes behind each starter card on the onboarding screen: mine, dock and field.
Hand-placed crisp pixel art with the game palette, 1px ink outlines and hue-shifted shading.
Output: public/city/v3/ui/bd_<id>.png (192x128)."""
import os, math
from PIL import Image
from kit import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "v3", "ui")
W, H = 192, 128

def hsh(*a):
    v = 2166136261
    for x in a: v = ((v ^ (int(x) & 0xffffffff)) * 16777619) & 0xffffffff
    return v

def crystal(sp, cx, base, h, m="cyan", w=None):
    w = w or max(4, h // 3)
    rp = PAL[m]
    sp.poly([(cx - w, base), (cx - w + 1, base - h + w), (cx, base - h), (cx + w, base - h + w + 1), (cx + w - 1, base)], rp[1])
    sp.poly([(cx - w + 1, base - 1), (cx - w + 2, base - h + w), (cx, base - h + 1), (cx, base - 1)], rp[0])
    sp.poly([(cx + 1, base - 1), (cx + 1, base - h + 2), (cx + w - 1, base - h + w + 1), (cx + w - 2, base - 1)], rp[2])
    sp.vl(cx - w + 2, base - h + w + 2, base - 3, rp[0])

def outlined(fn):
    """draw a prop on its own layer and stamp it with an ink outline"""
    lay = Spr(W, H)
    fn(lay)
    return outline(lay.im)

def mine():
    sp = Spr(W, H)
    # cave rock wall with blocky strata
    sp.r(0, 0, W, H, C("cave", 1))
    for k, y in enumerate(range(0, H, 12)):
        sp.hl(0, W, y, C("cave", 2))
        off = 0 if k % 2 else 9
        for x in range(off, W, 18):
            sp.vl(x, y + 1, y + 12, C("cave", 2))
            v = hsh(x, y) % 4
            if v == 0: sp.r(x + 3, y + 3, x + 10, y + 6, C("cave", 0))
            elif v == 1: sp.r(x + 4, y + 4, x + 12, y + 9, C("rock", 3))
    # cracks
    for (x, y) in [(30, 18), (120, 10), (160, 40), (70, 30)]:
        sp.line((x, y), (x + 5, y + 6), C("cave", 3)); sp.line((x + 5, y + 6), (x + 3, y + 12), C("cave", 3))
    # floor
    fy = 92
    sp.r(0, fy, W, H, C("rock", 2))
    sp.hl(0, W, fy, C("cave", 3)); sp.hl(0, W, fy + 1, C("rock", 1))
    for y in range(fy + 6, H, 8):
        sp.hl(0, W, y, C("rock", 3))
    for i in range(60):
        x = hsh(i, 1) % W; y = fy + 3 + hsh(i, 2) % (H - fy - 4)
        sp.p(x, y, C("rock", 1 if i % 2 else 3))
    # rails going back
    for x in range(0, W, 12): sp.r(x, 112, x + 8, 115, C("darkwood", 1))
    sp.r(0, 108, W, 110, C("iron", 1)); sp.hl(0, W, 108, C("iron", 0))
    sp.r(0, 118, W, 120, C("iron", 1)); sp.hl(0, W, 118, C("iron", 0))
    # timber supports
    def support(x):
        sp.r(x, 8, x + 8, fy + 2, C("wood", 2)); sp.vl(x + 1, 8, fy + 2, C("wood", 1)); sp.vl(x + 6, 8, fy + 2, C("darkwood", 1))
        for y in range(16, fy, 14): sp.hl(x + 2, x + 6, y, C("wood", 3))
    beam = outlined(lambda l: (l.r(8, 4, 184, 12, C("wood", 1)), l.hl(8, 184, 4, C("wood", 0)), l.hl(8, 184, 11, C("wood", 3)), support_l(l)))
    def props(l):
        support_l(l)
    sp.im.alpha_composite(beam)
    # hanging lantern
    def lantern(l):
        l.vl(150, 12, 22, C("iron", 3)); l.r(145, 22, 156, 34, C("iron", 2)); l.r(147, 24, 154, 32, C("gold", 1)); l.p(149, 26, C("gold", 0))
        l.r(144, 20, 157, 23, C("iron", 3)); l.r(144, 34, 157, 36, C("iron", 3))
    sp.im.alpha_composite(outlined(lantern))
    # crystals in the walls and floor
    def gems(l):
        crystal(l, 24, 70, 30, "cyan", 8); crystal(l, 38, 72, 18, "cyan", 5)
        crystal(l, 168, 60, 34, "violet", 9); crystal(l, 156, 62, 16, "violet", 5)
        crystal(l, 96, 30, 14, "cyan", 4)
        # ore veins
        for (x, y) in [(60, 40), (66, 46), (72, 38), (128, 52), (134, 58)]:
            l.r(x, y, x + 5, y + 4, C("orange", 2)); l.p(x + 1, y + 1, C("gold", 1))
    sp.im.alpha_composite(outlined(gems))
    # mine cart on the rails
    def cart(l):
        x, y = 62, 84
        l.poly([(x, y), (x + 50, y), (x + 45, y + 22), (x + 5, y + 22)], C("iron", 2)); l.poly([(x, y), (x + 50, y), (x + 49, y + 4), (x + 1, y + 4)], C("iron", 1))
        l.hl(x + 3, x + 47, y + 12, C("iron", 3)); l.vl(x + 25, y + 4, y + 21, C("iron", 3))
        for i, (gx, m) in enumerate([(8, "cyan"), (18, "violet"), (28, "cyan"), (36, "gold")]):
            crystal(l, x + gx, y + 2, 10 + (i % 2) * 4, m, 4)
        for wx in (x + 12, x + 38):
            l.el(wx - 5, y + 20, wx + 5, y + 30, C("iron", 3)); l.el(wx - 3, y + 22, wx + 3, y + 28, C("iron", 1)); l.p(wx, y + 25, C("iron", 3))
    sp.im.alpha_composite(outlined(cart))
    # pickaxe leaning on the support
    def pick(l):
        l.line((170, 122), (180, 84), C("wood", 1), 2)
        l.poly([(166, 86), (180, 80), (192, 86), (190, 90), (180, 85), (168, 90)], C("iron", 1)); l.line((168, 87), (180, 82), C("iron", 0))
    sp.im.alpha_composite(outlined(pick))
    # pebbles
    for (x, y) in [(20, 104), (140, 100), (48, 124), (126, 122)]:
        sp.el(x, y, x + 6, y + 4, C("rock", 1)); sp.p(x + 1, y + 1, C("rock", 0))
    return sp.im

def support_l(l):
    for x in (14, 100, 176):
        l.r(x, 10, x + 8, 94, C("wood", 2)); l.vl(x + 1, 10, 94, C("wood", 1)); l.vl(x + 6, 10, 94, C("darkwood", 1))
        for y in range(20, 92, 14): l.hl(x + 2, x + 6, y, C("wood", 3))
        l.poly([(x - 4, 18), (x, 10), (x + 2, 18)], C("wood", 2)); l.poly([(x + 6, 18), (x + 8, 10), (x + 12, 18)], C("wood", 2))

def dock():
    sp = Spr(W, H)
    # sky-lit water
    sp.r(0, 0, W, H, C("water", 1))
    for y in range(0, H, 2):
        if y % 6 == 0: sp.r(0, y, W, y + 1, C("water", 2))
    for i in range(46):
        x = hsh(i, 7) % (W - 10); y = hsh(i, 9) % H
        sp.hl(x, x + 4 + i % 4, y, C("water", 0))
    # wooden pier along the bottom and right
    def planks(l, x0, y0, x1, y1):
        l.r(x0, y0, x1, y1, C("wood", 1))
        for y in range(y0 + 7, y1, 8): l.hl(x0, x1, y, C("wood", 2)); l.hl(x0, x1, y + 1, C("wood", 0))
        for k, y in enumerate(range(y0, y1, 8)):
            off = 0 if k % 2 else 16
            for x in range(x0 + off, x1, 32): l.vl(x, y + 1, min(y + 7, y1), C("wood", 2))
        for k, y in enumerate(range(y0 + 3, y1, 8)):
            for x in range(x0 + 4 + (k % 2) * 16, x1, 32): l.p(x, y, C("darkwood", 2))
    pier = Spr(W, H)
    planks(pier, 0, 86, W, H)
    pier.r(0, 84, W, 88, C("wood", 0)); pier.hl(0, W, 88, C("darkwood", 1))
    pier.r(0, 124, W, 128, C("darkwood", 2))
    sp.im.alpha_composite(pier.im)
    # pier edge shadow on water
    sp.r(0, 80, W, 84, C("water", 3))
    # moored rowing boat
    import outskirts as O
    b = O.boat().im
    sp.im.alpha_composite(b, (46, 22))
    b2 = O.boat2().im
    sp.im.alpha_composite(b2, (128, 34))
    # posts with rope
    def posts(l):
        for x in (12, 176):
            l.r(x, 62, x + 9, 92, C("darkwood", 1)); l.vl(x + 1, 62, 92, C("wood", 1)); l.r(x - 1, 60, x + 10, 64, C("darkwood", 2)); l.hl(x - 1, x + 10, 60, C("wood", 1))
            l.r(x - 1, 70, x + 10, 73, C("sand", 1)); l.r(x - 1, 75, x + 10, 77, C("sand", 2))
    sp.im.alpha_composite(outlined(posts))
    # props on the pier: barrel, fish crate, bucket, net pile
    def props(l):
        l.r(24, 96, 42, 122, C("wood", 1)); l.vl(25, 96, 122, C("wood", 0)); l.vl(40, 96, 122, C("wood", 2))
        l.el(24, 92, 42, 100, C("wood", 0)); l.el(27, 94, 39, 99, C("wood", 2))
        l.r(24, 102, 42, 105, C("iron", 2)); l.r(24, 114, 42, 117, C("iron", 2))
        l.box(150, 98, 176, 120, "wood")
        for i, x in enumerate(range(152, 174, 7)):
            l.el(x, 94 + (i % 2), x + 8, 100 + (i % 2), C("cyan", 2)); l.poly([(x + 7, 95), (x + 10, 93), (x + 10, 99)], C("cyan", 2)); l.p(x + 2, 96, C("cave", 3))
        l.r(54, 104, 66, 120, C("iron", 1)); l.vl(55, 104, 120, C("iron", 0)); l.el(54, 101, 66, 107, C("water", 1)); l.el(56, 102, 64, 106, C("water", 2))
    sp.im.alpha_composite(outlined(props))
    # lily pads
    for (x, y) in [(6, 30), (30, 60), (170, 14)]:
        sp.el(x, y, x + 12, y + 6, C("leaf", 2)); sp.el(x + 1, y, x + 10, y + 4, C("leaf", 1)); sp.p(x + 8, y + 2, C("leaf", 0))
    return sp.im

def farm():
    sp = Spr(W, H)
    # grass with tufts
    sp.r(0, 0, W, H, C("grass", 1))
    for i in range(90):
        x = hsh(i, 3) % W; y = hsh(i, 5) % H
        sp.vl(x, y, y + 2, C("grass", 2)); sp.p(x + 1, y - 1, C("grass", 0))
    # distant pine row
    def pine(l, cx, base, hgt):
        l.r(cx - 2, base - 6, cx + 2, base, C("darkwood", 1))
        for k in range(4):
            yy = base - 6 - k * (hgt // 5)
            hw = (hgt // 3) - k * 2
            l.poly([(cx - hw, yy), (cx, yy - hgt // 3), (cx + hw, yy)], C("pine", 1))
            l.poly([(cx - hw, yy), (cx, yy - hgt // 3), (cx, yy)], C("pine", 0))
            l.hl(cx - hw + 1, cx + hw - 1, yy - 1, C("pine", 2))
    row = outlined(lambda l: [pine(l, x, 34, 40) for x in range(-4, W + 10, 18)])
    sp.im.alpha_composite(row)
    # red barn with silo on the right back
    def barn(l):
        x0, y0 = 128, 8
        l.poly([(x0, y0 + 16), (x0 + 26, y0), (x0 + 52, y0 + 16)], C("red", 2)); l.poly([(x0, y0 + 16), (x0 + 26, y0), (x0 + 26, y0 + 16)], C("red", 1))
        l.r(x0, y0 + 16, x0 + 52, y0 + 44, C("red", 1)); 
        for x in range(x0 + 4, x0 + 52, 6): l.vl(x, y0 + 17, y0 + 43, C("red", 2))
        l.r(x0 + 18, y0 + 24, x0 + 34, y0 + 44, C("white", 1)); l.r(x0 + 20, y0 + 26, x0 + 32, y0 + 44, C("red", 2))
        l.line((x0 + 20, y0 + 26), (x0 + 32, y0 + 43), C("white", 1)); l.line((x0 + 32, y0 + 26), (x0 + 20, y0 + 43), C("white", 1))
        l.box(x0 + 22, y0 + 6, x0 + 30, y0 + 13, "white")
        # silo
        sx = x0 + 54
        l.r(sx, y0 + 8, sx + 16, y0 + 44, C("red", 1)); l.vl(sx + 1, y0 + 8, y0 + 44, C("red", 0)); l.vl(sx + 13, y0 + 8, y0 + 44, C("red", 2))
        for y in range(y0 + 14, y0 + 44, 6): l.hl(sx, sx + 16, y, C("red", 3))
        l.el(sx - 1, y0 + 1, sx + 17, y0 + 13, C("stone", 2)); l.el(sx + 1, y0 + 2, sx + 14, y0 + 10, C("stone", 1))
    sp.im.alpha_composite(outlined(barn))
    # sandy path
    sp.poly([(0, 50), (70, 44), (120, 52), (192, 46), (192, 62), (120, 66), (70, 58), (0, 64)], C("sand", 1))
    for i in range(40):
        x = hsh(i, 11) % W; y = 48 + hsh(i, 13) % 14
        sp.p(x, y, C("sand", 2 if i % 2 else 0))
    # tilled soil beds with rounded edges
    def bed(x0, y0, x1, y1):
        sp.r(x0 + 2, y0, x1 - 2, y1, C("soil", 1)); sp.r(x0, y0 + 2, x1, y1 - 2, C("soil", 1))
        sp.hl(x0 + 2, x1 - 2, y0, C("soil", 0)); sp.hl(x0 + 2, x1 - 2, y1 - 1, C("soil", 3))
        for y in range(y0 + 5, y1 - 2, 6):
            sp.hl(x0 + 3, x1 - 3, y, C("soil", 2)); sp.hl(x0 + 3, x1 - 3, y + 1, C("soil", 0))
        for i in range((x1 - x0) // 3):
            x = x0 + 3 + hsh(i, x0) % (x1 - x0 - 6); y = y0 + 2 + hsh(i, y0) % (y1 - y0 - 4)
            sp.p(x, y, C("soil", 3))
    bed(6, 70, 92, 124)
    bed(102, 72, 186, 124)
    # crops: carrots left, wheat right? sprouts and ripe
    def crops(l):
        for (bx0, bx1, kind) in [(6, 92, "carrot"), (102, 186, "wheat")]:
            for y in (84, 98, 112):
                for x in range(bx0 + 12, bx1 - 6, 16):
                    if kind == "carrot":
                        l.r(x - 2, y - 2, x + 3, y + 1, C("orange", 1)); l.p(x - 2, y - 2, C("orange", 0))
                        l.poly([(x - 4, y - 9), (x, y - 2), (x + 4, y - 10)], C("leaf", 1)); l.vl(x, y - 10, y - 2, C("leaf", 2)); l.p(x + 2, y - 7, C("leaf", 0))
                    else:
                        for k in (-2, 0, 2):
                            l.vl(x + k, y - 12, y, C("wheat", 2))
                            l.r(x + k - 1, y - 16, x + k + 2, y - 10, C("wheat", 1)); l.p(x + k, y - 16, C("wheat", 0))
    sp.im.alpha_composite(outlined(crops))
    # fence between beds and path, scarecrow, watering can
    def fence(l):
        for x in range(4, W, 24):
            l.r(x, 62, x + 4, 76, C("wood", 1)); l.vl(x, 62, 76, C("wood", 0)); l.p(x + 1, 62, C("wood", 0))
        l.r(0, 65, W, 68, C("wood", 1)); l.hl(0, W, 65, C("wood", 0))
        l.r(0, 71, W, 74, C("wood", 1)); l.hl(0, W, 71, C("wood", 0))
    # scarecrow
    def scare(l):
        x, y = 96, 30
        l.r(x - 1, y + 10, x + 2, y + 40, C("wood", 2)); l.r(x - 14, y + 16, x + 15, y + 19, C("wood", 1))
        l.r(x - 8, y + 18, x + 9, y + 32, C("red", 1)); l.vl(x - 8, y + 18, y + 32, C("red", 0))
        l.r(x - 6, y + 6, x + 7, y + 17, C("sand", 1)); l.p(x - 3, y + 10, C("darkwood", 3)); l.p(x + 3, y + 10, C("darkwood", 3))
        l.r(x - 10, y + 4, x + 11, y + 7, C("wheat", 2)); l.r(x - 6, y - 2, x + 7, y + 5, C("wheat", 1)); l.hl(x - 6, x + 7, y - 2, C("wheat", 0))
    sp.im.alpha_composite(outlined(scare))
    return sp.im

if __name__ == "__main__":
    import sys
    sys.path.insert(0, HERE)
    os.makedirs(OUT, exist_ok=True)
    for name, f in (("bd_mine", mine), ("bd_dock", dock), ("bd_farm", farm)):
        im = f().convert("RGB")
        im.save(os.path.join(OUT, name + ".png"), optimize=True); print(name, im.size)
