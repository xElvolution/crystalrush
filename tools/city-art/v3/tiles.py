"""32px ground tiles. Flat fills, deliberate seams, edge lines where materials meet."""
from PIL import Image, ImageDraw
from kit import *
from scene import h

GREENS = set("gy")
WALKABLE_HARD = set("spq")

class Tiles:
    def __init__(self):
        self.cache = {}
    def tile(self, t, nb, tx, ty):
        fn = getattr(self, "t_" + t, None) or self.t_g
        var = h(t, tx, ty) % 997
        key = (t, nb, var if t in "gyfdvo" else 0, (tx % 2, ty % 2) if t in "pkqoOmnK" else 0)
        if key in self.cache: return self.cache[key]
        sp = Spr(T, T)
        fn(sp, nb, var, tx, ty)
        self.cache[key] = sp.im
        return sp.im
    # ------------------------------------------------------------ outdoor
    def t_g(self, sp, nb, var, tx, ty, m="grass"):
        sp.r(0, 0, T, T, C(m, 1))
        if var % 7 == 0:
            x, y = 4 + var % 20, 6 + (var // 7) % 18
            sp.p(x, y, C(m, 2)); sp.p(x + 2, y, C(m, 2)); sp.p(x + 1, y + 1, C(m, 2)); sp.p(x + 1, y - 1, C(m, 0))
        elif var % 11 == 0:
            x, y = 6 + var % 18, 5 + (var // 11) % 20
            sp.hl(x, x + 3, y, C(m, 0)); sp.hl(x + 5, x + 7, y + 3, C(m, 0))
        elif var % 29 == 0:
            x, y = 8 + var % 14, 8 + (var // 29) % 14
            for dx, dy in ((0, 0), (5, 3), (2, 6)):
                sp.p(x + dx, y + dy, C("white", 0)); sp.p(x + dx + 1, y + dy, C("gold", 1))
        up, rt, dn, lf = nb[:4]
        def edge(n): return n is not None and n not in GREENS
        if edge(up): sp.hl(0, T, 0, C(m, 3)); sp.hl(0, T, 1, C(m, 2))
        if edge(dn): sp.hl(0, T, T - 1, C(m, 3))
        if edge(lf): sp.vl(0, 0, T, C(m, 3)); sp.vl(1, 0, T, C(m, 2))
        if edge(rt): sp.vl(T - 1, 0, T, C(m, 3))
    def t_y(self, sp, nb, var, tx, ty):
        self.t_g(sp, nb, var, tx, ty, "grass2")
    def t_r(self, sp, nb, var, tx, ty):
        sp.r(0, 0, T, T, C("road", 1))
        up, rt, dn, lf = nb[:4]
        if up not in (None, "r", "x"): sp.hl(0, T, 0, C("road", 3)); sp.hl(0, T, 1, C("road", 2))
        if dn not in (None, "r", "x"): sp.hl(0, T, T - 1, C("road", 3)); sp.hl(0, T, T - 2, C("road", 2))
        if lf not in (None, "r", "x"): sp.vl(0, 0, T, C("road", 3)); sp.vl(1, 0, T, C("road", 2))
        if rt not in (None, "r", "x"): sp.vl(T - 1, 0, T, C("road", 3)); sp.vl(T - 2, 0, T, C("road", 2))
    def t_x(self, sp, nb, var, tx, ty):
        """crosswalk: stripes run across the direction of travel"""
        self.t_r(sp, nb, var, tx, ty)
        horiz = nb[0] in ("x",) or nb[2] in ("x",)
        if horiz:  # stack of x tiles vertically -> stripes horizontal bars
            for x in range(4, T, 0x10): pass
            sp.r(3, 4, T - 3, 11, C("white", 1)); sp.r(3, 20, T - 3, 27, C("white", 1))
        else:
            sp.r(4, 3, 11, T - 3, C("white", 1)); sp.r(20, 3, 27, T - 3, C("white", 1))
    def t_s(self, sp, nb, var, tx, ty):
        sp.r(0, 0, T, T, C("walk", 1))
        for k in (0, 16):
            sp.hl(0, T, k, C("walk", 2)); sp.vl(k, 0, T, C("walk", 2))
            sp.hl(1, T, k + 1, C("walk", 0)) if k == 0 else sp.hl(1, T, k + 1, C("walk", 0))
            sp.vl(k + 1, 1, T, C("walk", 0))
        up, rt, dn, lf = nb[:4]
        road = ("r", "x")
        if dn in road: sp.r(0, T - 3, T, T, C("walk", 2)); sp.hl(0, T, T - 1, C("walk", 3))
        if up in road: sp.r(0, 0, T, 2, C("walk", 3))
        if rt in road: sp.r(T - 3, 0, T, T, C("walk", 2)); sp.vl(T - 1, 0, T, C("walk", 3))
        if lf in road: sp.r(0, 0, 2, T, C("walk", 3))
    def t_p(self, sp, nb, var, tx, ty):
        sp.r(0, 0, T, T, C("plaza", 1))
        for k in (0, 16):
            sp.hl(0, T, k, C("plaza", 2)); sp.vl(k, 0, T, C("plaza", 2))
            sp.hl(k + 1, k + 15, k + 1, C("plaza", 0))
        if (tx * 3 + ty * 5) % 7 == 0:
            sp.r(17, 1, 31, 15, C("plaza", 0))
    def t_q(self, sp, nb, var, tx, ty):
        """teal inlay band framing the plaza"""
        self.t_p(sp, nb, var, tx, ty)
        up, rt, dn, lf = nb[:4]
        vert = up == "q" or dn == "q"
        horz = lf == "q" or rt == "q"
        if horz: sp.r(0, 11, T, 21, C("teal", 1)); sp.hl(0, T, 11, C("teal", 0)); sp.hl(0, T, 20, C("teal", 2))
        if vert: sp.r(11, 0, 21, T, C("teal", 1)); sp.vl(11, 0, T, C("teal", 0)); sp.vl(20, 0, T, C("teal", 2))
        if horz and vert: sp.poly([(16, 9), (23, 16), (16, 23), (9, 16)], C("gold", 1)); sp.p(15, 12, C("gold", 0))
    def t_d(self, sp, nb, var, tx, ty):
        sp.r(0, 0, T, T, C("dirt", 1))
        if var % 5 == 0: sp.p(6 + var % 20, 8 + var % 17, C("dirt", 2)); sp.p(20 - var % 9, 22 - var % 11, C("dirt", 0))
        if var % 3 == 0: sp.hl(10 + var % 12, 13 + var % 12, 14 + var % 9, C("dirt", 2))
        up, rt, dn, lf = nb[:4]
        for n, side in ((up, 0), (rt, 1), (dn, 2), (lf, 3)):
            if n in ("g", "y"):
                if side == 0: sp.hl(0, T, 0, C("dirt", 3))
                if side == 2: sp.hl(0, T, T - 1, C("dirt", 0))
                if side == 3: sp.vl(0, 0, T, C("dirt", 3))
                if side == 1: sp.vl(T - 1, 0, T, C("dirt", 2))
    def t_w(self, sp, nb, var, tx, ty, deep="water"):
        sp.r(0, 0, T, T, C(deep, 1))
        if (tx * 7 + ty * 3) % 5 == 0: sp.hl(6, 13, 10, C(deep, 0))
        if (tx * 5 + ty * 11) % 7 == 0: sp.hl(18, 24, 22, C(deep, 0))
        up, rt, dn, lf = nb[:4]
        land = lambda n: n is not None and n not in ("w", "k")
        if land(up): sp.r(0, 0, T, 4, C("walk", 2)); sp.hl(0, T, 4, C("walk", 3)); sp.r(0, 5, T, 8, C(deep, 2))
        if land(dn): sp.r(0, T - 3, T, T, C("walk", 1)); sp.hl(0, T, T - 4, C("walk", 3))
        if land(lf): sp.r(0, 0, 3, T, C("walk", 2)); sp.vl(3, 0, T, C("walk", 3))
        if land(rt): sp.r(T - 3, 0, T, T, C("walk", 2)); sp.vl(T - 4, 0, T, C("walk", 3))
    def t_k(self, sp, nb, var, tx, ty):
        """wooden boardwalk planks, running across"""
        sp.r(0, 0, T, T, C("wood", 1))
        for y in range(0, T, 8):
            sp.hl(0, T, y, C("wood", 3)); sp.hl(0, T, y + 1, C("wood", 0))
            off = (tx * 13 + y) % 24
            sp.vl(off % T, y + 2, y + 8, C("wood", 2))
        up, rt, dn, lf = nb[:4]
        if up not in ("k", "s", "r", "d") and up is not None: sp.r(0, 0, T, 3, C("darkwood", 2))
        if dn not in ("k", "s", "r", "d") and dn is not None: sp.r(0, T - 4, T, T, C("darkwood", 3)); sp.hl(0, T, T - 4, C("darkwood", 1))
    def t_R(self, sp, nb, var, tx, ty):
        """rails on gravel, running north-south"""
        sp.r(0, 0, T, T, C("stone", 2))
        for (x, y) in ((3, 5), (25, 12), (9, 27), (28, 28), (4, 18)): sp.p(x, y, C("stone", 3)); sp.p(x + 1, y, C("stone", 1))
        for y in range(2, T, 8): sp.r(4, y, 28, y + 4, C("darkwood", 1)); sp.hl(4, 28, y, C("darkwood", 0))
        for x in (8, 22): sp.r(x, 0, x + 3, T, C("iron", 1)); sp.vl(x, 0, T, C("iron", 0)); sp.vl(x + 2, 0, T, C("iron", 3))
    def t_f(self, sp, nb, var, tx, ty):
        """sunwheat field: soil rows with ripe wheat"""
        sp.r(0, 0, T, T, C("soil", 1))
        for y in (0, 16):
            sp.hl(0, T, y + 14, C("soil", 3)); sp.hl(0, T, y + 15, C("soil", 0))
            for x in range(1, T, 4):
                hh = 9 + ((x + tx * 3 + y) % 3)
                sp.vl(x, y + 14 - hh, y + 14, C("wheat", 2)); sp.vl(x + 1, y + 14 - hh + 2, y + 14, C("wheat", 3))
                sp.r(x - 1, y + 14 - hh - 2, x + 2, y + 14 - hh + 2, C("wheat", 1)); sp.p(x - 1, y + 14 - hh - 2, C("wheat", 0))
    def t_n(self, sp, nb, var, tx, ty):
        """cobbled stone yard"""
        sp.r(0, 0, T, T, C("stone", 1))
        for y in range(0, T, 8):
            off = 0 if (y // 8) % 2 == 0 else 6
            sp.hl(0, T, y, C("stone", 2))
            for x in range(off, T, 12): sp.vl(x, y, y + 8, C("stone", 2))
            sp.hl(1, T, y + 1, C("stone", 0))
    # ------------------------------------------------------------ interiors
    def t_o(self, sp, nb, var, tx, ty):
        """warm wooden floor boards"""
        sp.r(0, 0, T, T, C("wood", 1))
        for y in range(0, T, 8):
            sp.hl(0, T, y, C("wood", 2)); 
            off = ((tx * 3 + y // 8) * 11) % T
            sp.vl(off, y, y + 8, C("wood", 2))
        sp.p(4 + var % 22, 3 + (var // 22) % 4 * 8, C("wood", 0))
    def t_m(self, sp, nb, var, tx, ty):
        """checker tiles for shops"""
        a, b = (C("white", 0), C("stone", 0)) if (tx + ty) % 2 == 0 else (C("stone", 0), C("white", 0))
        sp.r(0, 0, 16, 16, a); sp.r(16, 16, 32, 32, a); sp.r(16, 0, 32, 16, b); sp.r(0, 16, 16, 32, b)
        sp.hl(0, T, 0, C("white", 2)); sp.vl(0, 0, T, C("white", 2))
    def t_K(self, sp, nb, var, tx, ty):
        """marble hall floor for the Town Hall"""
        sp.r(0, 0, T, T, C("cream", 0))
        sp.hl(0, T, 0, C("cream", 2)); sp.vl(0, 0, T, C("cream", 2)); sp.hl(0, T, 16, C("cream", 1)); sp.vl(16, 0, T, C("cream", 1))
        if tx % 3 == 0 and ty % 3 == 0: sp.poly([(16, 12), (20, 16), (16, 20), (12, 16)], C("teal", 0))
    def t_O(self, sp, nb, var, tx, ty):
        """carpet runner"""
        sp.r(0, 0, T, T, C("red", 2))
        up, rt, dn, lf = nb[:4]
        if lf != "O": sp.r(0, 0, 4, T, C("gold", 1)); sp.vl(4, 0, T, C("red", 3))
        if rt != "O": sp.r(T - 4, 0, T, T, C("gold", 1)); sp.vl(T - 5, 0, T, C("red", 3))
        if up != "O": sp.r(0, 0, T, 4, C("gold", 1))
        if dn != "O": sp.r(0, T - 4, T, T, C("gold", 1))
        if (tx + ty) % 2 == 0: sp.poly([(16, 10), (22, 16), (16, 22), (10, 16)], C("red", 1))
    def t_H(self, sp, nb, var, tx, ty):
        """interior back wall face (drawn as a tall band at the top of a room)"""
        sp.r(0, 0, T, T, C("cream", 1))
        dn = nb[2]
        if dn not in ("H", None):
            sp.r(0, T - 8, T, T, C("darkwood", 1)); sp.hl(0, T, T - 8, C("darkwood", 0)); sp.hl(0, T, T - 1, C("darkwood", 3))
        up = nb[0]
        if up not in ("H",):
            sp.r(0, 0, T, 6, C("teal", 2)); sp.hl(0, T, 6, C("teal", 3))
        sp.vl(0, 6, T - 8, C("cream", 2)) if tx % 3 == 0 else None
    def t_B(self, sp, nb, var, tx, ty):
        """stone wall top seen from above (room borders, solid)"""
        sp.r(0, 0, T, T, C("slate", 3))
        sp.r(2, 2, T - 2, T - 2, C("slate", 2))
    def t_v(self, sp, nb, var, tx, ty):
        """cave floor"""
        sp.r(0, 0, T, T, C("cave", 0))
        # stone slab variation: some tiles read as worn grey stone, some as darker rock, with slab seams
        slab = ((tx * 7 + ty * 13) ^ (tx * ty)) % 5
        if slab == 0:
            sp.r(0, 0, T, T, C("rock", 3))
            sp.hl(0, T, 0, C("rock", 2)); sp.vl(0, 0, T, C("rock", 2))
            sp.hl(0, T, T - 1, C("cave", 3)); sp.vl(T - 1, 0, T, C("cave", 3))
            sp.r(4, 5, 12, 8, C("rock", 2)); sp.r(18, 20, 27, 23, C("rock", 2))
        elif slab == 2:
            sp.r(0, 0, T, T, C("cave", 1))
            sp.hl(0, T, 16, C("cave", 2)); sp.vl(16, 0, 16, C("cave", 2)); sp.vl(8, 16, T, C("cave", 2))
            sp.hl(1, 15, 1, C("rock", 3)); sp.hl(17, 31, 17, C("rock", 3))
        elif slab == 4:
            sp.r(2, 2, T - 2, T - 2, C("cave", 1))
            sp.line((6, 24), (14, 18), C("cave", 3)); sp.line((14, 18), (22, 21), C("cave", 3))
        # crystal flecks glinting in the floor
        if (tx * 3 + ty * 5) % 7 == 0:
            fx, fy = 6 + (tx * 5) % 18, 6 + (ty * 7) % 18
            m = "cyan" if (tx + ty) % 2 else "violet"
            sp.p(fx, fy, C(m, 1)); sp.p(fx + 1, fy, C(m, 0)); sp.p(fx, fy + 1, C(m, 2)); sp.p(fx - 1, fy, C(m, 2))
        h = (tx * 73856093) ^ (ty * 19349663)
        for k in range(5):
            h = (h * 1103515245 + 12345) & 0x7fffffff
            x, y = h % 30, (h >> 8) % 30
            sp.p(x, y, C("cave", 1)); 
            if k % 2 == 0: sp.p(x + 1, y, C("cave", 1))
        if h % 3 == 0:
            x, y = (h >> 4) % 22 + 3, (h >> 9) % 20 + 6
            sp.el(x, y, x + 5, y + 3, C("rock", 2)); sp.p(x + 1, y, C("rock", 1)); sp.hl(x + 1, x + 4, y + 3, C("cave", 2))
        if h % 5 == 1:
            x, y = (h >> 3) % 18 + 4, (h >> 7) % 18 + 6
            for d in range(6): sp.p(x + d, y + (d // 2) + (1 if d == 4 else 0), C("cave", 2))
        if var % 6 == 0: sp.hl(12, 16, 20, C("cave", 1))
        up, rt, dn, lf = nb[:4]
        for n, s in ((up, 0), (lf, 3), (rt, 1)):
            if n == "V":
                if s == 0: sp.r(0, 0, T, 5, C("cave", 2)); sp.hl(0, T, 5, C("cave", 3))
                if s == 3: sp.r(0, 0, 3, T, C("cave", 2))
                if s == 1: sp.r(T - 3, 0, T, T, C("cave", 2))
    def t_V(self, sp, nb, var, tx, ty):
        """cave rock wall: dark mass with a lit face where it meets the floor below"""
        sp.r(0, 0, T, T, C("cave", 3))
        dn = nb[2]
        if dn not in ("V", None):
            sp.r(0, 6, T, T, C("rock", 2)); sp.r(0, 6, T, 10, C("rock", 1)); sp.hl(0, T, 6, C("rock", 0))
            for x in range(0 + (tx % 2) * 6, T, 12): sp.vl(x, 10, T, C("rock", 3))
            sp.hl(0, T, T - 1, C("cave", 3))
        else:
            if var % 5 == 0: sp.p(8 + var % 14, 9 + var % 12, C("cave", 2))
