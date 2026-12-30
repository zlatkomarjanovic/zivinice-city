"""Furnished shop interiors that sit behind the glazing of the shop_bay_* modules.

Each room is 3.0 m wide, 2.9 m deep and 2.75 m high, closed on five sides so
that a visitor looking through the glass sees depth, fittings, goods and lit
ceilings. Origin: floor level at the inside of the shop front (y = 0), the
room runs to +Y. The merchandise is generic. Names of products and brands are
not modelled."""
import math, os, sys, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from shop_lib import *

make_interior_lit()
RW, RD, RH = 3.0, 2.9, 2.75
GLASS = 'glass'


def shell(P, floor='tile_porcelain|#cfcabe', wall='plaster_white|#efe9dc', ceiling='plaster_white|#f4f1ea', lights=True, light='emissive_warm', tubes=3):
    P.box(floor, (RW, RD, .04), (0, RD / 2, -.02), 0)
    P.box(wall, (RW, .06, RH), (0, RD, RH / 2), 0)
    for sx in (-1, 1):
        P.box(wall, (.06, RD, RH), (sx * (RW / 2 + .03), RD / 2, RH / 2), 0)
    P.box(ceiling, (RW, RD, .06), (0, RD / 2, RH + .03), 0)
    P.box('wood_painted|#cfc7b8', (RW, .02, .1), (0, RD - .03, .05), 0)
    if lights:
        for i in range(tubes):
            P.box(light, (1.6, .1, .03), (0, .6 + i * (RD - .8) / max(1, tubes - 1) if tubes > 1 else RD / 2, RH - .02), 0)


def goods(P, x, y, z, w, depth, h, rng, palette, n=None, tall=.5):
    """A row of packages on a shelf."""
    n = n or max(2, int(w / .09))
    step = w / n
    for i in range(n):
        bh = h * (.55 + .45 * rng.random())
        bw = step * (.7 + .25 * rng.random())
        P.box('plastic|' + rng.choice(palette), (bw, depth * (.7 + .25 * rng.random()), bh), (x - w / 2 + step * (i + .5), y, z + bh / 2), 0)


def shelf_unit(P, x, y, w, depth, rows, rng, palette, shelf_h=.34, body='metal_painted|#d8d9d6', face=1, bottom=.12):
    """Open gondola unit, facing -Y (face=1) or +Y."""
    top = bottom + rows * shelf_h
    for sx in (-1, 1):
        P.box(body, (.03, depth, top), (x + sx * (w / 2 - .015), y, top / 2), 0)
    P.box(body, (w, .02, top), (x, y + depth / 2 - .01, top / 2), 0)
    for r in range(rows + 1):
        z = bottom + r * shelf_h
        P.box(body, (w, depth, .025), (x, y, z), 0)
        if r < rows:
            goods(P, x, y - (.03 if face else -.03), z + .0125, w - .08, depth * .72, shelf_h * .82, rng, palette)


PAL_FOOD = ['#c9433a', '#e2b43c', '#e9e2cf']
PAL_PHARM = ['#f4f4ef', '#7bb88b']
PAL_BOOK = ['#7a2f2a', '#2e4d6b', '#c9a35a']
PAL_ELEC = ['#1b1d21', '#e5e6e8', '#2a5b8f', '#c24a3a']


