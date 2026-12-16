"""CrystalRush v3 pixel kit.

House rules (every sprite, tile and prop in the game follows them):
- One global palette (PAL below). Each material is a 4 step ramp: hi, base, shade, dark.
- One outline colour, INK, drawn 1px around every sprite silhouette by outline().
- Light comes from the upper left: top and left faces use hi, right faces and undersides use shade.
- 32px tile grid. Buildings snap to whole tiles. Props snap to 8px.
- Flat colour fills only. No gradients, no noise, no blur. Texture comes from deliberate
  hand placed detail (seams, bricks, planks) on a fixed rhythm.
- Every object casts one flat translucent oval shadow, baked into the ground layer.
"""
import numpy as np
from PIL import Image, ImageDraw

T = 32
INK = (32, 24, 46, 255)

def hx(s):
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

def ramp(s):
    return [hx(h) for h in s.split()]

# hi, base, shade, dark
PAL = dict(
    grass=ramp("6fcf4a 52b53c 3f9a35 2f7a2e"),
    grass2=ramp("7fd957 5cc043 48a63a 357f31"),
    road=ramp("868c99 737885 61656f 4b4e58"),
    walk=ramp("e2ddcf d0c9b8 b4ac99 948b78"),
    plaza=ramp("fbf0d6 f0dfb8 dcc597 bba26f"),
    cream=ramp("fff6e0 f3e4c2 dcc8a0 b39d76"),
    stone=ramp("c9ced5 a9afb9 8a909c 666c78"),
    slate=ramp("8a93b0 6c7594 525a78 3b4160"),
    teal=ramp("72dccb 3fb5a5 2b8f86 1e6867"),
    terra=ramp("f49c6c e0784a bd5a36 8c3f28"),
    gold=ramp("ffe48a f6c548 d0952b 955f17"),
    cyan=ramp("d4fcff 72e6f4 38b8d8 1f7ca6"),
    violet=ramp("e6d6ff b48cff 8a62e0 5b3cae"),
    rose=ramp("ffd0e0 ff94b4 e0668e a8436a"),
    wood=ramp("deaa70 bc8650 92623a 6a4426"),
    darkwood=ramp("9a6a44 7a4e30 5a3820 3e2616"),
    glass=ramp("cdeefa 86c9e6 559cc4 336f99"),
    water=ramp("8ae0f6 46b0e0 3088c4 22659e"),
    leaf=ramp("86d356 56b23f 3c8f36 286a2e"),
    pine=ramp("6cc070 3f9a55 2c7646 1e5538"),
    red=ramp("ff8a76 e84e42 b8352f 82232a"),
    navy=ramp("7c8ce0 5062bb 3b4796 2a3270"),
    dirt=ramp("d8a56c bc8650 9a6a3e 744c2a"),
    soil=ramp("9a6a44 7e5434 63402a 482e1e"),
    sand=ramp("fbe7b0 f0d090 d8b06e b48c52"),
    white=ramp("ffffff f4f1e8 dcd6c8 b8b0a0"),
    iron=ramp("a2a8b4 7c828e 5c616c 41454e"),
    rock=ramp("a8a2b4 868096 686279 4c475c"),
    cave=ramp("5e5670 4a4360 39334c 2a2539"),
    wheat=ramp("fff0a0 f2d062 d4ac3e a88228"),
    orange=ramp("ffc070 ff9a3c e0742a b0521e"),
    purple=ramp("c09cf0 9670d8 7452b8 54388e"),
)
SHADOW = (24, 22, 48, 82)

def C(m, i):
    return PAL[m][i]

