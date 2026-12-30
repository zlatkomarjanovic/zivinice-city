"""Helpers shared by the fuel_, retail_ and industry_ scripts (m18 workstream)."""
import bpy, bmesh, math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from mathutils import Vector


def tube(name, pts, radius, material, res=6, steps=10):
    """Smooth hose swept along points (x, y, z)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = max(1, res // 3)
    cu.resolution_u = steps
    sp = cu.splines.new('NURBS')
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    o.data.materials.append(K.mat(material) if isinstance(material, str) else material)
    return o


def tri_budget(objs):
    return K.triangles(objs)


def defaults(primary='#1f4e8c', accent='#e8b923', body='#e9ebe7'):
    """Neutral preview colours for the brand slots. The game recolours them per station."""
    K.mat('brand_primary', primary, .45, .1)
    K.mat('brand_accent', accent, .45, .1)
    K.mat('brand_body', body, .45, .1)
