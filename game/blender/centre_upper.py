"""Upper-floor window and balcony modules for the Bulevar and Oslobodjenja
frontages: recessed PVC windows with sills and roller-blind boxes, and a
cantilevered balcony bay with a steel balustrade and planter. The wall plane is
y = 0, the reveal runs to +Y. Proportions follow Walk01 and Architecture/bul7.jpg."""
import math, os, sys, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from shop_lib import *

PL = 'plaster_white|#e6dfd0'
PVC = 'pvc_white'
GLASS = 'glass_shop'


def window(w=2.4, h=1.55, blind=0.0, curtain=False):
    P = fresh()
    rev = .26
    # reveal frame cut into the wall (four jambs) and a projecting sill
    t = .14
    P.box(PL, (w + 2 * t, rev, t), (0, rev / 2, h + t / 2), .008)
    P.box(PL, (w + 2 * t, rev, t * .6), (0, rev / 2, -t * .3), .008)
    for sx in (-1, 1):
        P.box(PL, (t, rev, h), (sx * (w / 2 + t / 2), rev / 2, h / 2), .008)
    P.box('concrete|#cfcac0', (w + .3, .13, .045), (0, -.055, -.02), .008)
    P.box('aluminium', (w + .1, .05, .012), (0, -.02, .0), .003)
    y = .15
    P.frame(PVC, w, h, .07, .1, (0, y, h / 2), .005)
    # two casements and a narrow fixed light
    cw = w * .36
    for sx in (-1, 1):
        cx = sx * (w / 2 - cw / 2 - .05)
        P.frame(PVC, cw, h - .1, .055, .08, (cx, y - .015, h / 2), .004)
        P.box(GLASS, (cw - .1, .01, h - .22), (cx, y - .015, h / 2), 0)
        P.box('chrome', (.02, .035, .1), (cx - sx * (cw / 2 - .05), y - .075, h * .5), .003)
    P.frame(PVC, w * .2, h - .1, .05, .08, (0, y - .01, h / 2), .004)
    P.box(GLASS, (w * .2 - .08, .01, h - .22), (0, y - .01, h / 2), 0)
    if curtain:
        P.box('fabric_awning|#e9e0cf', (w * .8, .015, h * .8), (0, y + .06, h * .55), 0)
    # roller-blind box, optionally part-lowered
    P.box(PVC, (w + .06, .14, .13), (0, .1, h - .02), .01)
    if blind > 0:
        n = int(blind * h / .05)
        for i in range(n):
            P.box('plastic|#e7e1d2', (w - .06, .02, .045), (0, y - .035, h - .1 - i * .05), 0)
    return P


def balcony(w=3.0, drop=.18, depth=1.15):
    P = fresh()
    # slab with a drip edge, steel rail with round balusters and a timber handrail
    P.box('concrete|#d9d4c8', (w, depth, drop), (0, -depth / 2, -drop / 2), .01)
    P.box('plaster_white|#f1ece0', (w, .06, drop + .04), (0, -depth + .03, -drop / 2), .006)
    P.box('concrete|#cfcac0', (w - .1, depth - .1, .015), (0, -depth / 2, .008), .004)
    top = .98
    for sx in (-1, 1):
        P.box('metal_painted|#eae6dc', (.05, .05, top), (sx * (w / 2 - .04), -depth + .06, top / 2), .005)
        P.box('metal_painted|#eae6dc', (.05, depth - .1, .05), (sx * (w / 2 - .04), -depth / 2 - .02, top), .005)
        for j in range(8):
            P.cyl('metal_painted|#eae6dc', .011, top - .1, (sx * (w / 2 - .04), -.12 - j * (depth - .25) / 7, top / 2 + .02), seg=6, bevel=0)
    n = int((w - .2) / .12)
    for i in range(n + 1):
        P.cyl('metal_painted|#eae6dc', .011, top - .1, (-w / 2 + .1 + i * (w - .2) / n, -depth + .06, top / 2 + .02), seg=6, bevel=0)
    P.box('metal_painted|#eae6dc', (w - .06, .05, .05), (0, -depth + .06, top), .005)
    P.box('metal_painted|#eae6dc', (w - .06, .04, .03), (0, -depth + .06, .1), .004)
    P.box('wood_natural|#8a5f3a', (w - .1, .08, .03), (0, -depth + .06, top + .04), .008)
    # planter box on the rail
    P.box('wood_painted|#6a4a32', (1.0, .22, .2), (-.7, -depth + .2, top + .15), .008)
    for i in range(7):
        P.cyl('leaf_geranium|#3f6b34', .09, .14, (-1.1 + i * .13, -depth + .2, top + .3), seg=6, bevel=0)
    return P


G = 'Gornje etaže'
export('centre_window_blind', window(2.4, 1.55, blind=.45), 'Prozor, PVC, spuštena roletna', G, 'estimated', lod_ratio=.4)
export('centre_window_plain', window(2.4, 1.55), 'Prozor, PVC', G, 'estimated', lod_ratio=.4)
export('centre_window_curtain', window(2.4, 1.55, curtain=True), 'Prozor sa zavjesom', G, 'estimated', lod_ratio=.4)
export('centre_window_small', window(1.3, 1.4), 'Mali prozor, PVC', G, 'estimated', lod_ratio=.4)
export('centre_balcony', balcony(), 'Balkon s ogradom', G, 'estimated', lod_ratio=.4)
