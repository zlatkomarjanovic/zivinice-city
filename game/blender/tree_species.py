"""The trees of north-eastern Bosnia that the town uses, grown by tree_grow.py.

    .venv/Scripts/python.exe blender/tree_species.py [out dir] [name ...]

Writes tree_<species>_<variant>.glb (default ../Assets/Kit). Then run
`node prepare-impostors.mjs`, which photographs every variant for the distance
and packs the shared leaf and bark atlas.

Heights and spreads repeat the first tree kit to the decimetre, because gardens,
avenues and corrections were placed with those sizes. Status: estimated.
"""
import json, os, sys
# One BLAS thread each: the arrays are small and the pools of eight cost memory.
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

# Order of the leaf atlas: two sprays each, four tiles across (prepare-impostors.mjs repeats it).
LEAF = ['linden', 'plane', 'maple', 'birch', 'oak', 'beech', 'poplar', 'willow', 'walnut', 'plum', 'redplum', 'apple', 'spruce', 'pine', 'thuja', 'juniper']
BARK = ['furrow', 'linden', 'birch', 'plane', 'beech', 'spruce', 'pine', 'fruit', 'body']

BASE = dict(shape='round', r0=.20, base=2.4, card=1.05, sprays=900, uneven=.24, bark='furrow')


def S(leaf, title, **k):
    d = dict(BASE, title=title, leaf=leaf)
    d.update(k)
    d['tile'] = LEAF.index(leaf) * 2
    d['bark'] = BARK.index(d['bark'])
    return d


linden = dict(leaf='linden', title='Lipa', bark='linden', shape='ovoid', trunk=.62, leaders=2, tropism=.13, hang=.16)
plane = dict(leaf='plane', title='Platan', bark='plane', shape='ovoid', trunk=.66, leaders=2, card=1.25, uneven=.30, crook=.22, bare=.03, hang=.14)
maple = dict(leaf='maple', title='Javor', bark='linden', shape='round', trunk=.50, leaders=3, card=1.05, uneven=.20, tropism=.16)
birch = dict(leaf='birch', title='Breza', bark='birch', shape='ovoid', r0=.115, trunk=.86, card=.80, uneven=.26, hang=.55, tropism=.10, turn=.55, face_up=.25, gaps=10, thin0=.006, bare=.014)
oak = dict(leaf='oak', title='Hrast', shape='wide', trunk=.42, leaders=3, card=1.18, uneven=.32, crook=.30, stiff=.30, tropism=.05, gaps=10, bare=.03, thin0=.017)
beech = dict(leaf='beech', title='Bukva', bark='beech', shape='round', trunk=.55, leaders=2, card=1.10, uneven=.24)
poplar = dict(leaf='poplar', title='Topola', shape='column', r0=.22, trunk=.90, card=.95, uneven=.18, tropism=.75, stiff=.55, hang=-.30, face_up=.15)
willow = dict(leaf='willow', title='Vrba', shape='dome', trunk=.36, leaders=4, card=1.02, uneven=.24, crook=.24, tropism=.12, aspect=.52, face_up=.1, hang=.75, droop=1.2, thin0=.016)
walnut = dict(leaf='walnut', title='Orah', shape='wide', trunk=.38, leaders=3, card=1.25, uneven=.26, crook=.24, bark='beech', bare=.03, hang=.18)
plum = dict(leaf='plum', title='Šljiva', bark='fruit', shape='round', r0=.085, trunk=.30, leaders=4, card=.68, uneven=.28, crook=.30, tropism=.16, gaps=6, kill=1.9, step=.034)
apple = dict(leaf='apple', title='Jabuka', bark='fruit', shape='wide', r0=.11, trunk=.28, leaders=4, card=.74, uneven=.26, crook=.34, tropism=.04, gaps=6, kill=1.9, step=.034)
spruce = dict(leaf='spruce', title='Smrča', bark='spruce', grow='whorl', r0=.21, card=.92, gap=.50, base=.35)
pine = dict(leaf='pine', title='Crni bor', bark='pine', shape='umbrella', trunk=.92, card=.86, uneven=.34, crook=.24, tropism=.10, gaps=9, stiff=.5, turn=.5, fold=1.6, bare=.03)
fanlike = dict(grow='fan', bark='fruit', base=.05, face_up=0, fold=.7, droop=.5, part=.5)

