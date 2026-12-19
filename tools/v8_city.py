#!/usr/bin/env python3
"""CrystalRush v8 city: seven painted 1280x720 street screens that replace the old giant city map.
Run after tools/v7_scenes.py. Writes apps/web/public/city/v3/scenes/<id>.json and re-points every
scene exit that used to land on the old 3072x2304 city map. Collider rects are [x, y, w, h] in image px."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SC = os.path.join(ROOT, 'apps/web/public/city/v3/scenes')
G = '/city/v8/scenes/'
K = 1.15
FW, FH = 14 * K, 6 * K

def town(sid, name, img, spawn, coll, inter, npcs, music='town', zones=None):
    return {"id": sid, "width": 1280, "height": 720, "city": name, "spawn": spawn, "ground": G + img,
            "sprites": {}, "objects": [], "colliders": coll, "interact": inter, "lights": [], "smoke": [], "water": [],
            "zones": zones or [{"name": name, "x": 0, "y": 0, "w": 1280, "h": 720}], "npcs": npcs, "extraSprites": [],
            "view": 720, "charScale": K, "music": music, "bg": "#3a5a2a"}

def ex(i, prompt, x, y, w, h, to, at, face='down', title=None):
    d = {"id": i, "prompt": prompt, "x": x, "y": y, "w": w, "h": h, "kind": "travel", "to": to, "at": at, "face": face}
    if title: d["title"] = title
    return d
def door(i, prompt, x, y, w, h, to, title, at=None, face='up', **kw):
    d = {"id": i, "prompt": prompt, "x": x, "y": y, "w": w, "h": h, "kind": "door", "to": to, "title": title}
    if at: d["at"] = at; d["face"] = face
    d.update(kw); return d
def deed(house, title, to, cx, y):
    return {"id": "deed_" + house, "prompt": "Check the deed: " + title, "x": cx - 34, "y": y, "w": 68, "h": 40, "kind": "deed", "house": house, "title": title, "to": to}
def npc(name, sheet, route, face='down', idle=3, nid=None):
    d = {"name": name, "sheet": sheet, "route": route, "idle": idle, "face": face}
    if nid: d["id"] = nid
    return d
def lamp(x, y): return [x - 9, y - 22, 18, 24]

# ------------------------------------------------------------------ 1. Town Hall Plaza (keeps id "city")
plaza = town("city", "Town Hall Plaza", "city_plaza_v8r2.webp", [640, 585], [
    [266, 0, 742, 300], [266, 300, 218, 52], [796, 300, 212, 52],       # town hall facade + hedges either side of the steps
    [0, 0, 266, 180], [1008, 0, 272, 180], [234, 180, 32, 120], [1008, 180, 38, 120],   # corner trees above the side roads
    [0, 180, 70, 410], [1210, 180, 70, 410],                             # grass verges outside the side roads
    [234, 352, 64, 248], [982, 352, 64, 248],                            # tree columns between the side roads and the plaza
    [496, 383, 288, 158],                                                # fountain and its flower beds
    [356, 403, 66, 40], [856, 403, 66, 40], [352, 488, 66, 40], [852, 488, 66, 40],   # round planters
    [446, 380, 50, 24], [782, 380, 50, 24],                              # benches
    lamp(309, 474), lamp(1093 - 140, 474), lamp(486, 578), lamp(786, 578), lamp(193, 584), lamp(1076, 584),
    [0, 686, 1280, 34],                                                  # verge and trees below the bottom sidewalk
], [
    door("door_townhall", "Enter the Town Hall", 590, 300, 100, 60, "townhall", "Town Hall"),
    {"id": "talk_board", "prompt": "Talk to Zara", "x": 520, "y": 548, "w": 80, "h": 50, "kind": "talk", "npc": "zara", "title": "Task Board"},
    {"id": "board_community_city", "prompt": "Read the Deepvein Union board", "x": 664, "y": 540, "w": 56, "h": 40, "kind": "talk", "npc": "community", "title": "Deepvein Union"},
    ex("exit_plaza_w", "Walk to Market Street", 0, 600, 30, 80, "market_row", [1220, 545], 'left', "Market Street"),
    ex("exit_plaza_e", "Walk to Lantern Row", 1250, 600, 30, 80, "residential", [60, 560], 'right', "Lantern Row"),
], [
    npc("Zara", "npc_5", [[560, 574]], 'down', 4, "zara"),
    npc("Femi", "npc_2", [[380, 580], [900, 580]]), npc("Oma", "npc_3", [[900, 640], [340, 640]]),
    npc("Ada", "npc_6", [[640, 372], [420, 460]], idle=4), npc("Sol", "npc_4", [[140, 420], [140, 620], [140, 260]]),
])

# ------------------------------------------------------------------ 2. Market Street (Supermarket + Tool Shop)
market = town("market_row", "Market Street", "city_market_row_v8r2.webp", [640, 545], [
    [0, 0, 227, 414], [273, 0, 735, 414], [1070, 0, 210, 414],            # buildings, yards, fenced garden; only the two shop paths open
    [86, 0, 320, 285],                                                     # supermarket body (door at 250,297)
    [178, 412, 18, 26], [306, 412, 18, 26], [919, 412, 18, 26], [1130, 412, 18, 26],   # lamp posts on the top sidewalk
    [148, 664, 18, 30], [1000, 664, 18, 30], [0, 668, 1280, 52],           # bottom lamps and verge
], [
    door("door_market", "Enter the Supermarket", 215, 285, 70, 50, "market", "Supermarket"),
    door("door_tools", "Enter the Tool Shop", 1004, 285, 70, 50, "toolshop", "Tool Shop"),
    ex("exit_market_w", "Walk to Hollow Park", 0, 455, 30, 175, "park", [1220, 620], 'left', "Hollow Park"),
    ex("exit_market_e", "Walk to Town Hall Plaza", 1250, 455, 30, 175, "city", [60, 636], 'right', "Town Hall Plaza"),
], [
    npc("Kofi", "npc_2", [[420, 440], [820, 440]]), npc("Pip", "npc_5", [[900, 650], [360, 650]]),
])
# the shop paths themselves (227..273 and 1008..1070) stay open between y 285 and 414
market["colliders"] = [[0, 0, 227, 414], [273, 0, 735, 414], [1070, 0, 210, 414],
    [227, 0, 46, 286], [1008, 0, 62, 290],
    [178, 412, 18, 26], [306, 412, 18, 26], [919, 412, 18, 26], [1130, 412, 18, 26],
    [0, 670, 1280, 50]]

# ------------------------------------------------------------------ 3. Lantern Row (cottage, manor, villa)
resid = town("residential", "Lantern Row", "city_residential_v8r2.webp", [640, 560], [
    [0, 0, 231, 430], [278, 0, 339, 430], [664, 0, 359, 430], [1070, 0, 210, 430],
    [231, 0, 47, 305], [617, 0, 47, 300], [1023, 0, 47, 297],
    [175, 428, 18, 26], [303, 428, 18, 26], [921, 428, 18, 26], [1135, 428, 18, 26],
    [0, 676, 1280, 44],
], [
    deed("lantern2", "Lantern Cottage", "cottage", 254, 300),
    deed("lantern3", "Lantern Lodge", "manor", 640, 294),
    deed("lantern5", "Willow Townhouse", "villa", 1046, 292),
    ex("exit_res_w", "Walk to Town Hall Plaza", 0, 470, 30, 175, "city", [1220, 636], 'left', "Town Hall Plaza"),
    ex("exit_res_e", "Walk to the Crossroads", 1250, 470, 30, 175, "crossroads", [60, 363], 'right', "Hollow Crossroads"),
], [npc("Lumi", "npc_3", [[300, 560], [980, 560]])])

# ------------------------------------------------------------------ 4. Hollow Crossroads (eight homes, roads to the mine and the exchange)
cross = town("crossroads", "Hollow Crossroads", "city_crossroads_v8r2.webp", [636, 363], [
    [0, 0, 539, 215], [734, 0, 546, 215],                                  # north houses (doors face the street)
    [0, 437, 539, 178], [734, 437, 546, 178],                              # south houses (doors face the bottom lane)
    [400, 248, 54, 30], [478, 240, 50, 36], [752, 240, 50, 36], [826, 248, 54, 30], [985, 248, 54, 30],   # benches and planters
    [478, 446, 50, 36], [752, 446, 50, 36],
    [530, 268, 18, 22], [728, 268, 18, 22], [522, 372, 18, 22], [522, 456, 18, 22], [733, 372, 18, 22], [733, 456, 18, 22],
    [210, 676, 70, 44], [380, 676, 70, 44], [0, 690, 90, 30], [780, 676, 70, 44], [1000, 676, 70, 44], [1180, 676, 100, 44],
], [
    door("door_home", "Go home", 122, 205, 68, 40, "home", "Your House", house="starter"),
    deed("lantern4", "Brickwell House", "cottage", 334, 200),
    deed("north1", "Ridge Manor", "manor", 919, 205),
    deed("lantern6", "Lantern End Cottage", "cottage", 1078, 210),
    deed("orchard1", "Orchard Villa", "villa", 148, 600),
    deed("orchard2", "Orchard Cottage", "cottage", 356, 596),
    deed("exchange1", "Exchange House", "manor", 938, 600),
    deed("park1", "Parkside Cottage", "cottage", 1125, 600),
    ex("exit_cross_w", "Walk to Lantern Row", 0, 315, 30, 95, "residential", [1220, 560], 'left', "Lantern Row"),
    ex("exit_cross_e", "Walk to the Crystal Arena", 1250, 315, 30, 95, "arena_ext", [60, 570], 'right', "Crystal Arena"),
    ex("exit_mine", "Walk up to the Mine Gate", 568, 0, 136, 30, "minegate", [350, 640], 'up', "Crystal Mine"),
    ex("exit_cross_s", "Walk to the Crystal Exchange", 568, 690, 136, 30, "exchange_ext", [640, 636], 'down', "Crystal Exchange"),
], [npc("Nia", "npc_6", [[620, 120], [620, 600]]),
    npc("Tobi", "npc_2", [[200, 262], [380, 262]])])
cross["interact"][0]["x"], cross["interact"][0]["y"] = 122, 205

# ------------------------------------------------------------------ 5. Hollow Park (cart station, gazebo, pond)
park = town("park", "Hollow Park", "city_park_v8r2.webp", [640, 620], [
    [0, 47, 110, 190], [194, 94, 94, 112], [281, 0, 282, 150], [453, 250, 62, 100], [610, 0, 120, 90],
    [875, 0, 125, 100], [1000, 0, 280, 230], [1140, 273, 140, 190],
    [86, 245, 242, 70],                                                   # fence and bench left of the path
    [70, 340, 275, 105],                                                  # cart shelter
    [730, 120, 210, 255],                                                 # gazebo
    [600, 270, 175, 140], [870, 240, 105, 180],                           # flower beds around the gazebo
    [508, 391, 94, 62],                                                   # pond
    [445, 456, 320, 82], [883, 440, 280, 98], [1137, 497, 143, 42],       # hedges and fence along the road
    [625, 125, 70, 70], [966, 140, 70, 65],                               # benches
    [153, 130, 18, 26], [375, 320, 18, 26], [14, 500, 18, 26], [1158, 520, 18, 26], [598, 668, 18, 26],
    [0, 696, 1280, 24],
], [
    {"id": "cart_park", "prompt": "Ride the cart", "x": 120, "y": 440, "w": 200, "h": 60, "kind": "cart", "npc": "otto"},
    ex("exit_park_e", "Walk to Market Street", 1250, 560, 30, 115, "market_row", [60, 545], 'right', "Market Street"),
    ex("exit_park_w", "Walk to Crystal Lake", 0, 560, 30, 115, "dock", [1180, 620], 'left', "Crystal Lake"),
    ex("exit_park_n", "Walk up to the Mine Gate", 112, 0, 76, 30, "minegate", [350, 640], 'up', "Crystal Mine"),
    ex("exit_park_n2", "Walk up to the Mine Gate", 734, 0, 64, 30, "minegate", [350, 640], 'up', "Crystal Mine"),
], [
    npc("Otto", "npc_4", [[300, 480]], 'down', 4, "otto"),
    npc("Strolling Mae", "npc_5", [[400, 620], [1000, 620], [1060, 380], [800, 420]]),
    npc("Kid Bisi", "npc_2", [[480, 400], [380, 230]]), npc("Kid Tunde", "npc_3", [[1040, 260], [800, 70]]),
])

# ------------------------------------------------------------------ 6. Crystal Arena forecourt
arena = town("arena_ext", "Crystal Arena", "city_arena_ext_v8r2.webp", [640, 570], [
    [0, 0, 1280, 300], [0, 300, 516, 50], [750, 300, 530, 50],
    [0, 250, 312, 220], [963, 250, 317, 220],
    [312, 190, 65, 230], [898, 190, 65, 230],
    [437, 368, 62, 100], [773, 368, 60, 100], [375, 410, 48, 60], [843, 410, 50, 60],
    [470, 622, 22, 40], [780, 622, 22, 40], [0, 664, 531, 56], [734, 664, 546, 56],
], [
    door("door_arena", "Enter the Crystal Arena", 570, 290, 140, 60, "arena", "Crystal Arena", at=[640, 636]),
    ex("exit_arena_w", "Walk to the Crossroads", 0, 495, 30, 150, "crossroads", [1220, 363], 'left', "Hollow Crossroads"),
    ex("exit_arena_e", "Walk to Sunfield Farm", 1250, 495, 30, 150, "farm", [80, 345], 'right', "Sunfield Farm"),
    ex("exit_arena_s", "Walk to the Crossroads", 540, 690, 190, 30, "crossroads", [1220, 363], 'left', "Hollow Crossroads"),
], [npc("Fan Kio", "npc_2", [[560, 420], [720, 420], [640, 560]]), npc("Rue", "npc_5", [[200, 560], [1080, 560]])])

# ------------------------------------------------------------------ 7. Crystal Exchange forecourt
exch = town("exchange_ext", "Crystal Exchange", "city_exchange_ext_v8r2.webp", [640, 636], [
    [266, 0, 748, 345], [266, 345, 226, 46], [789, 345, 225, 46],
    [0, 0, 266, 170], [1014, 0, 266, 170], [234, 170, 32, 175], [1014, 170, 32, 175],
    [0, 170, 66, 420], [1214, 170, 66, 420], [234, 345, 64, 255], [982, 345, 64, 255],
    [355, 405, 50, 45], [875, 405, 50, 45], [450, 410, 45, 30], [785, 410, 45, 30],
    [320, 476, 125, 62], [515, 445, 98, 93], [664, 445, 102, 93], [820, 476, 133, 62],
    lamp(309, 474), lamp(956, 474), lamp(521, 466), lamp(750, 466), lamp(480, 578), lamp(792, 578), lamp(188, 584), lamp(1075, 584),
    [0, 686, 1280, 34],
], [
    door("door_exchange", "Enter the Crystal Exchange", 590, 345, 100, 50, "exchange", "Crystal Exchange", at=[640, 636]),
    {"id": "talk_exchange_ines", "prompt": "Talk to Ines", "x": 600, "y": 560, "w": 90, "h": 50, "kind": "talk", "npc": "ines", "title": "Crystal Exchange"},
    ex("exit_exch_w", "Walk to the Crossroads", 0, 600, 30, 80, "crossroads", [636, 680], 'up', "Hollow Crossroads"),
    ex("exit_exch_e", "Walk to the Crossroads", 1250, 600, 30, 80, "crossroads", [636, 680], 'up', "Hollow Crossroads"),
], [npc("Ines", "npc_3", [[640, 572]], 'down', 4, "ines")])

SCENES = [plaza, market, resid, cross, park, arena, exch]

# ------------------------------------------------------------------ tight colliders for the painted outer areas (phone test: players wandered onto rocks, cliffs and tracks)
OUTER = {
    "minegate": {"spawn": [350, 640], "colliders": [
        [0, 0, 330, 290],                                   # Miners Guild hall
        [86, 318, 48, 52], [273, 282, 40, 55], [336, 210, 120, 95], [367, 290, 40, 55], [414, 272, 86, 88], [470, 305, 70, 75],
        [23, 372, 70, 64], [78, 405, 47, 55], [0, 430, 70, 72],
        [115, 515, 70, 75], [203, 555, 86, 85], [0, 580, 95, 140], [94, 515, 30, 40],
        [328, 0, 110, 140], [470, 192, 45, 38], [596, 160, 50, 36], [530, 0, 100, 78], [500, 232, 90, 70], [398, 187, 34, 26],
        [640, 0, 212, 227], [852, 0, 40, 195], [1025, 0, 40, 195], [892, 0, 133, 80],   # cliff and the mine frame
        [1062, 0, 218, 262], [1095, 262, 185, 458], [1023, 289, 60, 80], [953, 360, 95, 110],
        [633, 286, 100, 92], [735, 227, 82, 86], [586, 256, 56, 50],                     # upper minecart and track
        [668, 484, 215, 88],                                                            # lower minecart and track
        [470, 578, 70, 142], [600, 540, 90, 150], [690, 580, 75, 95], [750, 600, 100, 120],
        [905, 485, 100, 155], [1000, 485, 95, 110], [845, 625, 250, 95], [0, 700, 230, 20], [470, 700, 810, 20],
        [0, 515, 60, 65], [540, 578, 62, 60],
    ]},
    "farm": {"spawn": [80, 345], "add": [[148, 547, 122, 47], [460, 547, 70, 47], [0, 540, 95, 100], [430, 0, 62, 90], [789, 0, 171, 94], [1203, 600, 77, 45]],
             "fix": {"exit_farm_town": [0, 300, 30, 70]}},
    "dock": {"spawn": [1180, 620], "add": [[0, 0, 1280, 66], [0, 66, 30, 430], [555, 465, 330, 45], [1150, 330, 90, 150], [0, 640, 95, 80], [1093, 650, 95, 70]]},
}
def apply_outer():
    for sid, o in OUTER.items():
        pth = os.path.join(SC, sid + ".json"); d = json.load(open(pth))
        if "colliders" in o: d["colliders"] = o["colliders"]
        for c in o.get("add", []):
            if c not in d["colliders"]: d["colliders"].append(c)
        d["spawn"] = o["spawn"]
        for it in d["interact"]:
            if it["id"] in o.get("fix", {}): it["x"], it["y"], it["w"], it["h"] = o["fix"][it["id"]]
        json.dump(d, open(pth, "w"), separators=(",", ":"))


# ------------------------------------------------------------------ validation: every spawn, landing spot, NPC stop and door approach is walkable
def hits(s, x, y):
    k = s.get("charScale", K)
    fw, fh = 14 * k, 6 * k
    l, t, r, b = x - fw / 2, y - fh, x + fw / 2, y
    if l < 0 or r > s["width"] or t < 0 or b > s["height"]: return True
    return any(l < c[0] + c[2] and r > c[0] and t < c[1] + c[3] and b > c[1] for c in s["colliders"])

def check_bfs(s, targets):
    cell = 16
    gw = (s["width"] + cell - 1) // cell
    gh = (s["height"] + cell - 1) // cell
    grid = [1 if hits(s, i * cell + cell // 2, j * cell + cell // 2 + 3) else 0 for j in range(gh) for i in range(gw)]
    def nearest_free(px, py):
        ci, cj = int(px // cell), int(py // cell)
        for r in range(4):
            for dj in range(-r, r + 1):
                for di in range(-r, r + 1):
                    i, j = ci + di, cj + dj
                    if 0 <= i < gw and 0 <= j < gh and grid[j * gw + i] == 0:
                        return j * gw + i
        return -1
    start = nearest_free(*s["spawn"])
    if start < 0: return [("city", "bfs start blocked", s["spawn"])]
    from collections import deque
    seen = bytearray(gw * gh)
    seen[start] = 1
    q = deque([start])
    while q:
        cur = q.popleft()
        ci, cj = cur % gw, cur // gw
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ni, nj = ci + di, cj + dj
            if 0 <= ni < gw and 0 <= nj < gh:
                nk = nj * gw + ni
                if not grid[nk] and not seen[nk]:
                    seen[nk] = 1
                    q.append(nk)
    bad = []
    for label, pt in targets:
        idx = nearest_free(*pt)
        if idx < 0 or not seen[idx]:
            bad.append(("city", "bfs unreachable " + label, pt))
    return bad

def check(scenes):
    by = {s["id"]: s for s in scenes}
    bad = []
    for s in scenes:
        if hits(s, *s["spawn"]): bad.append((s["id"], "spawn", s["spawn"]))
        for n in s["npcs"]:
            for p in n["route"]:
                if hits(s, *p): bad.append((s["id"], "npc " + n["name"], p))
        for it in s["interact"]:
            cx, cy = it["x"] + it["w"] / 2, it["y"] + it["h"] + 4
            ok = any(not hits(s, it["x"] + it["w"] * fx, it["y"] + it["h"] * fy) for fx in (0.2, 0.5, 0.8) for fy in (0.3, 0.7, 1.0)) or not hits(s, cx, cy)
            if not ok: bad.append((s["id"], "unreachable " + it["id"], (cx, cy)))
            to = by.get(it.get("to")); at = it.get("at")
            if to and at and hits(to, *at): bad.append((s["id"], "lands blocked " + it["id"], at))
    city = by.get("city")
    if city and city["width"] == 5120 and city["height"] == 1440:
        fast_travel = [
            ("Hollow Park", (560, 620)), ("Market Street", (1920, 620)), ("Town Hall Plaza", (3200, 585)),
            ("Lantern Row", (4480, 620)), ("Willow Promenade", (640, 1345)), ("Crystal Exchange", (1920, 1345)),
            ("Hollow Crossroads", (3198, 1022)), ("Crystal Arena", (4480, 1345)),
        ]
        for label, pt in fast_travel:
            if hits(city, *pt): bad.append(("city", "fast_travel blocked " + label, pt))
        bad.extend(check_bfs(city, fast_travel))
    return bad

if __name__ == "__main__":
    # v9 connected city is built by tools/build_connected_city.mjs (5120x1440 unified `city.json`).
    # Pass --legacy-v8 only if explicitly regenerating legacy 1280x720 street screens.
    if '--legacy-v8' in sys.argv:
        for s in SCENES:
            json.dump(s, open(os.path.join(SC, s["id"] + ".json"), "w"), separators=(",", ":"))
        apply_outer()
        land = {"exit_farm_town": ("arena_ext", [1220, 570], 'left'), "exit_farm_town2": ("arena_ext", [1220, 570], 'left'),
                "exit_dock_town": ("park", [60, 620], 'right'), "exit_dock_town2": ("park", [60, 620], 'right'),
                "exit_minegate_town": ("crossroads", [636, 60], 'down'),
                "exit_market": ("market_row", [250, 345], 'down'), "exit_toolshop": ("market_row", [1039, 345], 'down'),
                "exit_townhall": ("city", [640, 380], 'down'), "exit_arena": ("arena_ext", [640, 380], 'down'),
                "exit_exchange": ("exchange_ext", [640, 420], 'down'), "exit_home": ("crossroads", [156, 262], 'down')}
        for f in sorted(os.listdir(SC)):
            if not f.endswith('.json'): continue
            p = os.path.join(SC, f); d = json.load(open(p)); ch = False
            for it in d["interact"]:
                if it["id"] in land:
                    it["to"], it["at"], it["face"] = land[it["id"]]; ch = True
            if ch: json.dump(d, open(p, "w"), separators=(",", ":"))
    allsc = [json.load(open(os.path.join(SC, f))) for f in sorted(os.listdir(SC)) if f.endswith('.json')]
    outdoor = [s for s in allsc if s["id"] in ('city', 'farm', 'dock', 'minegate')]
    bad = check(allsc) if '--all' in sys.argv else check(outdoor)
    for b in bad: print("BAD", b)
    print("ok" if not bad else f"{len(bad)} problems")
