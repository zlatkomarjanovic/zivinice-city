"""Nave pew for Crkva sv. Ivana Krstitelja, Zivinice.
One 5.86 m bench: three solid end standards with a swept top line, a sprung
seat board, a raked backrest with a rounded top rail, a hymnal ledge on the back,
a footrail and a kneeler with a cushion at the rear for the next row.
Proportions follow the dedication photographs of the nave (estimated, not
measured). The occupant faces -Y, the backrest is on +Y, origin on the floor
at the centre of the seat. Material names beginning church_oak are replaced by
the church grain shader in the game."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K

K.reset()
OAK, CUSHION = 'church_oak|#b98652', 'church_cushion|#6a2230'
L = 5.856
parts = []


def fin(o, bevel=.008, seg=2):
    return parts.append(K.finish(o, bevel=bevel, segments=seg)) or o


# End standards: solid panels with a swept top line, front toe notch kept shallow.
top = [(.31, .965), (.27, 1.0), (.2, 1.012), (.12, .995), (.03, .94), (-.07, .86), (-.16, .76), (-.235, .70)]
profile = [(-.235, .035), (-.2, .0), (.27, .0), (.31, .035)] + top + [(-.235, .70)]
for x in (-2.842, 0, 2.842):
    w = .075 if x else .09
    fin(K.extrude_profile('standard', profile, w, OAK, axis='X'), .007, 2).location.x = x
    # Raised panel moulding on the outer face of the end standards.
    if abs(x) > 1:
        s = 1 if x > 0 else -1
        fin(K.box('moulding', (.012, .36, .44), (x + s * (w / 2 + .004), .06, .4), OAK), .004, 1)
        fin(K.box('capping', (.095, .09, .035), (x, .27, 1.0), OAK), .012, 3)

# Seat board, slightly dished, on a deep apron.
fin(K.box('seat', (5.7, .42, .05), (0, -.015, .445), OAK, rotation=(math.radians(-2.5), 0, 0)), .012, 3)
fin(K.box('apron', (5.7, .03, .13), (0, .215, .36), OAK), .006, 2)
fin(K.box('apron_front', (5.7, .03, .06), (0, -.205, .395), OAK), .006, 2)
# Backrest: two rails and a solid panel raked back by about eight degrees.
rake = math.radians(8)
fin(K.box('back_panel', (5.7, .03, .36), (0, .215, .70), OAK, rotation=(rake, 0, 0)), .007, 2)
fin(K.box('rail_low', (5.76, .06, .075), (0, .213, .5), OAK, rotation=(rake, 0, 0)), .012, 3)
fin(K.box('rail_top', (5.78, .105, .065), (0, .245, .93), OAK, rotation=(rake, 0, 0)), .025, 4)
# Hymnal ledge behind the backrest, facing the next row.
fin(K.box('ledge', (5.6, .13, .022), (0, .31, .70), OAK), .006, 2)
fin(K.box('ledge_lip', (5.6, .02, .045), (0, .372, .715), OAK), .006, 2)
# Footrail and kneeler.
fin(K.box('footrail', (5.7, .055, .05), (0, -.2, .09), OAK), .01, 2)
fin(K.box('kneeler', (5.68, .17, .055), (0, .40, .13), OAK, rotation=(math.radians(-12), 0, 0)), .01, 2)
fin(K.box('cushion', (5.5, .14, .035), (0, .405, .17), CUSHION, rotation=(math.radians(-12), 0, 0)), .014, 3)
# Kneeler brackets between the standards.
for x in (-1.42, 1.42):
    fin(K.box('bracket', (.05, .22, .09), (x, .36, .075), OAK), .008, 2)

for p in parts:
    K.uv_metric(p)
full = K.join(parts, 'pew')
K.lods([[full]])
K.export('church_pew', title='Klupa · sv. Ivan', group='Crkva', status='estimated')
