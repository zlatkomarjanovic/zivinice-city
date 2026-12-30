"""Openly licensed car models made ready for the street fleet.

Reads ../Reference/Incoming/cars/src/<uid>/model.glb (Objaverse copies of
Sketchfab models, sources and licences in CREDITS.md), and writes
../Assets/Kit/car_<key>.glb in the layout of the other cars: metres, nose
towards +Y (game -Z), wheels on the ground, kit material names, baked
occlusion, wheel and lamp markers. The own wheel of the model lies under the
node WHEEL, facing +X around its centre. prepare-cars.mjs cooks the levels.
Usage: blender -b --factory-startup -P blender/car_open.py -- [--look=folder] key ...
"""
import bpy, math, os, re, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K
from car_open_specs import CARS

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, '..', '..', 'Reference', 'Incoming', 'cars', 'src'))
PLATE = 'plastic|#ecebe2'
NAMES = {'paint': 'car_paint', 'glass': 'glass_car', 'head': 'car_head', 'tail': 'car_tail', 'rev': 'car_reverse',
         'chrome': 'chrome|#d6dadd', 'alu': 'aluminium|#a9adb0', 'steel': 'steel|#70757a', 'rubber': 'rubber',
         'black': 'plastic|#111315', 'gloss': 'plastic|#08090a', 'grey': 'plastic|#3a3d40', 'seat': 'plastic|#1c1d1f',
         'amber': 'plastic|#c4580f', 'white': 'plastic|#c9cac8', 'red': 'plastic|#8e1210', 'plate': PLATE}


def read(uid):
    """All triangles of the source as arrays: corners, normals, material, object."""
    K.reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, uid, 'model.glb'))
    bpy.context.view_layer.update()
    P, N, M, O, mats, objs = [], [], [], [], [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or not o.data.polygons:
            continue
        me = o.data
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        lt = np.empty(n * 3, 'i')
        me.loop_triangles.foreach_get('loops', lt)
        mi = np.empty(n, 'i')
        me.loop_triangles.foreach_get('material_index', mi)
        vi = np.empty(len(me.loops), 'i')
        me.loops.foreach_get('vertex_index', vi)
        co = np.empty(len(me.vertices) * 3, 'f')
        me.vertices.foreach_get('co', co)
        nn = np.empty(len(me.loops) * 3, 'f')
        me.corner_normals.foreach_get('vector', nn)
        W = np.array(o.matrix_world, 'd')
        co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
        A = np.linalg.inv(W[:3, :3])
        nn = nn.reshape(-1, 3) @ A
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12)
        p = co[vi[lt]].reshape(-1, 3, 3)
        q = nn[lt].reshape(-1, 3, 3)
        if np.linalg.det(W[:3, :3]) < 0:
            p, q = p[:, ::-1], q[:, ::-1]
        slot = [m.name if m else '' for m in me.materials] or ['']
        ids = []
        for s in slot:
            if s not in mats:
                mats.append(s)
            ids.append(mats.index(s))
        P.append(p)
        N.append(q)
        M.append(np.array(ids)[np.minimum(mi, len(ids) - 1)])
        O.append(np.full(n, len(objs)))
        objs.append(o.name)
    return [np.concatenate(P), np.concatenate(N), np.concatenate(M), np.concatenate(O), mats, objs]


def parts(P):
    """Label of the loose part of every triangle, welded at a tenth of a millimetre."""
    q = np.round(P.reshape(-1, 3) * 1e4).astype('i8')
    key = q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791
    _, v = np.unique(key, return_inverse=True)
    t = v.reshape(-1, 3)
    lab = np.arange(v.max() + 1)
    while True:
        m = lab[t].min(1)
        new = lab.copy()
        for j in range(3):
            np.minimum.at(new, t[:, j], m)
        while True:
            jump = new[new]
            if (jump == new).all():
                break
            new = jump
        if (new == lab).all():
            break
        lab = new
    return np.unique(lab[t[:, 0]], return_inverse=True)[1]


def bounds(P, lab, n):
    lo, hi = np.full((n, 3), 1e9), np.full((n, 3), -1e9)
    for j in range(3):
        np.minimum.at(lo, lab, P[:, j])
        np.maximum.at(hi, lab, P[:, j])
    return lo, hi


