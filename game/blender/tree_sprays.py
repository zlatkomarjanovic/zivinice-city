"""Leaf sprays for the tree kit, rendered from modelled twigs.

    blender -b --factory-startup --python-exit-code 1 -P blender/tree_sprays.py -- <out dir> [species ...]

One spray is 0.6 to 1.1 m of a real branch end: twig, side shoots, petioles and
every single leaf as a folded, drooping blade with its own tilt, colour and
damage. It is photographed straight down its face by an orthographic camera,
without light: albedo with the shade the leaves throw into each other, coverage,
and the normal of what is visible. Two sprays per species, 1024 px each, saved as
<species>_<n>_col.png and _nor.png. prepare-impostors.mjs packs them.

Blade colour is not painted flat: the mottling comes from the scanned leaves of
Poly Haven's tree_small_02 (CC0), the outline and the veins from the species.
"""
import bpy, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SCAN = os.path.normpath(os.path.join(HERE, '..', '..', 'Assets', 'oak', 'textures', 'tree_small_02_leaves_diff_1k.jpg'))
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['.']
OUT = os.path.abspath(args[0])
only = args[1:]
os.makedirs(OUT, exist_ok=True)
RES, BLADE = 1024, 512
TAU = 2 * math.pi


def lin(h):
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


# ------------------------------------------------------------------- blades
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fractal(n, seed, beta=1.7):
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)
    r = np.hypot(*np.meshgrid(f, f))
    r[0, 0] = 1
    s = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) / r ** beta
    s[0, 0] = 0
    a = np.real(np.fft.ifft2(s))
    return (a - a.min()) / (a.max() - a.min())


def scan_detail():
    """Relief of eight scanned blades, each brought to the unit square (v along the midrib)."""
    img = bpy.data.images.load(SCAN)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    lum = px.reshape(h, w, 4)[::-1, :, :3] @ np.array([.3, .59, .11])
    k = w / 600
    out = []
    # centre x, y, half length, half width, angle of the midrib (degrees, tip to the left)
    for x, y, a, b, t in [(66, 139, 40, 22, -14), (82, 222, 40, 23, -12), (70, 387, 40, 22, -27), (92, 465, 42, 21, -20),
                          (195, 274, 44, 23, 4), (205, 348, 43, 24, -7), (218, 556, 42, 23, -4), (177, 191, 28, 18, 14)]:
        u, v = np.meshgrid(np.linspace(-.9, .9, 128), np.linspace(-.92, .92, 128))
        c, s = math.cos(math.radians(t)), math.sin(math.radians(t))
        X = (x + c * v * a - s * u * b) * k
        Y = (y + s * v * a + c * u * b) * k
        p = lum[np.clip(Y, 0, h - 1).astype(int), np.clip(X, 0, w - 1).astype(int)]
        p = p / max(np.median(p), 1e-3)
        out.append(np.clip(p, .6, 1.5))
    return np.array(out)


