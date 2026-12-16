#!/usr/bin/env python3
"""Bake every v3 scene into apps/web/public/city/v3."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tiles import Tiles
OUT = os.path.join(HERE, "..", "..", "..", "apps", "web", "public", "city", "v3")
def main(only=None):
    import city
    scenes = [city.build_city]
    try:
        import interiors; scenes += interiors.SCENES
    except ImportError: pass
    try:
        import outskirts; scenes += outskirts.SCENES
    except ImportError: pass
    tiles = Tiles()
    for fn in scenes:
        t = time.time(); s = fn()
        if only and s.id not in only: continue
        g = s.export(OUT, tiles)
        print(s.id, s.W, s.H, len(s.objs), "objs", round(time.time() - t, 1), "s")
if __name__ == "__main__":
    main(sys.argv[1:] or None)
