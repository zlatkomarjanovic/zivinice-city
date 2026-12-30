"""Islamski centar Živinice: hero model that replaces the base-mesh version.

Same footprint, orientation and dimensions as centre.py (which was derived from
OSM way 198669875 and the press photographs listed in CENTRE.md), rebuilt with
real depth: raised dome seams, glazed arch with mullions, minarets with
corbelled balconies and railings, recessed shop glazing with frames, columns,
sills, canopy, curved concrete fascia, wing with eaves and gutter, entrance
stairs, kiosk, planters and lettered signs. Dimensions are estimates
(status: estimated). Placement point: the arch axis at game x=115.63,
z=-305.72, on the ground, geometry already rotated into world axes, so the
game places it with yaw 0.
Blender axes: x east, y north (= -z of the game), z up. h is height above the
placement point (the old mesh used the terrain height there)."""
import json, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from landmark_lib import *
import landmark_lib as L

STREET = -.354
TH = STREET - pi / 4          # frame of the sanctuary diagonal
F, W = frame(TH), frame(STREET)
M.update(
    copper='metal_painted|#5c9783', seam='metal_painted|#3e7461', mint='plaster_painted|#aacdb9',
    fascia='concrete_weathered|#d9d6ce', emerald='metal_painted|#1f7653', awning='fabric_awning|#16644f',
    blue='metal_painted|#1d3f78', yellow='paint|#e5c13a', char='paint|#303236',
    frame='metal_painted|#dcdedd', glassl='glass',
)
M['metal'] = M['frame']
PAL.update(dict(p_green='#135348', p_cream='#f5f1d4', p_brown='#604644', p_dark='#352e32', p_peach='#fae0cb', p_navy='#163a64',
           p_white='#ffffff', p_beige='#e9daca', p_blue='#205999', p_ice='#e7edf1'))
sign = board


# ---------------------------------------------------------------------------
# 1. Dome, drum and the glazed arch
# ---------------------------------------------------------------------------
def dome_point(t, extra=0.):
    r = 9.14 * cos(t) * (1 + .083 * math.exp(-11 * t)) + extra * cos(t)
    return r, 6.65 + 15.77 * sin(t)

ts = [i * (pi / 2) / 20 for i in range(21)]
prof = [(dome_point(t)[1], dome_point(t)[0]) for t in ts]
lathe('copper', 0, 0, [(6.2, 9.15)] + prof, 64, 0)
# raised standing seams, 56 of them
NR = 56
for j in range(NR):
    a = (j + .5) * 2 * pi / NR
    ca, sa = cos(a), sin(a)
    bm = group('seam', 0)
    rows = []
    for t in [i * 1.42 / 12 for i in range(13)]:
        r, h = dome_point(t)
        r2, h2 = dome_point(t + .004)
        dr, dh = r2 - r, h2 - h
        ln = sqrt(dr * dr + dh * dh)
        nr, nh = dh / ln, -dr / ln
        w0, w1, d = .075, .042, .05
        base = Vector((r * ca, r * sa, h))
        T = Vector((-sa, ca, 0))
        nv = Vector((nr * ca, nr * sa, nh))
        rows.append((base - T * w0, base - T * w1 + nv * d, base + T * w1 + nv * d, base + T * w0))
    vs = [[bm.verts.new(p) for p in row] for row in rows]
    for a0, b0 in zip(vs, vs[1:]):
        bm.faces.new([a0[0], a0[1], b0[1], b0[0]])
        bm.faces.new([a0[1], a0[2], b0[2], b0[1]])
        bm.faces.new([a0[2], a0[3], b0[3], b0[2]])
