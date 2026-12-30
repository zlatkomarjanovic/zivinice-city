"""Gradska uprava Živinice (City Hall), Alije Izetbegovića street.
Footprint and orientation follow the OSM-derived mass in landmarks.py (two
wings flanking a projecting glazed entrance tower, side wing behind); the
facade treatment follows ../Reference/Architecture/grad1.jpg: pink plaster,
balcony galleries with railings, blue-grey glazed tower, hip roof with deep
eaves. Window counts, colours and depths are estimates (status: estimated).
Origin: game x -2.18, z -335.3 on the ground; local u runs along the front,
v towards the street. Frame angle 1.24 rad (already baked into the geometry)."""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from landmark_lib import *
from landmark_lib import SIGNS

K.reset()
F = frame(1.24)
M.update(lower='plaster_white|#e3a590', upper='plaster_white|#e9b9a4', tower='plaster_white|#b5bfc6',
         blueglass='glass', fascia='metal_painted|#a9aeb3', roof='roof_tile_red|#7a3b2c', navy='metal_painted|#16294d')
PAL.update(navy='#16294d', white='#ffffff', num='#1b3a6a')
Z0 = -.9


def wing(u0, u1, v0, v1, floors=3, h=3.33, rows=None, front=True):
    zt = h * floors
    t = v1 - v0
    for fl in range(floors):
        z0 = Z0 if fl == 0 else fl * h
        z1 = (fl + 1) * h
        m = 'lower' if fl == 0 else 'upper'
        if front:
            ops = [((u0 + u1) / 2 + s * (6.75 + i * 3.91 - (u1 + u0) / 2 * 0) , 2.39, fl * h + .91, 1.78) for s in (1,) for i in range(0)]
        # front row of windows on the street face
        ops = []
        for side in (-1, 1):
            for i in range(6):
                u = side * (6.75 + i * 3.91)
                if u0 <= u <= u1 or u1 <= u <= u0:
                    ops.append((u, 2.39, fl * h + .91, 1.78))
        facade_row(F, m, u0, u1, v1, t, z0, z1, ops, recess=.24)
    return zt


# main block, two wings and tower (real: salmon base with barred windows, blue ribbon glazing above, flat roof)
H3 = 3.33
for (a_, b_) in ((-28.5, -5.0), (5.0, 28.5)):
    wing(a_, b_, -12.9, -.1, floors=1)
    cu = (a_ + b_) / 2
    w = b_ - a_
    fbox(F, 'upper', cu, -6.7, H3, w, 12.6, 2 * H3, 0, .006)
    for fl in (1, 2):
        z0 = fl * H3
        fbox(F, 'lower', cu, -.2, z0, w, .3, .85, 0, .006)          # salmon spandrel band
        fbox(F, 'blueglass', cu, -.32, z0 + .85, w - .2, .05, 1.95, 0, 0)  # continuous blue ribbon
        fbox(F, 'lower', cu, -.2, z0 + 2.8, w, .3, .53, 0, .006)
        n = int(w / 3.9)
        for i in range(n + 1):
            u = a_ + .15 + i * (w - .3) / n
            fbox(F, 'fascia', u, -.18, z0 + .85, .22, .22, 1.95, 0, .004)   # grey mullion piers
        for i in range(n):
            u = a_ + .15 + (i + .5) * (w - .3) / n
            fbox(F, 'frame', u, -.3, z0 + 1.6, (w - .3) / n - .1, .06, .05, 0, 0)   # transom
    fbox(F, 'fascia', cu, -.1, 3 * H3, w + .3, .5, .3, 0, .01)      # parapet cap
fbox(F, 'upper', 0, -6.5, Z0, 10.0, 12.8, 3.33 * 3 - Z0, 0, .006)
fbox(F, 'upper', 0, -12.95, Z0, 57, .15, 10.05 - Z0, 0, .006)
# glazed tower, 4 bands
TH_ = 3.05
fbox(F, 'tower', 0, 0.95, Z0, 10.2, 2.0, 12.2 - Z0, 0, .008)
for fl in range(4):
    z0 = Z0 if fl == 0 else fl * TH_
    ops = [(u, 1.7, fl * TH_ + .5, 2.1) for u in (-3.9, -1.9, 1.9, 3.9)] if fl else [(u, 1.7, 0.45, 2.3) for u in (-3.9, 3.9)]
    facade_row(F, 'tower', -5.1, 5.1, 2.0, 2.0, z0, (fl + 1) * TH_ if fl < 3 else 12.2, ops, recess=.16, glass='blueglass')
