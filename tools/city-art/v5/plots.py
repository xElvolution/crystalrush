
import numpy as np
from PIL import Image, ImageDraw
HW, HH = 31, 16
W, H = HW * 2 + 2, HH * 2 + 2
SOIL = (104, 62, 34); SOIL_D = (74, 42, 22); SOIL_L = (132, 82, 44); FURROW = (84, 48, 26)
def mask():
    m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m)
    d.polygon([(HW + 1, 1), (W - 1, HH + 1), (HW + 1, H - 1), (1, HH + 1)], fill=255)
    return np.array(m) > 0
M = mask()
def base(kind):
    a = np.zeros((H, W, 4), np.uint8)
    if kind == "grass":
        return a
    a[M] = SOIL + (255,)
    yy, xx = np.mgrid[0:H, 0:W]
    # furrows running along the iso axis (down-right)
    f = ((xx - HW) * 0.5 + (yy - HH)) 
    fur = M & ((np.floor((yy - 0.5 * (xx - HW)) / 4).astype(int) % 2) == 0)
    a[fur] = FURROW + (255,)
    # darker rim
    from scipy import ndimage
    rim = M & ~ndimage.binary_erosion(M, iterations=1)
    a[rim] = SOIL_D + (255,)
    return a
def add_plants(a, stage, crop):
    im = Image.fromarray(a, "RGBA"); d = ImageDraw.Draw(im)
    spots = []
    for u in (-0.55, -0.18, 0.18, 0.55):
        for v in (-0.5, 0.0, 0.5):
            x = HW + 1 + u * HW * 0.8 + v * HW * 0.0
            y = HH + 1 + v * HH * 0.75 + u * HH * 0.0
            spots.append((x + v * 10, y + u * 5))
    for (x, y) in spots:
        x, y = int(x), int(y)
        if stage == "seeded":
            d.point((x, y), fill=(226, 196, 130, 255)); d.point((x + 1, y), fill=(200, 166, 100, 255))
        elif stage == "sprout":
            d.line((x, y, x, y - 3), fill=(58, 120, 36, 255)); d.point((x - 1, y - 3), fill=(120, 190, 60, 255)); d.point((x + 1, y - 4), fill=(150, 210, 80, 255))
        elif stage == "grow":
            d.ellipse((x - 3, y - 7, x + 3, y - 1), fill=(52, 116, 38, 255)); d.ellipse((x - 2, y - 7, x + 2, y - 3), fill=(104, 176, 58, 255))
            d.line((x, y, x, y - 3), fill=(40, 90, 30, 255))
        elif stage == "ripe" and crop == "wheat":
            for k in (-2, 0, 2):
                d.line((x + k, y, x + k, y - 11), fill=(196, 146, 44, 255))
                d.rectangle((x + k - 1, y - 15, x + k + 1, y - 10), fill=(236, 192, 70, 255)); d.point((x + k, y - 16), fill=(250, 222, 120, 255))
        elif stage == "ripe":
            d.polygon([(x - 4, y - 9), (x, y - 3), (x + 4, y - 10)], fill=(70, 146, 46, 255)); d.line((x, y - 9, x, y - 3), fill=(110, 186, 64, 255))
            d.ellipse((x - 2, y - 3, x + 2, y + 2), fill=(236, 120, 30, 255)); d.point((x - 1, y - 2), fill=(255, 170, 70, 255))
    return np.array(im)
def plot(state):
    if state == "grass": return base("grass")
    a = base("soil")
    if state == "seeded": a = add_plants(a, "seeded", None)
    elif state == "sprout": a = add_plants(a, "sprout", None)
    elif state.startswith("grow_"): a = add_plants(a, "grow", state[5:])
    elif state.startswith("ripe_"): a = add_plants(a, "ripe", state[5:])
    return a
if __name__ == "__main__":
    import farm
    ks = ["grass", "tilled", "seeded", "sprout", "grow_wheat", "grow_carrot", "ripe_wheat", "ripe_carrot"]
    g = farm.ground().convert("RGBA")
    cs = farm.plot_centres()
    for i, (x, y) in enumerate(cs):
        st = ks[i % len(ks)] if i >= 9 else "grass"
        p = Image.fromarray(plot(st), "RGBA")
        g.alpha_composite(p, (int(x - HW - 1), int(y - HH - 1)))
    g.convert("RGB").save("/workspace/crystalrush-city/captures/v5_live/farmmap.png")