# flared skirt and the drum under it
lathe('trim', 0, 0, [(6.2, 9.19), (6.52, 10.01), (6.71, 10.01), (6.74, 9.81), (6.9, 9.4)], 56, .01)
lathe('trim', 0, 0, [(3.43, 9.39), (6.44, 9.39), (6.46, 9.2)], 64, .01)
# two window bands in the drum, recessed frames
for j in range(16):
    a = j * 2 * pi / 16 + .1
    x, y = 9.45 * cos(a), 9.45 * sin(a)
    box('glass', x, y, 4.2, .02, 2.2, 1.3, a, 0)
    box('frame', x * 1.0 + cos(a) * .02, y + sin(a) * .02, 4.12, .05, 1.74, .08, a, .004)
    box('frame', x * 1.0 + cos(a) * .02, y + sin(a) * .02, 5.5, .05, 1.74, .08, a, .004)
lathe('gold', 0, 0, [(22.3, .17), (22.62, .08), (23.04, 0)], 12, 0)
lathe('gold', 0, 0, [(22.1, .26), (22.36, .26), (22.36, .17)], 12, 0)

# glazed arch: two parallel rings joined by a roof of tinted glass
def archp(t, s, v):
    r = 10.14 + s
    z = 6.02 + (16.58 + s) * sin(t)
    return (r * cos(t) * (1 if True else 0), 0, z)

NA = 40
def arch_ring(mat, lo, hi, v0, v1, bev=.006):
    secs = []
    for j in range(NA + 1):
        t = j * pi / NA
        ca, sa = cos(t), sin(t)
        def pt(s, v):
            u = (10.14 + s) * ca
            z = 6.02 + (16.58 + s) * sa
            x, y = F(u, v)
            return (x, y, z)
        secs.append([pt(lo, v0), pt(hi, v0), pt(hi, v1), pt(lo, v1)])
    loft(mat, secs, False, True, bev)

arch_ring('metal', .0, .095, -.58, .58) if False else None
# Copper saddle overlaps the shell and closes the daylight slot along the arch.
saddle = []
for j in range(NA + 1):
    t = j * pi / NA
    # Follow the actual copper profile so the closure stays outside the prayer vault.
    r, h = dome_point(min(t, pi-t), -.115)
    u = r if j <= NA/2 else -r
    saddle.append([(*F(u, -.555), h), (*F(10.164*cos(t), -.555), 6.02+16.604*sin(t)),
                   (*F(10.164*cos(t), .555), 6.02+16.604*sin(t)), (*F(u, .555), h)])
loft('copper', saddle, False, True, .006)
arch_ring('seam', -.13, -.04, -.578, .578, .005)
arch_ring('silver', 0, .095, -.6, .6)
arch_ring('glass', .095, 1.54, -.5, .5, 0)
arch_ring('frame', 1.54, 1.65, -.6, .6)
arch_ring('trim', 1.65, 2.24, -.62, .62, .012)
arch_ring('crown', 2.24, 2.33, -.66, .66, .01)
for j in range(0, NA, 2):
    t = (j + .5) * pi / NA
    u = (10.14 + .8) * cos(t)
    z = 6.02 + (16.58 + .8) * sin(t)
    x, y = F(u, 0)
    # transverse muntin, turned to the arch tangent
    tang = atan2(cos(t) * 17.38, -sin(t) * 10.94)
    box('frame', x, y, z - .75, .05, 1.28, 1.5, 0, .004)
for sgn in (-1, 1):
    for s in (0, 2.33):
        pass