def build(name, P, N, mat, target=None):
    """Mesh object per call. Welds, collapses to a target and takes the shading
    normals of the nearest point of the source surface."""
    co, ix = np.unique(np.round(P.reshape(-1, 3), 5), axis=0, return_inverse=True)
    f = ix.reshape(-1, 3)
    ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    f, src, sn = f[ok], P[ok], N[ok]
    me = bpy.data.meshes.new(name)
    me.from_pydata(co.tolist(), [], f.tolist())
    me.materials.append(K.mat(mat))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if target and len(f) > target * 1.05:
        K.modifier(o, 'DECIMATE', ratio=target / len(f), use_collapse_triangulate=True)
    me = o.data
    me.calc_loop_triangles()
    tv = np.array([t.vertices[:] for t in me.loop_triangles]).reshape(-1, 3)
    vc = np.array([v.co[:] for v in me.vertices])
    if len(tv) < len(f) * .98:
        tree = BVHTree.FromPolygons(src.reshape(-1, 3).tolist(), np.arange(len(src) * 3).reshape(-1, 3).tolist())
        T = vc[tv]
        fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
        fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
        nn = np.repeat(fn, 3, 0)
        # A little towards the middle of the triangle keeps corners of hard edges on their own side.
        mid = T.mean(1, keepdims=True)
        Q = (T * .94 + mid * .06).reshape(-1, 3)
        for k, q in enumerate(Q):
            hit, _, i, d = tree.find_nearest(Vector(q))
            if i is None:
                continue
            a, b, c = src[i]
            v0, v1, v2 = b - a, c - a, np.array(hit) - a
            d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
            den = d00 * d11 - d01 * d01
            if abs(den) < 1e-18:
                continue
            v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
            m = sn[i][0] * (1 - v - w) + sn[i][1] * v + sn[i][2] * w
            l = np.linalg.norm(m)
            if l > 1e-6:
                m = m / l
                s = m @ nn[k]
                if s > .5:
                    nn[k] = m
                elif s < -.5:
                    nn[k] = -m
    else:
        # Same faces as the source: keep its normals corner by corner.
        nn = sn.reshape(-1, 3) if len(tv) == len(f) else None
    for p in me.polygons:
        p.use_smooth = True
    if nn is not None and len(nn) == len(me.loops):
        me.normals_split_custom_set(nn.tolist())
    return o


def cabin(front, rear, floor, belt, width, size):
    """Plain seats, dashboard, wheel and lining for a source without interior.
    front and rear: y of the dashboard and of the rear seat back, floor and
    belt: heights, width: half width inside."""
    out = []

    def box(name, lo, hi, lean=0, soft=.05, mat='seat'):
        lo, hi = np.array(lo, 'f'), np.array(hi, 'f')
        v = [(x, y, z) for z in (0, 1) for y in (0, 1) for x in (0, 1)]
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(lo + (hi - lo) * np.array(q) + np.array([0, -lean * q[2], 0])) for q in v], [],
                       [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])
        me.materials.append(K.mat(NAMES[mat]))
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        if soft:
            K.modifier(o, 'BEVEL', width=soft, segments=3)
        for p in o.data.polygons:
            p.use_smooth = True
        out.append(o)
    w = width
    seat = front - .62
    for x in (-w * .52, w * .52):
        box('seat', (x - .25, seat - .5, floor + .1), (x + .25, seat, floor + .34))
        box('back', (x - .24, seat - .6, floor + .28), (x + .24, seat - .46, belt + .06), .16)
        box('head', (x - .13, seat - .8, belt + .09), (x + .13, seat - .7, belt + .26), .03, .035)
    box('bench', (-w + .06, rear + .05, floor + .1), (w - .06, rear + .55, floor + .36))
    box('bench_back', (-w + .06, rear, floor + .3), (w - .06, rear + .15, belt + .05), .14)
    box('dash', (-w, front - .12, belt - .22), (w, front + .42, belt + .02), 0, .06, 'black')
    box('floor', (-w, rear - .1, floor), (w, front + .3, floor + .04), 0, 0, 'black')
    box('shelf', (-w, rear - .75, belt - .06), (w, rear + .02, belt - .02), 0, 0, 'black')
    box('trunk', (-w, rear - .2, floor), (w, rear - .16, belt + .13), 0, 0, 'black')
    for x in (-w - .02, w - .01):
        box('lining', (x, rear - .1, floor), (x + .03, front + .3, belt - .02), 0, 0, 'black')
    bpy.ops.mesh.primitive_torus_add(major_radius=.185, minor_radius=.014, major_segments=28, minor_segments=8, location=(-w * .52, front - .24, belt + .02), rotation=(math.radians(66), 0, 0))
    o = bpy.context.object
    o.data.materials.append(K.mat(NAMES['black']))
    for p in o.data.polygons:
        p.use_smooth = True
    out.append(o)
    bpy.context.view_layer.update()
    o.data.transform(o.matrix_world)
    o.matrix_world.identity()
    return out


