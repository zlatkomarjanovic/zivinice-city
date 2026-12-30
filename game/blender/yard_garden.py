"""Garden things behind family houses: beds with crops, greenhouse, doghouse, grill, bench, compost, coop,
well, trampoline, swing, vine on the pergola, wheelbarrow (yard_ prefix). Front faces -Y, origin on the
ground at the middle. Sizes follow common Bosnian gardens (estimated)."""
import math, os, random, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from house_lib import *

G = 'Ograde i dvorišta'
SOIL, WOOD, DARKWOOD = 'soil_field', 'wood_planks', 'wood_painted|#5b3b24'
pi = math.pi


def leaves(b, sheets, mat, both=True):
    """sheets: lists of rows of points [(l, m, r), ...], each a bent leaf."""
    v, f = [], []
    for rows in sheets:
        n0, w = len(v), len(rows[0])
        for row in rows:
            v += row
        for k in range(len(rows) - 1):
            for e in range(w - 1):
                q = (n0 + k * w + e, n0 + k * w + e + 1, n0 + (k + 1) * w + e + 1, n0 + (k + 1) * w + e)
                f.append(q)
                if both:
                    f.append(tuple(len_off + 0 for len_off in reversed(q)))
    if both:
        # Second sides need corners of their own, or the normals cancel out.
        n = len(v)
        v2 = v + [(x, y, z - .002) for x, y, z in v]
        f = [q if i % 2 == 0 else tuple(n + c for c in q) for i, q in enumerate(f)]
        v = v2
    b.poly(v, f, mat)


def leaf(x, y, z, a, length, width, rise, droop, steps=3):
    rows, c, s = [], math.cos(a), math.sin(a)
    for k in range(steps + 1):
        t = k / steps
        r, h = length * t, z + rise * t - droop * t * t
        w = width * (.25 + 1.5 * t) * (1 - t) ** .6 if t < 1 else width * .05
        w = max(w, width * .05)
        rows.append([(x + c * r - s * w, y + s * r + c * w, h), (x + c * r, y + s * r, h - w * .25), (x + c * r + s * w, y + s * r - c * w, h)])
    return rows


def ridge(b, detail):
    """Raked soil 3 x 1.05 m with two ridges."""
    nx, prof = (14, [(-.55, -.03), (-.42, .05), (-.27, .13), (-.12, .06), (0, .02), (.12, .06), (.27, .13), (.42, .05), (.55, -.03)]) if detail else (1, [(-.55, -.03), (-.27, .13), (0, .02), (.27, .13), (.55, -.03)])
    rnd, v, f, m = random.Random(5), [], [], len(prof)
    for i in range(nx + 1):
        for y, z in prof:
            j = (rnd.random() - .5) * .035 if detail else 0
            v.append((-1.55 + 3.1 * i / nx, y + j, z + j * .6))
    for i in range(nx):
        for k in range(m - 1):
            a = i * m + k
            f.append((a, a + m, a + m + 1, a + 1))
    b.poly(v, f, SOIL)


def soil(detail):
    """The raked rows alone. What grows on them is drawn by the season (yard-season.js)."""
    b = B(detail)
    ridge(b, detail)
    return b


