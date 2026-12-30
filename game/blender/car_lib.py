"""Shared geometry helpers for the car_ kit (vehicles workstream).

Cars face +Y in Blender (they leave the glTF with the front at -Z, the game's
driving direction). X is to the right of the car, Z is up, origin on the ground
at the centre of the wheelbase. Every body is built from lofted cross sections
so panels have real curvature, then wrapped detail parts are projected onto the
shell with ray casts. Dimensions are independent estimates, never OEM data.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K

sin, cos, pi, sqrt = math.sin, math.cos, math.pi, math.sqrt


def clamp(v, a=0., b=1.):
    return a if v < a else b if v > b else v


def mix(a, b, t):
    return a + (b - a) * t


def smooth(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def pchip(keys):
    """Monotone cubic interpolation through [(x, y)] sorted by x."""
    xs = [k[0] for k in keys]
    ys = [k[1] for k in keys]
    n = len(xs)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [0.] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        m[i] = 0. if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0]
        if x >= xs[-1]:
            return ys[-1]
        i = 0
        while xs[i + 1] < x:
            i += 1
        h = xs[i + 1] - xs[i]
        t = (x - xs[i]) / h
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] +
                (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1])
    return f


def build(name, verts, faces, fmat=None, mats=()):
    """Mesh object from vertices and faces with per-face material index."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for m in mats:
        me.materials.append(m if not isinstance(m, str) else K.mat(m))
    if fmat is not None:
        for p, i in zip(me.polygons, fmat):
            p.material_index = i
    return o


def grid(rows, flip=False, close_u=False, close_v=False):
    """Vertices and quad faces for a lattice of points rows[i][j].
    close_u wraps along j, close_v wraps along i."""
    n = len(rows[0])
    m = len(rows)
    verts = [p for r in rows for p in r]
    faces = []
    for i in range(m - 1 + (1 if close_v else 0)):
        i2 = (i + 1) % m
        for j in range(n - 1 + (1 if close_u else 0)):
            j2 = (j + 1) % n
            f = (i * n + j, i * n + j2, i2 * n + j2, i2 * n + j)
            faces.append(f[::-1] if flip else f)
    return verts, faces


def lathe(name, profile, segs, mat, start=0., sweep=2 * pi, flip=False):
    """Revolve [(x, r)] around the X axis. Returns object with one material."""
    rows = []
    for k in range(segs + 1 if sweep < 2 * pi - 1e-6 else segs):
        a = start + sweep * k / segs
        rows.append([(x, r * cos(a), r * sin(a)) for x, r in profile])
    v, f = grid(rows, flip=flip, close_v=sweep >= 2 * pi - 1e-6)
    return build(name, v, f, None, [mat])


def shade(obj, sharp=38, weighted=True, recalc=True):
    """Smooth shading with hard edges above the angle, weighted normals."""
    K.apply_transform(obj)
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(sharp)
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > lim)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    if weighted:
        K.modifier(obj, 'WEIGHTED_NORMAL', keep_sharp=True, weight=50)
    return obj


def weld(obj, dist=1e-4):
    K.apply_transform(obj)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def mirror_x(obj, name=None):
    """Copy mirrored across X (normals fixed)."""
    o = K.duplicate(obj, name or obj.name + '.m')
    K.apply_transform(o)
    for v in o.data.vertices:
        v.co.x = -v.co.x
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def tri_count(objs):
    return K.triangles(objs)


def bevelled_box(name, size, loc, mat, bevel=.004, rot=(0, 0, 0)):
    return K.finish(K.box(name, size, loc, mat, rot), bevel=bevel, segments=1)


class Skin:
    """Ray-cast access to a body shell so decals and lamps follow its curvature."""

    def __init__(self, obj):
        K.apply_transform(obj)
        dg = bpy.context.evaluated_depsgraph_get()
        self.bvh = BVHTree.FromObject(obj, dg)

    def hit(self, p, d, far=6.):
        r = self.bvh.ray_cast(Vector(p), Vector(d).normalized(), far)
        return (r[0], r[1]) if r[0] is not None else (None, None)

    def front(self, x, z, off=0., y0=6.):
        loc, n = self.hit((x, y0, z), (0, -1, 0), 12)
        return None if loc is None else (loc + n * off)

    def rear(self, x, z, off=0., y0=-6.):
        loc, n = self.hit((x, y0, z), (0, 1, 0), 12)
        return None if loc is None else (loc + n * off)

    def side(self, y, z, off=0., sign=1, x0=4.):
        loc, n = self.hit((sign * x0, y, z), (-sign, 0, 0), 8)
        return None if loc is None else (loc + n * off)

    def top(self, x, y, off=0., z0=4.):
        loc, n = self.hit((x, y, z0), (0, 0, -1), 8)
        return None if loc is None else (loc + n * off)


def ribbon(name, pts, width, mat, normal_up=(0, 0, 1)):
    """Thin flat strip along a polyline, width measured across the surface."""
    pts = [Vector(p) for p in pts]
    v, f = [], []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        t = (b - a).normalized()
        s = t.cross(Vector(normal_up))
        if s.length < 1e-6:
            s = Vector((1, 0, 0))
        s.normalize()
        v += [tuple(p - s * width / 2), tuple(p + s * width / 2)]
    for i in range(len(pts) - 1):
        f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return build(name, v, f, None, [mat])


def tube(name, pts, radius, mat, sides=6, closed=False):
    """Round section swept along a polyline."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    rings = []
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed else pts[max(0, i - 1)]
        b = pts[(i + 1) % n] if closed else pts[min(n - 1, i + 1)]
        t = (b - a).normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))
        u = t.cross(ref).normalized()
        w = t.cross(u).normalized()
        rings.append([tuple(p + (u * cos(2 * pi * k / sides) + w * sin(2 * pi * k / sides)) * radius) for k in range(sides)])
    v, f = grid(rings, close_u=True)
    if closed:
        # join last ring to first
        base = (n - 1) * sides
        for j in range(sides):
            f.append((base + j, base + (j + 1) % sides, (j + 1) % sides, j))
    return build(name, v, f, None, [mat])


def poly_fill(name, pts, mat, thick=0.):
    """Flat polygon fan filled (convex or star-shaped), optional extrusion."""
    n = len(pts)
    c = Vector((sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n, sum(p[2] for p in pts) / n))
    v = [tuple(c)] + [tuple(p) for p in pts]
    f = [(0, i + 1, (i + 1) % n + 1) for i in range(n)]
    return build(name, v, f, None, [mat])


def render_preview(path, objs=None, angle=(62, 0, 32), dist=7., target=(0, 0, .7), res=(1200, 700), engine='BLENDER_WORKBENCH'):
    """Quick shaded still for checking the shape while authoring."""
    sc = bpy.context.scene
    sc.render.engine = engine
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    cam = bpy.data.cameras.new('c')
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    co.rotation_euler = [math.radians(a) for a in angle]
    d = Vector((0, 0, 1)) @ co.rotation_euler.to_matrix().transposed()
    fwd = co.rotation_euler.to_matrix() @ Vector((0, 0, -1))
    co.location = Vector(target) - fwd * dist
    cam.lens = 50
    sc.camera = co
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sc.display.shading.show_cavity = False
    bpy.ops.render.render(write_still=True)