def grocery():
    P = fresh()
    rng = random.Random(3)
    shell(P, tubes=3)
    shelf_unit(P, 0, RD - .22, RW - .3, .4, 5, rng, PAL_FOOD, shelf_h=.4)
    for sx in (-1, 1):
        for k in range(2):
            shelf_unit(P, sx * (RW / 2 - .27), 1.0 + k * 1.0, .5, .75, 4, rng, PAL_FOOD, shelf_h=.36)
    # gondola in the centre
    shelf_unit(P, 0, 1.5, 1.0, .6, 3, rng, PAL_FOOD, shelf_h=.33)
    # cash desk by the door, till and basket stack
    P.box('wood_painted|#6c5338', (1.1, .55, .95), (.85, .6, .475), .01)
    P.box('wood_natural|#a37d52', (1.16, .6, .04), (.85, .6, .97), .005)
    P.box('iron_black', (.3, .25, .22), (.65, .6, 1.1), .008)
    P.box('emissive_cool', (.2, .01, .14), (.65, .47, 1.14), 0)
    for i in range(4):
        P.box('plastic|#d1402f', (.4, .3, .08), (1.1, .55, 1.0 + i * .085), .004)
    # fridge on the left wall
    P.box('metal_painted|#e9ebea', (.9, .7, 1.9), (-.9, RD - .6, .95), .01)
    P.box('emissive_cool', (.7, .01, 1.6), (-.9, RD - .94, 1.0), 0)
    return P


def clothes():
    P = fresh()
    rng = random.Random(8)
    shell(P, floor='wood_planks|#c8aa80', wall='plaster_white|#f1ece2', tubes=2)
    cols = ['#b35a52', '#e1d6bd', '#2f3d4f']
    # wall rails with hanging garments on three walls
    for (axis, pos, length) in (('x', RD - .12, RW - .3),):
        P.cyl('chrome', .012, length, (0, pos, 1.65), axis='x', seg=8)
        P.cyl('chrome', .012, length, (0, pos, 1.05), axis='x', seg=8)
        for z0 in (1.65, 1.05):
            n = 24
            for i in range(n):
                P.box('fabric_awning|' + rng.choice(cols), (.045, .3, .62 * (.8 + .3 * rng.random())), (-length / 2 + (i + .5) * length / n, pos, z0 - .33), 0)
    for sx in (-1, 1):
        for z0 in (1.6, 1.0):
            P.cyl('chrome', .012, 1.8, (sx * (RW / 2 - .15), 1.7, z0), axis='y', seg=8)
            for i in range(14):
                P.box('fabric_awning|' + rng.choice(cols), (.3, .045, .6 * (.8 + .3 * rng.random())), (sx * (RW / 2 - .15), .9 + i * .115, z0 - .33), 0)
    # display table with folded stacks
    P.box('wood_natural|#d8c4a2', (1.2, .8, .78), (0, 1.5, .39), .01)
    for i in range(6):
        for j in range(2):
            for k in range(3):
                P.box('fabric_awning|' + rng.choice(cols), (.3, .26, .05 + .015 * k), (-.45 + i * .18, 1.28 + j * .4, .8 + k * .05), 0)
    # two mannequins near the glass
    for sx in (-1, 1):
        x = sx * .8
        P.cyl('plastic|#e8e0d3', .03, 1.4, (x, .5, .7), seg=8)
        P.cyl('plastic|#e8e0d3', .2, .02, (x, .5, .012), seg=18)
        P.box('fabric_awning|' + rng.choice(cols), (.38, .2, .6), (x, .5, 1.28), .02)
        P.box('fabric_awning|' + rng.choice(cols), (.4, .24, .7), (x, .5, .62), .02)
        P.cyl('plastic|#e8e0d3', .07, .22, (x, .5, 1.68), seg=12)
    # till desk
    P.box('wood_painted|#f2efe8', (1.0, .5, .95), (RW / 2 - .75, 2.3, .475), .01)
    P.box('iron_black', (.3, .25, .2), (RW / 2 - .75, 2.3, 1.05), .008)
    return P


