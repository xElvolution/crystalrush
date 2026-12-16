#!/usr/bin/env python3
"""Small pixel scenes behind each starter card on the onboarding screen: mine, dock and field.
Built from the same tiles and sprites as the game. Output: public/city/v3/ui/bd_<id>.png (192x128)."""
import os
from PIL import Image
from scene import Scene
from kit import *
from tiles import Tiles
import props as P, landmarks as L
import outskirts as O

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "v3", "ui")

def compose(s, tiles):
    im = s.render_ground(tiles)
    for name, x, y, col, shad in sorted(s.objs, key=lambda o: o[2]):
        sp = s.sprites[name]
        im.alpha_composite(sp.im, (x - sp.ax, y - sp.ay))
    return im

def mine():
    s = Scene("bd_mine", "", 6, 4)
    s.fill(0, 0, 6, 4, "v"); s.fill(0, 0, 6, 1, "V"); s.fill(4, 1, 6, 2, "V")
    s.fill(2, 1, 3, 4, "R")
    s.put("lantern_cave", O.lantern_cave(), 22, 50)
    s.put("crystal_cluster_violet", P.crystal_cluster("violet", False), 156, 92)
    s.put("ore_crystal", O.ore("crystal"), 140, 70)
    s.put("ore_copper", O.ore("copper"), 24, 120)
    s.put("ore_iron", O.ore("iron"), 176, 126)
    s.put("crystal_cluster_cyan", P.crystal_cluster("cyan", False), 112, 40)
    s.put("mine_cart", L.mine_cart("violet"), 80, 52)
    return s

def dock():
    s = Scene("bd_dock", "", 6, 4)
    s.fill(0, 0, 6, 4, "w"); s.fill(0, 2, 6, 4, "k")
    s.put("boat", O.boat(), 128, 46)
    s.put("lily", O.lily() if hasattr(O, "lily") else P.bush(), 30, 30)
    s.put("post_pier", O.post_pier() if hasattr(O, "post_pier") else P.lamp_big(), 12, 74)
    s.put("post_pier", O.post_pier() if hasattr(O, "post_pier") else P.lamp_big(), 180, 74)
    s.put("crate_fish", P.crate("blue") if "blue" in PAL else P.crate(), 170, 120)
    s.put("barrel", P.barrel(), 20, 122)
    return s

def farm():
    s = Scene("bd_farm", "", 6, 4)
    s.fill(0, 0, 6, 4, "g"); s.fill(0, 0, 6, 2, "f"); s.fill(0, 2, 6, 4, "d")
    s.put("scarecrow", O.scarecrow() if hasattr(O, "scarecrow") else P.bush(), 166, 62)
    s.put("hay", O.hay() if hasattr(O, "hay") else P.crate("leaf"), 24, 122)
    s.put("fence_wood", P.fence_wood() if hasattr(P, "fence_wood") else P.bush(), 96, 68)
    s.put("crate_leaf", P.crate("leaf"), 176, 124)
    return s

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    t = Tiles()
    for f in (mine, dock, farm):
        s = f(); im = compose(s, t).crop((0, 0, 192, 128)).convert("RGB")
        im.save(os.path.join(OUT, s.id + ".png"), optimize=True); print(s.id, im.size)