# ---------------------------------------------------------------------------
# 2. Minarets and the glazed connectors
# ---------------------------------------------------------------------------
for side in (-1, 1):
    x, y = F(side * 15.55, 0)
    lathe('mint', x, y, [(-1.0, 1.66), (-.35, 1.62), (6.42, 1.48), (8.9, 1.25), (16.15, 1.14)], 24, .01)
    lathe('trim', x, y, [(16.15, 1.14), (37.6, 1.03), (41.9, .93)], 24, .01)
    # entrance plinth and base ring
    lathe('trim', x, y, [(5.66, 1.5), (6.1, 2.54), (6.99, 2.54)], 24, .012)
    lathe('glass', x, y, [(6.99, 2.47), (8.29, 2.47)], 24, 0, False)
    lathe('crown', x, y, [(8.29, 2.56), (9.27, 2.56)], 24, .01)
    lathe('copper', x, y, [(9.27, 2.63), (9.74, 1.24)], 24, .008)
    for i in range(16):
        a = i * pi / 8
        box('frame', x + 2.48 * cos(a), y + 2.48 * sin(a), 6.98, .09, .093, 1.31, a, .004)
    # two balconies (sherefe) with corbels, floor, balusters and rail
    for hgt in (37.32, 40.46):
        lathe('crown', x, y, [(hgt - .75, 1.0), (hgt - .35, 1.6), (hgt - .12, 2.05), (hgt, 2.08)], 24, .008)
        lathe('trim', x, y, [(hgt, 2.08), (hgt + .08, 2.08), (hgt + .08, 1.06)], 24, .005)
        for j in range(24):
            a = j * 2 * pi / 24
            box('silver', x + 1.96 * cos(a), y + 1.96 * sin(a), hgt + .08, .035, .035, 1.04, a, .003)
        lathe('silver', x, y, [(hgt + 1.12, 2.01), (hgt + 1.17, 2.01), (hgt + 1.17, 1.93), (hgt + 1.12, 1.93)], 24, 0, False, True)
    # green ring and the pointed roof, spire, crescent finial
    lathe('seam', x, y, [(41.6, 2.1), (42.02, 1.42)], 24, .006)
    lathe('emerald', x, y, [(41.99, 1.43), (42.64, 1.43)], 24, .006)
    lathe('crown', x, y, [(42.64, 1.51), (43.1, 1.37), (47.8, .39), (50.01, .12)], 24, .006)
    for k in range(12):
        a = k * 2 * pi / 12
        box('crown', x + .62 * cos(a) * 1.0, y + .62 * sin(a), 43.1, .035, .035, 1.0, a, .003) if False else None
    lathe('gold', x, y, [(50, .11), (50.36, .11), (50.94, 0)], 12, 0)
    for z0, r0 in ((50.11, .19), (50.46, .12)):
        lathe('gold', x, y, [(z0 - r0, .01), (z0 - r0 * .65, .77 * r0), (z0, r0), (z0 + r0 * .65, .77 * r0), (z0 + r0, 0)], 10, 0)
    # glazed bridge between the pod and the dome
    for mat, z0, w, d, h in (('trim', 5.78, 6.67, 4.1, 1.19), ('glass', 6.97, 6.7, 3.96, 1.32), ('crown', 8.29, 6.7, 4.18, 1.0), ('copper', 9.29, 6.7, 4.23, .16)):
        fbox(F, mat, 12.05 * side, 0, z0, w, d, h, 0, .01)
    for i in range(6):
        for sg in (-1, 1):
            fbox(F, 'frame', side * (10.02 + .68 * i), sg * 2, 6.96, .048, .092, 1.36, 0, .003)
    # recessed door in the shaft plinth
    xd, yd = F(side * 15.55, -1.5 if False else 0)

# ---------------------------------------------------------------------------
# 3. Shop arcade ring with curved concrete fascia
# ---------------------------------------------------------------------------
def curve(u):
    return 14.18 - .047 * u * u

rim = [(u, curve(u)) for u in range(-16, 17)] + [(18.4, 0), (0, -18.4), (-18.4, 0)]
for a, b in zip(rim, rim[1:] + rim[:1]):
    segbox(F, 'plinth', a, b, -.9, .38, .5, 0, .01)
    front = a[1] > 1.5 and b[1] > 1.5
    segbox(F, 'glassl', a, b, .45, 3.22, .035, .32 if front else .12, 0)
    segbox(F, 'frame', a, b, .38, .47, .1, .26 if front else .08, .004)      # sill
    segbox(F, 'frame', a, b, 3.18, 3.44, .1, .26 if front else .08, .004)     # head
    segbox(F, 'frame', a, b, 2.2, 2.26, .07, .29 if front else .1, .003)     # transom
    segbox(F, 'glow' if front else 'inner', a, b, -.1, 3.3, .1, 2.4 if front else .6, 0)
    mu, mv = a
    fbox(F, 'frame', mu, mv, .45, .045, .08, 2.78, 0, .003) if False else None
