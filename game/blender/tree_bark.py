"""Nine bark layers for the tree kit, 1024 px for one metre of trunk, tiling both ways.

    .venv/Scripts/python.exe blender/tree_bark.py <out dir>

The scans are the CC0 barks of the first PBR library and of Poly Haven's
tree_small_02. They were lit from one side when they were photographed, so the
slow brightness changes are divided out. No scan of a birch or a plane trunk was
at hand: their white and mottled skins are built here from noise and carry the
relief of a scan. Colour: rgb albedo, alpha the cavity. Normal: xy, roughness in b.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, '..', '..', 'Assets')
N = 1024
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '.venv', 'trees', 'pack'))
os.makedirs(OUT, exist_ok=True)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
hexa = lambda h: lin(np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]))


def noise(seed, beta, ax=1., ay=1., lo=0.):
    """Tiling fractal noise 0..1. A large ax draws it out across the trunk, ay along it.
    lo damps patches larger than 1/lo metres."""
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(N) * N
    r = np.hypot(f[None, :] * ax, f[:, None] * ay)
    r[0, 0] = 1
    s = (rng.normal(size=(N, N)) + 1j * rng.normal(size=(N, N))) / r ** beta
    s[0, 0] = 0
    if lo:
        s *= 1 - np.exp(-(r / lo) ** 2)
    a = np.real(np.fft.ifft2(s))
    lo, hi = np.quantile(a, [.005, .995])
    return np.clip((a - lo) / (hi - lo), 0, 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def scan(path, repeat=1):
    im = Image.open(os.path.join(A, path)).convert('RGB')
    s = N // repeat
    im = im.resize((s, s), Image.LANCZOS)
    a = np.asarray(im).astype(np.float64) / 255
    return np.tile(a, (repeat, repeat, 1))


def flat(c, sigma=90, keep=.25):
    """Divide out the light of the photograph; keep a little of the real variation."""
    y = c.mean(2)
    low = gaussian_filter(y, sigma, mode='wrap')
    return c * ((y.mean() / low) ** (1 - keep))[..., None]


def tone(c, target, sat):
    """Bring the mean to the wanted colour without losing the contrast."""
    c = c.mean(2, keepdims=True) * (1 - sat) + c * sat
    return c * (hexa(target) / c.reshape(-1, 3).mean(0))


def relief(h, depth):
    """Normal xy from a height field, u to the right and v down the picture."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * depth
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * depth
    l = 1 / np.sqrt(1 + gx * gx + gy * gy)
    return np.dstack([-gx * l, gy * l])


def save(i, col, nor, cavity, rough):
    rgba = np.dstack([srgb(np.clip(col, 0, 1)), np.clip(cavity, 0, 1)])
    Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'bark_%d_col.png' % i))
    b = np.dstack([nor * .5 + .5, np.clip(rough, 0, 1)])
    Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(OUT, 'bark_%d_nor.png' % i))
    print('bark', i, 'mean', (srgb(col.reshape(-1, 3).mean(0)) * 255).round(), flush=True)


def scanned(i, col, nor, target, sat, repeat=1, strength=1., rough=.93, grain=.10, moss=0.):
    c = flat(lin(scan(col, repeat)))
    n = scan(nor, repeat)[..., :2] * 2 - 1
    # What the scan lacks at one millimetre: fine fibres along the trunk.
    g = noise(100 + i, .55, .5, 1.6)
    c = tone(c, target, sat) * (1 + grain * (g - .5) * 2)[..., None]
    c = c * (.84 + .32 * noise(200 + i, 1.9))[..., None]
    if moss:
        m = smooth(.62, .85, noise(300 + i, 1.8)) * moss
        c = c * (1 - m[..., None]) + hexa('#5d6238') * m[..., None]
    y = gaussian_filter(c.mean(2), 1.5, mode='wrap')
    cavity = smooth(.35, .95, y / gaussian_filter(y, 26, mode='wrap'))
    save(i, c, n * strength + relief(g, .55), .35 + .65 * cavity, np.full((N, N), rough))


