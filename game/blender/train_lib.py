"""Builder for the train kit. X runs along the track (front +X), Y to the left, Z up from the rail head.
Every part is built in place and gets its picture coordinates from its own position (train_paint.py)."""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import zvkit as K
PICS = os.path.normpath(os.path.join(K.HERE, '..', '.venv', 'scratch', 'train'))
PI = math.pi


def material(name, picture=None, colour='#777777', rough=.6, metal=0., alpha=None, glow=0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = K.mat(name, colour, rough, metal)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = nodes['Principled BSDF']
    if picture:
        t = nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(PICS, picture), check_existing=True)
        links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha == 'mask':
            r = nodes.new('ShaderNodeMath')
            r.operation = 'GREATER_THAN'
            r.inputs[1].default_value = .5
            links.new(t.outputs['Alpha'], r.inputs[0])
            links.new(r.outputs[0], b.inputs['Alpha'])
    if isinstance(alpha, float):
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    if glow:
        b.inputs['Emission Color'].default_value = (*K.hex_rgb(colour), 1)
        b.inputs['Emission Strength'].default_value = glow
    return m


class Body:
    """fields: name -> (material, project) with project(point, normal, box) -> (u, v)."""

    def __init__(self, detail, fields):
        self.d, self.fields, self.parts = detail, fields, []

    def take(self, o, field, bevel=0, seg=1, sharp=40, weighted=True):
        K.finish(o, bevel=bevel if self.d == 2 else 0, segments=seg, sharp=sharp, weighted=weighted and self.d > 0)
        mat, project = self.fields[field]
        o.data.materials.clear()
        o.data.materials.append(mat() if callable(mat) else mat)
        if project:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            uv = bm.loops.layers.uv.verify()
            c = [v.co for v in bm.verts]
            box = [min(p[i] for p in c) for i in range(3)] + [max(p[i] for p in c) for i in range(3)]
            for f in bm.faces:
                for l in f.loops:
                    l[uv].uv = project(l.vert.co, f.normal, box)
            bm.to_mesh(o.data)
            bm.free()
        self.parts.append(o)
        return o

    def box(self, field, x0, y0, z0, x1, y1, z1, bevel=0., rot=None, seg=1):
        o = K.box('b', (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), None, rot or (0, 0, 0))
        return self.take(o, field, bevel, seg)

    def rod(self, field, a, b, r, seg=8, r2=None, bevel=0.):
        """Round bar from a to b. r2: radius at b."""
        a, b = Vector(a), Vector(b)
        o = K.cylinder('c', r, (b - a).length, (0, 0, 0), None, segments=seg if self.d == 2 else max(5, seg * 2 // 3) if self.d else max(4, seg // 3), radius_top=r2)
        o.matrix_basis = Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        return self.take(o, field, bevel)

    def tube(self, field, pts, r, seg=6):
        """Bent bar through points, corners rounded by two extra points."""
        p = [Vector(q) for q in pts]
        if self.d == 2:
            q = [p[0]]
            for i in range(1, len(p) - 1):
                k = min(.07, (p[i] - p[i - 1]).length * .4, (p[i + 1] - p[i]).length * .4)
                a, c = p[i] + (p[i - 1] - p[i]).normalized() * k, p[i] + (p[i + 1] - p[i]).normalized() * k
                q += [a, (a + c + p[i] * 2) / 4, c]
            p = q + [p[-1]]
        else:
            seg = 4
        verts, faces, side = [], [], None
        for i, c in enumerate(p):
            t = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized()
            if side is None:
                side = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))).normalized()
            side = (side - t * side.dot(t)).normalized()
            up = t.cross(side)
            verts += [c + (side * math.cos(2 * PI * j / seg) + up * math.sin(2 * PI * j / seg)) * r for j in range(seg)]
        for i in range(len(p) - 1):
            faces += [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for j in range(seg)]
        faces += [tuple(range(seg - 1, -1, -1)), tuple(range(len(verts) - seg, len(verts)))]
        return self.take(self.out(K.mesh('t', verts, faces)), field)

    def out(self, o):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        return o

    def turn(self, field, at, axis, profile, seg=20, caps=True):
        """Turned part. profile: (radius, way along the axis). axis: unit vector."""
        seg = seg if self.d == 2 else max(8, seg // 2) if self.d else 8
        n, faces = len(profile), []
        verts = [(r * math.cos(2 * PI * j / seg), r * math.sin(2 * PI * j / seg), z) for r, z in profile for j in range(seg)]
        for i in range(n - 1):
            faces += [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for j in range(seg)]
        if caps:
            faces += [tuple(range(seg - 1, -1, -1)), tuple(range((n - 1) * seg, n * seg))]
        o = self.out(K.mesh('t', verts, faces))
        o.matrix_basis = Matrix.Translation(at) @ Vector(axis).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        return self.take(o, field, sharp=32)

    def prof(self, field, pts, axis, centre, length, bevel=0., seg=1):
        """Closed outline drawn out along an axis (zvkit.extrude_profile), centred on centre."""
        o = K.extrude_profile('p', pts, length, None, axis)
        o.location = {'X': (centre, 0, 0), 'Y': (0, centre, 0), 'Z': (0, 0, centre)}[axis]
        return self.take(o, field, bevel, seg)

    def loft(self, field, rings, bevel=0.):
        n = len(rings[0])
        verts = [p for r in rings for p in r]
        faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]
        faces += [tuple(range(n)), tuple(range(len(verts) - n, len(verts)))]
        return self.take(self.out(K.mesh('l', verts, faces)), field, bevel)

    def plate(self, field, centre, normal, w, h, uv):
        """Flat picture. uv: (left, top, right, bottom) in 0..1 of the picture, top first."""
        n = Vector(normal).normalized()
        r = Vector((0, 0, 1)).cross(n).normalized()
        u = n.cross(r)
        c = Vector(centre)
        o = K.mesh('d', [c - r * w / 2 - u * h / 2, c + r * w / 2 - u * h / 2, c + r * w / 2 + u * h / 2, c - r * w / 2 + u * h / 2], [(0, 1, 2, 3)])
        mat = self.fields[field][0]
        o.data.materials.append(mat() if callable(mat) else mat)
        l = o.data.uv_layers.new(name='UVMap')
        for i, q in enumerate(((uv[0], 1 - uv[3]), (uv[2], 1 - uv[3]), (uv[2], 1 - uv[1]), (uv[0], 1 - uv[1]))):
            l.data[i].uv = q
        for f in o.data.polygons:
            f.use_smooth = True
        self.parts.append(o)

    def done(self, name):
        for o in self.parts:
            while len(o.data.uv_layers) > 1:
                o.data.uv_layers.remove(o.data.uv_layers[-1])
            if not o.data.uv_layers:
                o.data.uv_layers.new(name='UVMap')
            o.data.uv_layers[0].name = 'UVMap'
        return K.join(self.parts, name)

    # ---- running gear shared by the engine and the waggons
    def wheels(self, x, r, seg, tyre, disc):
        for s in (-1, 1):
            y = s * .675
            # Flange inside, tread, chamfer, then the dished disc with its hub.
            self.turn(tyre, (x, y, r), (0, s, 0), [(r + .03, 0), (r + .03, .022), (r, .042), (r - .004, .128), (r - .012, .137)], seg, False)
            self.turn(disc, (x, y, r), (0, s, 0), [(r + .03, 0), (.01, 0)], seg, False)
            if not self.d:
                self.turn(disc, (x, y, r), (0, s, 0), [(r - .012, .137), (.01, .137)], seg, False)
            else:
                self.turn(disc, (x, y, r), (0, s, 0), [(r - .012, .137), (r * .87, .137), (r * .86, .10), (r * .8, .105), (r * .5, .06), (r * .32, .07), (r * .27, .15), (.01, .152)], seg, False)
        self.rod(disc, (x, -.7, r), (x, .7, r), .085, 10)

    def buffers(self, face, end, k, field, grease, z=1.06):
        for y in (-.875, .875):
            if self.d:
                self.box(field, k * face, y - .19, z - .19, k * (face + .03), y + .19, z + .19, .006)
            l = end - face
            self.turn(grease, (k * face, y, z), (k, 0, 0), [(.155, .02), (.155, l * .52), (.135, l * .56), (.1, l * .57), (.1, l - .06), (.2, l - .05), (.24, l - .035), (.235, l - .022), (.13, l - .006), (.01, l)], 22)

    def coupling(self, face, k, field, z=1.04):
        """Draw hook with its screw coupling hanging down."""
        if not self.d:
            return self.box(field, k * face, -.05, z - .1, k * (face + .3), .05, z + .06)
        self.box(field, k * face, -.17, z - .16, k * (face + .035), .17, z + .16, .008)
        self.prof(field, [(k * a, z + b) for a, b in ((face, -.045), (face + .2, -.05), (face + .29, -.02), (face + .33, .05), (face + .3, .13), (face + .25, .14), (face + .255, .07), (face + .21, .035), (face, .045))], 'Y', 0, .055, .006)
        x = face + .24
        for y in (-.05, .05):
            self.rod(field, (k * x, y, z), (k * (x + .015), y, z - .25), .016, 8)
            self.rod(field, (k * (x + .015), y, z - .38), (k * (x + .01), y * .9, z - .6), .015, 8)
        self.rod(field, (k * (x + .015), 0, z - .24), (k * (x + .015), 0, z - .4), .022, 10)
        for q in (.25, .39):
            self.box(field, k * (x - .02), -.085, z - q - .025, k * (x + .05), .085, z - q + .025, .006)
        self.rod(field, (k * (x + .01), -.05, z - .61), (k * (x + .01), .05, z - .61), .018, 8)
        self.rod(field, (k * (x + .06), 0, z - .32), (k * (x + .06), .16, z - .36), .01, 6)
