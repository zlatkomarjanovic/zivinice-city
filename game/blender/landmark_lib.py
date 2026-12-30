"""Shared helpers for landmark_* kit assets (accumulating bmesh per material).
Blender axes: x east, y north (= -z of the game), z up."""
import math, os, sys, json
from math import pi, sin, cos, atan2, sqrt
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Matrix, Vector
import zvkit as K

ACC = {}
SIGNS = []
PAL = {}
M = dict(
    trim='plaster_white|#e6e0cf', cream='plaster_white|#e6e0cf', conc='plaster_white|#cfcdc3', plinth='concrete_weathered|#8d8f89',
    glass='glass_dark', glassl='glass', frame='aluminium', silver='aluminium', dark='iron_black', steel='steel',
    crown='metal_painted|#3a4242', glow='emissive_warm', tile='roof_tile_red', metalg='metal_galvanized', wood='wood_natural',
    stone='paver_grey', earth='earth', foliage='leaf_litter|#3f6a34', shrub='leaf_litter|#587c3c', gold='metal_painted|#d8a444',
    peach='plaster_painted|#e8c9a6', inner='plaster_painted|#d8cdb9', brick='brick_red', roofmetal='roof_metal_seam|#7b8187',
    sign='paint|#ffffff',
)


def frame(a):
    c, s = cos(a), sin(a)
    def f(u, v):
        return (c * u - s * v, -(s * u + c * v))
    f.a = a
    return f


def group(mat, bev=.008):
    key = (mat, bev)
    if key not in ACC:
        ACC[key] = bmesh.new()
    return ACC[key]


def box(mat, x, y, z, sx, sy, sz, rotz=0., bev=.008, lift=True):
    """Box centred (x, y) in Blender metres, base at z, size sx along its own x."""
    bm = group(mat, bev)
    m = Matrix.Translation((x, y, z + sz / 2)) @ Matrix.Rotation(rotz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)


def fbox(f, mat, u, v, z, w, d, h, rot=0., bev=.008):
    """Box in frame f: centre (u, v), base z, width w along the local u axis."""
    x, y = f(u, v)
    box(mat, x, y, z, w, d, h, -(f.a + rot), bev)


