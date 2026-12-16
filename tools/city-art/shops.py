"""Supermarket, smithy (tool shop) and three house styles."""
from bparts import *
from townhall import crystal

def goods_shelf(c, x0, y0, x1, y1, seed):
    """Shop window interior: warm back wall, three shelves of produce and tools."""
    r = rng(seed)
    back = hexramp("f2d6a0 e0bc84 c49c68 9c7a50 4a3a26")
    for y in range(y0, y1):
        for x in range(x0, x1):
            c.put(x, y, back[2] if (y - y0) < 2 else back[1], back, "shop")
    rows = [y0 + 9, y0 + 20, y0 + 31, y0 + 42]
    items = [((214, 60, 52), (255, 140, 120)), ((96, 170, 64), (170, 220, 120)), ((240, 170, 60), (255, 220, 140)),
             ((236, 120, 40), (255, 180, 100)), ((90, 150, 200), (170, 220, 240)), ((150, 150, 160), (210, 214, 222))]
    for ry in rows:
        if ry >= y1 - 1: continue
        for x in range(x0, x1):
            c.put(x, ry, MAT["wood"][2], MAT["wood"]); c.put(x, ry + 1, MAT["wood"][3], MAT["wood"])
        x = x0 + 1
        while x < x1 - 3:
            base, hi = items[r.randint(0, len(items) - 1)]
            n = r.randint(2, 4)
            for k in range(n):
                if x + 2 >= x1: break
                c.put(x, ry - 2, base + (255,)); c.put(x + 1, ry - 2, base + (255,))
                c.put(x, ry - 3, hi + (255,)); c.put(x + 1, ry - 3, base + (255,))
                c.put(x, ry - 1, tuple(int(v * 0.7) for v in base) + (255,)); c.put(x + 1, ry - 1, tuple(int(v * 0.7) for v in base) + (255,))
                x += 3
            x += r.randint(1, 3)
    # tools hanging on the left of the top row: pickaxe, rake, rod silhouettes
    iron = MAT["iron"]; wood = MAT["wood"]
    for i, kind in enumerate(("pick", "rake", "rod")):
        bx = x1 - 26 + i * 8; by = y0 + 3
        if kind == "pick":
            c.line(bx + 2, by, bx + 2, by + 5, wood[2]); c.line(bx, by, bx + 4, by, iron[1])
        elif kind == "rake":
            c.line(bx + 2, by, bx + 2, by + 5, wood[2]); c.hline(bx, bx + 5, by + 5, iron[1])
        else:
            c.line(bx, by + 5, bx + 4, by, wood[1])
    # glass reflections over the goods
    for y in range(y0, y1):
        for x in range(x0, x1):
            d = (x - x0) + (y - y0)
            if d % 23 in (0, 1) or d % 23 == 4:
                col = c.col.get((x, y))
                if col: c.col[(x, y)] = tuple(min(255, int(v * 0.6 + 255 * 0.4)) for v in col[:3]) + (255,)

