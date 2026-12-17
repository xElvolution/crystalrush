"""Props for Crystal Hollow v3. Each maker returns a Sprite record (image, anchor, shadow, collider)."""
from kit import *

class S:
    def __init__(self, im, ax, ay, sh=None, col=None):
        self.im, self.ax, self.ay, self.sh, self.col = im, ax, ay, sh, col

def fin(sp, ax, ay, sh=None, col=None):
    """outline a Spr and shift the anchor by the 1px outline margin"""
    return S(ink_edges(sp.im), ax + 1, ay + 1, sh, col)

def blob(sp, cx, cy, r, m):
    rp = PAL[m]
    sp.el(cx - r, cy - r, cx + r, cy + r, rp[2])
    sp.el(cx - r, cy - r, cx + r - 2, cy + r - 3, rp[1])
    sp.el(cx - r + 3, cy - r + 2, cx + r * 0.25, cy - r * 0.15, rp[0])

def tree_round(m="leaf", seed=0):
    sp = Spr(48, 60)
    sp.box(21, 40, 27, 56, "wood"); sp.vl(25, 42, 56, C("wood", 2))
    sp.r(19, 54, 29, 56, C("wood", 2))
    lay = [(24, 26, 17), (14, 30, 11), (34, 30, 11), (24, 17, 12)]
    if seed % 2: lay = [(24, 25, 18), (13, 31, 10), (35, 29, 11), (22, 16, 11)]
    for cx, cy, r in sorted(lay, key=lambda t: t[1]):
        sp.el(cx - r, cy - r, cx + r, cy + r, C(m, 2))
    for cx, cy, r in lay:
        sp.el(cx - r, cy - r, cx + r - 2, cy + r - 3, C(m, 1))
    for cx, cy, r in lay:
        sp.el(cx - r + 3, cy - r + 2, cx + r // 4, cy - r // 6, C(m, 0))
    # leaf clusters: small fixed marks
    for x, y in [(15, 33), (30, 36), (22, 28), (34, 26), (12, 26)]:
        sp.hl(x, x + 3, y, C(m, 2)); sp.p(x + 1, y - 1, C(m, 2))
    return fin(sp, 24, 56, (0, 0, 15, 5), (-6, -5, 12, 5))

def tree_pine():
    sp = Spr(40, 64)
    sp.box(17, 50, 23, 60, "wood")
    tiers = [(20, 4, 9, 18), (20, 14, 13, 30), (20, 26, 17, 44), (20, 38, 19, 54)]
    for cx, top, hw, bot in tiers:
        sp.poly([(cx, top), (cx + hw, bot), (cx - hw, bot)], C("pine", 2))
        sp.poly([(cx, top), (cx + hw - 4, bot - 2), (cx - hw, bot - 1)], C("pine", 1))
        sp.poly([(cx - 1, top + 2), (cx - hw * 0.45, bot - 3), (cx - hw + 2, bot - 2)], C("pine", 0))
    return fin(sp, 20, 60, (0, 0, 13, 4), (-5, -4, 10, 4))

def tree_crystal():
    """the town's signature tree: a pale trunk with cyan crystal leaves"""
    sp = Spr(48, 62)
    sp.box(21, 40, 27, 58, "white"); sp.vl(25, 42, 58, C("white", 2))
    lay = [(24, 26, 16), (13, 32, 10), (35, 31, 10), (24, 16, 11)]
    for cx, cy, r in lay: sp.el(cx - r, cy - r, cx + r, cy + r, C("teal", 2))
    for cx, cy, r in lay: sp.el(cx - r, cy - r, cx + r - 2, cy + r - 3, C("teal", 1))
    for cx, cy, r in lay: sp.el(cx - r + 3, cy - r + 2, cx + r // 4, cy - r // 6, C("teal", 0))
    for x, y in [(16, 24), (29, 20), (22, 34), (33, 33), (12, 33)]:
        sp.poly([(x, y - 4), (x + 2, y), (x, y + 3), (x - 2, y)], C("cyan", 0))
    return fin(sp, 24, 58, (0, 0, 15, 5), (-6, -5, 12, 5))

def bush(m="leaf", w=26):
    sp = Spr(w, 20)
    for cx, cy, r in [(8, 12, 7), (w - 9, 12, 7), (w // 2, 9, 8)]:
        sp.el(cx - r, cy - r, cx + r, cy + r, C(m, 2))
    for cx, cy, r in [(8, 12, 7), (w - 9, 12, 7), (w // 2, 9, 8)]:
        sp.el(cx - r, cy - r, cx + r - 1, cy + r - 2, C(m, 1))
    for cx, cy, r in [(8, 12, 7), (w // 2, 9, 8)]:
        sp.el(cx - r + 2, cy - r + 2, cx + 1, cy - 1, C(m, 0))
    return fin(sp, w // 2, 19, (0, 0, w // 2 - 1, 4), (-w // 2 + 3, -5, w - 6, 5))

def flower_bush(petal="rose"):
    s = bush("leaf", 26); im = Spr(s.im.width, s.im.height); im.paste(s.im, 0, 0)
    for x, y in [(6, 9), (13, 6), (19, 10), (10, 13), (17, 14), (22, 7)]:
        im.p(x, y, C(petal, 0)); im.p(x + 1, y, C(petal, 1)); im.p(x, y + 1, C(petal, 1)); im.p(x + 1, y + 1, C(petal, 2))
    return S(im.im, s.ax, s.ay, s.sh, s.col)

def lamp():
    sp = Spr(14, 54)
    sp.box(5, 12, 9, 50, "iron")
    sp.r(3, 48, 11, 52, C("iron", 2)); sp.hl(3, 11, 48, C("iron", 0))
    sp.r(2, 3, 12, 5, C("iron", 2)); sp.r(4, 0, 10, 3, C("iron", 1))
    sp.box(3, 5, 11, 12, "gold"); sp.r(5, 6, 9, 10, C("white", 0))
    sp.hl(2, 12, 12, C("iron", 2))
    return fin(sp, 7, 51, (0, 0, 6, 2), (-3, -3, 6, 3))

def bench():
    sp = Spr(36, 22)
    sp.box(1, 2, 35, 8, "wood"); sp.hl(1, 35, 5, C("wood", 2))
    sp.box(0, 10, 36, 15, "wood"); sp.hl(0, 36, 12, C("wood", 2))
    for x in (3, 30):
        sp.r(x, 8, x + 3, 10, C("iron", 1)); sp.r(x, 15, x + 3, 21, C("iron", 1)); sp.vl(x + 2, 15, 21, C("iron", 2))
    return fin(sp, 18, 21, (0, 0, 17, 3), (-17, -6, 34, 6))

def planter(w=64, petals=("rose", "gold", "violet")):
    """a stone flower bed used around the Town Hall"""
    sp = Spr(w, 26)
    sp.box(0, 12, w, 26, "cream"); sp.hl(0, w, 12, C("cream", 0)); sp.r(0, 22, w, 26, C("cream", 2))
    for x in range(8, w, 16): sp.vl(x, 13, 22, C("cream", 3))
    sp.r(2, 8, w - 2, 13, C("soil", 1))
    for i, x in enumerate(range(5, w - 4, 7)):
        sp.el(x - 4, 1, x + 5, 11, C("leaf", 2)); sp.el(x - 4, 1, x + 4, 9, C("leaf", 1))
        pm = petals[i % len(petals)]
        sp.r(x - 1, 2, x + 2, 5, C(pm, 1)); sp.p(x - 1, 2, C(pm, 0)); sp.p(x + 1, 4, C(pm, 2))
        sp.p(x + 3, 7, C(petals[(i + 1) % len(petals)], 1))
    return fin(sp, w // 2, 26, (0, 0, w // 2, 4), (-w // 2, -10, w, 10))

def crate(fill=None):
    sp = Spr(22, 22)
    sp.box(0, 6, 22, 22, "wood"); sp.frame(0, 6, 22, 22, C("wood", 2))
    sp.line((2, 8), (19, 19), C("wood", 2))
    sp.r(0, 4, 22, 7, C("wood", 0))
    if fill:
        for i, x in enumerate(range(2, 20, 5)):
            sp.el(x, 0, x + 6, 6, C(fill, 1 if i % 2 else 2)); sp.p(x + 1, 1, C(fill, 0))
    return fin(sp, 11, 22, (0, 0, 11, 3), (-11, -6, 22, 6))

def barrel():
    sp = Spr(18, 24)
    sp.r(1, 3, 17, 23, C("wood", 1)); sp.vl(1, 3, 23, C("wood", 0)); sp.r(13, 3, 17, 23, C("wood", 2))
    for y in (6, 17): sp.hl(0, 18, y, C("iron", 2)); sp.hl(0, 18, y + 1, C("iron", 1))
    sp.el(1, 0, 17, 6, C("wood", 2)); sp.el(3, 1, 15, 5, C("wood", 3))
    return fin(sp, 9, 23, (0, 0, 8, 3), (-8, -5, 16, 5))

def cone():
    sp = Spr(16, 20)
    sp.r(0, 16, 16, 20, C("orange", 2))
    sp.poly([(8, 0), (13, 16), (3, 16)], C("orange", 1)); sp.poly([(8, 0), (8, 16), (3, 16)], C("orange", 0))
    sp.r(5, 7, 11, 10, C("white", 1))
    return fin(sp, 8, 20, (0, 0, 7, 2), (-6, -4, 12, 4))

def barricade(w=44):
    """striped road barricade used at map edges"""
    sp = Spr(w, 28)
    for x in (4, w - 8):
        sp.box(x, 6, x + 4, 26, "iron"); sp.r(x - 2, 24, x + 6, 28, C("iron", 2))
    sp.r(0, 4, w, 14, C("white", 1))
    for i in range(-2, w // 6 + 2):
        x = i * 8
        sp.poly([(x, 14), (x + 6, 4), (x + 10, 4), (x + 4, 14)], C("orange", 1))
    sp.hl(0, w, 4, C("white", 0)); sp.hl(0, w, 13, C("orange", 3))
    sp.r(2, 0, 7, 4, C("gold", 1)); sp.r(w - 7, 0, w - 2, 4, C("gold", 1))
    sp.p(3, 1, C("white", 0)); sp.p(w - 6, 1, C("white", 0))
    return fin(sp, w // 2, 28, (0, 0, w // 2, 3), (-w // 2, -5, w, 5))

def tape_post(w=64):
    """caution tape strung between two posts"""
    sp = Spr(w, 26)
    for x in (1, w - 5):
        sp.box(x, 4, x + 4, 25, "orange"); sp.r(x, 10, x + 4, 13, C("white", 1)); sp.r(x, 17, x + 4, 20, C("white", 1))
    for y0 in (8, 15):
        sp.r(4, y0, w - 4, y0 + 3, C("gold", 1))
        for x in range(5, w - 5, 6): sp.r(x, y0, x + 3, y0 + 3, INK)
    return fin(sp, w // 2, 25, (0, 0, w // 2, 2), (-w // 2, -4, w, 4))

def roadwork_sign():
    sp = Spr(28, 34)
    sp.box(12, 18, 16, 33, "iron")
    sp.poly([(14, 0), (27, 22), (1, 22)], C("orange", 1)); sp.poly([(14, 3), (24, 20), (4, 20)], C("gold", 1))
    # digging figure
    sp.r(12, 9, 15, 12, INK); sp.r(11, 12, 15, 16, INK); sp.line((10, 18), (12, 15), INK); sp.line((15, 16), (17, 18), INK)
    sp.line((16, 12), (20, 17), INK); sp.r(19, 17, 22, 19, INK)
    return fin(sp, 14, 33, (0, 0, 9, 2), (-5, -3, 10, 3))

def hydrant():
    sp = Spr(14, 20)
    sp.box(3, 4, 11, 18, "red"); sp.r(1, 8, 13, 11, C("red", 2)); sp.el(3, 0, 11, 7, C("red", 1)); sp.r(2, 17, 12, 20, C("red", 3))
    sp.p(5, 2, C("red", 0))
    return fin(sp, 7, 20, (0, 0, 6, 2), (-5, -3, 10, 3))

def trash_bin():
    sp = Spr(16, 22)
    sp.box(2, 5, 14, 21, "teal"); sp.r(0, 2, 16, 6, C("teal", 2)); sp.hl(0, 16, 2, C("teal", 0))
    for x in (5, 8, 11): sp.vl(x, 8, 19, C("teal", 2))
    return fin(sp, 8, 21, (0, 0, 7, 2), (-6, -3, 12, 3))

def mailbox():
    sp = Spr(14, 24)
    sp.box(6, 10, 9, 24, "wood"); sp.r(1, 2, 13, 11, C("navy", 1)); sp.el(1, 0, 13, 6, C("navy", 1)); sp.hl(2, 12, 1, C("navy", 0))
    sp.r(11, 3, 13, 8, C("red", 1))
    return fin(sp, 7, 24, (0, 0, 5, 2), (-3, -3, 6, 3))

def fence_white(w=32):
    sp = Spr(w, 20)
    sp.r(0, 7, w, 10, C("white", 2)); sp.r(0, 14, w, 16, C("white", 2))
    for x in range(1, w, 6):
        sp.r(x, 2, x + 4, 20, C("white", 1)); sp.vl(x, 2, 20, C("white", 0)); sp.p(x + 1, 1, C("white", 1)); sp.p(x + 2, 1, C("white", 1))
    return fin(sp, w // 2, 20, (0, 0, w // 2, 2), (-w // 2, -4, w, 4))

def fence_wood(w=32):
    sp = Spr(w, 22)
    for x in (0, w - 4): sp.box(x, 2, x + 4, 22, "darkwood")
    sp.box(0, 6, w, 10, "wood"); sp.box(0, 13, w, 17, "wood")
    return fin(sp, w // 2, 22, (0, 0, w // 2, 2), (-w // 2, -4, w, 4))

def hedge(w=32):
    sp = Spr(w, 26)
    sp.r(0, 6, w, 26, C("leaf", 2)); sp.r(0, 4, w, 22, C("leaf", 1)); sp.r(0, 4, w, 8, C("leaf", 0))
    for x in range(3, w, 8): sp.hl(x, x + 3, 13, C("leaf", 2)); sp.hl(x + 4, x + 7, 18, C("leaf", 2))
    return fin(sp, w // 2, 26, (0, 0, w // 2, 3), (-w // 2, -8, w, 8))

def flag(m="teal", emblem="cyan"):
    sp = Spr(26, 64)
    sp.box(2, 0, 5, 64, "iron"); sp.el(1, 0, 6, 4, C("gold", 1))
    sp.r(5, 4, 25, 20, C(m, 1)); sp.r(5, 16, 25, 20, C(m, 2)); sp.hl(5, 25, 4, C(m, 0))
    sp.poly([(15, 7), (18, 12), (15, 17), (12, 12)], C(emblem, 0)); sp.poly([(15, 7), (15, 17), (12, 12)], C(emblem, 1))
    return fin(sp, 3, 63, (0, 0, 5, 2), (-3, -3, 6, 3))

def crystal_cluster(m="cyan", big=False):
    k = 2 if big else 1
    sp = Spr(20 * k, 22 * k)
    shards = [(10, 2, 4, 20), (5, 8, 3, 20), (15, 7, 3, 20)]
    for cx, top, hw, bot in shards:
        cx, top, hw, bot = cx * k, top * k, hw * k, bot * k
        sp.poly([(cx, top), (cx + hw, top + 3 * k), (cx + hw, bot), (cx - hw, bot), (cx - hw, top + 3 * k)], C(m, 2))
        sp.poly([(cx, top), (cx, bot), (cx - hw, bot), (cx - hw, top + 3 * k)], C(m, 1))
        sp.vl(cx - hw + k, top + 3 * k, bot - k, C(m, 0))
    sp.r(2 * k, 19 * k, 18 * k, 22 * k, C("rock", 2))
    return fin(sp, 10 * k, 22 * k, (0, 0, 9 * k, 2 * k), (-8 * k, -4 * k, 16 * k, 4 * k))

def rock(m="rock", w=22):
    sp = Spr(w, 16)
    sp.el(0, 2, w, 16, C(m, 2)); sp.el(0, 1, w - 3, 13, C(m, 1)); sp.el(3, 2, w // 2, 7, C(m, 0))
    return fin(sp, w // 2, 15, (0, 0, w // 2, 2), (-w // 2 + 2, -5, w - 4, 5))

def signpost(label, m="wood", arrow=None):
    w = max(40, text_w(label, F3) + 16)
    sp = Spr(w, 40)
    sp.box(w // 2 - 2, 14, w // 2 + 2, 40, "darkwood")
    sp.box(0, 2, w, 16, m); sp.frame(0, 2, w, 16, C(m, 3))
    tx = (w - text_w(label, F3)) // 2
    if arrow == "left":
        sp.poly([(3, 9), (7, 5), (7, 13)], C("cream", 0)); tx += 3
    if arrow == "right":
        sp.poly([(w - 4, 9), (w - 8, 5), (w - 8, 13)], C("cream", 0)); tx -= 3
    if arrow == "up":
        sp.poly([(w - 7, 4), (w - 3, 9), (w - 11, 9)], C("cream", 0)); sp.r(w - 8, 9, w - 6, 14, C("cream", 0)); tx -= 4
    text(sp, tx, 7, label, C("cream", 0), F3)
    return fin(sp, w // 2, 40, (0, 0, 6, 2), (-3, -3, 6, 3))

def statue_miner():
    """bronze statue of the first miner on a cream plinth"""
    sp = Spr(36, 70)
    sp.box(4, 44, 32, 64, "cream"); sp.r(2, 62, 34, 70, C("cream", 2)); sp.hl(2, 34, 62, C("cream", 1))
    sp.box(8, 50, 28, 58, "gold"); text_c(sp, 18, 52, "1849", C("gold", 3), F3)
    b = "gold"
    sp.el(13, 6, 23, 16, C(b, 2)); sp.el(13, 6, 22, 14, C(b, 1)); sp.r(11, 6, 25, 9, C(b, 2))
    sp.r(12, 16, 24, 32, C(b, 2)); sp.r(12, 16, 21, 32, C(b, 1)); sp.vl(12, 16, 32, C(b, 0))
    sp.r(13, 32, 17, 44, C(b, 2)); sp.r(19, 32, 23, 44, C(b, 2))
    sp.line((24, 18), (30, 4), C("darkwood", 2), 2); sp.poly([(26, 2), (34, 6), (30, 7)], C("iron", 1))
    return fin(sp, 18, 68, (0, 0, 17, 4), (-15, -8, 30, 8))

def fountain():
    """crystal fountain: round basin with a crystal spire"""
    sp = Spr(112, 96)
    sp.el(0, 40, 112, 96, C("cream", 3)); sp.el(0, 38, 112, 92, C("cream", 1)); sp.el(2, 39, 110, 88, C("cream", 0))
    sp.el(8, 46, 104, 86, C("water", 2)); sp.el(10, 47, 102, 84, C("water", 1))
    for x, y in [(26, 62), (70, 58), (56, 74), (36, 72), (82, 68)]:
        sp.hl(x, x + 6, y, C("water", 0))
    sp.el(38, 50, 74, 74, C("cream", 3)); sp.el(38, 48, 74, 70, C("cream", 1)); sp.el(40, 49, 72, 66, C("cream", 0))
    for cx, top, hw in [(56, 0, 9), (45, 18, 6), (67, 16, 6)]:
        bot = 60
        sp.poly([(cx, top), (cx + hw, top + 8), (cx + hw, bot), (cx - hw, bot), (cx - hw, top + 8)], C("cyan", 2))
        sp.poly([(cx, top), (cx, bot), (cx - hw, bot), (cx - hw, top + 8)], C("cyan", 1))
        sp.vl(cx - hw + 2, top + 8, bot - 2, C("cyan", 0))
    sp.r(46, 58, 66, 62, C("gold", 1)); sp.hl(46, 66, 58, C("gold", 0))
    return fin(sp, 56, 90, (0, -2, 56, 10), (-50, -26, 100, 30))

def task_board():
    sp = Spr(76, 66)
    for x in (4, 68): sp.box(x, 8, x + 5, 66, "darkwood")
    sp.box(0, 2, 76, 12, "teal"); sp.hl(0, 76, 2, C("teal", 0)); sp.poly([(0, 2), (38, -6), (76, 2)], C("teal", 0))
    text_c(sp, 38, 4, "TASKS", C("white", 0), F5)
    sp.box(6, 14, 70, 50, "wood"); sp.frame(6, 14, 70, 50, C("darkwood", 2))
    for i, (x, y) in enumerate([(10, 17), (26, 19), (44, 16), (58, 20), (14, 33), (32, 34), (50, 32)]):
        m = ["white", "sand", "white", "gold", "sand", "white", "white"][i]
        sp.box(x, y, x + 12, y + 13, m)
        for k in range(3): sp.hl(x + 2, x + 10, y + 4 + k * 3, C(m, 3))
        sp.p(x + 6, y + 1, C("red", 1))
    return fin(sp, 38, 66, (0, 0, 36, 4), (-36, -6, 72, 6))


def tree_big(m="leaf", seed=0, trunk="wood", sparkle=None):
    """the standard street and park tree, about 1.7x the height of a townsperson"""
    k = 1.4
    K = lambda v: int(round(v * k))
    sp = Spr(K(48), K(62))
    sp.box(K(21), K(40), K(27), K(58), trunk); sp.vl(K(25), K(42), K(58), C(trunk, 2))
    sp.r(K(19), K(56), K(29), K(58), C(trunk, 2))
    lay = [(24, 26, 17), (14, 31, 11), (34, 30, 11), (24, 16, 12)]
    if seed % 2: lay = [(24, 25, 18), (13, 32, 10), (35, 29, 11), (22, 15, 11)]
    lay = [(K(a), K(b), K(c)) for a, b, c in lay]
    for cx, cy, r in sorted(lay, key=lambda t: t[1]): sp.el(cx - r, cy - r, cx + r, cy + r, C(m, 2))
    for cx, cy, r in lay: sp.el(cx - r, cy - r, cx + r - 3, cy + r - 4, C(m, 1))
    for cx, cy, r in lay: sp.el(cx - r + 4, cy - r + 3, cx + r // 4, cy - r // 6, C(m, 0))
    for x, y in [(15, 34), (30, 37), (22, 28), (35, 26), (12, 26), (26, 42)]:
        x, y = K(x), K(y); sp.hl(x, x + 4, y, C(m, 2)); sp.p(x + 1, y - 1, C(m, 2)); sp.p(x + 2, y - 1, C(m, 2))
    if sparkle:
        for x, y in [(16, 24), (30, 19), (22, 35), (34, 33), (11, 33)]:
            x, y = K(x), K(y); sp.poly([(x, y - 5), (x + 3, y), (x, y + 4), (x - 3, y)], C(sparkle, 0)); sp.p(x, y - 2, C("white", 0))
    if m == "rose" or seed == 7:
        pass
    return fin(sp, K(24), K(58), (0, 0, K(15), K(5)), (-K(6), -K(5), K(12), K(5)))

def pine_big():
    k = 1.35
    K = lambda v: int(round(v * k))
    sp = Spr(K(40), K(64))
    sp.box(K(17), K(50), K(23), K(62), "wood")
    for cx, top, hw, bot in [(20, 2, 9, 18), (20, 12, 13, 30), (20, 24, 17, 44), (20, 36, 19, 54)]:
        cx, top, hw, bot = K(cx), K(top), K(hw), K(bot)
        sp.poly([(cx, top), (cx + hw, bot), (cx - hw, bot)], C("pine", 2))
        sp.poly([(cx, top), (cx + hw - 5, bot - 3), (cx - hw, bot - 1)], C("pine", 1))
        sp.poly([(cx - 1, top + 3), (cx - hw * 0.45, bot - 4), (cx - hw + 3, bot - 3)], C("pine", 0))
    return fin(sp, K(20), K(62), (0, 0, K(13), K(4)), (-K(5), -K(4), K(10), K(4)))

def lamp_big():
    sp = Spr(18, 72)
    sp.box(7, 16, 11, 68, "iron"); sp.vl(10, 16, 68, C("iron", 2))
    sp.r(4, 64, 14, 70, C("iron", 2)); sp.hl(4, 14, 64, C("iron", 0))
    sp.r(5, 34, 13, 37, C("iron", 2))
    sp.r(2, 4, 16, 7, C("iron", 2)); sp.r(5, 0, 13, 4, C("iron", 1))
    sp.box(4, 7, 14, 16, "gold"); sp.r(6, 8, 12, 14, C("white", 0))
    sp.hl(2, 16, 16, C("iron", 2))
    return fin(sp, 9, 69, (0, 0, 7, 2), (-3, -3, 6, 3))

def wheat(stage=3):
    sp = Spr(28, 30)
    for i, x in enumerate(range(3, 26, 5)):
        hgt = 10 + stage * 5 + (i % 2) * 3
        sp.vl(x, 30 - hgt, 30, C("leaf", 2) if stage < 3 else C("wheat", 2))
        if stage >= 2: sp.el(x - 2, 30 - hgt - 3, x + 3, 30 - hgt + 6, C("wheat" if stage == 3 else "leaf", 1)); sp.p(x - 1, 30 - hgt - 1, C("wheat", 0))
    return fin(sp, 14, 30, None, None)

def buffer_stop():
    sp = Spr(36, 26)
    sp.box(2, 6, 34, 14, "red"); 
    for x in range(4, 32, 8): sp.r(x, 6, x + 4, 14, C("white", 1))
    sp.box(4, 14, 8, 26, "iron"); sp.box(28, 14, 32, 26, "iron")
    return fin(sp, 18, 26, (0, 0, 16, 2), (-16, -6, 32, 6))



def fountain_big():
    sp = Spr(176, 140)
    sp.el(0, 60, 176, 140, C("cream", 3)); sp.el(0, 57, 176, 134, C("cream", 1)); sp.el(3, 58, 173, 128, C("cream", 0))
    sp.el(12, 68, 164, 126, C("water", 2)); sp.el(14, 70, 162, 122, C("water", 1))
    for x, y in [(40, 90), (110, 84), (90, 110), (54, 106), (128, 100), (30, 100), (140, 92)]:
        sp.hl(x, x + 8, y, C("water", 0))
    sp.el(58, 74, 118, 110, C("cream", 3)); sp.el(58, 71, 118, 104, C("cream", 1)); sp.el(61, 72, 115, 100, C("cream", 0))
    for cx, top, hw in [(88, 0, 12), (72, 26, 8), (104, 22, 8), (80, 44, 6), (98, 42, 6)]:
        bot = 88
        sp.poly([(cx, top), (cx + hw, top + 10), (cx + hw, bot), (cx - hw, bot), (cx - hw, top + 10)], C("cyan", 2))
        sp.poly([(cx, top), (cx, bot), (cx - hw, bot), (cx - hw, top + 10)], C("cyan", 1))
        sp.vl(cx - hw + 2, top + 10, bot - 2, C("cyan", 0))
    sp.p(84, 8, C("white", 0)); sp.p(85, 9, C("white", 0))
    sp.r(70, 86, 106, 92, C("gold", 1)); sp.hl(70, 106, 86, C("gold", 0))
    return fin(sp, 88, 132, (0, -4, 88, 14), (-80, -40, 160, 44))

def round_bed(petals=("rose", "gold", "violet")):
    sp = Spr(64, 40)
    sp.el(0, 8, 64, 40, C("cream", 3)); sp.el(0, 6, 64, 36, C("cream", 1)); sp.el(4, 8, 60, 32, C("soil", 1))
    for i, (x, y) in enumerate([(14, 14), (26, 11), (38, 11), (50, 14), (20, 22), (32, 20), (44, 22), (32, 28)]):
        sp.el(x - 5, y - 6, x + 5, y + 4, C("leaf", 2)); sp.el(x - 5, y - 6, x + 4, y + 2, C("leaf", 1))
        pm = petals[i % len(petals)]
        sp.r(x - 1, y - 4, x + 2, y - 1, C(pm, 1)); sp.p(x - 1, y - 4, C(pm, 0))
    return fin(sp, 32, 38, (0, -2, 32, 8), (-30, -24, 60, 24))


# ---------------------------------------------------------------- civic park trees (green, with the CrystalRush touch)
def _canopy(sp, lay, m="leaf", m2="grass"):
    """layered leafy canopy: dark under mass, base, lit upper left caps, leaf clumps"""
    for cx, cy, r in sorted(lay, key=lambda t: t[1]): sp.el(cx - r, cy - r, cx + r, cy + r, C(m, 3))
    for cx, cy, r in lay: sp.el(cx - r, cy - r, cx + r - 2, cy + r - 4, C(m, 2))
    for cx, cy, r in lay: sp.el(cx - r + 1, cy - r, cx + r - 5, cy + r - 8, C(m, 1))
    for cx, cy, r in lay: sp.el(cx - r + 4, cy - r + 3, cx + r // 3, cy - r // 5, C(m, 0))
    for cx, cy, r in lay:
        for k in range(5):
            x = int(cx - r * 0.6 + (k * 37 + cy * 13) % max(4, int(r * 1.2))); y = int(cy - r * 0.3 + (k * 23 + cx * 7) % max(4, int(r * 0.9)))
            sp.hl(x, x + 4, y, C(m, 2)); sp.p(x + 1, y - 1, C(m, 2)); sp.p(x + 2, y - 1, C(m, 2)); sp.p(x, y - 1, C(m2, 0))

def tree_oak(seed=0):
    """big civic oak, about 2.2x the height of a townsperson"""
    sp = Spr(84, 100)
    sp.poly([(37, 62), (47, 62), (49, 96), (35, 96)], C("wood", 1)); sp.vl(44, 64, 96, C("wood", 2)); sp.vl(37, 64, 96, C("wood", 0))
    sp.r(31, 94, 53, 97, C("wood", 2)); sp.p(33, 93, C("wood", 1)); sp.p(50, 93, C("wood", 1))
    sp.line((40, 70), (28, 58), C("wood", 2), 3); sp.line((45, 70), (58, 56), C("wood", 2), 3)
    lay = [(42, 40, 26), (22, 50, 17), (62, 48, 18), (32, 24, 17), (54, 24, 16), (42, 14, 13)]
    if seed % 2: lay = [(42, 42, 27), (20, 52, 16), (64, 46, 17), (30, 26, 16), (56, 22, 17), (44, 12, 12)]
    _canopy(sp, lay)
    return fin(sp, 42, 96, (0, 0, 22, 7), (-7, -6, 14, 6))

def tree_hang(seed=0):
    """leafy tree with small crystals hanging from its lower branches"""
    sp = Spr(70, 88)
    sp.box(31, 54, 39, 84, "wood"); sp.vl(36, 56, 84, C("wood", 2)); sp.r(27, 82, 43, 85, C("wood", 2))
    lay = [(35, 36, 22), (18, 44, 14), (52, 42, 15), (28, 20, 14), (46, 20, 14)]
    if seed % 2: lay = [(35, 34, 23), (16, 46, 13), (54, 44, 14), (26, 20, 13), (46, 18, 14)]
    _canopy(sp, lay)
    for i, (x, y) in enumerate([(12, 52), (24, 58), (47, 57), (59, 51), (36, 59)][: 4 + seed % 2]):
        sp.vl(x, y - 4, y + 2, C("darkwood", 2))
        k = "cyan" if i % 3 else "violet"
        sp.poly([(x, y + 1), (x + 3, y + 5), (x, y + 11), (x - 3, y + 5)], C(k, 1))
        sp.poly([(x, y + 1), (x - 3, y + 5), (x, y + 11)], C(k, 0)); sp.vl(x + 1, y + 4, y + 9, C(k, 2)); sp.p(x - 1, y + 4, C("white", 0))
    return fin(sp, 35, 84, (0, 0, 18, 6), (-6, -5, 12, 5))

def tree_small(seed=0):
    sp = Spr(46, 62)
    sp.box(20, 40, 26, 59, "wood"); sp.vl(24, 42, 59, C("wood", 2)); sp.r(17, 57, 29, 60, C("wood", 2))
    lay = [(23, 26, 16), (12, 33, 10), (34, 31, 10), (22, 14, 11)]
    if seed % 2: lay = [(23, 25, 17), (11, 34, 9), (35, 30, 10), (24, 13, 10)]
    _canopy(sp, lay, "grass2" if seed % 3 == 2 else "leaf")
    return fin(sp, 23, 59, (0, 0, 13, 4), (-5, -4, 10, 4))

def lamp_crystal():
    """drive lamp with a glowing crystal head"""
    sp = Spr(20, 64)
    sp.box(8, 20, 12, 60, "iron"); sp.vl(11, 20, 60, C("iron", 2))
    sp.r(5, 57, 15, 62, C("iron", 2)); sp.hl(5, 15, 57, C("iron", 0))
    sp.r(4, 18, 16, 21, C("gold", 2)); sp.hl(4, 16, 18, C("gold", 0))
    sp.poly([(10, 1), (15, 8), (13, 18), (7, 18), (5, 8)], C("cyan", 1))
    sp.poly([(10, 1), (5, 8), (7, 18), (10, 18)], C("cyan", 0)); sp.vl(12, 6, 17, C("cyan", 2)); sp.p(8, 6, C("white", 0)); sp.p(8, 7, C("white", 0))
    return fin(sp, 10, 61, (0, 0, 7, 2), (-3, -3, 6, 3))


def wave_frames(spr, x_from, n=6, amp=1.6, k=0.45):
    """cloth wave: columns right of x_from shift vertically on a travelling sine, growing toward the free end"""
    import math
    from PIL import Image
    src = spr.im; w, hh = src.size
    out = []
    for f in range(n):
        im = Image.new("RGBA", (w, hh + 4), (0, 0, 0, 0))
        im.paste(src.crop((0, 0, x_from, hh)), (0, 2))
        for x in range(x_from, w):
            g = min(1.0, (x - x_from + 1) / 6.0)
            dy = int(round(amp * g * math.sin(2 * math.pi * f / n - (x - x_from) * k)))
            col = src.crop((x, 0, x + 1, hh))
            im.alpha_composite(col, (x, 2 + dy))
        out.append(S(im, spr.ax, spr.ay + 2, spr.sh, spr.col))
    return out


def slide_tower():
    """playground tower with a ladder, a teal roof and a yellow slide"""
    sp = Spr(84, 74)
    for x in (6, 34): sp.box(x, 22, x + 4, 72, "iron")
    sp.box(4, 34, 40, 40, "wood"); sp.hl(4, 40, 39, C("wood", 3))
    sp.poly([(2, 22), (22, 6), (42, 22)], C("teal", 1)); sp.poly([(22, 6), (42, 22), (22, 22)], C("teal", 2))
    sp.r(20, 2, 24, 7, C("red", 1))
    for y in range(44, 72, 6): sp.hl(12, 32, y, C("iron", 1))
    sp.vl(12, 40, 72, C("iron", 2)); sp.vl(32, 40, 72, C("iron", 2))
    sp.poly([(40, 34), (48, 34), (82, 66), (82, 72), (74, 72), (40, 40)], C("gold", 1))
    sp.poly([(40, 34), (44, 34), (80, 68), (76, 68), (40, 38)], C("gold", 0))
    sp.line((40, 41), (74, 72), C("gold", 3))
    return fin(sp, 40, 72, (-38, -6, 82, 6), (-36, -12, 44, 12))

def swing_frames():
    """a two-seat swing set; the seats swing on a 6-frame loop"""
    out = []
    for k in range(6):
        sp = Spr(64, 54)
        sp.line((4, 52), (12, 4), C("red", 2), 2); sp.line((20, 52), (12, 4), C("red", 2), 2)
        sp.line((44, 52), (52, 4), C("red", 2), 2); sp.line((60, 52), (52, 4), C("red", 2), 2)
        sp.box(10, 2, 54, 6, "red")
        off = [0, 3, 5, 3, 0, -3][k], 
        o = [0, 3, 5, 3, -3, -5][k]
        for i, cx in enumerate((24, 40)):
            dx = o if i == 0 else -o
            sp.line((cx - 4, 6), (cx - 4 + dx, 36), C("iron", 2)); sp.line((cx + 4, 6), (cx + 4 + dx, 36), C("iron", 2))
            sp.box(cx - 6 + dx, 36, cx + 6 + dx, 40, "teal" if i == 0 else "gold")
        out.append(fin(sp, 32, 52, (-30, -4, 60, 4), (-30, -6, 60, 6)))
    return out

def sandbox():
    sp = Spr(56, 34)
    sp.box(0, 4, 56, 34, "wood"); sp.r(4, 8, 52, 30, C("sand", 1))
    for x, y in [(10, 14), (30, 20), (44, 12), (20, 24)]: sp.r(x, y, x + 4, y + 2, C("sand", 2))
    sp.box(34, 12, 42, 18, "red"); sp.line((42, 13), (46, 10), C("iron", 1))
    sp.el(12, 16, 22, 22, C("sand", 2)); sp.p(14, 16, C("sand", 0))
    return fin(sp, 28, 33, None, (-28, -10, 56, 10))


def community_board(label="GUILD", accent="teal"):
    """Community notice board for an occupation guild: wooden posts, coloured header with the guild name,
    pinned notes, a roster sheet and the guild emblem."""
    sp = Spr(84, 74)
    for x in (6, 72):
        sp.box(x, 10, x + 6, 74, "darkwood"); sp.vl(x + 1, 12, 72, C("wood", 2))
    sp.box(0, 2, 84, 14, accent); sp.hl(0, 84, 2, C(accent, 0)); sp.hl(0, 84, 13, C(accent, 3))
    sp.poly([(0, 2), (42, -6), (84, 2)], C(accent, 0))
    text_c(sp, 42, 5, label, C("white", 0), F3, 1, C(accent, 3))
    sp.box(4, 16, 80, 58, "wood"); sp.frame(4, 16, 80, 58, C("darkwood", 2))
    for i, (x, y, w, h) in enumerate([(8, 20, 16, 16), (27, 22, 14, 14), (60, 19, 16, 18), (10, 40, 18, 14), (31, 39, 15, 15)]):
        m = ["white", "sand", "white", "gold", "sand"][i]
        sp.box(x, y, x + w, y + h, m)
        for k in range(3): sp.hl(x + 2, x + w - 2, y + 4 + k * 3, C(m, 3))
        sp.p(x + w // 2, y + 1, C("red", 1))
    # roster sheet with a gem seal
    sp.box(49, 38, 76, 55, "cream")
    for k in range(4): sp.hl(52, 70 - (k % 2) * 4, 41 + k * 3, C("slate", 2))
    sp.poly([(70, 48), (74, 52), (70, 56), (66, 52)], C(accent, 1))
    return fin(sp, 42, 74, (0, 0, 40, 4), (-40, -6, 80, 6))
