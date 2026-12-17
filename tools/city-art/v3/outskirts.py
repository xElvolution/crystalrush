"""Outskirts reached by travelling: the Fishing Dock (W), the Crystal Mine (N) and Sunfield Farm (E)."""
from scene import Scene, h
from kit import *
from props import S, fin, community_board
import props as P, landmarks as L
from buildings import window, door, shingles, bricks, plaque, bldg, siding

def X(t): return t * T

# ------------------------------------------------------------------ sprites
def boat(variant=0):
    """Wooden rowing boat seen from above at a slight angle: planked hull with a curved bow, painted trim,
    ribs and benches inside, oars resting across, rope coil, and a lantern or pennant at the stern."""
    sp = Spr(104, 52)
    hull = "wood"
    trim = ["teal", "red"][variant % 2]
    cx = 52
    # hull outline: pointed bow on the right, rounded stern on the left
    top, bot = 12, 44
    def half_w(y):
        t = (y - top) / (bot - top)
        return 1 - (2 * t - 1) ** 2 * 0.55
    rows = []
    for y in range(top, bot + 1):
        hw = half_w(y)
        xl = int(round(cx - 48 * hw)); xr = int(round(cx + 48 * hw))
        # bow taper on right side
        if y < top + 6: xr -= (top + 6 - y) * 2
        if y > bot - 5: xr -= (y - (bot - 5)) * 2
        rows.append((y, xl, xr))
    for y, xl, xr in rows:
        sp.hl(xl, xr + 1, y, C(hull, 1))
    # inside of the boat
    for y, xl, xr in rows:
        if top + 4 <= y <= bot - 4:
            sp.hl(xl + 6, xr - 5, y, C("darkwood", 2))
    # plank lines along the hull sides
    for y, xl, xr in rows:
        if (y - top) % 5 == 0 and y > top:
            sp.hl(xl + 1, xl + 6, y, C(hull, 2)); sp.hl(xr - 4, xr, y, C(hull, 2))
    # gunwale highlight on the upper rim (light from upper left) and painted trim stripe
    for i, (y, xl, xr) in enumerate(rows):
        if i < 4:
            sp.hl(xl, xr + 1, y, C(hull, 0 if i < 2 else 1))
    for y, xl, xr in rows:
        if y == top + 4 or y == bot - 3:
            sp.hl(xl + 2, xr - 1, y, C(trim, 1))
    # ribs
    for x in (30, 52, 74):
        sp.vl(x, top + 6, bot - 5, C("darkwood", 3))
    # benches (thwarts)
    for x in (36, 66):
        sp.r(x, top + 5, x + 7, bot - 4, C(hull, 1)); sp.vl(x, top + 5, bot - 4, C(hull, 0)); sp.vl(x + 6, top + 5, bot - 4, C(hull, 2))
        sp.hl(x, x + 7, top + 5, C(hull, 0))
    # hull shading on the lower side
    for y, xl, xr in rows:
        if y >= bot - 2: sp.hl(xl, xr + 1, y, C(hull, 3))
    # oars laid across, blades out over the water
    for k, x in enumerate((44, 58)):
        sp.line((x - 6, bot - 2), (x + 8, top - 6), C("sand", 2), 2)
        sp.poly([(x + 5, top - 4), (x + 12, top - 10), (x + 15, top - 6), (x + 8, top - 1)], C("sand", 1))
        sp.line((x + 8, top - 8), (x + 12, top - 4), C("sand", 0))
    # rope coil at the stern
    sp.el(12, 24, 24, 34, C("sand", 2)); sp.el(14, 26, 22, 32, C("sand", 1)); sp.el(16, 27, 20, 31, C("darkwood", 2))
    if variant % 2 == 0:
        # pennant on a small mast at the bow
        sp.r(88, 2, 90, top + 8, C("darkwood", 1)); sp.poly([(90, 2), (101, 6), (90, 10)], C("red", 1)); sp.hl(90, 96, 3, C("red", 0))
    else:
        # lantern hanging at the stern post
        sp.r(8, 4, 10, top + 6, C("darkwood", 1)); sp.r(5, 8, 13, 18, C("iron", 3)); sp.r(6, 10, 12, 17, C("gold", 1)); sp.p(8, 12, C("gold", 0))
    # water line shadow under the hull
    return fin(sp, 52, 46, None, (-46, -20, 92, 16))

def boat2():
    return boat(1)