def lathe(mat, x, y, profile, n=24, bev=0, closed=True, loop=False):
    """profile: [(z, radius)] listed bottom to top along the outer surface."""
    bm = group(mat, bev)
    prof = list(profile)
    if closed and prof[0][1] > 1e-6:
        prof.insert(0, (prof[0][0], 0.))
    if closed and prof[-1][1] > 1e-6:
        prof.append((prof[-1][0], 0.))
    rings = []
    for z, r in prof:
        if r < 1e-6:
            rings.append([bm.verts.new((x, y, z))] * 1)
        else:
            rings.append([bm.verts.new((x + r * cos(2 * pi * j / n), y + r * sin(2 * pi * j / n), z)) for j in range(n)])
    if loop:
        rings.append(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            k = (j + 1) % n
            vs = []
            if len(a) == 1:
                vs = [a[0], b[j], b[k]] if len(b) > 1 else None
                vs = [a[0], b[k], b[j]]
            elif len(b) == 1:
                vs = [a[j], a[k], b[0]]
            else:
                vs = [a[j], a[k], b[k], b[j]]
            try:
                bm.faces.new(vs)
            except ValueError:
                pass


def flare(mat, x, y, z0, z1, r0, r1, n=20, bev=.006):
    lathe(mat, x, y, [(z0, r0), (z1, r1)], n, bev)


def loft(mat, sections, loop=False, cap=True, bev=.006):
    """Closed prism through sections (lists of 3D points of equal length)."""
    bm = group(mat, bev)
    vs = [[bm.verts.new(p) for p in sec] for sec in sections]
    k = len(sections[0])
    pairs = list(zip(vs, vs[1:] + ([vs[0]] if loop else [])))
    for a, b in pairs:
        for j in range(k):
            q = (j + 1) % k
            try:
                bm.faces.new([a[j], a[q], b[q], b[j]])
            except ValueError:
                pass
    if cap and not loop:
        for ring in (vs[0], vs[-1]):
            try:
                bm.faces.new(ring)
            except ValueError:
                pass


def prism(mat, pts2, z0, z1, bev=.01):
    """Vertical prism from a 2D polygon of Blender (x, y) points."""
    bm = group(mat, bev)
    lo = [bm.verts.new((x, y, z0)) for x, y in pts2]
    hi = [bm.verts.new((x, y, z1)) for x, y in pts2]
    n = len(pts2)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([lo[i], lo[j], hi[j], hi[i]])
    bm.faces.new(lo)
    bm.faces.new(hi)


def segbox(f, mat, a, b, z0, z1, t, inset=0., bev=.008):
    """Wall box along the frame segment a to b with thickness t, shifted inward
    (toward the frame origin) by inset."""
    (au, av), (bu, bv) = a, b
    mu, mv = (au + bu) / 2, (av + bv) / 2
    du, dv = bu - au, bv - av
    L = sqrt(du * du + dv * dv)
    nu, nv = -dv / L, du / L
    if nu * mu + nv * mv > 0:
        nu, nv = -nu, -nv
    cu, cv = mu + nu * (t / 2 + inset), mv + nv * (t / 2 + inset)
    x, y = f(cu, cv)
    ang = atan2(dv, du)
    box(mat, x, y, z0, L + .03, t, z1 - z0, -(f.a + ang), bev)




def emit(name, title, lod_ratios=(.25, .05), status='estimated', group_name='Znamenitosti'):
    objs = []
    for (mname, bev), bm in ACC.items():
        if not bm.verts:
            bm.free()
            continue
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(mname)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(mname, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(K.mat(M[mname]))
        K.uv_metric(o)
        if mname in ('fascia', 'plinth', 'conc', 'cream') and bev >= .0115:
            K.finish(o, bevel=min(bev, .014), segments=1)
        else:
            K.finish(o, bevel=0, weighted=False)
        objs.append(o)
    ACC.clear()
    full = K.join(objs, name)
    print('LANDMARK', name, 'triangles', K.triangles([full]))
    levels = [[full]]
    for i, r in enumerate(lod_ratios):
        levels.append([K.decimated(full, r, name + '.lod%d' % (i + 1))])
    roots = K.lods(levels)
    roots[0]['signs'] = json.dumps(SIGNS)
    SIGNS.clear()
    K.export(name, title=title, group=group_name, status=status)


def board(f, text, u, v, z, w, h, bg, fg, rot=0., depth=.07, frame_mat='dark'):
    """Sign board frame plus a record the game turns into a crisp canvas plane.
    bg and fg are hex strings or PAL keys."""
    fbox(f, frame_mat, u, v, z - .03, w + .06, depth + .04, h + .06, rot, .01)
    x, y = f(u, v + (depth + .04) / 2 + .025)
    SIGNS.append(dict(t=text, x=round(x, 3), y=round(y, 3), z=round(z + h / 2, 3), r=round(-(f.a + rot), 4), w=w, h=h, bg=PAL.get(bg, bg), fg=PAL.get(fg, fg)))


def facade_row(f, mat, u0, u1, v, t, z0, z1, ops, recess=.22, glass='glassl', fr='frame', sill=True, mull=True, fw=.05):
    """Wall band with real openings. Front face at v, thickness t going to -v.
    ops: [(uc, w, zb, h)] openings (zb/h absolute). Glass is set back by `recess`."""
    ops = sorted(ops)
    cur = u0
    for uc, w, zb, h in ops:
        a, b = uc - w / 2, uc + w / 2
        if a > cur + .001:
            fbox(f, mat, (cur + a) / 2, v - t / 2, z0, a - cur, t, z1 - z0, 0, .006)
        fbox(f, mat, uc, v - t / 2, z0, w, t, zb - z0, 0, .006)
        fbox(f, mat, uc, v - t / 2, zb + h, w, t, z1 - zb - h, 0, .006)
        cur = b
        gv = v - recess
        fbox(f, glass, uc, gv - .02, zb, w, .03, h, 0, 0)
        fbox(f, fr, uc - w / 2 + fw / 2, gv, zb, fw, .07, h, 0, .003)
        fbox(f, fr, uc + w / 2 - fw / 2, gv, zb, fw, .07, h, 0, .003)
        fbox(f, fr, uc, gv, zb, w, .07, fw, 0, .003)
        fbox(f, fr, uc, gv, zb + h - fw, w, .07, fw, 0, .003)
        if mull and w > 1.3:
            fbox(f, fr, uc, gv, zb, fw * .8, .06, h, 0, .003)
        if mull and h > 1.5:
            fbox(f, fr, uc, gv, zb + h * .68, w, .05, fw * .7, 0, .003)
        if sill:
            fbox(f, 'cream', uc, v + .03, zb - .06, w + .24, .16, .06, 0, .004)
    if u1 > cur + .001:
        fbox(f, mat, (cur + u1) / 2, v - t / 2, z0, u1 - cur, t, z1 - z0, 0, .006)


def balcony(f, u0, u1, v, z, depth=1.5, rail=1.05, mat='cream', posts=.5, ends=True):
    fbox(f, mat, (u0 + u1) / 2, v + depth / 2, z - .22, u1 - u0, depth, .22, 0, .008)
    fbox(f, 'metalg', (u0 + u1) / 2, v + depth - .03, z + rail - .04, u1 - u0, .05, .05, 0, .003)
    fbox(f, 'cream', (u0 + u1) / 2, v + depth - .05, z, u1 - u0, .1, .38, 0, .004)
    n = max(2, int((u1 - u0) / posts))
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n
        fbox(f, 'metalg', u, v + depth - .03, z + .38, .03, .03, rail - .38, 0, .002)
    if ends:
        for u in (u0, u1):
            fbox(f, 'metalg', u, v + depth / 2, z + rail - .04, .05, depth, .05, 0, .003)
            fbox(f, 'cream', u, v + depth / 2, z, .1, depth, .38, 0, .004)


def hip_roof(f, mat, u0, u1, v0, v1, z, rise, over=1.0, thick=.22, ridge_inset=None):
    """Hipped roof over the rectangle, with eaves overhang."""
    a, b, c, d = (u0 - over, v0 - over), (u1 + over, v0 - over), (u1 + over, v1 + over), (u0 - over, v1 + over)
    r = ((v1 - v0) / 2 + over) if ridge_inset is None else ridge_inset
    e, g = (u0 - over + r, (v0 + v1) / 2), (u1 + over - r, (v0 + v1) / 2)
    bm = group(mat, .01)
    def P(p, dz=0):
        x, y = f(*p)
        return (x, y, z + dz)
    top = {k: bm.verts.new(P(p, rise if k in 'eg' else 0)) for k, p in dict(a=a, b=b, c=c, d=d, e=e, g=g).items()}
    low = {k: bm.verts.new(P(p, (rise if k in 'eg' else 0) - thick)) for k, p in dict(a=a, b=b, c=c, d=d, e=e, g=g).items()}
    for q in (['a', 'b', 'g', 'e'], ['b', 'c', 'g'], ['c', 'd', 'e', 'g'], ['d', 'a', 'e']):
        try:
            bm.faces.new([top[k] for k in q])
            bm.faces.new([low[k] for k in q][::-1])
        except ValueError:
            pass
    for k1, k2 in (('a', 'b'), ('b', 'c'), ('c', 'd'), ('d', 'a')):
        bm.faces.new([top[k1], low[k1], low[k2], top[k2]])
    # gutter and fascia
    for p1, p2 in ((a, b), (b, c), (c, d), (d, a)):
        mu, mv = (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2
        horiz = abs(p2[0] - p1[0]) > abs(p2[1] - p1[1])
        fbox(f, 'metalg', mu, mv, z - thick - .02, abs(p2[0] - p1[0]) if horiz else .12, .12 if horiz else abs(p2[1] - p1[1]), .14, 0, .003)
