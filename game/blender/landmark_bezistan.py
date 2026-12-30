"""Bezistan Živinice (OSM way 238959778). Its street front on Alije Izetbegovića is
the narrow west end (14 m), not one of the long faces.
Measured on ../Reference/District/baz1.jpg (2018), with a standing person as the
scale (69 px per metre at the wall, eye level 1.6 m): floor .45 above the pavement,
cornice over the ground floor 4.7 to 4.95, first floor windows 5.45 to 7.6, cornice
8.6, second floor windows 9.9 to 11.35. Porch: slab at 4.9, two pillars 4.6 m apart,
flat arch, timber gable 6.7 m wide with its top at 10.6. The long faces have no usable
picture except the corner at the street (survey-2.md): same storeys and windows,
estimated. Shop names from 2018; posters and small unreadable plates are left out.
Origin game x 98.75, z -110.35; plan angle 1.212 baked into the geometry.
Local axes seen from the street: u to the right (south), v towards the street."""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from landmark_lib import *

K.reset()
R = 1.212
P = frame(R)
M.update(upper='plaster_white|#eadfbd', first='plaster_white|#d9cdbc', ochre='plaster_white|#bb9d6b', groove='plaster_white|#ecdcae',
         white='plaster_white|#e9e7df', porch='plaster_white|#d3cbbf', cornice='concrete_weathered|#77736c', room='plaster_painted|#2b2a27',
         roofm='metal_painted|#3b3a3b', timber='wood_natural|#4d382a', brown='metal_painted|#54302a', alu='metal_painted|#e6e6e2',
         pipe='metal_painted|#5b5c5c', rail='metal_painted|#cfcdc6', stepg='concrete_weathered|#8e8c86', shut='metal_painted|#d8d6cf')
PAL.update(tap='#b52636', wh='#f3f2ec', apored='#c8202f', white='#ffffff', black='#1c1c1e', nr='#1f4fa3')
Z0 = -.9
L = 18.0          # half length along v
HW = 7.02         # half width along u
T = .42           # walls
C1, C2, TOP = 4.7, 8.55, 12.0
W1, H1, W2, H2 = 5.45, 2.15, 9.9, 1.45
FL = .45


def surround(f, u, v, z, w, h, b=.09, mat='white'):
    """Painted frame round an opening, 2 cm proud of the wall."""
    for s in (-1, 1):
        fbox(f, mat, u + s * (w / 2 + b / 2), v + .01, z - b, b, .05, h + 2 * b, 0, 0)
    for zz in (z - b, z + h):
        fbox(f, mat, u, v + .01, zz, w, .05, b, 0, 0)
    fbox(f, mat, u, v + .05, z - b - .04, w + 2 * b + .08, .14, .05, 0, 0)


def cornices(f, half, v):
    for z in (C1, C2):
        fbox(f, 'white', 0, v + .05, z, 2 * half, .14, .12, 0, 0)
        fbox(f, 'cornice', 0, v + .09, z + .12, 2 * half + .06, .24, .1, 0, 0)


# dark rooms behind the glass, storey slabs, flat roof with parapet
fbox(P, 'room', 0, -.9, Z0, 2 * HW - 2.6, 2 * L - 4.4, TOP - Z0, 0, 0)
for z in (Z0, C1 - .1, C2 - .1, TOP - .1):
    fbox(P, 'room' if z < TOP - .2 else 'cream', 0, 0, z, 2 * HW - .3, 2 * L - .3, .22 if z > 0 else FL - Z0, 0, 0)
for f, half, v in ((P, HW, L), (frame(R + pi), HW, L), (frame(R - pi / 2), L, HW), (frame(R + pi / 2), L, HW)):
    fbox(f, 'upper', 0, v - T / 2, TOP, 2 * half - (0 if half == HW else 2 * T), T, .55, 0, 0)
    fbox(f, 'white', 0, v - T / 2 + .03, TOP + .55, 2 * half + .12, T + .1, .1, 0, 0)

