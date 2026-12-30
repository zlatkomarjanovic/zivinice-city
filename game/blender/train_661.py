"""ŽFBH 661 (EMD G16, built 1959 to 1972), number 267. Sources and estimates: train.md.
    blender -b --factory-startup --python-exit-code 1 -P blender/train_661.py"""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from train_lib import *
FACE, END, BOGIE, AXLE, R = 8.8, 9.235, 5.35, 1.83, .508
W, H = .86, 4.12  # half width and roof of the hoods


def paint(p, n, box):
    a = [abs(q) for q in n]
    if a[2] > .75 and n.z > 0:
        return (p.x + 9.309) * 110 / 2048, 1 - (512 + (1.4545 - p.y) * 110) / 2048
    if a[0] > .42 and abs(p.x) > 7.9:
        # Both noses are drawn as seen from the front.
        y, s = (p.y if n.x > 0 else -p.y), 0 if n.x > 0 else 720
        return (s + (min(1.49, max(-1.49, y)) + 1.5) * 240) / 2048, 1 - (832 + (4.65 - p.z) * 240) / 2048
    return (p.x + 9.309) * 110 / 2048, 1 - (4.655 - max(.02, p.z)) * 110 / 2048


def field(k):
    def f(p, n, box):
        a = max(range(3), key=lambda i: abs(n[i]))
        i, j = [(1, 2), (0, 2), (0, 1)][a]
        s = min(150, 520 / max(.01, box[i + 3] - box[i]), 250 / max(.01, box[j + 3] - box[j]))
        ox, oy = (box[0] * 97 + box[1] * 61) % max(1, 540 - (box[i + 3] - box[i]) * s), (box[1] * 53 + box[2] * 31) % max(1, 262 - (box[j + 3] - box[j]) * s)
        return (1448 + ox + (p[i] - box[i]) * s) / 2048, 1 - (840 + k * 279 + oy + (p[j] - box[j]) * s) / 2048
    return f


