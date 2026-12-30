"""Modern two-sided, multi-product fuel dispenser (Wayne/Gilbarco class, about 1.1 x 0.5 x 2.0 m).
Brand slots: brand_primary (cap and collar), brand_accent (stripe). The game recolours them per station.
Layout, screen size and nozzle count are a visual estimate."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from fuel_common import tube, defaults

K.reset()
defaults()
BODY, PRI, ACC = 'metal_painted|#eceeea', 'brand_primary', 'brand_accent'
parts = []
W, D = .98, .42
# Plinth and bumper skirt
parts.append(K.finish(K.box('plinth', (W + .08, D + .08, .16), (0, 0, .08), 'steel'), bevel=.02))
parts.append(K.finish(K.box('skirt', (W + .02, D + .02, .26), (0, 0, .29), 'rubber'), bevel=.025))
# Hydraulic cabinet
parts.append(K.finish(K.box('cabinet', (W, D, .62), (0, 0, .73), BODY), bevel=.018))
parts.append(K.finish(K.box('collar', (W + .02, D + .02, .14), (0, 0, 1.11), PRI), bevel=.015))
# Electronic head
parts.append(K.finish(K.box('head', (W - .02, D - .02, .62), (0, 0, 1.49), BODY), bevel=.02))
parts.append(K.finish(K.box('cap', (W + .06, D + .06, .08), (0, 0, 1.84), PRI), bevel=.02))
parts.append(K.finish(K.box('capline', (W + .07, D + .07, .018), (0, 0, 1.795), ACC), bevel=.004))
parts.append(K.finish(K.box('lightbar', (W - .1, D - .1, .02), (0, 0, 1.885), 'emissive_cool'), bevel=.004))
for s in (-1, 1):
    y = s * (D / 2)
    # Recessed display with bezel, glass and a lit digit strip
    parts.append(K.finish(K.box('bezel', (.58, .03, .27), (-.06, y, 1.52), 'plastic|#1f2326'), bevel=.01))
    parts.append(K.finish(K.box('screen', (.52, .012, .21), (-.06, y + s * .014, 1.52), 'glass_dark'), bevel=.003))
    parts.append(K.finish(K.box('digits', (.4, .006, .05), (-.06, y + s * .022, 1.555), 'emissive_cool'), bevel=.001))
    parts.append(K.finish(K.box('digits2', (.4, .006, .035), (-.06, y + s * .022, 1.49), 'emissive_cool'), bevel=.001))
    # Product selector plates: diesel black, 95 green, 98 red
    for i, c in enumerate(('plastic|#262626', 'plastic|#1b8f3f', 'plastic|#c4242b')):
        parts.append(K.finish(K.box('grade', (.13, .025, .09), (-.34 + i * .0, y, 1.14 + 0), c) if False else
                              K.box('grade', (.115, .022, .075), (.30, y, 1.62 - i * .1), c), bevel=.006))
    parts.append(K.finish(K.box('keypad', (.2, .02, .1), (.3, y, 1.38), 'plastic|#2a2e31'), bevel=.006))
    parts.append(K.finish(K.box('card', (.14, .03, .1), (.3, y, 1.28), 'plastic|#3a4044'), bevel=.008))
    # Meter window and price label strip on the cabinet
    parts.append(K.finish(K.box('window', (.46, .012, .2), (-.06, y, .78), 'glass_dark'), bevel=.004))
    parts.append(K.finish(K.box('label', (.5, .01, .06), (-.06, y, 1.0), 'plastic|#f3f3ee'), bevel=.002))
    # Nozzle boots and nozzles on both ends of this face
    for e in (-1, 1):
        x = e * (W / 2 + .045)
        parts.append(K.finish(K.box('boot', (.1, .26, .3), (e * (W / 2 + .03), y * .7, .98), 'plastic|#25282a'), bevel=.012))
        col = 'plastic|#1b8f3f' if (e * s) > 0 else 'plastic|#1c1c1c'
        parts.append(K.finish(K.box('nozzle', (.07, .06, .26), (x + e * .02, y * 1.0 + s * .06, 1.0), col, rotation=(0, e * .15, 0)), bevel=.012))
        parts.append(K.finish(K.box('spout', (.03, .03, .2), (x + e * .07, y + s * .1, 1.1), 'steel', rotation=(s * -.5, 0, 0)), bevel=.008))
        parts.append(K.finish(K.box('guard', (.02, .02, .14), (x + e * .02, y + s * .06, .93), 'steel'), bevel=.004))
        pts = [(e * (W / 2 - .05), y * .9, 1.7), (e * (W / 2 + .13), y * 1.05, 1.5), (e * (W / 2 + .2), y * 1.15, .85),
               (e * (W / 2 + .12), y * 1.3, .55), (e * (W / 2 + .06), y * 1.2, .8), (x + e * .02, y + s * .06, 1.05)]
        parts.append(tube('hose', pts, .021, 'rubber'))
    # Hose swivel, emergency pull and fuel-type decal
    parts.append(K.finish(K.box('decal', (.2, .01, .06), (-.36, y, 1.72), ACC), bevel=.002))
# Corner rubber bumpers
for sx in (-1, 1):
    for sy in (-1, 1):
        parts.append(K.finish(K.box('bump', (.06, .06, .5), (sx * (W / 2 + .01), sy * (D / 2 + .01), .4), 'rubber'), bevel=.02))
for p in parts:
    K.uv_metric(p)
full = K.join(parts, 'dispenser')
low = K.decimated(full, .3, 'dispenser.low')
K.lods([[full], [low]])
K.export('fuel_dispenser', title='Točionik, dvostrani', group='Benzinska pumpa', status='estimated')
