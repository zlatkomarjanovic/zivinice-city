"""Supermarket car park fittings: covered trolley shelter, trolley, car-park lamp post with twin
luminaires, and a double-sided totem sign. Dimensions are typical, layout estimated."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from fuel_common import tube, defaults


def done(name, parts, title, low=.4, group='Trgovina'):
    for p in parts:
        K.uv_metric(p)
    full = K.join(parts, name)
    lo = K.decimated(full, low, name + '.low')
    K.lods([[full], [lo]])
    K.export(name, title=title, group=group, status='estimated')


# Trolley (shopping cart): wire basket on a base frame with castors.
def trolley(parts, dx=0, dy=0, z0=0):
    def b(*a, **k):
        return K.finish(K.box(*a, **k), bevel=0, segments=1)
    parts.append(K.finish(K.box('basket', (.55, .85, .02), (dx, dy + .03, z0 + .42), 'metal_galvanized'), bevel=.002, segments=1))
    for sx in (-1, 1):
        parts.append(K.finish(K.box('side', (.012, .85, .22), (dx + sx * .275, dy + .03, z0 + .52), 'metal_galvanized'), bevel=0, segments=1))
    for sy in (-1, 1):
        parts.append(K.finish(K.box('end', (.55, .012, .22), (dx, dy + .03 + sy * .425, z0 + .52), 'metal_galvanized'), bevel=0, segments=1))
    parts.append(K.finish(K.box('handle', (.5, .03, .03), (dx, dy + .5, z0 + .95), 'plastic|#d44a2a'), bevel=.006, segments=1))
    for sx in (-1, 1):
        parts.append(K.finish(K.box('post', (.02, .03, .52), (dx + sx * .26, dy + .46, z0 + .68), 'metal_galvanized'), bevel=0, segments=1))
        parts.append(K.finish(K.box('foot', (.03, .8, .02), (dx + sx * .25, dy + .03, z0 + .14), 'metal_galvanized'), bevel=0, segments=1))
        for sy in (-1, 1):
            parts.append(K.finish(K.cylinder('wheel', .05, .03, (dx + sx * .25, dy + .03 + sy * .36, z0 + .06), 'rubber', segments=10, rotation=(0, math.pi / 2, 0)), bevel=0))


K.reset()
defaults()
p = []
trolley(p)
done('retail_trolley', p, 'Kolica za kupovinu', .5)

# Trolley shelter: 2.2 x 6.2 m steel bay with polycarbonate roof, five nested trolleys.
K.reset()
defaults()
p = [K.finish(K.box('slab', (2.0, 6.0, .06), (0, 0, .03), 'concrete'), bevel=.008),
     K.finish(K.box('roof', (2.4, 6.4, .05), (0, 0, 2.2), 'glass|#bcd2d6'), bevel=.01),
     K.finish(K.box('roofframe', (2.44, .08, .08), (0, -3.2, 2.2), 'brand_primary'), bevel=.01),
     K.finish(K.box('roofframe', (2.44, .08, .08), (0, 3.2, 2.2), 'brand_primary'), bevel=.01),
     K.finish(K.box('back', (.04, 6.0, 1.9), (1.05, 0, 1.15), 'glass|#bcd2d6'), bevel=.004)]
for y in (-3.0, -1.0, 1.0, 3.0):
    for x in (-1.05, 1.05):
        p.append(K.finish(K.box('post', (.08, .08, 2.2), (x, y, 1.1), 'steel'), bevel=.008))
for i in range(5):
    trolley(p, -.1, -2.6 + i * .55, .06)
p.append(K.finish(K.box('sign', (.02, 1.4, .3), (-1.07, 0, 2.05), 'brand_primary'), bevel=.004))
done('retail_trolley_shelter', p, 'Nadstrešnica za kolica', .4)

# Car park lamp post: 8 m galvanised octagonal pole, twin arms, flat LED heads.
K.reset()
defaults()
p = [K.finish(K.cylinder('base', .28, .7, (0, 0, .35), 'concrete', segments=12), bevel=.01),
     K.finish(K.cylinder('pole', .09, 8.0, (0, 0, 4.3), 'metal_galvanized', segments=8, radius_top=.065), bevel=0),
     K.finish(K.box('hatch', (.18, .02, .5), (0, -.1, 1.4), 'aluminium'), bevel=.004)]
for s in (-1, 1):
    p.append(K.finish(K.box('arm', (.9, .07, .07), (s * .45, 0, 8.2), 'metal_galvanized', rotation=(0, 0, 0)), bevel=.008))
    p.append(K.finish(K.box('head', (.7, .28, .1), (s * .95, 0, 8.18), 'metal_painted|#3d4349'), bevel=.02))
    p.append(K.finish(K.box('lens', (.6, .22, .02), (s * .95, 0, 8.12), 'emissive_cool'), bevel=.003))
p.append(K.finish(K.box('cap', (.18, .18, .1), (0, 0, 8.32), 'metal_galvanized'), bevel=.01))
done('retail_lamp_post', p, 'Stub rasvjete parkinga', .5)

# Totem: 7 m steel mast carrying a lit box on each side, base plinth, entrance pylon style.
K.reset()
defaults()
p = [K.finish(K.box('foot', (1.4, .9, .4), (0, 0, .2), 'concrete'), bevel=.02),
     K.finish(K.box('mast', (.5, .4, 6.2), (0, 0, 3.5), 'metal_painted|#43494f'), bevel=.015),
     K.finish(K.box('box', (3.0, .45, 1.6), (0, 0, 6.6), 'brand_primary'), bevel=.025),
     K.finish(K.box('face', (2.8, .02, 1.4), (0, -.235, 6.6), 'plastic|#f6f6f1'), bevel=.004),
     K.finish(K.box('faceglow', (2.0, .01, .5), (0, -.25, 6.75), 'brand_accent'), bevel=.002),
     K.finish(K.box('top', (3.08, .5, .06), (0, 0, 7.43), 'aluminium'), bevel=.01),
     K.finish(K.box('sub', (2.0, .35, .8), (0, 0, 5.3), 'brand_primary'), bevel=.02),
     K.finish(K.box('subglow', (1.8, .01, .5), (0, -.185, 5.3), 'emissive_warm'), bevel=.002)]
done('retail_totem', p, 'Reklamni stub trgovine', .5)

# Roadside billboard: 6 x 3 m double-sided panel on two steel posts with a catwalk and top lamps.
K.reset()
defaults()
p = [K.finish(K.box('foot', (.9, .9, .5), (x, 0, .25), 'concrete'), bevel=.02) for x in (-2, 2)]
p += [K.finish(K.box('post', (.3, .25, 5.0), (x, 0, 3.0), 'steel'), bevel=.01) for x in (-2, 2)]
p += [K.finish(K.box('frame', (6.3, .3, 3.3), (0, 0, 5.4), 'steel'), bevel=.02),
      K.finish(K.box('face', (6.0, .02, 3.0), (0, -.16, 5.4), 'plastic|#cfd6da'), bevel=.003),
      K.finish(K.box('faceband', (6.0, .02, .6), (0, -.17, 6.3), 'brand_primary'), bevel=.003),
      K.finish(K.box('facelogo', (2.4, .02, .9), (-1.2, -.17, 5.2), 'brand_accent'), bevel=.003),
      K.finish(K.box('back', (6.0, .02, 3.0), (0, .16, 5.4), 'plastic|#8d9499'), bevel=.003),
      K.finish(K.box('catwalk', (6.2, .5, .05), (0, .35, 3.75), 'steel'), bevel=.005)]
for x in (-2.5, 0, 2.5):
    p.append(K.finish(K.box('lamp', (.4, .3, .08), (x, -.35, 7.2), 'emissive_cool'), bevel=.005))
    p.append(K.finish(K.box('lamparm', (.05, .35, .05), (x, -.2, 7.1), 'steel'), bevel=0, segments=1))
done('retail_billboard', p, 'Bilbord uz cestu', .5)