def blade(kind, sp, seed, detail):
    """RGBA blade texture. Base at row 0, tip at the last row, midrib in the middle column."""
    n = BLADE
    y, x = np.meshgrid((np.arange(n) + .5) / n, ((np.arange(n) + .5) / n - .5) * 2, indexing='ij')
    ax = np.abs(x)
    rng = np.random.default_rng(seed)
    wob = (fractal(n, seed + 5, 2.0) - .5)
    u = np.clip(y, 1e-4, 1)
    teeth = lambda f, a: a * (1 - np.abs(((u * f + ax * f * .35) % 1) * 2 - 1))
    veins = np.zeros((n, n))
    if kind in ('palmate', 'plane'):
        # Lobes radiate from the petiole joint a little above the base.
        lobes = [(0, 1.0), (.80, .90), (-.80, .90), (1.62, .62), (-1.62, .62)]
        cy = .17
        X, Y = x * .56, (y - cy)
        th, r = np.arctan2(X, Y), np.hypot(X, Y)
        reach = np.zeros((n, n))
        sharp = 2.55 if kind == 'palmate' else 1.95
        for a, l in lobes:
            d = np.abs((th - a + math.pi) % TAU - math.pi)
            env = l * .80 * np.exp(-(d * sharp) ** 1.45) * (1 + .13 * np.maximum(0, 1 - np.abs(d - .27) / .085) * (1 if kind == 'palmate' else .75))
            reach = np.maximum(reach, env)
            along = r * np.cos(d)
            across = r * np.sin(d)
            veins += np.exp(-(across / (.0055 + .010 * np.clip(1 - along / .8, 0, 1))) ** 2) * (along > 0) * (d < 1)
            sec = np.abs(((along - across * 1.0) * 11) % 1 - .5) * 2
            veins += .33 * np.exp(-((1 - sec) / .10) ** 2) * (d < .5) * (across > .008)
        base = .37 if kind == 'palmate' else .43
        reach = np.maximum(reach, base * (1 - .55 * np.exp(-((np.abs(th) - math.pi) / .42) ** 2)))
        edge = reach * (1 + .10 * wob) - r
        mask = smooth(-.004, .004, edge)
    else:
        if kind == 'heart':
            w = np.sin(math.pi * u ** .52) ** .66 * np.where(u < .06, .80 + 3.3 * u, 1)
            w = np.where(u > .86, w * (1 - .42 * smooth(.86, .97, u)), w)
            w -= teeth(26, .045)
            rise, count = .62, 7
        elif kind == 'birch':
            w = np.where(u < .30, (u / .30) ** .62, 1 - ((u - .30) / .70) ** 1.12)
            w = np.clip(w, 0, 1) ** .95 - teeth(17, .10) - teeth(43, .035)
            rise, count = .72, 7
        elif kind == 'delta':
            w = np.where(u < .24, (u / .24) ** .55, (1 - (u - .24) / .76) ** .92)
            w = w - teeth(21, .05)
            rise, count = .60, 6
        elif kind == 'oak':
            env = np.sin(math.pi * np.clip(u, 0, 1) ** 1.35) ** .62
            w = env * (.70 + .30 * np.cos((u * 4.6 - ax * .55 - .32) * TAU)) + .02
            rise, count = .80, 5
        elif kind == 'lance':
            w = np.sin(math.pi * u ** .80) ** .95 - teeth(40, .06)
            rise, count = .55, 14
        elif kind == 'smooth':
            w = np.sin(math.pi * u ** .84) ** .78 + .018 * np.sin(u * 44)
            rise, count = .72, 9
        else:  # ovate, serrate: plum, apple
            w = np.sin(math.pi * u ** .80) ** .80 - teeth(30, .045)
            rise, count = .75, 7
        edge = w * (1 + .10 * wob) - ax
        mask = smooth(-.012, .012, edge) * smooth(0, .012, y) * smooth(1, .988, y)
        # Midrib and pinnate laterals that curve towards the tip.
        veins += np.exp(-(ax / (.018 + .028 * (1 - u))) ** 2)
        q = (u - rise * ax * .42 - .10 * ax ** 2) * count * 1.25 + .3 * (x > 0)
        line = np.abs((q % 1) - .5) * 2
        veins += .42 * np.exp(-((1 - line) / .085) ** 2) * smooth(.04, .10, ax) * (1 - .5 * ax)
    net = fractal(n, seed + 31, .75)
    d = detail[seed % len(detail)]
    yy, xx = np.clip((y * 127), 0, 127).astype(int), np.clip((x * .5 + .5) * 127, 0, 127).astype(int)
    mott = d[yy, xx]
    base, rib, spot = lin(sp['leaf']), lin(sp.get('rib', sp['leaf'])), lin(sp.get('dry', '#7a5a26'))
    tone = (.80 + .24 * fractal(n, seed + 2, 1.9) + .16 * (net - .5)) * (.45 + .55 * mott)
    rgb = base[None, None] * tone[..., None]
    v = np.clip(veins, 0, 1)[..., None]
    rgb = rgb * (1 - v * .40) + rib[None, None] * v * .40
    # A few blades carry a dry margin or a hole eaten into the edge.
    age = smooth(.50, .86, fractal(n, seed + 77, 2.1) + .30 * smooth(.20, 0, edge))
    rgb = rgb * (1 - age[..., None] * sp.get('burn', .3)) + spot[None, None] * age[..., None] * sp.get('burn', .3)
    bite = (fractal(n, seed + 99, 2.6) > .90) & (edge < .20)
    mask = mask * (1 - bite * sp.get('bite', 1.0))
    return np.dstack([np.clip(rgb, 0, 1), mask])


