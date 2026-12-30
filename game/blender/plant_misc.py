"""Garden plants (kit prefix plant_): trimmed hedge pieces, rose bush, balcony flower box.

plant_hedge_1m      1.0 m long x 0.6 m deep x 1.0 m high privet hedge, tileable along X (ends open)
plant_hedge_corner  L-shaped corner piece, arms along +X and +Y, 1.0 m each beyond the corner square
plant_rose_a        rose bush 1.1 m with pink blooms
plant_flowerbox     0.9 m balcony box with red geraniums
Visual estimates (status estimated).
"""
import os, sys, math, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import tree_core as C
from tree_core import *

mass_mat = None
LEAVES = {
    'privet': dict(leaf='#3a6a2c', sprig='ovate', lw=(62, 40), nleaf=8, fill=6.0, veins=3),
    'rose': dict(leaf='#3f6e30', sprig='ovate', lw=(70, 42), nleaf=7, fill=3.5, fruit='#d0587a', fruit_n=7, fruit_r=17, veins=4),
    'geranium': dict(leaf='#3f7a34', sprig='cordate', lw=(78, 82), nleaf=6, fill=3.5, fruit='#c8202c', fruit_n=9, fruit_r=22, veins=5),
}


def card(soup, pos, normal, size, rng, ao, var=0, variants=2, spin=True):
    n = Vector(normal).normalized()
    up = Z if abs(n.z) < .9 else Vector((1, 0, 0))
    side = n.cross(up).normalized()
    up2 = side.cross(n).normalized()
    a = rng.uniform(0, math.tau) if spin else 0
    s2 = side * math.cos(a) + up2 * math.sin(a)
    u2 = n.cross(s2).normalized()
    h = size * .5
    pts = [pos - s2 * h - u2 * h, pos + s2 * h - u2 * h, pos + s2 * h + u2 * h, pos - s2 * h + u2 * h]
    tint = (min(1, ao * rng.uniform(.95, 1.05)), min(1, ao), min(1, ao * rng.uniform(.9, 1)))
    u0, u1 = var / variants, (var + 1) / variants
    ids = [soup.vert(p, tint, n) for p in pts]
    soup.face(ids, [(u0, 0), (u1, 0), (u1, 1), (u0, 1)])


def make(name, title, kind, builder, seed=5, lod_cards=.4):
    global mass_mat
    K.reset()
    mass_mat = textured('hedge_mass', make_image('hedge_mass', mass_texture()), vcol=True, rough=.95)
    for nd in mass_mat.node_tree.nodes:
        if nd.type == 'BSDF_PRINCIPLED':
            nd.inputs['Specular IOR Level'].default_value = 0.0
    sp = dict(LEAVES[kind])
    img = make_image('leaf_' + kind, atlas(sp, seed))
    leaf_m = textured('leaf_' + kind, img, vcol=True, cutout=True, rough=.7)
    core_m = flat_material('leaf_flat|#' + sp['leaf'].lstrip('#'), sp['leaf'])
    parts = builder(leaf_m, core_m, 1.0)
    low = builder(leaf_m, core_m, lod_cards)
    K.lods([parts, low])
    path = K.export(name, title=title, group='Biljke', status='estimated')
    C.mask_alpha(path)


def hedge_noise(x, y):
    """Smooth irregularity, periodic with period 1 in x so hedge pieces tile along their length."""
    tp = math.tau
    return (math.sin(tp * (2 * x) + y * 9.1) * .5 + math.sin(tp * (3 * x) + y * 17.3 + 1.7) * .3
            + math.sin(tp * x + y * 5.3 + 4.1) * .35) / 1.15


def mass_texture(seed=4, n=256):
    """Opaque, densely packed privet leaves (no gaps) for the hedge surface."""
    rng = random.Random(seed)
    base = np.clip(srgb('#3b6a28') * np.array([1.1, 1.0, .75]), 0, 1)
    cv = Canvas(n, n, base * .55)
    cv.a[:] = 1
    for i in range(700):
        x, y = rng.uniform(0, n), rng.uniform(0, n)
        sh = rng.uniform(.45, 1.25) * (.7 + .5 * (i / 700))
        cv.stamp(x, y, rng.uniform(-math.pi, math.pi), 30 * rng.uniform(.8, 1.2), 17, base, h_ovate, shade=sh, veins=3)
    img = cv.rgba()
    img[..., 3] = 1
    return img


