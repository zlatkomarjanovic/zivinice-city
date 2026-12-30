"""Two open coal waggons: train_wagon_a (four axles, Eas kind, 14.04 m) and train_wagon_b (two axles, 10 m).
Sources and estimates: train.md.
    blender -b --factory-startup --python-exit-code 1 -P blender/train_waggons.py"""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from train_lib import *
import random
from mathutils import noise as mnoise
P = 109


def build(d, kind):
    A = kind == 'a'
    END, HALF, FLOOR, TOP, R = (7.02, 6.4, 1.24, 3.2, .46) if A else (5.0, 4.38, 1.24, 2.86, .5)
    W = 1.38

    def skin(p, n, box):
        a = [abs(q) for q in n]
        if a[0] > .7:
            return (p.y + 1.5) * 160 / 1536, 1 - (349 + (3.7 - p.z) * 160) / 1024
        return (p.x + 7.046) * P / 1536, 1 - min(348, (3.7 - p.z) * P) / 1024

    def inside(p, n, box):
        u = p.y + 1.5 if abs(n.x) > .7 else abs(p.x)
        return (486 + min(6.5, u) * 160) / 1536, 1 - (349 + (3.7 - p.z) * 160) / 1024

    def under(p, n, box):
        a = max(range(3), key=lambda i: abs(n[i]))
        i, j = [(1, 2), (0, 2), (0, 1)][a]
        s = min(110, 1500 / max(.01, box[i + 3] - box[i]), 150 / max(.01, box[j + 3] - box[j]))
        ox = (box[0] * 97 + box[1] * 61) % max(1, 1510 - (box[i + 3] - box[i]) * s)
        oy = (box[1] * 53 + box[2] * 31) % max(1, 155 - (box[j + 3] - box[j]) * s)
        return (10 + ox + (p[i] - box[i]) * s) / 1536, 1 - (865 + oy + (p[j] - box[j]) * s) / 1024

    m = lambda: material('train_waggon_' + kind, 'waggon_%s.jpg' % kind, rough=.86)
    b = Body(d, {'skin': (m, skin), 'in': (m, inside), 'under': (m, under),
                 'coal': (lambda: material('train_coal', 'coal.jpg', rough=.74), lambda p, n, box: (p.x / 1.7, p.y / 1.7)),
                 'steel': (lambda: material('train_steel', colour='#8d8a86', rough=.34, metal=.9), None),
                 'black': (lambda: material('train_black', colour='#141414', rough=.62), None),
                 'decal': (lambda: material('train_decal', 'decal.png', rough=.6, alpha='mask'), None)})
    box, rod, tube = b.box, b.rod, b.tube
    # ---- body: sheet walls with an inner face, floor, top rail
    for s in (-1, 1):
        box('skin', -HALF, s * (W - .012), FLOOR, HALF, s * W, TOP)
        box('in', -HALF, s * (W - .03), FLOOR, HALF, s * (W - .012), TOP) if d else None
        box('skin', -HALF, s * (W - .05), TOP - .03, HALF, s * (W + .07), TOP + .07, .012)
        box('skin', -HALF, s * (W - .06), FLOOR - .16, HALF, s * (W + .07), FLOOR + .02, .01)
        box('skin', s * HALF, -W, FLOOR, s * (HALF - .012), W, TOP + .0)
        box('in', s * (HALF - .012), -W, FLOOR, s * (HALF - .03), W, TOP) if d else None
        box('skin', s * (HALF - .05), -W - .02, TOP - .03, s * (HALF + .07), W + .02, TOP + .07, .012)
    box('under', -HALF, -W, FLOOR - .06, HALF, W, FLOOR)
    # ---- ribs, doors, end posts
    doors = (-3.2, 3.2) if A else (0,)
    n = 12 if A else 8
    for s in (-1, 1):
        for i in range(n + 1):
            x = -HALF + .06 + (2 * HALF - .12) * i / n
            if any(abs(x - q) < .86 for q in doors):
                continue
            if d:
                b.prof('skin', [(x - .075, s * W), (x + .075, s * W), (x + .045, s * (W + .085)), (x - .045, s * (W + .085))], 'Z', (FLOOR + TOP) / 2, TOP - FLOOR, .008)
            else:
                box('skin', x - .06, s * W, FLOOR, x + .06, s * (W + .08), TOP)
        for q in doors:
            for e in (-.94, .94):
                box('skin', q + e - .07, s * W, FLOOR, q + e + .07, s * (W + .1), TOP, .01)
            if d:
                for e in (-1, 1):  # two leaves with a frame, a pressed panel, hinges and the locking bar
                    x0, x1 = q + e * .03, q + e * .86
                    z0, z1 = FLOOR + .08, TOP - .1
                    box('skin', x0, s * W, z0, x1, s * (W + .02), z1, .004)
                    for z in (z0, (z0 + z1) / 2, z1 - .07):
                        box('skin', x0, s * (W + .02), z, x1, s * (W + .045), z + .07, .006)
                    for x in (x0, x1 - e * .07):
                        box('skin', x, s * (W + .02), z0, x + e * .07, s * (W + .045), z1, .006)
                    for z in (z0 + .22, z1 - .3):
                        rod('under', (q + e * .88, s * (W + .06), z), (q + e * .88, s * (W + .06), z + .13), .022, 8)
                        box('under', q + e * .88, s * (W + .045), z + .02, q + e * .58, s * (W + .058), z + .1)
                rod('under', (q, s * (W + .075), FLOOR - .04), (q, s * (W + .075), TOP - .04), .02, 8)
                box('under', q - .2, s * (W + .06), FLOOR + .62, q + .2, s * (W + .1), FLOOR + .67, .006)
        if d:
            # small hooks for ropes along the frame, label frame, lettering
            for i in range(n):
                x = -HALF + .06 + (2 * HALF - .12) * (i + .5) / n
                tube('under', [(x - .05, s * (W + .07), FLOOR - .07), (x - .04, s * (W + .11), FLOOR - .1), (x + .04, s * (W + .11), FLOOR - .1), (x + .05, s * (W + .07), FLOOR - .07)], .009, 5)
            # Each sign sits in the middle of a panel between two ribs.
            mid = lambda i: -HALF + .06 + (2 * HALF - .12) * (i + .5) / n
            x, x2 = (mid(6), mid(5)) if A else (mid(0), mid(1))
            w = .84
            last = 416 if A else 332  # the letters Eas belong to the long waggon only
            b.plate('decal', (x, s * (W + .006), FLOOR + 1.12), (0, s, 0), w, w * (last - 286) / 270, (246 / 1024, 286 / 512, 516 / 1024, last / 512))
            b.plate('decal', (x2, s * (W + .006), FLOOR + .62), (0, s, 0), w, w * 140 / 290, (515 / 1024, 285 / 512, 805 / 1024, 425 / 512))
            if A:
                b.plate('decal', (x, s * (W + .006), FLOOR + .55), (0, s, 0), w, w * 50 / 350, (246 / 1024, 428 / 512, 596 / 1024, 478 / 512))
    for k in (-1, 1):
        for y in (-.98, -.33, .33, .98):
            box('skin', k * HALF, y - .05, FLOOR, k * (HALF + .08), y + .05, TOP, .008)
        for y in (-W, W):
            box('skin', k * (HALF - .06), y - .05, FLOOR - .1, k * (HALF + .06), y + .05, TOP + .04, .01)
        for z in (FLOOR + .66, FLOOR + 1.3):
            box('skin', k * HALF, -W, z, k * (HALF + .045), W, z + .08, .006) if z < TOP - .2 else None
        # ---- end beam with buffers, hook, hose, steps and grips for the shunter
        box('under', k * (HALF - .02), -1.32, .84, k * (HALF + .14), 1.32, 1.22, .01)
        b.buffers(HALF + .14, END, k, 'under', 'black')
        b.coupling(HALF + .14, k, 'under')
        if d:
            tube('black', [(k * (HALF + .14), .34, .96), (k * (HALF + .28), .34, .96), (k * (HALF + .36), .32, .74), (k * (HALF + .3), .28, .5)], .024, 7)
            for s in (-1, 1):
                x = k * (HALF - .3)
                for q in (-.17, .17):
                    rod('under', (x + q, s * 1.36, 1.1), (x + q, s * 1.36, .46), .014, 6)
                box('under', x - .19, s * 1.24, .44, x + .19, s * 1.4, .47, .004)
                tube('under', [(k * (HALF + .08), s * 1.2, 1.6), (k * (HALF + .14), s * 1.2, 1.6), (k * (HALF + .14), s * 1.2, 2.1), (k * (HALF + .08), s * 1.2, 2.1)], .012, 5)
    # ---- frame, brake gear and valve below
    for s in (-1, 1):
        box('under', -HALF, s * .5, .92, HALF, s * .58, 1.2)
        if A and d:  # fish-bellied sole bars
            b.prof('under', [(-HALF, 1.1), (HALF, 1.1), (HALF, .94), (3.1, .94), (2.2, .66), (-2.2, .66), (-3.1, .94), (-HALF, .94)], 'Y', s * 1.24, .05, .006)
        elif d:
            box('under', -HALF, s * 1.2, .9, HALF, s * 1.28, 1.12)
    if d:
        rod('under', (-.6, .2, .84), (.5, .2, .84), .17, 16, None, .02)
        rod('under', (1.0, -.25, .86), (1.5, -.25, .86), .14, 14, None, .015)
        rod('under', (-HALF + .3, 0, .72), (HALF - .3, 0, .72), .02, 6)
        tube('under', [(-HALF, .34, .96), (-1, .34, .98), (1, .34, .98), (HALF, .34, .96)], .018, 6)
        b.turn('under', (-.3, 1.36, .86), (0, 1, 0), [(.16, 0), (.16, .015), (.02, .015), (.02, .04)], 14)
        b.turn('under', (-.3, -1.36, .86), (0, -1, 0), [(.16, 0), (.16, .015), (.02, .015), (.02, .04)], 14)
    # ---- wheels
    if A:
        for k in (-1, 1):
            X = k * 4.5
            for e in (-.9, .9):
                b.wheels(X + e, R, 24, 'steel', 'under')
            box('under', X - .16, -1.1, .5, X + .16, 1.1, .86, .015) if d else None
            for s in (-1, 1):
                y = s * 1.02
                f = [(X - 1.28, .5), (X - 1.28, .72), (X - .5, .8), (X + .5, .8), (X + 1.28, .72), (X + 1.28, .5), (X + .62, .52), (X + .42, .3), (X - .42, .3), (X - .62, .52)]
                b.prof('under', f, 'Y', y, .11, .012)
                for e in (-.9, .9):
                    box('under', X + e - .16, s * .96, .33, X + e + .16, s * 1.16, .62, .02)
                    if d:
                        b.turn('under', (X + e, s * 1.15, R), (0, s, 0), [(.12, 0), (.12, .04), (.08, .06), (.01, .06)], 14)
                        for q in (-.24, .24):
                            rod('under', (X + e + q, s * 1.08, .42), (X + e + q, s * 1.08, .66), .065, 10)
                        box('under', X + e * .47 - .03, s * .68, .24, X + e * .47 + .03, s * .8, .62)
    else:
        for x in (-2.7, 2.7):
            b.wheels(x, R, 26, 'steel', 'under')
            for s in (-1, 1):
                y = s * 1.06
                box('under', x - .17, s * .97, R - .16, x + .17, s * 1.2, R + .15, .02)
                if not d:
                    continue
                b.turn('under', (x, s * 1.19, R), (0, s, 0), [(.13, 0), (.13, .04), (.09, .06), (.01, .06)], 14)
                b.prof('under', [(x - .42, 1.0), (x + .42, 1.0), (x + .24, .3), (x + .17, .3), (x + .17, .72), (x - .17, .72), (x - .17, .3), (x - .24, .3)], 'Y', s * .99, .025)
                for i in range(5):  # leaf spring over the box
                    l = .62 - i * .11
                    z = .7 + i * .024
                    tube('under', [(x - l, s * 1.1, z + .13 * (l / .62) ** 2), (x - l * .5, s * 1.1, z + .035 * (l / .62) ** 2), (x, s * 1.1, z), (x + l * .5, s * 1.1, z + .035 * (l / .62) ** 2), (x + l, s * 1.1, z + .13 * (l / .62) ** 2)], .02, 4)
                box('under', x - .06, s * 1.04, .66, x + .06, s * 1.16, .84, .008)
                for e in (-.66, .66):
                    box('under', x + e - .04, s * 1.05, .8, x + e + .04, s * 1.15, 1.0)
                for e in (-.56, .56):
                    box('under', x + e - .03, s * .68, .3, x + e + .03, s * .8, .72)
    # ---- coal: two or three heaps under the loader, lower at the walls
    nx, ny = ((56 if A else 40), 14) if d == 2 else (24, 7) if d else (8, 3)
    X, Y = HALF - .035, W - .035
    v, f = [], []
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = -X + 2 * X * i / nx, -Y + 2 * Y * j / ny
            e = (1 - (abs(y) / Y) ** 2.2) * (1 - (abs(x) / X) ** 8)
            z = TOP - .34 + e * (.3 + .16 * math.cos(x * (1.55 if A else 1.9) + (0 if A else 1)))
            z += .1 * mnoise.noise(Vector((x * 1.3, y * 1.3, 3 if A else 9))) + (.055 * mnoise.noise(Vector((x * 4.1, y * 4.1, 5))) if d else 0)
            if d == 2 and 0 < i < nx and 0 < j < ny:
                z += .06 * abs(mnoise.noise(Vector((x * 9, y * 9, 1))))
            v.append((x, y, z))
    q = ny + 1
    f = [(i * q + j, (i + 1) * q + j, (i + 1) * q + j + 1, i * q + j + 1) for i in range(nx) for j in range(ny)]
    b.take(K.mesh('coal', v, f), 'coal', sharp=28, weighted=False)
    if d == 2:  # lumps that lie loose on top
        rnd = random.Random(12 if A else 5)
        for _ in range(46 if A else 32):
            i, j = rnd.randrange(2, nx - 1), rnd.randrange(2, ny - 1)
            c = Vector(v[i * q + j]) + Vector((0, 0, .02))
            r = rnd.uniform(.05, .12)
            ring = [(c.x + r * math.cos(a * 1.257 + r * 40), c.y + r * .8 * math.sin(a * 1.257 + r * 40), c.z - .035) for a in range(5)]
            o = b.out(K.mesh('k', ring + [(c.x + r * .2, c.y, c.z + r * .3)], [(0, 1, 2, 3, 4)] + [(a, (a + 1) % 5, 5) for a in range(5)]))
            b.take(o, 'coal', sharp=10, weighted=False)
    return b


for kind, title in (('a', 'Otvoreni teretni vagon, četiri osovine (vrsta Eas)'), ('b', 'Otvoreni teretni vagon, dvije osovine')):
    K.reset()
    objs = [[build(d, kind).done('train_wagon_%s.lod%d' % (kind, i))] for i, d in enumerate((2, 1, 0))]
    for i, o in enumerate(objs):
        print('LOD', i, K.triangles(o))
    K.lods(objs)
    K.export('train_wagon_' + kind, title=title, group='Željeznica', status='estimated')
