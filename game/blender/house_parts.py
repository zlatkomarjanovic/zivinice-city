"""Balconies, exterior staircases, roof and eave parts, chimneys and mounted equipment for family houses.
Dimensions follow common Bosnian practice: 1.2 m deep cast concrete balconies, 0.9 to 1.0 m railings,
half round PVC gutters and 80 mm downpipes, clay ridge caps. Appearance is estimated."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from house_lib import *

CONCRETE = 'plaster_white|#fffdf6'


def balcony(width, style, detail=2):
    """Cast concrete balcony. Origin on the facade plane at the centre of the slab edge, slab top at z = -0.02."""
    b = B(detail)
    D = 1.2
    bv = .006 if detail else 0
    b.box((width, D + .08, .16), (0, -D / 2 + .04, -.1), CONCRETE, bv)
    if detail:
        b.box((width - .06, .03, .03), (0, -D + .015, -.185), CONCRETE, 0)  # drip groove edge
    top = .98
    side_xs = (-width / 2 + .04, width / 2 - .04)
    if style == 'iron':
        col = 'iron_black'
        for x in side_xs:
            b.box((.04, .04, top), (x, -D + .06, top / 2), col, .003)
        for y in (-D + .06, -.06):
            for x in side_xs:
                pass
        # front bars and ornamental diamond fills
        n = int((width - .1) / .13)
        for i in range(n + 1):
            x = -width / 2 + .06 + i * (width - .12) / n
            b.box((.016, .016, top - .12), (x, -D + .06, .06 + (top - .12) / 2), col, 0)
        b.box((.05, .03, .03), (0, -D + .06, top - .015), col, .003, ) if False else None
        b.box((width - .06, .045, .035), (0, -D + .06, top), col, .004)
        b.box((width - .06, .03, .03), (0, -D + .06, .07), col, .003)
        if detail:
            for i in range(0, n, 2):
                x = -width / 2 + .06 + (i + .5) * (width - .12) / n
                b.box((.07, .012, .07), (x, -D + .06, top * .55), col, 0, rot=(0, math.pi / 4, 0))
        for sx in (-1, 1):
            m = 6
            for j in range(m):
                y = -D + .06 + (D - .1) * (j + .5) / m
                b.box((.016, .016, top - .12), (sx * (width / 2 - .04), y, .06 + (top - .12) / 2), col, 0)
            b.box((.045, D - .08, .035), (sx * (width / 2 - .04), -D / 2 + .01, top), col, .004)
    elif style == 'bars':
        col = 'steel'
        for x in side_xs:
            b.box((.045, .045, top), (x, -D + .06, top / 2), col, .004)
        b.box((width - .06, .05, .05), (0, -D + .06, top), col, .006)
        n = int((width - .1) / .11)
        for i in range(n + 1):
            x = -width / 2 + .06 + i * (width - .12) / n
            b.box((.02, .02, top - .1), (x, -D + .06, .05 + (top - .1) / 2), col, 0)
        b.box((width - .06, .03, .03), (0, -D + .06, .07), col, .004)
        for sx in (-1, 1):
            for j in range(5):
                y = -D + .06 + (D - .1) * (j + .5) / 5
                b.box((.02, .02, top - .1), (sx * (width / 2 - .04), y, .05 + (top - .1) / 2), col, 0)
            b.box((.05, D - .08, .05), (sx * (width / 2 - .04), -D / 2 + .01, top), col, .006)
    elif style == 'glass':
        for x in (-width / 2 + .05, width / 2 - .05):
            b.box((.05, .05, top + .02), (x, -D + .08, top / 2), 'steel', .004)
        b.box((width - .1, .014, top - .12), (0, -D + .08, .1 + (top - .12) / 2), 'glass', 0)
        b.box((width - .06, .04, .04), (0, -D + .08, top + .02), 'steel', .006)
        for sx in (-1, 1):
            b.box((.014, D - .16, top - .12), (sx * (width / 2 - .05), -D / 2 + .01, .1 + (top - .12) / 2), 'glass', 0)
            b.box((.04, D - .1, .04), (sx * (width / 2 - .05), -D / 2 + .02, top + .02), 'steel', .006)
    else:  # concrete balustrade with turned balusters
        col = CONCRETE
        for x in (-width / 2 + .09, width / 2 - .09):
            b.box((.16, .16, top), (x, -D + .1, top / 2), col, .008)
        b.box((width, .2, .09), (0, -D + .1, top + .045), col, .012)
        b.box((width, .2, .08), (0, -D + .1, .04 + .02), col, .01)
        n = int((width - .4) / .17)
        for i in range(n + 1):
            x = -width / 2 + .22 + i * (width - .44) / max(1, n)
            b.cyl(.04, top - .15, (x, -D + .1, .1 + (top - .15) / 2), col, (0, 0, 0), 10 if detail else 6, .05)
            if detail:
                b.cyl(.058, .06, (x, -D + .1, .1 + (top - .15) * .4), col, (0, 0, 0), 10, .04)
        for sx in (-1, 1):
            b.box((.2, D - .1, .09), (sx * (width / 2 - .1), -D / 2 + .04, top + .045), col, .012)
            b.box((.2, D - .1, .08), (sx * (width / 2 - .1), -D / 2 + .04, .06), col, .01)
            m = 5
            for j in range(m):
                y = -D + .1 + (D - .2) * (j + .5) / m
                b.cyl(.04, top - .15, (sx * (width / 2 - .1), y, .1 + (top - .15) / 2), col, (0, 0, 0), 10 if detail else 6, .05)
    return b


def stairs(side, detail=2):
    """Exterior concrete staircase to the upper floor. Origin on the facade plane at the stair foot, ground level.
    Climbs along +X for side=1 and along -X for side=-1. Rise 3.2 m (18 risers), width 1.1 m."""
    b = B(detail)
    n, rise, tread = 18, 3.2 / 18, .28
    W = 1.1
    pts = [(0, 0)]
    for i in range(n):
        pts += [(i * tread, (i + 1) * rise), ((i + 1) * tread, (i + 1) * rise)]
    L = n * tread
    # top landing 1.2 m deep
    pts = [(0, 0), (0, rise)] + [p for i in range(1, n) for p in ((i * tread, i * rise + rise), ((i + 1) * tread, i * rise + rise))]
    pts = [(0, 0)]
    for i in range(n):
        pts += [(i * tread, (i + 1) * rise), ((i + 1) * tread, (i + 1) * rise)]
    pts += [(L + 1.1, n * rise), (L + 1.1, 0)]
    pts = [(side * x, z) for x, z in pts]
    if side < 0:
        pts.reverse()
    o = K.extrude_profile('stairs', pts, W, CONCRETE, axis='Y')
    o.location = (0, -W / 2, 0)
    b.parts.append(K.finish(o, bevel=.01 if detail else 0, segments=1))
    # steel railing on the open side
    y = -W + .04
    top = .95
    r_top = n * rise
    for i in range(0, n + 1, 3):
        x = side * i * tread
        z = (i + 1) * rise if i < n else n * rise
        b.box((.04, .04, top), (x, y, z + top / 2), 'steel', .003)
        if detail:
            b.box((.02, .02, top - .2), (x + side * tread * .5, y, z + .1 + (top - .2) / 2), 'steel', 0)
    ang = math.atan2(rise, tread)
    length = math.hypot(L, n * rise)
    cx, cz = side * L / 2, (n * rise) / 2 + rise + top
    b.box((length, .05, .05), (cx, y, cz), 'steel', .006, rot=(0, -ang * side * -1 if False else (-ang if side > 0 else ang), 0))
    for k in range(1, int(L / tread * .5)):
        x = side * k * tread * 2
        z = (k * 2 + 1) * rise
        b.box((.02, .02, top - .15), (x, y, z + .1 + (top - .15) / 2), 'steel', 0)
    # landing rail
    for xs in (L, L + 1.1):
        b.box((.04, .04, top), (side * xs, y, n * rise + top / 2), 'steel', .003)
    b.box((1.1, .05, .05), (side * (L + .55), y, n * rise + top), 'steel', .006)
    return b


def gutter(detail=2):
    """Half round PVC gutter, 1 m long along +X, hung under the roof edge. Origin at the start of the run
    on the roof edge line, opening faces up, front is -Y."""
    b = B(detail)
    r = .058
    n = 10 if detail else 5
    outer = [(-r * math.sin(math.pi * i / n * 1.0) * 0 - r * math.sin(math.pi * (i / n)) , -r * math.cos(math.pi * (i / n))) for i in range(n + 1)]
    # half circle from the back (y>0 toward the roof) round the front to the other side, open at the top
    pts_o = [(-r * math.sin(math.pi * i / n), -r * math.cos(math.pi * i / n) + r) for i in range(n + 1)]
    pts_i = [(-(r - .004) * math.sin(math.pi * i / n), -(r - .004) * math.cos(math.pi * i / n) + r) for i in range(n + 1)]
    prof = pts_o + list(reversed(pts_i))
    # profile coordinates are (y, z): y = -r..0 front is -Y; shift so the back lip touches the roof line
    prof = [(y - r, z - 2 * r) for y, z in prof]
    b.prof(prof, 1.0, 'pvc_white', 'X', (.5, 0, 0))
    b.box((1.0, .014, .02), (.5, -2 * r - .002, 0), 'pvc_white', 0) if False else None
    b.box((1.0, .012, .03), (.5, .0, -.008), 'pvc_white', 0)       # back lip against the fascia
    if detail:
        for x in (.12, .6, .96):
            b.box((.012, .13, .02), (x, -.055, .01), 'metal_galvanized', 0)
    return b


def downpipe(detail=2):
    """Round 80 mm downpipe 3 m tall with wall brackets and a bend at the top. Origin at the ground foot,
    centre of the pipe, 6 cm in front of the wall."""
    b = B(detail)
    seg = 12 if detail else 6
    b.cyl(.04, 3.0, (0, -.06, 1.5), 'pvc_white', (0, 0, 0), seg)
    if detail:
        for z in (.4, 1.4, 2.4):
            b.box((.012, .06, .03), (0, -.03, z), 'metal_galvanized', 0)
            b.cyl(.045, .03, (0, -.06, z), 'metal_galvanized', (0, 0, 0), 12)
    b.cyl(.04, .4, (0, -.2, 3.08), 'pvc_white', (math.pi / 2 + .5, 0, 0), seg)
    b.cyl(.04, .26, (0, -.06, .08), 'pvc_white', (0, 0, 0), seg) if False else None
    return b


def ridge(detail=2):
    """Clay ridge cap 1 m long along +X, origin at the start on the ridge line."""
    b = B(detail)
    r = .13
    n = 8 if detail else 4
    pts = [(-r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n) + .0) for i in range(n + 1)]
    pts_i = [(-(r - .014) * math.cos(math.pi * i / n), (r - .014) * math.sin(math.pi * i / n)) for i in range(n + 1)]
    prof = pts + list(reversed(pts_i))
    b.prof(prof, 1.0, 'roof_tile_red', 'X', (.5, 0, 0))
    return b


def chimney(style, detail=2):
    """Chimney stack standing on the roof, origin at the base on the roof surface. Extends 1.4 m below for slopes."""
    b = B(detail)
    if style == 'a':   # exposed red brick with concrete cap
        b.box((.56, .56, 2.2), (0, 0, .5), 'brick_red', .008)
        b.box((.66, .66, .08), (0, 0, 1.64), CONCRETE, .008)
        b.box((.4, .4, .14), (0, 0, 1.72), 'metal_galvanized', .004)
        if detail:
            b.box((.46, .46, .04), (0, 0, 1.1), CONCRETE, 0)
    elif style == 'b':  # plastered with sheet cap
        b.box((.6, .6, 2.1), (0, 0, .45), 'plaster_white|#fffdf6', .01)
        b.box((.7, .7, .07), (0, 0, 1.52), CONCRETE, .008)
        b.cyl(.09, .5, (0, 0, 1.8), 'metal_galvanized', (0, 0, 0), 12)
        b.cyl(.2, .12, (0, 0, 2.1), 'metal_galvanized', (0, 0, 0), 12, .02)
    else:   # twin flue
        b.box((.95, .5, 2.0), (0, 0, .4), 'brick_red', .008)
        b.box((1.04, .6, .08), (0, 0, 1.44), CONCRETE, .008)
        for x in (-.22, .22):
            b.box((.3, .3, .35), (x, 0, 1.7), 'brick_red', .006)
            b.box((.34, .34, .05), (x, 0, 1.9), CONCRETE, .004)
    return b


def snowguard(detail=2):
    """Roof snow guard rail, 1 m long along +X, origin at the start, 4 cm above the roof."""
    b = B(detail)
    b.cyl(.012, 1.0, (.5, 0, .09), 'metal_painted|#6c3b2a', (0, math.pi / 2, 0), 8)
    b.cyl(.012, 1.0, (.5, 0, .17), 'metal_painted|#6c3b2a', (0, math.pi / 2, 0), 8)
    for x in (.02, .98):
        b.box((.02, .02, .18), (x, 0, .09), 'metal_painted|#6c3b2a', 0)
    return b


def dish(detail=2):
    """Satellite dish 60 cm on a wall bracket, origin at the wall plane."""
    b = B(detail)
    grey, dark, zinc = 'metal_painted|#d8d8d4', 'metal_painted|#2b2d2f', 'metal_galvanized'
    n, rings = (24, 4) if detail else (12, 2)
    tilt = .32
    cy, cz = -.235, .05          # the lowest point of the bowl, in front of its bracket

    def at(r, a, back=0.0):
        # A shallow paraboloid, 6 cm deep, that opens forward (-Y) and a little upward.
        x, u, d = r * .28 * math.cos(a), r * .30 * math.sin(a), .062 * r * r - back
        return (x, cy - d * math.cos(tilt) + u * math.sin(tilt), cz + u * math.cos(tilt) + d * math.sin(tilt))

    verts, faces = [at(0, 0), at(0, 0, .006)], []
    for side in (0, .006):
        for k in range(1, rings + 1):
            verts += [at(k / rings, 2 * math.pi * j / n, side) for j in range(n)]
    front, rear = 2, 2 + rings * n
    for j in range(n):
        i = (j + 1) % n
        faces += [(0, front + j, front + i), (1, rear + i, rear + j)]
        for k in range(rings - 1):
            p, q = front + k * n, rear + k * n
            faces += [(p + j, p + n + j, p + n + i, p + i), (q + i, q + n + i, q + n + j, q + j)]
        p, q = front + (rings - 1) * n, rear + (rings - 1) * n
        faces.append((p + j, q + j, q + i, p + i))
    b.poly(verts, faces, grey)
    b.box((.11, .012, .16), (0, -.006, 0), zinc, .003 if detail else 0)
    b.cyl(.019, .2, (0, -.11, 0), zinc, (math.pi / 2, 0, 0), 12 if detail else 6)
    b.box((.07, .05, .1), (0, -.205, .01), dark, .006 if detail else 0)
    # The arm runs from the lower rim to the focus and carries the converter.
    foot, focus = at(.96, -math.pi / 2), (0, -.52, .0)
    d = [focus[k] - foot[k] for k in range(3)]
    b.cyl(.01, math.sqrt(sum(v * v for v in d)), tuple((foot[k] + focus[k]) / 2 for k in range(3)), zinc,
          (math.atan2(math.hypot(d[0], d[1]), d[2]), 0, 0), 10 if detail else 5)
    b.cyl(.022, .09, (0, -.5, .03), grey, (math.pi / 2 - .1, 0, 0), 14 if detail else 6)
    if detail:
        b.cyl(.03, .02, (0, -.455, .034), dark, (math.pi / 2 - .1, 0, 0), 14)
    return b


def ac_unit(detail=2):
    """Outdoor split air conditioner on wall brackets. 80 x 30 x 55 cm, origin at wall plane, bottom centre."""
    b = B(detail)
    b.box((.8, .3, .55), (0, -.15 - .04, .3), 'plastic|#ebebe8', .02, 2)
    if detail:
        b.cyl(.2, .02, (-.13, -.305, .3), 'iron_black', (math.pi / 2, 0, 0), 24)
        for r in (.06, .11, .16, .2):
            b.cyl(r, .012, (-.13, -.312, .3), 'iron_black', (math.pi / 2, 0, 0), 20)
        b.box((.14, .012, .4), (.27, -.307, .3), 'plastic|#cfcfcb', .003)
        for s in (-1, 1):
            b.box((.04, .09, .04), (s * .27, -.03, .05), 'metal_galvanized', 0)
    b.box((.04, .06, .04), (.34, -.02, .12), 'plastic|#cfcfcb', 0) if False else None
    return b


def meterbox(detail=2):
    """Electricity meter box 40 x 20 x 55 cm with window, plus conduit stub. Origin at wall plane, bottom centre."""
    b = B(detail)
    b.box((.4, .17, .55), (0, -.085, .275), 'plastic|#cfcfcb', .01, 2)
    b.box((.28, .01, .22), (0, -.175, .38), GLASS, 0)
    if detail:
        b.box((.33, .012, .27), (0, -.172, .38), 'plastic|#8d8d88', .002)
        b.box((.34, .012, .14), (0, -.176, .13), 'plastic|#d8d8d4', .002)
        b.cyl(.014, .5, (.1, -.06, .8), 'plastic|#202020', (0, 0, 0), 8)
        b.cyl(.014, .5, (-.1, -.06, .8), 'plastic|#202020', (0, 0, 0), 8)
    return b


def solar(detail=2):
    """Roof mounted PV module 1.05 x 1.75 m with aluminium frame, lying on the XY plane, origin at centre bottom
    edge; the game tilts it onto the roof plane. Front side is +Z in Blender before export."""
    b = B(detail)
    w, d, t = 1.05, 1.75, .035
    b.box((w, d, t), (0, d / 2, .05), 'aluminium', .004)
    b.box((w - .05, d - .05, .006), (0, d / 2, .05 + t / 2 - .001), 'house_solar', 0)
    if detail:
        for i in range(1, 6):
            b.box((.004, d - .06, .002), (-w / 2 + .03 + i * (w - .06) / 6, d / 2, .05 + t / 2 + .002), 'aluminium', 0)
        for j in range(1, 10):
            b.box((w - .06, .004, .002), (0, .03 + j * (d - .06) / 10, .05 + t / 2 + .002), 'aluminium', 0)
    for y in (.3, 1.45):
        b.box((w + .1, .04, .04), (0, y, .015), 'aluminium', 0)
    return b


def canopy_flat(detail=2):
    """Concrete entrance canopy 1.9 x 1.1 m on two wall brackets, origin on the wall plane at the underside."""
    b = B(detail)
    b.box((1.9, 1.1, .1), (0, -.55, 0), CONCRETE, .012, 2)
    b.box((1.9, .1, .08), (0, -1.1, .05), CONCRETE, .012 if detail else 0, 2 if detail else 1)
    for s in (-1, 1):
        b.cyl(.021, 1.0, (s * .8, -1.0, -.5), 'metal_painted|#2e3236', (0, 0, 0), 14 if detail else 6)
        if detail:
            b.cyl(.045, .012, (s * .8, -1.0, -.056), 'metal_painted|#2e3236', (0, 0, 0), 16)
    if detail:
        # drip groove under the front edge
        b.box((1.84, .014, .012), (0, -1.06, -.052), CONCRETE, 0)
        b.box((1.7, .03, .04), (0, -.04, -.04), 'metal_galvanized', 0)
    return b


def canopy_gable(detail=2):
    """Small tiled porch roof 1.9 x 1.3 m on timber posts, origin on the wall plane at the underside."""
    b = B(detail)
    for s in (-1, 1):
        b.box((.1, .1, 2.3), (s * .85, -1.2, -1.15), 'wood_painted|#5b3b24', .006)
    b.box((1.9, .12, .12), (0, -1.2, .06), 'wood_painted|#5b3b24', .006)
    sl = [(0, 0), (-.0, .0)]
    pts = [(0, -.05), (-1.4, -.05), (-1.4, .07), (0, .55), ]
    # sloped roof as a thin wedge: profile (y, z)
    prof = [(-1.45, .0), (.0, .66), (.0, .72), (-1.45, .08)]
    if detail:
        # Clay tiles: four courses that overlap, each a row of rolls.
        rows, rolls, seg = 4, 10, 4
        rise = .64 / 1.45
        for c in range(rows):
            y0, y1 = -1.47 + c * 1.47 / rows, -1.47 + (c + 1) * 1.47 / rows + .05
            verts, faces = [], []
            m = rolls * seg
            for i in range(m + 1):
                x = -1.05 + 2.1 * i / m
                w = .034 * abs(math.sin(math.pi * i / seg)) ** .8
                for y, z in ((y0, .024), (y1, 0)):
                    lift = .055 + (y + 1.45) * rise + z
                    verts += [(x, y, lift + w), (x, y, lift - .014 + w * .8)]
            for i in range(m):
                a, d = i * 4, (i + 1) * 4
                faces += [(a, d, d + 2, a + 2), (a + 1, d + 1, d, a)]
            b.poly(verts, faces, 'roof_tile_red')
        b.prof([(-1.45, .0), (.0, .66), (.0, .69), (-1.45, .045)], 2.06, 'wood_painted|#5b3b24', 'X', (0, 0, 0))
        for x in np_range(-.9, .9, 5):   # rafter ends under the eave
            b.box((.06, .16, .07), (x, -1.4, -.01), 'wood_painted|#5b3b24', .006, 1, (.42, 0, 0))
    else:
        b.prof(prof, 2.1, 'roof_tile_red', 'X', (0, 0, 0))
    prof2 = [(-1.45, .0), (-.0, .66), (-.0, 0)]
    b.prof(prof2, 1.9, 'wood_painted|#5b3b24', 'X', (0, 0, 0))
    return b


def canopy_terrace(detail=2):
    """Terrace canopy 3.6 x 2.8 m: steel posts and a polycarbonate sheet roof sloping away from the wall."""
    b = B(detail)
    for x in (-1.7, 1.7):
        b.box((.09, .09, 2.5), (x, -2.7, 1.25), 'metal_painted|#2e3236', .005)
    b.box((3.7, .08, .12), (0, -2.7, 2.5), 'metal_painted|#2e3236', .005)
    for x in np_range(-1.7, 1.7, 8):
        b.prof([(0, 2.62), (-2.8, 2.38), (-2.8, 2.42), (0, 2.66)], .09, 'metal_painted|#2e3236', 'X', (x, 0, 0))
    b.prof([(0, 2.66), (-2.8, 2.42), (-2.8, 2.4), (0, 2.64)], 3.7, 'house_poly', 'X', (0, 0, 0))
    return b


def np_range(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


def lamp(detail=2):
    """Wall lantern by the entrance, origin at the wall plane."""
    b = B(detail)
    dark = 'metal_painted|#2b2d2f'
    n = 16 if detail else 8
    b.cyl(.058, .02, (0, -.01, 0), dark, (math.pi / 2, 0, 0), n)
    b.cyl(.012, .07, (0, -.05, .03), dark, (math.pi / 2, 0, 0), 10 if detail else 5)
    # Lantern: a glass that widens upward between a foot and a hood, held by four bars.
    b.cyl(.045, .15, (0, -.1, -.025), 'emissive_warm', (0, 0, 0), n, .058)
    b.cyl(.05, .018, (0, -.1, -.109), dark, (0, 0, 0), n)
    b.cyl(.078, .045, (0, -.1, .073), dark, (0, 0, 0), n, .02)
    if detail:
        b.cyl(.078, .008, (0, -.1, .047), dark, (0, 0, 0), n)
        b.cyl(.012, .026, (0, -.1, .106), dark, (0, 0, 0), 10, .004)
        for i in range(4):
            a = math.pi / 4 + i * math.pi / 2
            b.cyl(.0045, .155, (.056 * math.cos(a), -.1 + .056 * math.sin(a), -.025), dark, (0, 0, 0), 6)
    return b


def main():
    L = lambda n, f, t, g='Kuće · dijelovi': export_lods(n, f, t, g)
    for w, tag in ((2.4, '24'), (3.4, '34')):
        for st in ('iron', 'bars', 'glass', 'concrete'):
            L('house_balcony_%s_%s' % (st, tag), lambda d, w=w, st=st: balcony(w, st, d), 'Balkon %s %.1f m' % (st, w))
    L('house_stairs_ext_r', lambda d: stairs(1, d), 'Vanjske stepenice desno')
    L('house_stairs_ext_l', lambda d: stairs(-1, d), 'Vanjske stepenice lijevo')
    L('house_gutter', gutter, 'Oluk')
    L('house_downpipe', downpipe, 'Oluk vertikala')
    L('house_ridge', ridge, 'Sljemenjak')
    for st in 'abc':
        L('house_chimney_' + st, lambda d, st=st: chimney(st, d), 'Dimnjak ' + st.upper())
    L('house_snowguard', snowguard, 'Snjegobran')
    L('house_dish', dish, 'Satelitska antena')
    L('house_ac_unit', ac_unit, 'Klima vanjska jedinica')
    L('house_meterbox', meterbox, 'Ormarić brojila')
    L('house_solar', solar, 'Solarni panel')
    L('house_canopy_flat', canopy_flat, 'Nadstrešnica betonska')
    L('house_canopy_gable', canopy_gable, 'Nadstrešnica sa crijepom')
    L('house_canopy_terrace', canopy_terrace, 'Nadstrešnica terase')
    L('house_lamp', lamp, 'Zidna lampa')


main()
