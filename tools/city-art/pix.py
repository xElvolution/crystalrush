"""Pixel canvas helpers for the CrystalRush city art.

Everything is drawn procedurally at 1x on a 32px tile grid. Light comes from the upper left,
matching the hero64 character sprites. Each material is a 5 step ramp: highlight, base, shade,
deep, line (outline).
"""
import math, random
from PIL import Image

def hexramp(s):
    return [tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,) for h in s.split()]

MAT = dict(
    cream     = hexramp("fbf1da efdcb6 d6bd8e ac9065 4e3d28"),
    sand      = hexramp("f4e0b4 e0c48e c4a36c 977850 4a3622"),
    stone     = hexramp("d3d5d4 adb2b6 868d96 61676f 2b2e35"),
    bluestone = hexramp("a9bccb 8197ab 62778d 47586c 1f2734"),
    timber    = hexramp("a47650 7e5435 5f3c24 432817 1f120a"),
    wood      = hexramp("e2b274 bb874c 8f6136 6a4423 2e1b0c"),
    plank     = hexramp("e7bd82 cf9b5c ab7a43 81582e 3a2412"),
    terra     = hexramp("f6a878 e07c4c bd5c36 8e4228 401a0e"),
    teal      = hexramp("8ee0d0 48b4a8 2c8c86 1f6466 0c2c30"),
    emerald   = hexramp("9ad884 5fb052 428a44 2e6234 122814"),
    slate     = hexramp("9aa0b6 737a94 565c76 3e4258 181a2c"),
    gold      = hexramp("fff0a0 f6c548 d0942a 945f16 452a0a"),
    cyan      = hexramp("f0fffd 8cf4f0 40cae0 2290b8 0e3a58"),
    glass     = hexramp("e2f8ff a6d8ec 6aa2c2 46739a 1a2c44"),
    white     = hexramp("fffdf6 eee8d8 d2c9b2 a89e88 4a443a"),
    iron      = hexramp("9aa0aa 6f7480 50545e 373a42 15161b"),
    brick     = hexramp("e69a72 c46e4c a05038 763828 351610"),
    leaf      = hexramp("b6e276 7cc04e 4f9a3c 33703a 132a16"),
    leafwarm  = hexramp("e8e27a b8cc4c 82a83a 557c34 1e3014"),
    blossom   = hexramp("ffe4ea ffb7c8 f08aa6 c05f82 4e1e36"),
    pine      = hexramp("8fc879 549e5a 3b7a4c 285a3e 0e2418"),
    bark      = hexramp("b0865c 86603c 644428 46301c 1e140a"),
    grass     = hexramp("aee07a 7cc456 58a448 3f8240 1c3a1c"),
    water     = hexramp("c8f6ff 7cdaf0 3eaad6 2a7cae 103a5c"),
    cloth_red = hexramp("ff9e8a e85e4c c03e38 8c2a2c 3c1014"),
    cloth_teal= hexramp("9df0e6 4cc8bc 2a9c98 1d6c70 0a3034"),
    parchment = hexramp("fffbe8 f4e6c0 dccb98 b4a070 50462e"),
    soil      = hexramp("c8955e a5733f 815630 5e3c20 2a1a0c"),
)

def tone_t(t): return 0 if t > 0.55 else (2 if t < -0.42 else 1)
def light(nx, ny): return -0.78*nx - 0.62*ny

def ellipse(cx, cy, rx, ry):
    out = {}
    for y in range(int(cy-ry)-1, int(cy+ry)+2):
        for x in range(int(cx-rx)-1, int(cx+rx)+2):
            nx = (x+0.5-cx)/rx; ny = (y+0.5-cy)/ry
            if nx*nx+ny*ny <= 1.0: out[(x, y)] = tone_t(light(nx, ny))
    return out

def rect(x0, y0, x1, y1, tone=1):
    return {(x, y): tone for y in range(int(y0), int(y1)) for x in range(int(x0), int(x1))}

def pip(x, y, pts):
    ins = False; n = len(pts); j = n-1
    for i in range(n):
        xi, yi = pts[i]; xj, yj = pts[j]
        if ((yi > y) != (yj > y)) and (x < (xj-xi)*(y-yi)/(yj-yi+1e-12)+xi): ins = not ins
        j = i
    return ins