def cafe():
    P = fresh()
    rng = random.Random(15)
    shell(P, floor='wood_planks|#5a4130', wall='plaster_painted|#6a5645', ceiling='plaster_painted|#3a302a', tubes=0)
    # bar across the back with high stools, back-bar shelves with bottles
    P.box('wood_painted|#3b2c22', (2.4, .6, 1.05), (0, RD - 1.0, .525), .01)
    P.box('wood_natural|#9a6e48', (2.5, .7, .05), (0, RD - 1.0, 1.08), .006)
    for i in range(5):
        x = -1.0 + i * .5
        P.cyl('chrome', .015, .7, (x, RD - 1.5, .35), seg=8)
        P.cyl('leather|#2a1d17', .17, .06, (x, RD - 1.5, .72), seg=16)
        P.cyl('chrome', .15, .015, (x, RD - 1.5, .01), seg=14)
    for r in range(4):
        P.box('wood_natural|#7d5a3b', (2.6, .26, .03), (0, RD - .2, 1.05 + r * .36), 0)
        for i in range(18):
            c = rng.choice(['#3d5a2f', '#6d3a1d'])
            P.cyl('glass_dark', .035, .26 + .06 * rng.random(), (-1.2 + i * .14, RD - .2, 1.2 + r * .36), seg=6, bevel=0)
    P.box('emissive_warm', (2.6, .02, .05), (0, RD - .08, 2.55), 0)
    # pendant lamps
    for i in range(5):
        x = -1.0 + i * .5
        P.cyl('iron_black', .004, .8, (x, RD - 1.0, 2.35), seg=6)
        P.cyl(glow('emissive_warm|#ffc983', '#ffc983', 4), .09, .14, (x, RD - 1.0, 1.9), seg=12, r2=.05)
    # banquettes along side walls
    for sx in (-1, 1):
        P.box('leather|#4a2b24', (.55, 1.6, .45), (sx * (RW / 2 - .3), 1.3, .225), .02)
        P.box('leather|#4a2b24', (.14, 1.6, .5), (sx * (RW / 2 - .1), 1.3, .7), .02)
        P.box('wood_painted|#2c2118', (.5, .5, .72), (sx * .35, 1.3, .36), .01)
    return P


def pharmacy():
    P = fresh()
    rng = random.Random(21)
    shell(P, floor='tile_porcelain|#dcdad2', wall='plaster_white|#f6f6f2', light='emissive_cool', tubes=3)
    for sx in (-1, 0, 1):
        shelf_unit(P, sx * 1.0, RD - .2, .95, .35, 6, rng, PAL_PHARM, shelf_h=.34, body='metal_painted|#f2f3f1', bottom=.35)
    # dispensing counter with glass cabinet
    P.box('metal_painted|#f4f4f1', (2.2, .6, .95), (0, 1.55, .475), .01)
    P.box(GLASS, (2.0, .5, .3), (0, 1.55, 1.1), 0)
    P.box('wood_natural|#d9c9a8', (2.3, .66, .04), (0, 1.55, .97), .005)
    for i in range(6):
        P.box('plastic|' + rng.choice(PAL_PHARM), (.2, .12, .18), (-.8 + i * .32, 1.5, 1.15 + 0), 0)
    # green cross, side wall
    g = glow('emissive_cross|#32c85a', '#32c85a', 5)
    P.box(g, (.08, .5, .15), (-RW / 2 + .06, 1.0, 2.15), 0)
    P.box(g, (.08, .15, .5), (-RW / 2 + .06, 1.0, 2.15), 0)
    return P


def electro():
    P = fresh()
    rng = random.Random(33)
    shell(P, floor='tile_porcelain|#4a4b4e', wall='plaster_painted|#d9d9db', light='emissive_cool', tubes=3)
    # wall of screens
    for i in range(4):
        P.box('glass_dark', (.62, .04, .38), (-.95 + i * .64, RD - .1, 1.7), 0)
        P.box('emissive_cool|#6fa8dc', (.58, .01, .34), (-.95 + i * .64, RD - .13, 1.7), 0)
    for r in range(3):
        P.box('metal_painted|#c5c7c9', (2.8, .3, .03), (0, RD - .2, .5 + r * .35), 0)
        goods(P, 0, RD - .22, .52 + r * .35, 2.6, .22, .24, rng, PAL_ELEC)
    # glass display counters
    for sx in (-1, 1):
        P.box('metal_painted|#2b2d30', (1.1, .6, .9), (sx * .8, 1.5, .45), .01)
        P.box(GLASS, (1.06, .56, .25), (sx * .8, 1.5, 1.02), 0)
        for i in range(5):
            P.box('glass_dark', (.08, .01, .15), (sx * .8 - .4 + i * .2, 1.33, 1.0), 0)
    return P


