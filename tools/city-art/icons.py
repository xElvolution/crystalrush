#!/usr/bin/env python3
"""24px pixel icons for the city HUD: pickaxe, rod, rake, gold bar, crystal, scroll."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pix import *
from townhall import crystal
OUT = os.path.join(HERE, "..", "..", "apps", "web", "public", "city", "icons")
os.makedirs(OUT, exist_ok=True)
def save(c, name):
    c.outline(); im = c.image(); im.save(os.path.join(OUT, name + ".png"))
wd = MAT["wood"]; ir = MAT["iron"]; g = MAT["gold"]
c = Canvas(24, 24)
c.fill(capsule((6, 20), (16, 7), 1.3, 1.3), wd, grp="h")
c.fill(poly([(5, 6), (11, 2), (17, 2), (22, 7), (20, 8), (15, 5), (11, 6), (7, 8)]), ir, grp="head")
c.put(16, 3, ir[0]); c.put(12, 3, ir[0]); c.inner_edges(); save(c, "pickaxe")
c = Canvas(24, 24)
c.fill(capsule((4, 21), (19, 3), 1.2, 0.8), hexramp("f6e3a0 e2c070 bf9a4a 8d6c2c 4a3410"), grp="rod")
for y in (8, 13, 18): c.put(int(4 + (21 - y) * 15 / 18), y, MAT["cloth_teal"][2])
for y in range(4, 16): c.put(20, y, (230, 240, 250, 255))
c.fill(ellipse(20, 17, 2.2, 2.2), MAT["cloth_red"], grp="bob"); c.put(19, 16, (255, 255, 255, 255)); c.inner_edges(); save(c, "rod")
c = Canvas(24, 24)
c.fill(capsule((5, 21), (16, 6), 1.2, 1.2), wd, grp="h")
c.fill(rect(10, 3, 22, 5), ir, grp="bar")
for x in range(11, 23, 3): c.vline(x, 5, 9, ir[2], ir)
c.inner_edges(); save(c, "rake")
c = Canvas(24, 24)
c.fill(poly([(3, 15), (7, 8), (17, 8), (21, 15)]), g, grp="top")
c.fill(rect(3, 15, 21, 19), g, grp="front", tone=2)
c.hline(7, 17, 9, g[0]); c.put(6, 10, (255, 255, 230, 255)); c.inner_edges(); save(c, "goldbar")
c = Canvas(24, 24); crystal(c, 12, 22, 18, 9); save(c, "crystal")
c = Canvas(24, 24)
c.fill(rect(5, 4, 19, 21), MAT["parchment"], grp="p")
for y in range(7, 19, 3): c.hline(7, 17, y, MAT["parchment"][3])
c.fill(rect(4, 3, 20, 5), wd, grp="r1"); c.fill(rect(4, 20, 20, 22), wd, grp="r2"); c.inner_edges(); save(c, "scroll")
print("icons ok")
