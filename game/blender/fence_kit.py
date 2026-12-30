"""Plot boundaries, gates and yard objects for family houses (fence_, gate_, yard_ prefixes).
Fence bays are 2.5 m long along +X with the origin on the ground at the start post. Gates are authored
closed with the origin at the hinge or the left end. Dimensions follow typical Bosnian practice (estimated)."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from house_lib import *

BAY = 2.5
DARK = 'metal_painted|#2f3336'


def post(b, x, h, mat=DARK, s=.08):
    b.box((s, s, h), (x, 0, h / 2), mat, .004)
    b.box((s + .02, s + .02, .03), (x, 0, h + .015), mat, .003)


def plinth(b, h=.35, t=.16):
    b.box((BAY, t, h), (BAY / 2, 0, h / 2), 'plaster_white|#fffdf6', .01)


def metal_panel(detail):
    """Concrete plinth with steel pickets between square posts, 1.5 m high."""
    b = B(detail)
    plinth(b, .4)
    for x in (0, BAY):
        post(b, x, 1.5)
    b.box((BAY, .04, .04), (BAY / 2, 0, 1.42), DARK, .004)
    b.box((BAY, .04, .04), (BAY / 2, 0, .5), DARK, .004)
    n = int(BAY / .1) if detail else 8
    for i in range(1, n):
        x = i * BAY / n
        b.box((.02, .02, .98), (x, 0, .95), DARK, 0)
        if detail:
            b.prof([(-.012, 0), (.012, 0), (0, .06)], .02, DARK, 'X', (x, 0, 1.44)) if False else None
    return b


def wrought(detail):
    """Wrought iron fence with scroll fill, low plinth, 1.4 m."""
    b = B(detail)
    plinth(b, .25, .2)
    for x in (0, BAY):
        post(b, x, 1.45, 'iron_black', .09)
    for z in (.32, 1.3):
        b.box((BAY, .03, .035), (BAY / 2, 0, z), 'iron_black', .003)
    n = 18 if detail else 8
    for i in range(1, n):
        x = i * BAY / n
        b.box((.016, .016, 1.0), (x, 0, .8), 'iron_black', 0)
        b.box((.03, .03, .06), (x, 0, 1.34), 'iron_black', 0, rot=(0, math.pi / 4, 0))
    if detail:
        for i in range(0, n, 3):
            x = (i + 1.5) * BAY / n
            b.box((.2, .012, .012), (x, 0, .75), 'iron_black', 0, rot=(0, .6, 0))
            b.box((.2, .012, .012), (x, 0, .75), 'iron_black', 0, rot=(0, -.6, 0))
    return b


def timber(detail):
    """Painted timber picket fence 1.1 m with two rails."""
    b = B(detail)
    for x in (0, BAY):
        b.box((.1, .1, 1.2), (x, 0, .6 - .1), 'wood_natural', .006)
    for z in (.3, .8):
        b.box((BAY, .04, .07), (BAY / 2, .05, z), 'wood_natural', .004)
    n = 20 if detail else 8
    for i in range(1, n):
        x = i * BAY / n
        b.box((.075, .02, 1.0), (x, -.01, .5 - .1 + .15), 'wood_painted|#e9e4d6', .003)
    return b


def planks(detail):
    """Solid timber plank fence 1.8 m, common at back plots."""
    b = B(detail)
    for x in (0, BAY):
        b.box((.12, .12, 1.9), (x, 0, .95), 'wood_natural', .006)
    for z in (.3, 1.0, 1.6):
        b.box((BAY, .05, .08), (BAY / 2, .06, z), 'wood_natural', .004)
    n = 14 if detail else 6
    for i in range(n):
        b.box((BAY / n - .006, .025, 1.75), ((i + .5) * BAY / n, -.01, .9), 'wood_planks', .003)
    return b


def chainlink(detail):
    """Galvanised chain link on tube posts, 1.5 m."""
    b = B(detail)
    for x in (0, BAY):
        b.cyl(.025, 1.6, (x, 0, .8), GALV, (0, 0, 0), 10)
    for z in (.05, .75, 1.5):
        b.box((BAY, .015, .015), (BAY / 2, 0, z), GALV, 0)
    if detail:
        step = .12
        n = int(BAY / step)
        for i in range(-int(1.5 / step), n + 1):
            x0 = i * step
            # two diagonals clipped to the panel
            for sgn in (1, -1):
                xa, xb = max(0, x0), min(BAY, x0 + sgn * 0 + 1.45)
                if xb - xa < .05:
                    continue
                L = (xb - xa) * math.sqrt(2)
                b.box((.008, .008, L), ((xa + xb) / 2, 0, .05 + (xb - xa) / 2 if sgn > 0 else 1.5 - (xb - xa) / 2),
                      GALV, 0, rot=(0, sgn * math.pi / 4, 0)) if (xb - xa) > 0 and False else None
        for i in range(0, 14):
            b.box((.006, .006, 1.45), (i * BAY / 13 + 0.0, 0, .78), GALV, 0)
    else:
        for z in (.4, .8, 1.15):
            b.box((BAY, .01, .01), (BAY / 2, 0, z), GALV, 0)
    return b


def blockwall(detail):
    """Plastered concrete block wall 1.5 m with a coping, pier at the start."""
    b = B(detail)
    b.box((BAY, .2, 1.5), (BAY / 2, 0, .75), 'plaster_white|#fffdf6', .008)
    b.box((BAY + .02, .26, .06), (BAY / 2, 0, 1.53), 'plaster_white|#fffdf6', .006)
    b.box((.3, .3, 1.7), (0, 0, .85), 'plaster_white|#fffdf6', .01)
    b.box((.36, .36, .06), (0, 0, 1.73), 'plaster_white|#fffdf6', .006)
    return b


def gate_sliding(detail):
    """Sliding metal gate leaf 4.0 m, 1.6 m high, on a rail; origin at the left end on the ground."""
    b = B(detail)
    L = 4.0
    b.box((L, .06, .08), (L / 2, 0, .22), DARK, .004)
    b.box((L, .06, .08), (L / 2, 0, 1.58), DARK, .004)
    for x in (.04, L - .04):
        b.box((.08, .06, 1.44), (x, 0, .9), DARK, .004)
    n = 36 if detail else 10
    for i in range(1, n):
        b.box((.03, .025, 1.3), (i * L / n, 0, .9), 'metal_painted|#4a5258', 0)
    b.box((L, .03, .05), (L / 2, 0, .9), DARK, 0)
    if detail:
        for x in (.5, L - .5):
            b.cyl(.05, .04, (x, 0, .05), 'steel', (math.pi / 2, 0, 0), 12)
    b.box((L + .6, .05, .05), (L / 2 + .3, 0, .03), 'steel', 0)
    return b


def gate_swing(detail):
    """Double swing gate 3.6 m (two leaves of 1.8 m), 1.5 m high; origin at the centre on the ground."""
    b = B(detail)
    for s in (-1, 1):
        x0 = s * 1.8
        b.box((1.78, .05, .07), (s * .9, 0, .3), DARK, .004)
        b.box((1.78, .05, .07), (s * .9, 0, 1.45), DARK, .004)
        for x in (s * .03, s * 1.77):
            b.box((.06, .05, 1.2), (x, 0, .88), DARK, .004)
        n = 14 if detail else 6
        for i in range(1, n):
            b.box((.025, .02, 1.1), (s * (i * 1.78 / n), 0, .88), 'metal_painted|#4a5258', 0)
        b.box((1.7, .02, .03), (s * .9, 0, .88), DARK, 0, rot=(0, -s * .1, 0)) if False else None
    return b


def gate_wicket(detail):
    """Pedestrian gate 1.0 m x 1.4 m, origin at the hinge side on the ground."""
    b = B(detail)
    b.box((1.0, .05, .06), (.5, 0, .3), DARK, .004)
    b.box((1.0, .05, .06), (.5, 0, 1.38), DARK, .004)
    for x in (.03, .97):
        b.box((.05, .05, 1.1), (x, 0, .84), DARK, .004)
    n = 9 if detail else 4
    for i in range(1, n):
        b.box((.02, .02, 1.0), (i * 1.0 / n, 0, .84), 'metal_painted|#4a5258', 0)
    b.box((.08, .02, .04), (.85, -.03, .95), 'steel', .003)
    return b


def pillar(detail):
    """Plastered gate pillar 0.4 x 0.4 x 1.9 m with cap and a small lamp."""
    b = B(detail)
    b.box((.4, .4, 1.8), (0, 0, .9), 'plaster_white|#fffdf6', .01)
    b.box((.5, .5, .08), (0, 0, 1.84), 'plaster_white|#fffdf6', .008)
    b.box((.36, .36, .06), (0, 0, 1.91), 'plaster_white|#fffdf6', .006)
    b.box((.24, .24, .2), (0, 0, 2.04), 'plaster_white|#fffdf6', .006) if detail else None
    b.box((.45, .45, .25), (0, 0, .125), 'plaster_white|#fffdf6', .01)
    return b


# ---- yard objects -------------------------------------------------------------------------------
def firewood(detail):
    """Stack of split firewood 1.8 x 0.6 x 1.2 m on pallets with a plank back."""
    b = B(detail)
    b.box((1.8, .6, .12), (0, 0, .06), 'wood_planks', .005)
    b.box((1.8, .04, 1.2), (0, .3, .72), 'wood_planks', .005)
    rows, cols = (9, 18) if detail else (6, 9)
    import random
    rnd = random.Random(3)
    for r in range(rows):
        for c in range(cols):
            x = -.88 + (c + .5) * 1.76 / cols
            z = .15 + (r + .5) * 1.05 / rows
            rad = .045 + rnd.random() * .015
            b.cyl(rad, .56, (x, 0, z), 'wood_natural', (math.pi / 2, 0, 0), 8 if detail else 5)
    for x in (-.9, .9):
        b.box((.05, .5, 1.2), (x, 0, .72), 'wood_planks', .004)
    b.box((1.9, .7, .05), (0, 0, 1.38), 'metal_corrugated', .004, rot=(.12, 0, 0))
    return b


def shed(detail):
    """Garden or summer kitchen shed 2.6 x 2.2 m, plank walls and a mono-pitch sheet roof."""
    b = B(detail)
    W, D = 2.6, 2.2
    b.box((W, D, .15), (0, 0, .075), 'plaster_white|#fffdf6', .008)
    b.box((W - .1, D - .1, 2.1), (0, 0, 1.2), 'wood_planks', .006)
    b.prof([(-D / 2 - .3, 2.1), (D / 2 + .25, 2.45), (D / 2 + .25, 2.5), (-D / 2 - .3, 2.15)], W + .5, 'metal_corrugated', 'X', (0, 0, 0))
    b.box((.9, .06, 1.85), (-.5, -D / 2 + .03, 1.07), 'wood_painted|#5b3b24', .006)
    b.box((.6, .05, .6), (.7, -D / 2 + .03, 1.4), 'house_interior', 0)
    b.box((.7, .06, .08), (.7, -D / 2 + .01, 1.72), 'wood_painted|#5b3b24', .005)
    b.box((.7, .06, .08), (.7, -D / 2 + .01, 1.08), 'wood_painted|#5b3b24', .005)
    return b


def pergola(detail):
    """Vine pergola 3.2 x 3.2 m, timber posts and beams with a few vine stems."""
    b = B(detail)
    for x in (-1.5, 1.5):
        for y in (-1.5, 1.5):
            b.box((.12, .12, 2.5), (x, y, 1.25), 'wood_painted|#4a3a2c', .006)
    for y in (-1.5, 1.5):
        b.box((3.4, .14, .16), (0, y, 2.5), 'wood_painted|#4a3a2c', .006)
    n = 9 if detail else 4
    for i in range(n):
        b.box((.07, 3.4, .08), (-1.5 + i * 3 / (n - 1), 0, 2.62), 'wood_painted|#4a3a2c', .003)
    return b


def table_set(detail):
    """Plastic garden table with four chairs."""
    b = B(detail)
    b.box((1.0, 1.0, .05), (0, 0, .74), 'plastic|#e9e9e5', .01)
    b.cyl(.05, .72, (0, 0, .36), 'plastic|#e9e9e5', (0, 0, 0), 10)
    b.box((.6, .6, .04), (0, 0, .03), 'plastic|#e9e9e5', .01)
    for rot in range(4):
        a = rot * math.pi / 2
        x, y = math.cos(a) * .75, math.sin(a) * .75
        b.box((.46, .46, .04), (x, y, .45), 'plastic|#f1f1ee', .01, rot=(0, 0, a))
        for dx, dy in ((-.19, -.19), (.19, -.19), (-.19, .19), (.19, .19)):
            c, s = math.cos(a), math.sin(a)
            b.box((.04, .04, .43), (x + dx * c - dy * s, y + dx * s + dy * c, .215), 'plastic|#f1f1ee', .004)
        bx, by = x + math.cos(a) * .22, y + math.sin(a) * .22
        b.box((.04, .44, .45), (bx, by, .7), 'plastic|#f1f1ee', .008, rot=(0, 0, a))
    return b


def turned(b, profile, mat, n, at=(0, 0)):
    """Body of revolution from (radius, height) pairs, bottom to top."""
    verts = [(at[0] + r * math.cos(2 * math.pi * j / n), at[1] + r * math.sin(2 * math.pi * j / n), z) for r, z in profile for j in range(n)]
    faces = [(k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j) for k in range(len(profile) - 1) for j in range(n)]
    b.poly(verts, faces, mat)


def clothesline(detail):
    """Two steel posts 4 m apart with three lines and some washing."""
    b = B(detail)
    for x in (-2, 2):
        b.cyl(.03, 2.1, (x, 0, 1.05), GALV, (0, 0, 0), 14 if detail else 8)
        b.cyl(.021, .8, (x, 0, 2.05), GALV, (math.pi / 2, 0, 0), 12 if detail else 6)
    for y in (-.35, 0, .35):
        b.cyl(.004, 4, (0, y, 2.04), 'rubber', (0, math.pi / 2, 0), 5 if detail else 3)
    cols = ['#e8e2d4', '#a3b8c9', '#c88c74', '#f2f2f0', '#7d8f6b']
    if detail:
        # Cloth folded over the line: both halves hang in soft folds that open towards the hem.
        nx, nz = 10, 4
        for i, c in enumerate(cols):
            x0, w, verts, faces = -1.85 + i * .75, .5, [], []
            drops = [.75, .58, .4, .22, .06, 0, .06, .2, .36, .54]
            for r, d in enumerate(drops):
                half = -1 if r < 5 else 1 if r > 5 else 0
                for k in range(nx + 1):
                    u = k / nx
                    wave = .032 * d / .75 * math.sin(u * 17 + i * 1.9) + .012 * math.sin(u * 7 + i)* d
                    verts.append((x0 + w * u + .02 * d * math.sin(i + u * 3), half * (.006 + .02 * d) + wave, 2.046 - d * (1 + .03 * math.sin(u * 9 + i))))
            m = nx + 1
            for r in range(len(drops) - 1):
                for k in range(nx):
                    a = r * m + k
                    faces.append((a, a + 1, a + m + 1, a + m))
            n0 = len(verts)
            verts += [(x, y + .004, z) for x, y, z in verts]
            faces += [tuple(n0 + q for q in reversed(g)) for g in faces]
            b.poly(verts, faces, 'fabric_awning|' + c)
    return b


def pot(detail):
    """Terracotta flower pot with a shrub."""
    b = B(detail)
    n = 24 if detail else 12
    turned(b, [(.02, .004), (.15, 0), (.158, .012), (.2, .36), (.226, .366), (.23, .378), (.23, .414), (.222, .425), (.205, .425), (.196, .39)], 'roof_tile_red', n)
    b.cyl(.2, .03, (0, 0, .398), 'earth', (0, 0, 0), n)
    if detail:
        # Bent, pointed leaves around the middle, both sides closed by a second sheet.
        for k in range(16):
            a, l, w = k * 2.39996, .24 + .1 * ((k * .618) % 1), .03 + .012 * ((k * .382) % 1)
            out, up = .5 + .5 * ((k * .71) % 1), .28 + .12 * ((k * .27) % 1)
            verts = []
            for t, q in ((0, .35), (.35, 1), (.7, .8), (1, .04)):
                r, z = .03 + l * out * t * t * .9 + .03 * t, .41 + up * (t - .28 * t * t * out)
                for e in (-1, 0, 1):
                    verts.append((math.cos(a) * r - math.sin(a) * w * q * e, math.sin(a) * r + math.cos(a) * w * q * e, z + (.008 * q if e else 0)))
            faces = [(j * 3 + e, j * 3 + e + 1, j * 3 + e + 4, j * 3 + e + 3) for j in range(3) for e in (0, 1)]
            n0 = len(verts)
            verts += [(x, y, z - .002) for x, y, z in verts]
            faces += [tuple(n0 + q for q in reversed(g)) for g in faces]
            b.poly(verts, faces, 'leaf_litter|#4c7a3a')
    return b


def bin_(detail):
    """120 litre wheelie bin."""
    b = B(detail)
    b.box((.48, .55, .85), (0, 0, .5), 'plastic|#2f4f3a', .03, 2)
    b.box((.5, .58, .05), (0, 0, .95), 'plastic|#27432f', .02, 2)
    for x in (-.2, .2):
        b.cyl(.1, .04, (x, .25, .1), 'rubber', (0, math.pi / 2, 0), 22 if detail else 12, None, .006 if detail else 0)
    if detail:
        b.cyl(.014, .44, (0, .31, .93), 'plastic|#27432f', (0, math.pi / 2, 0), 12)
    return b


def barrel(detail):
    """Blue plastic water barrel 200 litres: rolled rims, two rolling hoops, sunken lid with a bung."""
    b = B(detail)
    blue, dark = 'plastic|#2f5a8a', 'plastic|#1f3e63'
    if detail:
        turned(b, [(.265, .02), (.284, .028), (.288, .05), (.274, .072), (.276, .29), (.28, .3), (.29, .312), (.29, .33), (.28, .342), (.277, .352),
                   (.277, .59), (.28, .6), (.29, .612), (.29, .63), (.28, .642), (.276, .652), (.274, .85), (.288, .87), (.288, .892), (.28, .9), (.262, .9), (.256, .876), (.001, .87)], blue, 28)
        for x in (-.15, .15):
            b.cyl(.035, .022, (x, 0, .884), dark, (0, 0, 0), 14, .031)
    else:
        b.cyl(.284, .88, (0, 0, .46), blue, (0, 0, 0), 12)
    return b


def main():
    L = lambda n, f, t, g: export_lods(n, f, t, g)
    G = 'Ograde i dvorišta'
    L('fence_metal', metal_panel, 'Ograda metalna sa sokl', G)
    L('fence_wrought', wrought, 'Kovana ograda', G)
    L('fence_timber', timber, 'Drvena ograda', G)
    L('fence_planks', planks, 'Ograda od dasaka', G)
    L('fence_chainlink', chainlink, 'Pletena žica', G)
    L('fence_blockwall', blockwall, 'Zidana ograda', G)
    L('gate_sliding', gate_sliding, 'Klizna kapija', G)
    L('gate_swing', gate_swing, 'Dvokrilna kapija', G)
    L('gate_wicket', gate_wicket, 'Pješačka kapija', G)
    L('gate_pillar', pillar, 'Stup kapije', G)
    L('yard_firewood', firewood, 'Drva za ogrjev', G)
    L('yard_shed', shed, 'Šupa / ljetna kuhinja', G)
    L('yard_pergola', pergola, 'Pergola', G)
    L('yard_table_set', table_set, 'Baštenski sto sa stolicama', G)
    L('yard_clothesline', clothesline, 'Konopac za veš', G)
    L('yard_pot', pot, 'Saksija', G)
    L('yard_bin', bin_, 'Kanta za smeće', G)
    L('yard_barrel', barrel, 'Bure za vodu', G)


main()