def occlusion(objs, body):
    """Sky seen from every corner, 28 rays of 1.1 m, with the road below."""
    V, F, at = [], [], 0
    for o in body:
        me = o.data
        V += [v.co[:] for v in me.vertices]
        if 'glass' not in me.materials[0].name:
            me.calc_loop_triangles()
            F += [[i + at for i in t.vertices] for t in me.loop_triangles]
        at += len(me.vertices)
    V += [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)]
    F += [[at, at + 1, at + 2], [at, at + 2, at + 3]]
    tree = BVHTree.FromPolygons(V, F)
    g = math.pi * (3 - math.sqrt(5))
    rays = []
    for i in range(28):
        z = math.sqrt(1 - (i + .5) / 28)
        r = math.sqrt(1 - z * z)
        rays.append((r * math.cos(i * g), r * math.sin(i * g), z))
    for o in objs:
        me = o.data
        co = np.array([v.co[:] for v in me.vertices])
        no = np.zeros_like(co)
        cn = np.empty(len(me.loops) * 3, 'f')
        me.corner_normals.foreach_get('vector', cn)
        vi = np.empty(len(me.loops), 'i')
        me.loops.foreach_get('vertex_index', vi)
        np.add.at(no, vi, cn.reshape(-1, 3))
        no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
        sky = np.ones(len(co))
        for k in range(len(co)):
            n = Vector(no[k])
            q = n.to_track_quat('Z', 'Y')
            p = Vector(co[k]) + n * .006
            free = 0
            for r in rays:
                hit = tree.ray_cast(p, q @ Vector(r), 1.1)
                free += 1 if hit[0] is None else min(1, hit[3] / 1.1) * .55
            sky[k] = free / len(rays)
        a = me.color_attributes.new(name='sky', type='FLOAT_COLOR', domain='POINT')
        v = .3 + .7 * np.clip(sky * 1.12, 0, 1) ** .8
        a.data.foreach_set('color', np.stack([v, v, v, np.ones_like(v)], 1).astype('f').ravel())
        me.color_attributes.active_color = a