def wall(soup, o, U, V, nu, nv, nrm, rng, top_drop=.045, tex_scale=2.6):
    """Subdivided wall of the hedge from origin o, along U (length) and V (height), with leafy irregularity."""
    ids = []
    nrm = Vector(nrm).normalized()
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            p = o + U * u + V * v
            bump = .022 * hedge_noise(p.x, p.y) + .012 * math.sin(p.z * 31 + p.x * 13 + p.y * 7)
            p = p + nrm * bump
            if v > .85:
                t = (v - .85) / .15
                p.z -= top_drop * t * t + .02 * hedge_noise(p.x * 1.3, p.y * 1.3) * t
            sh = .8 + .25 * v
            nn = (nrm + Vector((0, 0, .45 * v))).normalized()
            ids.append(soup.vert(p, (sh, sh, sh), nn))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            quad = (ids[a], ids[a + 1], ids[a + nu + 2], ids[a + nu + 1])
            if U.cross(V).dot(nrm) < 0:
                quad = (ids[a], ids[a + nu + 1], ids[a + nu + 2], ids[a + 1])
            uvq = ([((i) / nu * U.length * tex_scale, j / nv * V.length * tex_scale),
                       ((i + 1) / nu * U.length * tex_scale, j / nv * V.length * tex_scale),
                       ((i + 1) / nu * U.length * tex_scale, (j + 1) / nv * V.length * tex_scale),
                       ((i) / nu * U.length * tex_scale, (j + 1) / nv * V.length * tex_scale)])
            if U.cross(V).dot(nrm) < 0:
                uvq = [uvq[0], uvq[3], uvq[2], uvq[1]]
            soup.face(quad, uvq)


def topface(soup, x0, x1, y0, y1, h, rng, tex_scale=2.6):
    nu, nv = max(2, int((x1 - x0) / .1)), max(2, int((y1 - y0) / .1))
    ids = []
    for j in range(nv + 1):
        for i in range(nu + 1):
            x, y = x0 + (x1 - x0) * i / nu, y0 + (y1 - y0) * j / nv
            z = h + .03 * hedge_noise(x * 1.3, y * 1.3)
            ids.append(soup.vert((x, y, z), (1.05, 1.05, 1.05), (0, 0, 1)))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            u0, u1 = (x0 + (x1 - x0) * i / nu) * tex_scale, (x0 + (x1 - x0) * (i + 1) / nu) * tex_scale
            v0, v1 = (y0 + (y1 - y0) * j / nv) * tex_scale, (y0 + (y1 - y0) * (j + 1) / nv) * tex_scale
            soup.face((ids[a], ids[a + 1], ids[a + nu + 2], ids[a + nu + 1]), [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def fringe(soup, surfaces, rng, density, size=.15):
    """Small alpha leaf cards lying within about 4 cm of the surface, so the silhouette is leafy not smooth."""
    for (o, U, V, nrm, n) in surfaces:
        nrm = Vector(nrm).normalized()
        for _ in range(int(n * density)):
            p = o + U * rng.random() + V * rng.random()
            p = p + nrm * .015
            tilt = nrm + Vector((rng.uniform(-.5, .5), rng.uniform(-.5, .5), rng.uniform(-.2, .5)))
            card(soup, p, tilt, size * rng.uniform(.8, 1.2), rng, rng.uniform(.8, 1.05), rng.randrange(2))


def hedge(kind):
    def build(leaf_m, core_m, density):
        rng = random.Random(3)
        H = 1.0
        mass, cards = Soup(), Soup()
        fr = []
        nu = lambda L: max(3, int(L / .1 * (1 if density >= 1 else .5)))
        nv = 9 if density >= 1 else 4
        def w(o, U, V, nrm):
            wall(mass, o, U, V, nu(U.length), nv, nrm, rng)
            fr.append((o, U, V, nrm, U.length * 1.0 * 150))
        X, Y, Zv = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, H))
        if kind == '1m':
            w(Vector((-.5, -.3, 0)), X * 1.0, Zv, (0, -1, 0))
            w(Vector((.5, .3, 0)), -X * 1.0, Zv, (0, 1, 0))
            topface(mass, -.5, .5, -.3, .3, H, rng)
            fr.append((Vector((-.5, -.3, H)), X * 1.0, Y * .6, (0, 0, 1), 220))
        else:
            # L: arm A along +X (y -.3..+.3), arm B along +Y (x -.3..+.3), open ends at x=1 and y=1.
            w(Vector((-.3, -.3, 0)), X * 1.3, Zv, (0, -1, 0))          # outer south of arm A
            w(Vector((.3, .3, 0)), X * .7, Zv, (0, 1, 0))             # inner north of arm A (from x=.3 to 1.0)
            w(Vector((.3, 1.0, 0)), -Y * .7, Zv, (1, 0, 0))           # inner east of arm B
            w(Vector((-.3, .3, 0)), -X * 0 + Y * .7, Zv, (-1, 0, 0))  # outer west of arm B
            w(Vector((-.3, -.3, 0)), Y * .6, Zv, (-1, 0, 0))          # outer west of the corner square
            topface(mass, -.3, 1.0, -.3, .3, H, rng)
            topface(mass, -.3, .3, .3, 1.0, H, rng)
            fr.append((Vector((-.3, -.3, H)), X * 1.3, Y * .6, (0, 0, 1), 260))
            fr.append((Vector((-.3, .3, H)), X * .6, Y * .7, (0, 0, 1), 130))
        fringe(cards, fr, rng, density)
        return [mass.build('mass', mass_mat), cards.build('fringe', leaf_m)]
    return build