def poly(pts, tone=1):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; s = {}
    for y in range(int(min(ys))-1, int(max(ys))+2):
        for x in range(int(min(xs))-1, int(max(xs))+2):
            if pip(x+0.5, y+0.5, pts): s[(x, y)] = tone
    return s

def capsule(a, b, ra, rb):
    out = {}
    ax, ay = a; bx, by = b; dx, dy = bx-ax, by-ay; L2 = dx*dx+dy*dy or 1e-9
    r = max(ra, rb)
    for y in range(int(min(ay, by)-r)-1, int(max(ay, by)+r)+2):
        for x in range(int(min(ax, bx)-r)-1, int(max(ax, bx)+r)+2):
            px, py = x+0.5, y+0.5
            u = max(0.0, min(1.0, ((px-ax)*dx+(py-ay)*dy)/L2))
            cx, cy = ax+dx*u, ay+dy*u; rr = ra+(rb-ra)*u
            vx, vy = px-cx, py-cy
            if vx*vx+vy*vy <= rr*rr: out[(x, y)] = tone_t(light(vx/rr, vy/rr*0.6))
    return out

def union(*shapes):
    o = {}
    for s in shapes: o.update(s)
    return o

def shade_rows(shape, top=0, bottom=2):
    """Vertical shading for flat fronts: first row highlight, last rows shaded."""
    if not shape: return shape
    ys = [p[1] for p in shape]; y0, y1 = min(ys), max(ys)
    out = {}
    for p in shape:
        out[p] = top if p[1] == y0 else (bottom if p[1] >= y1 else 1)
    return out

class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.col = {}; self.mat = {}; self.grp = {}
    def inb(self, x, y): return 0 <= x < self.w and 0 <= y < self.h
    def put(self, x, y, c, mat=None, grp=None):
        x = int(x); y = int(y)
        if not self.inb(x, y): return
        self.col[(x, y)] = c
        if mat is not None: self.mat[(x, y)] = mat
        if grp is not None: self.grp[(x, y)] = grp
    def fill(self, shape, ramp, grp=None, tone=None, dither=None):
        for (x, y), t in shape.items():
            if not self.inb(x, y): continue
            tt = t if tone is None else tone
            if dither and (x + y) % 2 == 0 and tt < 3 and dither(x, y): tt += 1
            self.col[(x, y)] = ramp[tt]; self.mat[(x, y)] = ramp
            if grp is not None: self.grp[(x, y)] = grp
    def hline(self, x0, x1, y, c, mat=None):
        for x in range(int(x0), int(x1)): self.put(x, y, c, mat)
    def vline(self, x, y0, y1, c, mat=None):
        for y in range(int(y0), int(y1)): self.put(x, y, c, mat)
    def line(self, x0, y0, x1, y1, c, mat=None):
        n = int(max(abs(x1-x0), abs(y1-y0)))+1
        for i in range(n+1):
            t = i/max(n, 1)
            self.put(round(x0+(x1-x0)*t), round(y0+(y1-y0)*t), c, mat)
    def inner_edges(self, color_from="deep"):
        """Dark line where two groups meet (the upper/left one keeps its colour)."""
        upd = {}
        for (x, y), g in self.grp.items():
            for q in ((x+1, y), (x, y+1)):
                gq = self.grp.get(q)
                if gq is not None and gq != g and q in self.col:
                    m = self.mat.get(q)
                    if m: upd[q] = m[3]
        self.col.update(upd)
    def outline(self, darken=True):
        add = {}
        for (x, y) in list(self.col):
            m = self.mat.get((x, y))
            for q in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                if q in self.col or not self.inb(*q): continue
                c = m[4] if m else (20, 16, 24, 255)
                if q not in add: add[q] = c
        self.col.update(add)
    def image(self):
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        px = im.load()
        for (x, y), c in self.col.items(): px[x, y] = c
        return im

