"""Crystal Hollow v3 layout: a deliberate street grid around the Town Hall plaza."""
from scene import Scene, h
from kit import *
import props as P, buildings as B, landmarks as L
from props import S, community_board

def X(t): return t * T

def build_city():
    s = Scene("city", "Crystal Hollow", 96, 72)
    g = s.fill
    # ---------------------------------------------------------------- ground
    g(0, 0, 3, 72, "w")                         # west river
    g(4, 39, 90, 45, "s"); g(0, 40, 96, 44, "r")  # main avenue
    g(0, 40, 4, 44, "k"); g(0, 39, 4, 40, "k"); g(0, 44, 4, 45, "k")  # bridge over the river
    g(88, 40, 96, 44, "d"); g(90, 39, 96, 40, "g"); g(90, 44, 96, 45, "g")
    g(92, 0, 96, 39, "f"); g(92, 45, 96, 72, "f")   # farm fields at the east edge
    g(26, 9, 70, 15, "s"); g(27, 10, 69, 14, "r")   # north road
    g(26, 9, 32, 45, "s"); g(27, 10, 31, 44, "r")   # west ring
    g(64, 9, 70, 45, "s"); g(65, 10, 69, 44, "r")   # east ring
    g(45, 3, 51, 10, "s"); g(46, 3, 50, 10, "r")    # mine road
    g(74, 27, 80, 31, "d"); g(82, 27, 86, 30, "d")   # Sunstone Playground sand pits
    g(34, 15, 62, 39, "p")                          # Town Hall plaza (lawns on either side)
    g(32, 15, 64, 29, "g")                          # civic park lawn the Town Hall stands in
    g(34, 38, 62, 39, "q"); g(34, 29, 35, 39, "q"); g(61, 29, 62, 39, "q"); g(34, 29, 39, 30, "q"); g(58, 29, 62, 30, "q")
    g(45, 44, 51, 70, "s"); g(46, 44, 50, 70, "r")  # south avenue
    g(4, 18, 27, 22, "s"); g(4, 19, 27, 21, "r")    # Guild Lane
    g(69, 18, 91, 22, "s"); g(69, 19, 91, 21, "r")  # Exchange Lane
    g(4, 53, 46, 58, "s"); g(4, 54, 46, 57, "r")    # Market Street
    g(4, 65, 46, 69, "s"); g(4, 66, 46, 68, "r")    # Lantern Lane
    g(75, 44, 79, 58, "s"); g(76, 44, 78, 57, "r")  # Orchard Road (north-south)
    g(75, 53, 91, 58, "s"); g(76, 54, 91, 57, "r")  # Orchard Road (east-west)
    g(43, 0, 45, 9, "R")                            # cart rails to the mine
    # park paths and pond
    g(51, 56, 75, 58, "d"); g(63, 45, 65, 70, "d")
    g(54, 47, 62, 54, "w"); g(55, 46, 61, 47, "w"); g(53, 48, 54, 53, "w")
    # crosswalks
    g(51, 40, 52, 44, "x"); g(44, 40, 45, 44, "x"); g(46, 14, 50, 15, "x") if False else None
    for c in ((54, 47), (61, 47), (54, 53), (61, 53)): s.g[c[1], c[0]] = "g"
    # river bank grass right next to water stays grass; west edge of town has a bank path
    # ---------------------------------------------------------------- road paint (dashed centre lines)
    def paint(im):
        from PIL import ImageDraw
        d = ImageDraw.Draw(im); col = C("gold", 0)
        def hdash(y, x0, x1):
            for x in range(x0, x1, 32): d.rectangle([x + 6, y - 1, x + 21, y], fill=col)
        def vdash(x, y0, y1):
            for y in range(y0, y1, 32): d.rectangle([x - 1, y + 6, x, y + 21], fill=col)
        hdash(X(42), X(4), X(27)); hdash(X(42), X(31), X(44)); hdash(X(42), X(52), X(65)); hdash(X(42), X(69), X(76)); hdash(X(42), X(78), X(88))
        vdash(X(48), X(3), X(10)); vdash(X(48), X(44), X(66))
        hdash(X(12), X(31), X(46)); hdash(X(12), X(50), X(65))
        vdash(X(29), X(14), X(40)); vdash(X(67), X(14), X(40))
        hdash(X(55) + 16, X(4), X(46))
    s.marks.append(paint)

    # ---------------------------------------------------------------- landmarks
    # Town Hall: the approved white civic mansion (rendered by ../townhall_design.py, option_a_large)
    import sys as _sys, os as _os
    _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), ".."))
    import townhall_design as TD
    _im, _meta = TD.option_a_large()
    _bb = _im.getbbox()
    _noflag, _ = TD.option_a_large(flag=False)
    import numpy as _np
    from PIL import Image as _Image
    _a, _b = _np.array(_im), _np.array(_noflag)
    _diff = _np.any(_a != _b, axis=2)
    _ys, _xs = _np.where(_diff)
    _fx0, _fy0, _fx1, _fy1 = _xs.min(), _ys.min(), _xs.max() + 1, _ys.max() + 1
    _cloth = _Image.fromarray(_a).crop((_fx0, _fy0, _fx1, _fy1))
    _cm = _np.array(_cloth); _cm[~_diff[_fy0:_fy1, _fx0:_fx1]] = 0; _cloth = _Image.fromarray(_cm)
    _im = _noflag.crop(_bb)
    _ax, _ay = _meta["anchor"][0] - _bb[0], _meta["anchor"][1] - _bb[1]
    th = S(_im, _ax, _ay, ("rect", -374, -44, 760, 50), (-372, -66, 744, 46))
    s.put("town_hall", th, 1536, 904)
    _cs = S(_cloth, 0, _cloth.height, None, None)
    _fr = P.wave_frames(_cs, 1, 6, 1.8, 0.35)
    s.put_anim("flag_townhall", _fr, int(1536 + _fx0 - _meta["anchor"][0]), int(904 + _fy1 - _meta["anchor"][1]) + 2, fps=9, collide=False, shadow=False, sort=905)
    for lx, ly in _meta["lights"]:
        s.lights.append([int(1536 + lx - _meta["anchor"][0]), int(904 + ly - _meta["anchor"][1]), 54, "lamp"])
    s.lights.append([X(48), X(28) - 400, 50, "crystal"])
    s.put("fountain", P.fountain_big(), X(48), X(37) - 4); s.lights.append([X(48), X(37) - 90, 80, "crystal"])
    # fountain animation geometry (pool, inner bowl, crystal) for the runtime jets, ripples and shimmer
    _fx, _fy = X(48) - 1, X(37) - 4
    s.extra["fx"] = [dict(kind="fountain", x=_fx, y=_fy - 37, rx=70, ry=23, bx=_fx, by=_fy - 46, brx=27, bry=14, top=_fy - 133, cx0=_fx - 20, cx1=_fx + 20, sort=_fy)]
    s.water.append([X(48) - 74, X(37) - 66, 148, 50])
    s.put("arena", B.arena(), X(14) + 16, X(38) + 20)
    s.put("guild_hall", L.guild_hall(), X(11), X(18) - 2)
    s.put("exchange", L.exchange(), X(78), X(18) - 2)
    s.put("station", L.station(), X(37), X(9) - 2)
    s.put("mine_cart", L.mine_cart(), X(44), X(6))
    s.put("buffer_stop", P.buffer_stop(), X(44), X(9) - 4)
    s.put("mine_arch", L.mine_arch(), X(48), X(4) + 6)
    import sys as _s5, os as _o5
    _s5.path.insert(0, _o5.path.join(_o5.path.dirname(_o5.path.abspath(__file__)), "..", "v5"))
    import assets as V5
    s.put("supermarket", V5.supermarket(), X(9) + 16, X(53) - 2)
    s.put("tool_shop", B.tool_shop(), X(19) + 16, X(53) - 2)
    for i, k in enumerate(["fruit", "fish", "gems"]):
        s.put("stall_" + k, L.stall(k), X(27) + 16 + i * 112, X(53) - 4)
    s.put("well", L.well(), X(40) + 16, X(53) - 6)
    s.put("gazebo", L.gazebo(), X(69), X(66))
    # houses: Lantern Lane (south west), Orchard Road (south east), north side and by the Exchange
    houses = [(X(8), X(65) - 2, 0), (X(14), X(65) - 2, 1), (X(20), X(65) - 2, 2), (X(26), X(65) - 2, 3), (X(32), X(65) - 2, 4), (X(38) + 16, X(65) - 2, 1),
              (X(82) + 16, X(53) - 2, 2), (X(88), X(53) - 2, 0),
              (X(55), X(9) - 2, 3), (X(61), X(9) - 2, 1),
              (X(21) + 8, X(18) - 2, 4), (X(87), X(18) - 2, 3),
              (X(73) + 16, X(39) - 2, 0), (X(79) + 16, X(39) - 2, 2), (X(85) + 16, X(39) - 2, 4)]
    # v5: approved illustrated house art, matched to each home's interior type so Cottage / Manor / Villa lots look distinct
    import sys as _s5, os as _o5
    _s5.path.insert(0, _o5.path.join(_o5.path.dirname(_o5.path.abspath(__file__)), "..", "v5"))
    import assets as V5
    HOUSE_KIND = ["cottage", "cottage", "manor", "cottage", "villa", "cottage", "villa", "cottage", "manor", "cottage", "villa", "manor", "cottage", "villa", "manor"]
    for i, (x, y, v) in enumerate(houses):
        k = HOUSE_KIND[i]
        s.put("house_v5_" + k, V5.house(k), x, y)
    # ---------------------------------------------------------------- plaza dressing: flower beds around the Town Hall
    pl = P.planter(64); pl2 = P.planter(64, ("gold", "rose", "cyan"))
    for x in (1236, 1308, 1764, 1836):
        s.put("planter_a" if x < X(48) else "planter_b", pl if x < X(48) else pl2, x, X(29) + 10)
    rb = P.round_bed(); rb2 = P.round_bed(("cyan", "white", "rose"))
    for x, y in [(X(41), X(33)), (X(55), X(33)), (X(39) + 16, X(36)), (X(57) - 16, X(36))]:
        s.put("round_bed" if x < X(48) else "round_bed2", rb if x < X(48) else rb2, x, y)
    # civic park: dense rows and clusters of green trees framing the Town Hall (mirrored east and west)
    OAK = [P.tree_oak(0), P.tree_oak(1)]; HANG = [P.tree_hang(0), P.tree_hang(1)]; SM = [P.tree_small(0), P.tree_small(1), P.tree_small(2)]
    BUSH = P.bush(); FBR, FBG = P.flower_bush("rose"), P.flower_bush("gold")
    park = [("oak", 1060, 560), ("small", 1128, 616), ("hang", 1066, 690), ("bush", 1132, 706), ("fb", 1124, 760),
            ("oak", 1058, 806), ("small", 1128, 850), ("hang", 1064, 916), ("bush", 1132, 920),
            ("oak", 1052, 1000), ("hang", 1060, 1082), ("small", 1046, 1160), ("oak", 1056, 1250), ("bush", 1074, 1206)]
    for i, (k, x, y) in enumerate(park):
        for side, xx in ((0, x), (1, 3072 - x)):
            j = (i + side) % 2
            if k == "oak": s.put("tree_oak_%d" % j, OAK[j], xx, y)
            elif k == "hang": s.put("tree_hang_%d" % j, HANG[j], xx, y)
            elif k == "small": s.put("tree_small_%d" % ((i + side) % 3), SM[(i + side) % 3], xx, y)
            elif k == "bush": s.put("bush", BUSH, xx, y)
            elif k == "fb": s.put("flower_bush", FBR, xx, y)
            else: s.put("flower_bush2", FBG, xx, y)
    # a back row of oaks along the north edge of the park, clear of the Town Hall roofline
    for i, x in enumerate(range(1180, 1920, 66)):
        s.put("tree_oak_%d" % (i % 2), OAK[i % 2], x + (i * 13) % 11, 500 + (i * 29) % 14)
    # clipped garden hedge between the back oaks and the Town Hall roofline
    for i, x in enumerate(range(1196, 1900, 28)):
        s.put("flower_bush" if i % 4 == 1 else ("flower_bush2" if i % 4 == 3 else "bush"), FBR if i % 4 == 1 else (FBG if i % 4 == 3 else BUSH), x, 546)
    # crystal lamps along the drive from the fountain to the Town Hall steps
    LC = P.lamp_crystal()
    for y in (1000, 1080):
        for x in (1536 - 76, 1536 + 76):
            s.put("lamp_crystal", LC, x, y); s.lights.append([x, y - 56, 40, "crystal"])
    for x, y in [(X(36) + 8, X(31)), (X(60) - 8, X(31)), (X(44), X(38) + 8), (X(52), X(38) + 8)]:
        s.put("lamp", P.lamp_big(), x, y)
    for x, y in [(X(42), X(38) + 12), (X(54), X(38) + 12), (X(44) - 8, X(31) + 12), (X(52) + 8, X(31) + 12)]:
        s.put("bench", P.bench(), x, y)
    FL = P.wave_frames(P.flag("teal", "cyan"), 7, 6, 1.5)
    for x in (X(46), X(50)):
        s.put_anim("flag_teal", FL, x, X(38) + 20, fps=9)
    # task board and miner statue on the paved road side of the plaza, mirrored
    s.put("task_board", P.task_board(), 1150, 1196)
    s.put("statue", P.statue_miner(), 3072 - 1150, 1196)
    for x in range(X(32) + 16, X(34), 32):
        pass
    # ---------------------------------------------------------------- street lamps along sidewalks (every 6 tiles)
    lamp = P.lamp_big()
    for x in list(range(6, 26, 6)) + list(range(34, 44, 6)) + list(range(53, 64, 6)) + list(range(71, 88, 6)):
        s.put("lamp", lamp, X(x) + 16, X(39) + 30); 
    for x in list(range(6, 26, 6)) + list(range(34, 44, 6)) + list(range(53, 75, 6)) + list(range(81, 88, 6)):
        s.put("lamp", lamp, X(x) + 16, X(45) - 2)
    for y in range(17, 38, 6):
        s.put("lamp", lamp, X(26) + 16, X(y)); s.put("lamp", lamp, X(69) + 16, X(y))
    for y in range(47, 66, 6):
        s.put("lamp", lamp, X(45) + 16, X(y)); s.put("lamp", lamp, X(50) + 16, X(y))
    for x in range(8, 44, 8):
        s.put("lamp", lamp, X(x) + 16, X(57) + 30)
    # ---------------------------------------------------------------- trees, hedges, yards
    T1, T2, PN, BU = P.tree_big("leaf", 0), P.tree_big("leaf", 1), P.pine_big(), P.bush()
    FB, FB2 = P.flower_bush("rose"), P.flower_bush("gold")
    def tree(x, y, kind=None):
        k = kind or (["tree_a", "tree_b"][h(x, y) % 2])
        spr = {"tree_a": T1, "tree_b": T2, "pine": PN}[k]
        s.put(k, spr, x, y)
    # north forest edge and cliffs
    for x in range(8, 95, 22):
        if 38 * 32 < x < 66 * 32: continue
        tree(x + (h(x) % 10), 70 + (h(x, 1) % 16), "pine")
    for x in range(20, 95 * 32, 44):
        if 36 * 32 < x < 66 * 32: continue
        tree(x, 150 + h(x, 2) % 30, "pine" if h(x, 3) % 3 else None)
    for x in range(X(38), X(43), 40): s.put("rock", P.rock("rock", 30), x, X(1) + h(x) % 12)
    for x in range(X(51), X(64), 46): tree(x + 10, X(2) + 10, "pine")
    # NW corner by the river and the guild
    for y in range(X(23), X(38), 70): tree(X(3) + 22, y, None)
    for x, y in [(X(24), X(25)), (X(24), X(30)), (X(24) + 8, X(35))]: tree(x, y)
    # around the station and houses on the north road
    for x, y in [(X(32) - 12, X(3)), (X(33), X(7)), (X(52), X(4)), (X(64), X(5))]: tree(x, y)
    # NE block above the avenue houses: an orchard grid
    # Sunstone Playground: paved play square with a slide tower, swings, sandbox, flower beds and shade trees
    s.put("slide_tower", P.slide_tower(), X(75) + 16, X(29) + 20)
    s.put_anim("swings", P.swing_frames(), X(84), X(29) + 10, fps=5)
    s.put("sandbox", P.sandbox(), X(78) + 8, X(30) + 22)
    for i, x in enumerate(range(X(73), X(89), 34)):
        s.put("flower_bush" if i % 2 else "flower_bush2", P.flower_bush("rose" if i % 2 else "gold"), x + 8, X(33) + 6)
    for i, x in enumerate((X(74), X(78) + 16, X(85) + 16)):
        s.put("tree_oak_%d" % (i % 3), P.tree_oak(i % 3), x, X(24) + 20)
    for x, y in [(X(74) + 4, X(32) + 20), (X(85) + 16, X(32) + 4)]:
        s.put("round_bed", P.round_bed(), x, y)
    for x, y in [(X(81), X(31) + 20), (X(88), X(31) + 4), (X(72) + 20, X(26) + 10), (X(81) + 8, X(26) + 4)]:
        s.put("bench", P.bench(), x, y)
    for x, y in [(X(72) + 16, X(24) + 26), (X(89) + 8, X(24) + 26), (X(72) + 16, X(32) + 20), (X(89) + 8, X(32) + 20)]:
        s.put("lamp_crystal", P.lamp_crystal(), x, y); s.lights.append([x, y - 44, 60, "crystal"])
    for i, (x, y) in enumerate([(X(71) + 8, X(28) + 10), (X(90) + 8, X(28) + 10), (X(71) + 8, X(32) + 16), (X(90) + 8, X(32) + 16)]):
        s.put("tree_oak_%d" % (i % 3), P.tree_oak(i % 3), x, y)
    s.npcs += [dict(name="Kid Bisi", sheet="npc_3", route=[[X(74), X(30) + 8], [X(79), X(30) + 8], [X(82), X(26) + 20], [X(78), X(26) + 20]], idle=2),
               dict(name="Kid Tunde", sheet="npc_1", route=[[X(85), X(31)], [X(87), X(27) + 20], [X(81), X(30)]], idle=3)]
    # Exchange forecourt shrubs
    for x in (X(72) + 8, X(84) - 8): s.put("bush", BU, x, X(18) - 4)
    # SW: between avenue and the shops
    for x in range(6, 44, 5): tree(X(x) + 16, X(47) + 20, None) if x not in (26, 31) else None
    # south edge hedge
    hd = P.hedge(32)
    for x in range(4 * 32 + 16, 96 * 32, 32):
        if X(44) < x < X(51): continue
        s.put("hedge", hd, x, X(71) + 28)
    # south west back yards
    for x in range(6, 44, 6): tree(X(x) + 16, X(59) + 24, None)
    for x in range(7, 44, 6): s.put("flower_bush" if x % 2 else "flower_bush2", FB if x % 2 else FB2, X(x) + 16, X(60) + 30)
    # Orchard Road south side: fruit trees in rows
    for gx in range(80, 91, 4):
        for gy in (61, 66):
            tree(X(gx), X(gy), None)
    # houses on Orchard Road: back trees
    for x in (X(81), X(88)): tree(x, X(47) + 8)
    # ---------------------------------------------------------------- park
    for x in range(52, 75, 3):
        s.put("hedge", hd, X(x) + 16, X(46) - 6) if x not in (63, 64) else None
    for x, y in [(X(53), X(50)), (X(62), X(49)), (X(53) + 4, X(61)), (X(57), X(66)), (X(61), X(62)), (X(73), X(50)), (X(70), X(53)), (X(67), X(48) + 8), (X(53), X(68))]:
        tree(x, y)
    s.put("tree_hang_0", P.tree_hang(0), X(66) + 16, X(62))
    s.put("tree_hang_1", P.tree_hang(1), X(72), X(60))
    for x, y in [(X(58), X(56) - 4), (X(68), X(56) - 4), (X(58), X(59) + 28), (X(69), X(59) + 28)]:
        s.put("bench", P.bench(), x, y)
    for x, y in [(X(66), X(52)), (X(56), X(64)), (X(61), X(55) + 8), (X(55), X(55) + 6)]:
        s.put("flower_bush", FB, x, y)
    s.put("planter_b", pl2, X(64), X(59) + 30)
    s.put("lamp", lamp, X(62) + 4, X(55)); s.put("lamp", lamp, X(66) - 4, X(55)); s.put("lamp", lamp, X(62) + 4, X(60)); s.put("lamp", lamp, X(66) - 4, X(60))
    # pond dressing
    for x, y in [(X(54) + 6, X(48) + 10), (X(60) + 10, X(53) + 14)]:
        s.put("rock", P.rock("rock", 22), x, y)
    s.water.append([X(54), X(47), X(7), X(7)])
    # ---------------------------------------------------------------- east farm edge
    fw = P.fence_wood(32)
    for y in range(0, 72):
        if 39 <= y <= 44: continue
        s.put("fence_wood_v", fw, X(91) + 16, X(y) + 30) if False else None
    for y in list(range(1, 39)) + list(range(45, 71)):
        pass

    s.colliders.append([X(91) + 8, 0, X(5), X(39)]); s.colliders.append([X(91) + 8, X(45), X(5), X(27)])
    # fence posts along the field (horizontal runs where fields meet the avenue)
    for x in range(91, 96): s.put("fence_wood", fw, X(x) + 16, X(39) - 2); s.put("fence_wood", fw, X(x) + 16, X(45) + 28)
    # ---------------------------------------------------------------- edge barriers (diegetic)
    bar, tape, rw, cone = P.barricade(), P.tape_post(64), P.roadwork_sign(), P.cone()
    # south avenue: road closed for works
    s.put("barricade", bar, X(47), X(69) + 24); s.put("barricade", bar, X(49), X(69) + 24)
    s.put("roadwork_sign", rw, X(45) + 16, X(69) + 20); s.put("cone", cone, X(50) + 12, X(69) + 22); s.put("cone", cone, X(46) + 4, X(68) + 20)
    s.put("tape", tape, X(48), X(70) + 26)
    # lane ends: barricades and cones
    for y in (X(19) + 30, X(20) + 30): s.put("barricade", bar, X(4) + 22, y)
    s.put("cone", cone, X(5) + 8, X(18) + 28); s.put("cone", cone, X(5) + 8, X(21) + 30)
    for y in (X(54) + 28, X(56) + 28): s.put("barricade", bar, X(4) + 22, y)
    s.put("roadwork_sign", rw, X(4) + 16, X(53) + 26)
    for y in (X(66) + 28, X(67) + 30): s.put("barricade", bar, X(4) + 22, y)
    for y in (X(19) + 30, X(20) + 30): s.put("barricade", bar, X(90) + 10, y)
    s.put("roadwork_sign", rw, X(90) + 16, X(18) + 26)
    for y in (X(54) + 28, X(56) + 28): s.put("barricade", bar, X(90) + 10, y)
    s.put("cone", cone, X(89), X(57) + 28)
    s.put("tape", tape, X(36), X(0) + 26) if False else None
    # mine road: caution tape either side of the arch
    s.put("tape", tape, X(43) - 8, X(4) + 30) if False else None
    s.put("cone", cone, X(45) + 6, X(4) + 30); s.put("cone", cone, X(51) - 4, X(4) + 30)
    # river: collider along the bank, except the bridge
    s.colliders.append([0, 0, X(3) - 4, X(39)]); s.colliders.append([0, X(45), X(3) - 4, X(27)])
    s.colliders.append([0, 0, X(96), 20])  # top edge
    # ---------------------------------------------------------------- props along streets
    hy, tb, mb = P.hydrant(), P.trash_bin(), P.mailbox()
    for x in (X(30) + 4, X(66) + 4): pass
    for x, y in [(X(8), X(44) + 26), (X(36), X(44) + 26), (X(60), X(39) + 22), (X(80), X(44) + 26)]: s.put("hydrant", hy, x, y)
    for x, y in [(X(33), X(14) + 26), (X(62), X(14) + 26), (X(14), X(57) + 26), (X(40), X(44) + 26), (X(56), X(44) + 26), (X(70), X(39) + 22)]: s.put("trash_bin", tb, x, y)
    for (x, y, v) in houses:
        s.put("mailbox", mb, x + 56, y + 22) if y + 22 < X(72) - 8 else None
    cr = {k: P.crate(k) for k in ("red", "orange", "leaf")}
    for i, (x, y) in enumerate([(X(4) + 24, X(52) + 20), (X(5) + 18, X(52) + 22), (X(14) + 10, X(52) + 22), (X(23) + 20, X(52) + 22)]):
        k = ["red", "orange", "leaf", "orange"][i]; s.put("crate_" + k, cr[k], x, y)
    s.put("barrel", P.barrel(), X(15) + 4, X(52) + 22); s.put("barrel", P.barrel(), X(24) + 8, X(52) + 20)
    cc = P.crystal_cluster("cyan", True)
    s.put("crystal_big", cc, X(46) - 2, X(9) - 12); s.put("crystal_violet", P.crystal_cluster("violet", True), X(51) + 2, X(9) - 12)
    # signposts at the three exits and at junctions
    s.put("sign_dock", P.signpost("DOCK", arrow="left"), X(5) + 8, X(39) + 26)
    s.put("sign_farm", P.signpost("FARM", arrow="right"), X(89), X(39) + 26)
    s.put("sign_mine", P.signpost("MINE", arrow="up"), X(50) + 18, X(10) - 2)
    s.put("sign_arena", P.signpost("ARENA", "navy"), X(25) + 4, X(39) + 26)
    s.put("sign_market", P.signpost("MARKET", "leaf"), X(44) - 2, X(57) + 26)
    s.put("sign_park", P.signpost("PARK", "teal"), X(51) + 26, X(45) + 28)
    gate = L.gate_arch("DOCK", "wood", "teal"); 
    # ---------------------------------------------------------------- interactions
    s.door("door_townhall", "Enter the Town Hall", 1536, 882, 60, 30, kind="door", to="townhall", title="Town Hall")
    s.door("door_market", "Enter the Supermarket", X(9) + 16, X(53) - 20, 40, 22, kind="door", to="market", title="Supermarket")
    s.door("door_tools", "Enter the Tool Shop", X(19) + 16, X(53) - 20, 32, 22, kind="door", to="toolshop", title="Tool Shop")
    # ---------------------------------------------------------------- house doors: every home can be walked up to
    # index 0 on Lantern Lane is the starter cottage (owned). The rest carry a House Deed.
    HOUSES = [
        ("starter", "Your Cottage", "home"),
        ("lantern2", "Lantern Cottage", "cottage"),
        ("lantern3", "Lantern Lodge", "manor"),
        ("lantern4", "Brickwell House", "cottage"),
        ("lantern5", "Willow Townhouse", "villa"),
        ("lantern6", "Lantern End Cottage", "cottage"),
        ("orchard1", "Orchard Villa", "villa"),
        ("orchard2", "Orchard Cottage", "cottage"),
        ("north1", "Ridge Manor", "manor"),
        ("north2", "Hilltop Cottage", "cottage"),
        ("guild1", "Guildside House", "villa"),
        ("exchange1", "Exchange House", "manor"),
        ("park1", "Parkside Cottage", "cottage"),
        ("park2", "Meadow Villa", "villa"),
        ("park3", "Sunstone Manor", "manor"),
    ]
    for i, (x, y, v) in enumerate(houses):
        hid, hname, interior = HOUSES[i]
        if i == 0:
            s.door("door_home", "Go home", x, y - 18, 32, 24, kind="door", to="home", title="Your House", house=hid)
        else:
            s.door("deed_" + hid, "Check the deed: " + hname, x, y - 18, 34, 24, kind="deed", house=hid, title=hname, to=interior)
    s.door("door_arena", "Enter the Crystal Arena", X(14) + 16, X(38) + 2, 56, 22, kind="door", to="arena", title="Crystal Arena")
    s.door("talk_board", "Talk to Zara", 1150, 1198, 64, 30, kind="talk", npc="zara", title="Task Board")
    s.door("talk_exchange", "Talk to Ines", X(78), X(18) - 24, 44, 26, kind="talk", npc="ines", title="Crystal Exchange")
    s.door("talk_guild", "Talk to Brann", X(11), X(18) - 24, 44, 26, kind="talk", npc="brann", title="Miners Guild")
    s.put("community_board_miner", community_board("DEEPVEIN", "orange"), X(16) + 4, X(18) - 2)
    s.door("board_community_city", "Read the Deepvein Union board", X(16) + 4, X(18) - 20, 60, 26, kind="talk", npc="community", title="Deepvein Union")
    s.door("talk_station", "Talk to Otto", X(41), X(9) - 22, 40, 26, kind="talk", npc="otto", title="Cart Station")
    s.door("exit_mine", "Travel to the Crystal Mine", X(48), X(3) + 10, 72, 34, kind="travel", to="mine", title="Crystal Mine")
    s.door("exit_dock", "Travel to the Fishing Dock", X(1), X(40), 64, X(4), kind="travel", to="dock", title="Fishing Dock")
    s.door("exit_farm", "Travel to Sunfield Farm", X(95), X(40), 64, X(4), kind="travel", to="farm", title="Sunfield Farm")
    # standing NPCs (talk targets)
    s.npcs += [
        dict(name="Zara", sheet="npc_5", route=[[1206, 1206]], idle=4, face="left", id="zara"),
        dict(name="Ines", sheet="npc_3", route=[[X(78) + 36, X(18) + 14]], idle=4, face="down", id="ines"),
        dict(name="Brann", sheet="npc_6", route=[[X(11) + 36, X(18) + 14]], idle=4, face="down", id="brann"),
        dict(name="Otto", sheet="npc_4", route=[[X(41), X(9) + 16]], idle=4, face="down", id="otto"),
    ]
    # walking townsfolk
    s.extra["ambient"] = dict(butterflies=[[1100, 650], [1972, 650], [1096, 880], [1976, 880], [1420, 520], [1660, 524], [1060, 1120], [2010, 1120], [2300, 1640], [2180, 1760], [600, 2010], [2600, 600]], birds=True)
    s.npcs += [
        dict(name="Femi", sheet="npc_2", route=[[1180, 1010], [1180, 1180], [1300, 1210], [1180, 1180]], idle=2.4),
        dict(name="Oma", sheet="npc_5", route=[[1890, 1000], [1890, 1170], [1760, 1206], [1890, 1170]], idle=2.8),
        dict(name="Tobi", sheet="npc_6", route=[[1460, 1250], [1110, 1262], [1460, 1250], [1960, 1262]], idle=1.4),
        dict(name="Ada", sheet="npc_1", route=[[X(38), X(32)], [X(44), X(35)], [X(52), X(35)], [X(58), X(32)], [X(52), X(35)]], idle=2.2),
        dict(name="Kofi", sheet="npc_2", route=[[X(10), X(42) + 30], [X(40), X(39) + 16], [X(60), X(39) + 16], [X(86), X(39) + 16]], idle=1.6),
        dict(name="Lumi", sheet="npc_3", route=[[X(56), X(57)], [X(72), X(57)], [X(64), X(68)], [X(64), X(47)]], idle=2.4),
        dict(name="Pip", sheet="npc_4", route=[[X(8), X(57) + 16], [X(40), X(57) + 16], [X(45) + 16, X(48)]], idle=2),
        dict(name="Nia", sheet="npc_5", route=[[X(26) + 16, X(16)], [X(26) + 16, X(38)], [X(31) + 16, X(14) + 16], [X(60), X(14) + 16]], idle=1.8),
        dict(name="Sol", sheet="npc_6", route=[[X(46), X(31)], [X(38), X(34)], [X(46), X(38)], [X(57), X(34)]], idle=2.6),
        dict(name="Rue", sheet="npc_1", route=[[X(76), X(39) + 16], [X(76) + 16, X(56)], [X(88), X(57) + 16]], idle=2),
    ]
    s.zones += [
        dict(name="Town Hall Plaza", x=X(31), y=X(14), w=X(34), h=X(26)),
        dict(name="Crystal Arena", x=0, y=X(22), w=X(26), h=X(17)),
        dict(name="Guild Lane", x=0, y=X(0), w=X(26), h=X(22)),
        dict(name="Mine Road", x=X(31), y=0, w=X(34), h=X(14)),
        dict(name="Exchange Lane", x=X(69), y=0, w=X(27), h=X(39)),
        dict(name="Market Street", x=0, y=X(45), w=X(45), h=X(14)),
        dict(name="Lantern Lane", x=0, y=X(59), w=X(45), h=X(13)),
        dict(name="Hollow Park", x=X(51), y=X(45), w=X(24), h=X(27)),
        dict(name="Orchard Road", x=X(75), y=X(45), w=X(21), h=X(27)),
        dict(name="Crystal Avenue", x=0, y=X(39), w=X(96), h=X(6)),
        dict(name="South Avenue", x=X(45), y=X(45), w=X(6), h=X(27)),
    ]
    s.spawn = (X(48), X(31) + 8)
    return s

# ---------------------------------------------------------------- v6: approved environment art (trees, Tool Shop, stalls, plaza props, textured ground)
import sys as _s6, os as _o6
_s6.path.insert(0, _o6.path.join(_o6.path.dirname(_o6.path.abspath(__file__)), "..", "v6"))
import env as _V6E
_V6E.patch_tiles()
_build_city_v5 = build_city
def build_city():
    return _V6E.apply_city(_build_city_v5())
