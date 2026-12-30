"""Level crossing: train_crossing_post (barrier machine, mast, two lamps, St Andrew's cross, bell) and
train_crossing_house (relay cabinet). General European form, estimated: train.md.
Front -Y faces the driver, +X points away from the road, the arm of the game lies at z 1.173 over the machine.
    blender -b --factory-startup --python-exit-code 1 -P blender/train_crossing.py"""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from train_lib import *


def metric(p, n, box):
    a = max(range(3), key=lambda i: abs(n[i]))
    return [(p.y, p.z), (p.x, p.z), (p.x, p.y)][a]


def fields():
    m = lambda name, colour, r=.6, k=0.: (lambda: material(name, colour=colour, rough=r, metal=k), metric)
    return {'white': m('metal_painted|#dcdad0', '#dcdad0'), 'red': m('metal_painted|#a3262a', '#a3262a'), 'black': m('metal_painted|#1d1e1f', '#1d1e1f'),
            'grey': m('metal_painted|#7d847f', '#7d847f'), 'yellow': m('metal_painted|#c99a2c', '#c99a2c'), 'zinc': m('metal_galvanized', '#9a9d9c', .5, .7),
            'stone': m('concrete_weathered', '#a7a297', .9), 'lens': m('train_lens', '#2b1110', .15)}


def post(d):
    b = Body(d, fields())
    box, rod, tube = b.box, b.rod, b.tube
    M = .46
    box('stone', -.33, -.3, -.4, .33, .68, .12, .02)
    # machine: cabinet with door, hinges, lock and lid, two cheeks that carry the shaft
    box('grey', -.26, -.2, .12, .26, .2, .93, .015, None, 2)
    box('yellow', -.28, -.22, .93, .28, .22, .985, .015)
    for y in (-.13, .13):
        b.prof('grey', [(-.13, .98), (.13, .98), (.06, 1.25), (-.06, 1.25)], 'Y', y, .02)
    rod('zinc', (0, -.19, 1.173), (0, .19, 1.173), .035, 12)
    if d:
        box('grey', -.21, -.212, .2, .21, -.2, .87, .004)
        for z in (.3, .76):
            rod('zinc', (.22, -.212, z - .05), (.22, -.212, z + .05), .012, 8)
        rod('zinc', (-.16, -.225, .54), (-.16, -.2, .54), .022, 10)
        for x in (-.28, .28):
            for y in (-.24, .24):
                rod('zinc', (x, y, .12), (x, y, .15), .016, 6)
        tube('black', [(.12, .2, .3), (.12, .36, .26), (.05, M, .3)], .022, 8)
    # mast with foot plate, collar and cap
    box('zinc', -.14, M - .14, .12, .14, M + .14, .14)
    rod('zinc', (0, M, .12), (0, M, 3.2), .046, 14)
    rod('zinc', (0, M, .12), (0, M, .34), .06, 14)
    # lamp board: black, white rim, two lamps with hoods
    box('white', -.585, M - .05, 1.875, .585, M - .035, 2.495, .03 if d == 2 else 0)
    box('black', -.555, M - .068, 1.905, .555, M - .05, 2.465, .02 if d == 2 else 0)
    for x in (-.254, .254):
        b.turn('black', (x, M - .068, 2.187), (0, -1, 0), [(.215, 0), (.215, .02), (.185, .024), (.185, .004)], 24, False)
        b.turn('lens', (x, M - .069, 2.187), (0, -1, 0), [(.185, .006), (.01, .008)], 20, False)
        if d:
            n = 16 if d == 2 else 8
            v, f = [], []
            for i in range(n + 1):  # hood: upper two thirds of a tube, longest above
                a = math.radians(-32 + 244 * i / n)
                l = .1 + .13 * max(0, math.sin(a))
                for r in (.2, .208):
                    v += [(x + r * math.cos(a), M - .068, 2.187 + r * math.sin(a)), (x + r * math.cos(a), M - .068 - l, 2.187 + r * math.sin(a))]
            for i in range(n):
                q, w = i * 4, i * 4 + 4
                f += [(q, q + 1, w + 1, w), (q + 2, w + 2, w + 3, q + 3), (q + 1, q + 3, w + 3, w + 1)]
            b.take(b.out(K.mesh('hood', v, f)), 'black')
            rod('black', (x, M - .035, 2.187), (x, M + .09, 2.187), .16, 16, .12, .01)
    if d:
        for z in (1.98, 2.39):
            box('zinc', -.09, M - .06, z - .02, .09, M + .06, z + .02)
        tube('black', [(.18, M + .06, 2.1), (.1, M + .1, 1.96), (.05, M + .05, 1.8), (.05, M + .05, .3)], .012, 6)
    # St Andrew's cross: two white boards with red ends
    for s in (-1, 1):
        for a, e, t, field in ((-.7, .7, 0, 'white'), (-.7, -.4, .004, 'red'), (.4, .7, .004, 'red')):
            o = K.box('x', (e - a, .014 + t, .15 + t), ((a + e) / 2, 0, 0))
            K.apply_transform(o)
            o.matrix_basis = Matrix.Translation((0, M - .075 - (.016 if s > 0 else 0), 2.94)) @ Matrix.Rotation(s * .56, 4, 'Y')
            b.take(o, field)
    if d:
        rod('zinc', (0, M - .1, 2.94), (0, M, 2.94), .03, 8)
    # bell above the cross
    b.turn('black', (0, M, 3.2), (0, 0, 1), [(.05, 0), (.05, .04), (.13, .05), (.125, .09), (.08, .14), (.02, .16)], 18)
    b.turn('zinc', (0, M, 3.19), (0, 0, -1), [(.1, -.02), (.1, .0), (.07, .012)], 14) if d else None
    return b


def house(d):
    b = Body(d, fields())
    box, rod = b.box, b.rod
    box('stone', -.68, -.48, -.45, .68, .48, .13, .02)
    box('grey', -.58, -.38, .13, .58, .38, 1.84, .012)
    b.prof('grey', [(-.47, 1.84), (.47, 1.84), (.47, 1.88), (0, 1.99), (-.47, 1.88)], 'X', 0, 1.36, .01)
    if d:
        for x in (-.285, .285):
            box('grey', x - .265, -.395, .2, x + .265, -.38, 1.76, .006)
            for i in range(6):
                box('black', x - .16, -.398, .36 + i * .035, x + .16, -.394, .375 + i * .035)
                box('black', x - .16, -.398, 1.46 + i * .035, x + .16, -.394, 1.475 + i * .035)
            for z in (.4, 1.0, 1.6):
                e = 1 if x > 0 else -1
                rod('zinc', (x + e * .27, -.4, z - .04), (x + e * .27, -.4, z + .04), .012, 6)
        rod('zinc', (.06, -.4, 1.0), (.06, -.43, 1.0), .018, 8)
        box('zinc', .045, -.44, .9, .075, -.43, 1.03, .004)
        rod('zinc', (.5, .42, -.1), (.5, .42, 1.5), .03, 8)
    return b


for name, make, title in (('train_crossing_post', post, 'Pružni prijelaz, polubranik i svjetla'), ('train_crossing_house', house, 'Pružni prijelaz, relejni ormar')):
    K.reset()
    objs = [[make(d).done('%s.lod%d' % (name, i))] for i, d in enumerate((2, 1, 0))]
    for i, o in enumerate(objs):
        print('LOD', i, K.triangles(o))
    K.lods(objs)
    K.export(name, title=title, group='Željeznica', status='estimated')