def rose(leaf_m, core_m, density):
    rng = random.Random(11)
    soup = Soup()
    wood = Soup()
    bark = None
    n = int(150 * density)
    for k in range(n):
        a = rng.uniform(0, math.tau)
        r = .45 * rng.random() ** .6
        z = .15 + .85 * rng.random() ** .8
        p = Vector((math.cos(a) * r, math.sin(a) * r, z * (1 - .35 * (r / .45) ** 2)))
        nrm = Vector((math.cos(a), math.sin(a), .5))
        ao = .45 + .6 * (r / .45) ** .7
        card(soup, p, nrm, rng.uniform(.18, .28), rng, ao, rng.randrange(2))
    core = Soup()
    for i in range(6):
        a = i * 1.05
        br = Br([Vector((0, 0, 0)), Vector((math.cos(a) * .15, math.sin(a) * .15, .5)), Vector((math.cos(a) * .35, math.sin(a) * .35, .9))],
                [.012, .008, .004], 1, 1.0)
        tube(core, br, 4, 1, True, lambda p, h: (.5, .4, .3), 1.0)
    return [core.build('canes', core_m), soup.build('cards', leaf_m)]


def flowerbox(leaf_m, core_m, density):
    rng = random.Random(21)
    box = Soup()
    x0, x1, y0, y1, z0, z1 = -.45, .45, -.1, .1, 0, .17
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    ids = [box.vert(p, (.55, .4, .3), n) for p, n in zip(v, [(-1, -1, 0)] * 4 + [(-1, -1, 1)] * 4)]
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        box.face((ids[a], ids[b], ids[b + 4], ids[a + 4]), [(0, 0)] * 4)
    box.face((ids[0], ids[3], ids[2], ids[1]), [(0, 0)] * 4)
    soil = Soup()
    sid = [soil.vert((x, y, z1 - .02), (.25, .2, .15), (0, 0, 1)) for x, y in ((x0 + .01, y0 + .01), (x1 - .01, y0 + .01), (x1 - .01, y1 - .01), (x0 + .01, y1 - .01))]
    soil.face(tuple(sid), [(0, 0)] * 4)
    cards = Soup()
    for _ in range(int(70 * density)):
        p = Vector((rng.uniform(x0 + .04, x1 - .04), rng.uniform(y0 + .02, y1 - .02), z1 + rng.uniform(.04, .26)))
        card(cards, p, Vector((rng.uniform(-.4, .4), rng.uniform(-.6, .1), 1)), rng.uniform(.15, .22), rng, rng.uniform(.7, 1.0), rng.randrange(2))
    return [box.build('box', K.mat('wood_painted|#6b4a32')),
            soil.build('soil', K.mat('earth|#3a2d22')), cards.build('flowers', leaf_m)]


make('plant_hedge_1m', 'Živa ograda 1 m', 'privet', hedge('1m'))
make('plant_hedge_corner', 'Živa ograda ugao', 'privet', hedge('corner'))
make('plant_rose_a', 'Ruža', 'rose', rose)
make('plant_flowerbox', 'Sanduk za cvijeće', 'geranium', flowerbox)
