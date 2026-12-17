"""Scene framework: tile grid -> ground image with baked shadows, object list, colliders, interactions."""
import json, os, hashlib
import numpy as np
from PIL import Image, ImageDraw
from kit import *

def h(*a):
    return int(hashlib.md5(repr(a).encode()).hexdigest()[:8], 16)

ROADLIKE = set("r")

class Scene:
    def __init__(self, sid, name, tw, th):
        self.id, self.name, self.tw, self.th = sid, name, tw, th
        self.W, self.H = tw * T, th * T
        self.g = np.full((th, tw), "g", dtype="<U1")
        self.objs = []          # (sprite name, x, y)
        self.sprites = {}       # name -> S
        self.colliders = []
        self.interact = []
        self.lights = []
        self.smoke = []
        self.water = []
        self.zones = []
        self.npcs = []
        self.marks = []         # extra ground paint callbacks fn(draw_img)
        self.spawn = (self.W // 2, self.H // 2)
        self.extra = {}
        self.ground_fn = {}
        self.meta = {}
        self.extra_sprites = []
        self.anim = {}          # object index -> dict(fr=frames, fps=..) for looping sprite animations
    # ---------------------------------------------------------------- grid
    def fill(self, x0, y0, x1, y1, t):
        self.g[max(0, y0):min(self.th, y1), max(0, x0):min(self.tw, x1)] = t
    def at(self, x, y):
        if 0 <= x < self.tw and 0 <= y < self.th: return self.g[y, x]
        return None
    # ---------------------------------------------------------------- objects
    def put(self, name, spr, x, y, collide=True, shadow=True, oid=None, sort=None):
        self.sprites[name] = spr
        self.objs.append((name, int(x), int(y), collide, shadow))
        if oid is not None or sort is not None:
            self.meta[len(self.objs) - 1] = (oid, sort)
    def put_anim(self, name, frames, x, y, fps=8, collide=True, shadow=True, sort=None):
        """a looping animated object: frames is a list of S; sprites are name_0..name_n-1"""
        for k, f in enumerate(frames): self.sprite("%s_%d" % (name, k), f)
        self.put(name, frames[0], x, y, collide, shadow, sort=sort)
        self.anim[len(self.objs) - 1] = dict(fr=len(frames), fps=fps)
    def sprite(self, name, spr):
        """register a sprite that only appears at runtime (state swaps)"""
        self.sprites[name] = spr; self.extra_sprites.append(name)
    def door(self, iid, prompt, x, y, w=28, h=18, **kw):
        d = dict(id=iid, prompt=prompt, x=int(x - w // 2), y=int(y), w=w, h=h); d.update(kw); self.interact.append(d)
    # ---------------------------------------------------------------- render
    def render_ground(self, tiles):
        im = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 255))
        for ty in range(self.th):
            for tx in range(self.tw):
                t = self.g[ty, tx]
                nb = tuple(self.at(tx + dx, ty + dy) for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0), (-1, -1), (1, -1), (1, 1), (-1, 1)))
                tile = tiles.tile(t, nb, tx, ty)
                im.paste(tile, (tx * T, ty * T))
        for fn in self.marks: fn(im)
        # shadows: union of flat ovals, applied once so overlaps never double darken
        sh = Image.new("L", (self.W, self.H), 0)
        d = ImageDraw.Draw(sh)
        for name, x, y, col, shad in self.objs:
            s = self.sprites[name]
            if not shad or not s.sh: continue
            if s.sh[0] == "rect":
                _, dx, dy, w, hh = s.sh
                x0, y0 = x + dx, y + dy
                d.rounded_rectangle([x0, y0, x0 + w, y0 + hh], radius=min(10, hh // 2), fill=255)
            elif s.sh[0] == "ellipse":
                _, dx, dy, rx, ry = s.sh
                d.ellipse([x + dx - rx, y + dy - ry, x + dx + rx, y + dy + ry], fill=255)
            else:
                dx, dy, rx, ry = s.sh
                d.ellipse([x + dx - rx + 2, y + dy - ry, x + dx + rx + 2, y + dy + ry], fill=255)
        a = np.array(im).astype(np.int32)
        m = (np.array(sh) > 0)
        al = SHADOW[3] / 255.0
        for i in range(3):
            ch = a[:, :, i]
            ch[m] = (ch[m] * (1 - al) + SHADOW[i] * al).astype(np.int32)
        return Image.fromarray(a.astype(np.uint8))
    def export(self, root, tiles):
        os.makedirs(os.path.join(root, "sprites"), exist_ok=True)
        os.makedirs(os.path.join(root, "scenes"), exist_ok=True)
        info = {}
        for name, s in self.sprites.items():
            s.im.save(os.path.join(root, "sprites", name + ".png"), optimize=True)
            info[name] = dict(w=s.im.width, h=s.im.height, ax=s.ax, ay=s.ay)
        objects = []
        cols = list(self.colliders)
        for i, (name, x, y, col, shad) in enumerate(self.objs):
            oid, srt = self.meta.get(i, (None, None))
            o = dict(s=name, x=x, y=y, sort=y if srt is None else int(srt))
            if oid: o["id"] = oid
            if i in self.anim: o.update(self.anim[i])
            elif name.split("_")[0] in ("tree", "pine", "crystal") and name.startswith(("tree", "pine", "crystal_tree")):
                o["sw"] = int(self.sprites[name].im.height * 0.64)       # canopy sways above this row
            elif name in ("bush", "flower_bush", "flower_bush2", "hedge"):
                o["sw"] = int(self.sprites[name].im.height * 0.5)
            objects.append(o)
            s = self.sprites[name]
            if col and s.col:
                cx, cy, cw, ch = s.col
                cols.append([x + cx, y + cy, cw, ch])
        g = self.ground_img if getattr(self, "ground_img", None) is not None else self.render_ground(tiles)
        g.convert("RGB").save(os.path.join(root, "scenes", self.id + ".png"), optimize=True)
        data = dict(id=self.id, width=self.W, height=self.H, city=self.name, spawn=list(self.spawn), ground="scenes/" + self.id + ".png",
                    sprites=info, objects=sorted(objects, key=lambda o: o["sort"]), colliders=cols, interact=self.interact,
                    lights=self.lights, smoke=self.smoke, water=self.water, zones=self.zones, npcs=self.npcs, extraSprites=self.extra_sprites)
        data.update(self.extra)
        with open(os.path.join(root, "scenes", self.id + ".json"), "w") as f:
            json.dump(data, f, separators=(",", ":"))
        return g