def bed(crop):
    def build(detail):
        b, rnd, sheets = B(detail), random.Random(len(crop) * 7), []
        step = {'leek': .15, 'sprout': .2, 'cabbage': .42, 'tomato': .45, 'onion': .16, 'potato': .34, 'corn': .3, 'beans': .5}[crop]
        n = int(2.9 / step)
        tone = {'leek': '#6b8f6c', 'sprout': '#7fae52', 'cabbage': '#7f9d78', 'tomato': '#4d7038', 'onion': '#6f9a55', 'potato': '#557a3c', 'corn': '#6c9440', 'beans': '#5b8a3f'}[crop]
        red = []
        for y in (-.27, .27):
            for i in range(n):
                x, a0, k = -1.45 + (i + .5) * 2.9 / n, rnd.random() * 6.28, .85 + rnd.random() * .3
                if crop == 'cabbage':
                    m = 9 if detail else 4
                    for q in range(m):
                        sheets.append(leaf(x, y, .13, a0 + q * 2.4, .2 * k * (1 - .3 * (q % 3) / 2), .1 * k, .08 + .09 * (q % 3), .05, 3 if detail else 1))
                    if detail:
                        b.cyl(.085 * k, .13, (x, y, .22), 'plastic|#a9c08e', (0, 0, 0), 9, .04)
                elif crop == 'leek':
                    b.cyl(.016, .14, (x, y, .18), 'plastic|#dfe6cf', (0, 0, 0), 6 if detail else 3)
                    for q in range(5 if detail else 2):
                        sheets.append(leaf(x, y, .2, a0 + (q % 2) * pi + q * .15, .22 * k, .018 if detail else .035, .26 * k, .12, 3 if detail else 1))
                elif crop == 'sprout':
                    for q in range(4 if detail else 2):
                        sheets.append(leaf(x, y, .12, a0 + q * 1.6, .08 * k, .018 if detail else .03, .09, .03, 2 if detail else 1))
                elif crop == 'onion':
                    for q in range(4 if detail else 1):
                        sheets.append(leaf(x, y, .12, a0 + q * 1.7, .1 * k, .008 if detail else .03, .34 * k, .06, 2 if detail else 1))
                elif crop == 'potato':
                    for q in range(10 if detail else 3):
                        sheets.append(leaf(x + (rnd.random() - .5) * .1, y, .12 + .05 * (q % 3), a0 + q * 2.4, .2 * k, .055 if detail else .1, .2 * k, .13, 2 if detail else 1))
                elif crop == 'corn':
                    if detail:
                        b.cyl(.013, 1.5 * k, (x, y, .1 + .75 * k), 'plastic|#86a052', (0, 0, 0), 5, .006)
                    for q in range(8 if detail else 3):
                        h = .3 + (q * .15 if detail else q * .4)
                        sheets.append(leaf(x, y, h * k, a0 + q * 2.9, .5 * k, .03 if detail else .05, .3, .42, 4 if detail else 1))
                else:
                    tall = (1.35 if crop == 'tomato' else 1.8) * k
                    b.cyl(.012, tall + .15, (x, y, tall / 2 + .1), 'wood_natural', (0, 0, 0), 5 if detail else 3)
                    m = (18 if crop == 'tomato' else 22) if detail else 5
                    for q in range(m):
                        h = .2 + tall * .82 * q / m
                        sheets.append(leaf(x, y, h, a0 + q * 2.4, .2 * k, .045 if detail else .1, .05, .1, 2 if detail else 1))
                    if crop == 'tomato' and detail:
                        for q in range(5):
                            a = q * 2.1 + a0
                            red.append((x + .09 * math.cos(a), y + .09 * math.sin(a), .35 + q * .16))
        leaves(b, sheets, 'plastic|' + tone)
        for q in red:
            b.cyl(.03, .05, q, 'plastic|#b8321f', (0, 0, 0), 7, .018)
        return b
    return build