# ------------------------------------------------------------------- meshes
class Mesh:
    def __init__(s):
        s.v, s.f, s.uv, s.c, s.m, s.k = [], [], [], [], [], 0

    def add(s, verts, faces, uvs, col, mat):
        verts = np.asarray(verts, float)
        s.v.append(verts)
        s.f.append(np.asarray(faces, int) + s.k)
        s.uv.append(np.asarray(uvs, float))
        s.c.append(np.tile(np.asarray(col, float), (len(verts), 1)) if np.ndim(col) == 1 else np.asarray(col, float))
        s.m += [mat] * len(faces)
        s.k += len(verts)

    def build(s, mats):
        v, f = np.concatenate(s.v), np.concatenate(s.f)
        uv, c = np.concatenate(s.uv), np.concatenate(s.c)
        me = bpy.data.meshes.new('spray')
        me.from_pydata(v.tolist(), [], f.tolist())
        layer = me.uv_layers.new(name='uv')
        layer.data.foreach_set('uv', uv[f.ravel()].ravel())
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.hstack([c, np.ones((len(c), 1))]).ravel())
        for m in mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m)
        me.polygons.foreach_set('use_smooth', [True] * len(f))
        me.update()
        o = bpy.data.objects.new('spray', me)
        bpy.context.scene.collection.objects.link(o)
        return o


def unit(v):
    v = np.asarray(v, float)
    return v / max(np.linalg.norm(v), 1e-9)


def tube(mesh, pts, r0, r1, col, mat, sides=6):
    pts = np.asarray(pts, float)
    n = len(pts)
    v, uv = [], []
    ref = np.array([.31, .17, .93])
    for i in range(n):
        t = unit(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
        a = unit(np.cross(t, ref))
        b = np.cross(t, a)
        r = r0 + (r1 - r0) * i / max(n - 1, 1)
        for k in range(sides):
            h = k / sides * TAU
            v.append(pts[i] + r * (math.cos(h) * a + math.sin(h) * b))
            uv.append((.5, .5))
    f = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(n - 1) for k in range(sides)]
    mesh.add(v, f, uv, col, mat)


def leaf(mesh, at, direction, up, length, width, fold, droop, wave, col, slot, rng):
    """Blade grid of 7 x 9 points, folded on the midrib, drooping towards the tip."""
    d = unit(direction)
    side = unit(np.cross(d, up))
    n = np.cross(side, d)
    nu, nv = 7, 9
    us, vs = np.linspace(-1, 1, nu), np.linspace(0, 1, nv)
    twist = rng.uniform(-.35, .35)
    ph = rng.uniform(0, TAU)
    pts, uv = [], []
    ang = 0.
    p = np.asarray(at, float).copy()
    for j, v in enumerate(vs):
        if j:
            ang += droop / (nv - 1) * (.5 + v)
            p = p + (d * math.cos(ang) - n * math.sin(ang)) * length / (nv - 1)
        dd = d * math.cos(ang) - n * math.sin(ang)
        nn = np.cross(side, dd)
        tw = twist * v
        s2, n2 = side * math.cos(tw) + nn * math.sin(tw), nn * math.cos(tw) - side * math.sin(tw)
        for u in us:
            lift = abs(u) * math.sin(fold) - .10 * u * u + wave * math.sin(v * 9 + ph + (1.7 if u > 0 else 0)) * abs(u)
            pts.append(p + (s2 * u * math.cos(fold) + n2 * lift) * width * .5)
            uv.append((u * .5 + .5, v))
    f = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
    mesh.add(pts, f, uv, col, slot)
    return p


