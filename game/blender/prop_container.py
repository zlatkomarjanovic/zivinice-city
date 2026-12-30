"""1100 litre four-wheel waste container common on Bosnian streets.
Dimensions follow the EN 840-3 flat-lid class (about 1.37 x 1.07 x 1.35 m).
Colour and wear are a visual estimate."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K

K.reset()
GREEN, LID, WHEEL, STEEL = 'plastic|#2f6b3a', 'plastic|#27592f', 'rubber', 'steel'
parts = []

# Tapered tub, open top with a rolled rim.
wb, db, wt, dt, z0, z1 = .56, .42, .66, .50, .22, 1.16
tub = K.mesh('tub', [(-wb, -db, z0), (wb, -db, z0), (wb, db, z0), (-wb, db, z0), (-wt, -dt, z1), (wt, -dt, z1), (wt, dt, z1), (-wt, dt, z1)],
             [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], GREEN)
parts.append(K.finish(tub, bevel=.035, segments=3))
for y, d in ((-dt - .012, .035), (dt + .012, .035)):
    parts.append(K.finish(K.box('rim', (2 * wt + .06, d, .05), (0, y, z1 - .01), GREEN), bevel=.012))
for x in (-wt - .012, wt + .012):
    parts.append(K.finish(K.box('rim', (.035, 2 * dt + .06, .05), (x, 0, z1 - .01), GREEN), bevel=.012))
# Vertical stiffening ribs on the long faces.
for side in (-1, 1):
    for x in (-.36, -.12, .12, .36):
        rib = K.box('rib', (.035, .03, .78), (x, side * (.46 + .012), .7), GREEN, rotation=(side * -math.atan2(dt - db, z1 - z0), 0, 0))
        parts.append(K.finish(rib, bevel=.008))
# Curved lid, hinged at the rear.
arc = [(-dt - .03 + (2 * dt + .06) * i / 14, z1 + .025 + .16 * math.sin(math.pi * i / 14)) for i in range(15)]
profile = arc + [(dt + .03, z1 + .005), (-dt - .03, z1 + .005)]
parts.append(K.finish(K.extrude_profile('lid', profile, 2 * wt + .07, LID, axis='X'), bevel=.01))
parts.append(K.finish(K.cylinder('hinge', .022, 2 * wt + .02, (0, dt + .045, z1 + .02), STEEL, rotation=(0, math.pi / 2, 0)), bevel=0))
parts.append(K.finish(K.cylinder('grip', .016, .5, (0, -dt - .06, z1 + .035), LID, rotation=(0, math.pi / 2, 0), segments=12), bevel=0))
# DIN lifting trunnions on the short sides.
for side in (-1, 1):
    parts.append(K.finish(K.cylinder('trunnion', .028, .1, (side * (wt + .05), 0, z1 - .14), STEEL, rotation=(0, math.pi / 2, 0), segments=16), bevel=.004))
    parts.append(K.finish(K.box('boss', (.03, .2, .16), (side * (wt - .005), 0, z1 - .14), GREEN), bevel=.01))
# Castors.
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * .47, sy * .34
        parts.append(K.finish(K.cylinder('tyre', .1, .05, (x, y, .1), WHEEL, rotation=(0, math.pi / 2, 0), segments=20), bevel=.012))
        parts.append(K.finish(K.cylinder('hub', .055, .056, (x, y, .1), STEEL, rotation=(0, math.pi / 2, 0), segments=14), bevel=.003))
        parts.append(K.finish(K.box('fork', (.085, .06, .13), (x, y, .185), STEEL), bevel=.006))
        parts.append(K.finish(K.cylinder('swivel', .045, .02, (x, y, .235), STEEL, segments=14), bevel=.003))

for p in parts:
    K.uv_metric(p)
full = K.join(parts, 'container')
low = K.decimated(full, .22, 'container.low')
K.lods([[full], [low]])
K.export('prop_container_1100', title='Kontejner 1100 l', group='Ulična oprema', status='estimated')
