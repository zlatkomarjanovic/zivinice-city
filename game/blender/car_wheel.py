"""Shared car wheels: forged multi-spoke hero wheels (BMW M4 sizes) and a plain
five-spoke alloy for traffic. Axle along X, outer face towards +X, origin at the
hub. Meshes are named tyre, rim, disc and caliper so the game can spin the
wheel and keep the caliper still. Dimensions are independent estimates."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy
import zvkit as K
import car_lib as C
from math import sin, cos, pi

K.reset()
RUBBER, ALU, STEEL, CHROME = 'rubber', 'aluminium|#b9bcbf', 'steel|#7d8184', 'chrome'
DARK = 'plastic|#101214'
CAL = 'paint_gloss|#d39c2c'


def tyre_profile(R, rim, h, tread=True):
    """Half section from inner bead over the tread to the outer bead. Grooves
    and a rounded shoulder; sidewall bulges slightly. (x, radius)."""
    sw = R - rim
    p = [(-h + .006, rim - .004), (-h, rim + .012), (-h - .002, rim + sw * .35), (-h + .004, rim + sw * .72),
         (-h + .018, R - .016), (-h + .034, R - .004)]
    if tread:
        edge = h - .034
        grooves = [-.62, -.2, .2, .62]
        x = -edge
        p.append((x, R))
        for g in grooves:
            gx = g * edge
            p += [(gx - .012, R), (gx - .008, R - .006), (gx + .008, R - .006), (gx + .012, R)]
        p.append((edge, R))
    else:
        p += [(-.05, R), (.05, R)]
    p += [(h - .034, R - .004), (h - .018, R - .016), (h - .004, rim + sw * .72), (h + .002, rim + sw * .35),
          (h, rim + .012), (h - .006, rim - .004)]
    return p


def spokes(rim, h, count, pairs, hub, tw, dish, thick, wid, name, mat):
    objs = []
    r0, r1 = hub * .62, rim - .012
    for k in range(count):
        base = 2 * pi * k / count
        for side in ((-1, 1) if pairs else (0,)):
            rows = []
            for i in range(9):
                t = i / 8
                r = r0 + (r1 - r0) * t
                xf = h - .010 - dish * (1 - t * t) * (1 - .0)
                w = wid * (1 - .45 * sin(pi * t * .85) * 1.0) + (.002 if count==10 else .012 if pairs else .02) * t
                a = base + (side * (.035 + (pairs - .035) * t) if pairs else 0) + tw * t
                c, s = cos(a), sin(a)
                ring = []
                for u, x in ((-w / 2, xf), (w / 2, xf), (w / 2 * .9, xf - thick), (-w / 2 * .9, xf - thick)):
                    ring.append((x, r * c - u * s, r * s + u * c))
                rows.append(ring)
            v, f = C.grid(rows, close_u=True)
            n = 4
            f += [(3, 2, 1, 0), (len(v) - n, len(v) - n + 1, len(v) - n + 2, len(v) - n + 3)]
            o = C.build(name, v, f, None, [mat])
            objs.append(K.finish(o, bevel=.0025, segments=1, sharp=50))
    return objs


def hero(name, R, rim, h, segs, lod):
    """Forged-style wheel. lod 0 full, 1 medium, 2 minimal."""
    parts = {'tyre': [], 'rim': [], 'disc': [], 'caliper': []}
    s = segs
    ty = C.lathe('tyre', tyre_profile(R, rim, h, tread=lod < 2), s, RUBBER)
    parts['tyre'].append(C.shade(ty, 55, weighted=False))
    # Barrel: inner shell, lip and outer rolled edge.
    bar = [(-h + .008, rim - .014), (-h + .014, rim - .002), (h - .02, rim - .012), (h - .012, rim - .002), (h - .004, rim + .012),
           (h + .001, rim + .02), (h - .006, rim + .003), (h - .016, rim - .013), (h - .06, rim - .02), (-h + .02, rim - .02)]
    barr = C.lathe('barrel', bar, s, ALU)
    parts['rim'].append(C.shade(barr, 50, weighted=False))
    if lod == 0:
        n, dish, hub = 10, .049, .058
        parts['rim'] += spokes(rim, h, n, .101, hub, .061, dish, .019, .021, 'spoke', 'aluminium|#3b3e41')
        cap = [(h - .062, 0.), (h - .058, .035), (h - .052, .063), (h - .062, .074), (h - .07, .06), (h - .1, .05)]
        parts['rim'].append(C.shade(C.lathe('hub', cap, 32, 'aluminium|#8d9194'), 40, weighted=False))
        cen = C.lathe('cap', [(h - .056, 0.), (h - .054, .028), (h - .0555, .03)], 32, DARK)
        parts['rim'].append(cen)
        for i, col in enumerate(('plastic|#1c6fb5', 'plastic|#f2f2f2', 'plastic|#1c6fb5', 'plastic|#f2f2f2')):
            parts['rim'].append(C.lathe('emblem', [(h - .0535, 0.), (h - .0535, .021)], 8, col, start=i * pi / 2, sweep=pi / 2))
        for i in range(5):
            a = 2 * pi * i / 5
            b = K.cylinder('bolt', .0065, .012, (h - .066, .047 * cos(a), .047 * sin(a)), CHROME, 10, (0, pi / 2, 0))
            parts['rim'].append(b)
    elif lod == 1:
        parts['rim'] += spokes(rim, h, 5, .12, .062, .12, .056, .03, .056, 'spoke', ALU)
        parts['rim'].append(C.lathe('hub', [(h - .062, 0.), (h - .052, .063), (h - .07, .06)], 16, 'aluminium|#8d9194'))
    else:
        parts['rim'].append(C.lathe('face', [(h - .045, 0.), (h - .045, rim * .55), (h - .016, rim - .012)], s, 'aluminium|#6e7377'))
    # Ventilated brake disc and hat.
    dr = rim - .04
    disc = [(-h + .09, .06), (-h + .09, dr - .012), (-h + .095, dr), (-h + .115, dr), (-h + .12, dr - .012), (-h + .12, .1)]
    if lod < 2:
        d1 = C.lathe('disc', [(-h + .1, .09), (-h + .1, dr), (-h + .124, dr), (-h + .124, .09)], s, STEEL)
        d2 = C.lathe('disc2', [(-h + .136, .09), (-h + .136, dr), (-h + .16, dr), (-h + .16, .09)], s, STEEL)
        hat = C.lathe('hat', [(-h + .16, .0), (-h + .16, .098), (-h + .124, .1)], s, 'steel|#5b5f62')
        parts['disc'] += [C.shade(d1, 60, False), C.shade(d2, 60, False), hat]
        if lod == 0:
            for i in range(24):
                a = 2 * pi * i / 24
                sl = K.box('slot', (.002, .05, .006), (-h + .162, (dr - .03) * cos(a), (dr - .03) * sin(a)), DARK, (a - pi / 2, 0, 0))
                sl.rotation_euler = (a, 0, 0)
                parts['disc'].append(sl)
        # Caliper over the rear/top arc of the disc, outside of the disc face.
        sweep = .56
        cal = []
        inner = dr - .05
        rows = []
        for i in range(10):
            a = pi / 2 + (i / 9 - .5) * sweep * 2
            row = []
            for x, r in ((-h + .09, inner), (-h + .09, dr + .022), (-h + .17, dr + .026), (-h + .185, dr - .01), (-h + .185, inner)):
                row.append((x, r * cos(a), r * sin(a)))
            rows.append(row)
        v, f = C.grid(rows, close_u=False)
        for side in (0, 9):
            n = 5
            f.append(tuple(range(side * n, side * n + n)) if side == 0 else tuple(range(side * n + n - 1, side * n - 1, -1)))
        cal = C.build('caliper', v, f, None, [CAL])
        parts['caliper'].append(C.shade(cal, 50, weighted=False))
    return parts


def std(R, rim, h, segs, lod, spokes_n=5):
    parts = {'tyre': [], 'rim': [], 'disc': [], 'caliper': []}
    parts['tyre'].append(C.shade(C.lathe('tyre', tyre_profile(R, rim, h, tread=lod == 0), segs, RUBBER), 55, False))
    bar = [(-h + .008, rim - .012), (h - .02, rim - .012), (h - .004, rim + .01), (h + .001, rim + .018), (h - .008, rim - .004), (h - .05, rim - .02), (-h + .02, rim - .02)]
    parts['rim'].append(C.shade(C.lathe('barrel', bar, segs, ALU), 50, False))
    if lod == 0:
        parts['rim'] += spokes(rim, h, spokes_n, 0, .05, .0, .028, .02, .062, 'spoke', ALU)
        parts['rim'].append(C.lathe('hub', [(h - .04, 0.), (h - .034, .04), (h - .05, .045)], 16, 'aluminium|#8d9194'))
        parts['disc'].append(C.lathe('disc', [(-h + .1, .05), (-h + .1, rim - .035), (-h + .12, rim - .035), (-h + .12, .05)], segs, 'steel|#6b6f72'))
    else:
        parts['rim'].append(C.lathe('face', [(h - .035, 0.), (h - .035, rim * .5), (h - .012, rim - .01)], segs, 'aluminium|#7a7e82'))
    return parts


def emit(name, builder, title, levels):
    objs_by_lod = []
    for lod, args in enumerate(levels):
        parts = builder(*args, lod)
        objs = []
        for key, lst in parts.items():
            if not lst:
                continue
            for o in lst:
                if o.type == 'MESH':
                    C.weld(o, 1e-5) if key == 'caliper' else None
            j = K.join(lst, key)
            objs.append(j)
        objs_by_lod.append(objs)
    # name the objects for the game
    K.lods(objs_by_lod)
    K.export(name, title=title, group='Vozila', status='estimated')


def reset_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)


def hero_variant(name, title, R, rim, h):
    emit(name, lambda R_, rim_, h_, s_, lod: hero(name, R_, rim_, h_, s_, lod), title,
         [(R, rim, h, 72), (R, rim, h, 40), (R, rim, h, 20)])


hero_variant('car_wheel_m4f', 'Felga M4 prednja 19', .338, .2413, .136)
reset_scene()
for m in list(bpy.data.materials):
    pass
hero_variant('car_wheel_m4r', 'Felga M4 zadnja 20', .340, .254, .14)
reset_scene()
emit('car_wheel_std', lambda R, rim, h, s, lod: std(R, rim, h, s, lod), 'Aluminijska felga',
     [(.31, .2, .105, 40), (.31, .2, .105, 24), (.31, .2, .105, 12)])
