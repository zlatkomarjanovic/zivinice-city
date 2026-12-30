"""Procedural tree authoring core for the nature workstream (kit prefix tree_, plant_).

A real branching skeleton is grown level by level (trunk, limbs, branches, twigs),
skinned with tapering tube geometry and bark UVs, then dressed with alpha-tested
leaf-sprig cards. Leaf and bark textures are painted here procedurally (numpy),
so no third-party image is used. All numbers are visual estimates (status
estimated), tuned to the common trees of north-eastern Bosnia.
"""
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import zvkit as K

Z = Vector((0, 0, 1))


# ---------------------------------------------------------------- textures
def srgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def tile_noise(n, seed, ax=1.0, ay=1.0, beta=1.6):
    """Tileable fractal noise 0..1. ax, ay stretch the spectrum (large ax = fine detail along x)."""
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f * ax, f * ay)
    r = np.sqrt(fx ** 2 + fy ** 2)
    r[0, 0] = 1
    spec = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) / r ** beta
    spec[0, 0] = 0
    a = np.real(np.fft.ifft2(spec))
    a -= a.min()
    return a / max(a.max(), 1e-9)


class Canvas:
    def __init__(s, w, h, base):
        s.w, s.h = w, h
        s.rgb = np.tile(np.asarray(base, float), (h, w, 1))
        s.a = np.zeros((h, w))

    def stamp(s, cx, cy, ang, L, W, col, half, mid=None, shade=1.0, veins=0, lobes=None):
        """Paint one leaf. ang measured from up (screen -y). half(u) gives half width fraction."""
        r = int(L * 1.15 + W + 3)
        x0, x1, y0, y1 = max(0, int(cx - r)), min(s.w, int(cx + r)), max(0, int(cy - r)), min(s.h, int(cy + r))
        if x1 <= x0 or y1 <= y0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1]
        dx, dy = xx - cx, yy - cy
        sa, ca = math.sin(ang), math.cos(ang)
        u = (dx * sa - dy * ca) / L
        p = (dx * ca + dy * sa) / (W / 2)
        if lobes:
            m = lobes(u, p)
        else:
            m = (u > 0) & (u < 1) & (np.abs(p) < half(np.clip(u, 0, 1)))
        if not m.any():
            return
        c = np.asarray(col, float) * shade
        shade_map = 1 + .18 * (np.clip(u, 0, 1) - .5) - .10 * np.abs(p)
        vein = np.zeros_like(u)
        if veins:
            vein = .13 * np.exp(-(p / .09) ** 2) * (u > 0)
            side = np.abs(((u * veins * 1.7) % 1) - .5 * np.abs(p) * 3 % 1)
            vein += .06 * np.exp(-((((u - np.abs(p) * .5) * veins) % 1 - .5) / .08) ** 2) * (np.abs(p) < 1)
        out = np.clip(c[None, None, :] * shade_map[..., None] + vein[..., None] * (1 - c) * .9, 0, 1)
        sub = s.rgb[y0:y1, x0:x1]
        sub[m] = out[m]
        s.a[y0:y1, x0:x1][m] = 1

    def line(s, x0, y0, x1, y1, w, col):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 1.5) + 2
        for i in range(n + 1):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            xa, xb, ya, yb = int(x - w), int(x + w) + 1, int(y - w), int(y + w) + 1
            xa, ya = max(0, xa), max(0, ya)
            if xb <= xa or yb <= ya or xa >= s.w or ya >= s.h:
                continue
            yy, xx = np.mgrid[ya:min(s.h, yb), xa:min(s.w, xb)]
            m = (xx - x) ** 2 + (yy - y) ** 2 <= w * w
            s.rgb[ya:min(s.h, yb), xa:min(s.w, xb)][m] = col
            s.a[ya:min(s.h, yb), xa:min(s.w, xb)][m] = 1

    def disc(s, cx, cy, r, col, shade=1.0):
        xa, xb, ya, yb = max(0, int(cx - r - 1)), min(s.w, int(cx + r + 2)), max(0, int(cy - r - 1)), min(s.h, int(cy + r + 2))
        yy, xx = np.mgrid[ya:yb, xa:xb]
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
        m = d < 1
        lit = (1.1 - .45 * d)[..., None]
        s.rgb[ya:yb, xa:xb][m] = np.clip(np.asarray(col) * lit * shade, 0, 1)[m]
        s.a[ya:yb, xa:xb][m] = 1

    def rgba(s):
        # Transparent texels keep the mean leaf colour so mip levels do not fringe dark.
        m = s.a > .5
        mean = s.rgb[m].mean(0) if m.any() else s.rgb.mean((0, 1))
        rgb = np.where(m[..., None], s.rgb, mean[None, None, :])
        return np.dstack([rgb, (s.a > .5).astype(float)])


