"""Autobuska stanica Živinice: concrete station office with cobalt glazed
ticket hall, corrugated canopy and sign, plus the separate platform canopy.
Massing from landmarks.py (OSM-derived), details from
../Reference/Architecture/stan0.jpg (weathered white sign board with green
lettering, round concrete column, cobalt steel-framed glazing, destination
board). Dimensions estimated. Origin game x -66, z 186, frame .856 + pi so the
front (street side) faces local +v. Estimated."""
import os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from landmark_lib import *

K.reset()
F = frame(.856 + pi)
M.update(office='plaster_white|#cfcdc3', bluefr='metal_painted|#1e57a8', roofc='metal_corrugated|#1f6aa8', post='metal_painted|#2e3033',
         board='paint|#e9e7df', bench='wood_planks')
PAL.update(sign='#eceae1', green='#12806a', blue='#1e57a8', white='#ffffff')
Z0 = -.9

# office body with a recessed blue ticket hall front
ops = [(-12 + 3 * i, 2.3, .55, 2.75) for i in range(9) if i not in (4,)]
ops.append((0, 2.6, .0, 3.3))
facade_row(F, 'office', -15.5, 15.5, 3.9, 7.8, Z0, 4.0, ops, recess=.35, glass='glassl', fr='bluefr', sill=False)
fbox(F, 'office', 0, 0, 4.0, 31.2, 7.9, .3, 0, .01)
# steel grille bars across each window (real bars, not texture)
for uc in [-12 + 3 * i for i in range(9) if i != 4]:
    for k in range(-5, 6):
        fbox(F, 'bluefr', uc + k * .21, 3.58, .55, .025, .03, 2.75, 0, 0)
    fbox(F, 'bluefr', uc, 3.58, 1.6, 2.3, .03, .03, 0, 0)
# door in the centre with handles
fbox(F, 'bluefr', 0, 3.56, .0, 2.7, .06, .06, 0, .003)
fbox(F, 'steel', -.3, 3.6, 1.0, .04, .05, .9, 0, .002)
fbox(F, 'steel', .3, 3.6, 1.0, .04, .05, .9, 0, .002)
# round concrete columns carrying the canopy
for i in range(13):
    x, y = F(-14.4 + i * 2.4, 4.25)
    lathe('office', x, y, [(Z0, .27), (.1, .27), (.18, .22), (4.9, .22), (5.0, .3), (5.35, .3)], 14, .01)
# canopy: corrugated sheet on rafters with a deep gutter
fbox(F, 'roofc', 0, 1.15, 5.45, 32.0, 11.5, .12, 0, .004)
for i in range(14):
    fbox(F, 'post', -15.2 + i * 2.35, 1.15, 5.2, .16, 11.2, .24, 0, .003)
for i in range(120):
    fbox(F, 'roofc', -15.8 + i * .27, 1.15, 5.57, .1, 11.7, .06, 0, 0)
fbox(F, 'metalg', 0, 6.95, 5.35, 32.0, .14, .2, 0, .004)
# sign: weathered white board, green lettering as on the photograph
board(F, 'AUTOBUSNA STANICA\nŽIVINICE', 0, 4.55, 2.55, 14.0, 2.5, 'sign', 'green', 0, .1, 'post')
board(F, 'POLASCI / ODLASCI', -11.8, 4.45, 2.9, 4.4, 1.2, 'blue', 'white', 0, .06, 'post')
# bays: platform canopy with posts and benches
fbox(F, 'roofc', 0, 16, 4.75, 38, 6.7, .16, 0, .006)
fbox(F, 'post', 0, 16, 4.6, 38.2, 6.9, .14, 0, .004)
for j in range(6):
    u = -21.5 + 7 * j
    fbox(F, 'post', u, 16, Z0, .22, .25, 4.9 - Z0 - .1, 0, .006)
    fbox(F, 'bench', u, 15.0, .46, 3, .55, .06, 0, .004)
    for k in (-1, 1):
        fbox(F, 'post', u + k, 15.0, .1, .06, .45, .4, 0, .003)
    fbox(F, 'bench', u, 14.8, .55, 3, .06, .5, 0, .004)
fbox(F, 'stone', 0, 16, Z0, 38, 7.0, .95, 0, .006)
emit('landmark_autobuska_stanica', 'Autobuska stanica Živinice', (.25, .05))
