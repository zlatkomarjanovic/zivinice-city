"""Small builder on top of zvkit for the residential component kit (house_, fence_, gate_, yard_).

Conventions used by every asset here (see zvkit.py):
- Blender X along the wall, Y points into the wall (+Y inward), Z up. The outer plane of the facade is
  y = 0, the front of an asset faces -Y (becomes +Z in the game after the glTF export).
- Wall mounted parts have their origin at the centre of the bottom edge of the opening on the outer plane.
- Ground standing parts (fence, yard) have their origin on the ground.
"""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K

PVC = 'pvc_white'
GLASS = 'house_glass'          # replaced by an opaque reflective glazing in the game
INTERIOR = 'house_interior'    # dim room behind the glass, tinted per window in the game
PAINT = 'metal_painted'
GALV = 'metal_galvanized'
CONC = 'plaster_white'


class B:
    """Collects finished parts and joins them into one object."""

    def __init__(self, detail=2):
        self.parts = []
        self.detail = detail

    def box(self, size, loc, mat, bevel=.004, seg=1, rot=(0, 0, 0)):
        m = min(size) * .38
        bv = min(bevel, m) if bevel else 0
        o = K.box('b', size, loc, mat, rot)
        self.parts.append(K.finish(o, bevel=bv, segments=seg))
        return o

    def cyl(self, r, depth, loc, mat, rot=(0, 0, 0), seg=12, r2=None, bevel=0):
        o = K.cylinder('c', r, depth, loc, mat, segments=seg, rotation=rot, radius_top=r2)
        self.parts.append(K.finish(o, bevel=bevel, segments=1))
        return o

    def prof(self, pts, length, mat, axis='X', loc=(0, 0, 0), bevel=0):
        o = K.extrude_profile('p', pts, length, mat, axis)
        o.location = loc
        self.parts.append(K.finish(o, bevel=bevel, segments=1))
        return o

    def poly(self, verts, faces, mat, bevel=0):
        o = K.mesh('m', verts, faces, mat)
        self.parts.append(K.finish(o, bevel=bevel, segments=1))
        return o

    def done(self, name):
        for p in self.parts:
            K.uv_metric(p)
        return K.join(self.parts, name)


def export_lods(name, build, title, group, status='procedural', levels=(2, 0)):
    """build(detail) -> B. Writes LOD0 (full) and LOD1 (reduced). Names after -- on the command line pick single parts."""
    only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if only and name not in only:
        return
    K.reset()
    objs = []
    for i, d in enumerate(levels):
        b = build(d)
        objs.append([b.done('%s.lod%d' % (name, i))])
    K.lods(objs)
    K.export(name, title=title, group=group, status=status)