def curve(start, direction, length, bend, rng, n=9, sag=0.):
    p, d = np.asarray(start, float), unit(direction)
    pts, dirs = [p], [d]
    axis = np.array([-d[1], d[0], 0.])
    for i in range(n - 1):
        d = unit(d + axis * bend / n + rng.normal(size=3) * [.035, .035, .03] + np.array([0, 0, -sag / n]))
        p = p + d * length / (n - 1)
        pts.append(p)
        dirs.append(d)
    return np.array(pts), np.array(dirs)


def sample(pts, dirs, t):
    f = min(max(t, 0), 1) * (len(pts) - 1)
    i = min(int(f), len(pts) - 2)
    return pts[i] + (pts[i + 1] - pts[i]) * (f - i), dirs[i]


UP = np.array([0., 0., 1.])


def broadleaf(sp, seed):
    """Side shoots alternate or oppose along the main axis, every leaf turns its face to the light."""
    rng = np.random.default_rng(seed)
    S = sp['size']
    m = Mesh()
    stem = lin(sp.get('stem', '#5d5230'))
    L = sp['len']
    shoots = []
    main = curve((0, 0, 0), (rng.uniform(-.08, .08), 1, .02), S * .80, rng.uniform(-.35, .35), rng, 14)
    shoots.append((*main, S * .80, 1.))
    ns = sp.get('shoots', 6)
    for i in range(ns):
        t = .06 + .80 * (i + rng.uniform(-.2, .2)) / max(ns - 1, 1)
        p, d = sample(*main, t)
        s = 1 if (i % 2) else -1
        a = s * sp.get('angle', .85) * rng.uniform(.82, 1.18)
        q = np.array([d[0] * math.cos(a) + d[1] * math.sin(a), -d[0] * math.sin(a) + d[1] * math.cos(a), rng.uniform(-.18, .18)])
        l = S * sp.get('reach', .54) * (1 - .40 * t) * rng.uniform(.82, 1.12)
        c = curve(p, q, l, -s * rng.uniform(.0, .55), rng, 9, sp.get('sag', .25))
        shoots.append((*c, l, .62))
        if sp.get('sub') and l > L * 1.8:
            for g in range(sp['sub']):
                pp, dd = sample(*c, .35 + .4 * g / max(sp['sub'] - 1, 1))
                aa = (1 if g % 2 else -1) * rng.uniform(.6, .95)
                qq = np.array([dd[0] * math.cos(aa) + dd[1] * math.sin(aa), -dd[0] * math.sin(aa) + dd[1] * math.cos(aa), rng.uniform(-.2, .2)])
                ll = l * rng.uniform(.42, .62)
                shoots.append((*curve(pp, qq, ll, 0, rng, 7, .3), ll, .42))
    for pts, dirs, l, r in shoots:
        tube(m, pts, sp.get('twig', .0042) * r * (S / .9), .0012, stem, 0)
        step = sp['gap']
        n = max(2, int(l * (1 - .08) / step))
        for i in range(n + 1):
            t = .10 + .90 * i / n
            p, d = sample(pts, dirs, t)
            pairs = (-1, 1) if sp.get('opposite') else ((1 if i % 2 else -1),)
            if i == n:
                pairs = (0,)
            for s in pairs:
                size = rng.uniform(.70, 1.12) * (1 - .22 * abs(t - .55)) * (1. if i < n else .9)
                a = s * rng.uniform(.62, 1.12)
                q = np.array([d[0] * math.cos(a) + d[1] * math.sin(a), -d[0] * math.sin(a) + d[1] * math.cos(a), rng.uniform(-.30, .30)])
                petiole = L * sp.get('petiole', .35) * rng.uniform(.8, 1.25)
                foot = p + unit(q) * petiole + UP * rng.uniform(-.2, .5) * petiole
                tube(m, [p, (p + foot) / 2 + UP * petiole * .1, foot], .0011, .0008, stem * 1.25, 0, 4)
                face = unit(UP + rng.normal(size=3) * [.42, .42, .15] + .18 * np.array([q[0], q[1], 0]))
                v = rng.uniform(.78, 1.16)
                warm = rng.uniform(-.10, .16)
                tint = np.array([v * (1 + warm), v, v * (1 - warm * .8)])
                if rng.random() < sp.get('yellow', .02):
                    tint = np.array([2.6, 1.55, .7]) * rng.uniform(.7, 1.)
                q = q + np.array([0, 0, rng.uniform(-.30, .10)])
                if sp.get('leaflets'):
                    # Pinnate leaf: rachis with opposite leaflets and a terminal one.
                    k = sp['leaflets']
                    R = L * 2.7 * size
                    rp, rd = curve(foot, q, R, rng.uniform(-.4, .4), rng, 8, .55)
                    tube(m, rp, .0014, .0008, stem * 1.3, 0, 4)
                    for e in range(k):
                        te = .22 + .70 * e / max(k - 1, 1)
                        pe, de = sample(rp, rd, te)
                        for ss in (-1, 1):
                            b = ss * rng.uniform(.95, 1.25)
                            qe = np.array([de[0] * math.cos(b) + de[1] * math.sin(b), -de[0] * math.sin(b) + de[1] * math.cos(b), rng.uniform(-.35, .1)])
                            leaf(m, pe, qe, face, L * size * (.72 + .4 * te), L * sp['wide'] * size * (.72 + .4 * te), rng.uniform(.1, .4), rng.uniform(.2, .7), .05, tint * rng.uniform(.9, 1.1), 1 + rng.integers(3), rng)
                    leaf(m, rp[-1], rd[-1], face, L * size * 1.12, L * sp['wide'] * size * 1.1, .2, .4, .05, tint, 1 + rng.integers(3), rng)
                    continue
                leaf(m, foot, q, face, L * size, L * sp['wide'] * size, rng.uniform(.08, .50), rng.uniform(.15, sp.get('droop', .85)), sp.get('wave', .06), tint, 1 + rng.integers(3), rng)
        if sp.get('fruit') and rng.random() < sp.get('fruit_p', .6):
            p, d = sample(pts, dirs, rng.uniform(.3, .8))
            bpy_ball(m, p + np.array([rng.uniform(-.02, .02), 0, .012]), sp.get('fruit_r', .016), lin(sp['fruit']))
    return m