def h_ovate(u):
    return np.sin(np.pi * u ** .72) ** .85 * .98


def h_cordate(u):
    return np.sin(np.pi * u ** .6) ** .8 * (1 + .12 * (1 - u))


def h_lance(u):
    return np.sin(np.pi * u ** .85) * .52


def h_narrow(u):
    return np.sin(np.pi * u ** .9) * .22


def h_needle(u):
    return (1 - u) ** .5 * .5


def make_lobed(n, spread, depth, base=.22):
    """Palmate or pinnate lobed leaf mask in (u, p) leaf frame."""
    def mask(u, p):
        x = p * .5
        y = u - .42
        rho = np.sqrt(x * x + (y * .85) ** 2) / .5
        phi = np.arctan2(x, y)
        lobe = np.zeros_like(rho)
        for k in range(n):
            a = (k - (n - 1) / 2) * spread
            lobe = np.maximum(lobe, np.exp(-((phi - a) / (spread * .38)) ** 2))
        edge = base + (1 - base) * lobe
        edge = edge * (1 - depth) + depth * edge ** 1.0 * (1 + .12 * np.cos(phi * n * 3))
        return (rho < edge * .98) & (u > -.02) & (u < 1.02)
    return mask


def draw_sprig(kind, sp, seed, size=512, tall=512):
    """One twig with leaves, base at the bottom centre. Returns (h, w, 4) array."""
    rng = random.Random(seed)
    base = np.clip(srgb(sp['leaf']) * np.array([1.14, 1.0, .72]), 0, 1)   # olive, never teal under blue sky light
    cv = Canvas(size, tall, base)
    cx0 = size / 2
    sway = rng.uniform(-.1, .1)
    kindk = sp['sprig']
    stem_col = srgb(sp.get('stem', '#4f5a2c'))
    if kindk in ('needle_fan', 'needle_pine', 'scale'):
        # Conifer spray
        n_side = {'needle_fan': 34, 'needle_pine': 12, 'scale': 30}[kindk]
        top = tall * .94
        cv.line(cx0, tall * .98, cx0 + sway * 40, tall * .06, 2.2, stem_col * .8)
        for i in range(n_side):
            t = i / n_side
            y = tall * .95 - t * tall * .86
            x = cx0 + sway * 40 * t
            reach = (1 - t * .7) * size * .46
            for side in (-1, 1):
                a = side * rng.uniform(.8, 1.15) + (-.25 if kindk == 'needle_fan' else -.55)
                cv.line(x, y, x + math.sin(a) * reach, y - math.cos(a) * reach * .55 + reach * .12, 1.3, stem_col)
                if kindk == 'needle_fan':
                    for j in range(7):
                        tt = .2 + .8 * j / 7
                        px, py = x + math.sin(a) * reach * tt, y - math.cos(a) * reach * .55 * tt + reach * .12 * tt
                        for sd in (-1, 1):
                            cv.stamp(px, py, a + sd * 1.2 + math.pi * .0, 15 + 5 * rng.random(), 3.2, base, h_needle,
                                     shade=rng.uniform(.7, 1.15))
                elif kindk == 'needle_pine':
                    for j in range(5):
                        tt = .3 + .7 * j / 5
                        px, py = x + math.sin(a) * reach * tt, y - math.cos(a) * reach * .55 * tt + reach * .12 * tt
                        for sd in (-.18, .18):
                            cv.stamp(px, py, a + sd, 64 + 14 * rng.random(), 3.0, base, h_needle,
                                     shade=rng.uniform(.75, 1.2))
                else:
                    for j in range(5):
                        tt = .15 + .85 * j / 5
                        px, py = x + math.sin(a) * reach * tt, y - math.cos(a) * reach * .55 * tt + reach * .12 * tt
                        cv.stamp(px, py, a + rng.uniform(-.5, .5), 26 + 14 * rng.random(), 15, base,
                                 h_ovate, shade=rng.uniform(.72, 1.15))
        return cv.rgba()
    # Broadleaf twig: alternate leaves along a stem
    L, W = sp['lw']
    L, W = L * .66, W * .66
    nleaf = int(sp['nleaf'] * 1.3)
    cv.line(cx0, tall * .99, cx0 + sway * tall * .3, tall * .05, 2.4, stem_col)
    shape = {'ovate': h_ovate, 'cordate': h_cordate, 'lance': h_lance, 'narrow': h_narrow}.get(kindk)
    lobes = sp.get('lobes')
    # Backing layer: overlapping darker leaves in every direction so the card reads as foliage mass.
    for i in range(int(nleaf * sp.get('fill', 4.2))):
        x = size * rng.uniform(.14, .86)
        y = tall * rng.uniform(.14, .9)
        ang = rng.uniform(-math.pi, math.pi)
        sz = rng.uniform(.8, 1.0)
        cv.stamp(x, y, ang, L * sz * .92, W * sz * .92, base, shape or h_ovate, shade=rng.uniform(.58, .9),
                 veins=sp.get('veins', 6), lobes=lobes)
    for i in range(nleaf):
        t = (i + .5) / nleaf
        y = tall * .93 - t * tall * .84
        x = cx0 + sway * tall * .3 * t
        side = 1 if i % 2 else -1
        spread = sp.get('spread', 1.0)
        ang = side * (spread * (.85 - .35 * t)) + rng.uniform(-.2, .2) + sp.get('droop', 0) * side
        sz = (1.05 - .45 * t) * rng.uniform(.88, 1.12)
        cv.stamp(x, y, ang, L * sz, W * sz, base, shape or h_ovate, shade=rng.uniform(.74, 1.2),
                 veins=sp.get('veins', 6), lobes=lobes)
        cv.line(x, y, x + math.sin(ang) * L * sz * .12, y - math.cos(ang) * L * sz * .12, 1.1, stem_col)
    tip = sp.get('tip', 1.0)
    cv.stamp(cx0 + sway * tall * .3, tall * .1, 0, L * .9 * tip, W * .9 * tip, base, shape or h_ovate, shade=1.1,
             veins=sp.get('veins', 6), lobes=lobes)
    if sp.get('fruit'):
        fr = srgb(sp['fruit'])
        for i in range(sp.get('fruit_n', 3)):
            cv.disc(cx0 + rng.uniform(-60, 60), tall * rng.uniform(.3, .8), sp.get('fruit_r', 10), fr)
    return cv.rgba()


