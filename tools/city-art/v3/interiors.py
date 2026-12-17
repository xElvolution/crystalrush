"""Interiors: Town Hall, Supermarket, Tool Shop, your house and the Arena concourse.
Rooms use the same 32px grid, palette, ink outline and flat oval shadows as the city."""
from scene import Scene, h
from kit import *
from props import S, fin
import props as P
from buildings import window, door, plaque

def X(t): return t * T

# ------------------------------------------------------------------ furniture
def desk(w=96):
    sp = Spr(w, 50)
    sp.box(0, 10, w, 26, "darkwood"); sp.hl(0, w, 10, C("darkwood", 0))
    sp.box(2, 26, w - 2, 50, "darkwood"); sp.r(6, 30, w // 2 - 4, 46, C("darkwood", 2)); sp.r(w // 2 + 4, 30, w - 6, 46, C("darkwood", 2))
    sp.p(w // 4, 38, C("gold", 0)); sp.p(3 * w // 4, 38, C("gold", 0))
    sp.box(10, 4, 30, 12, "white"); sp.box(14, 2, 34, 10, "parchment" if "parchment" in PAL else "sand")
    sp.box(w - 24, 0, w - 16, 12, "cyan"); sp.r(w - 26, 10, w - 14, 13, C("gold", 1))
    sp.box(44, 6, 52, 12, "gold")
    return fin(sp, w // 2, 50, (0, 0, w // 2, 4), (-w // 2, -24, w, 24))

def bookshelf(w=64):
    sp = Spr(w, 76)
    sp.box(0, 0, w, 76, "darkwood")
    for y in (6, 28, 50):
        sp.r(4, y, w - 4, y + 20, C("darkwood", 3))
        x = 5
        i = 0
        while x < w - 6:
            bw = 4 + (h(w, y, x) % 3)
            m = ["red", "teal", "gold", "navy", "leaf", "purple"][h(x, y) % 6]
            hh = 14 + h(x, y, 1) % 6
            sp.r(x, y + 20 - hh, x + bw, y + 20, C(m, 1)); sp.vl(x, y + 20 - hh, y + 20, C(m, 0))
            x += bw + 1; i += 1
    return fin(sp, w // 2, 76, (0, 0, w // 2, 3), (-w // 2, -12, w, 12))

def plant():
    sp = Spr(28, 44)
    sp.box(6, 28, 22, 44, "terra"); sp.r(4, 26, 24, 31, C("terra", 2))
    for cx, cy, r in [(14, 14, 10), (7, 20, 7), (21, 19, 7)]:
        sp.el(cx - r, cy - r, cx + r, cy + r, C("leaf", 2)); sp.el(cx - r, cy - r, cx + r - 2, cy + r - 2, C("leaf", 1))
    sp.el(8, 6, 16, 14, C("leaf", 0))
    return fin(sp, 14, 44, (0, 0, 11, 3), (-10, -6, 20, 6))

def column():
    sp = Spr(24, 96)
    sp.box(0, 0, 24, 8, "white"); sp.box(0, 88, 24, 96, "white")
    sp.r(4, 8, 20, 88, C("white", 1)); sp.vl(4, 8, 88, C("white", 0)); sp.vl(17, 8, 88, C("white", 2)); sp.vl(19, 8, 88, C("white", 3))
    return fin(sp, 12, 96, (0, 0, 12, 3), (-12, -10, 24, 10))

def banner_wall(m="teal", emblem="cyan"):
    sp = Spr(28, 52)
    sp.r(0, 0, 28, 4, C("gold", 1))
    sp.box(2, 4, 26, 42, m); sp.poly([(2, 42), (14, 34), (26, 42), (26, 50), (14, 42), (2, 50)], C(m, 1))
    sp.poly([(14, 12), (20, 22), (14, 32), (8, 22)], C(emblem, 0)); sp.poly([(14, 12), (14, 32), (8, 22)], C(emblem, 1))
    return fin(sp, 14, 51)

def painting(kind="mine"):
    sp = Spr(56, 42)
    sp.box(0, 0, 56, 42, "gold")
    sp.r(4, 4, 52, 38, C("glass", 0))
    if kind == "mine":
        sp.poly([(4, 38), (20, 14), (34, 26), (44, 12), (52, 24), (52, 38)], C("rock", 1)); sp.poly([(24, 38), (28, 26), (32, 38)], INK)
        sp.poly([(40, 22), (43, 16), (46, 22), (43, 28)], C("cyan", 1))
    else:
        sp.r(4, 26, 52, 38, C("water", 1)); sp.el(18, 8, 30, 20, C("gold", 0)); sp.hl(8, 20, 30, C("water", 0))
    return fin(sp, 28, 41)

def window_wall():
    sp = Spr(48, 44)
    window(sp, 4, 4, 40, 34, "white")
    sp.box(0, 38, 48, 44, "white")
    return fin(sp, 24, 43)

def clock_wall():
    sp = Spr(30, 30)
    sp.el(0, 0, 30, 30, C("darkwood", 1)); sp.el(3, 3, 27, 27, C("white", 0))
    sp.line((15, 15), (15, 7), INK); sp.line((15, 15), (21, 15), INK)
    return fin(sp, 15, 29)

def quest_board_in():
    sp = Spr(80, 60)
    sp.box(0, 0, 80, 60, "darkwood"); sp.box(4, 10, 76, 56, "wood")
    plaque(sp, 40, -2, "QUESTS", "teal", "white", F3, 6)
    for i, (x, y) in enumerate([(8, 14), (24, 16), (42, 13), (60, 17), (12, 34), (32, 35), (52, 33)]):
        m = ["white", "sand", "white", "gold", "sand", "white", "white"][i]
        sp.box(x, y, x + 13, y + 15, m)
        for k in range(3): sp.hl(x + 2, x + 11, y + 4 + k * 3, C(m, 3))
        sp.p(x + 6, y + 1, C("red", 1))
    return fin(sp, 40, 59)

def bench_in():
    return P.bench()

def display_case(m="cyan"):
    sp = Spr(48, 52)
    sp.box(0, 30, 48, 52, "darkwood")
    sp.r(2, 2, 46, 30, C("glass", 0)); sp.frame(0, 0, 48, 31, C("gold", 2))
    sp.r(2, 24, 46, 30, C("darkwood", 0))
    for cx in (14, 34):
        sp.poly([(cx, 8), (cx + 5, 14), (cx + 5, 24), (cx - 5, 24), (cx - 5, 14)], C(m, 2)); sp.poly([(cx, 8), (cx, 24), (cx - 5, 24), (cx - 5, 14)], C(m, 1))
    sp.line((6, 6), (12, 2), C("white", 0))
    return fin(sp, 24, 52, (0, 0, 24, 3), (-24, -14, 48, 14))

def shelf(w=96, goods=("red", "gold", "leaf", "orange", "rose", "navy")):
    sp = Spr(w, 64)
    sp.box(0, 0, w, 64, "white"); sp.r(0, 60, w, 64, C("white", 3))
    for k, y in enumerate((8, 26, 44)):
        sp.r(3, y, w - 3, y + 16, C("white", 2)); sp.r(3, y + 14, w - 3, y + 16, C("iron", 1))
        x = 5
        while x < w - 9:
            m = goods[h(w, y, x) % len(goods)]
            kind = h(x, y, k) % 3
            if kind == 0: sp.box(x, y + 4, x + 7, y + 14, m)
            elif kind == 1: sp.el(x, y + 6, x + 7, y + 14, C(m, 1)); sp.p(x + 2, y + 8, C(m, 0))
            else: sp.box(x + 1, y + 1, x + 6, y + 14, m); sp.r(x + 2, y, x + 5, y + 2, C("white", 0))
            x += 9
    return fin(sp, w // 2, 64, (0, 0, w // 2, 4), (-w // 2, -16, w, 16))

def fridge(w=64):
    sp = Spr(w, 76)
    sp.box(0, 0, w, 76, "iron"); sp.r(0, 0, w, 8, C("teal", 1)); text_c(sp, w // 2, 1, "FRESH", C("white", 0), F3)
    for i, x in enumerate(range(4, w - 4, 20)):
        sp.r(x, 10, x + 18, 70, C("glass", 1)); sp.vl(x + 2, 12, 40, C("glass", 0))
        for y in (22, 38, 54):
            sp.hl(x, x + 18, y, C("iron", 2))
            for j in range(x + 2, x + 16, 5): sp.r(j, y - 6, j + 3, y, C(["leaf", "white", "orange", "rose"][(i + j + y) % 4], 1))
    return fin(sp, w // 2, 76, (0, 0, w // 2, 3), (-w // 2, -12, w, 12))

def counter(w=128, m="darkwood", register=True):
    sp = Spr(w, 46)
    sp.box(0, 10, w, 22, "white" if m == "white" else "wood"); sp.hl(0, w, 10, C("white", 0))
    sp.box(0, 22, w, 46, m)
    for x in range(8, w - 4, 24): sp.r(x, 26, x + 16, 42, C(m, 2))
    if register:
        sp.box(w - 40, 0, w - 14, 14, "iron"); sp.r(w - 36, 3, w - 18, 8, C("leaf", 0)); sp.box(w - 42, 12, w - 12, 16, "iron")
    sp.box(10, 4, 26, 12, "wood"); sp.el(12, 0, 24, 8, C("red", 1))
    return fin(sp, w // 2, 46, (0, 0, w // 2, 4), (-w // 2, -22, w, 22))

def produce(m="red"):
    return P.crate(m)

def sacks():
    sp = Spr(40, 30)
    for x, y in [(0, 8), (18, 6), (9, 0)]:
        sp.el(x, y + 4, x + 22, y + 24, C("sand", 2)); sp.el(x, y + 2, x + 20, y + 22, C("sand", 1)); sp.r(x + 7, y, x + 13, y + 5, C("sand", 3))
    text_c(sp, 11, 18, "W", C("darkwood", 2), F3)
    return fin(sp, 20, 30, (0, 0, 18, 3), (-18, -8, 36, 8))

def tool_rack(kind="pickaxe", w=64):
    sp = Spr(w, 60)
    sp.box(0, 0, w, 52, "darkwood"); sp.r(3, 3, w - 3, 49, C("wood", 2))
    for i, x in enumerate(range(10, w - 6, 14)):
        sp.r(x - 1, 4, x + 2, 8, C("iron", 2))
        if kind == "pickaxe":
            sp.r(x, 10, x + 2, 46, C("wood", 1)); sp.poly([(x - 8, 12), (x + 1, 8), (x + 10, 12), (x + 1, 14)], C("iron" if i % 2 else "cyan", 1))
        elif kind == "rod":
            sp.line((x, 8), (x + 2, 46), C("wood", 0)); sp.r(x - 1, 34, x + 3, 38, C("iron", 1)); sp.p(x + 3, 37, C("red", 1))
        else:
            sp.r(x, 14, x + 2, 46, C("wood", 1)); sp.r(x - 5, 8, x + 7, 14, C("iron", 1)); sp.hl(x - 5, x + 7, 8, C("iron", 0))
    sp.box(0, 52, w, 60, "darkwood")
    return fin(sp, w // 2, 60, (0, 0, w // 2, 3), (-w // 2, -10, w, 10))

def anvil():
    sp = Spr(44, 32)
    sp.box(14, 14, 30, 24, "iron"); sp.box(8, 24, 36, 32, "iron")
    sp.poly([(0, 4), (36, 4), (44, 8), (36, 14), (6, 14)], C("iron", 1)); sp.hl(2, 36, 4, C("iron", 0)); sp.hl(6, 36, 13, C("iron", 2))
    return fin(sp, 22, 32, (0, 0, 20, 3), (-18, -8, 36, 8))

def forge():
    sp = Spr(80, 84)
    sp.box(24, 0, 56, 40, "stone")
    sp.box(0, 34, 80, 84, "stone")
    for y in range(42, 84, 8):
        off = 0 if (y // 8) % 2 else 8
        sp.hl(1, 79, y, C("stone", 2))
        for x in range(off, 80, 16): sp.vl(x, y - 7, y, C("stone", 2))
    sp.el(16, 46, 64, 84, C("cave", 3)); sp.r(16, 64, 64, 84, C("cave", 3))
    sp.el(22, 60, 58, 84, C("orange", 2)); sp.r(22, 70, 58, 84, C("orange", 2)); sp.el(28, 66, 52, 84, C("orange", 1)); sp.el(34, 72, 46, 84, C("gold", 0))
    return fin(sp, 40, 84, (0, 0, 40, 4), (-40, -24, 80, 24))

def workbench():
    sp = Spr(72, 40)
    sp.box(0, 8, 72, 18, "wood"); sp.box(4, 18, 10, 40, "darkwood"); sp.box(62, 18, 68, 40, "darkwood"); sp.r(10, 30, 62, 33, C("darkwood", 1))
    sp.r(10, 2, 26, 8, C("iron", 1)); sp.line((34, 6), (48, 2), C("wood", 0), 2); sp.r(46, 0, 52, 4, C("iron", 1))
    sp.r(56, 4, 64, 8, C("cyan", 1))
    return fin(sp, 36, 40, (0, 0, 34, 3), (-34, -10, 68, 10))

def bed():
    sp = Spr(48, 76)
    sp.box(0, 0, 48, 14, "darkwood")
    sp.box(2, 12, 46, 70, "white"); sp.box(6, 16, 42, 28, "white")
    sp.box(2, 32, 46, 70, "teal"); sp.hl(2, 46, 32, C("teal", 0))
    for y in range(40, 70, 8): sp.hl(4, 44, y, C("teal", 2))
    sp.box(0, 66, 48, 76, "darkwood")
    return fin(sp, 24, 76, (0, 0, 24, 4), (-24, -50, 48, 50))

def chest():
    sp = Spr(40, 32)
    sp.box(0, 10, 40, 32, "wood"); sp.el(0, 0, 40, 20, C("wood", 1)); sp.r(0, 10, 40, 14, C("wood", 2))
    for x in (4, 34): sp.r(x, 2, x + 3, 32, C("gold", 2))
    sp.box(17, 12, 23, 20, "gold")
    return fin(sp, 20, 32, (0, 0, 19, 3), (-18, -10, 36, 10))

def table(w=64):
    sp = Spr(w, 40)
    sp.el(0, 0, w, 22, C("wood", 2)); sp.el(0, 0, w, 19, C("wood", 1)); sp.el(4, 2, w // 2, 10, C("wood", 0))
    sp.box(w // 2 - 3, 18, w // 2 + 3, 38, "darkwood"); sp.r(w // 2 - 10, 36, w // 2 + 10, 40, C("darkwood", 2))
    sp.box(w // 2 - 12, 4, w // 2 - 2, 10, "white"); sp.r(w // 2 + 6, 2, w // 2 + 12, 10, C("leaf", 1))
    return fin(sp, w // 2, 40, (0, 0, w // 2 - 2, 3), (-w // 2 + 4, -12, w - 8, 12))

def chair():
    sp = Spr(20, 34)
    sp.box(2, 0, 18, 16, "darkwood"); sp.box(0, 16, 20, 22, "wood"); sp.box(2, 22, 5, 34, "darkwood"); sp.box(15, 22, 18, 34, "darkwood")
    return fin(sp, 10, 34, (0, 0, 9, 2), (-8, -6, 16, 6))

def rug(w=96, hh=56, m="red"):
    sp = Spr(w, hh)
    sp.box(0, 0, w, hh, m); sp.frame(4, 4, w - 4, hh - 4, C("gold", 1))
    sp.poly([(w // 2, 12), (w // 2 + 18, hh // 2), (w // 2, hh - 12), (w // 2 - 18, hh // 2)], C(m, 0))
    return S(sp.im, w // 2, hh, None, None)

def fireplace():
    sp = Spr(72, 76)
    sp.box(0, 0, 72, 76, "stone")
    for y in range(8, 76, 10):
        off = 0 if (y // 10) % 2 else 9
        sp.hl(1, 71, y, C("stone", 2))
        for x in range(off, 72, 18): sp.vl(x, y - 9, y, C("stone", 2))
    sp.box(0, 26, 72, 32, "darkwood")
    sp.el(14, 40, 58, 76, C("cave", 3)); sp.r(14, 56, 58, 76, C("cave", 3)); sp.el(22, 54, 50, 76, C("orange", 1)); sp.el(28, 62, 44, 76, C("gold", 0))
    sp.box(10, 18, 18, 26, "gold"); sp.box(54, 16, 62, 26, "cyan")
    return fin(sp, 36, 76, (0, 0, 36, 3), (-36, -14, 72, 14))

def turnstile():
    sp = Spr(36, 34)
    sp.box(0, 4, 10, 34, "iron"); sp.box(26, 4, 36, 34, "iron")
    sp.r(10, 14, 26, 17, C("gold", 1)); sp.r(17, 8, 20, 24, C("gold", 2))
    sp.r(2, 0, 8, 4, C("leaf", 0)); sp.r(28, 0, 34, 4, C("leaf", 0))
    return fin(sp, 18, 34, (0, 0, 17, 3), (-18, -8, 36, 8))

def trophy_case():
    sp = Spr(96, 72)
    sp.box(0, 0, 96, 72, "darkwood"); sp.r(4, 4, 92, 56, C("glass", 0))
    for i, x in enumerate((16, 40, 64, 84)):
        m = ["gold", "white", "orange", "gold"][i]
        sp.box(x - 6, 30 - (i % 2) * 6, x + 6, 42, m); sp.el(x - 9, 22 - (i % 2) * 6, x + 9, 36 - (i % 2) * 6, C(m, 1)); sp.box(x - 7, 42, x + 7, 48, "darkwood")
    sp.r(4, 48, 92, 56, C("darkwood", 0))
    plaque(sp, 48, 58, "CHAMPIONS", "navy", "gold", F3, 4)
    return fin(sp, 48, 72, (0, 0, 46, 3), (-46, -12, 92, 12))

def poster(kind=0):
    sp = Spr(40, 52)
    m = ["navy", "teal", "red"][kind % 3]
    sp.box(0, 0, 40, 52, m); sp.r(4, 4, 36, 30, C("white", 0))
    if kind % 3 == 0:
        sp.poly([(20, 6), (28, 18), (20, 28), (12, 18)], C("cyan", 1))
    elif kind % 3 == 1:
        sp.line((10, 26), (28, 8), C("wood", 1), 2); sp.poly([(24, 6), (34, 10), (28, 12)], C("iron", 0))
    else:
        sp.el(10, 10, 30, 26, C("gold", 1))
    for k in range(3): sp.hl(6, 34, 36 + k * 5, C(m, 0))
    return fin(sp, 20, 51)

def doormat():
    sp = Spr(64, 16)
    sp.box(0, 0, 64, 16, "red"); sp.frame(2, 2, 62, 14, C("gold", 1))
    return S(sp.im, 32, 16, None, None)

# ------------------------------------------------------------------ room shell
def room(sid, name, tw, th, floor, wall_rows=3, door_x=None, back="city", back_at=None, back_face="down", view=360):
    s = Scene(sid, name, tw, th)
    s.extra["indoor"] = True; s.extra["view"] = view; s.extra["bg"] = "#1c1830"
    s.fill(0, 0, tw, th, floor)
    s.fill(0, 0, tw, 1, "B"); s.fill(0, th - 1, tw, th, "B"); s.fill(0, 0, 1, th, "B"); s.fill(tw - 1, 0, tw, th, "B")
    s.fill(1, 1, tw - 1, 1 + wall_rows, "H")
    dx = door_x if door_x is not None else tw // 2
    s.fill(dx - 1, th - 1, dx + 1, th, floor)
    # solid walls
    s.colliders += [[0, 0, X(tw), X(1 + wall_rows) - 4], [0, 0, X(1) - 2, X(th)], [X(tw - 1) + 2, 0, X(1), X(th)],
                    [0, X(th - 1) + 6, X(dx - 1), X(1)], [X(dx + 1), X(th - 1) + 6, X(tw - dx - 1), X(1)]]
    s.put("doormat", doormat(), X(dx), X(th - 1) + 4, collide=False, shadow=False, sort=0)
    s.door("exit_" + sid, "Go outside", X(dx), X(th - 1) - 14, 64, 26, kind="door", to=back, at=back_at, face=back_face, title=name)
    if sid == "home": s.interact[-1]["back"] = True
    s.spawn = (X(dx), X(th - 1) - 10)
    return s, dx

def pew(w=176):
    """council pew seen from behind: seat with a tall carved back facing the viewer"""
    sp = Spr(w, 30)
    sp.box(0, 0, w, 8, "wood"); sp.hl(0, w, 6, C("wood", 2))
    sp.box(0, 8, w, 26, "darkwood"); sp.hl(0, w, 8, C("darkwood", 0))
    for x in range(10, w - 8, 24): sp.r(x, 12, x + 16, 22, C("darkwood", 2)); sp.hl(x, x + 16, 12, C("darkwood", 3))
    sp.box(0, 4, 6, 30, "darkwood"); sp.box(w - 6, 4, w, 30, "darkwood")
    return fin(sp, w // 2, 30, (0, 0, w // 2, 3), (-w // 2, -14, w, 14))

def podium():
    sp = Spr(64, 58)
    sp.box(0, 40, 64, 58, "stone"); sp.hl(0, 64, 40, C("stone", 0))
    sp.box(14, 8, 50, 44, "darkwood"); sp.r(18, 14, 46, 38, C("darkwood", 2))
    sp.box(10, 2, 54, 10, "wood")
    sp.poly([(32, 18), (38, 26), (32, 34), (26, 26)], C("cyan", 1)); sp.poly([(32, 18), (32, 34), (26, 26)], C("cyan", 0))
    sp.box(24, 0, 32, 4, "white")
    return fin(sp, 32, 58, (0, 0, 32, 4), (-30, -18, 60, 18))

def door_sign(label):
    w = len(label) * 6 + 12
    sp = Spr(w, 15)
    plaque(sp, w // 2, 0, label, "navy", "gold", F5, 5)
    return fin(sp, w // 2, 15)

def townhall():
    TW, TH = 40, 28
    s, dx = room("townhall", "Town Hall", TW, TH, "K", 3, back_at=[X(48), X(29) + 26])
    # rooms: office (cols 1-10), council chamber (12-27), records (29-38) on top; hallway rows 15-17; lobby rows 21-26
    s.fill(1, 4, 11, 12, "O"); s.fill(12, 4, 28, 12, "o"); s.fill(29, 4, 39, 12, "o")
    s.fill(11, 1, 12, 12, "B"); s.fill(28, 1, 29, 12, "B")
    s.fill(1, 12, 39, 13, "B"); s.fill(1, 13, 39, 15, "H")
    s.fill(1, 18, 39, 19, "B"); s.fill(1, 19, 39, 21, "H")
    gaps_top = [(5, 7), (18, 22), (33, 35)]
    for a, b in gaps_top: s.fill(a, 12, b, 15, "K")
    s.fill(5, 12, 7, 15, "O"); s.fill(18, 12, 22, 15, "o"); s.fill(33, 12, 35, 15, "o")
    s.fill(16, 18, 24, 21, "K")
    def wall_cols(row0, row1, gaps):
        xs = [1] + [v for g in gaps for v in g] + [39]
        for i in range(0, len(xs), 2):
            a, b = xs[i], xs[i + 1]
            if b > a: s.colliders.append([X(a), X(row0), X(b - a), X(row1) - X(row0) - 4])
    wall_cols(12, 15, gaps_top); wall_cols(18, 21, [(16, 24)])
    s.colliders += [[X(11), 0, X(1), X(12)], [X(28), 0, X(1), X(12)]]
    # ---------------------------------------------------------------- mayor's office
    s.put("window_wall", window_wall(), X(3), X(3) + 10, collide=False, shadow=False)
    s.put("window_wall", window_wall(), X(9), X(3) + 10, collide=False, shadow=False)
    s.put("bookshelf", bookshelf(64), X(2) + 8, X(4) + 30)
    s.put("fireplace", fireplace(), X(6), X(4) + 34)
    s.put("bookshelf", bookshelf(64), X(10) - 8, X(4) + 30)
    s.put("rug_teal", rug(128, 64, "teal"), X(6), X(10) + 24, collide=False, shadow=False, sort=0)
    s.put("desk", desk(112), X(6), X(8) + 8)
    s.put("plant", plant(), X(1) + 16, X(11) + 22); s.put("plant", plant(), X(11) - 16, X(11) + 22)
    s.put("display_case", display_case("cyan"), X(2) + 4, X(8) + 10)
    s.put("chair", chair(), X(9) + 8, X(9) + 30)
    s.lights += [[X(6), X(4) + 10, 70, "lamp"], [X(6) + 40, X(7), 34, "crystal"]]
    s.npcs.append(dict(name="Mayor Hollis", sheet="mayor", route=[[X(6), X(7) - 4]], idle=4, face="down", id="mayor"))
    s.door("talk_mayor", "Talk to Mayor Hollis", X(6), X(8) + 12, 112, 30, kind="talk", npc="mayor", title="Mayor")
    # ---------------------------------------------------------------- council chamber
    s.put("banner_wall", banner_wall(), X(15), X(4) - 2, collide=False, shadow=False)
    s.put("banner_wall", banner_wall(), X(25), X(4) - 2, collide=False, shadow=False)
    s.put("banner_navy", banner_wall("navy", "gold"), X(18), X(4) - 2, collide=False, shadow=False)
    s.put("banner_navy", banner_wall("navy", "gold"), X(22), X(4) - 2, collide=False, shadow=False)
    s.put("clock_wall", clock_wall(), X(20), X(3) - 6, collide=False, shadow=False)
    s.put("window_wall", window_wall(), X(13), X(3) + 10, collide=False, shadow=False)
    s.put("window_wall", window_wall(), X(27), X(3) + 10, collide=False, shadow=False)
    s.put("rug_red", rug(64, 230, "red"), X(20), X(12) + 20, collide=False, shadow=False, sort=0)
    s.put("podium", podium(), X(20), X(6) + 14)
    for y in (X(8) + 16, X(10), X(11) + 16):
        s.put("pew", pew(176), X(15) + 24, y); s.put("pew", pew(176), X(24) + 8, y)
    for x in (X(12) + 18, X(28) - 18): s.put("plant", plant(), x, X(5) + 14)
    s.lights += [[X(20), X(5), 80, "crystal"], [X(14), X(6), 50, "lamp"], [X(26), X(6), 50, "lamp"]]
    s.npcs.append(dict(name="Councillor Bea", sheet="councillor", route=[[X(20), X(5) + 26]], idle=4, face="down", id="bea"))
    s.door("talk_bea", "Talk to Councillor Bea", X(20), X(7) + 10, 64, 26, kind="talk", npc="bea", title="Council Chamber")
    seated = [("Settler Ivo", "npc_1", X(13) + 24, X(8) + 10), ("Settler Pia", "npc_3", X(16) + 16, X(10) - 6), ("Settler Ken", "npc_4", X(23) + 8, X(8) + 10),
              ("Settler Lu", "npc_6", X(26) + 8, X(11) + 10), ("Settler Ama", "npc_5", X(14) + 8, X(11) + 10)]
    for name, sh, x, y in seated:
        s.npcs.append(dict(name=name, sheet=sh, route=[[x, y]], idle=99, face="up", seated=True))
    # ---------------------------------------------------------------- records room
    s.put("quest_board_in", quest_board_in(), X(33) + 16, X(4) + 26)
    s.put("bookshelf", bookshelf(64), X(30) + 8, X(4) + 30)
    s.put("bookshelf", bookshelf(64), X(38) - 8, X(4) + 30)
    s.put("table", table(80), X(33) + 16, X(9) + 16)
    s.put("chair", chair(), X(31) + 16, X(9) + 20); s.put("chair", chair(), X(36) + 8, X(9) + 20)
    s.put("display_case_v", display_case("violet"), X(38) - 4, X(10) + 10)
    s.put("plant", plant(), X(29) + 16, X(11) + 22)
    s.npcs.append(dict(name="Zara", sheet="npc_5", route=[[X(36), X(6) + 4]], idle=4, face="down", id="zara"))
    s.door("talk_quests", "Read the quest board", X(33) + 16, X(5) + 10, 96, 26, kind="talk", npc="zara", title="Records Room")
    s.lights += [[X(33) + 16, X(5), 60, "lamp"]]
    # ---------------------------------------------------------------- hallway
    s.put("sign_mayor", door_sign("MAYOR"), X(6), X(13) + 4, collide=False, shadow=False)
    s.put("sign_council", door_sign("COUNCIL"), X(20), X(13) + 4, collide=False, shadow=False)
    s.put("sign_records", door_sign("RECORDS"), X(34), X(13) + 4, collide=False, shadow=False)
    s.put("painting_mine", painting("mine"), X(11) + 16, X(14) + 12, collide=False, shadow=False)
    s.put("painting_lake", painting("lake"), X(27) + 16, X(14) + 12, collide=False, shadow=False)
    s.put("banner_wall", banner_wall(), X(14), X(15) - 4, collide=False, shadow=False)
    s.put("banner_wall", banner_wall(), X(26), X(15) - 4, collide=False, shadow=False)
    s.put("runner", rug(1152, 44, "red"), X(20), X(17) + 14, collide=False, shadow=False, sort=0)
    s.put("plant", plant(), X(1) + 16, X(17) + 26); s.put("plant", plant(), X(39) - 16, X(17) + 26)
    # ---------------------------------------------------------------- lobby
    for x in (X(4), X(8), X(32), X(36)): s.put("window_wall", window_wall(), x, X(20) + 10, collide=False, shadow=False)
    s.put("painting_mine", painting("mine"), X(12), X(20) + 4, collide=False, shadow=False)
    s.put("painting_lake", painting("lake"), X(28), X(20) + 4, collide=False, shadow=False)
    s.put("counter_rec", counter(160, "darkwood", register=False), X(8), X(23) + 16)
    s.put("plant", plant(), X(3), X(23) + 10)
    s.npcs.append(dict(name="Clerk Wren", sheet="clerk", route=[[X(8), X(22) + 18]], idle=4, face="down", id="wren"))
    s.door("talk_wren", "Talk to Clerk Wren", X(8), X(24) + 4, 160, 26, kind="talk", npc="wren", title="Reception")
    for x in (X(15) + 8, X(25) - 8): s.put("column", column(), x, X(22) + 16)
    s.put("rug_teal", rug(128, 64, "teal"), X(20), X(26) + 4, collide=False, shadow=False, sort=0)
    for x, y in [(X(29), X(23)), (X(33), X(23)), (X(29), X(25) + 12), (X(33), X(25) + 12)]: s.put("bench", P.bench(), x, y)
    s.put("display_case", display_case("cyan"), X(37), X(23) + 8)
    s.put("plant", plant(), X(38) - 4, X(26) + 18); s.put("plant", plant(), X(1) + 16, X(26) + 18)
    for x in (X(5), X(9)): s.put("bench", P.bench(), x, X(26) + 8)
    s.put("plant", plant(), X(12) + 8, X(26) + 18); s.put("plant", plant(), X(27) + 8, X(26) + 18)
    s.npcs.append(dict(name="Visitor Ade", sheet="npc_4", route=[[X(20), X(23)], [X(20), X(16) + 8], [X(10), X(16) + 8], [X(30), X(16) + 8], [X(20), X(16) + 8]], idle=2))
    s.lights += [[X(8), X(22), 50, "lamp"], [X(20), X(24), 60, "lamp"]]
    # zones
    s.zones += [dict(name="Mayor's Office", x=X(1), y=0, w=X(10), h=X(12)), dict(name="Council Chamber", x=X(12), y=0, w=X(16), h=X(12)),
                dict(name="Records Room", x=X(29), y=0, w=X(10), h=X(12)), dict(name="Hallway", x=0, y=X(12), w=X(40), h=X(6)),
                dict(name="Town Hall Lobby", x=0, y=X(18), w=X(40), h=X(10))]
    return s

def produce_stand():
    """angled wooden produce stand with three bins and a striped awning sign"""
    sp = Spr(104, 58)
    sp.box(2, 30, 102, 58, "wood"); sp.hl(2, 102, 44, C("wood", 3))
    for i, (m, hi) in enumerate([("red", "rose"), ("orange", "gold"), ("leaf", "leaf")]):
        x0 = 6 + i * 32
        sp.box(x0, 22, x0 + 28, 36, "darkwood")
        for k in range(9):
            fx = x0 + 3 + (k % 4) * 6 + (k // 4) % 2 * 3; fy = 18 + (k // 4) * 4
            sp.el(fx, fy, fx + 6, fy + 6, C(m, 1)); sp.p(fx + 1, fy + 1, C(hi, 0))
    for i in range(13):
        sp.r(i * 8, 0, i * 8 + 8, 10, C("red" if i % 2 == 0 else "white", 1 if i % 2 == 0 else 0))
    sp.hl(0, 104, 10, C("red", 3))
    sp.box(30, 1, 74, 9, "cream"); text_c(sp, 52, 2, "FRESH", C("leaf", 3), F3)
    sp.vl(2, 10, 30, C("darkwood", 1)); sp.vl(101, 10, 30, C("darkwood", 1))
    return fin(sp, 52, 57, (-50, -4, 100, 4), (-50, -14, 100, 14))

def basket_stack():
    sp = Spr(30, 30)
    for k in range(4):
        y = 18 - k * 4
        sp.box(2, y, 28, y + 10, "red"); sp.hl(4, 26, y + 3, C("red", 0)); sp.hl(4, 26, y + 7, C("red", 3))
    sp.r(9, 2, 21, 4, C("iron", 1)); sp.vl(9, 2, 8, C("iron", 1)); sp.vl(20, 2, 8, C("iron", 1))
    return fin(sp, 15, 29, (-13, -3, 26, 3), (-12, -6, 24, 6))

def drinks_cooler():
    sp = Spr(40, 62)
    sp.box(0, 0, 40, 62, "teal"); sp.r(4, 10, 36, 56, C("glass", 0)); sp.frame(3, 9, 37, 57, C("teal", 3))
    sp.box(0, 0, 40, 9, "red"); text_c(sp, 20, 1, "COLD", C("white", 0), F3)
    for row, y in enumerate((14, 26, 38, 50)):
        sp.hl(4, 36, y + 6, C("iron", 2))
        for k, x in enumerate(range(6, 34, 5)):
            m = ["red", "orange", "leaf", "cyan"][(row + k) % 4]
            sp.r(x, y - 2, x + 3, y + 6, C(m, 1)); sp.p(x, y - 2, C(m, 0))
    sp.line((8, 12), (14, 20), C("white", 0))
    return fin(sp, 20, 61, (0, 0, 20, 3), (-20, -10, 40, 10))

def store_sign():
    sp = Spr(100, 30)
    sp.box(0, 0, 100, 30, "teal"); sp.frame(2, 2, 98, 28, C("gold", 1))
    text_c(sp, 50, 7, "CRYSTAL", C("cream", 0), F3); text_c(sp, 50, 16, "MART", C("gold", 0), F3)
    sp.poly([(12, 9), (17, 15), (12, 21), (7, 15)], C("cyan", 1)); sp.poly([(88, 9), (93, 15), (88, 21), (83, 15)], C("cyan", 1))
    return fin(sp, 50, 30)

def market():
    s, dx = room("market", "Supermarket", 22, 15, "m", 3, back_at=[X(9) + 16, X(53) + 6])
    for x in (X(3), X(5), X(7), X(15), X(17), X(19)):
        s.put("fridge", fridge(64), x, X(4) + 20, collide=True)
    for row, y in enumerate((X(7) + 16, X(10) + 16)):
        for x in (X(4), X(8) + 16, X(15) + 16):
            g = [("red", "gold", "orange"), ("leaf", "rose", "navy"), ("gold", "white", "red")][(row + x // 100) % 3]
            s.put("shelf_%d" % ((row * 3 + x // 100) % 3), shelf(96, g + ("teal",)), x, y)
    s.put("counter", counter(128, "teal" if False else "darkwood"), X(dx) + 120, X(12) + 20)
    s.put("crate_red", P.crate("red"), X(1) + 20, X(12) + 10); s.put("crate_orange", P.crate("orange"), X(1) + 20, X(13) + 26)
    s.put("sacks", sacks(), X(6), X(13) + 20)
    s.put("plant", plant(), X(20) + 20, X(13) + 26)
    s.put("store_sign", store_sign(), X(11), X(2) + 26, collide=False, shadow=False)
    s.put("poster_0", poster(0), X(8) + 20, X(3) + 22, collide=False, shadow=False)
    s.put("poster_2", poster(2), X(13) + 12, X(3) + 22, collide=False, shadow=False)
    s.put("produce_stand", produce_stand(), X(5) + 8, X(12) + 14)
    s.put("basket_stack", basket_stack(), X(9) + 20, X(13) + 26)
    s.put("basket_stack", basket_stack(), X(13) + 12, X(13) + 26)
    s.put("drinks_cooler", drinks_cooler(), X(20) + 8, X(8) + 10)
    s.put("drinks_cooler", drinks_cooler(), X(20) + 8, X(10) + 24)
    s.put("display_case", display_case("rose"), X(12) - 4, X(8) + 26)
    s.put("rug_m", rug(128, 56, "teal"), X(15) + 24, X(13) + 30, collide=False, shadow=False, sort=0)
    s.npcs.append(dict(name="Shopper Lola", sheet="npc_3", route=[[X(13) + 12, X(12)], [X(13) + 12, X(6) + 12], [X(6) + 16, X(6) + 12], [X(6) + 16, X(9) + 12], [X(18), X(9) + 12], [X(18), X(12)]], idle=3))
    s.npcs.append(dict(name="Mira", sheet="cashier", route=[[X(dx) + 140, X(11) + 22]], idle=4, face="down", id="mira"))
    s.door("talk_mira", "Talk to Mira", X(dx) + 120, X(12) + 22, 100, 26, kind="talk", npc="mira", title="Supermarket")
    s.lights.append([X(11), X(3), 70, "lamp"])
    s.zones.append(dict(name="Supermarket", x=0, y=0, w=X(22), h=X(15)))
    return s

def grindstone():
    sp = Spr(34, 34)
    sp.box(4, 20, 30, 34, "darkwood"); sp.r(6, 22, 28, 32, C("darkwood", 2))
    sp.el(7, 2, 27, 24, C("stone", 2)); sp.el(9, 4, 25, 22, C("stone", 1)); sp.el(14, 9, 20, 15, C("iron", 2))
    sp.line((17, 12), (32, 6), C("wood", 2), 2); sp.p(10, 6, C("white", 0))
    return fin(sp, 17, 33, (-15, -3, 30, 3), (-14, -8, 28, 8))

def lumber_pile():
    sp = Spr(56, 28)
    for row, y in enumerate((16, 9, 2)):
        for k in range(4 - row):
            x = 4 + row * 6 + k * 12
            sp.el(x, y, x + 12, y + 12, C("wood", 2)); sp.el(x + 2, y + 2, x + 10, y + 10, C("wood", 0)); sp.p(x + 6, y + 6, C("wood", 2))
    return fin(sp, 28, 27, (-26, -3, 52, 3), (-26, -10, 52, 10))

def wardrobe():
    sp = Spr(44, 60)
    sp.box(0, 4, 44, 60, "wood"); sp.box(0, 0, 44, 6, "darkwood")
    sp.r(3, 9, 21, 56, C("wood", 1)); sp.r(23, 9, 41, 56, C("wood", 1)); sp.vl(22, 8, 57, C("wood", 3))
    sp.r(18, 30, 20, 34, C("gold", 1)); sp.r(24, 30, 26, 34, C("gold", 1))
    return fin(sp, 22, 59, (0, 0, 22, 3), (-22, -12, 44, 12))

def snack_stand():
    sp = Spr(80, 60)
    sp.box(2, 30, 78, 60, "red"); sp.hl(2, 78, 44, C("red", 3)); sp.box(6, 46, 74, 56, "cream")
    text_c(sp, 40, 48, "SNACKS", C("red", 2), F3)
    for i in range(10): sp.r(i * 8, 0, i * 8 + 8, 12, C("gold" if i % 2 == 0 else "white", 1 if i % 2 == 0 else 0))
    sp.hl(0, 80, 12, C("gold", 3)); sp.vl(4, 12, 30, C("iron", 2)); sp.vl(75, 12, 30, C("iron", 2))
    for k, x in enumerate(range(10, 70, 12)):
        m = ["orange", "gold", "rose", "white", "red"][k % 5]
        sp.r(x, 22, x + 8, 30, C(m, 1)); sp.p(x + 1, 22, C(m, 0))
    return fin(sp, 40, 59, (-38, -4, 76, 4), (-38, -16, 76, 16))

def vending():
    sp = Spr(36, 60)
    sp.box(0, 0, 36, 60, "navy"); sp.r(4, 6, 24, 46, C("glass", 0)); sp.frame(3, 5, 25, 47, C("navy", 3))
    for row in range(4):
        for k in range(3):
            m = ["red", "leaf", "gold", "cyan"][(row + k) % 4]; x = 6 + k * 6; y = 9 + row * 9
            sp.r(x, y, x + 4, y + 6, C(m, 1))
    sp.r(27, 10, 33, 16, C("cyan", 1)); sp.r(27, 20, 33, 30, C("iron", 1)); sp.r(6, 50, 22, 56, C("navy", 3))
    return fin(sp, 18, 59, (0, 0, 18, 3), (-18, -10, 36, 10))

def toolshop():
    s, dx = room("toolshop", "Tool Shop", 18, 13, "o", 3, back_at=[X(19) + 16, X(53) + 6])
    s.put("tool_rack_pick", tool_rack("pickaxe"), X(3), X(4) + 26, collide=True)
    s.put("tool_rack_rod", tool_rack("rod"), X(5) + 8, X(4) + 26, collide=True)
    s.put("tool_rack_hoe", tool_rack("hoe"), X(8), X(4) + 26, collide=True)
    s.put("forge", forge(), X(14), X(5) + 16)
    s.put("anvil", anvil(), X(11) + 8, X(7) + 4)
    s.put("workbench", workbench(), X(3), X(9))
    s.put("counter_t", counter(112, "darkwood", register=False), X(dx) + 96, X(9) + 16)
    s.put("barrel", P.barrel(), X(16) + 10, X(11) + 8); s.put("barrel", P.barrel(), X(16) + 10, X(10) + 2)
    s.put("crate_orange", P.crate("orange"), X(1) + 22, X(11) + 10)
    s.put("grindstone", grindstone(), X(16) + 4, X(7) + 22)
    s.put("lumber_pile", lumber_pile(), X(6) + 16, X(11) + 22)
    s.put("display_case_tools", display_case("cyan"), X(13) + 20, X(12) - 2)
    s.put("tool_rack_pick2", tool_rack("pickaxe", 48), X(10) + 8, X(4) + 26, collide=True)
    s.put("rug_t", rug(96, 48, "red"), X(dx), X(10) + 26, collide=False, shadow=False, sort=0)
    s.put("plant", plant(), X(1) + 22, X(8) + 20)
    s.npcs.append(dict(name="Smith Garo", sheet="smith", route=[[X(dx) + 112, X(8) + 18]], idle=4, face="down", id="garo"))
    s.door("talk_garo", "Talk to Smith Garo", X(dx) + 96, X(9) + 18, 100, 26, kind="talk", npc="garo", title="Tool Shop")
    s.lights += [[X(14), X(5), 90, "forge"]]
    s.smoke = []
    s.zones.append(dict(name="Tool Shop", x=0, y=0, w=X(18), h=X(13)))
    return s

def home():
    s, dx = room("home", "Your House", 14, 11, "o", 3, back_at=[X(8), X(65) + 6])
    s.put("bed", bed(), X(2) + 8, X(6) + 20)
    s.put("chest", chest(), X(4) + 12, X(5) + 14)
    s.put("fireplace", fireplace(), X(dx), X(4) + 22)
    s.put("bookshelf", bookshelf(64), X(11) + 8, X(4) + 30)
    s.put("rug", rug(112, 64, "teal"), X(dx), X(9), collide=False, shadow=False, sort=0)
    s.put("table", table(64), X(9) + 16, X(7) + 16)
    s.put("chair", chair(), X(8) + 6, X(7) + 18); s.put("chair", chair(), X(11) + 6, X(7) + 18)
    s.put("plant", plant(), X(12) + 20, X(9) + 20)
    s.put("wardrobe", wardrobe(), X(2) + 8, X(9) + 28)
    s.put("plant", plant(), X(4) + 16, X(9) + 26)
    s.put("crystal_lamp", P.crystal_cluster("cyan", False), X(5) + 4, X(5) + 14, collide=False)
    s.put("window_wall", window_wall(), X(4), X(3) + 10, collide=False, shadow=False)
    s.put("painting_lake", painting("lake"), X(9) + 16, X(3) + 4, collide=False, shadow=False)
    s.door("use_bed", "Rest in bed", X(2) + 8, X(6) + 22, 52, 24, kind="bed", title="Bed")
    s.door("use_chest", "Open your storage chest", X(4) + 12, X(5) + 16, 44, 22, kind="chest", title="Storage")
    s.lights += [[X(dx), X(5), 70, "forge"]]
    s.zones.append(dict(name="Your House", x=0, y=0, w=X(14), h=X(11)))
    return s

def arena_hall():
    s, dx = room("arena", "Crystal Arena Concourse", 24, 13, "n", 3, back_at=[X(14) + 16, X(38) + 34])
    s.fill(dx - 1, 4, dx + 1, 12, "O")
    for i, x in enumerate((X(3), X(6), X(18), X(21))):
        s.put("poster_%d" % (i % 3), poster(i), x, X(3) + 12, collide=False, shadow=False)
    s.put("banner_navy", banner_wall("navy", "gold"), X(9), X(4) - 2, collide=False, shadow=False)
    s.put("banner_navy", banner_wall("navy", "gold"), X(15), X(4) - 2, collide=False, shadow=False)
    for x in (X(dx) - 54, X(dx) - 18, X(dx) + 18, X(dx) + 54):
        s.put("turnstile", turnstile(), x, X(5) + 16)
    s.put("trophy_case", trophy_case(), X(4), X(8))
    s.put("trophy_case", trophy_case(), X(20), X(8))
    s.put("counter_a", counter(112, "darkwood"), X(dx) - 150, X(10) + 8)
    for x in (X(2) + 8, X(22) - 8): s.put("plant", plant(), x, X(12) - 4)
    s.put("bench", P.bench(), X(16) + 16, X(11) + 10); s.put("bench", P.bench(), X(19) + 16, X(11) + 10)
    s.put("snack_stand", snack_stand(), X(3) + 8, X(11) + 22)
    s.put("vending", vending(), X(1) + 24, X(8) + 26); s.put("vending", vending(), X(22) + 6, X(8) + 26)
    s.put("bench", P.bench(), X(16) + 16, X(8) + 26); s.put("bench", P.bench(), X(8) + 16, X(8) + 26)
    s.lights += [[X(4) + 16, X(10), 70, "lamp"], [X(20), X(8) - 30, 60, "crystal"], [X(4), X(8) - 30, 60, "crystal"]]
    s.npcs.append(dict(name="Fan Rio", sheet="npc_1", route=[[X(9), X(7) + 20], [X(16), X(7) + 20], [X(16), X(10)], [X(9), X(10)]], idle=2))
    s.npcs.append(dict(name="Fan Dee", sheet="npc_5", route=[[X(18), X(10) + 10], [X(14), X(7) + 8], [X(10), X(10) + 10]], idle=3))
    s.npcs.append(dict(name="Usher Tam", sheet="usher", route=[[X(dx) - 150, X(9) + 12]], idle=4, face="down", id="tam"))
    s.door("talk_tam", "Talk to Usher Tam", X(dx) - 150, X(10) + 10, 100, 26, kind="talk", npc="tam", title="Arena")
    s.door("gate_pitch", "Look through the gates", X(dx), X(6) + 4, 128, 24, kind="talk", npc="pitch", title="Arena Gates")
    s.zones.append(dict(name="Arena Concourse", x=0, y=0, w=X(24), h=X(13)))
    return s

SCENES = [townhall, market, toolshop, home, arena_hall]


# ------------------------------------------------------------------ city house interiors (deed houses, open for tours)
def wall_shelf(w=64):
    """wall shelf with jars and books"""
    sp = Spr(w, 40)
    sp.box(0, 22, w, 27, "wood"); sp.r(2, 27, 5, 34, C("darkwood", 1)); sp.r(w - 5, 27, w - 2, 34, C("darkwood", 1))
    cols = ["cyan", "leaf", "gold", "rose", "orange"]
    x = 4
    i = 0
    while x < w - 8:
        m = cols[i % 5]
        if i % 3 == 2:
            for k in range(3): sp.r(x + k * 3, 8 + (k % 2) * 2, x + k * 3 + 2, 22, C(["red", "navy", "teal"][k], 1))
            x += 11
        else:
            sp.r(x, 12, x + 7, 22, C(m, 1)); sp.hl(x, x + 7, 12, C(m, 0)); sp.r(x + 2, 9, x + 5, 12, C("wood", 2))
            x += 10
        i += 1
    return fin(sp, w // 2, 36, None, None)

def wall_clock():
    sp = Spr(20, 30)
    sp.box(2, 0, 18, 20, "darkwood"); sp.el(4, 2, 16, 14, C("cream", 0)); sp.p(10, 8, INK); sp.vl(10, 4, 8, INK); sp.hl(10, 13, 8, INK)
    sp.r(8, 20, 12, 26, C("gold", 2)); sp.el(6, 25, 14, 30, C("gold", 1))
    return fin(sp, 10, 20, None, None)

def framed_picture(kind=0):
    sp = Spr(34, 26)
    sp.box(0, 0, 34, 26, "gold" if kind % 2 == 0 else "darkwood")
    sp.r(3, 3, 31, 23, C("glass", 0) if kind % 2 else C("cyan", 0))
    if kind % 3 == 0:
        sp.poly([(4, 20), (12, 9), (20, 20)], C("pine", 1)); sp.poly([(14, 20), (23, 7), (30, 20)], C("leaf", 2)); sp.el(24, 5, 29, 10, C("gold", 0))
    elif kind % 3 == 1:
        sp.r(3, 15, 31, 23, C("water", 1)); sp.poly([(17, 5), (21, 12), (17, 15), (13, 12)], C("cyan", 1))
    else:
        sp.r(3, 16, 31, 23, C("grass", 1)); sp.el(8, 8, 18, 17, C("leaf", 1)); sp.r(12, 14, 14, 20, C("wood", 2))
    sp.r(3, 20, 31, 23, C("grass", 2) if kind % 3 != 1 else C("water", 2))
    return fin(sp, 17, 26, None, None)

def floor_plant():
    sp = Spr(28, 40)
    sp.box(7, 28, 21, 40, "terra"); sp.hl(7, 21, 28, C("terra", 0)); sp.hl(7, 21, 30, C("terra", 2))
    for (x, y, r) in [(14, 18, 9), (7, 22, 6), (21, 21, 6), (14, 10, 7)]:
        sp.el(x - r, y - r + 2, x + r, y + r - 2, C("leaf", 2)); sp.el(x - r + 1, y - r + 1, x + r - 2, y + r - 4, C("leaf", 1))
    sp.p(11, 12, C("leaf", 0)); sp.p(16, 17, C("leaf", 0))
    return fin(sp, 14, 40, (0, 0, 12, 3), (-10, -8, 20, 8))

def lamp_stand():
    sp = Spr(20, 52)
    sp.r(9, 16, 12, 46, C("darkwood", 1)); sp.vl(9, 16, 46, C("wood", 1))
    sp.el(3, 44, 18, 52, C("darkwood", 2)); sp.el(4, 44, 17, 49, C("wood", 1))
    sp.poly([(2, 16), (18, 16), (15, 2), (5, 2)], C("gold", 1)); sp.poly([(5, 2), (10, 2), (9, 16), (3, 16)], C("gold", 0))
    sp.hl(3, 17, 15, C("gold", 3))
    return fin(sp, 10, 51, (0, 0, 9, 3), (-7, -5, 14, 5))

def kitchen_counter(w=96):
    sp = Spr(w, 44)
    sp.box(0, 12, w, 44, "wood")
    for x in range(4, w - 2, 24): sp.frame(x, 18, x + 20, 40, C("wood", 3)); sp.p(x + 16, 28, C("gold", 1))
    sp.r(0, 8, w, 14, C("stone", 1)); sp.hl(0, w, 8, C("stone", 0)); sp.hl(0, w, 13, C("stone", 2))
    # sink and kettle
    sp.r(8, 9, 28, 13, C("iron", 2)); sp.r(9, 10, 27, 12, C("iron", 1)); sp.r(17, 3, 19, 9, C("iron", 1))
    sp.el(w - 30, 1, w - 18, 9, C("teal", 1)); sp.p(w - 26, 3, C("teal", 0)); sp.line((w - 18, 4), (w - 14, 2), C("teal", 2))
    sp.r(w - 52, 4, w - 42, 9, C("cream", 1))
    return fin(sp, w // 2, 44, (0, 0, w // 2 - 2, 3), (-w // 2 + 2, -10, w - 4, 10))

def dining_table(w=80):
    sp = Spr(w, 44)
    sp.r(4, 34, 9, 44, C("darkwood", 1)); sp.r(w - 9, 34, w - 4, 44, C("darkwood", 1))
    sp.box(0, 6, w, 36, "wood"); sp.hl(2, w - 2, 8, C("wood", 0))
    sp.r(8, 12, w - 8, 30, C("cream", 1)); sp.frame(8, 12, w - 8, 30, C("rose", 2))
    sp.el(w // 2 - 8, 16, w // 2 + 8, 26, C("white", 0)); sp.el(w // 2 - 4, 18, w // 2 + 4, 24, C("orange", 1))
    sp.r(14, 16, 19, 22, C("glass", 1)); sp.r(w - 20, 16, w - 15, 22, C("glass", 1))
    return fin(sp, w // 2, 44, (0, 0, w // 2 - 2, 3), (-w // 2 + 4, -8, w - 8, 10))

def sofa(w=80, m="teal"):
    sp = Spr(w, 40)
    sp.box(0, 4, w, 26, m); sp.hl(2, w - 2, 6, C(m, 0))
    sp.box(0, 18, w, 36, m); sp.hl(2, w - 2, 19, C(m, 0))
    sp.box(0, 10, 10, 36, m); sp.box(w - 10, 10, w, 36, m)
    sp.vl(w // 2, 20, 34, C(m, 2))
    sp.r(6, 22, 20, 32, C("gold", 1)); sp.r(w - 20, 22, w - 6, 32, C("rose", 1))
    sp.r(4, 36, 8, 40, C("darkwood", 1)); sp.r(w - 8, 36, w - 4, 40, C("darkwood", 1))
    return fin(sp, w // 2, 40, (0, 0, w // 2 - 2, 3), (-w // 2 + 2, -8, w - 4, 8))

def writing_desk():
    sp = Spr(72, 44)
    sp.box(0, 12, 72, 22, "wood"); sp.box(2, 22, 20, 44, "wood"); sp.box(52, 22, 70, 44, "wood")
    sp.frame(4, 26, 18, 33, C("wood", 3)); sp.frame(54, 26, 68, 33, C("wood", 3))
    sp.r(26, 14, 44, 20, C("white", 0)); sp.hl(28, 40, 16, C("slate", 2)); sp.hl(28, 42, 18, C("slate", 2))
    sp.r(50, 8, 54, 14, C("cave", 3)); sp.line((52, 8), (58, 2), C("white", 1))
    sp.box(8, 4, 20, 13, "navy")
    return fin(sp, 36, 44, (0, 0, 34, 3), (-34, -8, 68, 8))

def deed_plaque(label):
    sp = Spr(48, 30)
    sp.box(0, 0, 48, 26, "darkwood"); sp.r(3, 3, 45, 23, C("cream", 1))
    text_c(sp, 24, 6, label, C("darkwood", 2), F3, 1)
    sp.poly([(24, 13), (29, 17), (24, 21), (19, 17)], C("cyan", 1)); sp.p(23, 16, C("cyan", 0))
    return fin(sp, 24, 26, None, None)

def house_interior(sid, name, style):
    tw, th = (16, 12) if style != "cottage" else (14, 11)
    s, dx = room(sid, name, tw, th, "o", 3)
    s.interact[-1]["back"] = True
    W = X(tw)
    # warm plank floor already "o"; add wall decor
    s.put("window_wall", window_wall(), X(3), X(3) + 10, collide=False, shadow=False)
    s.put("window_wall_b", window_wall(), W - X(3), X(3) + 10, collide=False, shadow=False)
    s.put("deed_plaque", deed_plaque("DEED"), X(dx), X(3) + 8, collide=False, shadow=False)
    s.put("clock", wall_clock(), X(dx) + 44, X(3) + 12, collide=False, shadow=False)
    if style == "cottage":
        s.put("bed", bed(), X(2) + 8, X(6) + 22)
        s.put("chest", chest(), X(4) + 14, X(5) + 16)
        s.put("shelf", wall_shelf(64), X(6) + 8, X(3) + 24, collide=False, shadow=False)
        s.put("picture", framed_picture(0), X(10), X(3) + 6, collide=False, shadow=False)
        s.put("kitchen", kitchen_counter(96), X(11) + 16, X(5) + 26)
        s.put("table", dining_table(72), X(8) + 16, X(8) + 10)
        s.put("chair", chair(), X(7), X(8) + 14); s.put("chair", chair(), X(10) + 4, X(8) + 14)
        s.put("rug", rug(112, 60, "rose"), X(dx), X(9) + 8, collide=False, shadow=False, sort=0)
        s.put("plant", floor_plant(), X(12) + 20, X(9) + 22)
        s.put("lamp", lamp_stand(), X(1) + 12, X(8) + 24)
        s.put("wardrobe", wardrobe(), X(2) + 6, X(9) + 26)
        s.lights += [[X(2) + 12, X(7), 60, "lamp"]]
    elif style == "villa":
        s.put("fireplace", fireplace(), X(dx), X(4) + 22)
        s.put("bookshelf", bookshelf(64), X(3), X(4) + 30)
        s.put("shelf", wall_shelf(56), X(12) + 16, X(3) + 24, collide=False, shadow=False)
        s.put("picture", framed_picture(1), X(6), X(3) + 6, collide=False, shadow=False)
        s.put("picture_b", framed_picture(2), X(10), X(3) + 6, collide=False, shadow=False)
        s.put("sofa", sofa(88, "teal"), X(5), X(7) + 18)
        s.put("table", table(56), X(5), X(9) + 4)
        s.put("desk", writing_desk(), X(12) + 8, X(6) + 24)
        s.put("chair", chair(), X(12) + 8, X(7) + 30)
        s.put("trophy_case", trophy_case(), X(13) + 20, X(9) + 30)
        s.put("rug", rug(128, 72, "navy"), X(5) + 8, X(9) + 16, collide=False, shadow=False, sort=0)
        s.put("plant", floor_plant(), X(1) + 18, X(9) + 20)
        s.put("plant_b", floor_plant(), X(14) + 16, X(5) + 24)
        s.put("lamp", lamp_stand(), X(9) + 8, X(7) + 10)
        s.lights += [[X(dx), X(5), 80, "forge"], [X(9) + 8, X(6), 50, "lamp"]]
    else:
        s.put("bed", bed(), X(2) + 8, X(6) + 22)
        s.put("wardrobe", wardrobe(), X(4) + 12, X(5) + 18)
        s.put("fireplace", fireplace(), X(dx) + 16, X(4) + 22)
        s.put("bookshelf", bookshelf(64), X(12), X(4) + 30)
        s.put("bookshelf_b", bookshelf(64), X(14), X(4) + 30)
        s.put("picture", framed_picture(2), X(6), X(3) + 6, collide=False, shadow=False)
        s.put("picture_b", framed_picture(0), X(11), X(3) + 6, collide=False, shadow=False)
        s.put("trophy_case", trophy_case(), X(5) + 16, X(9) + 30)
        s.put("sofa", sofa(80, "rose"), X(10) + 16, X(8) + 8)
        s.put("table", dining_table(72), X(10) + 16, X(10))
        s.put("desk", writing_desk(), X(13) + 8, X(7))
        s.put("rug", rug(144, 76, "red"), X(dx), X(9) + 8, collide=False, shadow=False, sort=0)
        s.put("plant", floor_plant(), X(1) + 16, X(9) + 18)
        s.put("plant_b", floor_plant(), X(15), X(9) + 20)
        s.put("lamp", lamp_stand(), X(7) + 8, X(6) + 20)
        s.lights += [[X(dx) + 16, X(5), 80, "forge"]]
    s.zones.append(dict(name=name, x=0, y=0, w=W, h=X(th)))
    return s

def cottage(): return house_interior("cottage", "Cottage Interior", "cottage")
def villa(): return house_interior("villa", "Villa Interior", "villa")
def manor(): return house_interior("manor", "Manor Interior", "manor")
SCENES = SCENES + [cottage, villa, manor]

# v5: the approved cozy wooden interior image becomes the background of every enterable home
import sys as _s5, os as _o5
_s5.path.insert(0, _o5.path.join(_o5.path.dirname(_o5.path.abspath(__file__)), "..", "v5"))
import interior as _V5I
def _wrap_home(fn, sid):
    def wrapped():
        s = fn(); _V5I.build(s, sid, sid == "home"); return s
    wrapped.__name__ = fn.__name__
    return wrapped
home = _wrap_home(home, "home")
cottage = _wrap_home(cottage, "cottage")
villa = _wrap_home(villa, "villa")
manor = _wrap_home(manor, "manor")
SCENES = [townhall, market, toolshop, home, arena_hall, cottage, villa, manor]
