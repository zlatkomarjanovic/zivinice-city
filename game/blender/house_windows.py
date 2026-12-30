"""Openings for family houses: PVC windows, balcony doors, roller shutter parts, entrance doors and garage doors.
Sizes follow common Bosnian PVC window series (rough opening width x height in centimetres). Colours and
profiles are a visual estimate from Street View style photographs, not a survey of any property."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from house_lib import *

FD = .07        # frame depth
Y0 = .05        # frame front face sits 5 cm behind the facade plane
BACK = .17      # interior backing plane


def window(w, h, sashes=1, floor=False, detail=2):
    """Origin: centre of the bottom edge of the opening, on the facade plane. Frame outer size = w x h."""
    b = B(detail)
    fw = .066
    bv = .004 if detail else 0
    for s in (-1, 1):
        b.box((fw, FD, h), (s * (w - fw) / 2, Y0 + FD / 2, h / 2), PVC, bv)
    b.box((w - 2 * fw, FD, fw), (0, Y0 + FD / 2, fw / 2), PVC, bv)
    b.box((w - 2 * fw, FD, fw), (0, Y0 + FD / 2, h - fw / 2), PVC, bv)
    iw, ih = w - 2 * fw, h - 2 * fw
    mw = .075
    sw = (iw - (sashes - 1) * mw) / sashes
    sf = .05
    for i in range(sashes):
        cx = -iw / 2 + sw / 2 + i * (sw + mw)
        y = Y0 + .024
        if detail:
            for s in (-1, 1):
                b.box((sf, .056, ih), (cx + s * (sw - sf) / 2, y + .028, fw + ih / 2), PVC, .003)
            b.box((sw - 2 * sf, .056, sf), (cx, y + .028, fw + sf / 2), PVC, .003)
            b.box((sw - 2 * sf, .056, sf), (cx, y + .028, h - fw - sf / 2), PVC, .003)
            # inner glazing bead line and gasket
            b.box((sw - 2 * sf + .004, .006, ih - 2 * sf + .004), (cx, y + .074, fw + ih / 2), 'rubber', 0)
        b.box((sw - 2 * sf + .02, .022, ih - 2 * sf + .02), (cx, y + .05, fw + ih / 2), GLASS, 0)
        if detail and not floor:
            # tilt and turn handle seen from inside only as a small cap, outside has none
            pass
    if sashes > 1:
        for i in range(sashes - 1):
            cx = -iw / 2 + (i + 1) * sw + i * mw + mw / 2
            b.box((mw, FD, ih), (cx, Y0 + FD / 2, fw + ih / 2), PVC, .004 if detail else 0)
    # dim room behind the glass
    b.box((iw + .04, .01, ih + .04), (0, BACK, fw + ih / 2), INTERIOR, 0)
    if detail and not floor:
        # protruding external sill with drip edge
        b.box((w + .12, .13, .036), (0, -.045 + .065, -.012), CONC + '|#fffdf6', .006)
        b.box((w + .12, .018, .05), (0, -.045 + .009, -.036), CONC + '|#fffdf6', .004)
    elif not floor:
        b.box((w + .12, .13, .036), (0, .02, -.012), CONC + '|#fffdf6', 0)
    return b


def bdoor(w, h=2.2, leaves=1, detail=2):
    """Balcony door: tall window unit with a lower panel."""
    b = window(w, h, leaves, floor=True, detail=detail)
    # lower panel in front of the glass, closed PVC infill 0.7 m
    fw = .066
    if detail:
        b.box((w - 2 * fw - .01, .03, .62), (0, Y0 + .012 + .03, fw + .31), PVC, .004)
    # simple step plate so it reads as a threshold
    b.box((w + .1, .2, .03), (0, .05, -.02), CONC + '|#fffdf6', 0)
    return b


def shutter_box(detail=2):
    """Roller shutter box, 1 m wide, scaled in X. Origin at the top edge of the window opening."""
    b = B(detail)
    b.box((1.0, .15, .21), (0, -.045, .105), PVC, .012 if detail else 0, 2 if detail else 1)
    if detail:
        b.box((1.0, .06, .02), (0, -.115, .015), PVC, .004)
        for s in (-1, 1):
            b.box((.03, .1, .08), (s * .485, -.045, -.03), PVC, .003)
    return b


def shutter_slats(detail=2):
    """Roller shutter curtain 1 x 1 m hanging down from the origin, scaled in X and Z."""
    b = B(detail)
    n = 13 if detail else 3
    step = 1.0 / n
    for i in range(n):
        b.box((.98, .016, step * .9), (0, .028, -step * (i + .5)), PVC, .002 if detail else 0, 1)
    b.box((.98, .026, .035), (0, .03, -.985), PVC, .003 if detail else 0)
    for s in (-1, 1):
        b.box((.03, .05, 1.0), (s * .495, .025, -.5), PVC, .003 if detail else 0)
    return b


def door(style, detail=2):
    """Entrance door unit 1.0 x 2.1 m in a recess."""
    w, h = 1.0, 2.1
    b = B(detail)
    fw = .07
    leaf, trim = {'a': (PVC, PVC), 'b': ('wood_painted|#5c3a24', 'wood_painted|#5c3a24'),
                  'c': (PAINT + '|#3a3f44', PAINT + '|#3a3f44')}[style]
    bv = .005 if detail else 0
    for s in (-1, 1):
        b.box((fw, .09, h), (s * (w - fw) / 2, .1, h / 2), trim, bv)
    b.box((w - 2 * fw, .09, fw), (0, .1, h - fw / 2), trim, bv)
    iw, ih = w - 2 * fw, h - fw
    b.box((iw, .05, ih), (0, .1, ih / 2 + .01), leaf, bv)
    if style == 'a':
        b.box((iw - .24, .01, .9), (0, .066, 1.3), GLASS, 0)
        if detail:
            b.box((iw - .2, .02, .96), (0, .07, 1.3), PVC, .004)
            b.box((iw - .2, .016, .02), (0, .06, 1.3), 'rubber', 0)
    elif style == 'b':
        for z, hh in ((.46, .62), (1.42, .62)):
            for x in (-.19, .19):
                if detail:
                    b.box((.3, .02, hh), (x, .07, z), 'wood_painted|#6d462c', .006)
        if detail:
            b.box((.34, .02, .4), (-.17, .07, 1.78), 'wood_painted|#6d462c', .005)
            b.box((.34, .02, .4), (.17, .07, 1.78), 'wood_painted|#6d462c', .005)
    else:
        if detail:
            for i in range(-3, 4):
                b.box((.012, .02, 1.9), (i * .11, .072, 1.0), PAINT + '|#2d3135', 0)
        b.box((.2, .012, 1.3), (-.29, .066, 1.1), GLASS, 0)
    # lever handle, escutcheon and keyhole plate
    b.box((.04, .01, .22), (.34, .062, 1.0), 'steel', .003)
    b.cyl(.011, .12, (.34, .02, 1.14), 'steel', (math.pi / 2, 0, 0), 8)
    b.cyl(.011, .12, (.34, .02, 1.14), 'steel', (math.pi / 2, 0, 0), 8)
    b.box((.018, .018, .24), (.34, .025, 1.14), 'steel', .003, rot=(0, 0, 0))
    b.box((w - 2 * fw, .26, .02), (0, .1, .01), CONC + '|#f0ece2', 0)   # threshold
    b.box((.5, .01, .5), (0, .05, 2.2), INTERIOR, 0) if False else None
    return b


def garage(style, detail=2):
    """Sectional (a) or roll-up (b) garage door 2.5 x 2.1 m, scaled in X. Colour from instance colour."""
    w, h = 2.5, 2.1
    b = B(detail)
    mat = 'metal_painted'
    fw = .1
    bv = .006 if detail else 0
    for s in (-1, 1):
        b.box((fw, .12, h), (s * (w - fw) / 2, .08, h / 2), mat, bv)
    b.box((w - 2 * fw, .12, fw), (0, .08, h - fw / 2), mat, bv)
    iw, ih = w - 2 * fw, h - fw
    if style == 'a':
        rows = 5
        rh = ih / rows
        for i in range(rows):
            b.box((iw, .045, rh - .012), (0, .09, rh * (i + .5)), mat, .006 if detail else 0)
            if detail:
                for k in (-1, 0, 1):
                    b.box((iw / 3 - .08, .012, rh - .12), (k * iw / 3, .06, rh * (i + .5)), mat, .004)
        if detail:
            b.box((.04, .02, .3), (.55, .055, .98), 'steel', .004)
            for k in range(4):
                b.box((.38, .02, .1), (-.6 + k * .4, .06, rh * 4.5), GLASS, 0)
    else:
        n = 24 if detail else 6
        step = ih / n
        for i in range(n):
            b.box((iw, .04, step * .88), (0, .09, step * (i + .5)), mat, .004 if detail else 0)
        b.box((iw, .09, .12), (0, .05, ih + .02), 'steel', .005)
        if detail:
            b.box((.04, .02, .3), (.5, .055, 1.0), 'steel', .004)
    b.box((w - 2 * fw, .22, .02), (0, .1, .01), CONC + '|#f0ece2', 0)
    return b


def basement(detail=2):
    """Small steel cellar door 0.9 x 1.9 m with a ventilation grille."""
    b = B(detail)
    w, h = .9, 1.9
    for s in (-1, 1):
        b.box((.06, .08, h), (s * (w - .06) / 2, .1, h / 2), PAINT + '|#4a4f55', .004 if detail else 0)
    b.box((w - .12, .08, .06), (0, .1, h - .03), PAINT + '|#4a4f55', .004 if detail else 0)
    b.box((w - .12, .04, h - .06), (0, .1, (h - .06) / 2), PAINT + '|#5b6168', .004 if detail else 0)
    if detail:
        for i in range(5):
            b.box((.5, .02, .014), (0, .075, 1.55 + i * .04), PAINT + '|#33383d', 0)
        b.box((.05, .02, .12), (.3, .07, .95), 'steel', .003)
    return b


def main():
    L = lambda n, f, t, g='Kuće · otvori': export_lods(n, f, t, g)
    for w, h, s in ((.6, .6, 1), (.6, .9, 1), (.9, 1.2, 1), (.9, 1.4, 1), (1.2, 1.4, 2), (1.5, 1.4, 2), (1.8, 1.4, 3)):
        name = 'house_win_%03dx%03d' % (round(w * 100), round(h * 100))
        L(name, lambda d, w=w, h=h, s=s: window(w, h, s, False, d), 'PVC prozor %d x %d cm' % (w * 100, h * 100))
    L('house_bdoor_090', lambda d: bdoor(.9, 2.2, 1, d), 'Balkonska vrata 90 cm')
    L('house_bdoor_140', lambda d: bdoor(1.4, 2.2, 2, d), 'Balkonska vrata 140 cm')
    L('house_shutter_box', shutter_box, 'Kutija roletne')
    L('house_shutter_slats', shutter_slats, 'Roletna')
    for st in 'abc':
        L('house_door_entry_' + st, lambda d, st=st: door(st, d), 'Ulazna vrata ' + st.upper())
    L('house_door_garage_a', lambda d: garage('a', d), 'Garažna vrata sekcijska')
    L('house_door_garage_b', lambda d: garage('b', d), 'Garažna vrata roletna')
    L('house_door_cellar', basement, 'Podrumska vrata')


main()