def atlas(sp, seed, variants=2):
    """Two sprigs side by side in one 512x512 texture (each 256 wide)."""
    tiles = [draw_sprig(sp['sprig'], sp, seed + 17 * v) for v in range(variants)]
    return np.concatenate(tiles, axis=1)


def bark_texture(kind, n=256, seed=3):
    if kind == 'birch':
        a = tile_noise(n, seed, 1.0, 5.0, 1.3)   # elongated across x: horizontal streaks
        b = tile_noise(n, seed + 1, 2.0, 7.0, 1.0)
        lent = (b > .74).astype(float) * (a > .35)
        col = srgb('#d6d2c6')[None, None, :] * (.86 + .22 * a[..., None])
        col = col * (1 - lent[..., None] * .88) + srgb('#2a2622')[None, None, :] * lent[..., None] * .88
        return np.clip(col, 0, 1)
    if kind == 'pine':
        a = tile_noise(n, seed, 4.0, 1.0, 1.5)
        r = 1 - np.abs(2 * tile_noise(n, seed + 2, 5.0, 1.2, 1.3) - 1)
        col = srgb('#6e4a32') * (.55 + .7 * r[..., None]) * (.8 + .4 * a[..., None])
        return np.clip(col, 0, 1)
    if kind == 'plane':
        a = tile_noise(n, seed, 2.0, 2.0, 1.6)
        b = tile_noise(n, seed + 3, 3.5, 3.5, 1.2)
        pale, olive, grey = srgb('#cfc9b4'), srgb('#8f9270'), srgb('#7b7468')
        t1 = np.clip((a - .35) * 4, 0, 1)[..., None]
        t2 = np.clip((b - .5) * 5, 0, 1)[..., None]
        col = grey[None, None, :] * (1 - t1) + pale[None, None, :] * t1
        col = col * (1 - t2 * .6) + olive[None, None, :] * t2 * .6
        return np.clip(col * (.88 + .2 * tile_noise(n, seed + 9, 6, 6, 1.0)[..., None]), 0, 1)
    if kind == 'smooth':
        a = tile_noise(n, seed, 3.0, 1.0, 1.8)
        return np.clip(srgb('#8d8a80')[None, None, :] * (.84 + .3 * a[..., None]), 0, 1)
    a = tile_noise(n, seed, 4.5, 1.0, 1.55)
    r = 1 - np.abs(2 * tile_noise(n, seed + 5, 6.0, 1.2, 1.35) - 1)
    r = r ** 1.6
    dark, light = srgb('#2f2923'), srgb('#7a6f62')
    col = dark + (light - dark) * (.25 + .75 * r[..., None]) * (.75 + .5 * a[..., None])
    return np.clip(col, 0, 1)