SPECIES = {
    'linden_a': (S(**linden, H=12.67, R=4.05, r0=.24, base=2.4, sprays=1080), 11),
    'linden_b': (S(**linden, H=7.55, R=2.32, r0=.13, base=1.5, sprays=520, points=900) | dict(card=.86), 23),
    'linden_c': (S(**linden, H=12.75, R=4.03, r0=.25, base=2.2, sprays=1080), 37),
    'maple_a': (S(**maple, H=10.75, R=3.6, r0=.19, base=2.0, sprays=900), 5),
    'maple_b': (S(**maple, H=7.25, R=2.45, r0=.125, base=1.5, sprays=520, points=900) | dict(card=.86), 19),
    'maple_c': (S(**maple, H=10.83, R=3.6, r0=.20, base=2.1, sprays=900), 41),
    'birch_a': (S(**birch, H=10.36, R=2.25, base=2.4, sprays=820), 3),
    'birch_b': (S(**birch, H=7.3, R=1.6, base=1.6, sprays=470, points=900) | dict(card=.70, r0=.08), 29),
    'birch_c': (S(**birch, H=10.36, R=2.35, base=2.6, sprays=820), 47),
    'oak_a': (S(**oak, H=14.4, R=6.3, r0=.37, base=2.6, sprays=1400, points=2000), 7),
    'oak_b': (S(**oak, H=9.45, R=4.3, r0=.24, base=1.8, sprays=820) | dict(card=1.05), 31),
    'oak_c': (S(**oak, H=14.32, R=5.85, r0=.36, base=2.8, sprays=1320, points=2000), 53),
    'beech_a': (S(**beech, H=14.84, R=4.92, r0=.29, base=3.3, sprays=1300, points=1800), 13),
    'beech_b': (S(**beech, H=10.37, R=3.37, r0=.19, base=2.3, sprays=820), 43),
    'poplar_a': (S(**poplar, H=16.02, R=2.13, base=2.0, sprays=980), 9),
    'poplar_b': (S(**poplar, H=12.01, R=1.76, base=1.4, sprays=700) | dict(r0=.16), 33),
    'willow_a': (S(**willow, H=11.76, R=5.5, r0=.36, base=2.6, sprays=430, weep=150), 17),
    'willow_b': (S(**willow, H=8.41, R=4.0, r0=.24, base=2.0, sprays=280, weep=96) | dict(card=.86), 39),
    'walnut_a': (S(**walnut, H=10.47, R=5.05, r0=.25, base=2.0, sprays=880), 21),
    'walnut_b': (S(**walnut, H=7.24, R=3.44, r0=.165, base=1.5, sprays=540, points=900) | dict(card=1.05), 45),
    'plum_a': (S(**plum, H=5.6, R=2.25, base=1.15, sprays=560, points=1100), 25),
    'plum_b': (S(**plum, H=4.27, R=1.83, base=.95, sprays=420, points=800) | dict(card=.60, r0=.065), 49),
    'redplum_a': (S(**(plum | dict(leaf='redplum', title='Crvenolisna šljiva')), H=4.9, R=1.95, base=1.2, sprays=520, points=1000), 27),
    'apple_a': (S(**apple, H=6.2, R=2.9, base=1.15, sprays=600, points=1100), 15),
    'apple_b': (S(**apple, H=4.56, R=2.28, base=.95, sprays=440, points=800) | dict(card=.64, r0=.08), 35),
    'plane_a': (S(**plane, H=15.81, R=4.4, r0=.29, base=3.0, sprays=1150, points=1700), 1),
    'plane_b': (S(**plane, H=14.08, R=3.77, r0=.26, base=2.5, sprays=960), 51),
    'plane_c': (S(**plane, H=16.97, R=4.75, r0=.32, base=3.2, sprays=1250, points=1700), 61),
    'parkplane_a': (S(**plane, H=15.87, R=6.33, r0=.40, base=3.4, sprays=1500, points=2000) | dict(shape='wide', trunk=.45, leaders=3, thin0=.018, title='Stari platan'), 71),
    'spruce_a': (S(**spruce, H=16.93, R=3.75), 2),
    'spruce_b': (S(**spruce, H=13.89, R=2.95) | dict(gap=.46, r0=.17, card=.86), 32),
    'spruce_c': (S(**spruce, H=18.62, R=4.05) | dict(r0=.24, base=1.1, lost=.10, gap=.54), 62),
    'pine_a': (S(**pine, H=14.82, R=3.4, r0=.20, base=5.0, sprays=900, points=1100), 4),
    'pine_b': (S(**pine, H=10.28, R=2.35, r0=.145, base=3.4, sprays=620, points=800), 34),
    'thuja_a': (S('thuja', 'Tuja', **fanlike, H=4.2, R=.88, card=.62, sprays=640), 6),
    'thuja_b': (S('thuja', 'Tuja', **fanlike, H=2.4, R=.60, card=.46, sprays=440), 36),
    'cypress_a': (S('thuja', 'Čempres', **fanlike, H=7.2, R=.92, card=.70, sprays=820, point=1.7, uneven=.14), 8),
    'juniper_a': (S('juniper', 'Kleka', grow='low', bark='fruit', H=1.05, R=1.75, base=.05, card=.62, stems=30, fold=1.3, part=.5), 10),
}

