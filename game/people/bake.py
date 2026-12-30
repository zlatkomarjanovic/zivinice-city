# Bakes the street people of who.py into files the game can load one by one.
#   .venv/Scripts/python.exe people/bake.py [id ...]     (all of them without a name)
#   .venv/Scripts/python.exe people/bake.py --missing    only those without a file
#   .venv/Scripts/python.exe people/bake.py --index      only writes people.json
# in : .venv/people/raw/*.npz, ../Reference/Incoming/people/rocketbox/*, ../Assets/People/motion.*
# out: ../Assets/People/<id>.bin    2500 and 700 triangles, the block compressed atlas with the far pictures
#      ../Assets/People/<id>-near.bin   the body as modelled (8000 triangles)
#      ../Assets/People/<id>.webp, <id>-n.webp   colours (alpha: what may be dyed, or hair) and normals
#      ../Assets/People/people.json   the list
import json, os, struct, subprocess, sys, io, glob
from badges import badges
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from draw import picture, spread
from who import WHO

RAW, SRC, OUT = '.venv/people/raw/', '../Reference/Incoming/people/rocketbox/', '../Assets/People/'
W, H = 2048, 1024
# Places in the atlas: body, head, then up to three extras (hair, helmet, belt).
RECTS = [(0, 0, 1024, 1024), (1024, 0, 640, 1024), (1664, 0, 384, 640), (1664, 640, 384, 192), (1664, 832, 384, 192)]
EDGE = 4
PLAIN, TOP, LEGS, SCARF, SKIN, CUT = range(6)
HANDS = set(range(9, 16)) | set(range(19, 26))
FEET, THIGHS = {28, 29, 32, 33}, {26, 27, 30, 31}
# far pictures: 8 directions, 8 poses, 32 by 64 pixels for 1 by 2 metres
POSES = [('Idle', .1)] + [('Walk', k / 6) for k in range(6)] + [('Sit', .2)]


def lab(rgb):
    c = rgb[..., :3].astype('f4') / 255
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    m = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]], 'f4')
    m = np.cbrt(np.maximum(m / np.array([.9505, 1, 1.089], 'f4'), .0089))
    return np.stack([116 * m[..., 1] - 16, 500 * (m[..., 0] - m[..., 1]), 200 * (m[..., 1] - m[..., 2])], -1)


def files(person):
    d = {}
    for f in glob.glob(SRC + person + '/*.png'):
        n = os.path.basename(f)[:-4].split('_', 1)[1]
        d[n] = f
    return d


def pictures(person, material, size):
    """Colour and normal picture of a material."""
    d, name = files(person), material.split('_', 1)[1]
    name = {'equpiment': 'equipment'}.get(name, name)
    want = {'glasses': 'glasses_opacity'}.get(name, name)
    f = d.get(want + '_color') or d.get(name + '_color') or next((v for k, v in sorted(d.items()) if name.lower().split('_')[-1] in k.lower() and 'normal' not in k), None)
    if not f and 'equ' in name:
        f = next((v for k, v in sorted(d.items()) if 'equ' in k), None)
    if not f:
        raise SystemExit('no picture for ' + person + ' ' + material + ' ' + str(list(d)))
    im = Image.open(f).convert('RGBA').resize(size, Image.LANCZOS)
    n = d.get(want + '_normal') or d.get(name + '_normal') or next((v for k, v in sorted(d.items()) if name.lower().split('_')[-1] in k.lower() and 'normal' in k), None)
    nor = Image.open(n).convert('RGB').resize((size[0] // 2, size[1] // 2), Image.LANCZOS) if n else Image.new('RGB', (size[0] // 2, size[1] // 2), (128, 128, 255))
    return np.array(im), np.array(nor)


def part(person, head, rng=None):
    """Three meshes of one person, or of only its head or only its body."""
    d = np.load(RAW + person + '.npz')
    names = [str(n) for n in d['materials']]
    out = []
    for k in range(3):
        g = dict(p=d['p%d' % k], n=d['n%d' % k], uv=d['uv%d' % k], j=d['j%d' % k], w=d['w%d' % k], i=d['i%d' % k].reshape(-1, 3), m=d['m%d' % k])
        out.append(g)
    keep = []
    for m, n in enumerate(names):
        s = n.split('_', 1)[1].lower()
        # A borrowed head comes without the tools of its first owner.
        if 'pistol' in s or head and 'stetoskop' in s:
            continue
        isbody = s.endswith('body')
        if head is None or head == (not isbody):
            keep.append((m, person, n))
    return d['bind'], out, keep


def islands(uv, tri, mat):
    key = np.round(uv * 8192).astype(np.int64)
    key = key[:, 0] * 100003 + key[:, 1]
    m = np.zeros(len(uv), np.int64)
    m[tri.ravel()] = np.repeat(mat, 3)
    _, v = np.unique(key * 8 + m, return_inverse=True)
    t = v[tri]
    a, b = np.concatenate([t[:, 0], t[:, 1]]), np.concatenate([t[:, 1], t[:, 2]])
    n = v.max() + 1
    _, lab_ = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), directed=False)
    return lab_[t[:, 0]]


