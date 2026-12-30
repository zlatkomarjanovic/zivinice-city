"""Uniforms of this town: foreign flags, names and English words on the source
textures are covered, Bosnian words take their place. Places in pixels of the
finished 2048 x 1024 colours. The words and plain badges are made up here, they
are not copies of official insignia."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

P, Z, H = 'POLICIJA', 'ZAŠTITA', 'HITNA POMOĆ'
WHITE, DARK, BLUE = (222, 224, 226), (20, 21, 24), (38, 58, 122)
# kind, box, turn in degrees counter-clockwise, words, ink, ground
PLACES = {
    'policajac1': [('flag', (121, 516, 183, 557), 0), ('disc', (839, 509, 899, 570), 0, P, BLUE)],
    'policajac2': [('text', (445, 199, 579, 251), 180, P, WHITE, DARK), ('text', (602, 566, 648, 591), 5, P, WHITE, DARK), ('text', (1446, 940, 1488, 963), 0, P, WHITE, DARK)],
    'policajac3': [('text', (394, 514, 470, 543), 8, P, WHITE, BLUE), ('text', (572, 576, 616, 594), 0, P, WHITE, BLUE), ('text', (131, 470, 176, 491), -4, P, WHITE, BLUE), ('text', (856, 467, 901, 484), 0, P, WHITE, BLUE), ('beret',)],
    'hitna1': [('text', (406, 291, 614, 344), 180, H, DARK, (205, 207, 206)), ('disc', (565, 499, 610, 558), 0, 'HITNA', BLUE), ('disc', (849, 526, 897, 584), 0, 'HITNA', BLUE)],
    'hitna2': [('text', (404, 289, 614, 344), 180, H, DARK, (205, 207, 206)), ('disc', (565, 499, 610, 558), 0, 'HITNA', BLUE), ('disc', (849, 526, 897, 584), 0, 'HITNA', BLUE)],
    'cuvar': [('disc', (130, 505, 191, 564), 0, Z, DARK), ('disc', (843, 505, 905, 564), 0, Z, DARK), ('text', (549, 463, 597, 483), 0, Z, DARK, WHITE)],
    'cuvarka': [('text', (441, 239, 585, 279), 180, Z, WHITE, DARK), ('text', (390, 482, 445, 509), -12, Z, WHITE, DARK), ('text', (1865, 481, 1923, 529), 0, Z, WHITE, DARK)],
}


def font(words, w, h):
    for size in range(int(h), 5, -1):
        f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', size)
        l, t, r, b = f.getbbox(words)
        if r - l <= w and b - t <= h:
            return f
    return f


def sign(kind, w, h, words, ink, ground):
    k = 6
    im = Image.new('RGBA', (w * k, h * k))
    d = ImageDraw.Draw(im)
    if kind == 'flag':
        # Flag of Bosnia and Herzegovina: blue, yellow triangle, a row of stars.
        d.rectangle((k, k * 4, (w - 1) * k, (h - 4) * k), fill=(10, 34, 120, 255), outline=(16, 18, 24, 255), width=k)
        a, b, t = w * k * .32, w * k * .8, k * 5
        d.polygon([(a, t), (b, t), (b, h * k - t)], fill=(236, 196, 30, 255))
        for i in range(7):
            x, y = a - k * 4 + i * (b - a) / 7, t + k * 2 + i * (h * k - 2 * t) / 7
            d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(235, 235, 235, 255))
        return im
    if kind == 'disc':
        m = (h - min(w, h)) * k // 2
        box = (k, m + k, w * k - k, h * k - m - k)
        d.ellipse(box, fill=(*ink, 255), outline=(*WHITE, 255), width=2 * k)
        ground, ink = ink, WHITE
        f = font(words, w * k * .74, h * k * .3)
    else:
        d.rectangle((k * 2, k * 2, (w - 2) * k, (h - 2) * k), fill=(*ground, 255), outline=(*ink, 255), width=k)
        f = font(words, w * k * .84, h * k * .62)
    l, t, r, b = f.getbbox(words)
    d.text((w * k / 2 - (l + r) / 2, h * k / 2 - (t + b) / 2), words, font=f, fill=(*ink, 255))
    return im


def cover(rgb, box):
    """Cloth from the four edges drawn together over the old mark."""
    x0, y0, x1, y1 = box
    a = rgb.astype('f4')
    h, w = y1 - y0, x1 - x0
    u, v = np.linspace(0, 1, w)[None, :, None], np.linspace(0, 1, h)[:, None, None]
    side = lambda s: s.mean(axis=1 if s.shape[1] == 4 else 0)
    l, r = side(a[y0:y1, x0 - 4:x0])[:, None], side(a[y0:y1, x1:x1 + 4])[:, None]
    t, b = side(a[y0 - 4:y0, x0:x1].swapaxes(0, 1))[None], side(a[y1:y1 + 4, x0:x1].swapaxes(0, 1))[None]
    p, q = np.minimum(u, 1 - u) + .02, np.minimum(v, 1 - v) + .02
    rgb[y0:y1, x0:x1] = (((l * (1 - u) + r * u) / p + (t * (1 - v) + b * v) / q) / (1 / p + 1 / q)).clip(0, 255)


def badges(name, colour):
    for kind, *rest in PLACES.get(name, []):
        rgb = colour[..., :3]
        if kind == 'beret':
            s = np.zeros(rgb.shape[:2], bool)
            s[566:, 1250:1664] = True
            a = rgb.astype('f4')
            s &= a[..., 0] > 1.7 * np.maximum(a[..., 1], a[..., 2])
            rgb[s] = (a[s] @ (.6, .3, .1))[:, None] * (.34, .42, .72)
            continue
        box, turn, words, ink, ground = (*rest, None, None, None)[:5]
        x0, y0, x1, y1 = box
        cover(rgb, box)
        w, h = x1 - x0, y1 - y0
        im = sign(kind, w, h if abs(turn) in (0, 180) else int(h * .72), words, ink, ground).rotate(turn, Image.BICUBIC, expand=turn % 180 != 0)
        im = np.asarray(im.resize((w, h), Image.LANCZOS), 'f4')
        m = im[..., 3:] / 255
        rgb[y0:y1, x0:x1] = (rgb[y0:y1, x0:x1] * (1 - m) + im[..., :3] * m).clip(0, 255)