# long faces: pairs of windows with white frames
for a in (R - pi / 2, R + pi / 2):
    f = frame(a)
    half = L - T
    shops = [(-15.6 + 3.9 * j, 3.0, FL + .05, 2.85) for j in range(9)]
    facade_row(f, 'ochre', -half, half, HW, T, Z0, C1, shops, recess=.26, glass='glass', fr='alu', sill=False)
    pairs = lambda gap, w, zb, h: [(-15.6 + 3.9 * j + s * gap, w, zb, h) for j in range(9) for s in (-1, 1)]
    one, two = pairs(.72, 1.2, W1, H1), pairs(.73, .8, W2, H2)
    facade_row(f, 'first', -half, half, HW, T, C1, C2, one, recess=.18, glass='glass', fr='white', sill=False, fw=.08, mull=False)
    facade_row(f, 'upper', -half, half, HW, T, C2, TOP, two, recess=.18, glass='glass', fr='white', sill=False, fw=.08, mull=False)
    for u, w, z, h in one + two:
        surround(f, u, HW, z, w, h)
    cornices(f, L, HW)
    fbox(f, 'brick', 0, HW + .5, Z0, 2 * L, 1.0, .9 + FL / 2, 0, 0)
    fbox(f, 'brick', 0, HW + .2, Z0, 2 * L, .4, .9 + FL, 0, 0)
    for u in (-17.6, -5.85, 5.85, 17.6):
        fbox(f, 'pipe', u, HW + .1, FL, .1, .1, TOP - FL, 0, 0)

# rear end, no picture: closed wall with two windows a storey
B = frame(R + pi)
for mat, z0, z1, zb, h in (('ochre', Z0, C1, 1.6, 1.4), ('first', C1, C2, W1, 1.6), ('upper', C2, TOP, W2, H2)):
    ops = [(-3.2, 1.2, zb, h), (3.2, 1.2, zb, h)]
    facade_row(B, mat, -HW, HW, L, T, z0, z1, ops, recess=.18, glass='glass', fr='white', sill=False, fw=.08, mull=False)
    for u, w, z, hh in ops:
        surround(B, u, L, z, w, hh)
cornices(B, HW, L)

# ---- street front ----
ES = (.13, 3.9, FL + .02, 3.05)                 # recessed entrance
left, right = (-4.95, 3.0, FL + .05, 3.0), (4.85, 3.0, FL + .05, 3.0)
facade_row(P, 'ochre', -HW, -2.4, L, T, Z0, C1, [left], recess=.2, glass='glass', fr='alu', sill=False)
facade_row(P, 'ochre', 2.6, HW, L, T, Z0, C1, [right], recess=.2, glass='glass', fr='alu', sill=False)
facade_row(P, 'ochre', -2.4, 2.6, L, 1.2, Z0, C1, [ES], recess=1.1, glass='glass', fr='alu', sill=False, mull=False)
# white door frames of the entrance, its transom light and low panels at both sides
for u in (-.95, 1.12):
    fbox(P, 'alu', u, L - 1.08, FL, .09, .1, 3.05, 0, 0)
fbox(P, 'alu', .13, L - 1.08, 2.75, 3.9, .1, .09, 0, 0)
for u, w in ((-1.4, .85), (1.62, .9)):
    fbox(P, 'alu', u, L - 1.07, FL, w, .09, .6, 0, 0)
for u in (left[0], right[0]):
    fbox(P, 'alu', u + (.95 if u < 0 else -.95), L - .18, FL, .08, .1, 3.0, 0, 0)
    fbox(P, 'alu', u, L - .18, 2.6, 3.0, .09, .07, 0, 0)
    fbox(P, 'alu', u + (-.5 if u < 0 else .5), L - .18, FL, 1.95, .08, .55, 0, 0)
# light joints in the ochre plaster
for z in [FL + .35 + .52 * j for j in range(8)]:
    for u, w in ((-6.75, .5), (-2.62, 1.55), (2.72, 1.2), (6.7, .6)):
        fbox(P, 'groove', u, L + .002, z, w, .012, .025, 0, 0)
# upper storeys
FD = [(-1.17, 1.76, C1 + .22, 2.7), (1.02, 1.76, C1 + .22, 2.7)]
wide = [(-4.95, 3.05, W1, H1), (4.95, 3.05, W1, H1)]
facade_row(P, 'first', -HW, HW, L, T, C1, C2, wide + FD, recess=.16, glass='glass', fr='brown', sill=False, fw=.09)
for u, w, z, h in wide:
    surround(P, u, L, z, w, h, .13)
    fbox(P, 'brown', u, L - .13, z, w, .08, .48, 0, 0)
    for k in (-1, 0, 1):
        fbox(P, 'timber', u + k * w / 3, L - .085, z + .1, w / 3 - .16, .02, .28, 0, 0)