def awning(c, x0, x1, y0, h, ca, cb):
    sw = 8
    for x in range(x0, x1):
        k = ((x - x0) // sw) % 2
        ramp = ca if k == 0 else cb
        local = (x - x0) % sw
        bottom = y0 + h + (2 if 2 <= local <= 5 else (1 if local in (1, 6) else 0))
        for y in range(y0, bottom):
            t = 1
            if y == y0: t = 0
            if y >= y0 + h - 2: t = 2
            if local == sw - 1: t = min(t + 1, 3)
            c.put(x, y, ramp[t], ramp, "awning")
    for x in range(x0 - 1, x1 + 1): c.put(x, y0 - 1, MAT["iron"][2], MAT["iron"])

def supermarket():
    W, H = 352, 236
    c = Canvas(W, H)
    cx = W // 2; L, R = 16, W - 16
    yb = H - 8; yw = yb - 104
    cream = MAT["cream"]; tim = MAT["timber"]; terra = MAT["terra"]
    roof(c, L - 6, yw - 66, R + 6, yw - 6, terra, inset=20, row=6, shingle=7, seed=51, fascia=MAT["wood"])
    wall_plaster(c, L, yw, R, yb - 8, cream, seed=52)
    plinth(c, L, R, yb - 8, yb)
    eave_shadow(c, L, R, yw, 4)
    for px in (L, R - 6, cx - 38, cx + 32): beam(c, px, yw, px + 6, yb - 8, tim)
    beam(c, L, yw, R, yw + 6, tim)
    goods_shelf(c, L + 14, yw + 36, cx - 46, yb - 16, 1)
    goods_shelf(c, cx + 46, yw + 36, R - 14, yb - 16, 2)
    for (a, b) in ((L + 12, cx - 44), (cx + 44, R - 12)):
        beam(c, a, yw + 34, b, yw + 36, MAT["teal"], grp="wframe")
        beam(c, a, yb - 16, b, yb - 13, MAT["teal"], grp="wframe")
        beam(c, a, yw + 34, a + 2, yb - 13, MAT["teal"], grp="wframe")
        beam(c, b - 2, yw + 34, b, yb - 13, MAT["teal"], grp="wframe")
        mid = (a + b) // 2
        beam(c, mid - 1, yw + 34, mid + 1, yb - 13, MAT["teal"], grp="wframe")
    # glass doors
    dx0 = cx - 26
    beam(c, dx0, yb - 70, dx0 + 52, yb - 8, MAT["teal"], grp="dframe")
    for k in range(2):
        x0 = dx0 + 3 + k * 24
        for y in range(yb - 66, yb - 10):
            for x in range(x0, x0 + 22):
                d = (x - x0) + (y - yb)
                t = 2 if (d % 19) not in (0, 1, 2) else 0
                if y > yb - 16: t = 3
                c.put(x, y, MAT["glass"][t], MAT["glass"], "doorglass")
        c.vline(x0 + (19 if k == 0 else 2), yb - 44, yb - 36, MAT["gold"][1])
    # hanging OPEN plaque
    beam(c, cx - 12, yb - 62, cx + 12, yb - 54, MAT["parchment"], grp="open")
    text(c, cx - text_width("OPEN", FONT3) // 2, yb - 60, "OPEN", (40, 120, 100, 255), font=FONT3)
    awning(c, L + 6, R - 6, yw + 12, 14, MAT["cloth_teal"], MAT["cream"])
    # roof sign
    sw_, sh_ = 186, 24
    sign_board(c, cx - sw_ // 2, yw - 46, sw_, sh_, "SUPERMARKET", board=hexramp("3a8a80 2a6e68 205654 163e3e 08201f"), trim=MAT["gold"], txt=MAT["gold"][0], shadow=(8, 32, 31, 255))
    for px in (cx - sw_ // 2 + 18, cx + sw_ // 2 - 30):
        c.vline(px, yw - 22, yw - 4, MAT["iron"][2], MAT["iron"]); c.vline(px + 12, yw - 22, yw - 4, MAT["iron"][2], MAT["iron"])
    # apple and wheat icons on the sign corners
    c.fill(ellipse(cx - sw_ // 2 + 9, yw - 34, 4, 4), MAT["cloth_red"], grp="apple"); c.put(cx - sw_ // 2 + 9, yw - 39, MAT["leaf"][1], MAT["leaf"])
    crystal(c, cx + sw_ // 2 - 9, yw - 29, 12, 5)
    # potted shrubs beside the door
    for px in (cx - 40, cx + 30):
        beam(c, px, yb - 12, px + 10, yb - 2, MAT["terra"], grp="pot")
        c.fill(ellipse(px + 5, yb - 16, 6, 6), MAT["leaf"], grp="shrub")
    c.inner_edges(); c.outline()
    meta = dict(anchor=(cx, yb), solid=[(-160, -96, 320, 96)], door=(-26, 0, 52, 22), lights=[], name="Supermarket")
    return c, meta

def smithy():
    W, H = 320, 232
    c = Canvas(W, H)
    L, R = 16, W - 16
    yb = H - 8
    stone = MAT["bluestone"]; slate = MAT["slate"]; tim = MAT["timber"]
    mainR = L + 176
    yw = yb - 102
    # chimney behind the roof
    chimney(c, L + 26, yw - 104, 18, 60, MAT["brick"])
    roof(c, L - 6, yw - 62, mainR + 4, yw - 6, slate, inset=18, row=5, shingle=6, seed=61, fascia=MAT["timber"])
    wall_stone(c, L, yw, mainR, yb - 8, stone, bh=7, bw=(9, 15), seed=62)
    plinth(c, L, mainR, yb - 8, yb, MAT["stone"])
    eave_shadow(c, L, mainR, yw, 4)
    door(c, L + 70, yb - 60, 34, 60, MAT["wood"], frame=MAT["timber"], arch=True, studs=True)
    for k in (0, 1):
        c.hline(L + 72, L + 102, yb - 46 + k * 26, MAT["iron"][2], MAT["iron"])
    window(c, L + 20, yw + 30, 30, 30, MAT["timber"], warm=True, box=None)
    window(c, L + 124, yw + 30, 30, 30, MAT["timber"], warm=True)
    # forge lean-to
    ly = yb - 82
    for y in range(ly - 30, ly - 4):
        f = (y - (ly - 30)) / 26
        for x in range(mainR - 4, R + 4):
            k = (y - ly) % 5
            t = 1 if k else 3
            if x > R: t = 2
            c.put(x, y, slate[t if f > 0.1 else 0], slate, "leanroof")
    c.hline(mainR - 4, R + 4, ly - 4, MAT["timber"][2]); c.hline(mainR - 4, R + 4, ly - 3, MAT["timber"][3])
    inner = hexramp("6a4a3c 4e362c 3a2820 2a1c18 120c0a")
    for y in range(ly - 2, yb - 4):
        for x in range(mainR, R):
            t = 3 if y < ly + 8 else 2
            c.put(x, y, inner[t], inner, "forgein")
    # tool rack on the back wall
    iron = MAT["iron"]; wood = MAT["wood"]
    beam(c, mainR + 8, ly + 6, R - 8, ly + 9, wood, grp="rack")
    for i, x in enumerate(range(mainR + 14, R - 12, 14)):
        kind = ("pick", "rake", "rod", "saw", "pick", "hammer")[i % 6]
        c.vline(x, ly + 9, ly + 30, wood[1], wood)
        if kind in ("pick", "hammer"):
            c.hline(x - 4, x + 5, ly + 11, iron[0], iron); c.hline(x - 3, x + 4, ly + 12, iron[2], iron)
        elif kind == "rake":
            c.hline(x - 3, x + 4, ly + 30, iron[1], iron)
            for t in (-3, -1, 1, 3): c.put(x + t, ly + 31, iron[2], iron)
        elif kind == "saw":
            c.fill(rect(x - 1, ly + 14, x + 4, ly + 28), iron, grp="saw")
        else:
            c.line(x, ly + 10, x + 4, ly + 28, wood[0], wood)
    # forge with glowing coals and an anvil
    fx = mainR + 12
    wall_stone(c, fx, yb - 34, fx + 34, yb - 4, MAT["brick"], bh=5, bw=(6, 9), seed=63, grp="forge")
    for y in range(yb - 30, yb - 20):
        for x in range(fx + 6, fx + 28):
            hot = hexramp("fff4b0 ffc040 f07020 b03818 501008")
            t = 0 if (x * 7 + y * 3) % 5 == 0 else (1 if y < yb - 25 else 2)
            c.put(x, y, hot[t], hot, "coals")
    anv = MAT["iron"]
    c.fill(poly([(R - 52, yb - 22), (R - 22, yb - 22), (R - 26, yb - 16), (R - 48, yb - 16)]), anv, grp="anvil")
    c.fill(rect(R - 42, yb - 16, R - 32, yb - 8), anv, grp="anvilb")
    beam(c, R - 46, yb - 8, R - 28, yb - 4, MAT["wood"], grp="stump")
    for px in (mainR, R - 6):
        beam(c, px, ly - 4, px + 6, yb - 2, tim)
    beam(c, mainR - 2, ly - 6, R + 2, ly, tim)
    # hanging sign
    c.hline(mainR - 46, mainR + 2, yw + 8, MAT["iron"][1], MAT["iron"])
    c.vline(mainR - 40, yw + 8, yw + 14, MAT["iron"][2]); c.vline(mainR - 8, yw + 8, yw + 14, MAT["iron"][2])
    sign_board(c, mainR - 50, yw + 14, 50, 30, "TOOLS", board=MAT["wood"], trim=MAT["iron"], txt=(255, 236, 190, 255), ty=5)
    c.fill(poly([(mainR - 36, yw + 32), (mainR - 14, yw + 32), (mainR - 18, yw + 36), (mainR - 32, yw + 36)]), MAT["iron"], grp="signanvil")
    c.fill(rect(mainR - 28, yw + 36, mainR - 22, yw + 40), MAT["iron"], grp="signanvil")
    c.inner_edges(); c.outline()
    meta = dict(anchor=(W // 2, yb), solid=[(-144, -94, 288, 94)], door=(L + 66 - W // 2, 0, 42, 22),
                lights=[(fx + 17 - W // 2, yb - 26 - yb, 70, "forge"), (L + 35 - W // 2, yw - 104 - yb, 0, "smoke")], name="Tool Shop")
    return c, meta

def house(style, seed=0):
    """style: timber (terracotta roof), stone (teal roof), plank (emerald roof with porch)."""
    W = 232 if style != "stone" else 200
    H = 196
    c = Canvas(W, H)
    L, R = 12, W - 12
    cx = W // 2
    yb = H - 8
    yw = yb - 82
    flowers = [MAT["blossom"][1], MAT["gold"][0], (255, 255, 255, 255), MAT["cloth_red"][1]]
    if style == "timber":
        chimney(c, R - 52, yw - 92, 14, 52, MAT["brick"])
        roof(c, L - 6, yw - 64, R + 6, yw - 6, MAT["terra"], inset=16, row=6, shingle=7, seed=seed + 71, fascia=MAT["timber"])
        # front gable with a round window
        g0 = cx - 34
        gable = poly([(g0, yw - 6), (cx, yw - 46), (g0 + 68, yw - 6)])
        c.fill(gable, MAT["cream"], grp="gable")
        speckle(c, g0, yw - 46, g0 + 68, yw - 6, MAT["cream"], seed)
        for side in (-1, 1):
            c.fill(capsule((cx, yw - 50), (cx + side * 40, yw - 4), 2.4, 2.4), MAT["terra"], grp="gableroof")
        c.fill(ellipse(cx, yw - 22, 7, 7), MAT["timber"], grp="oculus")
        c.fill(ellipse(cx, yw - 22, 5, 5), MAT["glass"], grp="oculusg")
        wall_plaster(c, L, yw, R, yb - 8, MAT["cream"], seed=seed + 72)
        eave_shadow(c, L, R, yw, 4)
        for px in (L, R - 5, cx - 30, cx + 25): beam(c, px, yw, px + 5, yb - 8, MAT["timber"])
        beam(c, L, yw + 36, R, yw + 40, MAT["timber"])
        brace(c, (L + 5, yw + 36), (L + 24, yw + 4), MAT["timber"]); brace(c, (R - 5, yw + 36), (R - 24, yw + 4), MAT["timber"])
        window(c, L + 26, yw + 46, 22, 20, MAT["timber"], shutters=MAT["cloth_teal"], box=flowers)
        window(c, R - 48, yw + 46, 22, 20, MAT["timber"], shutters=MAT["cloth_teal"], box=flowers)
        door(c, cx - 14, yb - 50, 28, 42, MAT["cloth_red"], frame=MAT["timber"])
        c.fill(poly([(cx - 20, yb - 52), (cx + 20, yb - 52), (cx + 16, yb - 58), (cx - 16, yb - 58)]), MAT["terra"], grp="hood")
        plinth(c, L, R, yb - 8, yb)
        lights = [lantern_wall(c, cx + 20, yb - 44)]
        door_x = cx - 14
    elif style == "stone":
        roof(c, L - 6, yw - 60, R + 6, yw - 6, MAT["teal"], inset=22, row=6, shingle=8, seed=seed + 81, fascia=MAT["white"])
        chimney(c, L + 24, yw - 84, 12, 40, MAT["stone"])
        wall_stone(c, L, yw, R, yb - 8, MAT["stone"], bh=7, bw=(8, 14), seed=seed + 82)
        eave_shadow(c, L, R, yw, 4)
        door(c, cx - 15, yb - 52, 30, 44, MAT["wood"], frame=MAT["white"], arch=True)
        window(c, L + 18, yw + 32, 22, 24, MAT["white"], arch=True, box=flowers)
        window(c, R - 40, yw + 32, 22, 24, MAT["white"], arch=True, box=flowers)
        # ivy creeping up the left corner
        r = rng(seed + 83)
        for k in range(160):
            y = yb - 8 - int(abs(r.gauss(0, 1)) * 30)
            x = L + int(abs(r.gauss(0, 1)) * 10)
            c.put(x, y, MAT["leaf"][r.randint(1, 3)], MAT["leaf"])
        plinth(c, L, R, yb - 8, yb)
        lights = [lantern_wall(c, cx + 20, yb - 46)]
        door_x = cx - 15
    else:
        roof(c, L - 6, yw - 60, R + 6, yw - 6, MAT["emerald"], inset=14, row=6, shingle=7, seed=seed + 91, fascia=MAT["wood"])
        chimney(c, L + 30, yw - 84, 14, 40, MAT["brick"])
        wall_planks(c, L, yw, R, yb - 8, MAT["plank"], seed=seed + 92)
        eave_shadow(c, L, R, yw, 4)
        window(c, L + 18, yw + 22, 24, 22, MAT["white"], box=flowers)
        window(c, R - 42, yw + 22, 24, 22, MAT["white"], box=flowers)
        door(c, cx - 14, yb - 48, 28, 40, MAT["cloth_teal"], frame=MAT["white"])
        # porch: roof strip, posts and a railing
        for x in range(L + 4, R - 4):
            for y in range(yw + 50, yw + 56):
                t = 0 if y == yw + 50 else (1 if y < yw + 54 else 3)
                c.put(x, y, MAT["emerald"][t], MAT["emerald"], "porchroof")
        for px in (L + 8, cx - 30, cx + 26, R - 12):
            beam(c, px, yw + 56, px + 4, yb - 4, MAT["white"])
        for (a, b) in ((L + 8, cx - 26), (cx + 30, R - 8)):
            beam(c, a, yb - 18, b, yb - 15, MAT["white"])
            for x in range(a + 3, b - 2, 5): c.vline(x, yb - 15, yb - 6, MAT["white"][2], MAT["white"])
        wall_planks(c, L + 2, yb - 6, R - 2, yb, MAT["wood"], ph=3, seed=seed + 93, grp="deck")
        lights = [lantern_wall(c, cx + 20, yw + 62)]
        door_x = cx - 14
    c.inner_edges(); c.outline()
    meta = dict(anchor=(cx, yb), solid=[(L - cx, -78, R - L, 78)], door=(door_x - cx - 2, 0, 32, 20),
                lights=[(x - cx, y - yb, 46, "warm") for x, y in lights], name="House")
    return c, meta