def make_image(name, arr, jpeg=False):
    h, w = arr.shape[:2]
    rgba = arr if arr.shape[2] == 4 else np.dstack([arr, np.ones((h, w))])
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(rgba[::-1].astype(np.float32).ravel())
    img.file_format = 'JPEG' if jpeg else 'PNG'
    img.pack()
    return img


# --------------------------------------------------------------- materials
def textured(name, img, vcol=True, cutout=False, rough=.85, tint=None, key=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = rough
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    last = tex.outputs['Color']
    if vcol:
        cn = nt.nodes.new('ShaderNodeVertexColor')
        cn.layer_name = 'Col'
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1
        nt.links.new(tex.outputs['Color'], mix.inputs['A'])
        nt.links.new(cn.outputs['Color'], mix.inputs['B'])
        last = mix.outputs['Result']
    nt.links.new(last, bsdf.inputs['Base Color'])
    if cutout:
        nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
        m.blend_method = 'CLIP'
        m.alpha_threshold = .45
        m.use_backface_culling = False
    return m


def flat_material(name, hexcol, vcol=True, rough=.9):
    m = K.mat(name, hexcol, rough)
    if vcol:
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        cn = nt.nodes.new('ShaderNodeVertexColor')
        cn.layer_name = 'Col'
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1
        mix.inputs['A'].default_value = (*K.hex_rgb(hexcol), 1)
        nt.links.new(cn.outputs['Color'], mix.inputs['B'])
        nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m


# ------------------------------------------------------------------ meshes
class Soup:
    """Accumulates faces, per-corner UVs, per-vertex colour and normals."""

    def __init__(s):
        s.v, s.f, s.uv, s.col, s.nor = [], [], [], [], []

    def vert(s, p, c=(1, 1, 1), n=None):
        s.v.append(tuple(p))
        s.col.append((*c, 1))
        s.nor.append(tuple(n) if n is not None else (0, 0, 1))
        return len(s.v) - 1

    def face(s, idx, uvs):
        s.f.append(tuple(idx))
        s.uv.append(uvs)

    def tris(s):
        return sum(len(f) - 2 for f in s.f)

    def build(s, name, material, smooth_normals=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(s.v, [], s.f)
        me.update()
        uvl = me.uv_layers.new(name='UVMap')
        i = 0
        for fi, f in enumerate(s.f):
            for k in range(len(f)):
                uvl.data[i].uv = s.uv[fi][k]
                i += 1
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', [c for col in s.col for c in col])
        for p in me.polygons:
            p.use_smooth = True
        if smooth_normals:
            me.normals_split_custom_set_from_vertices(s.nor)
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(material)
        return o


# ---------------------------------------------------------------- skeleton
class Br:
    def __init__(s, pts, rad, level, length):
        s.pts, s.rad, s.level, s.length = pts, rad, level, length
        s.kids = []


def crown_shape(kind, t):
    if kind == 'round':
        return math.sin(math.pi * min(1, max(0, t * .85 + .12))) ** .7
    if kind == 'wide':
        return min(1, .55 + 1.1 * math.sin(math.pi * (t * .8 + .1))) * .95
    if kind == 'conical':
        return max(.12, (1 - t) ** .9) * 1.0
    if kind == 'column':
        return .55 + .45 * math.sin(math.pi * t)
    if kind == 'ovoid':
        return math.sin(math.pi * min(1, t * .9 + .08)) ** .8
    if kind == 'umbrella':
        return .35 + .65 * t ** .8
    return 1.0


def grow(sp, seed, scale=1.0):
    rng = random.Random(seed)
    H = sp['H'] * scale
    out = []

    def walk(level, origin, direction, length, r0, rtip=None, steps=None):
        n = steps or max(3, int(length / sp['seg'][level] + .5))
        pts, rad = [origin.copy()], [r0]
        d = direction.normalized()
        p = origin.copy()
        wob, trop = sp['wobble'][level], sp['tropism'][level]
        rt = r0 * sp['taper'][level] if rtip is None else rtip
        for i in range(n):
            t = (i + 1) / n
            d = (d + Vector((rng.uniform(-wob, wob), rng.uniform(-wob, wob), rng.uniform(-wob, wob) * .6))).normalized()
            d = (d + Vector((0, 0, trop * (.5 + t)))).normalized()
            p = p + d * (length / n)
            pts.append(p.copy())
            rad.append(r0 + (rt - r0) * t ** .85)
        b = Br(pts, rad, level, length)
        out.append(b)
        return b

    def at(b, t):
        f = t * (len(b.pts) - 1)
        i = min(int(f), len(b.pts) - 2)
        u = f - i
        pos = b.pts[i].lerp(b.pts[i + 1], u)
        tan = (b.pts[i + 1] - b.pts[i]).normalized()
        return pos, tan, b.rad[i] + (b.rad[i + 1] - b.rad[i]) * u

    def spawn(parent, level, count, t0, t1, ang, lenf, radf, shape, lfun):
        for k in range(count):
            t = t0 + (t1 - t0) * (k + rng.random() * .8) / max(1, count)
            pos, tan, rr = at(parent, t)
            phi = k * 2.39996 + rng.uniform(-.6, .6) + (seed % 7)
            perp = tan.cross(Z)
            if perp.length < .1:
                perp = tan.cross(Vector((1, 0, 0)))
            perp.normalize()
            perp2 = tan.cross(perp).normalized()
            side = perp * math.cos(phi) + perp2 * math.sin(phi)
            a = math.radians(ang) * rng.uniform(.82, 1.18) * (1 - .35 * t if level == 1 else 1)
            cd = (tan * math.cos(a) + side * math.sin(a)).normalized()
            cl = lfun(t) * lenf * rng.uniform(.72, 1.18)
            br = walk(level, pos, cd, max(cl, .15), max(rr * radf, .004))
            parent.kids.append(br)
            sub(br, level)

    def sub(b, level):
        if level >= sp['levels']:
            return
        nxt = level + 1
        cnt = max(1, int(b.length * sp['dens'][level] + .5)) if level else sp['nlimbs']
        t0 = sp['start'][level]
        ang = sp['angle'][level]
        if level == 0:
            cr, cb = sp['crown_r'] * scale, sp['crown_base'] * scale
            shape = sp['shape']
            tb = cb / max(b.length, .1)
            lf = lambda t: cr * crown_shape(shape, (t - tb) / max(1 - tb, .05))
            spawn(b, 1, cnt, tb, 1.0, ang, 1.0, sp['rad_ratio'][0], shape, lf)
            if not sp.get('excurrent'):
                for k in range(sp.get('leaders', 2)):
                    pos, tan, rr = at(b, 1.0)
                    side = Vector((math.cos(k * 2.4 + seed), math.sin(k * 2.4 + seed), 0))
                    cd = (tan + side * rng.uniform(.25, .55)).normalized()
                    br = walk(1, pos, cd, cr * rng.uniform(.8, 1.15), rr * .62)
                    b.kids.append(br)
                    sub(br, 1)
        else:
            lf = lambda t: (1 - .55 * t) * sp['len_ratio'][level]
            base = b.length
            spawn(b, nxt, cnt, t0, 1.0, ang, base, sp['rad_ratio'][level], 'x', lf)

    r0 = sp['r0'] * scale
    trunk = walk(0, Vector((0, 0, -.1)), Z + Vector((rng.uniform(-.05, .05), rng.uniform(-.05, .05), 0)), H * sp['trunk_frac'], r0)
    sub(trunk, 0)
    return out


def tube(soup, b, sides, step, lod_taper_tip, colfun, uvscale=1.0, flare=False):
    pts = b.pts[::step] if step > 1 else b.pts
    rad = b.rad[::step] if step > 1 else b.rad
    if step > 1 and pts[-1] is not b.pts[-1]:
        pts = pts + [b.pts[-1]]
        rad = rad + [b.rad[-1]]
    n = len(pts)
    if n < 2:
        return
    circ = 2 * math.pi * max(rad[0], .004)
    reps = max(1, round(circ)) if circ > 1 else circ
    tan_prev = (pts[1] - pts[0]).normalized()
    a = tan_prev.cross(Vector((.3, .1, .9)))
    a.normalize()
    rings = []
    length = 0.0
    for i in range(n):
        if i == 0:
            tan = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tan = (pts[i] - pts[i - 1]).normalized()
        else:
            tan = (pts[i + 1] - pts[i - 1]).normalized()
        a = (a - tan * a.dot(tan))
        if a.length < 1e-4:
            a = tan.cross(Vector((1, 0, 0)))
        a.normalize()
        bb = tan.cross(a)
        if i:
            length += (pts[i] - pts[i - 1]).length
        r = rad[i] if i < n - 1 or not lod_taper_tip else rad[i] * .15
        ring = []
        for s in range(sides + 1):
            h = s / sides * 2 * math.pi
            dirv = a * math.cos(h) + bb * math.sin(h)
            rr = r
            if flare:
                hh = max(0, pts[i].z)
                rr = r * (1 + .9 * math.exp(-hh / .32) * (.55 + .45 * math.cos(h * 4 + 1)))
                dirv = dirv
            p = pts[i] + dirv * rr
            c = colfun(p, hh if flare else pts[i].z)
            idx = soup.vert(p, c, dirv)
            ring.append(idx)
        rings.append((ring, length))
    for i in range(n - 1):
        r0, l0 = rings[i]
        r1, l1 = rings[i + 1]
        for s in range(sides):
            soup.face((r0[s], r0[s + 1], r1[s + 1], r1[s]),
                      [(s / sides * reps, l0 / uvscale), ((s + 1) / sides * reps, l0 / uvscale),
                       ((s + 1) / sides * reps, l1 / uvscale), (s / sides * reps, l1 / uvscale)])


def leaf_cards(sp, branches, seed, scale, density, size_mul, cc, crown_r, variants=2):
    """Leaf cluster cards on twigs plus cards scattered through the crown volume. cc is the crown centre."""
    rng = random.Random(seed + 99)
    soup = Soup()
    lmin = sp['leaf_from']
    size = sp['card'] * scale * size_mul
    aspect = sp.get('aspect', 1.0)
    H = sp['H'] * scale
    cb = sp['crown_base'] * scale

    def emit(pos, tan, out, dist, big=1.0):
        grow_dir = (tan * .55 + out * .45 + Vector((0, 0, sp.get('leaf_lift', .05)))).normalized()
        if sp.get('hang'):
            grow_dir = (grow_dir + Vector((0, 0, -sp['hang']))).normalized()
        side0 = grow_dir.cross(Z)
        if side0.length < .1:
            side0 = grow_dir.cross(Vector((1, 0, 0)))
        side0.normalize()
        roll = rng.uniform(-sp.get('roll', 1.55), sp.get('roll', 1.55)) if not sp.get('vertical_cards') else rng.uniform(-math.pi, math.pi)
        side = side0 * math.cos(roll) + side0.cross(grow_dir) * math.sin(roll)
        sz = size * big * rng.uniform(.78, 1.25)
        w = sz * aspect * .5
        base = pos - grow_dir * sz * .3
        tip = base + grow_dir * sz
        nrm0 = side.cross(grow_dir).normalized()
        ao = min(1.0, .3 + .75 * dist ** .8) * (.92 + .1 * min(1, max(0, pos.z / max(cc.z * 1.4, 1))))
        ao *= rng.uniform(.9, 1.08)
        tint = (min(1, ao * rng.uniform(.96, 1.06)), min(1, ao), min(1, ao * rng.uniform(.9, 1.0)))
        var = rng.randrange(variants)
        u0, u1 = var / variants, (var + 1) / variants
        cn = (out * .75 + Z * .35 + nrm0 * .25).normalized()
        a0, a1 = base - side * w, base + side * w
        a2, a3 = tip + side * w * .9, tip - side * w * .9
        ids = [soup.vert(p, tint, cn) for p in (a0, a1, a2, a3)]
        soup.face(ids, [(u0, 0), (u1, 0), (u1, 1), (u0, 1)])

    for b in branches:
        if b.level < lmin:
            continue
        L = b.length
        n = max(1, int(L * sp['leaf_dens'] * density * (1.0 if b.level == lmin else .8) * sp.get('twig_mul', .85) + rng.random()))
        for k in range(n):
            t = sp['leaf_start'] + (1 - sp['leaf_start']) * ((k + rng.random()) / n)
            f = t * (len(b.pts) - 1)
            i = min(int(f), len(b.pts) - 2)
            u = f - i
            pos = b.pts[i].lerp(b.pts[i + 1], u)
            tan = (b.pts[i + 1] - b.pts[i]).normalized()
            out = (pos - cc)
            out = out.normalized() if out.length > .01 else Z
            emit(pos, tan, out, (pos - cc).length / max(crown_r, .5))
    # Volume fill: cards scattered through the crown envelope, darker inside, lighter outside.
    cr = sp['crown_r'] * scale
    vol = 4 / 3 * math.pi * cr * cr * (H - cb) * .5 * .7
    n = int(sp.get('vol', .95) * vol / (size * size) * density) + 1
    for _ in range(n):
        t = rng.random() ** (1.0 if not sp.get('excurrent') else .85)
        tt = .06 + .92 * t
        z = cb + (H - cb) * tt
        rmax = cr * max(.12, crown_shape(sp['shape'], tt)) * .98
        rho = rmax * rng.random() ** .45
        a = rng.uniform(0, 2 * math.pi)
        pos = Vector((math.cos(a) * rho, math.sin(a) * rho, z))
        out = Vector((math.cos(a), math.sin(a), .25)).normalized()
        tan = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-.2, 1))).normalized()
        emit(pos, tan, out, rho / max(rmax, .3), 1.0)
    return soup