# ---------------------------------------------------------------- pixel font (5x7)
FONT = {
 "A": ["01110","10001","10001","11111","10001","10001","10001"],
 "B": ["11110","10001","10001","11110","10001","10001","11110"],
 "C": ["01111","10000","10000","10000","10000","10000","01111"],
 "D": ["11110","10001","10001","10001","10001","10001","11110"],
 "E": ["11111","10000","10000","11110","10000","10000","11111"],
 "F": ["11111","10000","10000","11110","10000","10000","10000"],
 "G": ["01111","10000","10000","10111","10001","10001","01111"],
 "H": ["10001","10001","10001","11111","10001","10001","10001"],
 "I": ["11111","00100","00100","00100","00100","00100","11111"],
 "J": ["00111","00010","00010","00010","00010","10010","01100"],
 "K": ["10001","10010","10100","11000","10100","10010","10001"],
 "L": ["10000","10000","10000","10000","10000","10000","11111"],
 "M": ["10001","11011","10101","10101","10001","10001","10001"],
 "N": ["10001","11001","10101","10011","10001","10001","10001"],
 "O": ["01110","10001","10001","10001","10001","10001","01110"],
 "P": ["11110","10001","10001","11110","10000","10000","10000"],
 "Q": ["01110","10001","10001","10001","10101","10010","01101"],
 "R": ["11110","10001","10001","11110","10100","10010","10001"],
 "S": ["01111","10000","10000","01110","00001","00001","11110"],
 "T": ["11111","00100","00100","00100","00100","00100","00100"],
 "U": ["10001","10001","10001","10001","10001","10001","01110"],
 "V": ["10001","10001","10001","10001","10001","01010","00100"],
 "W": ["10001","10001","10001","10101","10101","10101","01010"],
 "X": ["10001","10001","01010","00100","01010","10001","10001"],
 "Y": ["10001","10001","01010","00100","00100","00100","00100"],
 "Z": ["11111","00001","00010","00100","01000","10000","11111"],
 "0": ["01110","10011","10101","10101","11001","10001","01110"],
 "1": ["00100","01100","00100","00100","00100","00100","01110"],
 "2": ["01110","10001","00001","00110","01000","10000","11111"],
 "3": ["11110","00001","00001","01110","00001","00001","11110"],
 "4": ["00010","00110","01010","10010","11111","00010","00010"],
 "5": ["11111","10000","11110","00001","00001","10001","01110"],
 "6": ["00110","01000","10000","11110","10001","10001","01110"],
 "7": ["11111","00001","00010","00100","01000","01000","01000"],
 "8": ["01110","10001","10001","01110","10001","10001","01110"],
 "9": ["01110","10001","10001","01111","00001","00010","01100"],
 "&": ["01100","10010","10100","01000","10101","10010","01101"],
 "-": ["00000","00000","00000","11111","00000","00000","00000"],
 ".": ["00000","00000","00000","00000","00000","01100","01100"],
 "'": ["00100","00100","00000","00000","00000","00000","00000"],
 " ": ["000","000","000","000","000","000","000"],
}
# compact 3x5 font for tiny labels
FONT3 = {
 "A": ["010","101","111","101","101"], "B": ["110","101","110","101","110"], "C": ["011","100","100","100","011"],
 "D": ["110","101","101","101","110"], "E": ["111","100","110","100","111"], "F": ["111","100","110","100","100"],
 "G": ["011","100","101","101","011"], "H": ["101","101","111","101","101"], "I": ["111","010","010","010","111"],
 "K": ["101","110","100","110","101"], "L": ["100","100","100","100","111"], "M": ["101","111","111","101","101"],
 "N": ["110","101","101","101","101"], "O": ["010","101","101","101","010"], "P": ["110","101","110","100","100"],
 "R": ["110","101","110","101","101"], "S": ["011","100","010","001","110"], "T": ["111","010","010","010","010"],
 "U": ["101","101","101","101","111"], "W": ["101","101","111","111","101"], "Y": ["101","101","010","010","010"],
 " ": ["00","00","00","00","00"], "0": ["111","101","101","101","111"], "1": ["010","110","010","010","111"],
 "2": ["110","001","010","100","111"], "3": ["110","001","010","001","110"], "5": ["111","100","110","001","110"],
 "G2": ["011","100","101","101","011"],
}

def text_width(s, font=FONT, gap=1):
    return sum(len(font[ch][0]) + gap for ch in s) - gap

def text(c, x, y, s, color, shadow=None, font=FONT, gap=1, mat=None):
    cx = int(x)
    for ch in s:
        g = font[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == "1":
                    if shadow is not None: c.put(cx+i+1, y+j+1, shadow, mat)
        cx += len(g[0]) + gap
    cx = int(x)
    for ch in s:
        g = font[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == "1": c.put(cx+i, y+j, color, mat)
        cx += len(g[0]) + gap

def rng(seed): return random.Random(seed)