def greenhouse(detail):
    """Film tunnel 3 x 5 m on steel hoops with an open door at the front."""
    b = B(detail)
    n, m = (14, 6) if detail else (6, 2)
    arc = [(1.45 * math.cos(pi * k / n), .75 * (0 if k in (0, n) else 1) + 1.35 * math.sin(pi * k / n) if k not in (0, n) else 0) for k in range(n + 1)]
    arc = [(x, .1 + 2.05 * math.sin(pi * k / n) ** .72) for k, (x, _) in enumerate(arc)]
    v, f = [], []
    for j in range(m + 1):
        for x, z in arc:
            v.append((x, -2.4 + 4.8 * j / m, z))
    w = n + 1
    for j in range(m):
        for k in range(n):
            a = j * w + k
            f.append((a, a + 1, a + w + 1, a + w))
    c = len(v)
    v.append((0, 2.4, .1))
    for k in range(n):
        f.append((c, m * w + k + 1, m * w + k))
    q = len(v)
    v += [(x, y, z - .01) for x, y, z in v]
    f += [tuple(q + i for i in reversed(t)) for t in f]
    b.poly(v, f, 'house_poly')
    for j in range(m + 1):
        for k in range(n):
            (x, z), (u, t) = arc[k], arc[k + 1]
            l = math.hypot(u - x, t - z)
            b.box((l, .03, .03), ((x + u) / 2, -2.4 + 4.8 * j / m, (z + t) / 2), GALV, 0, rot=(0, -math.atan2(t - z, u - x), 0))
    for x in (-1.45, 1.45):
        b.box((.06, 4.9, .16), (x, 0, .08), WOOD, .004)
    for x in (-.45, .45):
        b.box((.05, .05, 1.95), (x, -2.4, .98), WOOD, .003)
    b.box((.95, .05, .05), (0, -2.4, 1.95), WOOD, .003)
    if detail:
        s = []
        for y in (-.85, .85):
            for i in range(9):
                yy = -2 + i * .5
                b.cyl(.01, 1.5, (y, yy, .8), 'wood_natural', (0, 0, 0), 4)
                for q in range(9):
                    s.append(leaf(y, yy, .2 + q * .15, q * 2.4 + i, .22, .06, .05, .1, 2))
        leaves(b, s, 'plastic|#4d7038')
    return b


def doghouse(detail):
    b = B(detail)
    b.box((.95, 1.15, .08), (0, 0, .1), WOOD, .004)
    b.box((.06, 1.1, .72), (-.44, 0, .5), WOOD, .004)
    b.box((.06, 1.1, .72), (.44, 0, .5), WOOD, .004)
    b.box((.9, .05, .72), (0, .52, .5), WOOD, .004)
    for x in (-.32, .32):
        b.box((.26, .05, .72), (x, -.52, .5), WOOD, .004)
    b.box((.4, .05, .2), (0, -.52, .76), WOOD, .004)
    b.box((.8, .02, .6), (0, -.3, .5), INTERIOR, 0)
    for y in (-.52, .52):
        b.poly([(-.47, y, .86), (.47, y, .86), (0, y, 1.2)], [(0, 1, 2), (2, 1, 0)], WOOD)
    for s in (-1, 1):
        b.box((.68, 1.4, .035), (s * .27, 0, 1.04), 'metal_corrugated|#8a4a38', .003, rot=(0, s * .62, 0))
    if detail:
        b.cyl(.13, .07, (.75, -.7, .035), GALV, (0, 0, 0), 18, .15)
        for i in range(12):
            b.box((.045, .018, .012), (.52 + .03 * math.sin(i), -.45 - i * .04, .012), 'steel', 0, rot=(0, 0, 1.5 + (i % 2) * .5))
    return b