def bait_shack():
    W = 160
    sp = Spr(W, 150)
    top = 20
    shingles(sp, 0, top, W, top + 64, "teal")
    sp.r(0, top, 4, top + 64, C("teal", 0)); sp.r(W - 4, top, W, top + 64, C("teal", 2))
    y0 = top + 64
    siding(sp, 0, y0, W, y0 + 64, "wood"); sp.vl(0, y0, y0 + 64, C("wood", 0)); sp.vl(W - 1, y0, y0 + 64, C("wood", 3))
    sp.r(0, y0, W, y0 + 4, C("teal", 3))
    plaque(sp, W // 2, y0 + 6, "BAIT & TACKLE", "navy", "white", F3, 5)
    window(sp, 18, y0 + 24, 26, 20, "white"); door(sp, W // 2 + 22, y0 + 22, 26, 40, "teal", "white")
    sp.box(2, 0, 16, top + 6, "stone")
    for x, y in [(60, y0 + 26), (72, y0 + 30)]:
        sp.el(x, y, x + 12, y + 6, C("glass", 1)); sp.poly([(x + 11, y + 3), (x + 15, y), (x + 15, y + 6)], C("glass", 2))
    return bldg(ink_edges(sp.im), W, 70)

def post_pier():
    sp = Spr(12, 30)
    sp.box(2, 0, 10, 30, "darkwood"); sp.r(2, 0, 10, 3, C("darkwood", 0)); sp.r(0, 22, 12, 24, C("white", 1))
    return fin(sp, 6, 30, None, None)

def lantern_post():
    sp = Spr(16, 50)
    sp.box(6, 10, 10, 48, "darkwood"); sp.r(3, 46, 13, 50, C("darkwood", 2))
    sp.r(2, 0, 14, 3, C("iron", 2)); sp.box(3, 3, 13, 12, "gold"); sp.r(5, 4, 11, 10, C("white", 0))
    return fin(sp, 8, 49, (0, 0, 6, 2), (-3, -3, 6, 3))

def reeds():
    sp = Spr(24, 26)
    for i, x in enumerate((3, 8, 12, 17, 21)):
        hh = 14 + (i * 5) % 9
        sp.vl(x, 26 - hh, 26, C("leaf", 2 if i % 2 else 1))
        if i % 2 == 0: sp.r(x - 1, 26 - hh - 1, x + 2, 26 - hh + 6, C("darkwood", 1))
    return fin(sp, 12, 26, None, None)

def lily():
    sp = Spr(18, 10)
    sp.el(0, 0, 18, 10, C("leaf", 1)); sp.poly([(9, 5), (18, 2), (18, 8)], C("water", 1)); sp.p(5, 3, C("rose", 0)); sp.p(6, 3, C("rose", 1))
    return S(outline(grow(sp.im, 1)), 10, 10, None, None)

def ore(kind):
    """a rock with veins; kind copper, iron, quartz, crystal or rubble"""
    sp = Spr(44, 38)
    if kind == "rubble":
        for x, y, w in [(4, 26, 14), (18, 28, 12), (28, 24, 12)]:
            sp.el(x, y, x + w, y + 10, C("rock", 2)); sp.el(x, y, x + w - 2, y + 8, C("rock", 1))
        return fin(sp, 22, 38, (0, 0, 16, 3), None)
    sp.el(0, 6, 44, 38, C("rock", 3)); sp.el(0, 4, 42, 34, C("rock", 2)); sp.el(2, 4, 38, 30, C("rock", 1)); sp.el(6, 6, 22, 16, C("rock", 0))
    vm = {"copper": "orange", "iron": "white", "quartz": "rose", "crystal": "cyan", "violet": "violet"}[kind]
    if kind in ("crystal", "violet"):
        for cx, top, hw in [(22, 0, 5), (13, 8, 4), (31, 6, 4)]:
            sp.poly([(cx, top), (cx + hw, top + 4), (cx + hw, 22), (cx - hw, 22), (cx - hw, top + 4)], C(vm, 2))
            sp.poly([(cx, top), (cx, 22), (cx - hw, 22), (cx - hw, top + 4)], C(vm, 1)); sp.vl(cx - hw + 1, top + 4, 21, C(vm, 0))
    else:
        for (x, y) in [(10, 14), (24, 10), (30, 20), (16, 24), (8, 22)]:
            sp.r(x, y, x + 4, y + 3, C(vm, 1)); sp.p(x, y, C(vm, 0)); sp.p(x + 3, y + 2, C(vm, 2))
    return fin(sp, 22, 38, (0, 0, 20, 4), (-14, -10, 28, 8))

def lantern_cave():
    sp = Spr(20, 40)
    sp.box(8, 10, 12, 40, "darkwood"); sp.r(2, 6, 18, 9, C("darkwood", 1))
    sp.box(4, 9, 16, 22, "gold"); sp.r(6, 11, 14, 19, C("white", 0))
    return fin(sp, 10, 40, None, None)

def support_beam():
    sp = Spr(80, 70)
    sp.box(0, 8, 10, 70, "darkwood"); sp.box(70, 8, 80, 70, "darkwood"); sp.box(0, 0, 80, 12, "darkwood")
    sp.hl(0, 80, 0, C("darkwood", 0))
    return fin(sp, 40, 70, None, None)

def plot(state):
    sp = Spr(30, 30)
    if state == "grass":
        # untilled plot: a pegged bed of wild grass and clover waiting for the hoe
        # untilled bed: turned earth with a rounded grassy rim, so it reads as a farm plot
        sp.r(0, 0, 30, 30, C("soil", 2)); sp.r(2, 2, 28, 28, C("soil", 1))
        sp.hl(3, 27, 2, C("soil", 0)); sp.vl(2, 3, 27, C("soil", 0))
        for x, y in [(0, 0), (29, 0), (0, 29), (29, 29)]:
            sp.r(x - (1 if x else 0), y - (1 if y else 0), x + (2 if not x else 1), y + (2 if not y else 1), (0, 0, 0, 0))
        for x in range(2, 28, 5):
            sp.p(x, 0, C("grass", 1)); sp.p(x + 1, 29, C("grass", 2)); sp.p(0, x + 2, C("grass", 2)); sp.p(29, x, C("grass", 1))
        for x, y in [(5, 7), (19, 6), (12, 14), (24, 15), (6, 22), (18, 23)]:
            sp.vl(x, y, y + 2, C("leaf", 2)); sp.p(x - 1, y + 1, C("leaf", 1)); sp.p(x + 1, y, C("leaf", 1))
        for y in (10, 18, 26): sp.hl(4, 26, y, C("soil", 2))
        for x, y in [(16, 18), (6, 9), (24, 19)]:
            sp.p(x, y, C("white", 0)); sp.p(x + 1, y + 1, C("gold", 0))
        for cx, cy in [(0, 0), (29, 0), (0, 29), (29, 29)]:
            sp.r(cx - (1 if cx else 0), cy - (1 if cy else 0), cx + (2 if not cx else 1), cy + (2 if not cy else 1), C("wood", 1))
        return S(ink_edges(sp.im), 16, 31, None, None)
    sp.box(0, 0, 30, 30, "soil")
    for y in (6, 14, 22): sp.hl(2, 28, y, C("soil", 3)); sp.hl(2, 28, y + 1, C("soil", 0))
    if state == "seeded":
        for x, y in [(8, 9), (20, 9), (8, 17), (20, 17), (14, 25)]: sp.p(x, y, C("sand", 0)); sp.p(x + 1, y, C("sand", 1))
    if state in ("sprout", "ripe_wheat", "ripe_carrot", "grow_wheat", "grow_carrot"):
        pts = [(8, 10), (20, 10), (8, 18), (20, 18), (14, 26)]
        for x, y in pts:
            if state == "sprout":
                sp.vl(x, y - 4, y, C("leaf", 2)); sp.p(x - 1, y - 4, C("leaf", 0)); sp.p(x + 1, y - 5, C("leaf", 1))
            elif state in ("grow_wheat", "grow_carrot"):
                sp.vl(x, y - 8, y, C("leaf", 2)); sp.el(x - 3, y - 10, x + 3, y - 4, C("leaf", 1))
    im = sp.im
    if state == "ripe_wheat":
        big = Spr(30, 42); big.paste(sp, 0, 12)
        for i, x in enumerate(range(3, 29, 5)):
            for row, base in enumerate((24, 34, 42)):
                hh = 14 + (i + row) % 3 * 2
                big.vl(x + row % 2, base - hh, base - 2, C("wheat", 2)); big.r(x - 1 + row % 2, base - hh - 2, x + 2 + row % 2, base - hh + 4, C("wheat", 1)); big.p(x - 1 + row % 2, base - hh - 2, C("wheat", 0))
        return S(ink_edges(big.im), 16, 43, None, None)
    if state == "ripe_carrot":
        big = Spr(30, 36); big.paste(sp, 0, 6)
        for x, y in [(8, 16), (20, 16), (8, 24), (20, 24), (14, 32)]:
            big.r(x - 2, y - 2, x + 3, y + 1, C("orange", 1)); big.p(x - 2, y - 2, C("orange", 0))
            big.poly([(x - 4, y - 9), (x, y - 2), (x + 4, y - 10)], C("leaf", 1)); big.vl(x, y - 10, y - 2, C("leaf", 2))
        return S(ink_edges(big.im), 16, 37, None, None)
    return S(ink_edges(im), 16, 31, None, None)

def barn():
    W = 224
    sp = Spr(W, 200)
    top = 24
    sp.poly([(0, top + 60), (W // 2, 0), (W, top + 60)], C("red", 2)); sp.poly([(0, top + 60), (W // 2, 0), (W // 2, top + 60)], C("red", 1))
    for k in range(1, 6):
        y = k * 14; hw = y * (W // 2) // (top + 60)
        sp.hl(W // 2 - hw + 2, W // 2 + hw - 2, y, C("red", 3))
    sp.r(0, top + 56, W, top + 64, C("white", 1))
    y0 = top + 64
    sp.box(0, y0, W, y0 + 108, "red")
    for x in range(8, W, 12): sp.vl(x, y0 + 2, y0 + 106, C("red", 2))
    sp.box(W // 2 - 40, y0 + 34, W // 2 + 40, y0 + 108, "white"); sp.r(W // 2 - 36, y0 + 38, W // 2 + 36, y0 + 108, C("red", 2))
    sp.line((W // 2 - 36, y0 + 38), (W // 2 + 35, y0 + 107), C("white", 1), 3); sp.line((W // 2 + 35, y0 + 38), (W // 2 - 36, y0 + 107), C("white", 1), 3)
    sp.box(W // 2 - 14, y0 + 6, W // 2 + 14, y0 + 28, "white"); sp.r(W // 2 - 10, y0 + 10, W // 2 + 10, y0 + 24, C("darkwood", 3))
    window(sp, 22, y0 + 40, 26, 24, "white"); window(sp, W - 48, y0 + 40, 26, 24, "white")
    plaque(sp, W // 2, top + 34, "SUNFIELD", "gold", "white", F3, 4)
    return bldg(ink_edges(sp.im), W, 90)

def scarecrow():
    sp = Spr(40, 60)
    sp.box(18, 14, 22, 60, "darkwood"); sp.box(2, 22, 38, 26, "darkwood")
    sp.box(10, 22, 30, 42, "navy"); sp.r(10, 30, 30, 32, C("navy", 3))
    sp.el(12, 4, 28, 20, C("sand", 1)); sp.p(16, 11, INK); sp.p(23, 11, INK); sp.hl(17, 23, 15, INK)
    sp.poly([(6, 6), (34, 6), (26, 0), (14, 0)], C("wheat", 1)); sp.r(4, 5, 36, 8, C("wheat", 2))
    for x in (4, 36): sp.vl(x, 26, 32, C("wheat", 1))
    return fin(sp, 20, 60, (0, 0, 8, 2), (-4, -4, 8, 4))

def hay():
    sp = Spr(40, 30)
    sp.box(0, 4, 40, 30, "wheat")
    for y in (10, 18, 25): sp.hl(1, 39, y, C("wheat", 2))
    sp.r(0, 4, 40, 6, C("wheat", 0)); sp.vl(12, 4, 30, C("darkwood", 1)); sp.vl(28, 4, 30, C("darkwood", 1))
    return fin(sp, 20, 30, (0, 0, 19, 3), (-19, -8, 38, 8))

def fence_v(hgt=32):
    sp = Spr(8, hgt + 12)
    sp.box(1, 0, 7, hgt + 12, "darkwood"); sp.r(1, 0, 7, 2, C("darkwood", 0))
    return fin(sp, 4, hgt + 12, None, None)

def exit_arrow(direction="down"):
    """a painted wooden arrow board that marks the way back to town"""
    sp = Spr(56, 44)
    sp.box(24, 20, 30, 44, "darkwood")
    sp.box(0, 0, 54, 22, "wood"); sp.frame(0, 0, 54, 22, C("wood", 3))
    text_c(sp, 30 if direction == "left" else 24, 8, "TOWN", C("cream", 0), F3)
    if direction == "left": sp.poly([(4, 11), (10, 5), (10, 17)], C("cream", 0))
    elif direction == "right": sp.poly([(50, 11), (44, 5), (44, 17)], C("cream", 0))
    else: sp.poly([(44, 8), (52, 8), (48, 16)], C("cream", 0))
    return fin(sp, 27, 44, (0, 0, 6, 2), None)

# ------------------------------------------------------------------ scenes
def dock():
    s = Scene("dock", "Fishing Dock", 40, 24)
    s.extra["view"] = 420
    s.extra["ambient"] = dict(butterflies=[[200, 120], [700, 110], [1000, 140]], birds=True)
    s.fill(0, 0, 40, 24, "g")
    s.fill(0, 11, 40, 24, "w")
    s.fill(24, 6, 40, 11, "d"); s.fill(30, 5, 40, 6, "d")  # road from town ends at the shore
    s.fill(12, 9, 26, 11, "k"); s.fill(16, 11, 19, 21, "k"); s.fill(13, 19, 23, 21, "k")  # boardwalk and pier
    s.fill(0, 10, 12, 11, "s"); s.fill(26, 10, 40, 11, "s")
    s.put("bait_shack", bait_shack(), X(8), X(9) - 2)
    s.put("boat", boat(), X(21), X(17) + 8, shadow=False)
    s.put("boat2", boat2(), X(10) + 8, X(15) + 20, shadow=False)
    for x, y in [(X(16), X(12)), (X(19), X(12)), (X(16), X(16)), (X(19), X(16)), (X(13), X(20) + 20), (X(23) - 4, X(20) + 20)]:
        s.put("post_pier", post_pier(), x, y + 2, collide=False, shadow=False)
    for x, y in [(X(15) + 8, X(19) + 4), (X(19) + 24, X(19) + 4), (X(13) + 4, X(9) + 2), (X(25), X(9) + 2)]:
        s.put("lantern_post", lantern_post(), x, y)
    s.put("crate_fish", P.crate("navy"), X(14), X(10) + 12); s.put("barrel", P.barrel(), X(15) + 8, X(10) + 10); s.put("crate_red", P.crate("red"), X(23), X(10) + 14)
    for x in range(1, 40, 3):
        if 11 <= x <= 26: continue
        s.put("reeds", reeds(), X(x) + 10, X(11) + 6, collide=False, shadow=False)
    for x, y in [(X(4), X(15)), (X(7), X(19)), (X(30), X(16)), (X(34), X(20)), (X(28), X(13) + 10), (X(2), X(21))]:
        s.put("lily", lily(), x, y, collide=False, shadow=False, sort=0)
    T1, T2, PN = P.tree_big("leaf", 0), P.tree_big("leaf", 1), P.pine_big()
    for i, x in enumerate(range(X(1), X(24), 76)):
        s.put("tree_a" if i % 2 else "pine", T1 if i % 2 else PN, x, X(3) + (i % 3) * 14)
    for x in range(X(26), X(40), 80): s.put("tree_b", T2, x, X(3) + 6)
    s.put("bench", P.bench(), X(28), X(9) + 4); s.put("bush", P.bush(), X(22), X(8))
    s.put("flower_bush", P.flower_bush("rose"), X(4), X(8)); s.put("flower_bush2", P.flower_bush("gold"), X(33), X(9))
    s.put("exit_arrow", exit_arrow("right"), X(38), X(5) + 4)
    s.colliders += [[0, X(11) + 8, X(40), X(13)]]
    # pier is walkable: carve it out of the water collider by splitting
    s.colliders = [c for c in s.colliders if c != [0, X(11) + 8, X(40), X(13)]]
    s.colliders += [[0, X(11) + 6, X(16), X(13)], [X(19), X(11) + 6, X(21), X(8)], [X(19), X(19) - 2, X(21), X(5)], [X(13), X(21) - 2, X(10), X(3)],
                    [0, X(19) - 2, X(13), X(5)], [X(16), X(21) + 4, X(3), X(3)], [X(23), X(19) - 2, X(17), X(5)], [0, 0, X(40), X(2)]]
    s.water += [[0, X(12), X(15), X(12)], [X(20), X(12), X(20), X(7)], [X(24), X(19), X(16), X(5)]]
    s.door("fish_end", "Cast your line", X(18), X(20) + 2, X(10), 26, kind="fish", title="Pier end", spot=[X(18), X(22) + 10])
    s.door("fish_side", "Cast your line", X(17) + 16, X(16), 40, X(2), kind="fish", title="Pier side", spot=[X(21), X(15)])
    s.put("community_board_fisher", community_board("TIDECAST", "navy"), X(31), X(9) + 2)
    s.door("board_community_dock", "Read the Tidecasters Guild board", X(31), X(9) - 16, 62, 26, kind="talk", npc="community", title="Tidecasters Guild")
    s.door("talk_angler", "Talk to Captain Rook", X(27), X(9) + 6, 48, 28, kind="talk", npc="rook", title="Dock")
    s.door("exit_dock_town", "Walk back to Crystal Hollow", X(39), X(5), 64, X(3), kind="travel", to="city", at=[X(5), X(42)], face="right", title="Crystal Hollow")
    s.npcs.append(dict(name="Captain Rook", sheet="angler", route=[[X(27) + 6, X(9) + 8]], idle=4, face="left", id="rook"))
    s.npcs.append(dict(name="Lumi", sheet="npc_3", route=[[X(4), X(10) + 18], [X(10), X(10) + 18], [X(30), X(10) + 18]], idle=3))
    s.zones.append(dict(name="Fishing Dock", x=0, y=0, w=X(40), h=X(24)))
    s.spawn = (X(37), X(6))
    return s

def outcrop(seed=0, w=64, h=56):
    """a cave rock formation: stacked faceted boulders lit from the upper left"""
    import random
    rnd = random.Random(seed)
    sp = Spr(w, h)
    base = h - 4
    sp.el(0, base - 18, w, base + 4, C("rock", 3))
    blobs = []
    for i in range(5):
        bw = rnd.randint(w // 3, w // 2 + 4); bh = rnd.randint(h // 3, h // 2 + 6)
        bx = rnd.randint(0, w - bw); by = base - bh - rnd.randint(0, h // 3)
        blobs.append((by + bh, bx, by, bw, bh))
    blobs.sort()
    for _, bx, by, bw, bh in blobs:
        sp.el(bx, by, bx + bw, by + bh, C("rock", 2))
        sp.el(bx, by, bx + bw - 3, by + bh - 4, C("rock", 1))
        sp.el(bx + 2, by + 1, bx + bw // 2, by + bh // 3, C("rock", 0))
        sp.hl(bx + bw // 3, bx + bw - 4, by + bh - 3, C("rock", 3))
    for i in range(rnd.randint(1, 3)):
        cx = rnd.randint(6, w - 8); cy = rnd.randint(base - h // 2, base - 6)
        m = rnd.choice(["cyan", "violet"])
        sp.poly([(cx, cy - 6), (cx + 3, cy), (cx - 3, cy)], C(m, 1)); sp.r(cx - 1, cy - 4, cx, cy - 1, C(m, 0))
    return fin(sp, w // 2, h - 2, (-w // 2 + 2, -10, w - 4, 10), (-w // 2 + 4, -12, w - 8, 12))

def stalagmite(seed=0):
    import random
    rnd = random.Random(seed); h = rnd.randint(22, 34)
    sp = Spr(18, h + 4)
    sp.poly([(9, 0), (17, h + 2), (1, h + 2)], C("rock", 2))
    sp.poly([(9, 0), (11, h + 2), (2, h + 2)], C("rock", 1))
    sp.poly([(8, 3), (9, h // 2), (5, h - 2)], C("rock", 0))
    return fin(sp, 9, h + 2, (-8, -3, 16, 3), (-6, -6, 12, 6))

def pebbles(seed=0):
    import random
    rnd = random.Random(seed)
    sp = Spr(40, 16)
    for i in range(7):
        x = rnd.randint(1, 34); y = rnd.randint(2, 12); w = rnd.randint(3, 6)
        sp.el(x, y, x + w, y + 3, C("rock", 2)); sp.r(x + 1, y, x + 2, y + 1, C("rock", 0))
    return fin(sp, 20, 14, None, None)

def tool_rack():
    sp = Spr(30, 36)
    sp.box(1, 4, 4, 36, "darkwood"); sp.box(26, 4, 29, 36, "darkwood"); sp.box(1, 6, 29, 9, "wood")
    for i, x in enumerate((8, 15, 22)):
        sp.r(x, 9, x + 1, 32, C("wood", 1))
        if i == 1: sp.r(x - 4, 9, x + 5, 12, C("iron", 1))
        else: sp.poly([(x - 4, 10), (x + 5, 10), (x + 1, 14)], C("iron", 1))
    return fin(sp, 15, 35, (-14, -3, 28, 3), (-13, -5, 26, 5))

def mine():
    s = Scene("mine", "Crystal Mine", 34, 24)
    s.extra["view"] = 420; s.extra["bg"] = "#2a2539"
    s.fill(0, 0, 34, 24, "V")
    s.fill(2, 4, 32, 21, "v"); s.fill(15, 21, 19, 24, "v")
    s.fill(6, 2, 12, 4, "v"); s.fill(22, 2, 29, 4, "v")
    s.fill(16, 6, 18, 21, "R"); s.fill(16, 21, 18, 24, "R")
    s.colliders += [[0, 0, X(34), X(4) - 6], [0, 0, X(2) - 2, X(24)], [X(32) + 2, 0, X(2), X(24)], [0, X(21) - 2, X(15), X(3)], [X(19), X(21) - 2, X(15), X(3)],
                    [X(6), X(2) - 4, X(6), X(1)], [X(22), X(2) - 4, X(7), X(1)]]
    nodes = [("copper", 5, 7), ("copper", 9, 6), ("copper", 4, 13), ("copper", 11, 17), ("iron", 13, 9), ("iron", 24, 7), ("iron", 27, 15),
             ("quartz", 21, 11), ("quartz", 7, 19), ("crystal", 25, 4), ("violet", 8, 3), ("crystal", 29, 10), ("copper", 22, 18), ("iron", 29, 19)]
    for k in ("copper", "iron", "quartz", "crystal", "violet", "rubble"):
        s.sprite("ore_" + k, ore(k))
    for i, (k, tx, ty) in enumerate(nodes):
        x, y = X(tx) + 16, X(ty) + 28
        s.put("ore_" + k, ore(k), x, y, oid="node_%d" % i)
        s.door("node_%d" % i, "Mine the " + ("crystal" if k in ("crystal", "violet") else k) + " vein", x, y - 6, 44, 24, kind="node", ore=k, title=k)
        if k in ("crystal", "violet"): s.lights.append([x, y - 16, 36, "crystal" if k == "crystal" else "violet"])
    for x, y in [(X(3) + 16, X(4) + 30), (X(14) + 8, X(4) + 30), (X(20) - 8, X(4) + 30), (X(31) - 4, X(4) + 30), (X(3) + 8, X(17)), (X(31), X(14))]:
        s.put("lantern_cave", lantern_cave(), x, y); s.lights.append([x, y - 30, 60, "lamp"])
    s.put("support_beam", support_beam(), X(17), X(8) + 2, collide=False)
    s.put("support_beam", support_beam(), X(17), X(14) + 2, collide=False)
    s.put("mine_cart", L.mine_cart("violet"), X(17), X(11) + 10)
    s.colliders.append([X(16) + 2, X(11) - 6, X(2) - 4, 18])
    for x, y, k in [(X(12), X(13), "cyan"), (X(26), X(12), "violet"), (X(5), X(10), "violet"), (X(30), X(5) + 10, "cyan"), (X(20), X(19) + 16, "cyan")]:
        s.put("crystal_cluster_" + k, P.crystal_cluster(k, False), x, y); s.lights.append([x, y - 10, 28, "crystal" if k == "cyan" else "violet"])
    for x, y in [(X(10), X(10)), (X(23), X(14) + 20), (X(27), X(6) + 10), (X(3) + 8, X(8))]:
        s.put("rock", P.rock("rock", 26), x, y)
    s.put("crate_orange", P.crate("orange"), X(19) + 20, X(18) + 10); s.put("barrel", P.barrel(), X(15) - 10, X(18) + 10)
    # jagged rock walls down both sides of the cavern
    for i, ty in enumerate(range(5, 21, 3)):
        s.put("outcrop_w%d" % i, outcrop(40 + i, 52, 64), X(2) + 6, X(ty) + 30)
        s.put("outcrop_e%d" % i, outcrop(60 + i, 52, 64), X(32) - 6, X(ty) + 46)
    # cave dressing: rock formations, stalagmites, pebbles and work props so no floor reads empty
    crops = [(3, 6, 0), (12, 5, 1), (20, 7, 2), (29, 7, 3), (13, 15, 4), (24, 10, 5), (21, 15, 6), (5, 16, 7), (28, 17, 8), (9, 13, 9), (31, 20, 10), (3, 20, 11), (25, 20, 12), (10, 9, 13)]
    for tx, ty, sd in crops:
        w = 56 + (sd % 3) * 12; h = 48 + (sd % 2) * 12
        s.put("outcrop_%d" % sd, outcrop(sd, w, h), X(tx) + 16, X(ty) + 28)
    for i, (tx, ty) in enumerate([(2, 9), (7, 11), (14, 6), (19, 12), (23, 5), (26, 14), (30, 12), (4, 18), (12, 19), (23, 19), (31, 17), (8, 15), (27, 9), (20, 17)]):
        s.put("stalagmite_%d" % (i % 6), stalagmite(i % 6), X(tx) + 16, X(ty) + 28)
    for i, (tx, ty) in enumerate([(6, 9), (11, 11), (15, 13), (19, 9), (22, 13), (26, 17), (30, 15), (8, 17), (13, 20), (24, 7), (4, 11), (28, 12), (10, 6), (20, 20), (15, 18), (27, 5), (6, 5), (31, 9)]):
        s.put("pebbles_%d" % (i % 5), pebbles(i % 5), X(tx) + 16, X(ty) + 20, collide=False, shadow=False)
    for x, y in [(X(9) + 16, X(14) + 8), (X(25) + 8, X(13) + 30), (X(29) + 8, X(18)), (X(11) + 4, X(8) + 4)]:
        s.put("ore_rubble", ore("rubble"), x, y, collide=False)
    s.put("tool_rack", tool_rack(), X(12) + 8, X(20) + 8)
    s.put("crate_orange", P.crate("orange"), X(20) + 20, X(19) + 30); s.put("barrel", P.barrel(), X(15) - 28, X(19) + 30)
    s.put("mine_cart", L.mine_cart("cyan"), X(17), X(17) + 20)
    s.colliders.append([X(16) + 2, X(17) + 4, X(2) - 4, 18])
    for x, y in [(X(9), X(4) + 30), (X(25), X(4) + 30)]:
        s.put("lantern_cave", lantern_cave(), x, y); s.lights.append([x, y - 30, 60, "lamp"])
    s.put("exit_arrow", exit_arrow("down"), X(19) + 24, X(21) + 30)
    s.put("community_board_miner", community_board("DEEPVEIN", "orange"), X(10) + 16, X(19) + 12)
    s.door("board_community_mine", "Read the Deepvein Union board", X(10) + 16, X(19) - 8, 62, 26, kind="talk", npc="community", title="Deepvein Union")
    s.door("talk_foreman", "Talk to Foreman Dax", X(14) - 4, X(19) + 10, 44, 26, kind="talk", npc="dax", title="Mine")
    s.npcs.append(dict(name="Foreman Dax", sheet="foreman", route=[[X(14) - 4, X(19) + 6]], idle=4, face="right", id="dax"))
    s.door("exit_mine_town", "Walk back to Crystal Hollow", X(17), X(23) - 4, X(4), 30, kind="travel", to="city", at=[X(48), X(5) + 16], face="down", title="Crystal Hollow")
    s.zones.append(dict(name="Crystal Mine", x=0, y=0, w=X(34), h=X(24)))
    s.spawn = (X(17), X(22))
    return s

def pumpkin_patch():
    sp = Spr(62, 30)
    sp.r(0, 6, 62, 30, C("soil", 2)); sp.r(1, 7, 61, 29, C("soil", 1))
    for i, (x, y) in enumerate([(4, 10), (22, 8), (40, 11), (12, 19), (31, 18), (49, 20)]):
        w = 12 if i % 2 else 10
        sp.el(x, y, x + w, y + 8, C("orange", 2)); sp.el(x, y, x + w - 2, y + 7, C("orange", 1)); sp.vl(x + w // 2, y + 1, y + 7, C("orange", 3))
        sp.p(x + 2, y + 1, C("gold", 0)); sp.r(x + w // 2 - 1, y - 2, x + w // 2 + 1, y, C("leaf", 3))
        sp.el(x + w - 1, y - 3, x + w + 5, y + 1, C("leaf", 1))
    return fin(sp, 31, 29, None, None)

def cabbage_row():
    sp = Spr(62, 26)
    sp.r(0, 6, 62, 26, C("soil", 2)); sp.r(1, 7, 61, 25, C("soil", 1))
    for x in range(4, 58, 11):
        for y in (8, 16):
            sp.el(x, y, x + 9, y + 8, C("leaf", 2)); sp.el(x + 1, y, x + 8, y + 6, C("leaf", 1)); sp.el(x + 3, y + 2, x + 6, y + 5, C("leaf", 0))
    return fin(sp, 31, 25, None, None)

def wheelbarrow():
    sp = Spr(40, 26)
    sp.poly([(2, 6), (30, 6), (26, 18), (8, 18)], C("teal", 2)); sp.poly([(4, 7), (28, 7), (26, 10), (6, 10)], C("soil", 1))
    sp.el(4, 4, 12, 8, C("leaf", 1)); sp.el(14, 3, 22, 8, C("orange", 1))
    sp.line((30, 8), (39, 2), C("wood", 2), 2); sp.line((8, 18), (4, 25), C("iron", 2))
    sp.el(24, 16, 34, 26, C("iron", 3)); sp.el(26, 18, 32, 24, C("iron", 1))
    return fin(sp, 20, 25, (-18, -3, 36, 3), (-16, -6, 32, 6))

def watering_can():
    sp = Spr(22, 16)
    sp.box(4, 4, 16, 15, "teal"); sp.line((16, 6), (21, 2), C("teal", 2), 2); sp.r(19, 0, 22, 3, C("teal", 1))
    sp.line((6, 4), (10, 0), C("teal", 3)); sp.line((10, 0), (14, 4), C("teal", 3))
    return fin(sp, 10, 15, (-8, -2, 16, 2), None)

def coop():
    sp = Spr(76, 64)
    sp.box(6, 24, 70, 62, "wood")
    for x in range(10, 70, 8): sp.vl(x, 26, 61, C("wood", 2))
    sp.poly([(0, 26), (38, 2), (76, 26)], C("red", 1)); sp.poly([(38, 2), (76, 26), (38, 26)], C("red", 2))
    for k in range(4): sp.hl(8 + k * 6, 68 - k * 6, 22 - k * 5, C("red", 3))
    sp.box(30, 40, 46, 62, "darkwood"); sp.r(32, 42, 44, 60, C("darkwood", 3))
    sp.poly([(46, 62), (60, 62), (46, 50)], C("wood", 1))
    sp.box(12, 32, 24, 42, "cream"); sp.r(14, 34, 22, 40, C("glass", 1))
    return fin(sp, 38, 62, (-36, -6, 72, 6), (-34, -18, 68, 18))

def chicken_frames(m="white"):
    fr = []
    for k in range(4):
        sp = Spr(14, 14)
        peck = 2 if k == 2 else 0
        sp.el(2, 5, 12, 13, C(m, 1)); sp.el(2, 5, 10, 11, C(m, 0)); sp.r(1, 6, 3, 9, C(m, 2))
        hx = 9 + (1 if peck else 0); hy = 2 + peck
        sp.el(hx, hy, hx + 5, hy + 5, C(m, 0)); sp.p(hx + 3, hy + 1, C("navy", 3)); sp.p(hx + 5, hy + 3, C("orange", 1)); sp.p(hx + 2, hy - 1, C("red", 1)); sp.p(hx + 3, hy - 1, C("red", 1))
        sp.vl(6, 13, 13, C("orange", 2)); sp.vl(9, 13, 13, C("orange", 2))
        fr.append(fin(sp, 7, 13, (-5, -2, 10, 2), None))
    return fr

def beehive():
    sp = Spr(22, 30)
    sp.box(4, 22, 18, 30, "darkwood")
    for k, y in enumerate((4, 10, 16)):
        sp.box(1, y, 21, y + 7, "gold"); sp.hl(2, 20, y + 6, C("gold", 3))
    sp.box(0, 0, 22, 5, "wood"); sp.r(9, 18, 13, 21, C("gold", 3))
    return fin(sp, 11, 29, (-9, -3, 18, 3), (-9, -6, 18, 6))

def farm():
    s = Scene("farm", "Sunfield Farm", 36, 24)
    s.extra["view"] = 420
    s.extra["ambient"] = dict(butterflies=[[300, 300], [620, 380], [900, 300], [1000, 600], [200, 620]], birds=True)
    s.fill(0, 0, 36, 24, "g")
    s.fill(0, 11, 14, 14, "d"); s.fill(12, 6, 15, 22, "d"); s.fill(12, 19, 34, 22, "d")
    s.fill(26, 0, 36, 4, "f"); s.fill(30, 4, 36, 11, "f")
    s.fill(15, 13, 29, 19, "d")
    s.put("barn", barn(), X(21), X(9) - 2)
    s.put("well", L.well(), X(9), X(8))
    s.put("scarecrow", scarecrow(), X(28), X(14) + 8)
    s.put("hay", hay(), X(26) + 8, X(8) + 4); s.put("hay", hay(), X(28) + 6, X(8) + 10)
    for k in ("grass", "tilled", "seeded", "sprout", "grow_wheat", "grow_carrot", "ripe_wheat", "ripe_carrot"):
        s.sprite("plot_" + k, plot(k))
    i = 0
    for ry in range(3):
        for rx in range(6):
            x, y = X(16 + rx * 2) + 16, X(13 + ry * 2) + 30
            s.put("plot_grass", plot("grass"), x, y, collide=False, shadow=False, oid="plot_%d" % i, sort=y - 28)
            s.door("plot_%d" % i, "Work the plot", x, y - 34, 34, 40, kind="plot", title="Plot")
            i += 1
    fv = fence_v(); fw = P.fence_wood(32)
    for x in range(X(15) + 16, X(28) + 16, 32):
        s.put("fence_wood", fw, x, X(12) + 18)
    T1, T2, PN = P.tree_big("leaf", 0), P.tree_big("leaf", 1), P.pine_big()
    for i, x in enumerate(range(X(1), X(26), 70)): s.put("tree_b" if i % 2 else "tree_a", T2 if i % 2 else T1, x, X(3) + (i % 2) * 18)
    for x, y in [(X(3), X(17)), (X(6), X(21)), (X(2), X(22) + 20), (X(10), X(17) + 10)]: s.put("tree_a", T1, x, y)
    for x, y in [(X(34), X(14)), (X(34), X(19)), (X(31), X(23))]: s.put("pine", PN, x, y)
    s.put("flower_bush", P.flower_bush("rose"), X(16), X(10)); s.put("flower_bush2", P.flower_bush("gold"), X(26), X(10) + 6)
    s.put("crate_orange", P.crate("orange"), X(15) + 8, X(9) + 10); s.put("crate_leaf", P.crate("leaf"), X(27) + 16, X(10) + 24)
    # Juno's own beds below the work plots
    for x in (X(14) + 16, X(17) + 16, X(20) + 16):
        s.put("pumpkin_patch", pumpkin_patch(), x, X(20) + 28, collide=False)
    for x in (X(23) + 16, X(26) + 16, X(29) + 16):
        s.put("cabbage_row", cabbage_row(), x, X(20) + 26, collide=False)
    s.put("sign_beds", P.signpost("JUNO'S BEDS"), X(32) + 8, X(21) + 6)
    s.put("wheelbarrow", wheelbarrow(), X(29) + 20, X(17) + 24)
    s.put("watering_can", watering_can(), X(15) + 4, X(18) + 28)
    s.put("barrel", P.barrel(), X(29) + 22, X(15) + 8)
    # chicken coop with pecking hens by the well
    s.put("coop", coop(), X(4), X(9))
    for i, (x, y, m) in enumerate([(X(3) + 12, X(10) + 18, "white"), (X(6) + 10, X(10) + 2, "white"), (X(5), X(10) + 20, "orange"), (X(7) + 20, X(9) + 18, "white")]):
        s.put_anim("hen_%s" % m, chicken_frames(m), x, y, fps=3 + i % 2, collide=False)
    s.put("hay_coop", hay(), X(7) + 16, X(7) + 20)
    # beehives and flowers on the east lawn
    for x, y in [(X(31) + 8, X(13) + 20), (X(32) + 16, X(14) + 28), (X(31) + 4, X(16) + 4)]:
        s.put("beehive", beehive(), x, y)
    for x, y, pk in [(X(30), X(12) + 20, "rose"), (X(33) + 8, X(12) + 24, "gold"), (X(33), X(17) + 4, "violet"), (X(1) + 16, X(15) + 10, "gold"), (X(8), X(15) + 24, "rose"), (X(4) + 8, X(19) + 20, "violet"), (X(8) + 16, X(22) + 8, "rose")]:
        s.put("flower_bush_" + pk, P.flower_bush(pk), x, y)
    for x, y in [(X(1) + 8, X(18)), (X(9) + 8, X(20) + 20), (X(5), X(15) + 4)]:
        s.put("bush", P.bush("leaf", 26), x, y)
    s.put("exit_arrow", exit_arrow("left"), X(1) + 8, X(11) - 4)
    s.put("community_board_farmer", community_board("CO-OP", "leaf"), X(13) + 8, X(10) + 4)
    s.door("board_community_farm", "Read the Greenfield Co-op board", X(13) + 8, X(10) - 16, 62, 26, kind="talk", npc="community", title="Greenfield Co-op")
    s.door("talk_grower", "Talk to Grower Juno", X(11) - 8, X(15) + 6, 44, 28, kind="talk", npc="juno", title="Farm")
    s.npcs.append(dict(name="Grower Juno", sheet="grower", route=[[X(11) - 8, X(15) + 2]], idle=4, face="right", id="juno"))
    s.door("exit_farm_town", "Walk back to Crystal Hollow", X(0) + 16, X(11), 48, X(3), kind="travel", to="city", at=[X(90), X(42)], face="left", title="Crystal Hollow")
    s.colliders += [[X(26), 0, X(10), X(4)], [X(30), 0, X(6), X(11)], [0, 0, X(36), 16]]
    s.zones.append(dict(name="Sunfield Farm", x=0, y=0, w=X(36), h=X(24)))
    s.spawn = (X(2), X(12) + 16)
    return s

SCENES = [dock, mine, farm]

# v5: approved Sunfield Farm illustration and bobbing v5 boats on the Fishing Dock
import sys as _s5, os as _o5
_s5.path.insert(0, _o5.path.join(_o5.path.dirname(_o5.path.abspath(__file__)), "..", "v5"))
import wire as _V5W
def _wrap5(fn, build):
    def wrapped():
        return build(fn())
    wrapped.__name__ = fn.__name__
    return wrapped
farm = _wrap5(farm, _V5W.build_farm)
_s5.path.insert(0, _o5.path.join(_o5.path.dirname(_o5.path.abspath(__file__)), "..", "v6"))
import dock as _V6D
dock = _wrap5(dock, _V6D.build_dock)
SCENES = [dock, mine, farm]
