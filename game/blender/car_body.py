"""Parametric car shell for the car_ kit: lofted cross sections, wheel arches cut
into the lower edge, recessed glazing, projected lamps and grilles, panel gaps.
Used by car_traffic.py and car_m4.py. Independent estimates, not OEM data.

Spec lengths are metres. 's' runs from the tail (0) to the nose (L)."""
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
import car_lib as C
from car_lib import mix, clamp, smooth, pchip
from math import sin, cos, pi, sqrt

PAINT = 'car_paint'
GLASS = 'glass_car'
def init_materials(paint='#8a1a1f'):
    K.mat(PAINT, paint, .3, .2)
    K.mat('glass_car', '#1b252b', .05, .9)
    K.mat('car_head', '#e8f2ff', .3, 0)
    K.mat('car_tail', '#b40d14', .3, 0)
    K.mat('car_reverse', '#d8d8d8', .3, 0)
    K.mat('glass', '#aab8c0', .05, .5)


TRIM = 'plastic|#121416'
UNDER = 'plastic|#0b0c0d'
CHROME = 'chrome'
CARBON = 'car_carbon'
HEAD = 'car_head'
TAIL = 'car_tail'
REV = 'car_reverse'
PLATE = 'plastic|#ecebe2'
BLUE = 'plastic|#1d3f8f'
LENS = 'glass'


def station_list(L, axles, archR, step, ends=10, extra=(), lend=.6):
    ys = set()
    n = int(L / step)
    for i in range(n + 1):
        ys.add(round(-L / 2 + L * i / n, 4))
    for a in axles:
        for k in range(0, 17):
            t = pi * k / 16
            ys.add(round(a - archR * cos(t), 4))
        ys.add(round(a - archR - .02, 4))
        ys.add(round(a + archR + .02, 4))
    for e in (-1, 1):
        for k in range(ends + 1):
            t = k / ends
            ys.add(round(e * (L / 2 - lend * (1 - sin(t * pi / 2))), 4))
    for y in extra:
        ys.add(round(y - L / 2, 4))
    ys = sorted(y for y in ys if -L / 2 <= y <= L / 2)
    return ys


