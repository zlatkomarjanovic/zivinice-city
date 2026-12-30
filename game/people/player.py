# The man the player controls: ../Assets/Street/player.glb.
#   .venv/Scripts/python.exe people/player.py
# Body Male_Adult_20 and head Police_Male_07 of Microsoft Rocketbox (MIT). Neither the
# head nor these colours occur among the street people, so nobody meets himself.
# in : .venv/player2/*.npz (blender/player_convert.py), ../Reference/Incoming/people/rocketbox/player/*.tga
# Every bone frame is turned so that the bind pose has no rotation at all: turning
# a bone about x, y or z then means the axes of the standing man.
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial.transform import Rotation as Rot
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motion import loop, pick, quats
IN, SRC, OUT = '.venv/player2/', '../Reference/Incoming/people/rocketbox/player/', '../Assets/Street/player.glb'
B, H = np.load(IN + 'body.npz'), np.load(IN + 'head.npz')
OLD = [str(n) for n in B['names']]
at = OLD.index
FINGER = dict(zip('01234', ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')))


def title(n):
    if n[:2] in ('L ', 'R '):
        s, r = {'L': 'Left', 'R': 'Right'}[n[0]], n[2:]
        if r.startswith('Finger'):
            return s + 'Hand' + FINGER[r[6]] + str(int(r[7:] or 0) + 1)
        return s + {'Clavicle': 'Shoulder', 'UpperArm': 'Arm', 'Forearm': 'ForeArm', 'Hand': 'Hand', 'Thigh': 'UpLeg', 'Calf': 'Leg', 'Foot': 'Foot', 'Toe0': 'ToeBase'}[r]
    return {'Pelvis': 'Hips', 'MJaw': 'Jaw'}.get(n, n)


NAMES = [title(n) for n in OLD]
PARENT = [int(v) for v in B['parent']]
for s in 'LR':
    PARENT[at(s + ' Thigh')] = 0
    PARENT[at(s + ' Clavicle')] = at('Spine2')
BIND = B['bind'].astype('f8')
PLACE = BIND[:, :3, 3]
UNBIND = np.transpose(BIND[:, :3, :3], (0, 2, 1))
FOOT = [at('L Foot'), at('R Foot')]
TOE = [at('L Toe0'), at('R Toe0')]


# ---- body -----------------------------------------------------------------
def part(d, material):
    m = [str(n).split('_', 1)[1] for n in d['materials']].index(material)
    i = d['i0'] if 'i0' in d else d['i']
    i = i.reshape(-1, 3)[d['m'] == m]
    used, back = np.unique(i, return_inverse=True)
    return {**{k: d[k][used].astype('f8') if k != 'j' else d[k][used].astype(int) for k in ('p', 'n', 'uv', 'j', 'w')}, 'i': back.reshape(-1, 3)}


def rim(g):
    """Open edge at the neck: the corners there."""
    k = np.unique(np.round(g['p'] * 20000).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
    f = k[g['i']]
    u, c = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0, return_counts=True)
    v = np.nonzero(np.isin(k, u[c == 1]))[0]
    return v[(g['p'][v, 1] < 1.6)]


def collar(head, body):
    """The head of one man on the shoulders of another: his neck widens towards its foot
    until it closes with the collar, and moves with it there."""
    a, b = rim(head), rim(body)
    p, axis = head['p'], np.array([0, 0, -.004])
    turn = lambda v: np.arctan2(v[:, 0] - axis[0], v[:, 2] - axis[2])
    ta, tb = turn(p[a]), turn(body['p'][b])
    near = np.abs((ta[:, None] - tb[None] + np.pi) % (2 * np.pi) - np.pi).argmin(1)
    move = body['p'][b[near]] - p[a]
    print('neck: moved', np.linalg.norm(move, axis=1).max().round(3), 'corners', len(a), len(b), 'partners', len(np.unique(np.round(body['p'][b[near]], 4), axis=0)))
    o = np.argsort(ta)
    t, seen = np.unique(ta[o], return_index=True)
    wrap = lambda q: np.concatenate([q[-3:], q, q[:3]])
    ring = np.concatenate([t[-3:] - 2 * np.pi, t, t[:3] + 2 * np.pi])
    all_ = turn(p)
    at_ = lambda q: np.interp(all_, ring, wrap(q[o][seen]))
    up = p[:, 1] - at_(p[a][:, 1])
    f = (1 - np.clip(up / .075, 0, 1)) ** 2 * (p[:, 1] < 1.66)
    q = p + np.stack([at_(move[:, k]) for k in range(3)], 1) * f[:, None]
    q[a] = body['p'][b[near]]
    head['p'] = q
    head['j'][a], head['w'][a] = body['j'][b[near]], body['w'][b[near]]
    key = np.unique(np.round(p * 20000).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
    n = np.zeros((key.max() + 1, 3))
    x, y, z = (q[head['i'][:, k]] for k in range(3))
    for k in range(3):
        np.add.at(n, key[head['i'][:, k]], np.cross(y - x, z - x))
    n = n[key]
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    m = head['n'] * (1 - np.minimum(1, 2 * f))[:, None] + n * np.minimum(1, 2 * f)[:, None]
    head['n'] = m / np.linalg.norm(m, axis=1, keepdims=True)
    return head


def round_off(g):
    """One step of curved PN triangles: four for every one, and the outline of
    shoulders, sleeves and skull is round instead of a chain of straight lines."""
    p, n, i = g['p'], g['n'], g['i']
    key = np.unique(np.round(p * 20000).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
    e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]])
    order = np.sort(e, 1)
    u, back = np.unique(order, axis=0, return_inverse=True)
    back = back.ravel()
    a, b = u[:, 0], u[:, 1]
    # Both sides of a seam in the picture bend alike.
    N = np.zeros((key.max() + 1, 3))
    np.add.at(N, key, n)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    na, nb, d = N[key[a]], N[key[b]], p[b] - p[a]
    bend = -((d * na).sum(1)[:, None] * na - (d * nb).sum(1)[:, None] * nb) / 8
    size = np.linalg.norm(d, axis=1)
    lot = np.linalg.norm(bend, axis=1)
    bend *= np.minimum(1, .14 * size / (lot + 1e-12))[:, None] * np.clip(((na * nb).sum(1) - .1) / .3, 0, 1)[:, None]
    mid = {'p': (p[a] + p[b]) / 2 + bend, 'uv': (g['uv'][a] + g['uv'][b]) / 2}
    m = n[a] + n[b]
    mid['n'] = m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)
    J, W = np.zeros((len(u), 4), int), np.zeros((len(u), 4))
    for k in range(len(u)):
        s = {}
        for v in (a[k], b[k]):
            for c in range(4):
                if g['w'][v, c] > 0:
                    s[g['j'][v, c]] = s.get(g['j'][v, c], 0) + g['w'][v, c]
        top = sorted(s.items(), key=lambda q: -q[1])[:4]
        t = sum(w for _, w in top)
        for c, (j, w) in enumerate(top):
            J[k, c], W[k, c] = j, w / t
    mid['j'], mid['w'] = J, W
    v = len(p) + back.reshape(3, -1)
    x, y, z = i.T
    return {**{k: np.concatenate([g[k], mid[k]]) for k in mid},
            'i': np.concatenate([np.stack(q, 1) for q in ((x, v[0], v[2]), (v[0], y, v[1]), (v[2], v[1], z), (v[0], v[1], v[2]))])}


