"""Stocked shop interior pieces for forecourt shops and supermarkets seen through glazing:
gondola shelf, chilled wall, checkout counter with till, hot-drink bar. Product packs are
generic colour blocks. Layout and brands are not taken from any specific shop (estimated)."""
import math, os, sys, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from fuel_common import defaults

PACKS = ['#c8423a', '#e0b13c', '#2d6f9c', '#4f8a4a', '#f0ece0', '#7b4a8a', '#d9772b', '#2b2f33', '#b9c7cc']


def done(name, parts, title, low=.4):
    for p in parts:
        K.uv_metric(p)
    full = K.join(parts, name)
    lo = K.decimated(full, low, name + '.low')
    K.lods([[full], [lo]])
    K.export(name, title=title, group='Trgovina', status='estimated')


def packs(parts, x0, x1, y, z, depth, rnd, h=(.14, .26), nxt=1):
    x = x0
    while x < x1 - .08:
        w = rnd.uniform(.07, .13)
        hh = rnd.uniform(*h)
        c = rnd.choice(PACKS)
        parts.append(K.finish(K.box('pack', (w, depth, hh), (x + w / 2, y, z + hh / 2), 'plastic|' + c), bevel=0))
        x += w + .012


# Gondola: 1.2 m double-sided shelf bay, 1.6 m high, with price rails and products.
K.reset()
defaults()
rnd = random.Random(7)
p = [K.finish(K.box('base', (1.2, .56, .12), (0, 0, .06), 'metal_painted|#4a4f54'), bevel=.01),
     K.finish(K.box('spine', (1.2, .03, 1.6), (0, 0, .8), 'metal_painted|#d7d7d0'), bevel=.006),
     K.finish(K.box('top', (1.2, .56, .04), (0, 0, 1.62), 'metal_painted|#cfd0c9'), bevel=.008)]
for x in (-.6, .6):
    p.append(K.finish(K.box('end', (.04, .56, 1.62), (x, 0, .81), 'metal_painted|#d7d7d0'), bevel=.006))
for s in (-1, 1):
    for i in range(4):
        z = .22 + i * .34
        p.append(K.finish(K.box('shelf', (1.14, .26, .02), (0, s * .15, z), 'metal_painted|#f0f0ea'), bevel=.004, segments=1))
        p.append(K.finish(K.box('rail', (1.14, .02, .045), (0, s * .285, z + .02), 'plastic|#f3e9a8'), bevel=.002, segments=1))
        packs(p, -.56, .56, s * .15, z + .01, .2, rnd)
done('retail_gondola', p, 'Polica trgovine', .4)

# Chilled wall: 1.3 m upright fridge with glazed doors, shelves of drinks and a lit canopy.
K.reset()
defaults()
rnd = random.Random(11)
p = [K.finish(K.box('cab', (1.3, .7, 2.0), (0, .1, 1.0), 'metal_painted|#2d3236'), bevel=.012),
     K.finish(K.box('inner', (1.2, .5, 1.86), (0, -.1, .95), 'plastic|#e7ebed'), bevel=.004),
     K.finish(K.box('doorframe', (1.28, .05, 1.96), (0, -.27, 1.0), 'aluminium'), bevel=.008),
     K.finish(K.box('glass', (1.18, .012, 1.82), (0, -.3, 1.0), 'glass'), bevel=.002),
     K.finish(K.box('canopy', (1.3, .72, .16), (0, .0, 2.08), 'brand_primary'), bevel=.015),
     K.finish(K.box('ledcan', (1.1, .02, .1), (0, -.37, 2.08), 'emissive_cool'), bevel=.002)]
for i in range(5):
    z = .2 + i * .36
    p.append(K.finish(K.box('shelf', (1.16, .46, .015), (0, -.1, z), 'metal_galvanized'), bevel=.003, segments=1))
    x = -.56
    while x < .55:
        w = .075
        c = rnd.choice(['#d4382c', '#2c78b0', '#e6b73b', '#3d8f4a', '#d8d8d2', '#8c2f2f', '#c46f2a'])
        for k in range(2):
            p.append(K.finish(K.cylinder('bottle', .033, .24, (x + w / 2, -.28 + k * .16, z + .13), 'plastic|' + c, segments=6), bevel=0))
        x += w + .005