def make_shell(sp, lod=0):
    """Return dict with body (single mesh, material slots), skin object."""
    L, W = sp['L'], sp['W']
    hw = W / 2
    R, g = sp['R'], sp['g']
    fy = L / 2 - sp['fo']          # front axle y
    ry = fy - sp['wb']             # rear axle y
    archR = R + sp.get('arch_gap', .045)
    top = pchip([(s - L / 2, z) for s, z in sp['top']])
    belt = pchip([(s - L / 2, z) for s, z in sp['belt']])
    wid = pchip([(s - L / 2, w) for s, w in sp.get('width', [(0, .86), (.25, .96), (.8, 1.0), (L - .8, 1.0), (L - .25, .95), (L, .84)])])
    flare = sp.get('flare', 0.)
    lowedge = sp.get('lip', [(0, .30), (.45, .20), (1, .16)])   # bumper edge height from end
    trim_h = sp.get('trim', .05)
    tumble = sp.get('tumble', .28)
    pend = sp.get('pend', 3.2)
    lend = sp.get('lend', .6)

    def lo(y):
        e = max(0., (L / 2 - abs(y)))
        base = g + max(0., .2 * (1 - e / .55)) * sp.get('lift_end', 1.)
        for a in (fy, ry):
            d = abs(y - a)
            if d < archR:
                base = max(base, R + sqrt(archR * archR - d * d) * 1.0 - 0.0 * 0)
        # arch circle centre at wheel centre height R
        return base

    def width_at(y):
        w = hw * wid(y) if False else wid(y) * hw
        for a in (fy, ry):
            d = abs(y - a) / (archR + .12)
            if d < 1 and flare:
                w += flare * (1 - d * d)
        return w

    def sx(y):
        e = L / 2 - abs(y)
        if e >= lend:
            return 1.
        t = 1 - e / lend
        return max(0., (1 - t ** pend) ** (1 / pend))

    wins = sp['wins']        # side window intervals in s
    ws = sp['ws']            # windscreen interval (s0, s1)
    bl = sp['bl']            # backlight interval
    from coachwork import cross_section
    def ring(y):
        if 'section' in sp:
            return sp['section'](y,width_at(y),lo(y),belt(y),top(y),lod)
        return cross_section(y,width_at(y),lo(y),belt(y),top(y),sp,lod)

    ys = station_list(L, [fy, ry], archR, .1 if lod == 0 else .2 if lod == 1 else .4,
                      ends=10 if lod == 0 else 6 if lod == 1 else 3, lend=lend,
                      extra=[a for pair in [ws,bl,*wins] for a in pair])
    ysf = ys[::-1]
    rows, rcats, stations = [], None, []
    for y in ys:
        pts, cat = ring(y)
        k = sx(y)
        pts = [(p[0] * k, p[1]) for p in pts]
        n = len(pts)
        # full loop: right 0..n-1, then left n-2..1
        loop = [(x, y, z) for x, z in pts] + [(-x, y, z) for x, z in pts[-2:0:-1]]
        rows.append(loop)
        rcats = cat
        stations.append(y)
    n = len(rows[0])
    right_segs = len(rcats)    # segments between pts k and k+1 on the right
    verts, faces = C.grid(rows, close_u=True)
    # Material per face: slots 0 paint,1 glass,2 trim,3 under
    fm = []
    for i in range(len(rows) - 1):
        ym = (stations[i] + stations[i + 1]) / 2 + L / 2
        for j in range(n):
            # map loop segment j to right segment index
            if j < right_segs:
                seg = j
            else:
                seg = (n - j) - 1 if (n - j) - 1 < right_segs else 0
                seg = right_segs - (j - right_segs) - 1
            seg = max(0, min(right_segs - 1, seg))
            c = rcats[seg]
            m = 0
            if c == 'r':
                c = 'x'
            if c == 'u':
                m = 3
            elif c == 't':
                m = 2
            elif c == 'w':
                inwin = any(a <= ym <= b for a, b in wins)
                m = 1 if inwin else 0
            elif c == 'c':
                first = seg == right_segs - sp.get('crown_n', 6 if lod == 0 else 4 if lod == 1 else 3)
                if (ws[0] <= ym <= ws[1] or bl[0] <= ym <= bl[1]) and not first:
                    m = 1
                elif sp.get('roof_carbon') and sp['roof_carbon'][0] <= ym <= sp['roof_carbon'][1]:
                    m = 4
            fm.append(m)
    body = C.build('shell', verts, faces, fm, [PAINT, GLASS, TRIM, UNDER, CARBON])
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=4e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    vol = 0.
    for f in bm.faces:
        vs = [v.co for v in f.verts]
        for i in range(1, len(vs) - 1):
            vol += vs[0].dot(vs[i].cross(vs[i + 1]))
    if vol < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    return body, dict(fy=fy, ry=ry, archR=archR, lo=lo, width_at=width_at, belt=belt, top=top, L=L, hw=hw)


def split_glass(body, depth=.012):
    """Move glass faces into a separate recessed mesh; add a rubber skirt."""
    me = body.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    gf = [f for f in bm.faces if f.material_index == 1]
    gv = {}
    for f in gf:
        for v in f.verts:
            gv.setdefault(v.index, Vector((0, 0, 0)))
            gv[v.index] += f.normal * f.calc_area()
    new = {i: bm.verts[i].co - n.normalized() * depth for i, n in gv.items() if n.length > 0}
    # glass mesh
    gverts, gfaces, gmap = [], [], {}
    for f in gf:
        idx = []
        for v in f.verts:
            if v.index not in gmap:
                gmap[v.index] = len(gverts)
                gverts.append(tuple(new.get(v.index, v.co)))
            idx.append(gmap[v.index])
        gfaces.append(tuple(idx))
    # boundary skirt
    skirt_v, skirt_f, sm = [], [], {}
    gset = set(gf)
    for e in bm.edges:
        lf = [f for f in e.link_faces]
        ing = [f for f in lf if f in gset]
        if len(ing) == 1 and len(lf) == 2:
            a, b = e.verts
            q = []
            for v, d in ((a, 0), (b, 0)):
                q.append(v.co.copy())
            ga, gb = new.get(a.index, a.co), new.get(b.index, b.co)
            base = len(skirt_v)
            skirt_v += [tuple(q[0]), tuple(q[1]), tuple(gb), tuple(ga)]
            skirt_f.append((base, base + 1, base + 2, base + 3))
    bmesh.ops.delete(bm, geom=gf, context='FACES')
    bm.to_mesh(me)
    bm.free()
    glass = C.build('glass', gverts, gfaces, None, [GLASS])
    sk = C.build('skirt', skirt_v, skirt_f, None, [TRIM])
    # fix orientation of skirt/glass against body normals
    for o in (sk,):
        bm2 = bmesh.new()
        bm2.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
        bm2.to_mesh(o.data)
        bm2.free()
    # body keeps only paint/trim/under slots; glass faces removed
    return glass, sk


