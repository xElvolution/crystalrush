import json, os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "apps", "web", "public", "city")
d = json.load(open(os.path.join(OUT, "map.json")))
im = Image.open(os.path.join(OUT, "ground.png")).convert("RGBA")
cache = {}
for o in sorted(d["objects"], key=lambda o: o["sort"]):
    s = d["sprites"][o["s"]]
    if o["s"] not in cache: cache[o["s"]] = Image.open(os.path.join(OUT, "sprites", o["s"] + ".png"))
    im.alpha_composite(cache[o["s"]], (int(o["x"] - s["ax"]), int(o["y"] - s["ay"])))
im.save("/tmp/map_full.png")
im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save("/tmp/map_half.png")
if len(sys.argv) > 1:
    x, y, w, h = map(int, sys.argv[1:5]); im.crop((x, y, x + w, y + h)).save("/tmp/map_crop.png")