def fill(img, known):
    i = ndimage.distance_transform_edt(~known, return_distances=False, return_indices=True)
    return img[i[0], i[1]]


def comb(g):
    """Hair cards come twice, the second one turned into the head and therefore
    black. All of them take the light from outside."""
    p, n, i = g['p'], g['n'], g['i']
    cards = np.isin(g['g'][i[:, 0]], (CUT,)) & (g['uv'][i][:, :, 0].mean(1) > 1664 / W) & (g['uv'][i][:, :, 1].mean(1) < 640 / H)
    if not cards.any():
        return g
    v = np.unique(i[cards])
    skull = np.array([0, p[v][:, 1].max() - .13, .02])
    out = p[v] - skull
    out /= np.linalg.norm(out, axis=1)[:, None] + 1e-9
    m = n[v] * np.where((n[v] * out).sum(1) < 0, -1, 1)[:, None] * .6 + out * .5
    n[v] = m / (np.linalg.norm(m, axis=1)[:, None] + 1e-9)
    t = i[cards]
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    turn = (face * n[t].mean(1)).sum(1) < 0
    t[turn] = t[turn][:, ::-1]
    i[cards] = t
    return g


def quant(g):
    """Six numbers of 32 bits per corner, see people-stock.js."""
    p = np.round(g['p'] * 15000).clip(-32767, 32767).astype('<i2')
    n = np.round(g['n'] * 127).astype('i1')
    uv = np.round(g['uv'] * 65535).clip(0, 65535).astype('<u2')
    w = np.round(g['w'] * 255).astype(int)
    w[:, 0] += 255 - w.sum(1)
    o = np.zeros((len(p), 24), 'u1')
    o[:, 0:6] = p.view('u1').reshape(-1, 6)
    o[:, 6:9] = n.view('u1').reshape(-1, 3)
    o[:, 9] = g['g']
    o[:, 10:12] = np.round(g['inv'] * 256).clip(0, 65535).astype('<u2').view('u1').reshape(-1, 2)
    o[:, 12:16] = uv.view('u1').reshape(-1, 4)
    o[:, 16:20] = g['j'].astype('u1')
    o[:, 20:24] = w.astype('u1')
    return o.tobytes()


class Motion:
    def __init__(self):
        self.doc = json.load(open(OUT + 'motion.json'))
        self.rows = np.fromfile(OUT + 'motion.bin', '<i2').reshape(-1, 37 * 4 + 3)

    def matrices(self, who, name, share):
        from scipy.spatial.transform import Rotation as Rot
        doc, sex = self.doc, {'b': 'm', 'g': 'f'}.get(who, who)
        c = doc['clips'][sex][name]
        r = self.rows[(doc['rows']['m'] if sex == 'f' else 0) + c['start'] + int(share * c['count'])].astype('f8')
        b, own = np.array(doc['bind'][who]), np.array(doc['bind'][sex])
        D = (Rot.from_quat(r[:148].reshape(37, 4)) * Rot.from_quat(b[:, :4]).inv()).as_matrix()
        at = np.zeros((37, 3))
        for j, u in enumerate(doc['parent']):
            at[j] = r[148:] / 1e4 * (b[0, 5] / own[0, 5]) if u < 0 else at[u] + D[u] @ (b[j, 4:] - b[u, 4:])
        return D, at - np.einsum('jab,jb->ja', D, b[:, 4:])

    def pose(self, who, g, name, share):
        D, t = self.matrices(who, name, share)
        out = np.zeros_like(g['p'], 'f8')
        for k in range(4):
            j = g['j'][:, k]
            out += g['w'][:, k:k + 1] * (np.einsum('vab,vb->va', D[j], g['p']) + t[j])
        return out.astype('f4')