def proj_grid(skin, fn, rows, cols, mat, name, off=.003, flat=None):
    """Project a rows x cols lattice onto the shell. fn(u,v) -> query args."""
    pts = []
    for i in range(rows + 1):
        row = []
        for j in range(cols + 1):
            p = fn(i / rows, j / cols)
            row.append(p)
        pts.append(row)
    if any(p is None for r in pts for p in r):
        return None
    v, f = C.grid(pts)
    return C.build(name, v, f, None, [mat])


def _inside(poly, x, z, margin):
    n = len(poly)
    ins = False
    for i in range(n):
        x0, z0 = poly[i]
        x1, z1 = poly[(i + 1) % n]
        if (z0 > z) != (z1 > z) and x < (x1 - x0) * (z - z0) / (z1 - z0) + x0:
            ins = not ins
        # distance to segment
        dx, dz = x1 - x0, z1 - z0
        t = max(0., min(1., ((x - x0) * dx + (z - z0) * dz) / max(dx * dx + dz * dz, 1e-9)))
        if math.hypot(x - x0 - t * dx, z - z0 - t * dz) < margin:
            return True
    return ins


def pocket(shell, poly, y0, y1, mat_index, margin=.004):
    """Boolean-cut a prism (polygon in x,z) from y0 to y1 out of the shell and give
    the exposed cavity faces material slot mat_index."""
    n = len(poly)
    verts = [(x, y0, z) for x, z in poly] + [(x, y1, z) for x, z in poly]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    cutter = C.build('cutter', verts, faces)
    bm = bmesh.new()
    bm.from_mesh(cutter.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(cutter.data)
    bm.free()
    K.boolean(shell, cutter)
    for p in shell.data.polygons:
        c = p.center
        if c.y > y0 - .002 and _inside(poly, c.x, c.z, margin):
            p.material_index = mat_index


def poly_mirror(poly):
    return [(-x, z) for x, z in poly][::-1]


def inflate(poly, d):
    cx = sum(p[0] for p in poly) / len(poly)
    cz = sum(p[1] for p in poly) / len(poly)
    out = []
    for x, z in poly:
        dx, dz = x - cx, z - cz
        l = math.hypot(dx, dz) or 1.
        out.append((x + dx / l * d, z + dz / l * d))
    return out


class Car:
    def __init__(self, sp, lod=0):
        self.sp = sp
        self.lod = lod
        self.parts = []
        self.shell, self.geo = make_shell(sp, lod)
        if lod == 0 and sp.get('subdiv'):
            K.modifier(self.shell, 'SUBSURF', levels=1, render_levels=1, subdivision_type='CATMULL_CLARK')
        if lod < 2:
            for cut in sp.get('cuts', []):
                try:
                    cut(self.shell, self.geo, lod)
                except Exception as e:
                    print('CUT FAILED', cut.__name__, e)
        self.skin = C.Skin(self.shell)

    def add(self, o):
        if o is not None:
            self.parts.append(o)
        return o

    # -- front / rear fascia ------------------------------------------------
    def front_plate(self, x0, x1, z0, z1, mat, name, off=.004, nu=6, nv=3, ycap=None):
        sk = self.skin
        nu += (nu + 1) % 2
        def fn(i, j):
            return sk.front(mix(x0, x1, j), mix(z0, z1, i), off)
        return self.add(proj_grid(sk, fn, nv, nu, mat, name, off))

    def rear_plate(self, x0, x1, z0, z1, mat, name, off=.004, nu=6, nv=3):
        sk = self.skin
        nu += (nu + 1) % 2
        def fn(i, j):
            return sk.rear(mix(x0, x1, j), mix(z0, z1, i), off)
        return self.add(proj_grid(sk, fn, nv, nu, mat, name, off))

    def side_plate(self, y0, y1, z0, z1, mat, name, off=.003, sign=1, nu=6, nv=3):
        sk = self.skin
        def fn(i, j):
            return sk.side(mix(y0, y1, j), mix(z0, z1, i), off, sign)
        return self.add(proj_grid(sk, fn, nv, nu, mat, name, off))

    def seam(self, pts_fn, name, width=.006, off=.0015, mat=UNDER, n=14, t0=0., t1=1.):
        pts = []
        for k in range(n + 1):
            p = pts_fn(mix(t0, t1, k / n))
            if p is None:
                return None
            pts.append(p)
        return self.add(C.ribbon(name, pts, width, mat))


def finalize(car, name_prefix=''):
    pass