def cook(key, look=None):
    sp = CARS[key]
    P, N, M, O, mats, objs = read(sp['uid'])
    drop = re.compile(sp['drop']) if sp.get('drop') else None
    if drop:
        ok = ~np.array([bool(drop.search(s)) for s in objs])[O]
        P, N, M, O = P[ok], N[ok], M[ok], O[ok]
    if sp.get('clip'):
        # Extra scenery and spare parts beside the car, in source units.
        lo, hi = np.array(sp['clip'][0]), np.array(sp['clip'][1])
        c = P.mean(1)
        ok = ((c > lo) & (c < hi)).all(1)
        P, N, M, O = P[ok], N[ok], M[ok], O[ok]
    if sp.get('yaw'):
        # The source stands askew: first straight, nose to -Y.
        a = math.radians(sp['yaw'])
        R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1.]])
        P, N = P @ R.T, N @ R.T
    # Nose to +Y.
    turn = {'+y': np.eye(3), '-y': np.diag([-1., -1, 1]), '-x': np.array([[0, 1., 0], [-1, 0, 0], [0, 0, 1]]),
            '+x': np.array([[0, -1., 0], [1, 0, 0], [0, 0, 1]])}[sp.get('nose', '-y')]
    P, N = P @ turn.T, N @ turn.T
    kind = np.full(len(P), 'black', dtype='<U16')
    rules = [(re.compile(a), b) for a, b in sp['mats']]
    lost = set()
    for i, m in enumerate(mats):
        for a, b in rules:
            if a.search(m):
                kind[M == i] = b
                break
        else:
            if (M == i).any():
                lost.add(m)
    if lost:
        print('  unnamed materials', sorted(lost))
    for a, b in sp.get('objs', ()):
        r = re.compile(a)
        sel = np.array([bool(r.search(s)) for s in objs])[O]
        kind[sel] = b
    ok = kind != 'drop'
    P, N, kind, O = P[ok], N[ok], kind[ok], O[ok]
    # Real length and height. The aerial and mirrors do not count.
    solid = np.isin(kind, ['paint', 'glass']) if not sp.get('box') else kind != ''
    q = P[solid].reshape(-1, 3)
    if sp.get('ends'):
        q = P[np.isin(kind, sp['ends'])].reshape(-1, 3)
    lo, hi = q.min(0), q.max(0)
    s = sp['size'][0] / (hi[1] - lo[1]) if not sp.get('scale') else sp['scale']
    mid = (lo + hi) / 2
    tyre = P[kind == 'rubber'].reshape(-1, 3)
    if sp.get('tyrebox'):
        a, b = np.array(sp['tyrebox'][0]), np.array(sp['tyrebox'][1])
        tyre = tyre[((tyre > a) & (tyre < b)).all(1)]
    P = (P - [mid[0], mid[1], 0]) * s
    tyre = (tyre - [mid[0], mid[1], 0]) * s
    if sp.get('roll'):
        # The source leans to one side.
        P[..., 2] += sp['roll'] * P[..., 0]
        tyre[:, 2] += sp['roll'] * tyre[:, 0]
    ground = np.percentile(tyre[:, 2], .05)
    P[..., 2] -= ground
    tyre[:, 2] -= ground
    if sp.get('stretch'):
        P *= sp['stretch']
        tyre *= sp['stretch']
        N = N / np.array(sp['stretch'])
        N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    # Lamps only at the two ends: red in front is an indicator or the inside of
    # a head lamp, red in the cabin is a belt or a handle.
    half = sp['size'][0] / 2
    y = P[..., 1].mean(1)
    if sp.get('cab'):
        # Cab and frame share one material in the source: in front of this line it is paint.
        sel = np.array([bool(re.search(sp['cab'][0], s)) for s in objs])[O]
        kind[sel & (y > sp['cab'][1]) & (P[..., 2].mean(1) > .75)] = 'paint'
    for a, b, c in (('tail', 'head', 'seat'), ('head', 'rev', 'seat')):
        f = -1 if a == 'tail' else 1
        kind[(kind == a) & (y * f < -.55 * half)] = b
        kind[(kind == a) & (abs(y) <= .55 * half)] = c
    kind[(kind == 'lamp') & (y > 0)] = 'head'
    kind[(kind == 'lamp') & (y <= 0)] = 'tail'
    if sp.get('lens'):
        z = P[..., 2].mean(1)
        kind[(kind == 'glass') & (y > sp.get('lens_y', .75) * half) & (z < sp.get('lens_z', .95))] = sp['lens']
        kind[(kind == 'glass') & (y < -.8 * half) & (z < sp.get('lens_z', .95))] = sp.get('lens_rear', 'tail')
    if sp.get('twin'):
        # The source painted one rear lamp yellow all over. It takes the
        # colours of the other one.
        c, w = P.mean(1), sp['twin']
        side = np.isin(kind, ['tail', 'amber']) & (c[:, 1] < -.8 * half)
        good, bad = np.flatnonzero(side & (c[:, 0] * w > 0)), np.flatnonzero(side & (c[:, 0] * w < 0))
        flip = c[good] * [-1, 1, 1]
        for b in np.array_split(bad, len(bad) // 400 + 1):
            kind[b] = kind[good][((c[b][:, None] - flip[None]) ** 2).sum(2).argmin(1)]
    ok = kind != 'drop'
    P, N, kind, O = P[ok], N[ok], kind[ok], O[ok]
    if sp.get('pane'):
        # The source left a window open: a pane inside its chrome frame.
        ring = np.array([bool(re.search(sp['pane'], x)) for x in objs])[O]
        P0 = P
        for sx in (-1, 1):
            q = P0[ring & (np.sign(P0[..., 0].mean(1)) == sx)].reshape(-1, 3)
            fit = np.linalg.lstsq(np.c_[q[:, 1], q[:, 2], np.ones(len(q))], q[:, 0], rcond=None)[0]
            pts = sorted(set(map(tuple, q[:, 1:].round(4).tolist())))

            def half_hull(pts):
                h = []
                for p in pts:
                    while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                        h.pop()
                    h.append(p)
                return h[:-1]
            hull = half_hull(pts) + half_hull(pts[::-1])
            v = np.array([[fit @ [y, z, 1] - sx * .004, y, z] for y, z in hull])
            t = np.array([[v[0], v[i], v[i + 1]] if sx > 0 else [v[0], v[i + 1], v[i]] for i in range(1, len(v) - 1)])
            nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
            nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
            P, N = np.concatenate([P, t]), np.concatenate([N, np.repeat(nn[:, None], 3, 1)])
            kind, O = np.concatenate([kind, np.full(len(t), 'glass')]), np.concatenate([O, np.full(len(t), O[0])])
    # Tyres in four corners give the hubs. Seals of doors and windows do not count.
    lab = parts(P)
    n = lab.max() + 1
    # Some sources weld all four wheels into one part. Cut it at the middle.
    plo, phi = bounds(P, lab, n)
    wide = (phi[:, 0] > .4) & (plo[:, 0] < -.4) & (phi[:, 1] - plo[:, 1] > 1.8)
    q = P.mean(1)
    cut = wide[lab] & ~np.isin(kind, ['paint', 'glass'])
    lab[cut] += n * (1 + (q[cut, 0] > 0) + 2 * (q[cut, 1] > 0))
    lab = np.unique(lab, return_inverse=True)[1]
    n = lab.max() + 1
    plo, phi = bounds(P, lab, n)
    rub = np.zeros(n, bool)
    rub[lab[kind == 'rubber']] = True
    d = phi - plo
    roll = rub & (d[:, 2] > .45) & (abs(d[:, 1] - d[:, 2]) < .12) & (d[:, 2] < 1.15) & (plo[:, 2] < .12)
    if sp.get('tyre'):
        r = re.compile(sp['tyre'])
        sel = np.array([bool(r.search(x)) for x in objs])[O]
        roll = np.zeros(n, bool)
        roll[lab[sel]] = True
    c = (plo + phi) / 2
    hubs = {}
    for fy in (1, -1):
        for sx in (-1, 1):
            i = np.where(roll & (np.sign(c[:, 0]) == sx) & (np.sign(c[:, 1]) == fy))[0]
            if len(i):
                a, b = plo[i].min(0), phi[i].max(0)
                hubs[fy, sx] = [(a + b) / 2, max(b[1] - a[1], b[2] - a[2]) / 2, a, b]
    if sp.get('rim') and len(hubs) == 4:
        # Tyre and rim of one material: the rim ends at a share of the radius.
        for m, r, a, b in hubs.values():
            q = P.mean(1)
            kind[(np.hypot(q[:, 1] - m[1], q[:, 2] - m[2]) < r * sp['rim']) & (abs(q[:, 0] - m[0]) < .3) & (kind == 'rubber')] = 'alu'
    if len(hubs) < 4:
        big = np.argsort(-d[:, 2] * rub)[:14]
        print('  FAILED hubs', key, {k: v[1] for k, v in hubs.items()}, [(plo[i].round(2).tolist(), phi[i].round(2).tolist()) for i in big])
        return False
    whl = np.zeros(n, int)
    still = re.compile(sp.get('still', 'aliper|kocnic|disk_brake'))
    fixed = np.zeros(n, bool)
    fixed[lab[np.array([bool(still.search(x)) for x in objs])[O]]] = True
    for w, (k, (m, r, a, b)) in enumerate(hubs.items(), 1):
        far = np.zeros(n)
        for j in range(3):
            np.maximum.at(far, lab, np.hypot(P[:, j, 1] - m[1], P[:, j, 2] - m[2]))
        x0, x1 = a[0] - .1, b[0] + .1
        inside = (far < r * 1.02) & (plo[:, 0] > x0) & (phi[:, 0] < x1) & (np.sign(c[:, 0]) == k[1])
        # A tyre of few sides has corners outside of its own measured radius.
        inside |= roll & (np.sign(c[:, 0]) == k[1]) & (np.sign(c[:, 1]) == k[0])
        whl[inside & (whl == 0)] = w
    if sp.get('debug'):
        for k, (m, r, a, b) in hubs.items():
            for i in range(n):
                if whl[i] == 0 and abs(c[i, 1] - m[1]) < .1 and abs(c[i, 2] - m[2]) < .1 and (lab == i).sum() > 200:
                    print('   near', k, m.round(2), round(r, 3), 'part', plo[i].round(2), phi[i].round(2), (lab == i).sum(), set(kind[lab == i]))
    tag = whl[lab]
    order = list(hubs)
    best = sp.get('wheel') or max([k for k in order if k[0] == -1], key=lambda k: (tag == order.index(k) + 1).sum())
    m, r, a, b = hubs[tuple(best)]
    sel = (tag == order.index(tuple(best)) + 1) & ~fixed[lab]
    wp, wn, wk = P[sel] - m, N[sel].copy(), kind[sel].copy()
    if best[1] < 0:
        wp, wn = (wp * [-1, 1, 1])[:, ::-1], (wn * [-1, 1, 1])[:, ::-1]
    body = tag == 0
    BP, BN, BK = P[body], N[body], kind[body]
    # Panes: every one looks outwards. Of two skins only the outer one stays.
    g = np.where(BK == 'glass')[0]
    if len(g):
        q = BP[g].mean(1)
        fn = np.cross(BP[g][:, 1] - BP[g][:, 0], BP[g][:, 2] - BP[g][:, 0])
        # The way out: sideways at the flanks, else along the car, always up.
        flank = abs(fn[:, 0]) > abs(fn[:, 1])
        out = np.where(flank[:, None], np.stack([np.sign(q[:, 0]), 0 * q[:, 0], 0 * q[:, 0] + .3], 1), np.stack([0 * q[:, 0], np.sign(q[:, 1]), 0 * q[:, 0] + .8], 1))
        inward = (fn * out).sum(1) < 0
        out /= np.linalg.norm(out, axis=1, keepdims=True)
        tree = BVHTree.FromPolygons(BP[g].reshape(-1, 3).tolist(), np.arange(len(g) * 3).reshape(-1, 3).tolist())
        keep = np.ones(len(BK), bool)
        for i in np.where(inward)[0]:
            if tree.ray_cast(Vector(q[i] + out[i] * 4e-4), Vector(out[i]), .05)[0] is not None:
                keep[g[i]] = False
            else:
                BP[g[i]] = BP[g[i]][::-1].copy()
                BN[g[i]] = -BN[g[i]][::-1].copy()
        BP, BN, BK = BP[keep], BN[keep], BK[keep]
    if sp.get('fix'):
        BP, BN, BK = sp['fix'](np, BP, BN, BK)
    size = [round(float(v), 3) for v in BP[np.isin(BK, ['paint', 'glass'])].reshape(-1, 3).max(0) - BP[np.isin(BK, ['paint', 'glass'])].reshape(-1, 3).min(0)]
    F, R = hubs[1, 1], hubs[-1, 1]
    if sp.get('lift'):
        BP[..., 2] += sp['lift']
    size.append(round(float(BP[np.isin(BK, ['paint', 'glass'])][..., 2].max()), 3))
    print('  %s size %s maker %s wheelbase %.3f track %.3f radius %.3f %.3f' % (key, size, sp['size'], F[0][1] - R[0][1], hubs[-1, 1][0][0] - hubs[-1, -1][0][0], F[1], R[1]))
    K.reset()
    # Triangle budget by kind: paint first, small and hidden things last.
    want = sp.get('budget', 70000)
    counts = {k: int((BK == k).sum()) for k in np.unique(BK)}
    print('  source triangles', len(P), 'body', counts, 'wheel', {k: int((wk == k).sum()) for k in np.unique(wk)})
    weight = {'paint': 6, 'glass': 1.2, 'head': 2, 'tail': 1.5, 'chrome': 2, 'black': 2.5, 'gloss': 1.5, 'seat': .8, 'alu': 1, 'steel': .5, 'rubber': .6}
    total = sum(counts.values())
    made = []
    share = {k: n for k, n in counts.items()}
    if total > want:
        left, open_ = want, dict(counts)
        share = {}
        while open_:
            tw = sum(weight.get(k, 1) for k in open_)
            small = [k for k in open_ if open_[k] <= left * weight.get(k, 1) / tw]
            if not small:
                for k in open_:
                    share[k] = int(left * weight.get(k, 1) / tw)
                break
            for k in small:
                share[k] = open_.pop(k)
                left -= share[k]
    for k in counts:
        made.append(build('body_' + k, BP[BK == k], BN[BK == k], NAMES.get(k, k), share[k]))
    if sp.get('cabin'):
        made += cabin(*sp['cabin'], size)
    if sp.get('lining'):
        # Dark sheets behind the door joints, or the sky shows through them.
        x, y0, y1, z0, z1 = sp['lining']
        for sx in (-1, 1):
            v = np.array([[sx * x, y0, z0], [sx * x, y1, z0], [sx * x, y1, z1], [sx * x, y0, z1]], float)
            t = v[[[0, 1, 2], [0, 2, 3]] if sx > 0 else [[0, 2, 1], [0, 3, 2]]]
            made.append(build('lining%d' % sx, t, np.tile([float(sx), 0, 0], (2, 3, 1)), NAMES['black']))
    # Plates of the game lie 6 mm in front of whatever is behind them.
    tree = BVHTree.FromPolygons(BP.reshape(-1, 3).tolist(), np.arange(len(BP) * 3).reshape(-1, 3).tolist())
    for side, spot in zip((1, -1), sp['plate']):
        if spot is None:
            continue
        z, tilt, off = (tuple(spot) + (None, 0))[:3] if isinstance(spot, tuple) else (spot, None, 0)
        off = off or 0
        rows = []
        for dz in (-.056, .056):
            ys = []
            for x in np.linspace(-.25, .25, 21):
                for part in (.95, .5, .1):
                    hit = tree.ray_cast(Vector((x + off, side * 9, z + dz * part)), Vector((0, -side, 0)))
                    if hit[0] is not None:
                        ys.append(hit[0].y * side)
            rows.append(max(ys) + .006 if ys else size[1] / 2)
        if tilt is None or abs(rows[0] - rows[1]) > tilt:
            rows = [max(rows)] * 2
        v = [(off + x * side * -.26, side * rows[j], z + (-.056, .056)[j]) for x, j in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
        p = np.array([[v[0], v[1], v[2]], [v[0], v[2], v[3]]])
        made.append(build('plate%d' % side, p, np.tile([0., side, 0], (2, 3, 1)), PLATE))
    occlusion(made, made)
    wheel = []
    wt = sp.get('wheel_budget', 9000)
    for k in np.unique(wk):
        c0 = int((wk == k).sum())
        wheel.append(build('wheel_' + k, wp[wk == k], wn[wk == k], NAMES.get(k, k), max(60, int(wt * c0 / len(wk))) if len(wk) > wt else None))
    for o in wheel:
        me = o.data
        a = me.color_attributes.new(name='sky', type='FLOAT_COLOR', domain='POINT')
        # The barrel behind the spokes gets less light.
        x = np.array([v.co[0] for v in me.vertices])
        v = np.clip(1 - (x.max() - x) * 2.2, .35, 1)
        a.data.foreach_set('color', np.stack([v, v, v, np.ones_like(v)], 1).astype('f').ravel())
        me.color_attributes.active_color = a
    marks = []

    def mark(name, at):
        e = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(e)
        e.location = [float(x) for x in at]
        marks.append(e)
    track = {f: (abs(hubs[f, 1][0][0]) + abs(hubs[f, -1][0][0])) / 2 for f in (1, -1)}
    for (f, sx), (m, rr, a, b) in hubs.items():
        y = (hubs[f, 1][0][1] + hubs[f, -1][0][1]) / 2
        rr = (hubs[f, 1][1] + hubs[f, -1][1]) / 2
        # No name with "wheel_" in front of a mesh of the body, prepare-cars reads the empties.
        mark('wheel_' + ('F' if f > 0 else 'R') + ('R' if sx > 0 else 'L'), (sx * track[f], y, rr))
    for nm, k, f in (('head', 'head', 1), ('tail', 'tail', -1)):
        q = BP[BK == k].reshape(-1, 3)
        q = q[(q[:, 0] > .3) & (q[:, 1] * f > 0)] if len(q) else q
        at = np.median(q, 0) if len(q) else np.array([.6, f * size[1] * .48, .65])
        for sn, sx in (('L', -1), ('R', 1)):
            mark('lamp_' + nm + sn, (sx * abs(at[0]), at[1], at[2]))
    for m_ in bpy.data.materials:
        m_.use_backface_culling = False
    root = K.lods([made + marks])[0]
    w = bpy.data.objects.new('WHEEL', None)
    bpy.context.scene.collection.objects.link(w)
    w['radius'] = float(r)
    for o in wheel:
        o.parent = w
    bpy.context.scene['open'] = 1
    K.export('car_' + key, title=sp['title'], group='Vozila', status='estimated')
    if look:
        picture(key, look, made, wheel, marks, r)
    return True


def picture(key, folder, made, wheel, marks, r):
    s = bpy.context.scene
    os.makedirs(folder, exist_ok=True)
    tint = {'car_paint': (.16, .2, .26), 'glass_car': (.02, .025, .03), 'car_head': (.6, .65, .7), 'car_tail': (.5, .01, .01), 'car_reverse': (.8, .8, .8), 'rubber': (.02, .02, .02)}
    for m in bpy.data.materials:
        b = m.node_tree.nodes['Principled BSDF']
        n = m.name.split('|')[0]
        if n in tint:
            b.inputs['Base Color'].default_value = (*tint[n], 1)
        b.inputs['Roughness'].default_value = {'car_paint': .22, 'glass_car': .05}.get(n, .4)
        b.inputs['Metallic'].default_value = 1 if n in ('chrome', 'aluminium', 'steel') else .4 if n == 'car_paint' else 0
        if n == 'glass_car':
            b.inputs['Alpha'].default_value = .55
    for e in marks:
        if e.name.startswith('wheel_'):
            for o in wheel:
                c = bpy.data.objects.new(o.name + e.name, o.data)
                s.collection.objects.link(c)
                k = e.location.z / r
                c.location = e.location
                c.scale = (-k if e.location.x < 0 else k, k, k)
    for o in wheel:
        o.hide_render = True
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    sky = nt.nodes.new('ShaderNodeTexSky')
    sky.sky_type = 'NISHITA'
    sky.sun_elevation = .7
    sky.sun_rotation = 2.6 + math.pi
    nt.links.new(sky.outputs[0], nt.nodes['Background'].inputs[0])
    nt.nodes['Background'].inputs[1].default_value = .3
    bpy.ops.mesh.primitive_plane_add(size=60)
    bpy.context.object.data.materials.append(K.mat('road', '#6d6e6c'))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    s.collection.objects.link(cam)
    s.camera = cam
    cam.data.lens = 60
    s.render.engine = 'BLENDER_EEVEE_NEXT'
    s.eevee.taa_render_samples = 16
    s.render.resolution_x, s.render.resolution_y = 720, 420
    s.view_settings.view_transform = 'AgX'
    L = max(o.dimensions.y for o in made)
    for k, (az, el, d) in enumerate([(145, 9, 1.95), (-35, 11, 1.95), (90, 2, 1.95), (180, 5, 1.35)]):
        a, e = math.radians(az), math.radians(el)
        c = Vector((0, 0, .32 * L * .45))
        p = c + Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e))) * L * d
        cam.location = p
        cam.rotation_euler = (c - p).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = os.path.join(folder, '%s-%d.png' % (key, k))
        bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
look = next((a[7:] for a in args if a.startswith('--look=')), None)
for key in [a for a in args if not a.startswith('--')] or list(CARS):
    print('CAR', key, flush=True)
    cook(key, look)