def books():
    P = fresh()
    rng = random.Random(40)
    shell(P, floor='wood_planks|#8c6d4b', wall='plaster_white|#efe6d3', tubes=2)
    for sx in (-1, 1):
        P.box('wood_natural|#8a6540', (.4, 2.3, 2.3), (sx * (RW / 2 - .22), 1.5, 1.15), .01)
        for r in range(7):
            n = 36
            for i in range(n):
                c = rng.choice(PAL_BOOK)
                P.box('plastic|' + c, (.28, .02 + .03 * rng.random(), .2 + .06 * rng.random()), (sx * (RW / 2 - .2), .45 + i * 2.1 / n, .2 + r * .31 + .12), 0)
            P.box('wood_natural|#8a6540', (.42, 2.3, .025), (sx * (RW / 2 - .22), 1.5, .25 + r * .31), 0)
    for r in range(6):
        n = 40
        for i in range(n):
            c = rng.choice(PAL_BOOK)
            P.box('plastic|' + c, (.02 + .03 * rng.random(), .22, .22 + .05 * rng.random()), (-1.1 + i * 2.2 / n, RD - .15, .4 + r * .33), 0)
        P.box('wood_natural|#8a6540', (2.5, .3, .025), (0, RD - .18, .27 + r * .33), 0)
    P.box('wood_natural|#a98258', (1.0, 1.0, .75), (0, 1.5, .375), .01)
    for i in range(10):
        P.box('plastic|' + rng.choice(PAL_BOOK), (.22, .3, .04), (-.35 + (i % 4) * .24, 1.3 + (i // 4) * .35, .77 + .04 * (i % 3)), 0)
    return P


def office():
    P = fresh()
    shell(P, floor='tile_porcelain|#8d8e8b', wall='plaster_white|#f3f3f1', tubes=3, light='emissive_cool')
    for sx in (-1, 1):
        P.box('wood_natural|#c2a47c', (1.2, .7, .75), (sx * .75, 1.6, .375), .01)
        P.box('iron_black', (.5, .03, .3), (sx * .75, 1.8, 1.0), .005)
        P.box('emissive_cool|#9ec3e8', (.46, .01, .26), (sx * .75, 1.78, 1.0), 0)
        P.box('plastic|#2b2d30', (.5, .5, .08), (sx * .75, 1.25, .5), .02)
        P.box('plastic|#2b2d30', (.5, .08, .5), (sx * .75, 1.0, .85), .02)
    P.box('wood_painted|#d9d4c7', (2.4, .08, 1.4), (0, 2.5, .7), 0)
    P.box('plastic|#2a4f7d', (2.4, .06, .6), (0, RD - .5, 1.6), 0)
    return P


G = 'Unutrašnjost lokala'
export('shop_int_grocery', grocery(), 'Unutrašnjost: prehrana', G, 'procedural', lod_ratio=.4)
export('shop_int_clothes', clothes(), 'Unutrašnjost: odjeća', G, 'procedural', lod_ratio=.4)
export('shop_int_cafe', cafe(), 'Unutrašnjost: kafić', G, 'procedural', lod_ratio=.4)
export('shop_int_pharmacy', pharmacy(), 'Unutrašnjost: apoteka', G, 'procedural', lod_ratio=.4)
export('shop_int_electro', electro(), 'Unutrašnjost: elektronika', G, 'procedural', lod_ratio=.4)
export('shop_int_books', books(), 'Unutrašnjost: knjižara', G, 'procedural', lod_ratio=.4)
export('shop_int_office', office(), 'Unutrašnjost: ured', G, 'procedural', lod_ratio=.4)
