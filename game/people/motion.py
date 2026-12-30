# Motion library of the street people: 76 recordings of the Rocketbox set as one
# table of joint rotations, 30 pictures a second thinned to what the eye needs.
#   .venv/Scripts/python.exe people/motion.py
# in : .venv/people/motion/*.npz and .venv/people/raw/*.npz (blender/people_convert.py)
# out: ../Assets/People/motion.bin   int16 rows: 37 quaternions, then the pelvis in 0.1 mm
#      ../Assets/People/motion.json  joints, parents, bind poses, clips
# Walking clips start with the left foot in front, stand on the spot and carry the
# length of a full stride, measured on the recording. Every loop is closed.
import json, os, sys
import numpy as np
from scipy.spatial.transform import Rotation as Rot

RAW, OUT = '.venv/people/', '../Assets/People/'
JOINTS = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [s + ' ' + n for s in 'LR' for n in
    ('Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger01', 'Finger1', 'Finger11', 'Finger2', 'Finger21')] + \
    [s + ' ' + n for s in 'LR' for n in ('Thigh', 'Calf', 'Foot', 'Toe0')] + ['MJaw', 'LEyeBlinkTop', 'REyeBlinkTop']
at = JOINTS.index
UP = {'Pelvis': -1, 'Spine': 'Pelvis', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck', 'MJaw': 'Head', 'LEyeBlinkTop': 'Head', 'REyeBlinkTop': 'Head'}
for s in 'LR':
    for a, b in (('Clavicle', None), ('UpperArm', 'Clavicle'), ('Forearm', 'UpperArm'), ('Hand', 'Forearm'), ('Finger0', 'Hand'), ('Finger01', 'Finger0'), ('Finger1', 'Hand'),
                 ('Finger11', 'Finger1'), ('Finger2', 'Hand'), ('Finger21', 'Finger2'), ('Thigh', None), ('Calf', 'Thigh'), ('Foot', 'Calf'), ('Toe0', 'Foot')):
        UP[s + ' ' + a] = s + ' ' + b if b else 'Pelvis' if a == 'Thigh' else 'Spine2'
PARENT = [-1 if UP[j] == -1 else at(UP[j]) for j in JOINTS]
HEAD, CHEST = [4, 5, 34, 35, 36], 3
LEFT, RIGHT = list(range(6, 16)), list(range(16, 26))

SETS = {'m': 'Male_Adult_02', 'f': 'Female_Adult_02', 'b': 'Male_Child_01', 'g': 'Female_Child_01'}

# name: recording, seconds from .. to, pictures a second (0: the whole recording)
WALK = {'Walk': 'walk_neutral_02', 'WalkB': 'walk_neutral_03', 'WalkEasy': 'walk_neutral_01', 'Stroll': 'walk_stroll_01', 'Slow': 'walk_slow_01', 'Brisk': 'walk_fast_01',
        'Cool': 'walk_cool_01', 'Run': 'run_slow_01', 'Sprint': 'run_neutral_01',
        # Since 27 December 2026: from a shuffle of half a metre a second up to a flat out run.
        'Amble': 'walk_stroll_02', 'SlowB': 'walk_slow_02', 'Fast': 'walk_fast_02', 'RunB': 'run_slow_02', 'RunFast': 'run_fast_01', 'Assured': 'walk_self-assured'}
# Only recorded for one sex. The other one takes the same turns from its own bind pose.
BORROWED = {'f': {'run_slow_02', 'run_fast_01'}, 'm': {'walk_self-assured'}}
REST = {
    'Idle': ('idle_neutral_01', 8, 13, 10), 'IdleB': ('idle_neutral_03', 9, 14, 10), 'IdleC': ('idle_neutral_05', 9, 14, 10), 'IdleD': ('idle_neutral_02', 8, 13, 10),
    'Wait': ('idle_waiting_01', 12, 18, 10), 'Look': ('idle_look_around_03', 0, 0, 12), 'LookB': ('idle_look_around_01', 0, 0, 12), 'Scratch': ('idle_scratch_head_01', 0, 0, 12),
    'Hair': ('idle_touch_hair_01', 0, 0, 12), 'Leg': ('idle_shake_leg_01', 0, 0, 12), 'Phone': ('cell_phone_textmessage', 8, 13, 10), 'Call': ('cell_phone_talk_01', 10, 16, 10),
    'Bag': ('hold_bag_idle', 8, 13, 10), 'Umbrella': ('umbrella_idle_02', 6, 10, 10), 'Photo': ('take_picture', 0, 0, 12),
    'Talk': ('gestic_talk_neutral_01', 9, 14, 12), 'TalkB': ('gestic_talk_neutral_02', 9, 14, 12), 'TalkC': ('gestic_talk_relaxed_01', 9, 14, 12), 'TalkD': ('gestic_talk_excited_01', 8, 13, 12),
    'Listen': ('gestic_listen_neutral_01', 8, 14, 10), 'ListenB': ('gestic_listen_relaxed_01', 8, 14, 10), 'Nod': ('gestic_listen_accept_01', 0, 0, 12), 'NodB': ('gestic_listen_accept_03', 0, 0, 12),
    'Laugh': ('gestic_laugh_low', 5, 11, 12), 'Shrug': ('gestic_shrug_01', 0, 0, 12), 'Wave': ('wave_01', 0, 0, 15), 'WaveB': ('wave_02', 0, 0, 15),
    'Cheer': ('cheer_01', 6, 10, 15), 'CheerB': ('cheer_03', 0, 0, 15), 'CheerC': ('cheer_04', 0, 0, 15), 'Clap': ('claphands_01', 4, 8, 15), 'Drink': ('drink_drinking', 8, 12, 12), 'Cup': ('drink_idle', 6, 10, 10),
    'Sit': ('sit_chair_idle_neutral_01', 8, 13, 10), 'SitB': ('sit_chair_idle_neutral_02', 8, 13, 10), 'SitC': ('sit_chair_idle_relaxed_01', 8, 13, 10),
    'Table': ('sit_table_idle_neutral_01', 8, 13, 10), 'TableB': ('sit_table_idle_relaxed_01', 8, 13, 10),
    'IdleE': ('idle_neutral_04', 8, 12, 10), 'IdleF': ('idle_neutral_08', 8, 12, 10), 'Breathe': ('idle_breathe_02', 4, 7, 8),
    'TalkE': ('gestic_talk_cool', 8, 12, 12), 'TalkF': ('gestic_talk_relaxed_02', 8, 12, 12)}
ONCE = {'SitDown': ('sit_down_chair_01', 15), 'StandUp': ('sit_stand_up_chair_01', 15), 'TurnLeft': ('turn_left_90', 15), 'TurnRight': ('turn_right_90', 15), 'TurnBack': ('turn_left_180', 15)}
# name: legs and trunk of, head and arms of, joints, strides (walking) or 0. The upper part hangs on the chest of the lower.
MIX = {
    'WalkPhone': ('WalkEasy', 'Phone', HEAD + RIGHT, 3), 'WalkCall': ('WalkEasy', 'Call', HEAD + RIGHT, 3), 'WalkTalk': ('WalkEasy', 'TalkB', HEAD + LEFT + RIGHT, 4), 'WalkTalkB': ('Stroll', 'Talk', HEAD + LEFT + RIGHT, 3),
    'WalkBag': ('WalkEasy', 'Bag', RIGHT, 1), 'WalkUmbrella': ('Walk', 'Umbrella', LEFT, 1),
    'SitTalk': ('Sit', 'Talk', HEAD + LEFT + RIGHT, 0), 'SitTalkB': ('SitC', 'TalkC', HEAD + LEFT + RIGHT, 0), 'TableTalk': ('Table', 'Talk', HEAD + RIGHT, 0),
    'SitPhone': ('SitB', 'Phone', HEAD + RIGHT, 0), 'TableDrink': ('Table', 'Drink', HEAD + RIGHT, 0)}
FRAMES = 32



def load(sex, name):
    if name in BORROWED[sex]:
        other = 'fm'[sex == 'f']
        R, A = load(other, name)
        a, b = (np.load(RAW + 'raw/' + SETS[k] + '.npz')['bind'].astype('f8')[:, :3] for k in (other, sex))
        return R @ np.transpose(a[:, :, :3], (0, 2, 1))[None] @ b[None, :, :, :3], A * (b[0, 1, 3] / a[0, 1, 3])
    f = RAW + 'motion/' + sex + '_' + name + '.npz'
    if not os.path.exists(f):
        f = f[:-4] + '_01.npz'
    d = np.load(f)
    return d['rot'].astype('f8'), d['at'].astype('f8')


def quats(R):
    q = Rot.from_matrix(R.reshape(-1, 3, 3)).as_quat().reshape(len(R), -1, 4)
    for f in range(1, len(q)):
        q[f] *= np.where((q[f] * q[f - 1]).sum(1, keepdims=True) < 0, -1, 1)
    return q


def pick(q, x):
    """Rows at the fractional places x."""
    i = np.clip(np.floor(x).astype(int), 0, len(q) - 2)
    f = (x - i).reshape((-1,) + (1,) * (q.ndim - 1))
    a, b = q[i], q[i + 1]
    if q.ndim == 3:
        b = b * np.where((a * b).sum(2, keepdims=True) < 0, -1, 1)
    r = a * (1 - f) + b * f
    return r / np.linalg.norm(r, axis=2, keepdims=True) if q.ndim == 3 else r


def loop(q, p, low, high):
    """The stretch of low to high seconds whose ends fit best, last third second blended into what came before the start."""
    n, K = len(q), 10
    if not low or n < high * 30 * 1.05:
        a, b = 0, n - 1
        return q, p, 0
    m = Rot.from_quat(q.reshape(-1, 4)).as_matrix().reshape(n, -1)
    m = np.concatenate([m, p * 14], 1)
    v = np.concatenate([m[1:] - m[:-1], np.zeros((1, m.shape[1]))]) * 5
    m = np.concatenate([m, v], 1)
    best = (9e9, 0, 0)
    for a in range(K, n - int(low * 30), 3):
        e = np.arange(a + int(low * 30), min(n, a + int(high * 30)), 3)
        if len(e):
            d = ((m[e] - m[a]) ** 2).sum(1)
            k = d.argmin()
            if d[k] < best[0]:
                best = (d[k], a, e[k])
    _, a, b = best
    Q, P = q[a:b + 1].copy(), p[a:b + 1].copy()
    for k in range(K + 1):
        w = k / K
        w = w * w * (3 - 2 * w)
        i, o = len(Q) - 1 - K + k, a - K + k
        s = np.where((Q[i] * q[o]).sum(1, keepdims=True) < 0, -1, 1)
        r = Q[i] * (1 - w) + q[o] * s * w
        Q[i] = r / np.linalg.norm(r, axis=1, keepdims=True)
        P[i] = P[i] * (1 - w) + p[o] * w
    return Q, P, best[0] ** .5


def bake(sex):
    clips, q0 = {}, {}
    for name, rec in WALK.items():
        R, A = load(sex, rec)
        q, p = quats(R), A[:, 0].copy()
        n = len(q) - 1
        travel = p[-1] - p[0]
        p -= travel * (np.arange(n + 1) / n)[:, None]
        # The left foot farthest in front of the hips begins the stride.
        z = pick(A[:, at('L Foot'), 2:3] - A[:, 0, 2:3], np.linspace(0, n, 512, endpoint=False))[:, 0]
        x = (z.argmax() / 512 * n + np.arange(FRAMES + 1) / FRAMES * n) % n
        q[-1] = q[0]
        clips[name] = dict(q=pick(q, x), p=pick(p, x), duration=n / 30, stride=float(travel[2]))
        clips[name]['p'][:, [0, 2]] -= clips[name]['p'][:-1, [0, 2]].mean(0)
    for name, (rec, low, high, rate) in REST.items():
        R, A = load(sex, rec)
        q, p, err = loop(quats(R), A[:, 0], low, high)
        n = max(8, round((len(q) - 1) / 30 * rate))
        x = np.linspace(0, len(q) - 1, n + 1)
        clips[name] = dict(q=pick(q, x), p=pick(p, x), duration=(len(q) - 1) / 30, seam=round(float(err), 3))
        clips[name]['q'][-1], clips[name]['p'][-1] = clips[name]['q'][0], clips[name]['p'][0]
    for name, (rec, rate) in ONCE.items():
        R, A = load(sex, rec)
        q, p = quats(R), A[:, 0].copy()
        if name in ('SitDown', 'StandUp'):
            # Only the movement itself. The way of the hips over the ground is taken
            # out evenly: the crowd moves the person by that share (SEAT in court-walk.js).
            a = max(0, np.nonzero(np.linalg.norm(p - p[0], axis=1) > .015)[0][0] - 4)
            b = min(len(p) - 1, np.nonzero(np.linalg.norm(p - p[-1], axis=1) > .015)[0][-1] + 4)
            q, p = q[a:b + 1], p[a:b + 1]
            way = p[-1] - p[0]
            print(sex, name, 'hips move', way.round(3), 'in', round((b - a) / 30, 2), 's')
            p[:, [0, 2]] -= p[0, [0, 2]] + way[[0, 2]] * np.linspace(0, 1, len(p))[:, None]
        n = round((len(q) - 1) / 30 * rate)
        x = np.linspace(0, len(q) - 1, n + 1)
        clips[name] = dict(q=pick(q, x), p=pick(p, x), duration=(len(q) - 1) / 30, once=1)
    for name, (low, top, joints, strides) in MIX.items():
        a, b = clips[low], clips[top]
        upper = b['q']
        if strides:
            n = FRAMES * strides
            qa, pa = pick(a['q'], np.arange(n + 1) % FRAMES * 1.), pick(a['p'], np.arange(n + 1) % FRAMES * 1.)
            time, extra = a['duration'] * strides, dict(stride=a['stride'], strides=strides)
            whole = max(1, round(time / b['duration'])) if strides > 1 else 0
        else:
            n = max(len(a['q']), len(b['q'])) - 1
            qa, pa = pick(a['q'], np.linspace(0, len(a['q']) - 1, n + 1)), pick(a['p'], np.linspace(0, len(a['p']) - 1, n + 1))
            time, extra, whole = max(a['duration'], b['duration']), {}, 1
        x = np.linspace(0, whole, n + 1)
        qb = pick(upper, np.where(x == whole, 0 if whole else 0, x % 1) * (len(upper) - 1) if whole else np.full(n + 1, 4.))
        chest = Rot.from_quat(qa[:, CHEST]) * Rot.from_quat(qb[:, CHEST]).inv()
        q = qa.copy()
        for j in joints:
            r = (chest * Rot.from_quat(qb[:, j])).as_quat()
            q[:, j] = r * np.where((r * qa[:, j]).sum(1, keepdims=True) < 0, -1, 1)
        clips[name] = dict(q=q, p=pa, duration=time, **extra)
        clips[name]['q'][-1], clips[name]['p'][-1] = q[0], pa[0]
    for name, low in (('WalkCart', 'Stroll'), ('IdleCart', 'IdleB')):
        c = clips[low]
        clips[name] = {**c, 'q': push(sex, c['q'], c['p'], clips['Bag']['q'][3])}
    return clips


# Palms on the bar of a trolley, in metres from the middle of the hips over the ground.
BAR = (.19, 1.045, .44)


def push(sex, q, p, grip):
    """Both arms bent so that the palms lie on the bar. The recordings have no such movement."""
    bind = np.load(RAW + 'raw/' + SETS[sex] + '.npz')['bind'].astype('f8')
    own, rest = bind[:, :3, 3], Rot.from_matrix(bind[:, :3, :3])
    q = q.copy()
    along = lambda a, b: (own[at(b)] - own[at(a)])
    for f in range(len(q)):
        D = lambda j: Rot.from_quat(q[f, j]) * rest[j].inv()
        place = {0: p[f]}
        for j in range(1, 34):
            place[j] = place[PARENT[j]] + D(PARENT[j]).apply(own[j] - own[PARENT[j]])
        for side, x in (('L', 1), ('R', -1)):
            up, fore, hand = at(side + ' UpperArm'), at(side + ' Forearm'), at(side + ' Hand')
            # The hand first: fingers over the bar, palm down.
            fingers = (along(side + ' Hand', side + ' Finger1') + along(side + ' Hand', side + ' Finger2')) / 2
            across = along(side + ' Hand', side + ' Finger1') - along(side + ' Hand', side + ' Finger2')
            base = lambda u, v: np.stack([u / np.linalg.norm(u), *(lambda n: (np.cross(n, u / np.linalg.norm(u)), n))(np.cross(u, v) / np.linalg.norm(np.cross(u, v)))], 1)
            turn = base(np.array([-x * .12, -.3, .95]), np.array([-x * 1., 0, 0])) @ base(fingers, across).T
            reach = np.array([x * BAR[0], BAR[1], BAR[2]]) - turn @ (fingers / np.linalg.norm(fingers) * .085)
            shoulder, a, b = place[up], np.linalg.norm(along(side + ' UpperArm', side + ' Forearm')), np.linalg.norm(along(side + ' Forearm', side + ' Hand'))
            way = reach - shoulder
            d = min(np.linalg.norm(way), (a + b) * .995)
            n = way / np.linalg.norm(way)
            # Elbows down, back and slightly out.
            pole = np.array([x * .35, -1, -.35])
            pole -= n * (pole @ n)
            pole /= np.linalg.norm(pole)
            c = (a * a + d * d - b * b) / (2 * a * d)
            elbow = shoulder + n * a * c + pole * a * np.sqrt(max(0, 1 - c * c))
            wrist = shoulder + n * d
            for j, u, v in ((up, along(side + ' UpperArm', side + ' Forearm'), elbow - shoulder), (fore, along(side + ' Forearm', side + ' Hand'), wrist - elbow)):
                now = D(j).apply(u)
                w = np.cross(now, v)
                s = np.linalg.norm(w)
                q[f, j] = (Rot.from_rotvec(w / max(s, 1e-9) * np.arctan2(s, now @ v)) * Rot.from_quat(q[f, j])).as_quat()
            q[f, hand] = (Rot.from_matrix(turn) * rest[hand]).as_quat()
            # The fingers close as around the handle of a bag, the left hand mirrored.
            held = at('R Hand')
            for k in range(1, 7):
                r = ((Rot.from_quat(grip[held]) * rest[held].inv()).inv() * (Rot.from_quat(grip[held + k]) * rest[held + k].inv())).as_rotvec()
                if side == 'L':
                    r = r * (1, -1, -1)
                q[f, hand + k] = (Rot.from_matrix(turn) * Rot.from_rotvec(r) * rest[hand + k]).as_quat()
    for f in range(1, len(q)):
        q[f] *= np.where((q[f] * q[f - 1]).sum(1, keepdims=True) < 0, -1, 1)
    q[-1] = q[0]
    return q


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    binds = {}
    for k, who in SETS.items():
        b = np.load(RAW + 'raw/' + who + '.npz')['bind'].astype('f8')
        r = Rot.from_matrix(b[:, :3, :3]).as_quat()
        binds[k] = [[round(float(v), 6) for v in (*r[j], *b[j, :3, 3])] for j in range(len(JOINTS))]
    rows, table = [], {}
    for sex in 'mf':
        clips, start = bake(sex), 0
        table[sex] = {}
        for name, c in clips.items():
            q = np.round(c['q'].reshape(len(c['q']), -1) * 32767)
            rows.append(np.concatenate([q, np.round(c['p'] * 1e4)], 1).astype('<i2'))
            table[sex][name] = {'start': start, 'count': len(q) - 1, 'duration': round(c['duration'], 4), **{k: (round(c[k], 4) if k == 'stride' else c[k]) for k in ('stride', 'strides', 'once') if k in c}}
            start += len(q)
            if 'seam' in c and c['seam'] > .8:
                print('seam', sex, name, c['seam'])
        table[sex]['rows'] = start
        print(sex, 'clips', len(clips), 'rows', start)
    data = np.concatenate(rows)
    data.tofile(OUT + 'motion.bin')
    json.dump({'joints': JOINTS, 'parent': PARENT, 'bind': binds, 'clips': {s: {k: v for k, v in t.items() if k != 'rows'} for s, t in table.items()}, 'rows': {s: t['rows'] for s, t in table.items()}},
              open(OUT + 'motion.json', 'w'), separators=(',', ':'))
    print('motion.bin', data.nbytes, 'bytes')
    # The list of people carries the table as well (people/bake.py writes both together).
    if os.path.exists(OUT + 'people.json'):
        doc, own = json.load(open(OUT + 'people.json', encoding='utf8')), json.load(open(OUT + 'motion.json'))
        doc.update(own)
        json.dump(doc, open(OUT + 'people.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
