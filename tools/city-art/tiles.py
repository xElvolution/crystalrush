"""Seamless ground textures and the 32px tileset for the city."""
import numpy as np
from PIL import Image
from pix import MAT

T = 256  # texture period (8x8 tiles)

def wrap_noise(seed, cells, size=T):
    """Tileable value noise in [0,1]."""
    r = np.random.default_rng(seed)
    g = r.random((cells, cells))
    ys, xs = np.mgrid[0:size, 0:size] / size * cells
    x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int)
    fx = xs - x0; fy = ys - y0
    fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy)
    x1 = (x0+1) % cells; y1 = (y0+1) % cells; x0 %= cells; y0 %= cells
    a = g[y0, x0]; b = g[y0, x1]; c = g[y1, x0]; d = g[y1, x1]
    return (a*(1-fx)+b*fx)*(1-fy) + (c*(1-fx)+d*fx)*fy

def fbm(seed, size=T):
    return 0.55*wrap_noise(seed, 8, size) + 0.3*wrap_noise(seed+1, 16, size) + 0.15*wrap_noise(seed+2, 32, size)

def ramp_arr(name):
    return np.array([c[:3] for c in MAT[name]], dtype=np.uint8)

GRASS = np.array([(150, 206, 98), (118, 186, 80), (98, 166, 72), (76, 140, 64), (52, 104, 52), (36, 78, 44)], np.uint8)
SOIL = np.array([(222, 182, 122), (204, 160, 102), (186, 140, 88), (160, 116, 72), (124, 86, 52)], np.uint8)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def banded(n, cuts):
    """Map noise to band indices with a 4x4 ordered dither across each cut."""
    bt = np.tile(BAYER, (n.shape[0]//4, n.shape[1]//4))
    idx = np.zeros(n.shape, int)
    for c, w in cuts:
        t = np.clip((n - (c - w/2)) / w, 0, 1)
        idx += (t > bt).astype(int)
    return idx

def grass_texture(seed=11):
    n = 0.5*wrap_noise(seed, 16) + 0.3*wrap_noise(seed+1, 32) + 0.2*wrap_noise(seed+2, 64)
    idx = 3 - banded(n, [(0.36, 0.08), (0.5, 0.08), (0.66, 0.06)])   # 0 bright .. 3 deep
    idx = np.clip(idx, 0, 3) + 0
    img = GRASS[idx+0].copy()
    rng = np.random.default_rng(seed+5)
    for _ in range(2600):
        x, y = rng.integers(0, T, 2)
        h = rng.integers(2, 4); lean = rng.choice([-1, 0, 0, 1])
        base = idx[y, x]
        for k in range(h):
            yy = (y-k) % T; xx = (x + (lean if k == h-1 else 0)) % T
            img[yy, xx] = GRASS[max(base-1, 0)] if k == h-1 else GRASS[min(base+1, 4)]
        img[(y+1) % T, x] = GRASS[min(base+2, 5)]
    for _ in range(140):
        x, y = rng.integers(0, T, 2)
        img[y, x] = GRASS[4]
    return img

def dirt_texture(seed=21):
    n = 0.5*wrap_noise(seed, 16) + 0.3*wrap_noise(seed+1, 32) + 0.2*wrap_noise(seed+2, 64)
    idx = 2 - banded(n, [(0.4, 0.1), (0.6, 0.1)])
    img = SOIL[np.clip(idx, 0, 4)+1].copy()
    rng = np.random.default_rng(seed+3)
    for _ in range(700):
        x, y = rng.integers(0, T, 2)
        img[y, x] = SOIL[4] if rng.random() < 0.6 else SOIL[0]
    stone = ramp_arr("stone")
    for _ in range(80):
        x, y = rng.integers(0, T, 2)
        img[y, x] = stone[0]; img[y, (x+1) % T] = stone[1]; img[(y+1) % T, x] = stone[2]; img[(y+1) % T, (x+1) % T] = SOIL[4]
    return img

def cobble_texture(seed=31, ramp="sand", cell=11):
    R = ramp_arr(ramp)
    rng = np.random.default_rng(seed)
    # jittered grid points on the torus
    n = T // cell
    pts = []
    for j in range(n):
        for i in range(n):
            ox = (j % 2) * cell * 0.5
            pts.append(((i*cell + ox + rng.uniform(-1.6, 1.6)) % T, (j*cell + rng.uniform(-1.4, 1.4)) % T))
    pts = np.array(pts)
    ys, xs = np.mgrid[0:T, 0:T]
    best = np.full((T, T), 1e9); second = np.full((T, T), 1e9); owner = np.zeros((T, T), int)
    dxs = np.zeros((T, T)); dys = np.zeros((T, T))
    for k, (px, py) in enumerate(pts):
        dx = (xs + 0.5 - px + T/2) % T - T/2
        dy = (ys + 0.5 - py + T/2) % T - T/2
        d = dx*dx*0.85 + dy*dy
        m = d < best
        second = np.where(m, best, np.minimum(second, d))
        best = np.where(m, d, best); owner = np.where(m, k, owner)
        dxs = np.where(m, dx, dxs); dys = np.where(m, dy, dys)
    edge = np.sqrt(second) - np.sqrt(best)
    tint = rng.random(len(pts))
    base = np.where(tint[owner] > 0.78, 0, np.where(tint[owner] < 0.18, 2, 1))
    lightv = -(dxs*0.7 + dys*0.75) / (cell*0.5)
    idx = base.copy()
    idx = np.where(lightv > 0.55, np.maximum(idx-1, 0), idx)
    idx = np.where(lightv < -0.5, np.minimum(idx+1, 3), idx)
    idx = np.where(edge < 1.0, 4, np.where(edge < 1.9, 3, idx))
    img = R[idx]
    return img, owner, tint

def tile(img, tx, ty, size=32):
    return img[ty*size:(ty+1)*size, tx*size:(tx+1)*size]

def tileset_png(path, textures):
    """Save the 32px tileset: every texture contributes an 8x8 block of seamless tiles."""
    names = list(textures)
    out = np.zeros((T, T*len(names), 4), np.uint8)
    for i, k in enumerate(names):
        out[:, i*T:(i+1)*T, :3] = textures[k]; out[:, i*T:(i+1)*T, 3] = 255
    Image.fromarray(out, "RGBA").save(path)
    return names
