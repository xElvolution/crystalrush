#!/usr/bin/env python3
"""16px HUD and item icons in the v3 palette with the shared ink outline (18px with outline)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *
OUT = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "v3", "icons")

def fish(body, fin_, belly="white", spots=None):
    sp = Spr(16, 16)
    sp.el(1, 5, 13, 12, C(body, 1)); sp.el(2, 5, 12, 8, C(body, 0)); sp.r(3, 10, 11, 12, C(belly, 1))
    sp.poly([(12, 8), (15, 4), (15, 13)], C(fin_, 1)); sp.poly([(6, 5), (9, 2), (10, 5)], C(fin_, 1))
    sp.p(4, 7, INK)
    if spots:
        for x, y in spots: sp.p(x, y, C(fin_, 2))
    return sp

def make():
    I = {}
    sp = Spr(16, 16); sp.line((3, 14), (11, 4), C("wood", 1), 2); sp.poly([(5, 2), (11, 1), (15, 6), (13, 7), (10, 4), (6, 4)], C("iron", 1)); sp.p(11, 2, C("iron", 0)); I["pickaxe"] = sp
    sp = Spr(16, 16); sp.line((2, 15), (13, 1), C("wood", 1), 1); sp.line((13, 1), (14, 10), C("white", 1)); sp.r(4, 11, 7, 14, C("iron", 1)); sp.r(13, 10, 16, 12, C("red", 1)); I["rod"] = sp
    sp = Spr(16, 16); sp.line((3, 15), (11, 5), C("wood", 1), 2); sp.poly([(8, 1), (15, 4), (13, 7), (7, 4)], C("iron", 1)); sp.hl(9, 14, 3, C("iron", 0)); I["rake"] = sp
    sp = Spr(16, 16); sp.poly([(1, 13), (4, 6), (12, 6), (15, 13)], C("gold", 1)); sp.poly([(4, 6), (12, 6), (11, 8), (5, 8)], C("gold", 0)); sp.hl(2, 14, 12, C("gold", 2)); sp.p(6, 9, C("white", 0)); I["goldbar"] = sp
    sp = Spr(16, 16); sp.poly([(8, 0), (13, 5), (8, 15), (3, 5)], C("cyan", 2)); sp.poly([(8, 0), (8, 15), (3, 5)], C("cyan", 1)); sp.poly([(7, 2), (7, 8), (5, 5)], C("cyan", 0)); I["shard"] = sp
    I["crystal"] = I["shard"]
    # Gems: the soft currency, a faceted emerald-cut green gem
    sp = Spr(16, 16)
    sp.poly([(4, 2), (12, 2), (15, 6), (8, 15), (1, 6)], C("leaf", 2))
    sp.poly([(4, 2), (12, 2), (15, 6), (1, 6)], C("leaf", 1))
    sp.poly([(5, 3), (8, 3), (7, 5), (3, 5)], C("leaf", 0))
    sp.poly([(1, 6), (8, 15), (5, 6)], C("leaf", 1)); sp.poly([(11, 6), (15, 6), (8, 15)], C("leaf", 3))
    sp.hl(1, 15, 6, C("leaf", 3)); sp.p(4, 3, C("white", 0)); sp.p(6, 8, C("white", 0)); I["gem"] = sp
    # Rush Coins: the premium coin, rose gold rim with a crystal mark
    sp = Spr(16, 16)
    sp.el(0, 0, 16, 16, C("rose", 2)); sp.el(0, 0, 15, 15, C("rose", 1)); sp.el(3, 3, 13, 13, C("rose", 2)); sp.el(3, 3, 12, 12, C("rose", 0))
    sp.poly([(8, 4), (11, 8), (8, 12), (5, 8)], C("violet", 2)); sp.poly([(8, 4), (8, 12), (5, 8)], C("violet", 1)); sp.p(7, 6, C("white", 0)); sp.p(3, 4, C("white", 0))
    I["rushcoin"] = sp
    I["fish_trout"] = fish("glass", "glass", spots=[(6, 6), (9, 7)])
    I["fish_carp"] = fish("gold", "orange")
    I["fish_sun"] = fish("orange", "red", "gold")
    I["fish_koi"] = fish("white", "cyan", spots=[(5, 6), (8, 9), (10, 6)])
    def orechunk(m):
        sp = Spr(16, 16); sp.el(1, 4, 15, 15, C("rock", 2)); sp.el(1, 3, 14, 13, C("rock", 1)); sp.el(3, 4, 8, 8, C("rock", 0))
        for x, y in [(5, 8), (9, 6), (10, 10), (6, 11)]: sp.r(x, y, x + 2, y + 2, C(m, 1)); sp.p(x, y, C(m, 0))
        return sp
    I["ore_copper"] = orechunk("orange"); I["ore_iron"] = orechunk("white"); I["ore_quartz"] = orechunk("rose")
    sp = Spr(16, 16)
    for x in (4, 8, 12): sp.vl(x, 4, 15, C("wheat", 2)); sp.el(x - 2, 1, x + 2, 8, C("wheat", 1)); sp.p(x - 1, 2, C("wheat", 0))
    sp.r(3, 10, 14, 12, C("darkwood", 1)); I["crop_wheat"] = sp
    sp = Spr(16, 16); sp.poly([(4, 5), (11, 5), (8, 15)], C("orange", 1)); sp.poly([(4, 5), (7, 5), (8, 15)], C("orange", 0)); sp.poly([(5, 5), (3, 0), (8, 3), (12, 0), (10, 5)], C("leaf", 1)); I["crop_carrot"] = sp
    def pack(m, mark):
        sp = Spr(16, 16); sp.box(2, 2, 14, 15, "sand"); sp.r(2, 2, 14, 4, C("sand", 2)); sp.box(5, 6, 11, 12, m); sp.p(8, 8, C(mark, 0)); sp.p(7, 9, C(mark, 0)); sp.p(9, 9, C(mark, 0)); return sp
    I["seed_wheat"] = pack("wheat", "white"); I["seed_carrot"] = pack("orange", "leaf")
    sp = Spr(16, 16); sp.box(3, 5, 13, 15, "glass"); sp.r(4, 2, 12, 5, C("darkwood", 1)); sp.el(5, 8, 11, 13, C("cyan", 0)); sp.p(7, 9, C("white", 0)); I["bait"] = sp
    sp = Spr(16, 16); sp.el(1, 4, 15, 16, C("darkwood", 1)); sp.el(2, 4, 12, 12, C("wood", 1)); sp.r(5, 1, 11, 5, C("darkwood", 2)); sp.r(6, 7, 10, 10, C("gold", 1)); I["bag"] = sp
    sp = Spr(16, 16); sp.box(3, 1, 13, 15, "white"); sp.hl(5, 11, 5, C("white", 3)); sp.hl(5, 11, 8, C("white", 3)); sp.hl(5, 9, 11, C("white", 3)); sp.r(2, 0, 14, 2, C("wood", 1)); sp.r(2, 14, 14, 16, C("wood", 1)); I["scroll"] = sp
    sp = Spr(16, 16); sp.r(2, 6, 5, 10, C("white", 1)); sp.poly([(5, 6), (9, 2), (9, 14), (5, 10)], C("white", 1)); sp.vl(11, 5, 11, C("cyan", 1)); sp.vl(13, 3, 13, C("cyan", 1)); I["sound_on"] = sp
    sp = Spr(16, 16); sp.r(2, 6, 5, 10, C("white", 1)); sp.poly([(5, 6), (9, 2), (9, 14), (5, 10)], C("white", 1)); sp.line((11, 5), (15, 11), C("red", 1)); sp.line((15, 5), (11, 11), C("red", 1)); I["sound_off"] = sp
    sp = Spr(16, 16); sp.r(1, 3, 15, 5, C("white", 1)); sp.r(1, 7, 15, 9, C("white", 1)); sp.r(1, 11, 15, 13, C("white", 1)); I["menu"] = sp
    sp = Spr(16, 16); sp.box(1, 7, 15, 15, "cream"); sp.poly([(0, 8), (8, 1), (16, 8)], C("terra", 1)); sp.box(6, 10, 10, 15, "darkwood"); I["home"] = sp
    return I

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k, sp in make().items():
        ink_edges(sp.im).save(os.path.join(OUT, k + ".png"))
    print("icons ok")
