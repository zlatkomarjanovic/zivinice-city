"""Helpers shared by the centre workstream kit scripts (shop_, cafe_, centre_).

Parts are collected per (material, bevel), joined, bevelled once and given
metric UVs, which keeps headless export fast. Metres, origin on the ground at
the placement point, front facing -Y (outside). A facade module sits with its
outer wall plane at y = 0 and the shop interior running towards +Y.
"""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
import bpy, bmesh
from mathutils import Vector

PI = math.pi


class Parts:
    def __init__(self):
        self.groups = {}

    def _add(self, obj, material, bevel):
        self.groups.setdefault(material, []).append((obj, bevel))
        return obj

    def box(self, material, size, loc, bevel=.006, rot=(0, 0, 0)):
        o = K.box('b', size, loc, material, rot)
        return self._add(o, material, bevel)

    def cyl(self, material, r, depth, loc, axis='z', bevel=.003, seg=16, r2=None):
        rot = {'z': (0, 0, 0), 'x': (0, PI / 2, 0), 'y': (PI / 2, 0, 0)}[axis]
        o = K.cylinder('c', r, depth, loc, material, segments=seg, rotation=rot, radius_top=r2)
        return self._add(o, material, bevel)

    def rod(self, material, a, b, r, seg=10, bevel=0):
        """Cylinder between two points."""
        a, b = Vector(a), Vector(b)
        d = b - a
        o = K.cylinder('r', r, d.length, tuple((a + b) / 2), material, segments=seg)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
        return self._add(o, material, bevel)

    def mesh(self, material, verts, faces, bevel=0):
        return self._add(K.mesh('m', verts, faces, material), material, bevel)

    def profile(self, material, profile, length, loc, axis='X', bevel=.004):
        o = K.extrude_profile('p', profile, length, material, axis=axis)
        o.location = loc
        return self._add(o, material, bevel)

    def frame(self, material, w, h, t, depth, loc, bevel=.004):
        """Rectangular frame in the XZ plane centred on loc: t = bar width, depth along Y."""
        x, y, z = loc
        self.box(material, (w, depth, t), (x, y, z + h / 2 - t / 2), bevel)
        self.box(material, (w, depth, t), (x, y, z - h / 2 + t / 2), bevel)
        self.box(material, (t, depth, h - 2 * t), (x - w / 2 + t / 2, y, z), bevel)
        self.box(material, (t, depth, h - 2 * t), (x + w / 2 - t / 2, y, z), bevel)

    def build(self, name, uv=1.):
        """One object per material (fewer draw calls). The bevel is the smallest
        non-zero width requested for that material."""
        outs = []
        for material, items in self.groups.items():
            objs = [o for o, _ in items]
            widths = [b for _, b in items if b]
            bevel = min(widths) if widths and len(widths) * 2 > len(items) else 0
            j = K.join(objs, name + '.' + (material if isinstance(material, str) else material.name))
            K.finish(j, bevel=bevel, segments=2) if bevel else K.finish(j, bevel=0)
            K.uv_metric(j, uv)
            outs.append(j)
        self.groups = {}
        return outs


def fresh():
    K.reset()
    clear_glass()
    return Parts()


def export(name, parts, title, group, status='estimated', lod_ratio=None):
    objs = parts.build(name)
    if lod_ratio:
        low = [K.decimated(o, lod_ratio) for o in objs]
        K.lods([objs, low])
    K.export(name, title=title, group=group, status=status)
    return objs


def uv_tile(obj, scale=1.):
    K.uv_metric(obj, scale)


def glow(name, hex_color, strength=3.0):
    """Self-lit material (shop windows, signs). Kept as authored by the game loader."""
    m = K.mat(name, hex_color, .5)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (*K.hex_rgb(hex_color), 1)
    b.inputs['Emission Strength'].default_value = strength
    return name


def clear_glass(tint='#cfe0e6', alpha=.2):
    """Transparent glazing that keeps interiors readable. Name is not a game PBR key,
    so the game keeps this material as authored (alpha blended)."""
    name = 'glass_shop'
    m = K.mat(name, tint, .05, 0., alpha)
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        pass
    m.blend_method = 'BLEND'
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Alpha'].default_value = alpha
    try:
        b.inputs['Specular IOR Level'].default_value = .8
    except Exception:
        pass
    return name


def lit(tint, strength=.55):
    """Interior surface that carries its own soft light, so a shop reads as lit
    through the glass even at midday when the room itself would be in shadow."""
    name = 'lit_' + tint.lstrip('#')
    m = K.mat(name, tint, .8)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (*K.hex_rgb(tint), 1)
    b.inputs['Emission Strength'].default_value = strength
    return name


LITBASE = ('plaster_white', 'plaster_painted', 'tile_porcelain', 'wood_planks', 'wood_natural', 'wood_painted',
           'plastic', 'metal_painted', 'fabric_awning', 'leather', 'concrete')


def make_interior_lit():
    orig = Parts._add

    def _add(self, obj, material, bevel):
        if isinstance(material, str) and material.split('|')[0] in LITBASE:
            tint = material.split('|')[1] if '|' in material else '#bdb8ac'
            material = lit(tint)
            obj.data.materials.clear()
            obj.data.materials.append(K.mat(material))
        return orig(self, obj, material, bevel)
    Parts._add = _add