# slim vertical fins on the tower
for u in (-4.9, -2.9, -.9, .9, 2.9, 4.9):
    fbox(F, 'frame', u, 2.08, 0, .07, .12, 12.2, 0, .003)
fbox(F, 'cream', 0, 1.0, 12.2, 10.6, 2.6, .3, 0, .01)
# entrance: glazed doors, canopy on two columns, steps, number plate
fbox(F, 'frame', 0, 1.9, 0, 4.6, .12, 3.0, 0, .004)
fbox(F, 'glassl', 0, 1.86, .05, 4.4, .04, 2.85, 0, 0)
for u in (-.6, .6):
    fbox(F, 'steel', u, 1.95, 1.0, .04, .05, .9, 0, .002)
fbox(F, 'frame', 0, 1.95, .05, .07, .1, 2.85, 0, .003)
fbox(F, 'cream', 0, 2.8, 3.1, 9.4, 1.9, .2, 0, .008)
for u in (-3.9, 3.9):
    fbox(F, 'dark', u, 3.45, Z0, .22, .22, 3.1 - Z0, 0, .006)
for j in range(3):
    fbox(F, 'stone', 0, 3.1 - j * .2, Z0, 6.6 - j * .3, 1.4 - j * .35, 1.1 + j * .14 + .0, 0, .006) if False else fbox(F, 'stone', 0, 2.65 - j * .18 + .45, Z0, 6.6, 1.5 - j * .32, 1.0 + j * .13, 0, .006)
board(F, 'GRAD ŽIVINICE', 0, 3.7, 3.35, 5.0, .6, 'navy', 'white', 0, .08)
board(F, '28', 5.6, .35, 1.4, .5, .5, 'num', 'white', 0, .04)
# roofs: hip roofs with deep eaves over both wings and the side wing
fbox(F, 'fascia', -16.75, -6.5, 10.0, 23.8, 13.0, .12, 0, .01)
fbox(F, 'fascia', 16.75, -6.5, 10.0, 23.8, 13.0, .12, 0, .01)
fbox(F, 'upper', 0, -6.5, 9.9, 10.2, 12.8, .1, 0, .006)
# side wing behind the right part
fbox(F, 'upper', 21, -18.2, Z0, 13, 12, 10.33 - Z0, 0, .008)
hip_roof(F, 'roof', 14.5, 27.5, -24.2, -12.2, 10.33, 2.2, 1.0)
for i in range(4):
    for fl in range(3):
        fbox(F, 'frame', 15.8 + i * 3.1, -12.17, fl * 3.3 + 1.0, 1.5, .08, 1.6, 0, .003)
        fbox(F, 'glassl', 15.8 + i * 3.1, -12.2, fl * 3.3 + 1.05, 1.4, .03, 1.5, 0, 0)

# ---- night: lit office windows behind the glass, lit canopy soffit and entrance hall
import random
rnd = random.Random(7)
for side in (-1, 1):
    for fl in range(3):
        for i in range(6):
            if rnd.random() < .45:
                u = side * (6.75 + i * 3.91)
                fbox(F, 'glow', u, -.1 - .45, fl * 3.33 + .91, 2.2, .03, 1.7, 0, 0)
fbox(F, 'glow', 0, 2.8, 3.06, 9.0, 1.7, .04, 0, 0)
fbox(F, 'glow', 0, 1.2, .05, 4.2, .03, 2.8, 0, 0)
for fl in range(1, 4):
    for u in (-3.9, -1.9, 1.9, 3.9):
        if rnd.random() < .6:
            fbox(F, 'glow', u, 1.7, fl * 3.05 + .5, 1.6, .03, 2.0, 0, 0)
# flags on poles in front of the building
for u, kind in ((-9.5, 'bih'), (-7.3, 'zv'), (-5.1, 'bih')):
    x, y = F(u, 4.0)
    lathe('silver', x, y, [(Z0, .09), (.1, .07), (7.2, .035), (7.3, .05), (7.5, .0)], 10, 0)
    SIGNS.append(dict(t='', k=kind, x=round(F(u + .85, 4.0)[0], 3), y=round(F(u + .85, 4.0)[1], 3), z=6.5, r=round(-F.a, 4), w=1.5, h=1.0, bg='#002395', fg='#fecb00'))
emit('landmark_gradska_uprava', 'Gradska uprava Živinice', (.25, .05))