def bpy_ball(mesh, c, r, col):
    v, f = [], []
    n, k = 10, 7
    for j in range(k + 1):
        a = math.pi * j / k
        for i in range(n):
            b = TAU * i / n
            v.append(np.asarray(c) + r * np.array([math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)]))
    for j in range(k):
        for i in range(n):
            f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    mesh.add(v, f, [(.5, .5)] * len(v), col, 0)


def needles(m, pts, dirs, l, density, long, thick, base, rng, comb=0., forward=.75, start=0.):
    """Needles all around a shoot. comb flattens them into the plane of the spray."""
    n = max(3, int(l * density))
    v, f, c = [], [], []
    for i in range(n):
        t = start + (1 - start) * (i + rng.random()) / n
        p, d = sample(pts, dirs, t)
        a = rng.uniform(0, TAU)
        s = unit(np.cross(d, [.2, .1, .97]))
        o = s * math.cos(a) + np.cross(d, s) * math.sin(a) * (1 - comb)
        q = unit(unit(o) + d * forward * rng.uniform(.7, 1.3))
        ln = long * rng.uniform(.75, 1.15) * (1 - .35 * max(0, t - .8) / .2)
        w = unit(np.cross(q, [rng.normal(), rng.normal(), rng.normal() + 1.2])) * thick * .5
        k = len(v)
        mid = p + q * ln * .55
        v += [p - w * .7, p + w * .7, mid + w, mid - w, p + q * ln]
        f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4, k + 4)]
        col = base * rng.uniform(.62, 1.28)
        c += [col * .8] * 2 + [col] * 2 + [col * 1.15]
    f = [q for q in f]
    quads = [q for q in f if q[2] != q[3]]
    tris = [(q[0], q[1], q[2], q[2]) for q in f if q[2] == q[3]]
    # Degenerate quads are not allowed: give the tip its own fifth vertex.
    vv, cc, ff = list(v), list(c), list(quads)
    for a, b, t, _ in tris:
        vv.append(vv[t] + np.array([1e-6, 0, 0]))
        cc.append(cc[t])
        ff.append((a, b, t, len(vv) - 1))
    m.add(vv, ff, [(.5, .5)] * len(vv), np.array(cc), 0)