def blob_lod(sp, seed, scale, bark_mat, leaf_mat_flat):
    """Cheap solid crown for the farthest level: a few noisy ellipsoids on a trunk."""
    rng = random.Random(seed + 7)
    H = sp['H'] * scale
    cr = sp['crown_r'] * scale
    cb = sp['crown_base'] * scale
    soup = Soup()
    trunk = Soup()
    # trunk
    seg = 6
    r0 = sp['r0'] * scale
    top = cb + (H - cb) * (.35 if not sp.get('excurrent') else .9)
    for ring_z, rr in ((0, r0 * 1.5), (.5, r0 * 1.1), (top, r0 * .35)):
        pass
    br = Br([Vector((0, 0, -.1)), Vector((0, 0, top * .5)), Vector((0, 0, top))], [r0 * 1.15, r0 * .8, r0 * .3], 0, top)
    tube(trunk, br, 6, 1, True, lambda p, h: (.55, .55, .55), 1.0)
    cc = Vector((0, 0, cb + (H - cb) * .52))
    kind = sp['blob']
    blobs = []
    if kind == 'cone':
        for i in range(4):
            t = i / 3
            blobs.append((Vector((0, 0, cb + (H - cb) * (.18 + .52 * t))), cr * (1 - .62 * t) * 1.05, (H - cb) * .3))
        blobs.append((Vector((0, 0, H - (H - cb) * .1)), cr * .3, (H - cb) * .22))
    elif kind == 'column':
        for i in range(4):
            t = i / 3
            blobs.append((Vector((rng.uniform(-.2, .2), rng.uniform(-.2, .2), cb + (H - cb) * (.2 + .6 * t))), cr * (.9 + .2 * math.sin(t * 3)), (H - cb) * .3))
    elif kind == 'umbrella':
        for i in range(4):
            a = i * 1.7
            blobs.append((Vector((math.cos(a) * cr * .5, math.sin(a) * cr * .5, H - (H - cb) * rng.uniform(.1, .35))), cr * .62, (H - cb) * .2))
        blobs.append((Vector((0, 0, H - (H - cb) * .12)), cr * .7, (H - cb) * .2))
    else:
        for i in range(5):
            a = i * 2.39
            rad = cr * (0 if i == 0 else .5)
            blobs.append((Vector((math.cos(a) * rad, math.sin(a) * rad, cb + (H - cb) * (.5 + .22 * (math.sin(a * 2.1))) - (0 if i else -(H - cb) * .08))),
                          cr * (.78 if i else .95), (H - cb) * .34))
    for c, rx, rz in blobs:
        segs, rings = 9, 5
        base = len(soup.v)
        grid = []
        for j in range(rings + 1):
            la = -math.pi / 2 + math.pi * j / rings
            row = []
            for s in range(segs):
                lo = s / segs * 2 * math.pi
                jit = 1 + rng.uniform(-.12, .12) if 0 < j < rings else 1
                p = Vector((c.x + math.cos(la) * math.cos(lo) * rx * jit, c.y + math.cos(la) * math.sin(lo) * rx * jit,
                            c.z + math.sin(la) * rz))
                n = Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la) * .8 + .15)).normalized()
                g = .46 + .54 * (.5 + .5 * math.sin(la))
                g *= rng.uniform(.88, 1.06)
                row.append(soup.vert(p, (g, g, g), n))
            grid.append(row)
        for j in range(rings):
            for s in range(segs):
                a, b2 = grid[j][s], grid[j][(s + 1) % segs]
                c2, d2 = grid[j + 1][(s + 1) % segs], grid[j + 1][s]
                soup.face((a, b2, c2, d2), [(0, 0)] * 4)
    return trunk, soup, br