for u in (FD[0][0] - .42, FD[1][0] + .42):       # the door leaf of each pair
    fbox(P, 'brown', u, L - .15, C1 + .22, .8, .08, .5, 0, 0)
top = [(s * u, .78, W2, H2) for s in (-1, 1) for u in (4.13, 5.6)]
facade_row(P, 'upper', -HW, HW, L, T, C2, TOP, top, recess=.16, glass='glass', fr='brown', sill=False, fw=.07, mull=False)
for u, w, z, h in top:
    surround(P, u, L, z, w, h, .11)
for s in (-1, 1):
    for z in (C1, C2):
        fbox(P, 'white', s * 5.0, L + .05, z, 4.1, .14, .12, 0, 0)
        fbox(P, 'cornice', s * 5.0, L + .09, z + .12, 4.14, .24, .1, 0, 0)
    fbox(P, 'pipe', s * 3.12, L + .1, FL, .11, .11, 8.8, 0, 0)
    fbox(P, 'white', s * 6.95, L + .02, TOP + .1, .1, .1, .3, 0, 0)

# porch: balcony slab with a bowed edge, pillars, arch, ceiling
N = 14
bow = lambda u, d=.22: L + 1.5 + d * (1 - (u / 2.75) ** 2)
edge = [(-2.75 + 5.5 * i / N) for i in range(N + 1)]
prism('white', [P(-2.75, L - .02)] + [P(u, bow(u)) for u in edge] + [P(2.75, L - .02)], C1 - .02, C1 + .2, 0)
prism('porch', [P(-2.62, L - .02)] + [P(u, bow(u, .16) - .12) for u in edge if abs(u) < 2.62] + [P(2.62, L - .02)], C1 - .2, C1 - .02, 0)
for s in (-1, 1):
    fbox(P, 'white', s * 2.3, L + 1.24, C1 + .2, .58, .58, .14, 0, 0)
    fbox(P, 'white', s * 2.3, L + 1.24, C1 + .34, .46, .46, 2.1, 0, 0)
    fbox(P, 'white', s * 2.3, L + 1.24, C1 + 2.44, .54, .54, .08, 0, 0)
    fbox(P, 'white', s * 2.3, L + 1.24, C1 + 2.52, .64, .64, .16, 0, 0)
    fbox(P, 'porch', s * 2.3, L + .5, C1 + 2.68, .4, 1.1, 1.22, 0, 0)
    fbox(P, 'white', s * 2.42, L + .06, C1 + .2, .3, .12, 2.5, 0, 0)
Z1, HT = C1 + 2.68, 8.6
arc = lambda u: Z1 + 1.02 * sqrt(max(0., 1 - (u / 2.02) ** 2)) ** .9
def slab(mat, pts, v0, v1):
    loft(mat, [[(*P(u, v0), z) for u, z in pts], [(*P(u, v1), z) for u, z in pts]], bev=0)
cut = [-2.02 * cos(pi * i / 18) for i in range(19)]
for a, b in zip(cut, cut[1:]):
    slab('porch', [(a, arc(a)), (b, arc(b)), (b, HT), (a, HT)], L + 1.02, L + 1.46)
for s in (-1, 1):
    slab('porch', [(s * 2.02, Z1), (s * 2.52, Z1), (s * 2.52, HT), (s * 2.02, HT)], L + 1.02, L + 1.46)
fbox(P, 'porch', 0, L + .5, HT - .12, 4.4, 1.06, .12, 0, 0)
# bowed cornice and the plastered tympanum under the roof
rise = lambda u: HT + .3 * (1 - (u / 2.7) ** 2)
for a, b in zip(edge, edge[1:]):
    a, b = a * .98, b * .98
    slab('white', [(a, rise(a) - .04), (b, rise(b) - .04), (b, rise(b) + .14), (a, rise(a) + .14)], L + .02, L + 1.62)
ZT, ZE, HE = 10.45, 9.05, 3.35
line = lambda u: ZT - (ZT - ZE) * abs(u) / HE
for a, b in zip(edge, edge[1:]):
    a, b = a * .98, b * .98
    slab('white', [(a, HT - .02), (b, HT - .02), (b, line(b) - .1), (a, line(a) - .1)], L + 1.05, L + 1.45)