# Broad crowns are made of many small shoots: with fewer and larger ones every leaf
# is 20 cm wide and each shoot reads as one giant leaf from across the street.
FINE = 1.55
for _name, (_sp, _seed) in SPECIES.items():
    if _sp['leaf'] in ('linden', 'plane', 'maple', 'oak', 'beech', 'walnut'):
        _sp['sprays'] = round(_sp['sprays'] * FINE)
        _sp['card'] *= FINE ** -.5
        _sp['points'] = round(_sp.get('points', 1400) * 1.25)

# Leaf clouds per crown (tree_grow.lobes): how many, how large against the radius, how
# flat, and what differs between the trees of one species. Judged against the walk film of
# September 2024: planes and lindens show bulges with sky and dark hollows between them.
CLOUDS = dict(linden=(18, .39, .98), plane=(17, .39, .90), maple=(16, .37, .90), oak=(17, .33, .72), beech=(18, .35, .74), walnut=(14, .40, .85),
              birch=(17, .34, 1.15), poplar=(20, .50, 1.35), plum=(12, .42, .92), redplum=(12, .43, .95), apple=(13, .40, .78), willow=(11, .44, .80))
SHAPES = dict(
    linden_b=dict(shape='round', leaders=1), linden_c=dict(leaders=3, trunk=.48, clouds=14, cloud=.40),
    maple_a=dict(leaders=2, trunk=.60), maple_c=dict(shape='wide', leaders=4, trunk=.38, clouds=13, cloud=.40),
    birch_c=dict(leaders=2, trunk=.80, clouds=16, cloud=.38), oak_c=dict(leaders=4, trunk=.34, clouds=14, cloud=.36),
    beech_b=dict(shape='ovoid', leaders=1), plane_b=dict(shape='round', leaders=3, trunk=.50, clouds=12, cloud=.41),
    plane_c=dict(leaders=1, trunk=.80, clouds=19, cloud=.37), walnut_b=dict(shape='round', clouds=11),
    parkplane_a=dict(clouds=22, cloud=.33), apple_b=dict(leaders=3, clouds=10))
for _name, (_sp, _seed) in SPECIES.items():
    if _sp['leaf'] in CLOUDS:
        _sp['clouds'], _sp['cloud'], _sp['flat'] = CLOUDS[_sp['leaf']]
        _sp['points'] = round(_sp.get('points', 1400) * 1.45)
        _sp['uneven'] = _sp.get('uneven', .24) * .7
        _sp.update(SHAPES.get(_name, {}))

# Height in metres that stays free of leaves, for the trees of streets and parks.
CLEAR = dict(linden_a=2.35, linden_b=1.7, linden_c=2.3, maple_a=2.25, maple_b=1.65, maple_c=2.25, birch_a=2.3, birch_c=2.35,
             oak_a=2.3, oak_c=2.4, beech_a=2.7, poplar_a=2.1, walnut_a=1.95, plane_a=2.7, plane_b=2.4, plane_c=2.8, parkplane_a=2.9)
for _name, _clear in CLEAR.items():
    SPECIES[_name][0]['clear'] = _clear


def one(job):
    import tree_grow
    name, out = job
    sp, seed = SPECIES[name]
    return name, tree_grow.build(name, sp, seed, os.path.join(out, 'tree_%s.glb' % name))


if __name__ == '__main__':
    args = sys.argv[1:]
    out = args[0] if args else os.path.normpath(os.path.join(HERE, '..', '..', 'Assets', 'Kit'))
    names = args[1:] or list(SPECIES)
    os.makedirs(out, exist_ok=True)
    stats = {}
    with ProcessPoolExecutor(3) as pool:
        for name, s in pool.map(one, [(n, out) for n in names]):
            stats[name] = s
            print(name, s, flush=True)
    if len(args) < 2:
        json.dump(stats, open(os.path.join(HERE, '..', '.venv', 'trees', 'grown.json'), 'w'), indent=1)