def conifer(sp, seed):
    rng = np.random.default_rng(seed)
    S = sp['size']
    m = Mesh()
    bark, green = lin(sp['stem']), lin(sp['leaf'])
    kind = sp['kind']
    main = curve((0, 0, 0), (rng.uniform(-.05, .05), 1, 0), S * .86, rng.uniform(-.25, .25), rng, 16)
    jobs = [(*main, S * .86, 1.)]
    n = sp['shoots']
    for i in range(n):
        t = .06 + .84 * (i + rng.uniform(-.25, .25)) / max(n - 1, 1)
        p, d = sample(*main, t)
        s = 1 if i % 2 else -1
        a = s * sp.get('angle', .9) * rng.uniform(.85, 1.15)
        q = np.array([d[0] * math.cos(a) + d[1] * math.sin(a), -d[0] * math.sin(a) + d[1] * math.cos(a), rng.uniform(-.25, .2)])
        l = S * sp.get('reach', .42) * (1 - .72 * t ** 1.3) * rng.uniform(.8, 1.15)
        c = curve(p, q, l, -s * rng.uniform(.1, .6), rng, 10, sp.get('sag', .4))
        jobs.append((*c, l, .55))
        k = int(l / sp.get('subgap', .055))
        for g in range(k):
            tt = .16 + .72 * (g + rng.uniform(-.2, .2)) / max(k - 1, 1)
            pp, dd = sample(*c, tt)
            aa = (1 if g % 2 else -1) * rng.uniform(.6, .95)
            qq = np.array([dd[0] * math.cos(aa) + dd[1] * math.sin(aa), -dd[0] * math.sin(aa) + dd[1] * math.cos(aa), rng.uniform(-.35, .1)])
            ll = l * sp.get('subreach', .42) * (1 - .6 * tt) * rng.uniform(.75, 1.2)
            if ll > .02:
                jobs.append((*curve(pp, qq, ll, 0, rng, 6, .35), ll, .3))
    for pts, dirs, l, r in jobs:
        if kind == 'scale':
            # Scale leaves clothe the shoot: a green knobbly cord that forks again.
            col = green * rng.uniform(.62, 1.22)
            tube(m, pts, .0030 * r + .0012, .0011, col, 0, 5)
            k = int(l / .0105)
            for g in range(k):
                t = .05 + .93 * (g + rng.random()) / k
                p, d = sample(pts, dirs, t)
                a = (1 if g % 2 else -1) * rng.uniform(.45, .8)
                q = np.array([d[0] * math.cos(a) + d[1] * math.sin(a), -d[0] * math.sin(a) + d[1] * math.cos(a), rng.uniform(-.35, .35)])
                ln = rng.uniform(.016, .034) * (1.15 - .5 * t)
                e = p + unit(q) * ln
                tube(m, [p, (p + e) / 2 + unit(d) * ln * .1, e], .0016, .0009, green * rng.uniform(.65, 1.4), 0, 4)
            continue
        tube(m, pts, .0045 * r, .0014, bark * rng.uniform(.8, 1.2), 0, 5)
        if kind == 'pine':
            needles(m, pts, dirs, l, sp['density'], sp['needle'], sp['thick'], green, rng, 0, .85, .45 if r < .9 else .55)
        else:
            needles(m, pts, dirs, l, sp['density'], sp['needle'], sp['thick'], green, rng, sp.get('comb', .4), sp.get('forward', .7))
    return m


