"""Tree library for north-eastern Bosnia (kit prefix tree_).

Writes ../Assets/Kit/tree_<species>_<variant>.glb with LOD0/LOD1/LOD2 each.
Run all:     blender -b --factory-startup --python-exit-code 1 -P blender/tree_lib.py
Run a few:   ... -P blender/tree_lib.py -- linden birch
Heights, crown shapes, leaf sizes and colours are visual estimates (status estimated).
"""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import tree_core as C
from tree_core import *

base = dict(
    seg=[.55, .45, .35, .3], wobble=[.05, .16, .22, .26], tropism=[0, .02, .03, 0], taper=[.34, .3, .3, .2],
    angle=[55, 50, 45, 40], dens=[0, 1.1, 1.6, 0], start=[0, .22, .25, .3],
    len_ratio=[0, .55, .55, .5], rad_ratio=[.46, .55, .6, .7],
    leaf_from=2, leaf_start=.18, card=.95, aspect=1.0, leaf_dens=3.4, trunk_frac=.62, nlimbs=14,
    sides0=[10, 6, 4, 3], lod1_levels=2, blob='round', bark='oak', barkkey='treebark_oak', barktex='dark')


def S(**k):
    d = dict(base)
    d.update(k)
    return d


SPECIES = {
    'linden': S(id='linden', H=18, r0=.3, crown_r=5.2, crown_base=3.6, shape='round', nlimbs=16, trunk_frac=.58,
                leaf='#4f7d33', sprig='cordate', lw=(105, 100), nleaf=7, card=0.81, lod_col='#42692b',
                bark_tint='#8d8578', title='Lipa',
                variants=[('a', 11, 1.0), ('b', 23, .6), ('c', 37, 1.0)]),
    'maple': S(id='maple', H=14, r0=.24, crown_r=4.4, crown_base=2.8, shape='round', nlimbs=14, trunk_frac=.55,
               leaf='#487a2c', sprig='ovate', lw=(118, 120), nleaf=6, lobes=C.make_lobed(5, .72, .7), spread=1.0, card=0.88,
               lod_col='#41712a', bark_tint='#8a847a', title='Javor',
               variants=[('a', 5, 1.0), ('b', 19, .68), ('c', 41, 1.0)]),
    'birch': S(id='birch', H=14, r0=.13, crown_r=2.7, crown_base=3.4, shape='ovoid', nlimbs=14, trunk_frac=.7,
               angle=[42, 45, 40, 40], tropism=[0, 0, -.09, -.12], wobble=[.07, .2, .26, .3],
               leaf='#6d9a3a', sprig='ovate', lw=(70, 52), nleaf=10, card=0.56, leaf_dens=4.4, lod_col='#5c8a33',
               barkkey='treebark_birch', barktex='birch', bark_tint='#ffffff', title='Breza',
               variants=[('a', 3, 1.0), ('b', 29, .7), ('c', 47, 1.0)]),
    'oak': S(id='oak', H=20, r0=.46, crown_r=8.0, crown_base=4.0, shape='wide', nlimbs=11, trunk_frac=.5,
             angle=[62, 55, 50, 45], wobble=[.1, .26, .28, .3], leaf_dens=2.5, dens=[0, .85, 1.2, 0],
             leaf='#3e6a27', sprig='ovate', lw=(104, 70), nleaf=7, lobes=C.make_lobed(7, .42, .5, .38), card=0.88,
             lod_col='#375d24', bark_tint='#7d756a', title='Hrast',
             variants=[('a', 7, 1.0), ('b', 31, .66), ('c', 53, 1.0)]),
    'beech': S(id='beech', H=22, r0=.4, crown_r=6.8, crown_base=5.0, shape='round', nlimbs=15, trunk_frac=.52,
               angle=[50, 48, 45, 40], leaf='#4c7b2d', sprig='ovate', lw=(95, 62), nleaf=8, card=0.77, leaf_dens=3.6,
               lod_col='#3f6a27', barkkey='treebark_birch', barktex='smooth', bark_tint='#8d8a84', title='Bukva',
               variants=[('a', 13, 1.0), ('b', 43, .7)]),
    'poplar': S(id='poplar', H=26, r0=.34, crown_r=2.6, crown_base=3.0, shape='column', nlimbs=26, trunk_frac=.72,
                angle=[24, 30, 35, 40], leaf='#5c8c33', sprig='ovate', lw=(88, 66), nleaf=8, card=0.70, leaf_dens=3.6,
                blob='column', lod_col='#4b7a2c', bark_tint='#80796c', title='Topola',
                variants=[('a', 9, 1.0), ('b', 33, .75)]),
    'willow': S(id='willow', H=14, r0=.42, crown_r=6.2, crown_base=2.2, shape='wide', nlimbs=10, trunk_frac=.46,
                angle=[48, 40, 35, 30], tropism=[0, 0, -.18, -.35], wobble=[.1, .15, .12, .1],
                dens=[0, .9, 1.7, 0], len_ratio=[0, .7, .85, .7],
                leaf='#7f9f48', sprig='lance', lw=(120, 24), nleaf=16, card=1.08, aspect=.75, hang=.55, leaf_dens=3.4,
                spread=.55, lod_col='#6f8e3f', bark_tint='#7a7266', title='Vrba',
                variants=[('a', 17, 1.0), ('b', 39, .72)]),
    'walnut': S(id='walnut', H=12, r0=.34, crown_r=5.6, crown_base=2.4, shape='wide', nlimbs=9, trunk_frac=.45,
                angle=[58, 52, 48, 44], leaf='#4a7d2a', sprig='lance', lw=(125, 56), nleaf=5, card=1.16, leaf_dens=2.6,
                lod_col='#41712b', bark_tint='#8a8174', title='Orah',
                variants=[('a', 21, 1.0), ('b', 57, .7)]),
    'plum': S(id='plum', H=5, r0=.12, crown_r=2.3, crown_base=.9, shape='round', nlimbs=9, trunk_frac=.5,
              leaf='#4a7a37', sprig='ovate', lw=(82, 48), nleaf=8, card=0.53, leaf_dens=6.0, fruit='#5a2f56', fruit_n=3,
              lod_col='#456f31', bark_tint='#6d6358', title='Šljiva', seg=[.3, .3, .25, .22],
              variants=[('a', 15, 1.0), ('b', 45, .8)]),
    'apple': S(id='apple', H=5.5, r0=.14, crown_r=2.8, crown_base=1.1, shape='wide', nlimbs=10, trunk_frac=.45,
               leaf='#58893a', sprig='ovate', lw=(88, 54), nleaf=8, card=0.56, leaf_dens=4.0, fruit='#b7503a', fruit_n=3,
               lod_col='#4e7d32', bark_tint='#756b5f', title='Jabuka', seg=[.3, .3, .25, .22],
               variants=[('a', 25, 1.0), ('b', 61, .8)]),
    'plane': S(id='plane', H=15, r0=.27, crown_r=3.5, crown_base=3.1, shape='ovoid', nlimbs=9, trunk_frac=.45, leaders=3,
               angle=[28, 34, 40, 40], tropism=[0, .05, .05, 0], wobble=[.07, .22, .26, .3], rad_ratio=[.62, .55, .6, .7],
               leaf='#3f6e29', sprig='ovate', lw=(135, 140), nleaf=6, lobes=C.make_lobed(5, .7, .6, .3), card=1.3,
               leaf_dens=6.0, vertical_cards=True, lod_col='#3a6626', barkkey='treebark_plane', barktex='plane',
               bark_tint='#ffffff', title='Platana', vol=11.0,
               variants=[('a', 12, 1.0), ('b', 36, .88), ('c', 58, 1.07)]),
    'parkplane': S(id='parkplane', H=15, r0=.27, crown_r=5.4, crown_base=3.7, shape='round', nlimbs=7, trunk_frac=.5, leaders=3,
               angle=[50, 46, 44, 40], wobble=[.07, .2, .24, .28], rad_ratio=[.62, .55, .6, .7], leaf='#4d7b2e',
               sprig='ovate', lw=(135, 140), nleaf=6, lobes=C.make_lobed(5, .7, .6, .3), card=1.35, leaf_dens=6.0,
               vertical_cards=True, lod_col='#4a7a2c', barkkey='treebark_plane', barktex='plane', bark_tint='#ffffff',
               title='Platana (park)', vol=4.0, variants=[('a', 12, 1.0)]),
    'spruce': S(id='spruce', H=16, r0=.26, crown_r=2.9, crown_base=1.2, shape='conical', nlimbs=46, excurrent=True,
                trunk_frac=1.0, angle=[84, 70, 60, 50], tropism=[0, -.04, -.1, -.1], wobble=[.03, .12, .14, .18],
                dens=[0, 1.7, 2.4, 0], len_ratio=[0, .5, .45, .4], rad_ratio=[.3, .5, .55, .6],
                leaf='#244d2c', sprig='needle_fan', lw=(0, 0), nleaf=0, card=1.45, aspect=.85, leaf_dens=9.0, vol=15.0, leaf_from=2,
                leaf_start=.1, hang=.28, blob='cone', lod_col='#223f28', barkkey='treebark_pine', barktex='pine',
                bark_tint='#5a4a40', title='Smreka', stem='#3a3a22',
                variants=[('a', 4, 1.0), ('b', 27, .82), ('c', 51, 1.1)]),
    'pine': S(id='pine', H=20, r0=.3, crown_r=3.8, crown_base=9.0, shape='umbrella', nlimbs=11, trunk_frac=.78,
              angle=[58, 50, 45, 40], tropism=[0, .02, .02, .0], wobble=[.07, .25, .3, .3],
              dens=[0, 1.1, 1.5, 0], leaf='#3d6234', sprig='needle_pine', lw=(0, 0), nleaf=0, card=1.22, aspect=.9,
              leaf_dens=3.0, leaders=1, blob='umbrella', lod_col='#34552d', barkkey='treebark_pine', barktex='pine',
              bark_tint='#8a6a52', title='Bor', stem='#4a3a22',
              variants=[('a', 8, 1.0), ('b', 35, .7)]),
}

# City trees measure 5 to 15 m (map data), so the nominal assets are sized for that and keep
# leaf clusters about a metre across at any instance scale.
KSCALE = dict(linden=.67, maple=.72, birch=.72, oak=.68, beech=.65, poplar=.6, willow=.8, walnut=.78, pine=.7)
for _k, _f in KSCALE.items():
    _s = SPECIES[_k]
    for _n in ('H', 'r0', 'crown_r', 'crown_base'):
        _s[_n] *= _f
    _s['card'] *= 1.2
    _s['vol'] = 1.7 / _f ** 1.5
SPECIES['poplar']['vol'] *= 2.2
SPECIES['willow']['vol'] *= 1.3

want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(SPECIES)
for key in want:
    sp = species_finish(SPECIES[key])
    leaf_img = None
    for suf, seed, scale in sp['variants']:
        K.reset()
        arr = atlas(sp, seed)
        bark = bark_texture(sp['barktex'], 128, seed)
        bimg = make_image('bark_' + key, bark, jpeg=True)
        limg = make_image('leaf_' + key, arr)
        name = 'tree_%s_%s' % (key, suf)
        C.build_tree(name, sp, seed, scale, bimg, limg, sp['barkkey'],
                     '%s (%s)' % (sp['title'], suf))