for u in range(-16, 17):
    v = curve(u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    fbox(F, 'frame', u - nu * .27, v - nv * .27, .45, .05, .09, 2.78, atan2(-.094 * u, 1) if False else math.atan(-.094 * u), .003)
# Street arcade. Recessed joinery, narrow transoms, weather strips and low stone kickplates.
for i in range(-16,16):
    u=i+.5
    slope=-.094*u
    n=sqrt(1+slope*slope)
    def strip(offset,h,w,d,height,mat):
        fbox(F,mat,u-slope*offset/n,curve(u)-.01175+offset/n,h,w,d,height,math.atan(slope),.003)
    strip(.012,.12,n,.105,.28,'stone')
    strip(.012,.4,n,.104,.075,'silver')
    strip(.012,2.53,n,.095,.055,'frame')
    strip(.012,3.14,n,.13,.125,'crown')
    strip(.012,2.57,.044,.09,.58,'frame')
    if i%2==0:
        strip(.012,.46,.048,.098,2.06,'frame')
    strip(.015,5.075,n,.19,.054,'silver')
# columns and the pipe pillars under the fascia
for u in range(-16, 17, 2):
    rot = math.atan(-.094 * u)
    fbox(F, 'conc', u, curve(u), -.9, .34, .28, 4.16, rot, .018)
    if u % 4 == 0:
        x, y = F(u, curve(u) + .79)
        lathe('conc', x, y, [(-.9, .22), (.38, .22), (.4, .17), (3.42, .17)], 14, .01)
# the curved fascia: bulging pipe section like the photographed grey ring
prof = [(-.46, 3.32), (1.44, 3.32), (1.69, 3.5), (1.84, 3.93), (1.77, 4.55), (1.54, 4.99), (1.37, 5.07), (-.46, 5.07)]
secs = []
for u in range(-16, 17):
    v = curve(u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    sec = []
    for d, h in prof:
        x, y = F(u + nu * d, v + nv * d)
        sec.append((x, y, h))
    secs.append(sec)
loft('fascia', secs, False, True, .02)
# joint ribs and little lamps along the fascia
for u in range(-15, 16, 2):
    v = curve(u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    # Narrow expansion joints follow the rolled fascia section.
    joint = []
    for d,h in prof[1:-1]:
        joint.append([(*F(u+nu*(d+q)+nv*w,v+nv*(d+q)-nu*w),h)
                      for q,w in [(-.025,-.012),(.014,-.012),(.014,.012),(-.025,.012)]])
    loft('plinth', joint, False, True, .002)
# Continuous folded coping and drip edge, mitred at each panel.
for d,h,w,height,finish in [(1.38,5.065,.24,.085,'silver'),(1.46,3.326,.12,.060,'crown')]:
    sections=[]
    for u in range(-16,17):
        n=sqrt(1+(.094*u)**2)
        sections.append([(*F(u+.094*u*(d+q)/n,curve(u)+(d+q)/n),h+z)
                         for q,z in [(-w/2,0),(w/2,0),(w/2,height),(-w/2,height)]])
    loft(finish,sections,False,True,.004)
for u in range(-16, 17, 4):
    v = curve(u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    x, y = F(u + nu * 1.23, v + nv * 1.23)
    lathe('silver', x, y, [(5.0, .034), (5.48, .034)], 8, 0)
    lathe('trim', x, y, [(5.43, .01), (5.46, .09), (5.55, .12), (5.62, .09), (5.67, 0)], 12, 0)
# terrace slab and parapet toward the dome
poly = []
for u in range(-16, 17):
    poly.append(F(u, curve(u)))
poly += [F(0, 0)]
prism('stone', poly, 3.32, 3.49, .01)
# round coping around the drum
lathe('stone', 0, 0, [(3.40, 10.2), (3.52, 10.2), (3.52, 9.4)], 64, .01) if False else None
for u in [-8, -4, 0, 4, 8]:
    x, y = F(u, sqrt(9.31 ** 2 - u * u))
    lathe('trim', x, y, [(3.42, .7), (6.44, .7)], 14, .01)

# green fabric canopy of the Parlament cafe
for i in range(-7, 1):
    v, t = curve(i), curve(i + 1)
    x0, y0 = F(i + .5, (v + t) / 2 + 2.9)
    # sloped fabric panel
    A0, A1 = F(i, v + 1.35), F(i + 1, t + 1.35)
    B0, B1 = F(i, v + 4.32), F(i + 1, t + 4.32)
    loft('awning', [[(A0[0], A0[1], 3.31), (A1[0], A1[1], 3.31), (A1[0], A1[1], 3.25), (A0[0], A0[1], 3.25)],
                    [(B0[0], B0[1], 2.73), (B1[0], B1[1], 2.73), (B1[0], B1[1], 2.67), (B0[0], B0[1], 2.67)]], False, True, .004)
    segbox(F, 'awning', (i, v + 4.32), (i + 1, t + 4.32), 2.5, 2.74, .02, 0, .004)
fbox(F, 'frame', -3.5, curve(-3.5) + 2.7, 3.24, 7.3, .05, .05, 0, .003)
for i in (-7, 0):
    x, y = F(i, curve(i) + 4.16)
    lathe('frame', x, y, [(-.0, .036), (2.8, .036)], 8, 0)
sign(F, 'P A R L A M E N T', -3.5, curve(-3.5) + 4.41, 2.48, 3.09, .38, 'p_green', 'p_cream', .317) if False else None
sign(F, 'PARLAMENT', -3.5, curve(-3.5) + 4.45, 2.48, 3.09, .38, 'p_green', 'p_cream', .317)
# cafe furniture: round tables, chairs
for u in (-5.81, -3.47, -1.14):
    v = curve(u) + 2.45
    x, y = F(u, v)
    lathe('dark', x, y, [(0, .26), (.05, .08), (.97, .055)], 10, 0)
    lathe('wood', x, y, [(.97, .4), (1.0, .4)], 16, .004)
    for sg in (-1, 1):
        fbox(F, 'wood', u + .68 * sg, v, .45, .42, .43, .05, 0, .004)
        fbox(F, 'wood', u + .89 * sg, v, .45, .05, .43, .47, 0, .004)
        for d in (-.16, .16):
            fbox(F, 'dark', u + .68 * sg, v + d, 0, .035, .035, .46, 0, .002)
# shop signs along the arcade
for i, (txt, u, w, bg, fg) in enumerate([('BUTIK AMRA', 4.24, 3.03, 'p_cream', 'p_brown'), ('INTIMO 2', 8.2, 3.03, 'p_dark', 'p_peach'),
                                          ('Sema.CH', 12.18, 3.03, 'p_navy', 'p_white'), ('LILIUM MODEST', -10.63, 3.03, 'p_beige', 'p_brown')]):
    sign(F, txt, u, curve(u) + .33, 2.62, w, .55, bg, fg, math.atan(-.094 * u))
# entrance doors to the shops: frame, leaf, handle
for u in (-12.5, 2.0, 6.2, 10.2):
    v = curve(u) - .0
    rot = math.atan(-.094 * u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    fbox(F, 'frame', u - nu * .27, v - nv * .27, .38, 1.5, .08, 2.14, rot, .004)
    fbox(F, 'glass', u - nu * .3, v - nv * .3, .5, 1.3, .03, 1.95, rot, 0)
    fbox(F, 'steel', u - nu * .22, v - nv * .22, 1.0, .04, .05, .9, rot, .002)

# ---------------------------------------------------------------------------
# 4. Oslobođenja wing, two storeys under a red hipped roof
# ---------------------------------------------------------------------------
def wbox(mat, u, v, z, w, d, h, bev=.01, rot=0.):
    fbox(W, mat, u, v, z, w, d, h, rot, bev)

wbox('peach', -23.56, 7, -.9, 21.74, 14, 7.34, .02)
wbox('plinth', -23.56, 14.0, -.9, 21.9, .34, 1.4, .02)
wbox('stone', -23.56, 14.12, .06, 21.8, .4, .12, .02)
for j in range(7):
    u = -32.69 + 3.08 * j
    # ground floor shop window: recessed glass with frame, sill and spandrel
    wbox('frame', u, 13.98, .5, 2.93, .2, .09, .004)
    wbox('frame', u, 13.98, 3.2, 2.93, .2, .1, .004)
    wbox('glass', u, 13.82, .55, 2.8, .04, 2.62, 0)
    wbox('frame', u, 13.98, 1.7, 2.9, .1, .05, .003)
    wbox('frame', u - 1.46, 13.98, .5, .06, .2, 2.8, .003)
    wbox('frame', u, 13.98, .5, .06, .2, 2.8, .003)
    wbox('conc', u - 1.54, 14.1, .06, .22, .3, 6.3, .02)           # pilaster
    # upper curtain wall
    wbox('frame', u, 13.98, 3.5, 2.93, .16, .08, .004)
    wbox('glass', u, 13.9, 3.55, 2.84, .04, 2.5, 0)
    wbox('frame', u, 13.98, 5.98, 2.93, .16, .08, .004)
    for k in (-.97, 0, .97):
        wbox('frame', u + k, 13.98, 3.55, .045, .16, 2.5, .002)
    wbox('frame', u, 13.98, 4.75, 2.9, .12, .04, .002)
    # rear glazing
    wbox('glass', u, -.02, 1, 2.84, .12, 4.88, 0)
    wbox('frame', u, .02, 1, 2.9, .18, .06, .003)
    wbox('frame', u, .02, 5.88, 2.9, .18, .06, .003)
wbox('conc', -23.56, 14.12, 3.2, 21.98, .42, .32, .02)
wbox('conc', -12.52, 14.1, .06, .22, .3, 6.3, .02)
# red roof: hip with eaves, ridge and gutter
def wp(u, v, z):
    x, y = W(u, v)
    return (x, y, z)
a, b, c, d = wp(-34.9, -.5, 6.44), wp(-12.2, -.5, 6.44), wp(-12.2, 14.5, 6.44), wp(-34.9, 14.5, 6.44)
e, f = wp(-28.45, 7, 8.5), wp(-18.67, 7, 8.5)
bm = group('tile', .006)
for pts in ([a, e, d][::-1], [b, f, e, a][::-1], [c, f, b][::-1], [d, e, f, c][::-1]):
    pass
# slab roof with thickness through two lofts
for sec in ([[a, b, c, d]],):
    pass
slope = [[wp(-34.9, -.5, 6.44), wp(-12.2, -.5, 6.44), wp(-12.2, 14.5, 6.44), wp(-34.9, 14.5, 6.44)]]
rb = group('tile', .01)
vs = {k: rb.verts.new(p) for k, p in dict(a=a, b=b, c=c, d=d, e=e, f=f).items()}
under = {k: rb.verts.new((p[0], p[1], p[2] - .16)) for k, p in dict(a=a, b=b, c=c, d=d, e=e, f=f).items()}
for q in (['a', 'e', 'd'], ['b', 'f', 'e', 'a'], ['c', 'f', 'b'], ['d', 'e', 'f', 'c']):
    try:
        rb.faces.new([vs[k] for k in q[::-1]])
    except ValueError:
        pass
    try:
        rb.faces.new([under[k] for k in q])
    except ValueError:
        pass
for k1, k2 in (('a', 'b'), ('b', 'c'), ('c', 'd'), ('d', 'a')):
    rb.faces.new([vs[k2], vs[k1], under[k1], under[k2]])
# gutters and ridge
for p1, p2 in ((a, b), (b, c), (c, d), (d, a)):
    mx, my = (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2
    L = sqrt((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2)
    box('metalg', mx, my, 6.27, L if abs(p2[0] - p1[0]) > abs(p2[1] - p1[1]) else .1, .1 if abs(p2[0] - p1[0]) > abs(p2[1] - p1[1]) else L, .12, 0, .004)
box('tile', (e[0] + f[0]) / 2, (e[1] + f[1]) / 2, 8.5, sqrt((e[0] - f[0]) ** 2 + (e[1] - f[1]) ** 2), .24, .12, -W.a if False else atan2(f[1] - e[1], f[0] - e[0]), .01)
sign(W, 'OSLOBOĐENJA', -23.5, 14.3, 2.7, 3.9, .58, 'p_blue', 'p_white')
sign(W, 'CENTAR ZA BIZNIS', -17.5, 14.3, 2.7, 3.9, .58, 'p_ice', 'p_navy')

# ---------------------------------------------------------------------------
# 5. Upper entrance: staircase, portico, fan of small cupolas
# ---------------------------------------------------------------------------
for side in (-1, 1):
    a2, b2 = (0, -18.36), (side * 18.36, 0)
    segbox(F, 'trim', a2, b2, 3.4, 6.03, .5, 0, .012)
    for j in range(3, 10):
        u = j * 1.7 * side
        fbox(F, 'conc', u, abs(u) - 18.40, -.9, .22, .26, 4.2, side * pi / 4, .015)
    for j in range(4, 9):
        u = j * 1.74 * side
        fbox(F, 'glass', u, abs(u) - 18.4, 4.06, 1.71, .08, 1.29, side * pi / 4, 0)
        fbox(F, 'frame', u, abs(u) - 18.5, 4.04, .054, .09, 1.34, side * pi / 4, .003)
        fbox(F, 'silver', u, abs(u) - 18.52, 4.03, 1.83, .16, .068, side * pi / 4, .004)
x, y = F(0, -13)
lathe('trim', x, y, [(3.3, 6.5), (3.62, 6.75), (3.88, 6.75)], 48, .01, False)
lathe('trim', x, y, [(3.88, 6.8), (6.11, 6.8), (6.11, 6.38)], 48, .01, False)
lathe('trim', x, y, [(3.75, 5.36), (6.19, 5.36)], 48, .01, False)
for i in range(-3, 4):
    a3 = i * .364
    u, v = 5.4 * sin(a3), -13 - 5.4 * cos(a3)
    fbox(F, 'glass', u, v, 4.01, 1.61, .1, 1.37, a3, 0)
    fbox(F, 'frame', u, v, 4.0, 1.7, .14, .06, a3, .004)
    fbox(F, 'frame', u, v, 5.34, 1.7, .14, .06, a3, .004)
    for sg in (-1, 1):
        fbox(F, 'frame', u + sg * .8 * cos(a3), v + sg * .8 * sin(a3), 4.0, .06, .14, 1.4, a3, .004)
    # small cupola (a half dome with ribs and a finial)
    cu_, cv_ = u * .9, -13 + (v + 13) * .9
    xx, yy = F(cu_, cv_)
    lathe('crown', xx, yy, [(6.39, .92), (6.52, .96), (6.74, .86), (6.95, .62), (7.15, .32), (7.28, 0)], 16, .005)
    lathe('gold', xx, yy, [(7.28, .04), (7.46, .0)], 8, 0) if False else None
    fbox(F, 'conc', u * 1.15, -13 + (v + 13) * 1.15, -.9, .38, .38, 4.3, 0, .015)
for i in range(21):
    fbox(F, 'stone', -6.7 + i * .31, -18.57, -.9, .317, 2.03, .94 + .18 + (i + 1) * .171, 0, .008)
fbox(F, 'trim', 0, -19.46, 3.34, 4.62, .69, .57, 0, .012)
sign(F, 'ISLAMSKI CENTAR ŽIVINICE', 0, -19.9, 3.38, 4.42, .51, 'p_green', 'p_cream', pi)
# entrance doors to the shops: frame, leaf, handle
for u in (-12.5, 2.0, 6.2, 10.2):
    v = curve(u) - .0
    rot = math.atan(-.094 * u)
    n = sqrt(1 + (.094 * u) ** 2)
    nu, nv = .094 * u / n, 1 / n
    fbox(F, 'frame', u - nu * .27, v - nv * .27, .38, 1.5, .08, 2.14, rot, .004)
    fbox(F, 'glass', u - nu * .3, v - nv * .3, .5, 1.3, .03, 1.95, rot, 0)
    fbox(F, 'steel', u - nu * .22, v - nv * .22, 1.0, .04, .05, .9, rot, .002)

# ---------------------------------------------------------------------------
# 6. Kiosk, planters, bollard stones, edge stripes
# ---------------------------------------------------------------------------
ku, kv = 3.72, 21.42
for mat, z0, w, d, h in (('dark', .0, 3.17, 2.32, .14), ('silver', .14, 3.22, 2.38, .9), ('glass', 1.04, 3.18, 2.29, 1.37), ('trim', 2.39, 3.53, 2.64, .08),
                         ('blue', 2.46, 3.47, 2.56, .32), ('silver', 2.78, 3.53, 2.62, .09)):
    fbox(F, mat, ku, kv, z0 - .0, w, d, h, 0, .01)
for s in (-1, 1):
    for j in (-1, 0, 1):
        fbox(F, 'trim', ku + j * 1.57, kv + s * 1.165, .12, .066, .07, 2.35, 0, .003)
    fbox(F, 'trim', ku, kv + s * 1.18, 1.01, 3.2, .17, .08, 0, .004)
sign(F, 'LILIUM MODEST', ku, kv + 1.4, 2.48, 1.96, .28, 'p_beige', 'p_brown') if False else None
for u, v in ((-13.9, 10), (-9.69, 14.2), (-7.7, 16.3), (10.7, 12.3)):
    fbox(F, 'stone', u, v, -.1, 2.58, 1.08, .55, .37, .015)
    fbox(F, 'earth', u, v, .45, 2.37, .91, .04, .37, 0)
    for i in (-1, 0, 1):
        xx, yy = F(u + i * .81, v + .32 * i)
        top = 2.53 if not i else 1.45
        if not i:
            lathe('foliage', xx, yy, [(.46, .0), (.5, .38), (.9, .5), (1.4, .38), (1.9, .22), (2.3, .08), (top, 0)], 14, 0)
        else:
            lathe('shrub', xx, yy, [(.46, .0), (.5, .3), (.7, .46), (.95, .5), (1.2, .44), (1.4, .28), (1.5, .1), (1.55, 0)], 14, 0)
for i in range(9):
    u = -12 + 2 * i
    v = 20 - .029 * u * u
    if -8 < u < 1:
        continue
    xx, yy = F(u, v)
    lathe('stone', xx, yy, [(-.1, .36), (.24, .36), (.5, .28), (.82, .2)], 12, .01) if False else lathe('stone', xx, yy, [(-.1, .36), (.2, .37), (.34, .3), (.62, 0)], 12, .01)
for i in range(36):
    x, y = W(-24 + i, 27.05)
    box('yellow' if i % 2 else 'char', x, y, -.15, .99, .22, .26, -STREET, .012)

emit('landmark_islamski_centar', 'Islamski centar Živinice', (.26, .05))
