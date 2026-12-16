#!/usr/bin/env python3
"""Render a baked scene with all its sprites to /tmp/<id>_full.png for review."""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "v3")
def render(sid):
    d = json.load(open(os.path.join(ROOT, "scenes", sid + ".json")))
    im = Image.open(os.path.join(ROOT, d["ground"])).convert("RGBA")
    cache = {}
    for o in sorted(d["objects"], key=lambda o: o["sort"]):
        s = d["sprites"][o["s"]]
        if o["s"] not in cache: cache[o["s"]] = Image.open(os.path.join(ROOT, "sprites", o["s"] + ".png")).convert("RGBA")
        im.alpha_composite(cache[o["s"]], (o["x"] - s["ax"], o["y"] - s["ay"]))
    im.save("/tmp/%s_full.png" % sid)
    return im
if __name__ == "__main__":
    for sid in sys.argv[1:]:
        im = render(sid); im.resize((im.width // 3, im.height // 3), Image.NEAREST).save("/tmp/%s_small.png" % sid)