# timber gable roof
for s in (-1, 1):
    for mat, d0, d1, v0, v1 in (('timber', -.1, 0, L, L + 2.3), ('roofm', 0, .07, L - .02, L + 2.36)):
        pts = [(0, ZT + d0), (s * HE, ZE + d0), (s * HE, ZE + d1), (0, ZT + d1)]
        slab(mat, pts, v0, v1)
    for k in range(4):                                # rafters show under the eaves
        v = L + .25 + .62 * k
        slab('timber', [(s * .05, ZT - .24), (s * (HE - .06), ZE - .22), (s * (HE - .06), ZE - .1), (s * .05, ZT - .1)], v - .05, v + .05)
    slab('timber', [(0, ZT - .3), (s * HE, ZE - .26), (s * HE, ZE + .05), (0, ZT + .05)], L + 2.3, L + 2.36)
    slab('timber', [(s * 2.45, HT - .1), (s * 2.6, HT - .1), (s * 3.05, ZE - .02), (s * 2.9, ZE + .05)], L + 1.18, L + 1.32)
    fbox(P, 'timber', s * 2.5, L + 1.15, line(2.5) - .34, .14, 2.3, .16, 0, 0)
    fbox(P, 'pipe', s * (HE + .06), L + 1.16, ZE - .06, .13, 2.4, .11, 0, 0)
fbox(P, 'timber', 0, L + 1.15, ZT - .38, .14, 2.3, .2, 0, 0)

# railing: thin bars, a raised piece in the middle, plain ends
RZ, RV = C1 + .2, L + 1.42
for z in (RZ + .1, RZ + .92):
    fbox(P, 'rail', 0, RV, z, 4.15, .035, .035, 0, 0)
for i in range(27):
    u = -2.02 + 4.04 * i / 26
    fbox(P, 'rail', u, RV, RZ + .1, .018, .018, .82 + (.32 * (1 - (u / .75) ** 2) if abs(u) < .74 else 0), 0, 0)
for i in range(8):
    a, b = -.75 + 1.5 * i / 8, -.75 + 1.5 * (i + 1) / 8
    h = lambda u: RZ + .95 + .32 * (1 - (u / .75) ** 2)
    slab('rail', [(a, h(a)), (b, h(b)), (b, h(b) + .035), (a, h(a) + .035)], RV - .018, RV + .018)
for s in (-1, 1):
    fbox(P, 'rail', s * 2.3, L + .5, RZ + .92, .035, 1.0, .035, 0, 0)
    for i in range(6):
        fbox(P, 'rail', s * 2.3, L + .12 + .16 * i, RZ + .1, .018, .018, .82, 0, 0)

# steps: grey in the middle, red brick in front of the shops
for i, (d, h) in enumerate(((.95, FL), (1.27, FL * 2 / 3), (1.59, FL / 3))):
    fbox(P, 'stepg', .15, L + d / 2, Z0, 5.5 + .02 * i, d, h - Z0, 0, 0)
    for u, w in ((-4.85, 4.4), (4.95, 4.1)):
        if i != 1:
            fbox(P, 'brick', u, L + (d - .2) / 2, Z0, w, d - .2, (h if i == 0 else FL / 2) - Z0, 0, 0)

# signs at the street
board(P, 'APOTEKA', .05, L + 1.62, 3.82, 4.1, .82, 'wh', 'apored', 0, .12, 'shut')
board(P, 'AUTO ŠKOLA', 1.1, L + 1.5, 5.62, 1.8, .4, 'white', 'apored', 0, .03, 'rail')
board(P, '"ASTOR"', 1.1, L + 1.5, 5.24, 1.8, .38, 'white', 'black', 0, .03, 'rail')
board(P, 'PEKARA', 4.85, L + .16, 3.82, 2.9, .72, 'wh', 'apored', 0, .2, 'shut')
board(P, '14', -2.72, L + .03, 2.55, .26, .2, 'nr', 'white', 0, .01, 'rail')
fbox(P, 'shut', -4.95, L + .16, 3.82, 3.0, .24, .5, 0, 0)          # second shop: text not readable
board(frame(R - pi / 2), 'TAPETE', -14.0, HW + .16, 3.75, 3.4, .7, 'tap', 'white', 0, .12)
emit('landmark_bezistan', 'Bezistan Živinice', (.3, .07))