scanned(0, 'PBR/bark_oak_col.jpg', 'PBR/bark_oak_nor.jpg', '#6a5e4e', .45, strength=1.25, moss=.25)
scanned(1, 'oak/textures/tree_small_02_branch_diff_1k.jpg', 'oak/textures/tree_small_02_branch_nor_gl_1k.jpg', '#6b6458', .55, strength=1.2, moss=.30)

# Birch: chalk white paper, thin dark lenticels across, black torn diamonds.
paper = noise(11, 1.7)
fibre = noise(12, .8, 2.2, .35)
c = hexa('#c9c4b6')[None, None] * (.80 + .28 * paper + .12 * (fibre - .5))[..., None]
rose = smooth(.58, .9, noise(13, 1.8))[..., None] * .35
c = c * (1 - rose) + hexa('#b89a82') * rose
line = smooth(.80, .88, noise(14, .95, 7., .6)) * smooth(.36, .58, noise(15, 1.5))
crack = smooth(.76, .83, noise(16, 1.5, 1.25, .9, 3) * .85 + .15 * noise(17, .8))
dark = np.clip(line * .72 + crack, 0, 1)[..., None]
c = c * (1 - dark) + hexa('#2b2723') * (.7 + .6 * fibre[..., None]) * dark
save(2, c, relief(gaussian_filter(-crack * 1.0 - line * .35 + .10 * fibre, 1.2, mode='wrap'), 2.6), 1 - .6 * dark[..., 0], .72 + .22 * dark[..., 0])

# Plane: plates of three ages, grey olive over cream over fresh yellow.
a, b = noise(21, 1.7, .9, .75, 5), noise(22, 1.65, .9, .75, 5)
edge = .05 * (noise(23, .9) - .5)
old, mid = smooth(.47, .49, a + edge), smooth(.42, .44, b + edge)
c = hexa('#c2b88f')[None, None] * (1 - mid[..., None]) + hexa('#9a9678') * mid[..., None]
c = c * (1 - old[..., None]) + hexa('#6f6d58') * old[..., None]
c = c * (.82 + .36 * noise(24, .9))[..., None]
speck = smooth(.86, .93, noise(25, .6))[..., None] * .5
c = c * (1 - speck) + hexa('#4b4638') * speck
h = gaussian_filter(old * .7 + mid * .5, .9, mode='wrap')
save(3, c, relief(h, 1.5) + relief(noise(26, .9), .5), .72 + .28 * smooth(-.02, .02, h - gaussian_filter(h, 8, mode='wrap')), np.full((N, N), .84))

# Beech and young walnut: tight grey skin with faint folds and lichen.
fold = noise(31, 1.2, 3.2, .6)
c = hexa('#7f7c72')[None, None] * (.78 + .34 * noise(32, 1.8) + .14 * (fold - .5) + .10 * (noise(33, .5) - .5))[..., None]
lichen = smooth(.66, .84, noise(34, 1.4, 1, 1, 4))[..., None] * .40
c = c * (1 - lichen) + hexa('#a4a792') * lichen
save(4, c, relief(gaussian_filter(fold, 1.4, mode='wrap'), 1.6) + relief(noise(35, .7), .35), .80 + .2 * fold, np.full((N, N), .86))

scanned(5, 'PBR/bark_pine_col.jpg', 'PBR/bark_pine_nor.jpg', '#5d5048', .40, repeat=2, strength=1.1)
scanned(6, 'PBR/bark_pine_col.jpg', 'PBR/bark_pine_nor.jpg', '#6d5647', .85, strength=1.2)
scanned(7, 'PBR/bark_birch_col.jpg', 'PBR/bark_birch_nor.jpg', '#5c5048', .60, strength=1.1, rough=.86, moss=.20)

# The closed body of a thuja behind its fans: only darkness with a hint of green.
g = noise(81, .7, 1.4, .7)
c = hexa('#2a3520')[None, None] * (.35 + 1.1 * g ** 2)[..., None]
save(8, c, relief(gaussian_filter(g, 1, mode='wrap'), 3.), .4 + .6 * g, np.full((N, N), .95))