# ---- pictures ---------------------------------------------------------------
def tga(n):
    return np.asarray(Image.open(SRC + n + '.tga').convert('RGB')).astype('f4')


def soft(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def paint():
    c, s = tga('m027_body_color'), tga('m027_body_specular').mean(2)
    y = c @ np.array((.3, .59, .11), 'f4')
    h, w = y.shape
    yy, xx = np.mgrid[0:h, 0:w] / h
    chroma = (c[..., 0] - c[..., 2]) / (y + 12)
    hand = soft(c[..., 0], 118, 150) * soft(c[..., 0] - c[..., 2], 22, 45) * ((xx < .3) | (xx > .7)) * (yy > .69)
    hand = ndimage.gaussian_filter(ndimage.binary_closing(hand > .5, iterations=6).astype('f4'), 1.5)
    jeans = ((yy < .438) & ((xx < .312) | (xx > .688))).astype('f4')
    knit = ((yy < .97) & (hand < .5) & (jeans < .5)).astype('f4') * soft(chroma, .10, .22)
    knit = ndimage.gaussian_filter(ndimage.median_filter(knit, 5), 1.2)
    # The hoodie in a faded slate blue, the jeans a washed middle blue.
    k = y / 52
    cloth = np.stack([k * 58, k * 67, k * 80], -1) * 1.02
    blue = np.stack([y * .98 + 6, y * 1.19 + 10, y * 1.5 + 18], -1)
    for m, new in ((knit, cloth), (jeans, blue)):
        c = c * (1 - m[..., None]) + new * m[..., None]
    f, fs = tga('m176_head_color'), tga('m176_head_specular').mean(2)
    # Hands and neck of one man.
    neck = np.median(f[1150:1300, 700:1350].reshape(-1, 3), 0)
    own = np.median(c[hand > .9].reshape(-1, 3), 0)
    print('skin', neck, own)
    t = c * (neck / own)[None, None]
    c = c * (1 - hand[..., None]) + t * hand[..., None]
    fy = f @ np.array((.3, .59, .11), 'f4')
    warm = (f[..., 0] - f[..., 2])
    face = yy < .75
    skin = soft(fy, 62, 105) * soft(warm, 14, 34) * face
    skin = ndimage.gaussian_filter(skin, 2.5)
    # Ears and the tip of the nose let light through.
    thin = np.zeros_like(yy)
    for x0, y0, rx, ry in ((.245, .345, .045, .075), (.752, .345, .045, .075), (.488, .33, .03, .03)):
        thin = np.maximum(thin, 1 - soft(np.hypot((xx - x0) / rx, (yy - y0) / ry), .6, 1.25))
    fingers = hand * soft(yy, .86, .97)
    # R thin parts, G roughness, B skin.
    rough = .95 - .10 * np.clip(s / 60, 0, 1)
    rough = np.where(jeans > .5, .88, rough) * (1 - hand) + hand * (.62 - .16 * np.clip(s / 60, 0, 1))
    shoes = (hand < .5) & (knit < .3) & (jeans < .5) & (yy > .69)
    rough = np.where(shoes, .72, rough)
    eye = np.hypot(xx - .262, yy - .93) < .075
    mouth = (yy > .59) & (xx < .22)
    fr = .66 - .20 * np.clip(fs / 45, 0, 1)
    fr = np.where(skin > .5, fr, .93)
    fr = np.where(eye, .12, np.where(mouth, .35, fr))
    a = np.stack([fingers * .35 * 255, rough * 255, hand * 255], -1)
    b = np.stack([thin * skin * 255, fr * 255, skin * 255], -1)
    return dict(body=(c, tga('m027_body_normal'), a), head=(f, tga('m176_head_normal'), b))


def webp(a, size, q):
    f = io.BytesIO()
    im = Image.fromarray(np.clip(a, 0, 255).astype('u1'))
    if im.size[0] != size:
        im = im.resize((size, size), Image.LANCZOS)
    im.save(f, 'WEBP', quality=q, method=5)
    return f.getvalue()


# ---- recordings ---------------------------------------------------------------
def take(name):
    d = np.load(IN + 'motion/m_' + name + '.npz')
    assert [str(n) for n in d['names']] == OLD
    # World rotation away from the bind pose.
    return quats(np.einsum('fjab,jbc->fjac', d['rot'].astype('f8'), UNBIND)), d['at'][:, 0].astype('f8')


def places(q, p):
    """Where all joints are, from world rotations and the hips."""
    R = Rot.from_quat(q.reshape(-1, 4)).as_matrix().reshape(len(q), -1, 3, 3)
    out = np.zeros((len(q), len(OLD), 3))
    done = {0}
    out[:, 0] = p
    while len(done) < len(OLD):
        for j, u in enumerate(PARENT):
            if j not in done and u in done:
                out[:, j] = out[:, u] + R[:, u] @ (PLACE[j] - PLACE[u])
                done.add(j)
    return R, out


WALK = {'Slow': 'walk_neutral_01', 'Walk': 'walk_fast_01', 'Brisk': 'walk_fast_02', 'Jog': 'run_neutral_02', 'Run': 'run_fast_01'}
# When the left shoe stands: begin and share of the stride, read off the height and the
# speed of heel, ball and tip in the recordings. The right one follows half a stride later.
CONTACT = {'Slow': (.06, .61), 'Walk': (.04, .56), 'Brisk': (.075, .52), 'Jog': (.10, .28), 'Run': (.09, .32)}
REST = {'Idle': ('idle_neutral_01', 5, 9), 'IdleB': ('idle_neutral_03', 6, 10), 'IdleC': ('idle_neutral_05', 6, 10), 'Look': ('idle_look_around_01', 0, 0),
        'Sit': ('sit_chair_idle_neutral_01', 6, 10), 'SitB': ('sit_chair_idle_neutral_02', 6, 10), 'Table': ('sit_table_idle_neutral_01', 6, 10), 'TableB': ('sit_table_idle_relaxed_01', 6, 10),
        'Drink': ('drink_drinking', 5, 9)}


def soles(mesh):
    """Heel, ball and tip of both shoes in the bind pose, relative to the ankle."""
    out = []
    own = lambda js: sum(np.where(np.isin(mesh['j'][:, k], js), mesh['w'][:, k], 0) for k in range(4))
    for f, t in zip(FOOT, TOE):
        v = mesh['p'][own([f, t]) > .8]
        z0, z1, low = v[:, 2].min(), v[:, 2].max(), v[:, 1].min()
        sole = v[v[:, 1] < low + .02]
        spot = lambda z: np.array([sole[abs(sole[:, 2] - z) < .03][:, 0].mean(), low, z])
        ball = PLACE[t][2]
        out.append([(spot(z) - PLACE[f]).round(4).tolist() for z in (z0 + .025, ball, z1 - .02)])
        print('sole', z0.round(3), z1.round(3), 'low', low.round(4), 'ball', ball.round(3), 'width', np.ptp(sole[:, 0]).round(3))
    return out


def clips(sole):
    out, info = {}, {}
    for name, rec in WALK.items():
        q, p = take(rec)
        n = len(q) - 1
        way = p[-1, 2] - p[0, 2]
        p[:, 0] -= np.linspace(0, p[-1, 0] - p[0, 0], n + 1)
        R, P = places(q, p)
        z = pick(P[:, FOOT[0], 2:3] - P[:, 0, 2:3], np.linspace(0, n, 512, endpoint=False))[:, 0]
        # q closes on itself, whatever little is left goes into the last pictures.
        for k in range(4):
            w = (k + 1) / 4
            e = q[0] * np.where((q[0] * q[n - 3 + k]).sum(1, keepdims=True) < 0, -1, 1)
            q[n - 3 + k] = q[n - 3 + k] * (1 - w) + e * w
        q /= np.linalg.norm(q, axis=2, keepdims=True)
        F = 40
        x = (z.argmax() / 512 * n + np.arange(F + 1) / F * n) % n
        s = pick(q, x)
        r = p - np.array([0, 0, way]) * (np.arange(n + 1) / n)[:, None]
        r = pick(r, x)
        r[:, [0, 2]] -= r[:-1, [0, 2]].mean(0)
        s[-1], r[-1] = s[0], r[0]
        R, P = places(s, r)
        touch = []
        for side in (0, 1):
            pts = np.stack([P[:, FOOT[side]] + R[:, FOOT[side]] @ np.array(sole[side][k]) for k in (0, 1)] +
                           [P[:, TOE[side]] + R[:, TOE[side]] @ (np.array(sole[side][2]) + PLACE[FOOT[side]] - PLACE[TOE[side]])], 1)
            # Over the ground: the way of the ball of the foot while it should stand.
            z = pts[:, 1, 2] + way * np.arange(F + 1) / F
            a, m = CONTACT[name]
            a = (a + .5 * side) % 1
            k = np.arange(round(a * F) + 1, round((a + m) * F))
            z = z[k % F] + way * (k // F)
            touch.append([round(a, 3), m])
            print(name, 'LR'[side], 'moves', round(float(np.ptp(z)) * 100, 1), 'cm while it stands, height', (pts[k % F, :, 1].min(1).max() * 1000).round(), 'mm')
        out[name] = (s, r, n / 30)
        info[name] = dict(stride=round(float(way), 4), duration=n / 30, contact=touch)
        print(name, info[name], 'speed', round(way / n * 30, 2))
    for name, (rec, low, high) in REST.items():
        q, p = take(rec)
        q, p, err = loop(q, p, low, high)
        n = len(q) - 1
        k = max(8, round(n / 2.5))
        x = np.linspace(0, n, k + 1)
        out[name] = (pick(q, x), pick(p, x), n / 30)
        info[name] = dict(duration=round(n / 30, 3))
        print(name, round(n / 30, 1), 's seam', round(float(err), 3))
    for name, rec in (('SitDown', 'sit_down_chair_01'), ('StandUp', 'sit_stand_up_chair_01')):
        q, p = take(rec)
        a = max(0, np.nonzero(np.linalg.norm(p - p[0], axis=1) > .012)[0][0] - 5)
        b = min(len(p) - 1, np.nonzero(np.linalg.norm(p - p[-1], axis=1) > .012)[0][-1] + 5)
        q, p = q[a:b + 1], p[a:b + 1]
        x = np.linspace(0, b - a, round((b - a) * .7) + 1)
        out[name] = (pick(q, x), pick(p, x), (b - a) / 30)
        info[name] = dict(duration=round((b - a) / 30, 3), once=1)
    # Everything seated uses the place the man reaches when he sits down.
    back = out['SitDown'][1][-1, 2] - out['SitDown'][1][0, 2]
    out['SitDown'][1][:, [0, 2]] -= out['SitDown'][1][0, [0, 2]]
    p = out['StandUp'][1]
    p[:, [0, 2]] -= p[0, [0, 2]]
    p[:, 2] += back + np.linspace(0, 1, len(p)) * (-back - p[-1, 2])
    p[:, 0] -= np.linspace(0, 1, len(p)) * p[-1, 0]
    for n in ('Sit', 'SitB', 'Table', 'TableB'):
        p = out[n][1]
        p[:, 0] -= p[:, 0].mean()
        p[:, 2] += back - p[:, 2].mean()
    for n in ('Idle', 'IdleB', 'IdleC', 'Look'):
        p = out[n][1]
        p[:, [0, 2]] -= p[:, [0, 2]].mean(0)
    print('seat behind the standing place', back)
    # The drinking arm of the standing man on the one who sits.
    a, b = out['Sit'], out['Drink']
    n = len(b[0]) - 1
    q = pick(a[0], np.linspace(0, len(a[0]) - 1, n + 1))
    chest = Rot.from_quat(q[:, at('Spine2')]) * Rot.from_quat(b[0][:, at('Spine2')]).inv()
    for j, nme in enumerate(OLD):
        if nme.startswith('R ') and j < at('R Thigh') or nme in ('Neck', 'Head', 'MJaw'):
            r = (chest * Rot.from_quat(b[0][:, j])).as_quat()
            q[:, j] = r * np.where((r * q[:, j]).sum(1, keepdims=True) < 0, -1, 1)
    out['Drink'] = (q, pick(a[1], np.linspace(0, len(a[1]) - 1, n + 1)), b[2])
    return out, info, float(-back)


def seat_height(mesh, clip):
    R, P = places(clip[0][:1], clip[1][:1])
    v = np.zeros_like(mesh['p'])
    for k in range(4):
        j = mesh['j'][:, k]
        v += mesh['w'][:, k:k + 1] * (np.einsum('vab,vb->va', R[0][j], mesh['p'] - PLACE[j]) + P[0][j])
    own = sum(np.where(np.isin(mesh['j'][:, k], [0, 1, at('L Thigh'), at('R Thigh')]), mesh['w'][:, k], 0) for k in range(4))
    z = v[:, 2] - P[0, 0, 2]
    s = np.sort(v[(own > .8) & (z > -.1) & (z < .18)][:, 1])
    return float(s[int(len(s) * .05)])


# ---- glb --------------------------------------------------------------------
class File:
    def __init__(self):
        self.bin, self.views, self.acc = bytearray(), [], []

    def view(self, b, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.views.append({'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(b), **({'target': target} if target else {})})
        self.bin += b
        return len(self.views) - 1

    def add(self, a, kind, ctype, target=None, norm=False, lim=False):
        self.acc.append({'bufferView': self.view(a.tobytes(), target), 'componentType': ctype, 'count': len(a), 'type': kind, **({'normalized': True} if norm else {}),
                         **({'min': a.min(0).reshape(-1).tolist(), 'max': a.max(0).reshape(-1).tolist()} if lim else {})})
        return len(self.acc) - 1


def write():
    # The outline of the head is looked at most, so it is rounded twice.
    parts = {'body': round_off(part(B, 'body')), 'head': round_off(round_off(collar(part(H, 'head'), part(B, 'body'))))}
    sole = soles(part(B, 'body'))
    motion, info, back = clips(sole)
    seat = seat_height(parts['body'], motion['Sit'])
    f, look = File(), paint()
    images, textures, materials, prims = [], [], [], []
    for k, (n, g) in enumerate(parts.items()):
        for a, size, q in zip(look[n], (2048, 1024, 512), (90, 90, 88)):
            images.append({'bufferView': f.view(webp(a, size, q)), 'mimeType': 'image/webp'})
            textures.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(images) - 1}}})
        materials.append({'name': 'Player ' + n, 'normalTexture': {'index': 3 * k + 1}, 'pbrMetallicRoughness': {
            'baseColorTexture': {'index': 3 * k}, 'metallicRoughnessTexture': {'index': 3 * k + 2}, 'metallicFactor': 0, 'roughnessFactor': 1}})
        w = np.round(g['w'] * 255).astype(int)
        w[:, 0] += 255 - w.sum(1)
        big = len(g['p']) > 65535
        prims.append({'material': k, 'indices': f.add(g['i'].astype('<u4' if big else '<u2').ravel(), 'SCALAR', 5125 if big else 5123, 34963), 'attributes': {
            'POSITION': f.add(g['p'].astype('<f4'), 'VEC3', 5126, 34962, lim=True), 'NORMAL': f.add(g['n'].astype('<f4'), 'VEC3', 5126, 34962),
            'TEXCOORD_0': f.add(g['uv'].astype('<f4'), 'VEC2', 5126, 34962), 'JOINTS_0': f.add(g['j'].astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': f.add(w.astype('u1'), 'VEC4', 5121, 34962, norm=True)}})
        print(n, len(g['i']), 'triangles', len(g['p']), 'corners')
    inv = np.tile(np.eye(4, dtype='f4'), (len(OLD), 1, 1))
    inv[:, 3, :3] = -PLACE          # written column by column
    ibm = f.add(inv.reshape(-1, 16).astype('<f4'), 'MAT4', 5126)
    nodes = [{'name': n, 'translation': (PLACE[j] - (PLACE[PARENT[j]] if PARENT[j] >= 0 else 0)).tolist(), 'children': [k for k, u in enumerate(PARENT) if u == j]} for j, n in enumerate(NAMES)]
    for n in nodes:
        if not n['children']:
            del n['children']
    nodes += [{'name': 'Player', 'mesh': 0, 'skin': 0}]
    animations = []
    for name, (q, p, length) in motion.items():
        q = q.copy()
        R = Rot.from_quat(q.reshape(-1, 4))
        time = f.add(np.linspace(0, length, len(q)).astype('<f4'), 'SCALAR', 5126, lim=True)
        samplers, channels = [], []
        for j in range(len(OLD)):
            own = Rot.from_quat(q[:, j])
            r = own.as_quat() if PARENT[j] < 0 else (Rot.from_quat(q[:, PARENT[j]]).inv() * own).as_quat()
            for k in range(1, len(r)):
                if (r[k] * r[k - 1]).sum() < 0:
                    r[k] = -r[k]
            samplers.append({'input': time, 'output': f.add(np.round(r * 32767).astype('<i2'), 'VEC4', 5122, norm=True)})
            channels.append({'sampler': j, 'target': {'node': j, 'path': 'rotation'}})
        samplers.append({'input': time, 'output': f.add(p.astype('<f4'), 'VEC3', 5126)})
        channels.append({'sampler': len(OLD), 'target': {'node': 0, 'path': 'translation'}})
        animations.append({'name': name, 'samplers': samplers, 'channels': channels})
    doc = {'asset': {'version': '2.0', 'generator': 'people/player.py', 'copyright': 'Microsoft Rocketbox, MIT, Copyright (c) 2020 Microsoft'}, 'extensionsUsed': ['EXT_texture_webp'], 'scene': 0,
           'scenes': [{'nodes': [0, len(OLD)], 'extras': {'sole': sole, 'clips': info, 'seatBack': round(back, 4), 'seatHeight': round(seat, 4)}}], 'nodes': nodes,
           'meshes': [{'name': 'Player', 'primitives': prims}], 'skins': [{'joints': list(range(len(OLD))), 'skeleton': 0, 'inverseBindMatrices': ibm}],
           'materials': materials, 'textures': textures, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': images, 'animations': animations,
           'accessors': f.acc, 'bufferViews': f.views, 'buffers': [{'byteLength': len(f.bin)}]}
    while len(f.bin) % 4:
        f.bin.append(0)
    doc['buffers'][0]['byteLength'] = len(f.bin)
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    data = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(f.bin)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(f.bin), 0x004E4942) + bytes(f.bin)
    out = sys.argv[1] if len(sys.argv) > 1 else OUT
    open(out + '.tmp', 'wb').write(data)
    os.replace(out + '.tmp', out)
    print(out, len(data), 'bytes, seat', seat, back)


if __name__ == '__main__':
    write()