for x in (-.6, 0, .6):
    p.append(K.finish(K.box('mullion', (.03, .06, 1.9), (x, -.3, 1.0), 'aluminium'), bevel=.004, segments=1))
done('retail_fridge', p, 'Rashladna vitrina', .35)

# Checkout counter with till, card terminal, cigarette back-wall cabinet and impulse display.
K.reset()
defaults()
rnd = random.Random(3)
p = [K.finish(K.box('body', (2.2, .7, .95), (0, 0, .475), 'metal_painted|#d9d6cc'), bevel=.015),
     K.finish(K.box('top', (2.3, .78, .05), (0, 0, .975), 'tile_porcelain|#2a2d30'), bevel=.01),
     K.finish(K.box('skirt', (2.2, .66, .1), (0, .0, .05), 'rubber'), bevel=.005),
     K.finish(K.box('brandpanel', (2.0, .02, .5), (0, -.36, .55), 'brand_primary'), bevel=.004),
     K.finish(K.box('till', (.4, .35, .18), (.4, .05, 1.1), 'plastic|#1f2326'), bevel=.01),
     K.finish(K.box('tillscreen', (.26, .02, .18), (.4, .0, 1.32), 'glass_dark'), bevel=.004),
     K.finish(K.box('tillstand', (.05, .05, .15), (.4, .15, 1.2), 'plastic|#1f2326'), bevel=.004),
     K.finish(K.box('terminal', (.1, .18, .03), (.05, -.2, 1.02), 'plastic|#2a2e31'), bevel=.005),
     K.finish(K.box('backcab', (1.8, .3, 2.1), (0, .85, 1.05), 'metal_painted|#2f3438'), bevel=.012),
     K.finish(K.box('backpanel', (1.7, .02, 1.4), (0, .69, 1.35), 'plastic|#1c1f22'), bevel=.004)]
for r in range(5):
    packs(p, -.82, .82, .67, 1.0 + r * .2, .04, rnd, h=(.1, .15))
for i in range(4):
    p.append(K.finish(K.box('impulse', (.18, .1, .12), (-.9 + i * .22, -.1, 1.06), 'plastic|' + rnd.choice(PACKS)), bevel=.006, segments=1))
done('retail_counter', p, 'Kasa trgovine', .4)

# Coffee and hot-snack bar: counter with machine, rolling grill and a menu board.
K.reset()
defaults()
p = [K.finish(K.box('body', (1.6, .6, 1.0), (0, 0, .5), 'metal_painted|#cfcdc4'), bevel=.012),
     K.finish(K.box('top', (1.68, .66, .04), (0, 0, 1.02), 'tile_porcelain|#2a2d30'), bevel=.008),
     K.finish(K.box('machine', (.45, .5, .55), (-.4, .05, 1.32), 'metal_painted|#1f2326'), bevel=.015),
     K.finish(K.box('machinesteel', (.43, .02, .3), (-.4, -.21, 1.35), 'steel'), bevel=.004),
     K.finish(K.box('machinescreen', (.12, .01, .08), (-.4, -.225, 1.52), 'emissive_cool'), bevel=.002),
     K.finish(K.box('cup', (.1, .1, .12), (-.4, -.15, 1.1), 'plastic|#f1f1ea'), bevel=.006),
     K.finish(K.box('menu', (1.2, .04, .6), (.1, .3, 2.05), 'plastic|#15181a'), bevel=.01),
     K.finish(K.box('menuglow', (1.1, .01, .5), (.1, .275, 2.05), 'emissive_warm'), bevel=.002)]
for i in range(5):
    p.append(K.finish(K.cylinder('roller', .035, .6, (.4 + i * .1 - .2, 0, 1.08), 'steel', segments=10, rotation=(0, math.pi / 2, 0)) if False else
                     K.cylinder('roller', .03, .5, (.15 + i * .12, 0, 1.08), 'steel', segments=10, rotation=(math.pi / 2, 0, 0)), bevel=0))
p.append(K.finish(K.box('heatlamp', (.7, .25, .05), (.4, 0, 1.55), 'metal_painted|#b3241d'), bevel=.01))
p.append(K.finish(K.box('heatglow', (.6, .15, .01), (.4, 0, 1.525), 'emissive_warm'), bevel=.002))
done('retail_coffee_bar', p, 'Kafe aparat i grill', .4)
