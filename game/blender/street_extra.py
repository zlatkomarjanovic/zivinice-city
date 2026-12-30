"""Small street things: notice board, letter box, concrete planter, hydrant, street bench with planter gap (prop_ prefix).
Front faces -Y, origin on the ground at the middle. Sizes follow common municipal furniture (estimated)."""
import math, os, random, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from house_lib import *

G = 'Ulica'
pi = math.pi
GREEN = 'metal_painted|#2f4a3c'


def notice_board(detail):
    """Board for notices and obituaries on two posts under a small roof, 1.5 m wide."""
    b, rnd = B(detail), random.Random(6)
    for x in (-.78, .78):
        b.box((.08, .08, 2.15), (x, 0, 1.07), GREEN, .006)
        b.cyl(.09, .03, (x, 0, .015), 'steel', (0, 0, 0), 12)
    b.box((1.5, .05, 1.1), (0, 0, 1.42), 'wood_planks|#b79a72', .004)
    for z in (.85, 1.99):
        b.box((1.56, .08, .06), (0, 0, z), GREEN, .005)
    for s in (-1, 1):
        b.box((1.85, .3, .025), (0, s * .12, 2.22), 'metal_corrugated|#5b2f28', .003, rot=(-s * .5, 0, 0))
    k = 0
    for row in range(3):
        x = -.68
        while x < .55:
            w, h = rnd.choice(((.21, .29), (.21, .29), (.29, .21), (.15, .21)))
            tone = rnd.choice(('#f3f1ea', '#eeeade', '#f3f1ea', '#e9e2b8', '#cfe0ea'))
            z = 1.78 - row * .34 + (rnd.random() - .5) * .04
            if rnd.random() < .85:
                b.box((w, .004, h), (x + w / 2, -.0285 - k % 3 * .0015, z), 'plastic|' + tone, 0, rot=(0, (rnd.random() - .5) * .09, 0))
                if detail:
                    for i in range(5):
                        b.box((w * (.75 if i else .5), .002, .012), (x + w / 2, -.033 - k % 3 * .0015, z + h * .34 - i * h * .16), 'plastic|#33363a', 0)
            x += w + .03 + rnd.random() * .05
            k += 1
    return b


def letterbox(detail):
    """Yellow letter box on a post, 1.45 m to the top."""
    b, Y = B(detail), 'metal_painted|#e5b417'
    b.cyl(.035, 1.0, (0, .02, .5), 'steel', (0, 0, 0), 12)
    b.cyl(.13, .025, (0, .02, .0125), 'steel', (0, 0, 0), 16)
    b.box((.42, .3, .56), (0, 0, 1.12), Y, .025, 3)
    b.box((.45, .34, .05), (0, 0, 1.42), Y, .02, 2)
    b.box((.3, .02, .035), (0, -.152, 1.31), 'rubber', 0)
    b.box((.34, .05, .02), (0, -.17, 1.345), Y, .004, rot=(.35, 0, 0))
    b.box((.3, .008, .26), (0, -.152, 1.03), 'metal_painted|#f2cf55', .004)
    b.box((.2, .005, .09), (0, -.158, 1.08), 'plastic|#f3f1ea', 0)
    b.cyl(.014, .02, (.11, -.16, .95), 'steel', (pi / 2, 0, 0), 10)
    return b


def planter(detail):
    """Round concrete planter with low flowers, 0.95 m across."""
    b, rnd, n = B(detail), random.Random(3), 28 if detail else 12
    b.cyl(.36, .5, (0, 0, .25), 'concrete_weathered', (0, 0, 0), n, .475)
    b.cyl(.49, .06, (0, 0, .51), 'concrete', (0, 0, 0), n)
    b.cyl(.42, .03, (0, 0, .535), 'soil_field', (0, 0, 0), n)
    v, f = [], []
    for i in range(130 if detail else 26):
        a, r = rnd.random() * 2 * pi, .39 * math.sqrt(rnd.random())
        x, y, t, l = r * math.cos(a), r * math.sin(a), rnd.random() * 2 * pi, .16 + rnd.random() * .1
        w = .035 if detail else .08
        z, q = .54, len(v)
        c, s = math.cos(t), math.sin(t)
        v += [(x - s * w, y + c * w, z), (x + s * w, y - c * w, z), (x + c * l * .7, y + s * l * .7, z + l)]
        v += [(a_, b_, c_ - .001) for a_, b_, c_ in v[q:q + 3]]
        f += [(q, q + 1, q + 2), (q + 5, q + 4, q + 3)]
    b.poly(v, f, 'plastic|#5c8a43')
    for i in range(34 if detail else 9):
        a, r = rnd.random() * 2 * pi, .38 * math.sqrt(rnd.random())
        b.cyl(.012, .03, (r * math.cos(a), r * math.sin(a), .73 + rnd.random() * .06), 'plastic|' + rnd.choice(('#c8332e', '#c8332e', '#e6a52b', '#f0e9e0')), (rnd.random() - .5, rnd.random() - .5, 0), 7, .042)
    return b


def hydrant(detail):
    """Red pillar hydrant, 0.95 m."""
    b, R, n = B(detail), 'metal_painted|#a82a22', 18 if detail else 10
    b.cyl(.15, .04, (0, 0, .02), R, (0, 0, 0), n)
    b.cyl(.085, .72, (0, 0, .38), R, (0, 0, 0), n)
    b.cyl(.11, .09, (0, 0, .72), R, (0, 0, 0), n)
    b.cyl(.11, .1, (0, 0, .815), R, (0, 0, 0), n, .05)
    b.cyl(.025, .06, (0, 0, .89), 'steel', (0, 0, 0), 5)
    for s in (-1, 1):
        b.cyl(.045, .13, (s * .13, 0, .6), R, (0, pi / 2, 0), 12)
        b.cyl(.055, .035, (s * .2, 0, .6), 'steel', (0, pi / 2, 0), 8)
    b.cyl(.055, .13, (0, -.13, .56), R, (pi / 2, 0, 0), 12)
    b.cyl(.067, .035, (0, -.2, .56), 'steel', (pi / 2, 0, 0), 8)
    return b


for name, build, title in (('notice_board', notice_board, 'Oglasna ploča'), ('letterbox', letterbox, 'Poštansko sanduče'), ('planter', planter, 'Žardinjera'), ('hydrant', hydrant, 'Hidrant')):
    export_lods('prop_' + name, build, title, G)
