"""Industrial frontage pieces: sectional roller door with housing, dock door with leveller and
bumpers, gatehouse, pallet stock stack, yard floodlight mast, sliding gate, sandwich-panel bay.
All dimensions are typical, placement is estimated."""
import math, os, sys, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from fuel_common import defaults


def done(name, parts, title, low=.4):
    for p in parts:
        K.uv_metric(p)
    full = K.join(parts, name)
    lo = K.decimated(full, low, name + '.low')
    K.lods([[full], [lo]])
    K.export(name, title=title, group='Industrija', status='estimated')


# Industrial wall bay 4.5 m wide with a recessed 3.5 x 3.8 m sectional door, frame and canopy.
K.reset()
defaults()
p = [K.finish(K.box('wallL', (.5, .25, 6.0), (-2.0, 0, 3.0), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('wallR', (.5, .25, 6.0), (2.0, 0, 3.0), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('lintel', (4.5, .25, 2.2), (0, 0, 4.9), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('frame', (3.6, .08, .1), (0, -.03, 3.85), 'steel'), bevel=.005),
     K.finish(K.box('jambL', (.1, .1, 3.8), (-1.75, -.03, 1.9), 'steel'), bevel=.005),
     K.finish(K.box('jambR', (.1, .1, 3.8), (1.75, -.03, 1.9), 'steel'), bevel=.005),
     K.finish(K.box('plinth', (4.5, .3, .25), (0, -.02, .125), 'concrete_weathered'), bevel=.01),
     K.finish(K.box('canopy', (4.1, .9, .06), (0, -.55, 4.2), 'metal_painted|#9ea4a6'), bevel=.01)]
for i in range(8):
    p.append(K.finish(K.box('panel', (3.4, .06, .46), (0, .0, .35 + i * .47), 'metal_painted|#d6d8d4'), bevel=.006, segments=1))
for i in range(4):
    p.append(K.finish(K.box('winpane', (.55, .02, .22), (-1.2 + i * .8, -.035, 3.2), 'glass_dark'), bevel=.003, segments=1))
p.append(K.finish(K.box('rail', (.06, .06, 3.8), (-1.85, -.1, 1.9), 'steel'), bevel=.005))
p.append(K.finish(K.box('housing', (3.7, .35, .35), (0, .05, 3.95), 'metal_painted|#9ea4a6'), bevel=.012))
p.append(K.finish(K.box('lamp', (.3, .15, .1), (1.55, -.15, 4.1), 'emissive_cool'), bevel=.004))
for i in range(3):
    p.append(K.finish(K.cylinder('bol', .06, .8, (-2.2 + i * 0, -.3, .4), 'metal_galvanized', segments=10), bevel=0) if False else
             K.finish(K.cylinder('bollard', .06, .9, (-2.1 + i * 2.1, -.5, .45), 'metal_galvanized', segments=10), bevel=0))
    p.append(K.finish(K.cylinder('bollardband', .0625, .12, (-2.1 + i * 2.1, -.5, .6), 'plastic|#e8b923', segments=10), bevel=0))
done('industry_door_bay', p, 'Hala, kolna vrata', .4)

# Loading dock: raised platform with sectional door, leveller, rubber bumpers and wheel guides.
K.reset()
defaults()
p = [K.finish(K.box('platform', (4.4, 1.6, 1.2), (0, -.8, .6), 'concrete_weathered'), bevel=.015),
     K.finish(K.box('leveller', (2.4, 1.0, .06), (0, -1.1, 1.2), 'metal_painted|#6a7075'), bevel=.01),
     K.finish(K.box('wallL', (.9, .3, 5.2), (-1.7, .1, 2.6 + 1.2 - 1.2), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('wallR', (.9, .3, 5.2), (1.7, .1, 2.6), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('lintel', (4.4, .3, 1.3), (0, .1, 4.55), 'metal_painted|#c9ccc9'), bevel=.01),
     K.finish(K.box('shelter', (3.0, .8, .3), (0, -.45, 3.95), 'rubber'), bevel=.03)]
for i in range(7):
    p.append(K.finish(K.box('doorpanel', (2.5, .05, .4), (0, .06, 1.4 + i * .4), 'metal_painted|#e1e2de'), bevel=.005, segments=1))
for x in (-1.45, 1.45):
    p.append(K.finish(K.box('bumper', (.25, .22, .45), (x, -1.5, .85), 'rubber'), bevel=.03))
    p.append(K.finish(K.box('guide', (.12, 3.5, .12), (x * 1.3, -3.4, .06), 'metal_painted|#e8b923'), bevel=.01))
for i in range(3):
    p.append(K.finish(K.box('step', (1.0, .3, .2), (2.25, -.3 - i * .0, .1 + i * .0), 'concrete') if False else
             K.finish(K.box('rungL', (.1, .1, .1), (-2.1, -.3, .5), 'steel'), bevel=0), bevel=0, segments=1)) if False else None
p.append(K.finish(K.box('light', (.4, .14, .1), (0, -.2, 3.75), 'emissive_cool'), bevel=.005))
done('industry_dock', p, 'Utovarna rampa', .4)

# Gatehouse 3 x 3 m with flat roof, glazed front, barrier arm and a lit sign.
K.reset()
defaults()
p = [K.finish(K.box('slab', (3.8, 3.8, .12), (0, 0, .06), 'concrete'), bevel=.01),
     K.finish(K.box('walls', (3.0, 3.0, 2.5), (0, 0, 1.37), 'facade_insulation|#d8d6cc'), bevel=.015),
     K.finish(K.box('roof', (3.5, 3.5, .18), (0, 0, 2.7), 'metal_painted|#6b7378'), bevel=.02),
     K.finish(K.box('window', (2.4, .06, 1.1), (0, -1.5, 1.6), 'glass'), bevel=.004),
     K.finish(K.box('windowframe', (2.5, .1, 1.2), (0, -1.48, 1.6), 'aluminium'), bevel=.01),
     K.finish(K.box('door', (.9, .06, 2.0), (1.0, 1.5, 1.1), 'metal_painted|#3d4349'), bevel=.008),
     K.finish(K.box('sill', (2.6, .15, .06), (0, -1.55, 1.0), 'concrete'), bevel=.008),
     K.finish(K.box('sign', (1.8, .05, .35), (0, -1.58, 2.35), 'plastic|#1e4f8a'), bevel=.006),
     K.finish(K.box('ac', (.8, .3, .5), (-1.6, .5, 2.3), 'metal_painted|#e6e7e3'), bevel=.012),
     K.finish(K.box('barrierbox', (.3, .3, 1.0), (2.2, -2.0, .5), 'metal_painted|#d9b023'), bevel=.012),
     K.finish(K.box('arm', (4.0, .06, .1), (4.1, -2.0, 1.0), 'plastic|#f3f3ee'), bevel=.005)]
for i in range(4):
    p.append(K.finish(K.box('armstripe', (.35, .065, .105), (2.4 + i * .8, -2.0, 1.0), 'plastic|#d42a24'), bevel=0, segments=1))
done('industry_gatehouse', p, 'Portirnica sa rampom', .4)

# Pallet stock: three stacks of wrapped pallets of cartons and bagged goods.
K.reset()
defaults()
rnd = random.Random(5)
p = []
for ix, x in enumerate((-1.3, 0, 1.3)):
    for lv in range(rnd.choice((2, 3))):
        z = .15 + lv * 1.0
        p.append(K.finish(K.box('pallet', (1.2, .8, .14), (x, 0, z - .07 + (.14 if lv == 0 else 0)), 'wood_planks'), bevel=.01, segments=1))
        col = rnd.choice(['#b88f5a', '#cfc9bb', '#2f6b8f', '#a8433a', '#d8d8d2', '#7a8c6b'])
        p.append(K.finish(K.box('load', (1.12, .74, .82), (x, 0, z + .5), 'plastic|' + col), bevel=.02))
        p.append(K.finish(K.box('wrap', (1.14, .76, .5), (x, 0, z + .55), 'glass|#dfe6e8'), bevel=.015, segments=1))
done('industry_pallets', p, 'Paleti sa robom', .4)

# Yard floodlight mast: 10 m galvanised pole with three LED floodlights.
K.reset()
defaults()
p = [K.finish(K.cylinder('base', .3, .6, (0, 0, .3), 'concrete', segments=12), bevel=.01),
     K.finish(K.cylinder('pole', .13, 10.0, (0, 0, 5.4), 'metal_galvanized', segments=10, radius_top=.07), bevel=0),
     K.finish(K.box('bar', (1.5, .08, .08), (0, 0, 10.3), 'metal_galvanized'), bevel=.008)]
for i, x in enumerate((-.6, 0, .6)):
    p.append(K.finish(K.box('flood', (.45, .2, .32), (x, -.1, 10.15), 'metal_painted|#2e3338', rotation=(.35, 0, 0)), bevel=.02))
    p.append(K.finish(K.box('floodlens', (.38, .02, .26), (x, -.2, 10.1), 'emissive_cool', rotation=(.35, 0, 0)), bevel=.003))
done('industry_floodlight', p, 'Reflektorski stub', .5)

# Sliding gate 6 m wide on a track, with mesh infill, posts and an end stop.
K.reset()
defaults()
p = [K.finish(K.box('track', (8.0, .12, .06), (1.0, 0, .03), 'steel'), bevel=.004)]
for x in (-3.0, 3.0):
    p.append(K.finish(K.box('post', (.2, .2, 2.2), (x, 0, 1.1), 'metal_galvanized'), bevel=.01))
p.append(K.finish(K.box('top', (6.0, .06, .06), (0, 0, 2.0), 'metal_galvanized'), bevel=.005))
p.append(K.finish(K.box('bottom', (6.0, .06, .06), (0, 0, .2), 'metal_galvanized'), bevel=.005))
for i in range(25):
    p.append(K.finish(K.box('bar', (.025, .025, 1.8), (-2.9 + i * .24, 0, 1.1), 'metal_painted|#3a4a42'), bevel=0, segments=1))
p.append(K.finish(K.box('diag', (6.3, .03, .04), (0, .02, 1.1), 'metal_galvanized', rotation=(0, math.atan2(1.8, 6.0), 0)), bevel=0, segments=1))
p.append(K.finish(K.box('lock', (.2, .1, .3), (2.85, -.1, 1.1), 'plastic|#1f2326'), bevel=.01))
done('industry_gate', p, 'Klizna kapija', .5)