class Spr:
    """A sprite canvas. Draw with flat fills, then call done() to add the ink outline."""
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
    def r(self, x0, y0, x1, y1, c):
        """filled rect, x1/y1 exclusive"""
        if x1 > x0 and y1 > y0:
            self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=c)
    def p(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.im.putpixel((int(x), int(y)), c)
    def hl(self, x0, x1, y, c): self.r(x0, y, x1, y + 1, c)
    def vl(self, x, y0, y1, c): self.r(x, y0, x + 1, y1, c)
    def poly(self, pts, c): self.d.polygon(pts, fill=c)
    def el(self, x0, y0, x1, y1, c): self.d.ellipse([x0, y0, x1 - 1, y1 - 1], fill=c)
    def line(self, a, b, c, w=1): self.d.line([a, b], fill=c, width=w)
    def box(self, x0, y0, x1, y1, m, light=True):
        """A material panel: base fill, hi on top/left edge, shade on bottom/right edge."""
        rp = PAL[m]
        self.r(x0, y0, x1, y1, rp[1])
        if light:
            self.hl(x0, x1, y0, rp[0]); self.vl(x0, y0, y1, rp[0])
            self.hl(x0, x1, y1 - 1, rp[2]); self.vl(x1 - 1, y0, y1, rp[2])
    def frame(self, x0, y0, x1, y1, c):
        self.hl(x0, x1, y0, c); self.hl(x0, x1, y1 - 1, c); self.vl(x0, y0, y1, c); self.vl(x1 - 1, y0, y1, c)
    def paste(self, other, x, y):
        im = other.im if isinstance(other, Spr) else other
        self.im.alpha_composite(im, (int(x), int(y)))
    def done(self, ink=INK):
        return outline(self.im, ink)

def outline(im, ink=INK):
    a = np.array(im)
    al = a[:, :, 3] > 0
    pad = np.pad(al, 1)
    nb = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    edge = nb & ~al
    # grow canvas if silhouette touches the border
    a[edge] = ink
    return Image.fromarray(a)

def grow(im, n=1):
    w, h = im.size
    out = Image.new("RGBA", (w + 2 * n, h + 2 * n), (0, 0, 0, 0))
    out.alpha_composite(im, (n, n))
    return out

def ink_edges(im, ink=INK):
    """Outline drawn on a 1px larger canvas so it is never clipped."""
    return outline(grow(im, 1), ink)

def sil_outline(spr):
    return ink_edges(spr.im)

# ------------------------------------------------------------ pixel font 3x5 and 5x7
F5 = {
 "A": ["01110","10001","10001","11111","10001","10001","10001"], "B": ["11110","10001","10001","11110","10001","10001","11110"],
 "C": ["01111","10000","10000","10000","10000","10000","01111"], "D": ["11110","10001","10001","10001","10001","10001","11110"],
 "E": ["11111","10000","10000","11110","10000","10000","11111"], "F": ["11111","10000","10000","11110","10000","10000","10000"],
 "G": ["01111","10000","10000","10111","10001","10001","01111"], "H": ["10001","10001","10001","11111","10001","10001","10001"],
 "I": ["111","010","010","010","010","010","111"], "J": ["00111","00010","00010","00010","00010","10010","01100"],
 "K": ["10001","10010","10100","11000","10100","10010","10001"], "L": ["10000","10000","10000","10000","10000","10000","11111"],
 "M": ["10001","11011","10101","10101","10001","10001","10001"], "N": ["10001","11001","10101","10011","10001","10001","10001"],
 "O": ["01110","10001","10001","10001","10001","10001","01110"], "P": ["11110","10001","10001","11110","10000","10000","10000"],
 "Q": ["01110","10001","10001","10001","10101","10010","01101"], "R": ["11110","10001","10001","11110","10100","10010","10001"],
 "S": ["01111","10000","10000","01110","00001","00001","11110"], "T": ["11111","00100","00100","00100","00100","00100","00100"],
 "U": ["10001","10001","10001","10001","10001","10001","01110"], "V": ["10001","10001","10001","10001","10001","01010","00100"],
 "W": ["10001","10001","10001","10101","10101","11011","10001"], "X": ["10001","10001","01010","00100","01010","10001","10001"],
 "Y": ["10001","10001","01010","00100","00100","00100","00100"], "Z": ["11111","00001","00010","00100","01000","10000","11111"],
 " ": ["000","000","000","000","000","000","000"], "0": ["01110","10011","10101","10101","11001","10001","01110"],
 "1": ["010","110","010","010","010","010","111"], "2": ["01110","10001","00001","00110","01000","10000","11111"],
 "3": ["11110","00001","00001","01110","00001","00001","11110"], "4": ["00010","00110","01010","10010","11111","00010","00010"],
 "5": ["11111","10000","11110","00001","00001","10001","01110"], "6": ["01110","10000","11110","10001","10001","10001","01110"],
 "7": ["11111","00001","00010","00100","01000","01000","01000"], "8": ["01110","10001","10001","01110","10001","10001","01110"],
 "9": ["01110","10001","10001","01111","00001","00001","01110"], "&": ["01100","10010","10100","01000","10101","10010","01101"],
 "'": ["1","1","0","0","0","0","0"], ".": ["0","0","0","0","0","0","1"], "-": ["000","000","000","111","000","000","000"],
 "+": ["000","010","010","111","010","010","000"], "%": ["11001","11010","00010","00100","01000","01011","10011"],
}
F3 = {
 "A": ["010","101","111","101","101"], "B": ["110","101","110","101","110"], "C": ["011","100","100","100","011"],
 "D": ["110","101","101","101","110"], "E": ["111","100","110","100","111"], "F": ["111","100","110","100","100"],
 "G": ["011","100","101","101","011"], "H": ["101","101","111","101","101"], "I": ["111","010","010","010","111"],
 "J": ["001","001","001","101","010"], "K": ["101","101","110","101","101"], "L": ["100","100","100","100","111"],
 "M": ["101","111","111","101","101"], "N": ["110","101","101","101","101"], "O": ["010","101","101","101","010"],
 "P": ["110","101","110","100","100"], "Q": ["010","101","101","110","011"], "R": ["110","101","110","101","101"],
 "S": ["011","100","010","001","110"], "T": ["111","010","010","010","010"], "U": ["101","101","101","101","111"],
 "V": ["101","101","101","101","010"], "W": ["101","101","111","111","101"], "X": ["101","101","010","101","101"],
 "Y": ["101","101","010","010","010"], "Z": ["111","001","010","100","111"], " ": ["00","00","00","00","00"],
 "0": ["111","101","101","101","111"], "1": ["010","110","010","010","111"], "2": ["110","001","010","100","111"],
 "3": ["110","001","010","001","110"], "4": ["101","101","111","001","001"], "5": ["111","100","110","001","110"],
 "6": ["011","100","111","101","111"], "7": ["111","001","010","010","010"], "8": ["111","101","111","101","111"],
 "9": ["111","101","111","001","110"], "&": ["010","101","010","101","011"], "-": ["000","000","111","000","000"],
 ".": ["0","0","0","0","1"], "'": ["1","1","0","0","0"], "%": ["101","001","010","100","101"], "+": ["000","010","111","010","000"],
}

def text_w(s, font=F5, gap=1):
    return sum(len(font.get(ch, font[" "])[0]) + gap for ch in s.upper()) - gap

def text(sp, x, y, s, c, font=F5, gap=1, shadow=None):
    cx = x
    for ch in s.upper():
        g = font.get(ch, font[" "])
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v == "1":
                    if shadow: sp.p(cx + i, y + j + 1, shadow)
                    sp.p(cx + i, y + j, c)
        cx += len(g[0]) + gap

def text_c(sp, cx, y, s, c, font=F5, gap=1, shadow=None):
    text(sp, cx - text_w(s, font, gap) // 2, y, s, c, font, gap, shadow)