def build(d):
    skin = lambda: material('train_661', 'loco.jpg', rough=.52, metal=.05)
    F = {'paint': (skin, paint), 'dirt': (skin, field(0)), 'brown': (skin, field(1)), 'grey': (skin, field(2)), 'yellow': (skin, field(3)),
         'steel': (lambda: material('train_steel', colour='#8d8a86', rough=.34, metal=.9), None),
         'black': (lambda: material('train_black', colour='#141414', rough=.62), None),
         'glass': (lambda: material('train_glass', colour='#1c2a2c', rough=.06, metal=.1, alpha=.42), None),
         'lamp': (lambda: material('train_lamp', colour='#fff0c8', rough=.2, glow=2.2), None),
         'decal': (lambda: material('train_decal', 'decal.png', rough=.6, alpha='mask'), None)}
    b = Body(d, F)
    box, rod, tube = b.box, b.rod, b.tube
    # ---- frame and walkways
    box('paint', -FACE, -1.38, 1.25, FACE, 1.38, 1.75, .012)
    for k in (-1, 1):
        box('paint', k * (FACE - .06), -1.38, .7, k * FACE, 1.38, 1.76, .01)
        # plough: upright above, folded forward below, cut out under the hook
        for s in (-1, 1):
            q = [(k * FACE, s * .16, .72), (k * FACE, s * 1.36, .72), (k * (FACE + .04), s * 1.36, .42), (k * (FACE + .17), s * 1.24, .16), (k * (FACE + .2), s * .16, .16)]
            v = q + [(x - k * .015, y, z) for x, y, z in q]
            f = [(0, 1, 2, 4), (2, 3, 4), (5, 9, 7, 6), (7, 9, 8)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)]
            b.take(b.out(K.mesh('pl', v, f)), 'paint')
        box('paint', k * FACE, -.17, .32, k * (FACE + .12), .17, .68)
        b.buffers(FACE, END, k, 'dirt', 'black')
        b.coupling(FACE, k, 'dirt')
        if d:
            for s in (-1, 1):
                # air hose with its red cock, lifting eye, step irons and the yellow rails at the corner
                tube('black', [(k * FACE, s * .4, 1.0), (k * (FACE + .1), s * .4, 1.0), (k * (FACE + .2), s * .38, .8), (k * (FACE + .16), s * .34, .52), (k * (FACE + .1), s * .3, .46)], .022, 8)
                rod('yellow', (k * (FACE + .02), s * .4, 1.0), (k * (FACE + .12), s * .4, 1.0), .035, 8)
                for z, y in ((1.5, 1.05), (1.24, .56)):
                    tube('dirt', [(k * FACE, s * y, z + .07), (k * (FACE + .07), s * y, z + .05), (k * (FACE + .07), s * y, z - .05), (k * FACE, s * y, z - .07)], .017)
                x = FACE - .55
                tube('yellow', [(k * (x + .5), s * 1.41, .92), (k * (x + .5), s * 1.43, 1.2), (k * (x + .5), s * 1.41, 2.72), (k * (x + .5), s * .95, 2.82), (k * (x + .18), s * .87, 2.82)], .02)
                tube('yellow', [(k * (x - .18), s * 1.41, .92), (k * (x - .18), s * 1.43, 1.2), (k * (x - .18), s * 1.41, 2.72), (k * (x - .18), s * .87, 2.76)], .02)
                for j, z in enumerate((.42, .74, 1.06, 1.38)):
                    box('brown', k * (x - .16), s * 1.2, z, k * (x + .48), s * 1.4, z + .03, .004)
                for q in (-.18, .5):
                    box('dirt', k * (x + q) - .012, s * 1.18, .4, k * (x + q) + .012, s * 1.4, 1.3)
                tube('yellow', [(k * (FACE + .02), s * .7, .8), (k * (FACE + .09), s * .72, .8), (k * (FACE + .09), s * 1.2, .8), (k * (FACE + .02), s * 1.22, .8)], .012)
    # ---- hoods. The noses are folded sheet: a narrow middle and two sides that sweep back.
    top = [(-W, 1.74), (W, 1.74), (W, 3.84), (.74, 4.05), (.55, H), (-.55, H), (-.74, 4.05), (-W, 3.84)]
    b.prof('paint', top, 'X', (4.15 - 8.0) / 2, 12.15, .02)
    b.prof('paint', top, 'X', 7.05, 1.9, .02)
    for k in (-1, 1):
        ring = lambda i, z, c=0: [(k * x, y, z) for x, y in ((7.95, -W + i), (8.52, -W + i), (8.6, -W + .05 + i), (8.93 - c, -.17), (8.93 - c, .17), (8.6, W - .05 - i), (8.52, W - i), (7.95, W - i))]
        b.loft('paint', [ring(0, 1.74), ring(0, 3.9), ring(.05, 4.04, .05), ring(.2, H, .2)] if d else [ring(0, 1.74), ring(0, 4.1)])
        # chin below the nose
        low = [(k * x, y, z) for x, y, z in ((8.7, -.5, 1.62), (8.72, -.42, 1.56), (8.81, -.13, 1.45), (8.81, .13, 1.45), (8.72, .42, 1.56), (8.7, .5, 1.62))]
        hi = [(k * x, y, 1.75) for x, y in ((8.5, -W), (8.6, -W + .05), (8.93, -.17), (8.93, .17), (8.6, W - .05), (8.5, W))]
        b.loft('paint', [low, hi])
        slope = Vector((.66, .33 / 1, 0)).normalized()
        side = lambda y: 8.93 - (abs(y) - .17) * .5156
        for s in (-1, 1):
            n = (k * .889, s * .458, 0)
            b.plate('decal', (k * (side(.47) + .02), s * .478, 3.5), n, .5, .222, (8 / 1024, 144 / 512, 264 / 1024, 256 / 512))
            # marker lamps
            y = .53
            a = Vector((k * side(y), s * y, 2.17))
            if d:
                b.turn('paint', a - Vector((k * .05, 0, 0)), (k, 0, 0), [(.115, 0), (.115, .1), (.1, .13), (.08, .135), (.078, .11)], 18)
                b.turn('lamp', a + Vector((k * .045, 0, 0)), (k, 0, 0), [(.077, 0), (.07, .02), (.01, .032)], 16)
        if d:
            box('dirt', k * 8.9, -.125, 3.26, k * 8.965, .125, 3.77, .03, None, 2)
        for z in (3.4, 3.62):
            b.turn('steel', (k * 8.955, 0, z), (k, 0, 0), [(.106, 0), (.108, .03), (.094, .032), (.09, .012)], 20) if d else None
            b.turn('lamp', (k * 8.955, 0, z), (k, 0, 0), [(.092, .0), (.085, .018), (.01, .03)], 18)
        b.plate('decal', (k * 8.938, 0, 2.96), (k, 0, 0), .32, .357, (8 / 1024, 272 / 512, 217 / 1024, 505 / 512))
    # ---- cab: hollow, with real openings, seats, desk and a driver behind the glass
    outer = [(-1.38, 1.74), (1.38, 1.74), (1.38, 3.44), (.92, 4.0), (.7, 4.13), (-.7, 4.13), (-.92, 4.0), (-1.38, 3.44)]
    if d:
        o = K.extrude_profile('cab', outer, 2.1, None, 'X')
        o.location = (5.15, 0, 0)
        K.apply_transform(o)
        q = K.extrude_profile('in', [(y * .955, z + (.06 if z < 2 else -.05)) for y, z in outer], 2.0, None, 'X')
        q.location = (5.15, 0, 0)
        K.apply_transform(q)
        K.boolean(o, q)
        cuts = [(4.44, 1.2, 2.72, 5.08, 1.5, 3.38), (5.14, 1.2, 2.72, 5.78, 1.5, 3.38)]
        for s in (-1, 1):
            for x0, y0, z0, x1, y1, z1 in cuts:
                K.boolean(o, K.box('w', (x1 - x0, .4, z1 - z0), ((x0 + x1) / 2, s * 1.35, (z0 + z1) / 2)))
            for x in (4.1, 6.2):
                K.boolean(o, K.box('w', (.3, .36, .66), (x, s * 1.12, 3.05)))
        b.take(o, 'paint', .006)
        for s in (-1, 1):
            for x0, y0, z0, x1, y1, z1 in cuts:
                box('glass', x0, s * 1.352, z0, x1, s * 1.358, z1)
                for z in (z0, z1):
                    box('black', x0 - .02, s * 1.345, z - .022, x1 + .02, s * 1.4, z + .022)
                for x in (x0, x1):
                    box('black', x - .022, s * 1.345, z0, x + .022, s * 1.4, z1)
            for x, k in ((4.1, -1), (6.2, 1)):
                box('glass', x - k * .03, s * .94, 2.72, x - k * .024, s * 1.3, 3.38)
                for z in (2.72, 3.38):
                    box('black', x - k * .02, s * .92, z - .02, x + k * .022, s * 1.32, z + .02)
                for y in (.94, 1.3):
                    box('black', x - k * .02, s * y - .02, 2.72, x + k * .022, s * y + .02, 3.38)
                rod('black', (x + k * .03, s * 1.12, 3.4), (x + k * .03, s * 1.02, 2.95), .008, 6)
            # rain strip, arm rest, grab rails of the door, mirror
            box('paint', 4.38, s * 1.37, 3.41, 5.84, s * 1.46, 3.435, .004)
            box('black', 4.5, s * 1.38, 2.68, 5.74, s * 1.45, 2.7)
            for x in (4.22, 6.02):
                tube('yellow', [(x, s * 1.38, 1.95), (x, s * 1.45, 1.98), (x, s * 1.45, 3.1), (x, s * 1.38, 3.13)], .015)
        box('grey', 4.2, -1.3, 1.8, 6.1, 1.3, 1.86)
        box('grey', 5.7, .5, 1.86, 6.08, 1.28, 2.62, .02)
        box('grey', 4.2, -1.28, 1.86, 4.55, -.5, 2.6, .02)
        for x, y in ((5.1, .92), (5.2, -.92)):
            rod('black', (x, y, 1.86), (x, y, 2.25), .05, 10)
            box('black', x - .24, y - .23, 2.25, x + .22, y + .23, 2.34, .03)
            box('black', x - .28, y - .22, 2.34, x - .2, y + .22, 2.85, .03)
        coat, skinc = (lambda: material('train_coat', colour='#2c3b55', rough=.85), None), (lambda: material('train_skin', colour='#a97b61', rough=.7), None)
        b.fields.update(coat=coat, skin=skinc)
        b.turn('coat', (5.08, .92, 2.33), (0, 0, 1), [(.17, 0), (.2, .12), (.22, .42), (.2, .52), (.09, .58)], 14)
        b.turn('skin', (5.1, .92, 2.89), (0, 0, 1), [(.055, 0), (.06, .05), (.095, .1), (.105, .18), (.09, .26), (.03, .31)], 14)
        tube('coat', [(5.1, 1.12, 2.78), (5.15, 1.24, 2.58), (5.42, 1.22, 2.68)], .055, 8)
    else:
        b.prof('paint', outer, 'X', 5.15, 2.1)
        for s in (-1, 1):
            box('black', 4.44, s * 1.38, 2.72, 5.78, s * 1.385, 3.38)
        for x in (4.09, 6.21):
            for s in (-1, 1):
                box('black', x - .003, s * .94, 2.72, x + .003, s * 1.3, 3.38)
    # ---- engine room: doors, latches, louvres, radiator, lettering, rail
    for s in (-1, 1):
        if d == 2:
            for j in range(11):
                x = 1.62 - j * .78
                if -7.75 < x - .74 < -6 or x - .74 < -8:
                    continue
                box('paint', x - .75, s * W, 1.99, x - .03, s * (W + .016), 3.6, .006)
                for z in (2.25, 2.95, 3.4):
                    box('dirt', x - .73, s * (W + .012), z, x - .67, s * (W + .035), z + .05)
                for z in (2.12, 3.45):
                    rod('dirt', (x - .06, s * (W + .02), z), (x - .06, s * (W + .02), z + .09), .012, 6)
        if d:
            for x in (3.7, 3.14, 2.58, 2.02) + ((7.0,) if s > 0 else (7.0,)):
                z0, z1 = (2.05, 3.6) if x < 5 else (2.95, 3.75)
                box('black', x - .13, s * (W - .01), z0, x + .13, s * (W + .004), z1)
                box('paint', x - .16, s * W, z0 - .03, x - .13, s * (W + .03), z1 + .03)
                box('paint', x + .13, s * W, z0 - .03, x + .16, s * (W + .03), z1 + .03)
                n = round((z1 - z0) / (.075 if d == 2 else .2))
                for i in range(n):
                    z = z0 + (i + .5) * (z1 - z0) / n
                    box('paint', x - .13, s * (W + .004), z - .02, x + .13, s * (W + .03), z - .012, 0, (s * .6, 0, 0))
        box('black', -7.72, s * (W - .01), 2.1, -6.3, s * (W + .012), 3.62)
        if d:
            for z in (2.08, 3.62):
                box('paint', -7.76, s * W, z - .03, -6.26, s * (W + .045), z + .03, .005)
            for x in (-7.74, -7.0, -6.28):
                box('paint', x - .03, s * W, 2.08, x + .03, s * (W + .045), 3.62, .005)
            n = 26 if d == 2 else 9
            for i in range(n):
                z = 2.13 + i * 1.46 / n
                box('dirt', -7.72, s * (W + .012), z, -6.3, s * (W + .035), z + .012, 0, (s * .5, 0, 0))
            tube('yellow', [(3.9, s * W, 3.68), (3.9, s * (W + .08), 3.7), (-7.9, s * (W + .08), 3.7), (-7.9, s * W, 3.68)], .014)
            for j in range(1, 7):
                x = 3.9 - j * 1.68
                rod('yellow', (x, s * W, 3.7), (x, s * (W + .08), 3.7), .012, 6)
        # Both lines stand between the last louvre and the radiator, as on the photographs.
        b.plate('decal', (-.55, s * (W + .024), 3.02), (0, s, 0), 2.45, .62, (0, 0, 505 / 1024, 128 / 512))
        b.plate('decal', (5.15, s * 1.386, 2.14), (0, s, 0), 1.15, .3, (285 / 1024, 146 / 512, 640 / 1024, 238 / 512))
    # ---- roof: fans of the radiator, dynamic brake, exhausts, horns, lifting eyes
    if d:
        for x, r in ((-7.0, .6), (-5.6, .6), (-2.7, .56)):
            b.turn('paint', (x, 0, H - .02), (0, 0, 1), [(r + .06, 0), (r + .06, .1), (r + .03, .13), (r, .13), (r, .05), (.01, .05)], 32)
            for i in range(6):
                box('dirt', x - r * .93, -.045, H + .045, x + r * .93, .045, H + .055, 0, (.35, 0, i * PI / 6))
            rod('dirt', (x, 0, H), (x, 0, H + .1), .12, 14)
            for q in (.33, .66, .97):
                n = 18 if d == 2 else 10
                p = [(x + r * q * math.cos(2 * PI * i / n), r * q * math.sin(2 * PI * i / n), H + .125) for i in range(n + 1)]
                tube('dirt', p, .008, 4)
            for i in range(4):
                a = i * PI / 4
                rod('dirt', (x - r * math.cos(a), -r * math.sin(a), H + .118), (x + r * math.cos(a), r * math.sin(a), H + .118), .009, 5)
        box('paint', -4.7, -.5, H - .04, -3.6, .5, H + .07, .03, None, 2)
        for x in (-.9, .8):
            box('dirt', x - .3, -.17, H - .03, x + .3, .17, H + .19, .02)
            box('black', x - .25, -.12, H + .17, x + .25, .12, H + .195)
        for x in (-7.9, -1.8, 2.6, 3.8):
            for s in (-1, 1):
                tube('dirt', [(x - .06, s * .68, 4.04), (x - .05, s * .7, 4.17), (x + .05, s * .7, 4.17), (x + .06, s * .68, 4.04)], .014)
        rod('black', (5.5, -.25, 4.13), (5.5, -.25, 4.3), .03, 8)
        for k, y, l in ((1, -.35, .4), (1, -.2, .32), (-1, -.27, .34)):
            b.turn('dirt', (5.5 + k * .03, y, 4.32), (k, 0, 0), [(.02, 0), (.022, l * .6), (.05, l * .9), (.085, l), (.075, l), (.02, l * .7)], 14)
        rod('black', (4.6, .4, 4.12), (4.6, .4, 4.62), .006, 5)
        for i in range(4):  # seams of the roof sheets
            box('dirt', 3.4 - i * 1.0, -.55, H, 3.42 - i * 1.0, .55, H + .012)
    # ---- fuel tank, reservoirs, boxes and pipes below the frame
    b.prof('brown', [(-1.05, .32), (1.05, .32), (1.27, .55), (1.27, 1.12), (-1.27, 1.12), (-1.27, .55)], 'X', -.05, 4.3, .02)
    if d:
        for s in (-1, 1):
            for x in (-1.5, -.05, 1.4):
                box('dirt', x - .03, s * 1.27, .55, x + .03, s * 1.285, 1.12)
            rod('dirt', (-2.05, s * 1.16, 1.19), (1.95, s * 1.16, 1.19), .035, 8)
            rod('dirt', (.6, s * 1.27, .95), (.6, s * 1.36, .99), .06, 12)
            rod('steel', (-.7, s * 1.28, .62), (-.7, s * 1.28, 1.0), .018, 6)
            rod('brown', (2.25, s * 1.05, .92), (3.05, s * 1.05, .92), .2, 16, None, .02)
    # ---- bogies with three axles
    for k in (-1, 1):
        X = k * BOGIE
        for i in (-1, 0, 1):
            b.wheels(X + i * AXLE, R, 26, 'steel', 'dirt')
        box('dirt', X - 2.3, -.55, .5, X + 2.3, .55, .86) if d else None
        for s in (-1, 1):
            y = s * 1.05
            arch = [(-2.62, .74), (-2.62, .98), (-2.2, 1.06), (2.2, 1.06), (2.62, .98), (2.62, .74)]
            if d:
                for c in (AXLE, 0, -AXLE):
                    arch += [(c + .4, .64), (c + .3, .44), (c + .23, .44), (c + .23, .74), (c - .23, .74), (c - .23, .44), (c - .3, .44), (c - .4, .64)]
            else:
                arch += [(2.2, .4), (-2.2, .4)]
            o = K.extrude_profile('fr', [(X + a, z) for a, z in arch], .13, None, 'Y')
            o.location = (0, y, 0)
            b.take(o, 'brown', .012)
            for i in (-1, 0, 1):
                x = X + i * AXLE
                if not d:
                    box('dirt', x - .2, s * 1.0, .35, x + .2, s * 1.2, .68)
                    continue
                box('dirt', x - .19, s * .98, .36, x + .19, s * 1.17, .69, .02)
                b.turn('dirt', (x, s * 1.16, R), (0, s, 0), [(.15, 0), (.15, .05), (.12, .08), (.06, .09), (.01, .09)], 18)
                if d == 2:
                    for a in range(4):
                        q = a * PI / 2 + PI / 4
                        rod('steel', (x + .1 * math.cos(q), s * 1.23, R + .1 * math.sin(q)), (x + .1 * math.cos(q), s * 1.255, R + .1 * math.sin(q)), .014, 6)
                # coil springs on both sides of the box, brake hanger with its shoe
                for e in (-.52, .52):
                    if d == 2:
                        turns, m = 4, 6
                        tube('dirt', [(x + e + .075 * math.cos(2 * PI * j / m), s * 1.17 + .075 * math.sin(2 * PI * j / m), .66 + .3 * j / (turns * m)) for j in range(turns * m + 1)], .018, 5)
                        for z in (.645, .965):
                            rod('dirt', (x + e, s * 1.17, z - .015), (x + e, s * 1.17, z + .015), .11, 12)
                    else:
                        rod('dirt', (x + e, s * 1.17, .63), (x + e, s * 1.17, .98), .09, 8)
                    box('brown', x + e * 1.12 - .03, s * .69, .3, x + e * 1.12 + .03, s * .8, .72)
            if d:
                for e in (-.92, .92):
                    rod('dirt', (X + e - .24, s * 1.2, 1.02), (X + e + .16, s * 1.2, 1.02), .13, 16, None, .012)
                    rod('dirt', (X + e + .16, s * 1.2, 1.02), (X + e + .42, s * 1.2, .98), .025, 8)
                tube('black', [(X - 2.5, s * 1.16, .93), (X - 1.7, s * 1.22, 1.16), (X + 1.7, s * 1.22, 1.16), (X + 2.5, s * 1.16, .93)], .016, 6)
                for e in (-2.72, 2.72):  # sand pipes end before the outer wheels
                    tube('black', [(X + e, s * .98, 1.24), (X + e, s * .9, .6), (X + e * .93, s * .76, .14)], .02, 6)
                    box('brown', X + e - .13, s * .95, 1.0, X + e + .13, s * 1.25, 1.26, .02)
    return b


K.reset()
objs = [[build(d).done('train_661.lod%d' % i)] for i, d in enumerate((2, 1, 0))]
for i, o in enumerate(objs):
    print('LOD', i, K.triangles(o))
K.lods(objs)
K.export('train_661', title='ŽFBH 661-267 (EMD G16)', group='Željeznica', status='estimated')
