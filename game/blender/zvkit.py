"""Shared helpers for authoring Živinice kit assets in Blender 4.5.

Run an asset script headless from Source:
    blender -b --factory-startup --python-exit-code 1 -P blender/<asset>.py

Conventions (see PRODUCTION.md):
- Metres. Blender X east, Y north, Z up. The asset origin sits on the ground
  at the point used for placement. The front of an asset faces -Y (south).
- A material's NAME selects the game material: "plaster_white" uses that PBR
  set, "plaster_white|#e8d9b0" tints it. Names unknown to the game keep the
  colour stored in the file.
- UVs are metric: one UV unit is one metre (uv_metric).
- Real edges are bevelled and shaded with weighted normals (finish).
- Optional levels of detail are parented to empties LOD0, LOD1, LOD2 (lods).
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.normpath(os.path.join(HERE, '..', '..', 'Assets', 'Kit'))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'


def hex_rgb(h):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb]


def mat(name, preview='#9a9a96', rough=.7, metal=0., alpha=1.):
    """Material slot. name is the game PBR key, optionally 'key|#rrggbb'."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    tint = name.split('|')[1] if '|' in name else preview
    b.inputs['Base Color'].default_value = (*hex_rgb(tint), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    return m


def _link(obj, material):
    bpy.context.scene.collection.objects.link(obj)
    if material is not None:
        obj.data.materials.append(material if not isinstance(material, str) else mat(material))
    return obj


def mesh(name, verts, faces, material=None):
    """Object from raw vertices and faces (lists of index tuples)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    return _link(bpy.data.objects.new(name, me), material)


def box(name, size, location=(0, 0, 0), material=None, rotation=(0, 0, 0)):
    """Box of size (x, y, z) centred on location."""
    sx, sy, sz = [s / 2 for s in size]
    v = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh(name, v, f, material)
    o.location = location
    o.rotation_euler = rotation
    return o


def cylinder(name, radius, depth, location=(0, 0, 0), material=None, segments=24, rotation=(0, 0, 0), radius_top=None):
    """Cylinder or cone frustum along Z, centred on location."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=radius,
                          radius2=radius if radius_top is None else radius_top, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = _link(bpy.data.objects.new(name, me), material)
    o.location = location
    o.rotation_euler = rotation
    return o


def extrude_profile(name, profile, length, material=None, axis='X'):
    """Extrude a closed 2D profile [(a, b)] along an axis, centred on it.
    axis 'X': profile is (y, z). axis 'Y': (x, z). axis 'Z': (x, y)."""
    n = len(profile)
    put = {'X': lambda a, b, t: (t, a, b), 'Y': lambda a, b, t: (a, t, b), 'Z': lambda a, b, t: (a, b, t)}[axis]
    v = [put(a, b, -length / 2) for a, b in profile] + [put(a, b, length / 2) for a, b in profile]
    f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh(name, v, f, material)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def apply_transform(obj):
    obj.data.transform(obj.matrix_basis)
    obj.matrix_basis = Matrix.Identity(4)


def modifier(obj, kind, **props):
    """Add and apply one modifier, e.g. modifier(o, 'SOLIDIFY', thickness=.02)."""
    m = obj.modifiers.new(kind.lower(), kind)
    for k, v in props.items():
        setattr(m, k, v)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=m.name)
    return obj


def boolean(obj, cutter, operation='DIFFERENCE', remove=True):
    modifier(obj, 'BOOLEAN', object=cutter, operation=operation, solver='EXACT')
    if remove:
        bpy.data.objects.remove(cutter, do_unlink=True)
    return obj


def finish(obj, bevel=.008, segments=2, sharp=40, weighted=True):
    """Bevel real edges, mark hard angles sharp and weight the normals so
    panels shade flat while the bevels catch light."""
    apply_transform(obj)
    if bevel:
        modifier(obj, 'BEVEL', width=bevel, segments=segments, limit_method='ANGLE', angle_limit=math.radians(sharp), harden_normals=False)
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    limit = math.radians(sharp)
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > limit)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    if weighted:
        modifier(obj, 'WEIGHTED_NORMAL', keep_sharp=True, weight=60)
    return obj


def uv_metric(obj, scale=1.):
    """Box-project UVs in object space so one UV unit equals `scale` metres."""
    apply_transform(obj)
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        u, v = [(1, 2), (0, 2), (0, 1)][a]
        for loop in f.loops:
            c = loop.vert.co
            loop[layer].uv = (c[u] / scale, c[v] / scale)
    bm.to_mesh(me)
    bm.free()
    return obj


def join(objs, name):
    objs = [o for o in objs if o is not None]
    for o in objs:
        apply_transform(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    out = bpy.context.view_layer.objects.active
    out.name = name
    return out


def duplicate(obj, name=None):
    o = obj.copy()
    o.data = obj.data.copy()
    o.name = name or obj.name + '.copy'
    bpy.context.scene.collection.objects.link(o)
    return o


def decimated(obj, ratio, name=None):
    """Reduced copy for a lower level of detail."""
    o = duplicate(obj, name or obj.name + '.lod')
    modifier(o, 'DECIMATE', ratio=ratio)
    return o


def triangles(objs):
    total = 0
    for o in objs:
        if o.type == 'MESH':
            o.data.calc_loop_triangles()
            total += len(o.data.loop_triangles)
    return total


def lods(levels):
    """levels: list of object lists, most detailed first. Creates LOD0.."""
    roots = []
    for i, objs in enumerate(levels):
        root = bpy.data.objects.new('LOD%d' % i, None)
        bpy.context.scene.collection.objects.link(root)
        for o in objs:
            o.parent = root
        roots.append(root)
    return roots


def export(name, title=None, group='Kit', status='estimated', keep_blend=False):
    """Write ../Assets/Kit/<name>.glb. status: verified, estimated or procedural."""
    os.makedirs(KIT, exist_ok=True)
    scene = bpy.context.scene
    scene['title'] = title or name
    scene['group'] = group
    scene['status'] = status
    path = os.path.join(KIT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True,
                              export_vertex_color='ACTIVE' if name.startswith('car_') else 'MATERIAL',
                              export_yup=True, export_extras=True, export_materials='EXPORT', export_normals=True,
                              export_texcoords=True, export_tangents=False, export_cameras=False, export_lights=False,
                              export_animations=False)
    if keep_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(KIT, name + '.blend'))
    meshes = [o for o in scene.objects if o.type == 'MESH']
    print('KIT %s: %d objects, %d triangles, %.1f kB' % (name, len(meshes), triangles(meshes), os.path.getsize(path) / 1024))
    return path