def grill(detail):
    """Brick garden grill with a chimney hood, 1.4 m wide."""
    b = B(detail)
    R = 'brick_red'
    b.box((1.5, .85, .1), (0, 0, .05), 'concrete', .01)
    for x in (-.6, .6):
        b.box((.22, .7, .82), (x, 0, .5), R, .006)
    b.box((1.42, .74, .09), (0, 0, .94), 'concrete', .01)
    for x in (-.6, .6):
        b.box((.2, .62, .55), (x, .04, 1.26), R, .006)
    b.box((1.2, .12, .55), (0, .3, 1.26), R, .006)
    b.poly([(-.72, -.28, 1.54), (.72, -.28, 1.54), (.72, .37, 1.54), (-.72, .37, 1.54), (-.19, -.02, 2.0), (.19, -.02, 2.0), (.19, .34, 2.0), (-.19, .34, 2.0)],
           [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)], R)
    b.box((.38, .36, .6), (0, .16, 2.28), R, .006)
    b.box((.48, .46, .06), (0, .16, 2.61), 'concrete', .006)
    b.box((.96, .5, .03), (0, 0, 1.0), 'metal_rusty', 0)
    if detail:
        for i in range(17):
            b.cyl(.005, .5, (-.44 + i * .055, -.02, 1.14), 'steel', (pi / 2, 0, 0), 6)
        for y in (-.26, .22):
            b.cyl(.007, .98, (0, y, 1.14), 'steel', (0, pi / 2, 0), 6)
        rnd = random.Random(2)
        for i in range(14):
            b.cyl(.045, .42, (-.36 + (i % 6) * .14, .02, .16 + (i // 6) * .1), 'wood_natural', (pi / 2, 0, rnd.random() * .2), 7)
    return b


def bench(detail):
    """Plank bench with a back, 1.6 m."""
    b = B(detail)
    for i in range(3):
        b.box((1.6, .125, .035), (0, -.18 + i * .14, .45), WOOD, .005)
    for i in range(2):
        b.box((1.6, .03, .12), (0, .21 + i * .03, .64 + i * .17), WOOD, .005, rot=(-.16, 0, 0))
    for x in (-.65, .65):
        b.box((.07, .07, .44), (x, -.17, .22), DARKWOOD, .004)
        b.box((.07, .07, .9), (x, .2, .45), DARKWOOD, .004, rot=(-.08, 0, 0))
        b.box((.06, .42, .06), (x, 0, .4), DARKWOOD, .004)
    return b


def compost(detail):
    b, rnd = B(detail), random.Random(4)
    for x in (-.55, .55):
        for y in (-.55, .55):
            b.box((.08, .08, .95), (x, y, .47), DARKWOOD, .004)
    for i in range(5):
        for s in (-1, 1):
            b.box((1.2, .025, .12), (0, s * .6, .14 + i * .17), WOOD, .003)
            b.box((.025, 1.2, .12), (s * .6, 0, .14 + i * .17), WOOD, .003)
    n = 7 if detail else 3
    v = [(-.56 + 1.12 * i / n, -.56 + 1.12 * j / n, .5 + .24 * math.sin(pi * i / n) * math.sin(pi * j / n) + rnd.random() * .07) for j in range(n + 1) for i in range(n + 1)]
    b.poly(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], 'leaf_litter|#8a7452')
    return b


def coop(detail):
    """Hen house 1.3 m with a wire run of 1.4 m beside it."""
    b = B(detail)
    for x in (-1.3, -.1):
        for y in (-.5, .5):
            b.box((.07, .07, .5), (x, y, .25), DARKWOOD, .004)
    b.box((1.3, 1.1, .95), (-.7, 0, .95), WOOD, .006)
    b.box((1.6, 1.5, .04), (-.7, 0, 1.52), 'metal_corrugated', .003, rot=(.14, 0, 0))
    b.box((.3, .02, .38), (-.35, -.56, .72), INTERIOR, 0)
    b.box((.5, .03, .6), (-.95, -.56, 1.0), DARKWOOD, .004)
    b.box((.26, .95, .03), (-.35, -.98, .27), WOOD, .003, rot=(.55, 0, 0))
    for x in (0, 1.4):
        for y in (-.65, .65):
            b.box((.05, .05, 1.2), (x, y, .6), DARKWOOD, .003)
    for z in (.05, 1.18):
        for y in (-.65, .65):
            b.box((1.45, .04, .04), (.7, y, z), DARKWOOD, .002)
        b.box((.04, 1.3, .04), (1.4, 0, z), DARKWOOD, .002)
    n = 14 if detail else 4
    for i in range(1, n):
        for y in (-.65, .65):
            b.box((.006, .006, 1.15), (1.4 * i / n, y, .6), GALV, 0)
        b.box((.006, .006, 1.15), (1.4, -.65 + 1.3 * i / n, .6), GALV, 0)
        for y in (-.65, .65):
            b.box((1.4, .006, .006), (.7, y, 1.15 * i / n), GALV, 0)
    return b


def well(detail):
    """Garden well: concrete ring, roof on two posts, winch and bucket."""
    b, n = B(detail), 26 if detail else 12
    b.cyl(.62, .8, (0, 0, .4), 'concrete_weathered', (0, 0, 0), n)
    b.cyl(.68, .08, (0, 0, .83), 'concrete', (0, 0, 0), n)
    b.cyl(.5, .02, (0, 0, .88), WOOD, (0, 0, 0), n)
    for x in (-.6, .6):
        b.box((.1, .1, 1.25), (x, 0, 1.45), DARKWOOD, .005)
    for s in (-1, 1):
        b.box((1.7, .78, .05), (0, s * .32, 2.12), 'roof_tile_red', .004, rot=(-s * .62, 0, 0))
    b.cyl(.075, 1.15, (0, 0, 1.55), 'wood_natural', (0, pi / 2, 0), 12)
    b.cyl(.012, .3, (.72, 0, 1.45), 'steel', (0, 0, 0), 6)
    b.cyl(.012, .16, (.8, 0, 1.31), 'steel', (0, pi / 2, 0), 6)
    b.cyl(.005, .45, (.1, 0, 1.3), 'rubber', (0, 0, 0), 5)
    b.cyl(.11, .22, (.1, 0, .99), GALV, (0, 0, 0), 14, .14)
    return b


def trampoline(detail):
    b, n = B(detail), 32 if detail else 14
    b.cyl(1.32, .015, (0, 0, .72), 'rubber', (0, 0, 0), n)
    for k in range(n):
        a, c = 2 * pi * k / n, 2 * pi / n
        b.box((.3, 1.52 * c * 1.02, .05), (1.49 * math.cos(a), 1.49 * math.sin(a), .73), 'fabric_awning|#2f63a0', 0, rot=(0, 0, a))
    for k in range(6):
        a = k * pi / 3
        x, y = 1.6 * math.cos(a), 1.6 * math.sin(a)
        b.cyl(.021, 2.5, (x, y, 1.25), GALV, (0, 0, 0), 8 if detail else 5)
        b.cyl(.045, 1.75, (x, y, 1.62), 'plastic|#2f63a0', (0, 0, 0), 8 if detail else 5)
    m = 72 if detail else 18
    for k in range(m):
        a = 2 * pi * k / m
        b.box((.005, .005, 1.65), (1.58 * math.cos(a), 1.58 * math.sin(a), 1.58), 'rubber', 0)
    for z in ([.95, 1.2, 1.45, 1.7, 1.95, 2.2, 2.4] if detail else [2.4]):
        for k in range(n):
            a, l = 2 * pi * (k + .5) / n, 2 * 1.58 * math.sin(pi / n)
            b.box((.006, l, .006), (1.575 * math.cos(a), 1.575 * math.sin(a), z), 'rubber', 0, rot=(0, 0, a))
    return b


def swing(detail):
    b, red = B(detail), 'metal_painted|#b3392c'
    for x in (-1.2, 1.2):
        for s in (-1, 1):
            b.cyl(.025, 2.2, (x, s * .45, 1.02), red, (s * .42, 0, 0), 10 if detail else 6)
        b.cyl(.018, .95, (x, 0, .9), red, (pi / 2, 0, 0), 8 if detail else 5)
    b.cyl(.028, 2.5, (0, 0, 2.03), red, (0, pi / 2, 0), 10 if detail else 6)
    for c, tone in ((-.5, '#2a6bb0'), (.5, '#e0b02c')):
        for x in (-.2, .2):
            b.cyl(.006, 1.55, (c + x, 0, 1.25), GALV, (0, 0, 0), 5)
        b.box((.46, .2, .035), (c, 0, .47), 'plastic|' + tone, .01)
    return b


def vine(detail):
    """Bare stems and canes of a vine on a pergola of 3.2 m."""
    b, rnd = B(detail), random.Random(9)
    for x, y in ((-1.45, 1.4), (1.45, 1.4)):
        for k in range(5):
            b.cyl(.032 - k * .004, .56, (x + .05 * math.sin(k * 2), y + .04 * math.cos(k * 1.7), .26 + k * .5), 'bark_oak', (.12 * math.sin(k), .12 * math.cos(k * 2), 0), 7 if detail else 4)
    for i in range(14 if detail else 5):
        x, a = -1.5 + 3 * i / (13 if detail else 4), (rnd.random() - .5) * .25
        b.cyl(.011, 3.1, (x, 0, 2.6 + rnd.random() * .05), 'bark_oak', (pi / 2, 0, a), 5 if detail else 3)
    return b


def vine_leaf(detail):
    """Leaves and grapes over the same pergola."""
    b, rnd, s = B(detail), random.Random(9), []
    for i in range(420 if detail else 70):
        x, y = (rnd.random() - .5) * 3.4, (rnd.random() - .5) * 3.4
        hang = rnd.random() < .16
        if hang:
            y = rnd.choice((-1.62, 1.62))
        z = 2.62 + rnd.random() * .16 - (rnd.random() * .55 if hang else 0)
        k = 1 if detail else 2.3
        s.append(leaf(x, y, z, rnd.random() * 6.28, .2 * k, .085 * k, .03 - .1 * hang, .06, 2 if detail else 1))
    leaves(b, s, 'plastic|#64893f')
    if detail:
        for i in range(12):
            x, y = (rnd.random() - .5) * 2.7, (rnd.random() - .5) * 2.7
            for q in range(3):
                b.cyl(.05 - q * .014, .075, (x, y, 2.42 - q * .065), 'plastic|#3b2748', (0, 0, q), 7, .042 - q * .012)
    return b


def wheelbarrow(detail):
    b, g = B(detail), 'metal_painted|#3f6b4a'
    b.poly([(-.2, -.28, .3), (.2, -.28, .3), (.2, .22, .3), (-.2, .22, .3), (-.31, -.5, .62), (.31, -.5, .62), (.31, .42, .56), (-.31, .42, .56)],
           [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3), (0, 1, 2, 3)], g)
    for x in (-.22, .22):
        b.cyl(.016, 1.45, (x, .25, .36), GALV, (pi / 2 - .16, 0, 0), 8)
        b.cyl(.014, .34, (x, .3, .17), GALV, (.2, 0, 0), 8)
        b.cyl(.022, .13, (x, .95, .47), 'rubber', (pi / 2 - .16, 0, 0), 8)
    b.cyl(.18, .075, (0, -.58, .18), 'rubber', (0, pi / 2, 0), 24 if detail else 12)
    b.cyl(.09, .08, (0, -.58, .18), GALV, (0, pi / 2, 0), 14 if detail else 8)
    return b


for crop, title in (('cabbage', 'kupus'), ('tomato', 'paradajz'), ('onion', 'luk'), ('potato', 'krompir'), ('corn', 'kukuruz'), ('beans', 'grah'), ('leek', 'praziluk'), ('sprout', 'mlade biljke')):
    export_lods('yard_crop_' + crop, bed(crop), 'Red, ' + title, G)
export_lods('yard_bed_soil', soil, 'Gredica', G)
export_lods('yard_vine_leaf', vine_leaf, 'Lišće loze', G)
for name, build, title in (('greenhouse', greenhouse, 'Plastenik'), ('doghouse', doghouse, 'Kućica za psa'), ('grill', grill, 'Zidani roštilj'), ('bench', bench, 'Klupa pred kućom'),
                           ('compost', compost, 'Kompost'), ('coop', coop, 'Kokošinjac'), ('well', well, 'Bunar'), ('trampoline', trampoline, 'Trampolin'), ('swing', swing, 'Ljuljačka'),
                           ('vine', vine, 'Loza na pergoli'), ('wheelbarrow', wheelbarrow, 'Kolica')):
    export_lods('yard_' + name, build, title, G)
