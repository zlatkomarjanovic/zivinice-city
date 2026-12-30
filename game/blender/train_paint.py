"""Pictures for the train kit: paint, stripes, lettering, grime and rust of the ŽFBH 661 and of two
open coal waggons. Drawn from zero, no photograph is used. Run before train_661.py and train_waggons.py:
    .venv/Scripts/python blender/train_paint.py
Look: photographs named in train.md (dark green, three yellow bands that end in a V on both noses,
two bands on the frame, yellow and black ploughs, brown grime from the brakes, rust on the edges)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.venv', 'scratch', 'train'))
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(661)
FONT = 'C:/Windows/Fonts/arialbd.ttf'
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def noise(h, w, cells, seed, stretch=(1, 1)):
    """Smooth noise in 0..1. stretch lengthens the spots along y or x."""
    r = np.random.default_rng(seed)
    total = np.zeros((h, w))
    amp = 0
    for o in range(4):
        n = cells * 2 ** o
        a = r.random((max(2, int(n * h / w * 1 / stretch[0]) + 2), max(2, int(n / stretch[1]) + 2)))
        im = Image.fromarray((a * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        total += np.asarray(im, float) / 255 * .55 ** o
        amp += .55 ** o
    t = total / amp
    return np.clip((t - t.min()) / (np.ptp(t) + 1e-6), 0, 1)


def mix(img, colour, a):
    a = np.clip(a, 0, 1)[..., None]
    return img * (1 - a) + rgb(colour) * a


class Sheet:
    """Part of the atlas in metres: a from a0 to a1 to the right, b from b0 to b1 upwards."""

    def __init__(self, a0, a1, b0, b1, ppm, base):
        self.a0, self.b1, self.p = a0, b1, ppm
        self.w, self.h = round((a1 - a0) * ppm), round((b1 - b0) * ppm)
        self.px = np.ones((self.h, self.w, 3)) * rgb(base)
        self.b = b1 - (np.arange(self.h) + .5)[:, None] / ppm * np.ones((1, self.w))
        self.a = a0 + (np.arange(self.w) + .5)[None, :] / ppm * np.ones((self.h, 1))

    def shape(self, draw):
        """Coverage 0..1 of what draw(d, point) paints, four times finer than the sheet."""
        k = 4
        im = Image.new('L', (self.w * k, self.h * k))
        draw(ImageDraw.Draw(im), lambda a, b: ((a - self.a0) * self.p * k, (self.b1 - b) * self.p * k))
        return np.asarray(im.resize((self.w, self.h), Image.BOX), float) / 255

    def poly(self, colour, pts, k=1):
        self.px = mix(self.px, colour, k * self.shape(lambda d, q: d.polygon([q(*p) for p in pts], 255)))

    def rect(self, colour, a, b, A, B, k=1):
        self.poly(colour, [(a, b), (A, b), (A, B), (a, B)], k)


GREEN, YELLOW, GRIME, RUST, SOOT = '#1b4a3d', '#d99a26', '#54432f', '#6b3a22', '#2b2723'


def weather(s, seed, low=1.9, wear=1.):
    """Runs of dirt, brake dust from below, faded patches and rust. low: height where the dust ends."""
    h, w = s.h, s.w
    s.px *= (.9 + .2 * noise(h, w, 9, seed))[..., None]
    runs = noise(h, w, 160, seed + 1, (22, 1)) ** 2.2
    s.px = mix(s.px, GRIME, wear * .55 * runs * (.35 + .65 * noise(h, w, 6, seed + 2)))
    dust = np.clip((low - s.b) / low, 0, 1)
    s.px = mix(s.px, GRIME, wear * np.clip(dust * 1.5, 0, .88) * (.55 + .45 * noise(h, w, 26, seed + 3)))
    spots = noise(h, w, 210, seed + 4)
    s.px = mix(s.px, RUST, wear * np.clip((spots - .74) * 7, 0, .8))
    s.px = mix(s.px, SOOT, .4 * np.clip((s.b - 3.75) * 1.8, 0, 1) * noise(h, w, 30, seed + 5))
    s.px += rng.normal(0, 2.2, (h, w, 1))


def loco():
    atlas = np.ones((2048, 2048, 3)) * rgb(GREEN)
    # ---- side, x -9.3 to 9.3, z 0 to 4.65
    s = Sheet(-9.309, 9.309, 0, 4.655, 110, GREEN)
    for b, B in ((2.36, 2.45), (2.475, 2.565), (2.59, 2.68)):
        s.rect(YELLOW, -8.6, b, 8.7, B)
    # The bands stop at the louvres and doors of the engine room, as on 661 267.
    s.rect(GREEN, -5.9, 2.3, 3.0, 2.75)
    for b, B in ((1.33, 1.43), (1.46, 1.56)):
        s.rect(YELLOW, -9.3, b, 9.3, B)
    for x in np.arange(-7.6, 4.1, .78):  # shadow lines of the engine room doors
        s.rect('#0d2b24', x - .012, 1.8, x + .012, 3.62)
        s.rect('#2c6152', x + .012, 1.8, x + .022, 3.62, .5)
    for z in (1.98, 3.62):
        s.rect('#0d2b24', -8, z - .008, 4.2, z + .008, .8)
    weather(s, 10, 2.5, 1.1)
    # Oil below the engine and rust along the upper edge of the frame.
    s.px = mix(s.px, SOOT, .55 * np.exp(-((s.a + 1.5) / 3) ** 2) * np.clip((2.6 - s.b) / .8, 0, 1) * noise(s.h, s.w, 60, 20, (8, 1)))
    s.px = mix(s.px, RUST, .7 * np.exp(-((s.b - 1.74) / .035) ** 2) * noise(s.h, s.w, 80, 21))
    atlas[0:512, 0:2048] = s.px[:512, :2048]
    # ---- roof, x as above, y -1.45 to 1.45
    r = Sheet(-9.309, 9.309, -1.4545, 1.4545, 110, '#33463c')
    r.px = mix(r.px, '#4a3d33', .75 * noise(r.h, r.w, 14, 30))
    r.px = mix(r.px, SOOT, .85 * np.exp(-((r.a + .4) / 2.4) ** 2 - (r.b / .75) ** 2))
    r.px = mix(r.px, RUST, np.clip((noise(r.h, r.w, 120, 31) - .66) * 4, 0, .8))
    r.px *= (.88 + .24 * noise(r.h, r.w, 200, 32))[..., None]
    atlas[512:832, 0:2048] = r.px[:320, :2048]
    # ---- noses, y -1.5 to 1.5, z 0 to 4.65 at 240 px per metre
    for n in range(2):
        e = Sheet(-1.5, 1.5, 0, 4.65, 240, GREEN)
        for k in (-1, 1):
            # Three bands sweep down to the middle and meet in a V.
            t = np.linspace(0, 1, 30)
            arc = lambda y0, z0, y1, z1, bow: [(k * (y0 + (y1 - y0) * u), z0 + (z1 - z0) * u ** 2.3 + bow * np.sin(np.pi * u)) for u in t]
            e.poly(YELLOW, arc(.95, 2.69, .025, 2.0, .045) + arc(.95, 2.35, .025, 2.0, .02)[::-1])
            e.poly(GREEN, arc(.95, 2.585, .20, 2.33, .03) + arc(.95, 2.565, .20, 2.31, .03)[::-1])
            e.poly(GREEN, arc(.95, 2.475, .26, 2.33, .03) + arc(.95, 2.455, .24, 2.31, .03)[::-1])
        for b, B in ((1.31, 1.42), (1.46, 1.57)):
            e.rect(YELLOW, -1.5, b, 1.5, B)
        # Plough: yellow and black, worn on the front that leads.
        e.rect('#24211d', -1.5, 0, 1.5, .66)
        for j in range(-9, 10):
            k = 1 if j >= 0 else -1
            a = j * .19 + .03
            e.poly('#d8a52a', [(a, .1), (a + .1, .1), (a + .1 - k * .22, .66), (a - k * .22, .66)])
        e.rect('#0d2b24', -.9, 3.0, .9, 3.012)
        weather(e, 40 + n * 10, 2.1, 1.05)
        e.px = mix(e.px, RUST, np.clip((.72 - e.b) * 2.2, 0, .82) * (.35 + .65 * noise(e.h, e.w, 7, 47 + n)))
        for y in (-.88, .88):  # grease of the buffers runs down
            e.px = mix(e.px, SOOT, .75 * np.exp(-((e.a - y) / .17) ** 2) * np.clip((1.1 - e.b) * 2, 0, 1))
        atlas[832:832 + 1116, n * 720:n * 720 + 720] = e.px[:1116, :720]
    # ---- plain fields: bogie grime, grime with rust, cab grey, clean yellow
    for k, (c, d) in enumerate((('#3b3128', RUST), ('#5a4632', SOOT), ('#8a9187', GRIME), ('#d2a02c', GRIME))):
        f = np.ones((279, 560, 3)) * rgb(c)
        f = mix(f, d, .7 * noise(279, 560, 12, 70 + k) ** 1.4)
        f *= (.8 + .4 * noise(279, 560, 90, 80 + k))[..., None]
        atlas[832 + k * 279:832 + (k + 1) * 279, 1440:2000] = f
    Image.fromarray(np.clip(atlas, 0, 255).astype('uint8')).save(os.path.join(OUT, 'loco.jpg'), quality=88)


def decals():
    im = Image.new('RGBA', (1024, 512), (217, 160, 45, 0))
    d = ImageDraw.Draw(im)
    f = lambda n: ImageFont.truetype(FONT, n)
    # 0..128: lettering of the engine room side, two lines
    d.text((8, 2), 'ŽELJEZNICE', font=f(58), fill=(205, 158, 52, 255))
    d.text((8, 64), 'FEDERACIJE BiH', font=f(58), fill=(205, 158, 52, 255))
    # number board: rounded black plate with pale digits
    d.rounded_rectangle((8, 144, 264, 256), 46, fill=(20, 20, 19, 255), outline=(86, 76, 62, 255), width=7)
    d.text((62, 150), '267', font=f(84), fill=(226, 218, 190, 255))
    d.text((290, 150), '661 - 267', font=f(80), fill=(205, 158, 52, 255))
    # badge of the railway: yellow frame, two crescents, name
    d.rectangle((8, 272, 216, 504), fill=(22, 66, 54, 255), outline=(222, 184, 40, 255), width=9)
    k = 4
    big = Image.new('RGBA', (180 * k, 150 * k), (0, 0, 0, 0))
    b = ImageDraw.Draw(big)
    for c, turn in (((232, 214, 52, 255), 0), ((92, 176, 214, 255), 180)):
        lay = Image.new('RGBA', big.size, (0, 0, 0, 0))
        q = ImageDraw.Draw(lay)
        q.pieslice((25 * k, 10 * k, 155 * k, 140 * k), 180, 375, fill=c)
        q.ellipse((52 * k, 40 * k, 160 * k, 148 * k), fill=(0, 0, 0, 0))
        big.alpha_composite(lay.rotate(turn, center=(90 * k, 75 * k)))
    im.alpha_composite(big.resize((180, 150), Image.LANCZOS), (22, 284))
    d.text((112, 468), 'ŽFBH', font=f(50), fill=(232, 214, 52, 255), anchor='mm')
    # waggon lettering: a plausible raster, not the number of a real vehicle
    w = (214, 206, 190, 235)
    for j, t in enumerate(('31 50 ŽFBH', '595 0 118-4', 'Eas-z')):
        d.text((250, 290 + j * 42), t, font=f(38), fill=w)
    d.rectangle((520, 290, 800, 420), outline=w, width=4)
    for j in range(1, 4):
        d.line((520 + j * 70, 290, 520 + j * 70, 420), fill=w, width=3)
    d.line((520, 350, 800, 350), fill=w, width=3)
    for j, t in enumerate(('A', 'B', 'C', 'D')):
        d.text((555 + j * 70, 320), t, font=f(34), fill=w, anchor='mm')
    for j, t in enumerate(('S', '42', '50', '58')):
        d.text((555 + j * 70, 386), t, font=f(34), fill=w, anchor='mm')
    d.text((250, 430), '21 800 kg   72 m3', font=f(40), fill=w)
    # worn: small holes in paint and board
    a = np.asarray(im).copy()
    a[..., 3] = (a[..., 3] * (noise(512, 1024, 120, 90) < .83)).astype('uint8')
    Image.fromarray(a).save(os.path.join(OUT, 'decal.png'))


def waggon(name, base, seed):
    """1536 x 1024: side (x -7 to 7, z .6 to 3.6 at 109 px/m), end, inside, underframe."""
    atlas = np.ones((1024, 1536, 3)) * rgb(base)
    s = Sheet(-7.046, 7.046, .5, 3.7, 109, base)
    def rusty(q, seed, low):
        h, w = q.h, q.w
        q.px *= (.82 + .36 * noise(h, w, 8, seed))[..., None]
        q.px = mix(q.px, '#8a4a2c', .7 * np.clip((noise(h, w, 34, seed + 1) - .52) * 3.2, 0, 1))
        q.px = mix(q.px, '#3a231b', .85 * np.clip((noise(h, w, 90, seed + 2) - .6) * 4, 0, 1))
        q.px = mix(q.px, '#1f1b19', .75 * noise(h, w, 130, seed + 3, (20, 1)) ** 1.8 * np.clip((q.b - .9) / 2.4, .2, 1))
        q.px = mix(q.px, '#4b3c2e', np.clip((low - q.b) * 1.3, 0, .8) * (.5 + .5 * noise(h, w, 20, seed + 4)))
        q.px += np.random.default_rng(seed).normal(0, 3, (h, w, 1))
    rusty(s, seed, 1.5)
    atlas[0:349, 0:1536] = s.px[:349, :1536]
    e = Sheet(-1.5, 1.5, .5, 3.7, 160, base)
    rusty(e, seed + 10, 1.5)
    atlas[349:861, 0:480] = e.px[:512, :480]
    i = Sheet(0, 6.6, 0, 3.2, 160, '#4a382d')  # inside: bare rust and coal dust
    rusty(i, seed + 20, .4)
    i.px = mix(i.px, '#1d1a19', .55)
    atlas[349:861, 480:1536] = i.px[:512, :1056]
    f = np.ones((163, 1536, 3)) * rgb('#3a3029')
    f = mix(f, RUST, .75 * noise(163, 1536, 24, seed + 30) ** 1.3)
    f *= (.75 + .5 * noise(163, 1536, 140, seed + 31))[..., None]
    atlas[861:1024] = f
    Image.fromarray(np.clip(atlas, 0, 255).astype('uint8')).save(os.path.join(OUT, name + '.jpg'), quality=86)


loco()
decals()
waggon('waggon_a', '#6e3527', 200)
waggon('waggon_b', '#4f2c24', 300)
print('train pictures in', OUT)


def coal():
    n = noise(256, 256, 26, 400) * .6 + noise(256, 256, 70, 401) * .5
    c = np.clip(26 + 34 * (n - .5) + rng.normal(0, 4, (256, 256)), 9, 92)
    glint = noise(256, 256, 120, 402) > .87
    im = np.stack([c * 1.03, c, c * .98], -1) + glint[..., None] * 34
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(os.path.join(OUT, 'coal.jpg'), quality=86)


coal()