# ------------------------------------------------------------------ species
# size is the side of the photographed square in metres, len and wide the blade.
SP = {
    'linden': dict(kind='heart', leaf='#55682a', rib='#93a05a', size=.80, len=.094, wide=.94, gap=.040, shoots=10, sub=3, petiole=.36, yellow=.03, burn=.40),
    'plane': dict(kind='plane', leaf='#58702e', rib='#a3ad68', size=1.00, len=.165, wide=1.16, gap=.066, shoots=9, sub=2, petiole=.36, burn=.25, wave=.09, yellow=.01),
    'maple': dict(kind='palmate', leaf='#46642a', rib='#8c9c55', size=.90, len=.135, wide=1.16, gap=.078, shoots=9, sub=2, opposite=True, petiole=.50, wave=.08, yellow=.01),
    'birch': dict(kind='birch', leaf='#66782f', rib='#98a55c', size=.62, len=.054, wide=.78, gap=.024, shoots=11, sub=3, petiole=.36, twig=.0026, yellow=.05, sag=.6),
    'oak': dict(kind='oak', leaf='#4c622a', rib='#8c9450', size=.82, len=.120, wide=.66, gap=.034, shoots=10, sub=3, petiole=.10, wave=.10),
    'beech': dict(kind='smooth', leaf='#4d6b2b', rib='#8fa058', size=.78, len=.086, wide=.66, gap=.032, shoots=10, sub=3, petiole=.15, wave=.08),
    'poplar': dict(kind='delta', leaf='#5a722f', rib='#a0ab62', size=.70, len=.072, wide=.94, gap=.030, shoots=11, sub=3, petiole=.55, angle=.70),
    'willow': dict(kind='lance', leaf='#74853f', rib='#a9b270', size=.95, len=.115, wide=.18, gap=.0125, shoots=11, sub=1, petiole=.10, angle=.40, reach=.80, droop=.5, twig=.0026, sag=.1),
    'walnut': dict(kind='smooth', leaf='#5b7532', rib='#a0ab5f', size=1.05, len=.115, wide=.50, gap=.095, shoots=6, leaflets=3, petiole=.45, twig=.0060, reach=.42),
    'plum': dict(kind='ovate', leaf='#4d6a2c', rib='#8b9a50', size=.58, len=.064, wide=.60, gap=.022, shoots=11, sub=3, petiole=.22, fruit='#3d2540', fruit_r=.015),
    'redplum': dict(kind='ovate', leaf='#4a2230', rib='#7d4350', dry='#6d3a26', size=.58, len=.060, wide=.62, gap=.021, shoots=11, sub=3, petiole=.22, stem='#3c2a26'),
    'apple': dict(kind='ovate', leaf='#566f35', rib='#93a25c', size=.60, len=.074, wide=.64, gap=.027, shoots=10, sub=3, petiole=.28, fruit='#8a4a2c', fruit_r=.017, fruit_p=.28),
    # Open like a real bough end: shoots with sky between them, or a card of it reads as one solid leaf.
    'spruce': dict(kind='needle', leaf='#3b5230', stem='#5d4a34', size=.88, shoots=17, reach=.60, density=1000, needle=.026, thick=.0031, subgap=.060, subreach=.46, comb=.30, forward=.75, angle=.98, sag=.25),
    'pine': dict(kind='pine', leaf='#4a5c33', stem='#5e4932', size=.80, shoots=14, reach=.50, density=620, needle=.072, thick=.0025, subgap=.075, subreach=.60, angle=.80),
    'thuja': dict(kind='scale', leaf='#4b6430', stem='#4b6430', size=.52, shoots=24, reach=.50, subgap=.017, subreach=.52, angle=.75, sag=.1),
    'juniper': dict(kind='needle', leaf='#56694c', stem='#5a4630', size=.62, shoots=22, reach=.48, density=1100, needle=.013, thick=.0025, subgap=.026, subreach=.52, comb=.1, forward=1.1, angle=.65),
}


