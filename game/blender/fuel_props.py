"""Forecourt equipment for the fuel station kit: protection bollard, canopy column with impact guard,
extinguisher and sand cabinet, sand box, litter bin, windscreen wash stand, air and vacuum unit,
jet wash bay and the price totem. Dimensions are typical of Bosnian forecourts. Layout is estimated."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from fuel_common import tube, defaults


def done(name, parts, title, low=.35):
    for p in parts:
        K.uv_metric(p)
    full = K.join(parts, name)
    if low:
        lo = K.decimated(full, low, name + '.low')
        K.lods([[full], [lo]])
    K.export(name, title=title, group='Benzinska pumpa', status='estimated')


# Steel protection bollard, 0.11 m tube, yellow-black wrap, set in a concrete collar.
K.reset()
defaults()
p = [K.finish(K.cylinder('collar', .12, .05, (0, 0, .025), 'concrete', segments=16), bevel=.008),
     K.finish(K.cylinder('tube', .055, .98, (0, 0, .5), 'metal_galvanized', segments=16), bevel=0),
     K.finish(K.cylinder('cap', .06, .02, (0, 0, 1.0), 'metal_galvanized', segments=16), bevel=.004)]
for i in range(3):
    p.append(K.finish(K.cylinder('band', .0575, .1, (0, 0, .62 + i * .17), 'plastic|#e8b923', segments=16), bevel=0))
p.append(K.finish(K.cylinder('reflect', .0585, .035, (0, 0, .93), 'plastic|#f1f1ea', segments=16), bevel=0))
done('fuel_bollard', p, 'Zaštitni stub', .5)

# Canopy column, 0.42 m square, with a stainless-and-yellow base guard and an inspection plate.
K.reset()
defaults()
p = [K.finish(K.box('foot', (.7, .7, .06), (0, 0, .03), 'concrete'), bevel=.01),
     K.finish(K.box('shaft', (.4, .4, 4.9), (0, 0, 2.5), 'brand_body'), bevel=.01),
     K.finish(K.box('guard', (.5, .5, .85), (0, 0, .5), 'metal_painted|#e0b52e'), bevel=.02),
     K.finish(K.box('guardband', (.505, .505, .12), (0, 0, .62), 'rubber'), bevel=.01),
     K.finish(K.box('guardband2', (.505, .505, .12), (0, 0, .34), 'rubber'), bevel=.01),
     K.finish(K.box('head', (.62, .62, .12), (0, 0, 4.98), 'steel'), bevel=.015),
     K.finish(K.box('plate', (.2, .02, .3), (0, -.21, 1.6), 'aluminium'), bevel=.004),
     K.finish(K.box('brand', (.46, .46, .5), (0, 0, 3.1), 'brand_primary'), bevel=.01)]
for s in (-1, 1):
    p.append(K.finish(K.box('boltplate', (.5, .05, .02), (0, s * .27, .08), 'steel'), bevel=.003))
done('fuel_column', p, 'Stub nadstrešnice sa štitnikom', .5)

# Fire point: red cabinet with two powder extinguishers, a fire bucket and a sand pail.
K.reset()
defaults()
p = [K.finish(K.box('frame', (.9, .4, .12), (0, 0, .06), 'metal_painted|#9a1f1a'), bevel=.01),
     K.finish(K.box('backboard', (.9, .06, 1.1), (0, .17, .65), 'metal_painted|#b3241d'), bevel=.01),
     K.finish(K.box('roof', (.96, .42, .05), (0, 0, 1.22), 'metal_painted|#b3241d'), bevel=.012),
     K.finish(K.box('sign', (.5, .012, .2), (0, -.2, 1.05), 'plastic|#cc2a22'), bevel=.003),
     K.finish(K.box('signwhite', (.32, .01, .1), (0, -.207, 1.05), 'plastic|#f3f3ee'), bevel=.002)]
for x in (-.25, .25):
    p.append(K.finish(K.cylinder('ext', .075, .5, (x, -.02, .4), 'metal_painted|#c3261c', segments=14), bevel=.004))
    p.append(K.finish(K.cylinder('extneck', .03, .08, (x, -.02, .69), 'steel', segments=10), bevel=0))
    p.append(K.finish(K.box('extvalve', (.05, .1, .06), (x, -.02, .75), 'steel'), bevel=.006))
    p.append(K.finish(K.box('extlabel', (.1, .01, .16), (x, -.095, .42), 'plastic|#f1f1ea'), bevel=.002))
p.append(K.finish(K.cylinder('bucket', .1, .24, (0, -.05, .24), 'metal_painted|#c3261c', segments=14, radius_top=.12), bevel=.004))
p.append(K.finish(K.cylinder('bucketsand', .105, .02, (0, -.05, .36), 'earth|#c8b88a', segments=14), bevel=0))
for x in (-.38, .38):
    p.append(K.finish(K.box('leg', (.05, .05, .1), (x, .1, .05), 'steel'), bevel=.004))
done('fuel_fire_point', p, 'Protivpožarna točka', .5)

# Sand box, galvanised bin with hinged lid and SAND stencil, on legs.
K.reset()
defaults()
p = [K.finish(K.box('bin', (.9, .6, .62), (0, 0, .55), 'metal_painted|#d9b023'), bevel=.015),
     K.finish(K.box('lid', (.94, .64, .05), (0, 0, .88), 'metal_painted|#caa11e'), bevel=.012),
     K.finish(K.box('stencil', (.4, .01, .14), (0, -.31, .6), 'plastic|#202020'), bevel=.002),
     K.finish(K.box('handle', (.3, .04, .03), (0, -.33, .82), 'steel'), bevel=.005)]
for x in (-.38, .38):
    for y in (-.24, .24):
        p.append(K.finish(K.box('leg', (.06, .06, .24), (x, y, .12), 'steel'), bevel=.005))
done('fuel_sandbox', p, 'Sanduk s pijeskom', .5)

# Litter bin for the pump island: 45 l steel drum with a rain flap and a squeegee bucket beside it.
K.reset()
defaults()
p = [K.finish(K.cylinder('drum', .22, .8, (0, 0, .4), 'metal_painted|#2e3338', segments=20), bevel=.006),
     K.finish(K.cylinder('hood', .24, .12, (0, 0, .85), 'metal_painted|#2e3338', segments=20, radius_top=.2), bevel=.006),
     K.finish(K.box('mouth', (.24, .02, .1), (0, -.2, .86), 'rubber'), bevel=.004),
     K.finish(K.cylinder('foot', .24, .04, (0, 0, .02), 'concrete', segments=20), bevel=.004),
     K.finish(K.cylinder('band', .223, .06, (0, 0, .52), 'brand_primary', segments=20), bevel=0)]
done('fuel_bin', p, 'Koš za otpatke', .5)

# Windscreen wash stand: bucket of water, two squeegees and a paper towel dispenser on a post.
K.reset()
defaults()
p = [K.finish(K.box('post', (.08, .08, 1.15), (0, .1, .6), 'metal_painted|#2e3338'), bevel=.008),
     K.finish(K.box('plinth', (.5, .4, .06), (0, 0, .03), 'concrete'), bevel=.01),
     K.finish(K.cylinder('bucket', .17, .3, (0, -.04, .2), 'plastic|#2d6fb0', segments=18, radius_top=.2), bevel=.006),
     K.finish(K.box('water', (.3, .3, .01), (0, -.04, .34), 'glass_dark'), bevel=0),
     K.finish(K.box('towel', (.3, .15, .26), (0, .0, 1.0), 'metal_painted|#3b4147'), bevel=.012),
     K.finish(K.box('towelslot', (.22, .02, .03), (0, -.075, .92), 'plastic|#f1f1ea'), bevel=.003)]
for x in (-.08, .08):
    p.append(K.finish(K.box('squeegee_handle', (.025, .025, .5), (x, -.04, .55), 'plastic|#e8b923', rotation=(.12, 0, 0)), bevel=.004))
    p.append(K.finish(K.box('squeegee_head', (.26, .03, .05), (x, -.07, .2), 'rubber'), bevel=.006))
done('fuel_wash_stand', p, 'Stalak za pranje stakala', .5)

# Air and vacuum post: free-standing column with a gauge, hose reel and a coin unit.
K.reset()
defaults()
p = [K.finish(K.box('plinth', (.6, .5, .08), (0, 0, .04), 'concrete'), bevel=.01),
     K.finish(K.box('body', (.38, .3, 1.35), (0, 0, .76), 'metal_painted|#3d4a57'), bevel=.02),
     K.finish(K.box('top', (.42, .34, .06), (0, 0, 1.46), 'metal_painted|#2e3338'), bevel=.012),
     K.finish(K.box('panel', (.3, .02, .44), (0, -.16, 1.05), 'plastic|#1f2326'), bevel=.006),
     K.finish(K.cylinder('gauge', .09, .04, (0, -.18, 1.2), 'aluminium', segments=20, rotation=(math.pi / 2, 0, 0)), bevel=.004),
     K.finish(K.cylinder('gaugeface', .075, .01, (0, -.205, 1.2), 'plastic|#f1f1ea', segments=20, rotation=(math.pi / 2, 0, 0)), bevel=0),
     K.finish(K.box('coin', (.1, .02, .14), (0, -.18, .92), 'steel'), bevel=.004),
     K.finish(K.box('sign', (.34, .015, .12), (0, -.157, 1.32), 'brand_primary'), bevel=.003),
     K.finish(K.cylinder('reel', .15, .08, (.0, .02, .5), 'plastic|#1f2326', segments=24, rotation=(0, math.pi / 2, 0)), bevel=.004)]
p.append(tube('airhose', [(.15, -.08, .62), (.28, -.2, .5), (.3, -.3, .2), (.22, -.28, .12), (.12, -.2, .5)], .016, 'rubber'))
p.append(K.finish(K.box('chuck', (.04, .04, .1), (.12, -.2, .52), 'brass' if False else 'steel'), bevel=.005))
p.append(K.finish(K.box('vacuum_nozzle', (.06, .06, .3), (-.3, -.1, .8), 'plastic|#1f2326'), bevel=.01))
p.append(tube('vachose', [(-.19, -.05, 1.1), (-.35, -.12, .95), (-.4, -.2, .5), (-.3, -.25, .2)], .035, 'plastic|#2e3338'))
done('fuel_air_unit', p, 'Zrak i usisivač', .5)

# Jet wash bay: three-sided open bay (4 x 6 m), steel portal, dosing cabinet and lance holders.
K.reset()
defaults()
p = [K.finish(K.box('slab', (4.0, 6.0, .06), (0, 0, .03), 'concrete'), bevel=.01),
     K.finish(K.box('wallL', (.2, 6.0, 3.4), (-2.0, 0, 1.7), 'metal_painted|#b9bdbf'), bevel=.012),
     K.finish(K.box('wallR', (.2, 6.0, 3.4), (2.0, 0, 1.7), 'metal_painted|#b9bdbf'), bevel=.012),
     K.finish(K.box('back', (4.2, .2, 3.4), (0, 3.0, 1.7), 'metal_painted|#b9bdbf'), bevel=.012),
     K.finish(K.box('roof', (4.4, 6.3, .2), (0, 0, 3.5), 'metal_painted|#f2f3ee'), bevel=.02),
     K.finish(K.box('fascia', (4.4, .08, .5), (0, -3.15, 3.4), 'brand_primary'), bevel=.01),
     K.finish(K.box('fasciaStripe', (4.4, .1, .08), (0, -3.15, 3.12), 'brand_accent'), bevel=.004),
     K.finish(K.box('dosing', (.5, .3, 1.4), (1.7, 2.65, .8), 'metal_painted|#2e3338'), bevel=.015),
     K.finish(K.box('dosingdisplay', (.3, .02, .2), (1.7, 2.49, 1.2), 'glass_dark'), bevel=.003),
     K.finish(K.box('coin', (.12, .02, .16), (1.7, 2.49, .85), 'steel'), bevel=.004),
     K.finish(K.box('drain', (3.4, .25, .02), (0, 1.6, .065), 'steel'), bevel=.003),
     K.finish(K.box('wallguardL', (.12, 6.0, .35), (-1.88, 0, .22), 'rubber'), bevel=.02),
     K.finish(K.box('wallguardR', (.12, 6.0, .35), (1.88, 0, .22), 'rubber'), bevel=.02)]
for i in range(6):
    p.append(K.finish(K.box('lamp', (.9, .12, .04), (0, -2.4 + i * 0.95 * 0 + (-1 if i % 2 else 1) * 0 , 3.38) if False else (0, -2.4 + i * .9, 3.38), 'emissive_cool'), bevel=.004))
p.append(tube('lance', [(1.65, 2.5, 1.9), (1.4, 2.3, 1.5), (1.2, 2.2, .9), (1.4, 2.0, .5)], .02, 'rubber'))
p.append(K.finish(K.box('lancegun', (.05, .05, .35), (1.4, 2.0, .35), 'metal_painted|#d9b023'), bevel=.008))
done('fuel_wash_bay', p, 'Ručna autopraonica (boks)', .4)

# Price totem: 6.5 m steel mast with a brand box, three LED price rows and a canopy-top logo.
K.reset()
defaults()
p = [K.finish(K.box('foot', (1.1, .9, .35), (0, 0, .175), 'concrete'), bevel=.02),
     K.finish(K.box('mast', (.4, .3, 5.4), (0, 0, 3.0), 'metal_painted|#3d4349'), bevel=.012),
     K.finish(K.box('head', (1.25, .35, 1.3), (0, 0, 5.95), 'brand_primary'), bevel=.02),
     K.finish(K.box('headrim', (1.31, .39, .06), (0, 0, 6.62), 'aluminium'), bevel=.006),
     K.finish(K.box('headface', (1.1, .02, .8), (0, -.18, 6.0), 'plastic|#f4f4f0'), bevel=.004),
     K.finish(K.box('logo', (1.0, .02, .3), (0, -.19, 6.28), 'brand_accent'), bevel=.004)]
for i in range(3):
    z = 4.55 - i * .62
    p.append(K.finish(K.box('row', (1.05, .16, .52), (0, 0, z), 'plastic|#15191c'), bevel=.01))
    p.append(K.finish(K.box('rowglass', (.96, .01, .42), (0, -.085, z), 'glass_dark'), bevel=.002))
    p.append(K.finish(K.box('rowled', (.5, .008, .2), (.18, -.092, z), 'emissive_warm'), bevel=.001))
    p.append(K.finish(K.box('rowtag', (.24, .008, .2), (-.34, -.092, z), ['plastic|#262626', 'plastic|#1b8f3f', 'plastic|#c4242b'][i]), bevel=.001))
done('fuel_totem', p, 'Stub s cijenama', .5)