def build(name):
    body, head, sex, age, role, warm, often, dye, flags = WHO[name]
    bind, lods, keep = part(body, None if head is None else False)
    if head:
        _, more, extra = part(head, True)
        shift = max(m for m, _, _ in keep) + 1 + 8
        for a, b in zip(lods, more):
            n = len(a['p'])
            for k in ('p', 'n', 'uv', 'j', 'w'):
                a[k] = np.concatenate([a[k], b[k]])
            a['i'] = np.concatenate([a['i'], b['i'] + n])
            a['m'] = np.concatenate([a['m'].astype(int), b['m'].astype(int) + shift])
        keep = keep + [(m + shift, p, s) for m, p, s in extra]
    order = lambda s: 0 if s.endswith('body') else 1 if 'head' in s else 2 if 'opacity' in s else 3 if 'glasses' not in s else 4
    keep.sort(key=lambda q: order(q[2]))
    assert len(keep) <= 5 and order(keep[0][2]) == 0 and order(keep[1][2]) == 1, (name, keep)
    if 's' in dye and head:
        # The own collar goes under the scarf of the other body.
        for g in lods:
            m = (np.isin(g['m'], [q[0] for q in keep if q[1] == body])) if len(g['m']) == len(g['i']) else np.zeros(len(g['i']), bool)
            v = np.unique(g['i'][m])
            q = g['p'][v]
            deep = .022 * np.clip((q[:, 1] - 1.2) / .08, 0, 1) * np.clip((.23 - abs(q[:, 0])) / .06, 0, 1)
            g['p'][v] = q - g['n'][v] * deep[:, None]
    # The two places for body and head are fixed, the rest in order.
    slot = {}
    for q in keep:
        slot[q[0]] = len(slot)
    colour, normal = np.zeros((H, W, 4), 'u1'), np.zeros((H // 2, W // 2, 3), 'u1')
    normal[:] = (128, 128, 255)
    for q in keep:
        x, y, w, h = RECTS[slot[q[0]]]
        c, n = pictures(q[1], q[2], (w - 2 * EDGE, h - 2 * EDGE))
        colour[y:y + h, x:x + w] = np.pad(c, ((EDGE, EDGE), (EDGE, EDGE), (0, 0)), 'edge')
        e = EDGE // 2
        normal[y // 2:(y + h) // 2, x // 2:(x + w) // 2] = np.pad(n, ((e, e), (e, e), (0, 0)), 'edge')
    for g in lods:
        use = np.isin(g['m'], list(slot))
        g['i'], m = g['i'][use], np.array([slot[v] for v in g['m'][use]])
        used, back = np.unique(g['i'], return_inverse=True)
        g['i'] = back.reshape(-1, 3)
        for k in ('p', 'n', 'uv', 'j', 'w'):
            g[k] = g[k][used]
        g['m'] = m
        mv = np.zeros(len(used), int)
        mv[g['i'].ravel()] = np.repeat(m, 3)
        r = np.array(RECTS, 'f4')[mv]
        uv = np.clip(g['uv'], 0, 1)
        g['uv'] = np.stack([(r[:, 0] + EDGE + uv[:, 0] * (r[:, 2] - 2 * EDGE)) / W, (r[:, 1] + EDGE + uv[:, 1] * (r[:, 3] - 2 * EDGE)) / H], 1)
    # What each piece of the atlas is, from the bones that move it.
    g = lods[0]
    kind = islands(g['uv'], g['i'], g['m'])
    share = np.zeros((len(g['p']), 37), 'f4')
    for k in range(4):
        np.add.at(share, (np.arange(len(g['p'])), g['j'][:, k]), g['w'][:, k])
    px = g['uv'] * (W, H)
    flat = np.concatenate([px, np.zeros((len(px), 1))], 1)
    t, bary = spread(flat, g['i'], 5, np.random.default_rng(3))
    at = (px[g['i'][t]] * bary[:, :, None]).sum(1).astype(int).clip(0, (W - 1, H - 1))
    label, place = np.full((H, W), -1, 'i2'), np.zeros((H, W, 3), 'f4')
    label[at[:, 1], at[:, 0]] = kind[t]
    place[at[:, 1], at[:, 0]] = (g['p'][g['i'][t]] * bary[:, :, None]).sum(1)
    known = label >= 0
    for q in keep:
        x, y, w, h = RECTS[slot[q[0]]]
        s = np.s_[y:y + h, x:x + w]
        solid = order(q[2]) != 2 and order(q[2]) != 4
        near = ndimage.distance_transform_edt(~known[s], return_distances=False, return_indices=True)
        label[s], place[s] = label[s][near[0], near[1]], place[s][near[0], near[1]]
        if solid:
            # No black background next to a seam.
            colour[s] = colour[s][near[0], near[1]]
            colour[s][..., 3] = 255
    L = lab(colour)
    what = {}
    hand = np.zeros((H, W), bool)
    for k in np.unique(kind):
        tri = g['i'][kind == k]
        v = np.unique(tri)
        s, m = share[v].mean(0), g['m'][kind == k][0]
        if m == 1:
            what[k] = SKIN
        elif m > 1:
            what[k] = CUT if order(keep[m][2]) in (2, 4) else PLAIN
        elif s[list(HANDS)].sum() > .6:
            what[k] = SKIN
            hand |= label == k
        elif s[list(FEET)].sum() > .6:
            what[k] = PLAIN
        elif s[list(THIGHS | FEET)].sum() > .5:
            what[k] = LEGS
        else:
            what[k] = TOP
    if hand.any():
        skin = np.median(L[hand], 0)
        spreadL = 26
    else:
        skin, spreadL = np.array([72, 14, 17.]), 26
    mask, lum = np.zeros((H, W), 'f4'), {}
    region = np.vectorize(lambda k: what.get(k, -1))(label) if len(what) < 400 else label
    inside = np.zeros((H, W), bool)
    inside[:, :1024] = True
    report = []
    for slot_, letter in ((TOP, 't'), (LEGS, 'l'), (SCARF, 's')):
        if letter not in dye:
            continue
        if slot_ == SCARF:
            # White cloth in the picture of the head.
            zone = np.zeros((H, W), bool)
            zone[:, 1024:1664] = True
            face = (abs(place[..., 0]) < .066) & (place[..., 1] > 1.52) & (place[..., 1] < 1.685) & (place[..., 2] > .035)
            zone &= ~(face & (np.hypot(L[..., 1], L[..., 2]) > 8))
            # Neither the eyes nor the teeth.
            zone &= ~((abs(place[..., 1] - bind[35][1, 3]) < .02) & (abs(place[..., 0]) < .054) & (place[..., 2] > .02))
            teeth = (abs(place[..., 0]) < .04) & (place[..., 1] > bind[35][1, 3] - .1) & (place[..., 1] < bind[35][1, 3] - .022) & (place[..., 2] > -.03)
            zone[int(H * .55):, 1024:1024 + 218] &= ~teeth[int(H * .55):, 1024:1024 + 218]
        else:
            zone = inside & (region == slot_)
        # In the light of the skin: bare arms and legs are not cloth.
        d = np.abs(L - skin) * (.5, 1.4, 1.4)
        bare = np.sqrt((d ** 2).sum(-1)) < 17
        cloth = zone & ~bare & known | zone & ~bare
        if cloth.sum() < zone.sum() * .12 or cloth.sum() < 9000:
            report.append(letter + ' none')
            continue
        S = L[cloth]
        main = np.median(S, 0)
        for _ in range(4):
            near = np.sqrt((((S - main) * (.35, 1, 1)) ** 2).sum(1)) < 15
            main = np.median(S[near], 0) if near.any() else main
        far = np.sqrt((((L - main) * (.35, 1, 1)) ** 2).sum(-1))
        a = np.clip((24 - far) / 9, 0, 1) * zone * ~(bare & (np.sqrt((((skin - main) * (.5, 1.4, 1.4)) ** 2).sum()) > 20))
        good = (a > .5).sum() / max(1, cloth.sum())
        if good < .4:
            report.append('%s mixed %.2f' % (letter, good))
            continue
        a = ndimage.gaussian_filter(ndimage.median_filter(a, 5), .8)
        mask = np.maximum(mask, a)
        c = colour[a > .5][:, :3].astype('f4') / 255
        c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
        lum[slot_] = float((c @ (.2126, .7152, .0722)).mean())
        report.append('%s %.2f lum %.3f' % (letter, good, lum[slot_]))
    if 'g' in flags:
        # Grey hair: dark places of the head and the strands, not the eyes.
        zone = np.zeros((H, W), bool)
        zone[:, 1024:2048] = True
        eyes = (place[..., 2] > .02) & (place[..., 1] - bind[35][1, 3] < .011) & (place[..., 1] - bind[35][1, 3] > -.022) & (abs(place[..., 0]) < .054)
        d = np.sqrt((((L - skin) * (1, .6, .6)) ** 2).sum(-1))
        # Lips, nostrils and the inside of the mouth stay red. A moustache is brown.
        lid = bind[35][1, 3]
        mouth = (abs(place[..., 0]) < .04) & (place[..., 1] > lid - .1) & (place[..., 1] < lid - .022) & (place[..., 2] > -.03)
        inner = mouth & (np.arange(W)[None] < 1024 + 640 * .2) & (np.arange(H)[:, None] > H * .55)
        red = ndimage.binary_dilation(mouth & (L[..., 1] > L[..., 2] * .8) & (L[..., 1] > 7), iterations=3)
        eyes |= inner | red
        k = np.clip((d - 22) / 14, 0, 1) * (L[..., 0] < 58) * zone * ~eyes
        k = ndimage.gaussian_filter(k, 1.2)[..., None]
        y = colour[..., :3].astype('f4') @ np.array((.3, .59, .11), 'f4')
        # Strands stay visible: only the overall tone turns light.
        soft = ndimage.gaussian_filter(y, 14)
        y = 128 + .25 * (soft - 60) + 2.1 * (y - soft)
        grey = y.clip(38, 214)[..., None] * np.array((1, .985, .96), 'f4')
        colour[..., :3] = (colour[..., :3] * (1 - k) + grey * k).clip(0, 255).astype('u1')
    # Alpha: hair and lenses keep their own, elsewhere it is the share of dye.
    cut = np.zeros((H, W), bool)
    for q in keep:
        if order(q[2]) in (2, 4):
            x, y, w, h = RECTS[slot[q[0]]]
            cut[y:y + h, x:x + w] = True
            s = np.s_[y:y + h, x:x + w]
            solid = colour[s][..., 3] > 100
            if solid.any():
                colour[s][..., :3] = np.where(solid[..., None], colour[s][..., :3], fill(colour[s][..., :3], solid))
            if order(q[2]) == 2 and 's' in dye:
                cut[s] = True
    colour[..., 3] = np.where(cut, colour[..., 3], np.round(mask * 255).astype('u1'))
    for g in lods:
        c = (g['p'][g['i']].mean(1) * 0, (g['uv'][g['i']].mean(1) * (W, H)).astype(int).clip(0, (W - 1, H - 1)))[1]
        guess = label[c[:, 1], c[:, 0]]
        own = islands(g['uv'], g['i'], g['m'])
        cls = np.zeros(len(g['i']), 'u1')
        for k in np.unique(own):
            s = own == k
            v, n = np.unique(guess[s], return_counts=True)
            cls[s] = what.get(v[n.argmax()], PLAIN)
        if SCARF in lum:
            # The picture says where the face ends: its texels have no share of cloth.
            cls[g['m'] == 1] = SCARF
        # A corner belongs to one garment only.
        key = g['i'].ravel() * 8 + np.repeat(cls, 3)
        u, back = np.unique(key, return_inverse=True)
        v = u // 8
        for k in ('p', 'n', 'uv', 'j', 'w'):
            g[k] = g[k][v]
        g['i'], g['g'] = back.reshape(-1, 3), (u % 8).astype('u1')
        g['inv'] = np.array([1 / max(.012, lum[k]) if k in lum else 0 for k in range(8)])[g['g']]
        g['g'] = np.where((g['inv'] == 0) & np.isin(g['g'], (TOP, LEGS, SCARF)), PLAIN, g['g']).astype('u1')
    badges(name, colour)
    # Far pictures.
    small = np.array(Image.fromarray(colour, 'RGBA').resize((512, 256), Image.BOX))
    # The dye must not weigh on the colours, so both are thinned apart.
    small[..., :3] = np.array(Image.fromarray(colour[..., :3]).resize((512, 256), Image.BOX))
    sheet = np.zeros((512, 512, 4), 'u1')
    sheet[:256] = small
    draw_ = colour.copy()
    draw_[..., 3] = np.where(cut, colour[..., 3], 255)
    move, g = Motion(), lods[2]
    for a, (clip, s) in enumerate(POSES):
        p = move.pose(sex, g, clip, s)
        for k in range(8):
            im = picture(p, g['i'], g['uv'], draw_, 32, 64, 2., yaw=k * np.pi / 4, over=3, seed=k)
            solid = im[..., 3] > 60
            if solid.any():
                im[..., :3] = fill(im[..., :3], solid)
            i = k * 8 + a
            sheet[256 + (i >> 4) * 64:320 + (i >> 4) * 64, (i & 15) * 32:(i & 15) * 32 + 32] = im
    os.makedirs('.venv/people/tmp', exist_ok=True)
    tmp = '.venv/people/tmp/' + name
    sheet.tofile(tmp + '.rgba')
    subprocess.run([os.path.abspath('.venv/cook/texpack.exe'), 'image', '512', '512', tmp + '.rgba', tmp + '.bc7'], check=True)
    blocks = open(tmp + '.bc7', 'rb').read()
    Image.fromarray(sheet, 'RGBA').save(tmp + '.png')
    os.remove(tmp + '.rgba'), os.remove(tmp + '.bc7')

    def mesh(g):
        comb(g)
        assert len(g['p']) < 65536
        idx = g['i'].astype('<u2').tobytes()
        return struct.pack('<2I', len(g['p']), g['i'].size) + quant(g) + idx + b'\0' * (-len(idx) % 4)
    with open(OUT + name + '.bin', 'wb') as f:
        f.write(mesh(lods[1]) + mesh(lods[2]) + blocks)
    with open(OUT + name + '-near.bin', 'wb') as f:
        f.write(mesh(lods[0]))
    Image.fromarray(colour, 'RGBA').save(OUT + name + '.webp', quality=84, method=5, exact=True, alpha_quality=90)
    Image.fromarray(normal).save(OUT + name + '-n.webp', quality=86, method=5)
    info = dict(id=name, body=body, head=head or body, set=sex, age=age, role=role, warm=warm, often=often, height=round(float(lods[0]['p'][:, 1].max()), 3), dyes=''.join(k for k, s in (('t', TOP), ('l', LEGS), ('s', SCARF)) if s in lum),
                triangles=[len(g['i']) for g in lods], corners=[len(g['p']) for g in lods])
    json.dump(info, open('.venv/people/tmp/' + name + '.json', 'w'))
    print('%-12s %s tri %s %s' % (name, body, info['triangles'], ' | '.join(report)), flush=True)


def index():
    doc = json.load(open(OUT + 'motion.json'))
    who = [json.load(open('.venv/people/tmp/' + n + '.json')) for n in WHO if os.path.exists('.venv/people/tmp/' + n + '.json')]
    doc['people'] = who
    json.dump(doc, open(OUT + 'people.json', 'w'), separators=(',', ':'))
    print(len(who), 'people from', len({w['body'] for w in who}), 'bodies and', len({w['head'] for w in who}), 'heads, files', sum(os.path.getsize(f) for f in glob.glob(OUT + '*')) >> 20, 'MB')


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(WHO)
    if '--missing' in sys.argv:
        names = [n for n in names if not os.path.exists('.venv/people/tmp/' + n + '.json')]
    if '--index' not in sys.argv:
        if len(names) == 1:
            build(names[0])
        else:
            with ProcessPoolExecutor(2) as pool:
                list(pool.map(build, names))
    index()
