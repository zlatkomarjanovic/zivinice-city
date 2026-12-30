"""Modular ground-floor shopfront kit for the pedestrian centre.

Each bay is 3.0 m wide and 3.0 m high. Its outer plane is y = 0, the reveal is
0.34 m deep and the frame sits 0.2 m back, glazing set into aluminium or PVC,
with bulkhead, threshold, drip sill and roller-shutter housing. Bays tile along
the frontage. Proportions follow the shopfronts in Walk01 (08:40 to 12:20) and
Architecture/bul*.jpg. Colours and layouts are visual estimates."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from shop_lib import *

W, H, REV = 3.0, 3.0, .34
OPEN_W, OPEN_H = 2.7, 2.55
PLASTER = 'plaster_white|#e6dfd0'
ALUD = 'aluminium|#33373a'
ALUL = 'aluminium'
GLASS = 'glass_shop'
STEP = 'paver_grey|#a9a8a4'


def surround(P, plaster=PLASTER, bulk=.55):
    """Wall around the opening: piers, lintel, reveal faces, threshold."""
    pw = (W - OPEN_W) / 2
    for sx in (-1, 1):
        P.box(plaster, (pw, REV, H), (sx * (W / 2 - pw / 2), REV / 2, H / 2), .008)
    P.box(plaster, (OPEN_W, REV, H - OPEN_H), (0, REV / 2, OPEN_H + (H - OPEN_H) / 2), .008)
    # threshold slab and a drip nose for the bulkhead
    P.box(STEP, (OPEN_W, .5, .06), (0, -.12, .03), .008)
    P.box(STEP, (OPEN_W, .08, .02), (0, -.04, .06), .004)


def roller_housing(P, mat=ALUD):
    P.box(mat, (OPEN_W, .2, .18), (0, .17, OPEN_H - .09), .01)
    for sx in (-1, 1):
        P.box(mat, (.04, .05, OPEN_H - .2), (sx * (OPEN_W / 2 - .02), .1, (OPEN_H - .2) / 2), .004)


def mullions(P, mat, xs, y, t=.045, d=.07, z0=.55, z1=OPEN_H - .2):
    for x in xs:
        P.box(mat, (t, d, z1 - z0), (x, y, (z0 + z1) / 2), .004)


def bay_alu():
    P = fresh()
    surround(P)
    roller_housing(P)
    y = .17
    # outer frame
    P.frame(ALUD, OPEN_W - .04, OPEN_H - .22, .06, .09, (0, y, (OPEN_H - .22) / 2 + .0), .005)
    # bulkhead panel with tile and a window cill
    P.box('tile_porcelain|#3d4043', (OPEN_W - .12, .05, .5), (0, y - .045, .31), .005)
    P.box(ALUL, (OPEN_W - .02, .1, .03), (0, y - .1, .575), .005)
    # glass in three panes with slender mullions and a transom
    P.box(GLASS, (OPEN_W - .14, .012, OPEN_H - .9), (0, y + .0, .6 + (OPEN_H - .9) / 2), 0)
    mullions(P, ALUD, [-OPEN_W / 6, OPEN_W / 6], y - .005)
    P.box(ALUD, (OPEN_W - .12, .08, .05), (0, y - .005, OPEN_H - .5), .004)
    # vent louvre above the transom
    for i in range(6):
        P.box(ALUD, (OPEN_W - .3, .02, .008), (0, y - .02, OPEN_H - .43 + i * .02), 0)
    return P


def bay_pvc():
    P = fresh()
    surround(P, 'plaster_painted|#d9cdb3')
    roller_housing(P, 'pvc_white')
    y = .15
    P.frame('pvc_white', OPEN_W - .04, OPEN_H - .22, .08, .1, (0, y, (OPEN_H - .22) / 2), .006)
    P.box('pvc_white', (OPEN_W - .12, .06, .6), (0, y - .04, .33), .01)
    P.box('pvc_white', (OPEN_W - .02, .12, .035), (0, y - .1, .64), .006)
    # two casements, tilt handles
    for sx in (-1, 1):
        cx = sx * OPEN_W / 4
        P.frame('pvc_white', OPEN_W / 2 - .12, OPEN_H - .95, .06, .08, (cx, y - .02, .7 + (OPEN_H - .95) / 2), .005)
        P.box(GLASS, (OPEN_W / 2 - .2, .012, OPEN_H - 1.05), (cx, y - .01, .7 + (OPEN_H - .95) / 2), 0)
        P.box('chrome', (.02, .035, .11), (cx - sx * (OPEN_W / 4 - .1), y - .075, 1.45), .004)
    P.box('pvc_white', (.08, .09, OPEN_H - .95), (0, y - .02, .7 + (OPEN_H - .95) / 2), .005)
    return P


def door_leaf(P, frame_mat, cx, y, w, h, bar='chrome'):
    P.frame(frame_mat, w, h, .07, .06, (cx, y, h / 2 + .02), .005)
    P.box('aluminium|#7d8083', (w - .1, .065, .22), (cx, y - .003, .15), .005)
    P.box(GLASS, (w - .13, .012, h - .4), (cx, y, h / 2 + .13), 0)
    # long pull handle and lock cylinder
    for z in (.85, 1.35):
        P.box(bar, (.025, .07, .03), (cx + w / 2 - .12, y - .06, z), .004)
    P.cyl(bar, .014, .98, (cx + w / 2 - .12, y - .095, 1.1), seg=10)
    P.cyl('chrome', .024, .03, (cx + w / 2 - .22, y - .04, .98), axis='y', seg=12)


def bay_door(style='alu'):
    P = fresh()
    mat = ALUD if style == 'alu' else 'pvc_white'
    surround(P, PLASTER if style == 'alu' else 'plaster_painted|#d9cdb3')
    roller_housing(P, mat)
    y = .17
    P.frame(mat, OPEN_W - .04, OPEN_H - .22, .06, .09, (0, y, (OPEN_H - .22) / 2), .005)
    dw = 1.1
    # sidelights with a bulkhead
    for sx in (-1, 1):
        sw = (OPEN_W - dw - .16) / 2
        cx = sx * (dw / 2 + sw / 2 + .04)
        P.box('tile_porcelain|#3d4043' if style == 'alu' else 'pvc_white', (sw, .05, .5), (cx, y - .045, .31), .005)
        P.box(GLASS, (sw, .012, OPEN_H - .9), (cx, y, .6 + (OPEN_H - .9) / 2), 0)
    # door frame with overhead transom and a deep threshold
    P.box(mat, (dw + .1, .09, .06), (0, y, 2.1), .004)
    door_leaf(P, mat, 0, y - .02, dw, 2.06)
    P.box(GLASS, (dw, .012, OPEN_H - 2.32), (0, y, 2.3 + (OPEN_H - 2.3) / 2), 0)
    P.box('steel', (dw + .05, .24, .015), (0, y - .02, .07), .003)
    # kick bar, door closer, number plate
    P.box('steel', (.2, .04, .05), (0, y - .05, 2.04), .005)
    P.box('plastic|#d8d6cf', (.12, .01, .08), (dw / 2 + .26, y - .045, 1.6), .002)
    return P


def bay_glass():
    """Full-height glazed cafe front with a sliding door and slim dark mullions."""
    P = fresh()
    surround(P, 'plaster_white|#efe9dc')
    roller_housing(P, ALUD)
    y = .16
    P.frame(ALUD, OPEN_W - .04, OPEN_H - .12, .055, .1, (0, y, (OPEN_H - .12) / 2), .005)
    P.box(GLASS, (OPEN_W - .12, .012, OPEN_H - .24), (0, y, (OPEN_H - .12) / 2), 0)
    for x in (-.9, 0, .9):
        P.box(ALUD, (.05, .09, OPEN_H - .2), (x, y - .01, (OPEN_H - .12) / 2), .004)
    for z in (.88, 1.65):
        P.box(ALUD, (OPEN_W - .1, .07, .04), (0, y - .015, z), .004)
    P.box(ALUD, (OPEN_W - .1, .07, .45), (0, y - .015, .26), .006)
    P.box('chrome', (.03, .08, .5), (.16, y - .06, 1.1), .005)
    P.box('chrome', (.03, .08, .5), (-.16, y - .06, 1.1), .005)
    return P


def bay_shutter():
    """Closed corrugated roller shutter, as on shops at night or between tenants."""
    P = fresh()
    surround(P, 'plaster_weathered|#d6cdbd')
    y = .14
    P.box(ALUD, (OPEN_W - .02, .2, .2), (0, .17, OPEN_H - .1), .01)
    for sx in (-1, 1):
        P.box(ALUD, (.07, .07, OPEN_H), (sx * (OPEN_W / 2 - .035), y, OPEN_H / 2), .004)
    n = 36
    sh = (OPEN_H - .22) / n
    for i in range(n):
        P.box('metal_galvanized|#b7b9ba', (OPEN_W - .14, .028, sh * .72), (0, y, .05 + i * sh + sh / 2), .003)
    P.box(ALUD, (OPEN_W - .14, .06, .05), (0, y - .02, .04), .004)
    P.box('steel', (.18, .04, .04), (0, y - .05, .5), .004)
    return P


def bay_kiosk_window():
    """Small bay with a serving hatch: sells coffee, burek or newspapers."""
    P = fresh()
    surround(P, 'plaster_painted|#c9b790')
    roller_housing(P, ALUD)
    y = .17
    P.frame(ALUD, OPEN_W - .04, OPEN_H - .22, .06, .09, (0, y, (OPEN_H - .22) / 2), .005)
    P.box('wood_painted|#5a3b2a', (OPEN_W - .12, .06, 1.0), (0, y - .04, .55), .008)
    P.box(GLASS, (OPEN_W - .14, .012, OPEN_H - 1.9), (0, y, 1.75 + (OPEN_H - 1.9) / 2 - .3 + .3), 0)
    P.box('wood_natural|#9a6b42', (OPEN_W - .02, .45, .045), (0, y - .22, 1.07), .01)
    P.box(ALUD, (1.4, .06, .8), (-.5, y - .02, 1.55), .005)
    P.box(GLASS, (1.28, .01, .68), (-.5, y - .02, 1.55), 0)
    P.box('chrome', (.04, .04, .24), (.5, y - .08, 1.55), .005)
    return P


def ac_unit():
    """Wall-mounted split-system outdoor unit (back on y = 0, fan facing -Y) with bracket and pipes."""
    P = fresh()
    P.box('paint|#e9eae7', (.8, .3, .56), (0, -.2, .56), .02)
    P.box('paint|#c9cbc8', (.78, .02, .54), (0, -.04, .56), .006)
    P.cyl('iron_black', .2, .012, (0, -.355, .56), axis='y', seg=28, bevel=0)
    for r in (.06, .12, .18):
        P.cyl('steel', r, .008, (0, -.362, .56), axis='y', seg=24, bevel=0)
    for i in range(9):
        P.box('steel', (.012, .008, .44), (-.18 + i * .045, -.37, .56), 0)
    for sx in (-1, 1):
        P.rod('steel', (sx * .33, 0, .2), (sx * .33, -.24, .2), .012)
        P.box('steel', (.04, .02, .3), (sx * .33, -.01, .3), .004)
    P.box('paint|#d6d8d5', (.7, .08, .06), (0, -.34, .26), .01)
    P.rod('plastic|#f0f0ee', (-.38, -.04, .5), (-.38, -.04, .0), .018)
    P.rod('plastic|#f0f0ee', (-.38, -.04, .5), (-.6, -.04, .5), .018)
    return P


def wall_lamp():
    P = fresh()
    P.box(ALUD, (.12, .03, .18), (0, .015, 0), .005)
    P.cyl(ALUD, .02, .12, (0, -.05, 0), axis='y', seg=10)
    P.cyl(ALUD, .1, .02, (0, -.12, .02), axis='y', seg=18, r2=.12)
    P.cyl(glow('emissive_warm|#ffd9a0', '#ffd9a0', 2.5), .085, .03, (0, -.128, .02), axis='y', seg=18)
    return P


def blade_bracket():
    """Wrought bracket carrying a projecting sign, 0.7 m reach."""
    P = fresh()
    P.box('iron_black', (.08, .03, .26), (0, .015, 0), .004)
    P.box('iron_black', (.03, .72, .03), (0, -.36, .1), .004)
    P.rod('iron_black', (0, 0, -.1), (0, -.55, .1), .012)
    for z in (-.14, .38):
        P.cyl('iron_black', .008, .1, (0, -.5, .1 + (-.1 if z < 0 else .0)), seg=6)
    return P


def awning_arm():
    P = fresh()
    P.box('iron_black', (.06, .08, .06), (0, 0, 0), .004)
    P.rod('aluminium|#454a4d', (0, 0, 0), (0, -1.5, -.4), .014)
    P.rod('aluminium|#454a4d', (0, -.02, -.3), (0, -.9, -.25), .008)
    P.box('aluminium|#454a4d', (.05, .06, .05), (0, -1.5, -.4), .004)
    return P


def kiosk():
    P = fresh()
    w, d, h = 3.0, 2.1, 2.65
    P.box('metal_painted|#2f5a8a', (w, d, h - .18), (0, d / 2, (h - .18) / 2 + .18), .02)
    P.box('concrete', (w + .1, d + .1, .18), (0, d / 2, .09), .015)
    P.box('metal_painted|#24466d', (w + .35, d + .4, .12), (0, d / 2 - .1, h + .02), .02, rot=(-.05, 0, 0))
    P.box('metal_painted|#f2f1ea', (w + .38, .1, .22), (0, -.12, h - .08), .01)
    # hatch with counter shelf, glass, sliding sash, awning hood
    P.box(ALUD, (1.8, .12, 1.0), (-.2, -.02, 1.45), .008)
    P.box(GLASS, (1.64, .02, .86), (-.2, -.085, 1.45), 0)
    P.box('wood_natural|#a77c55', (1.9, .4, .04), (-.2, -.23, .93), .01)
    P.box('metal_painted|#f2f1ea', (2.0, .8, .03), (-.2, -.5, 2.05), .008, rot=(.35, 0, 0))
    # door
    P.box(ALUD, (.82, .06, 1.95), (1.0, -.02, 1.14), .008)
    P.box(GLASS, (.6, .02, .85), (1.0, -.06, 1.65), 0)
    P.cyl('chrome', .013, .35, (.73, -.08, 1.1), seg=8)
    # shelves of newspapers / drinks behind the hatch
    for i in range(4):
        P.box('plastic|#ddd7c5', (.5, .02, .3), (-.55 + i * .28, -.098, 1.12 + (i % 2) * .02), .003)
    P.box('emissive_warm', (1.5, .05, .04), (-.2, -.1, 1.95), 0)
    return P


def clothes_rail():
    P = fresh()
    for sx in (-1, 1):
        P.cyl('chrome', .015, 1.5, (sx * .55, 0, .75), seg=10)
        P.box('chrome', (.04, .5, .03), (sx * .55, 0, .015), .004)
    P.cyl('chrome', .013, 1.1, (0, 0, 1.45), axis='x', seg=10)
    import random
    random.seed(5)
    cols = ['#b35a52', '#e1d6bd', '#7e97a3', '#6d3342', '#2f3d4f', '#c9a15e', '#4f6a4d']
    for i in range(12):
        x = -.46 + i * .084
        c = 'fabric_awning|' + cols[i % len(cols)]
        P.box(c, (.05, .24, .85 - .1 * random.random()), (x, 0, .98), .006, rot=(0, 0, 0))
    return P


G = 'Izlozi'
export('shop_bay_alu', bay_alu(), 'Izlog, aluminij, trodijelni', G, 'estimated', lod_ratio=.35)
export('shop_bay_pvc', bay_pvc(), 'Izlog, bijeli PVC', G, 'estimated', lod_ratio=.35)
export('shop_bay_door_alu', bay_door('alu'), 'Izlog sa staklenim vratima, aluminij', G, 'estimated', lod_ratio=.35)
export('shop_bay_door_pvc', bay_door('pvc'), 'Izlog sa vratima, PVC', G, 'estimated', lod_ratio=.35)
export('shop_bay_glass', bay_glass(), 'Stakleni lokal, kafić', G, 'estimated', lod_ratio=.35)
export('shop_bay_shutter', bay_shutter(), 'Zatvoreni lokal, roletna', G, 'estimated', lod_ratio=.35)
export('shop_bay_hatch', bay_kiosk_window(), 'Izlog sa šalterom', G, 'estimated', lod_ratio=.35)
export('shop_ac_unit', ac_unit(), 'Klima uređaj, vanjska jedinica', G, 'estimated')
export('shop_wall_lamp', wall_lamp(), 'Zidna lampa', G, 'estimated')
export('shop_blade_bracket', blade_bracket(), 'Konzola za istaknuti natpis', G, 'estimated')
export('shop_awning_arm', awning_arm(), 'Krak tende', G, 'estimated')
export('shop_kiosk', kiosk(), 'Kiosk 3 x 2 m', G, 'estimated')
export('shop_clothes_rail', clothes_rail(), 'Stalak s odjećom', G, 'estimated')