# ------------------------------------------------------------------ builder
def mask_alpha(path):
    """Blender writes BLEND for alpha-linked materials. Leaves must be alpha-tested."""
    import json, struct
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    for m in j.get('materials', []):
        if m.get('alphaMode') == 'BLEND':
            m['alphaMode'] = 'MASK'
            m['alphaCutoff'] = .45
    raw = json.dumps(j, separators=(',', ':')).encode()
    raw += b' ' * ((4 - len(raw) % 4) % 4)
    rest = b[20 + n:]
    total = 12 + 8 + len(raw) + len(rest)
    open(path, 'wb').write(b[:8] + struct.pack('<I', total) + struct.pack('<I', len(raw)) + b[16:20] + raw + rest)


def build_tree(name, sp, seed, scale, bark_img, leaf_img, bark_key, title, lod_budget=None):
    bark_m = textured(bark_key, bark_img, vcol=True, rough=.92)
    leaf_m = textured('leaf_' + sp['id'], leaf_img, vcol=True, cutout=True, rough=.7)
    flat_m = flat_material('leaf_flat|' + sp['lod_col'], sp['lod_col'])
    branches = grow(sp, seed, scale)
    H = sp['H'] * scale
    cr = sp['crown_r'] * scale
    cb = sp['crown_base'] * scale
    cc = Vector((0, 0, cb + (H - cb) * (.5 if not sp.get('excurrent') else .45)))

    def bark_col(p, h):
        d = (Vector((p.x, p.y, 0)).length) / max(cr, 1)
        v = max(.38, min(1, .45 + .75 * d ** .6 + (.0 if h < 1.5 else .0)))
        base = .78 if h < .9 else 1.0
        return (v * base,) * 3

    def wood(sidesL, step, maxlevel):
        sd = Soup()
        for b in branches:
            if b.level > maxlevel:
                continue
            tube(sd, b, sidesL[b.level], step if b.level else 1, True, bark_col, 1.0, flare=(b.level == 0))
        return sd

    out = {}
    # LOD0
    w0 = wood(sp['sides0'], 1, 3)
    c0 = leaf_cards(sp, branches, seed, scale, 1.0, 1.0, cc, cr, 2)
    # LOD1
    w1 = wood([8, 5, 4, 3], 2, sp['lod1_levels'])
    c1 = leaf_cards(sp, branches, seed, scale, .34, 1.9, cc, cr, 2)
    # LOD2
    t2, b2, _ = blob_lod(sp, seed, scale, bark_m, flat_m)
    levels = []
    for i, (w, c) in enumerate(((w0, c0), (w1, c1))):
        levels.append([w.build('wood%d' % i, bark_m), c.build('leaf%d' % i, leaf_m)])
    levels.append([t2.build('wood2', bark_m), b2.build('crown2', flat_m)])
    tri = [K.triangles(lv) for lv in levels]
    K.lods(levels)
    path = K.export(name, title=title, group='Drveće', status='estimated')
    mask_alpha(path)
    print('TRIS', name, tri)
    return tri


def species_finish(sp):
    d = dict(sp)
    d.setdefault('levels', 3)
    d.setdefault('lod1_levels', 2)
    d.setdefault('leaders', 2)
    d.setdefault('start', [0, .25, .3, .3])
    d.setdefault('sides0', [10, 6, 4, 3])
    return d