# ---------------------------------------------------------------- rendering
def emission(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    colour, alpha = build(nt)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(colour, em.inputs[0])
    if alpha is None:
        nt.links.new(em.outputs[0], out.inputs[0])
        return m
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(alpha, mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def times(nt, a, b):
    n = nt.nodes.new('ShaderNodeVectorMath')
    n.operation = 'MULTIPLY'
    nt.links.new(a, n.inputs[0])
    nt.links.new(b, n.inputs[1])
    return n.outputs[0]


def shade(nt, floor):
    """The depth of the foliage above a point, from the ambient occlusion node."""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 12
    ao.inputs['Distance'].default_value = .11
    ramp = nt.nodes.new('ShaderNodeMapRange')
    ramp.inputs[3].default_value = floor
    ramp.inputs[4].default_value = 1.
    nt.links.new(ao.outputs['AO'], ramp.inputs[0])
    return ramp.outputs[0]


def texture(nt, img):
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = img
    t.extension = 'CLIP'
    return t


def materials(images, colour):
    out = []
    for img in images:
        def build(nt):
            alpha = None
            if img is not None:
                t = texture(nt, img)
                alpha = t.outputs[1]
            if colour:
                c = nt.nodes.new('ShaderNodeVertexColor')
                c.layer_name = 'Col'
                col = c.outputs[0]
                if img is not None:
                    col = times(nt, t.outputs[0], col)
                    # The underside is paler and duller than the face.
                    geo = nt.nodes.new('ShaderNodeNewGeometry')
                    back = nt.nodes.new('ShaderNodeMix')
                    back.data_type = 'RGBA'
                    nt.links.new(geo.outputs['Backfacing'], back.inputs[0])
                    nt.links.new(col, back.inputs[6])
                    pale = nt.nodes.new('ShaderNodeMix')
                    pale.data_type = 'RGBA'
                    pale.inputs[0].default_value = .30
                    pale.inputs[7].default_value = (.16, .20, .10, 1)
                    nt.links.new(col, pale.inputs[6])
                    nt.links.new(pale.outputs[2], back.inputs[7])
                    col = back.outputs[2]
                return times(nt, col, shade(nt, .42)), alpha
            geo = nt.nodes.new('ShaderNodeNewGeometry')
            half = nt.nodes.new('ShaderNodeVectorMath')
            half.operation = 'MULTIPLY_ADD'
            half.inputs[1].default_value = (.5, .5, .5)
            half.inputs[2].default_value = (.5, .5, .5)
            nt.links.new(geo.outputs['Normal'], half.inputs[0])
            return half.outputs[0], alpha
        out.append(emission('m', build))
    return out


def picture(arr, name):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    img.alpha_mode = 'CHANNEL_PACKED'
    img.pixels.foreach_set(arr.astype(np.float32).ravel())
    img.update()
    return img


def camera(size):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = False
    s.cycles.transparent_max_bounces = 24
    s.cycles.max_bounces = 0
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = RES
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.image_settings.color_depth = '16'
    s.render.filter_size = 1.1
    s.world = bpy.data.worlds.new('w')
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = size
    o = bpy.data.objects.new('c', cam)
    o.location = (0, size * .5, 3)
    s.collection.objects.link(o)
    s.camera = o


for name, sp in SP.items():
    if only and name not in only:
        continue
    for n in range(2):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        camera(sp['size'])
        seed = 41 + 7 * list(SP).index(name) + 101 * n
        flat = sp['kind'] in ('needle', 'pine', 'scale')
        images = [None]
        if not flat:
            detail = scan_detail()
            images += [picture(blade(sp['kind'], sp, seed + 13 * k, detail), 'b%d' % k) for k in range(3)]
        mesh = conifer(sp, seed) if flat else broadleaf(sp, seed)
        # Fill the frame in both directions and stay inside it.
        v = np.concatenate(mesh.v)
        k = np.array([sp['size'] * .492 / np.abs(v[:, 0]).max(), sp['size'] * .985 / v[:, 1].max(), 1.])
        k[2] = min(k[0], k[1])
        mesh.v = [np.maximum(a * k, [-9, .002, -9]) for a in mesh.v]
        for tag, colour in (('col', True), ('nor', False)):
            for o in [o for o in bpy.data.objects if o.type == 'MESH']:
                bpy.data.objects.remove(o)
            mesh.build(materials(images, colour))
            s = bpy.context.scene
            s.cycles.samples = 48 if colour else 24
            s.view_settings.view_transform = 'Standard' if colour else 'Raw'
            s.render.filepath = os.path.join(OUT, '%s_%d_%s.png' % (name, n, tag))
            bpy.ops.render.render(write_still=True)
        print('SPRAY', name, n, 'scale %.2f %.2f' % (k[0], k[1]), len(v), 'points', flush=True)
