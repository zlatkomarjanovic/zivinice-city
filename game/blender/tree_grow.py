"""Grows the trees of the kit. Plain numpy and scipy, no Blender needed.

A broadleaf crown is a cloud of light points inside an uneven envelope. Branches
grow towards the points they are closest to until every point is taken (space
colonisation, Runions et al. 2007), so limbs share the light, lumps and gaps
appear where the envelope has them, and no two sides of a crown match. Thickness
follows from the number of twigs a branch carries. Conifers grow whorl by whorl.

Leaves are sprays photographed by tree_sprays.py: one folded card per twig end.
Coordinates here are the game's: x east, y up, z south, metres.

Vertex layout of a level: POSITION, NORMAL (of the card or the bark), TEXCOORD_0,
_CROWN (smooth normal of the crown volume xyz, openness to the sky w) and
_WIND (phase of the limb, how far the limb gives, flutter towards the tip, and
255 for a leaf or the bark layer).
"""
import json, math, struct
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates

TAU = 2 * math.pi
UP = np.array([0., 1., 0.])


def norm(v, axis=-1):
    return v / np.maximum(np.linalg.norm(v, axis=axis, keepdims=True), 1e-9)


# ------------------------------------------------------------------ envelope
PROFILE = {
    # height through the crown 0..1 to radius 0..1
    'round': lambda t: np.sin(math.pi * np.clip(t * .88 + .10, 0, 1)) ** .62,
    'ovoid': lambda t: np.sin(math.pi * np.clip(t ** .82 * .90 + .09, 0, 1)) ** .72,
    'wide': lambda t: np.clip(.52 + 1.02 * np.sin(math.pi * np.clip(t * .82 + .06, 0, 1)), 0, 1) * np.clip((1.03 - t) * 2.6, 0, 1) ** .62,
    'column': lambda t: (.45 + .55 * np.sin(math.pi * np.clip(t * .9 + .05, 0, 1)) ** .8) * np.clip((1.02 - t) * 4, 0, 1) ** .6,
    'dome': lambda t: np.sqrt(np.clip(1 - (t * .97) ** 2.4, 0, 1)) * (.80 + .20 * np.clip(t * 5, 0, 1)),
    'umbrella': lambda t: (.45 + .55 * np.clip(t * 1.6, 0, 1)) * np.sqrt(np.clip(1 - np.clip((t - .55) / .47, 0, 1) ** 2, 0, 1)),
}


def lumps(rng, amp):
    """Uneven outline: a few broad bulges that change with height."""
    k = np.array([1, 2, 3, 4, 6])
    ph, fr = rng.uniform(0, TAU, 5), rng.uniform(-5, 5, 5)
    w = rng.uniform(.5, 1, 5) / np.sqrt(k)
    return lambda az, t: 1 + amp * sum(w[i] * np.cos(k[i] * az + ph[i] + fr[i] * t) for i in range(5)) / w.sum() * 1.6


def lobes(sp, rng, prof, lump):
    """The leaf clouds of a crown: centres, radii and flatness. Few large ones low
    down, smaller ones towards the top, some limbs reach beyond their neighbours."""
    n = sp.get('clouds', 0)
    if not n:
        return None
    H, R, base = sp['H'], sp['R'], sp['base']
    size = sp.get('cloud', .36)
    turn = rng.uniform(0, TAU)
    side = rng.uniform(0, TAU)      # the crown leans a little to its sunny side
    c, r, f = [], [], []
    for i in range(n):
        t = np.clip(((i + .5 + rng.uniform(-.35, .35)) / n) ** .92, .03, .97)
        a = turn + i * 2.39996 + rng.uniform(-.45, .45)
        lim = float(prof(np.array(t)) * lump(a, t)) * (1 + .10 * math.cos(a - side))
        k = size * rng.uniform(.74, 1.30) * (1.12 - .34 * t)
        out = max(0., lim - k * .80) * rng.uniform(.84, 1.10)
        c.append([math.cos(a) * out * R, base + t * (H - base), math.sin(a) * out * R])
        r.append(k * R)
        f.append(rng.uniform(.62, .92) * sp.get('flat', 1.))
    # The heart of the crown and its top.
    c.append([math.cos(side) * .12 * R, base + .90 * (H - base), math.sin(side) * .12 * R]); r.append(size * R * .95); f.append(1.05)
    c, r, f = np.array(c), np.array(r), np.array(f)
    # A flat crown on a tall tree: clouds grow with the height of the crown as well.
    f = np.clip(f * max(1., (H - base) / (2.3 * R)) ** .55, .5, 1.7)
    return c, r, f


# ------------------------------------------------------------------- skeleton
class Tree:
    def __init__(s, sp, rng):
        s.sp, s.rng = sp, rng
        s.chains = []   # (points, radii, phase, give per point)
        s.sprays = []   # (base, direction, face, size, phase, give)


def colonise(sp, rng):
    H, R, base = sp['H'], sp['R'], sp['base']
    prof, lump = PROFILE[sp['shape']], lumps(rng, sp.get('uneven', .22))
    count = int(sp.get('points', 1500))
    pts = []
    holes = []
    for _ in range(3 if sp.get('clouds') else sp.get('gaps', 7)):
        a, t = rng.uniform(0, TAU), rng.uniform(.12, .85)
        r = R * prof(np.array(t)) * rng.uniform(.62, 1.02)
        holes.append((np.array([math.cos(a) * r, base + t * (H - base), math.sin(a) * r]), rng.uniform(.11, .21) * R))
    clouds = lobes(sp, rng, prof, lump)
    while sum(map(len, pts)) < count:
        n = count * 3
        t, a, q = rng.random(n), rng.uniform(0, TAU, n), np.sqrt(rng.random(n))
        lim = prof(t) * lump(a, t)
        p = np.stack([np.cos(a) * q * R, base + t * (H - base), np.sin(a) * q * R], 1)
        if clouds is None:
            keep = (q < lim) & (rng.random(n) < .22 + .78 * (q / np.maximum(lim, .05)) ** 1.6)
        else:
            # Leaves stand in clouds at the ends of the limbs, thick on the side that
            # sees the sky. Between the clouds stays air, inside only a few shoots.
            c, r, flat = clouds
            d = (p[:, None] - c[None]) / r[None, :, None] / np.array([1, 1, 1]) * np.stack([np.ones_like(flat), 1 / flat, np.ones_like(flat)], 1)[None]
            far = np.linalg.norm(d, axis=2)
            k = far.argmin(1)
            deep, top = far[np.arange(n), k], d[np.arange(n), k, 1]
            keep = (deep < 1) & (q < lim * 1.12) & (rng.random(n) < (.10 + .90 * deep ** 2) * np.clip(.80 + .55 * top, .12, 1))
        p = p[keep]
        for c_, r_ in holes:
            p = p[np.linalg.norm(p - c_, axis=1) > r_]
        pts.append(p)
    pts = np.concatenate(pts)[:count]
    step = sp.get('step', .024) * H
    reach, kill = sp.get('reach', 7.) * step, sp.get('kill', 2.1) * step

    # The trunk, wandering a little, with one or more leaders.
    pos, parent, heading = [np.array([0, -.25, 0.])], [-1], [UP]
    lean = rng.normal(size=2) * .035
    top = base + sp.get('trunk', .45) * (H - base)
    d, p, last = norm(np.array([lean[0], 1, lean[1]])), pos[0], 0
    while p[1] < top:
        d = norm(d + np.array([rng.normal() * .05, .06, rng.normal() * .05]))
        p = p + d * step
        pos.append(p); parent.append(last); heading.append(d)
        last = len(pos) - 1
    for k in range(sp.get('leaders', 1) - 1):
        at = int(last * rng.uniform(.52, .72))
        a = k * 2.4 + rng.uniform(0, 1)
        d, p, up = norm(np.array([math.cos(a) * .55, 1, math.sin(a) * .55])), pos[at], at
        while p[1] < top * rng.uniform(.92, 1.05):
            d = norm(d + np.array([rng.normal() * .06, .08, rng.normal() * .06]))
            p = p + d * step
            pos.append(p); parent.append(up); heading.append(d)
            up = len(pos) - 1
    low = base - .04 * H
    trop = sp.get('tropism', .10)
    pos, heading, parent = np.array(pos), np.array(heading), list(parent)
    left = pts
    for it in range(170):
        if not len(left):
            break
        ok = np.nonzero(pos[:, 1] > low)[0]
        tree = cKDTree(pos[ok])
        dist, near = tree.query(left)
        near = ok[near]
        use = dist < (reach if it > 2 else 1e9)
        if not use.any():
            break
        push = np.zeros_like(pos)
        np.add.at(push, near[use], norm(left[use] - pos[near[use]]))
        grow = np.nonzero(np.linalg.norm(push, axis=1) > 1e-6)[0]
        dirs = norm(norm(push[grow]) + heading[grow] * sp.get('stiff', .42) + np.array([0, trop, 0]) + rng.normal(size=(len(grow), 3)) * sp.get('crook', .16))
        new = pos[grow] + dirs * step
        # Do not grow twice into the same place.
        far = tree.query(new)[0] > step * .42
        if not far.any():
            break
        parent += grow[far].tolist()
        pos = np.concatenate([pos, new[far]])
        heading = np.concatenate([heading, dirs[far]])
        left = left[cKDTree(pos).query(left)[0] > kill]
    return pos, np.array(parent), heading, step


def limbs(tree, pos, parent, heading, step):
    sp, rng = tree.sp, tree.rng
    n = len(pos)
    kids = [[] for _ in range(n)]
    for i in range(1, n):
        kids[parent[i]].append(i)
    tips = np.zeros(n)
    order = np.argsort(-np.arange(n))
    for i in order:
        if not kids[i]:
            tips[i] = 1
        if parent[i] >= 0:
            tips[parent[i]] += tips[i]
    thin = sp.get('twig', .0055)
    e = math.log(max(tips[0], 2)) / math.log(sp['r0'] / thin)
    rad = thin * tips ** (1 / e)
    chain = [(0, -1, None)]
    trunk_y = max(sp['base'], .1)
    give = np.zeros(n)
    phase = np.zeros(n)
    while chain:
        start, join, ph = chain.pop()
        ids = [join, start] if join >= 0 else [start]
        while kids[ids[-1]]:
            c = sorted(kids[ids[-1]], key=lambda i: -tips[i])
            ids.append(c[0])
            for o in c[1:]:
                chain.append((o, ids[-2] if len(ids) > 1 else -1, None if ph is None and rad[o] > .5 * sp['r0'] else ph if ph is not None else rng.random()))
        ids = np.array(ids)
        p, r = pos[ids].copy(), rad[ids].copy()
        if join >= 0:
            r[0] = min(rad[join], r[1] * 1.25)
        # Round the kinks that the growth steps leave.
        for _ in range(2):
            if len(p) > 3:
                p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25
        q = ph if ph is not None else .5
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        begin = give[join] if join >= 0 else 0.
        g = begin + run / max(sp['H'], 1) * (1.6 if ph is not None else .10) * np.clip(1 - r / (.6 * sp['r0']), .03, 1)
        give[ids[1:] if join >= 0 else ids] = g[1:] if join >= 0 else g
        phase[ids] = q
        pos[ids[1:]] = p[1:]
        tree.chains.append((p, r, q, np.minimum(g, 1)))
    return rad, np.minimum(give, 1), phase, np.array([len(k) for k in kids])


def spread(cand, weight, want, rng):
    """Largest even subset: raises the spacing until about `want` points remain."""
    lo, hi = .02, 3.
    order = np.argsort(-(weight + rng.random(len(cand)) * .4))
    tree = cKDTree(cand)
    best = order
    for _ in range(14):
        mid = (lo + hi) / 2
        taken, dead = [], np.zeros(len(cand), bool)
        for i in order:
            if dead[i]:
                continue
            taken.append(i)
            dead[tree.query_ball_point(cand[i], mid)] = True
        best = taken
        if len(taken) > want:
            lo = mid
        else:
            hi = mid
        if abs(len(taken) - want) < want * .03:
            break
    return np.array(best)


def broadleaf(sp, seed):
    rng = np.random.default_rng(seed)
    tree = Tree(sp, rng)
    pos, parent, heading, step = colonise(sp, rng)
    rad, give, phase, kids = limbs(tree, pos, parent, heading, step)
    # Sprays sit on everything thinner than a finger, ends first.
    thick = sp.get('bare', .022)
    use = np.nonzero((rad < thick) & (parent >= 0) & (pos[:, 1] > sp['base'] * .8))[0]
    mids = pos[use] * .5 + pos[parent[use]] * .5
    cand = np.concatenate([pos[use], mids])
    ids = np.concatenate([use, use])
    end = np.concatenate([(kids[use] == 0) * 1., np.zeros(len(use))])
    pick = spread(cand, end, sp['sprays'], rng)
    axis = norm(pos[ids[pick]] - pos[parent[ids[pick]]])
    c = np.array([0, sp['base'] + .42 * (sp['H'] - sp['base']), 0])
    out = norm(cand[pick] - c)
    if sp.get('clouds'):
        # Out of the cloud they belong to, not only out of the whole crown.
        near = cKDTree(cand[pick])
        mass = np.array([cand[pick][near.query_ball_point(q, sp['R'] * sp.get('cloud', .36) * 1.1)].mean(0) for q in cand[pick]])
        out = norm(out * .45 + norm(cand[pick] - mass) * .75)
    size = sp['card']
    for j, i in enumerate(pick):
        a, o = axis[j], out[j]
        side = norm(np.cross(a, rng.normal(size=3)))
        if end[i]:
            d = a * .75 + o * .35 + side * .25
        else:
            t = rng.uniform(.55, .95)
            d = a * math.cos(t) + side * math.sin(t) + o * .45
        d = norm(d + np.array([0, -sp.get('hang', .12), 0]) + rng.normal(size=3) * .12)
        # A spray turns its face to the light: up and out of the crown.
        f = UP * sp.get('face_up', .55) * (.7 if sp.get('clouds') else 1) + o * .75 + rng.normal(size=3) * sp.get('turn', .42) * (1.25 if sp.get('clouds') else 1)
        tree.sprays.append((cand[i], d, f, size * rng.uniform(.80, 1.22), phase[ids[i]], give[ids[i]]))
    if sp.get('weep'):
        weep(tree, pos, rad, give, phase, kids, rng)
    return tree


def weep(tree, pos, rad, give, phase, kids, rng):
    """Willow: curtains of rods that hang from the outer limbs."""
    sp = tree.sp
    use = np.nonzero((rad < .030) & (pos[:, 1] > sp['base'] + .30 * (sp['H'] - sp['base'])))[0]
    q = spread(pos[use], np.hypot(pos[use, 0], pos[use, 2]) / sp['R'], sp['weep'], rng)
    for i in use[q]:
        o = norm(np.array([pos[i, 0], 0, pos[i, 2]]))
        length = min(rng.uniform(.22, .48) * sp['H'], pos[i, 1] - rng.uniform(.5, 2.2))
        n = max(2, int(length / (sp['card'] * .62)))
        p = pos[i].copy()
        d = norm(o * .8 + UP * .35)
        pts = [p.copy()]
        for k in range(n):
            d = norm(d + np.array([0, -1.3, 0]) + rng.normal(size=3) * .08)
            g = min(1, give[i] + (k + 1) / n * .55)
            f = o + rng.normal(size=3) * .55
            tree.sprays.append((p.copy(), d, f, sp['card'] * rng.uniform(.85, 1.15), phase[i], g))
            p = p + d * length / n
            pts.append(p.copy())
        tree.chains.append((np.array(pts), np.linspace(.008, .003, n + 1), phase[i], np.linspace(give[i], min(1, give[i] + .55), n + 1)))


def spruce(sp, seed):
    rng = np.random.default_rng(seed)
    tree = Tree(sp, rng)
    H, R, base = sp['H'], sp['R'], sp['base']
    n = 26
    lean = rng.normal(size=2) * .008
    y = np.linspace(-.12, H, n)
    trunk = np.stack([lean[0] * y * y / H + np.cumsum(rng.normal(size=n)) * .010, y, lean[1] * y * y / H + np.cumsum(rng.normal(size=n)) * .010], 1)
    trad = sp['r0'] * (1 - np.clip(y / H, 0, 1)) ** .85 + .012
    tree.chains.append((trunk, trad, .5, np.clip(y / H, 0, 1) ** 2 * .22))
    at = lambda h: np.array([np.interp(h, y, trunk[:, k]) for k in range(3)])
    h, turn = base, rng.uniform(0, TAU)
    weak = lumps(rng, sp.get('uneven', .20))
    while h < H * .985:
        t = (h - base) / (H - base)
        gap = sp['gap'] * (1 - .55 * t) * rng.uniform(.75, 1.3)
        count = rng.integers(4, 7) if t < .85 else rng.integers(3, 5)
        for k in range(count):
            az = turn + k * TAU / count + rng.uniform(-.35, .35)
            full = R * (1 - t) ** sp.get('taper', .86) * (.62 + .38 * min(1, t * 9 + .35)) + .16
            L = full * weak(az, t * 4) * rng.uniform(.62, 1.12)
            if rng.random() < sp.get('lost', .07) and t > .05:
                continue
            o = np.array([math.cos(az), 0, math.sin(az)])
            # Young branches climb, old ones sag under their weight and lift the tip.
            pitch = sp.get('pitch', .10) + .62 * t ** 1.5 - .30 * (1 - t) + rng.uniform(-.12, .12)
            m = max(4, int(L / .32))
            s = np.linspace(0, 1, m)
            p0 = at(h + rng.uniform(-.5, .5) * gap)
            sag = sp.get('sag', .20) * (1 - t * .8)
            pts = p0 + np.outer(s * L * math.cos(pitch), o) + np.outer(s * L * math.sin(pitch) - sag * L * (s ** 2 - .75 * s ** 4), UP)
            pts[1:] += np.cumsum(rng.normal(size=(m - 1, 3)) * .012 * L, 0) * .5
            r = np.linspace(.010 + .012 * L * .55, .004, m)
            ph = rng.random()
            g = s * min(1, L / 3.2) * .75
            tree.chains.append((pts, r, ph, g))
            size = sp['card']
            step = size * sp.get('dense', .42)
            k2 = max(1, int(L * .88 / step))
            for j in range(k2 + 1):
                u = 1 - (j + rng.uniform(0, .5)) / (k2 + 1) * .90
                i = min(int(u * (m - 1)), m - 2)
                f = u * (m - 1) - i
                p = pts[i] * (1 - f) + pts[i + 1] * f
                a = norm(pts[i + 1] - pts[i])
                side = norm(np.cross(a, UP))
                gg = np.interp(u, s, g)
                if j == 0:
                    tree.sprays.append((p - a * size * .45, a + UP * .10, UP + rng.normal(size=3) * .25, size * rng.uniform(.75, 1.05), ph, gg))
                    continue
                for q in (-1, 1):
                    w = rng.uniform(.62, 1.05)
                    # Side shoots hang from the branch like a fringe.
                    drop = sp.get('fringe', .42) * rng.uniform(.5, 1.5) * (1 - .55 * t)
                    d = a * math.cos(w) + side * q * math.sin(w) - UP * drop
                    face = UP * .9 + side * q * .55 + rng.normal(size=3) * .30
                    tree.sprays.append((p, d, face, size * rng.uniform(.70, 1.12) * min(1, .55 + L / 2.6), ph, gg))
        h += gap
        turn += rng.uniform(.5, 1.6)
    p = at(H * .97)
    for k in range(3):
        a = k * 2.1
        tree.sprays.append((p - UP * .3, UP + .12 * np.array([math.cos(a), 0, math.sin(a)]), np.array([math.cos(a), .2, math.sin(a)]), sp['card'] * .8, .5, .25))
    return tree


def fan(sp, seed):
    """Thuja and cypress: upright flat fans that clothe a slim closed body."""
    rng = np.random.default_rng(seed)
    tree = Tree(sp, rng)
    H, R = sp['H'], sp['R']
    weak = lumps(rng, sp.get('uneven', .10))
    prof = lambda t: np.clip(np.minimum((t + .05) * 5.5, 1) ** .6 * (1 - t ** sp.get('point', 2.2)) ** .75, .04, 1)
    tree.chains.append((np.array([[0, -.1, 0], [0, H * .3, 0], [0, H * .82, 0]]), np.array([.06, .05, .015]) * H / 4, .5, np.zeros(3)))
    n = sp['sprays']
    for i in range(n):
        t = ((i + rng.random()) / n) ** .92 * .97
        a = i * 2.39996 + rng.uniform(-.3, .3)
        r = R * prof(np.array(t)) * weak(a, t * 3)
        o = np.array([math.cos(a), 0, math.sin(a)])
        size = sp['card'] * rng.uniform(.75, 1.25) * (1 - .35 * t)
        p = o * max(0, r - size * .30) * rng.uniform(.72, 1.0) + UP * (t * H - size * .35)
        d = UP * rng.uniform(.9, 1.3) + o * rng.uniform(.10, .55) * (1 - t * .6)
        s = np.cross(o, UP)
        f = o * rng.uniform(.45, 1) + s * rng.uniform(-.9, .9)
        tree.sprays.append((p, d, f, size, rng.random(), .12 + .5 * t))
    tree.core = [(np.array([0, y * H, 0]), R * float(prof(np.array(y))) * .60) for y in np.linspace(.03, .90, 9)]
    return tree


def juniper(sp, seed):
    """Low spreading juniper: many stems lean out of one root."""
    rng = np.random.default_rng(seed)
    tree = Tree(sp, rng)
    for i in range(sp.get('stems', 22)):
        az, lift = i * 2.39996 + rng.uniform(-.4, .4), rng.uniform(.18, 1.05)
        L = sp['R'] * rng.uniform(.62, 1.05) * (1 - .30 * max(0, lift - .5))
        o = np.array([math.cos(az), 0, math.sin(az)])
        s = np.linspace(0, 1, 7)
        pts = np.outer(s * L * math.cos(lift), o) + np.outer(s * L * math.sin(lift) - .18 * L * s ** 2 + .04, UP)
        ph = rng.random()
        tree.chains.append((pts, np.linspace(.022, .005, 7), ph, s * .5))
        for j in range(6):
            u = .28 + .72 * (j + rng.random() * .5) / 6
            p = pts[0] + (pts[-1] - pts[0]) * u + UP * .18 * L * (u - u * u)
            a = norm(pts[-1] - pts[0])
            side = norm(np.cross(a, UP)) * (1 if j % 2 else -1)
            tree.sprays.append((p, a * .8 + side * rng.uniform(.1, .7) + UP * rng.uniform(.1, .5), UP + o * .4 + rng.normal(size=3) * .4, sp['card'] * rng.uniform(.8, 1.2), ph, .5 * u))
    return tree


# ---------------------------------------------------------------- light, normals
def crown_field(sprays, cell=.36):
    """Leaf density on a grid, its smooth gradient, and how much sky each point sees."""
    c = np.array([s[0] + norm(np.asarray(s[1], float)) * s[3] * .5 for s in sprays])
    w = np.array([s[3] ** 2 for s in sprays])
    lo, hi = c.min(0) - 2, c.max(0) + 2
    n = np.ceil((hi - lo) / cell).astype(int) + 1
    g = np.zeros(n)
    i = np.round((c - lo) / cell).astype(int)
    np.add.at(g, tuple(i.T), w)
    solid = gaussian_filter(g, 1.1) / cell ** 3
    soft = gaussian_filter(g, 1.45)
    grad = np.stack(np.gradient(soft), 0)

    def normal(p):
        q = ((p - lo) / cell).T
        return -np.stack([map_coordinates(grad[k], q, order=1, mode='nearest') for k in range(3)], 1)

    dirs = []
    for k in range(22):
        y = -.25 + 1.25 * (k + .5) / 22
        a = k * 2.39996
        r = math.sqrt(max(0, 1 - y * y))
        dirs.append((np.array([math.cos(a) * r, y, math.sin(a) * r]), .35 + .65 * max(0, y)))

    def openness(p, k=.42):
        total, weight = np.zeros(len(p)), 0
        for d, w in dirs:
            depth = np.zeros(len(p))
            for s in np.arange(.35, 6.5, .45):
                q = ((p + d * s - lo) / cell).T
                depth += map_coordinates(solid, q, order=1, mode='constant') * .45
            total += np.exp(-k * depth) * w
            weight += w
        return total / weight
    return normal, openness


# ----------------------------------------------------------------------- meshes
class Level:
    def __init__(s):
        s.pos, s.nor, s.uv, s.crown, s.wind, s.idx, s.n = [], [], [], [], [], [], 0

    def add(s, pos, nor, uv, crown, wind, idx):
        s.pos.append(pos); s.nor.append(nor); s.uv.append(uv); s.crown.append(crown); s.wind.append(wind)
        s.idx.append(np.asarray(idx) + s.n)
        s.n += len(pos)

    def done(s):
        return [np.concatenate(a) for a in (s.pos, s.nor, s.uv, s.crown, s.wind)] + [np.concatenate(s.idx).reshape(-1)]


def simplify(p, r, tol):
    """Douglas-Peucker on a limb, allowed to err by a share of its own radius."""
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        d = p[b] - p[a]
        l = max(np.linalg.norm(d), 1e-6)
        k = np.arange(a + 1, b)
        t = np.clip(((p[k] - p[a]) @ d) / l ** 2, 0, 1)
        err = np.linalg.norm(p[k] - p[a] - np.outer(t, d), axis=1)
        err = np.maximum(err, np.abs(r[k] - (r[a] + (r[b] - r[a]) * t))) - tol * r[k]
        m = np.argmax(err)
        if err[m] > tol * .012:
            keep[k[m]] = True
            todo += [(a, k[m]), (k[m], b)]
    return np.nonzero(keep)[0]


def bark(level, tree, layer, thin, sides, tol, normal, openness, flare):
    sp = tree.sp
    for p, r, ph, g in tree.chains:
        if r.max() < thin:
            continue
        stop = max(2, int(np.count_nonzero(r > thin * .8)) + 1)
        p, r, g = p[:stop], r[:stop].copy(), g[:stop]
        trunk = p[0, 1] < 0
        if trunk and flare:
            # Subdivide the foot so that the roots can spread.
            y = np.array([-.02, .07, .17, .34, .62, 1.])
            q = np.stack([np.interp(y, p[:, 1], p[:, k]) for k in range(3)], 1)
            rr = np.interp(y, p[:, 1], r)
            rest = p[:, 1] > 1.2
            p = np.concatenate([p[:1], q, p[rest]]); r = np.concatenate([r[:1], rr, r[rest]]); g = np.concatenate([g[:1], g[:1].repeat(6), g[rest]])
            keep = np.concatenate([np.arange(7), 7 + simplify(p[7:], r[7:], tol)]) if len(p) > 9 else np.arange(len(p))
        else:
            keep = simplify(p, r, tol)
        p, r, g = p[keep], r[keep], g[keep]
        n = len(p)
        if n < 2:
            continue
        s = next(k for lim, k in sides if r.max() >= lim)
        tan = norm(np.gradient(p, axis=0))
        a = norm(np.cross(tan[0], [.3, .1, .9]))
        # A whole number of repeats closes the seam, the same scale runs along the limb.
        circ = max(1, round(TAU * r.max()))
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]) * circ / max(TAU * r.max(), .12)
        P, N, U = [], [], []
        h = np.arange(s + 1) / s * TAU
        for i in range(n):
            a = norm(a - tan[i] * (a @ tan[i]))
            b = np.cross(tan[i], a)
            o = np.outer(np.cos(h), a) + np.outer(np.sin(h), b)
            rr = r[i] * np.ones(s + 1)
            if trunk and flare:
                # Root buttresses: a few broad ones run up the trunk, the rest is soft.
                own = sp['r0'] * 17 + sp['H']
                f = math.exp(-max(0, p[i, 1]) / (.13 + .55 * sp['r0']))
                ridge = .5 + .5 * np.cos(h * 4 + own + .5 * np.sin(h + own))
                rr *= 1 + f * (.26 + .62 * ridge ** 2 + .16 * np.cos(h * 3 + own * 2))
            P.append(p[i] + o * rr[:, None])
            N.append(o)
            U.append(np.stack([h / TAU * circ, np.full(s + 1, run[i])], 1))
        P, N, U = np.concatenate(P), np.concatenate(N), np.concatenate(U)
        k = np.arange(s)
        rows = [np.stack([i * (s + 1) + k, (i + 1) * (s + 1) + k, i * (s + 1) + k + 1, i * (s + 1) + k + 1, (i + 1) * (s + 1) + k, (i + 1) * (s + 1) + k + 1], 1).reshape(-1) for i in range(n - 1)]
        open_ = openness(P + N * .25, .30) * np.where(P[:, 1] < .12, .55, 1)
        crown = np.concatenate([N, np.clip(.20 + .80 * open_, 0, 1)[:, None]], 1)
        wind = np.stack([np.full(len(P), ph), np.repeat(g, s + 1), np.zeros(len(P)), np.full(len(P), layer / 255)], 1)
        level.add(P, N, U, crown, wind, np.concatenate(rows))


def core(level, tree, layer):
    if not hasattr(tree, 'core'):
        return
    s = 9
    P, N = [], []
    for c, r in tree.core:
        for k in range(s):
            a = k / s * TAU
            o = np.array([math.cos(a), 0, math.sin(a)])
            P.append(c + o * r); N.append(o)
    P, N = np.array(P), np.array(N)
    idx = [v for i in range(len(tree.core) - 1) for k in range(s) for v in (i * s + k, (i + 1) * s + k, i * s + (k + 1) % s, i * s + (k + 1) % s, (i + 1) * s + k, (i + 1) * s + (k + 1) % s)]
    level.add(P, N, P[:, :2] * .5, np.concatenate([N, np.full((len(P), 1), .32)], 1),
              np.tile([.5, .1, 0, layer / 255], (len(P), 1)), idx)


def leaves(level, tree, tile, sprays, grow, folded, normal, openness, rng):
    base = np.array([s[0] for s in sprays])
    d = norm(np.array([np.asarray(s[1], float) for s in sprays]))
    face = np.array([np.asarray(s[2], float) for s in sprays])
    size = np.array([s[3] for s in sprays]) * grow
    ph, give = np.array([s[4] for s in sprays]), np.array([s[5] for s in sprays])
    n = len(sprays)
    side = norm(np.cross(d, face))
    face = np.cross(side, d)
    aspect = tree.sp.get('aspect', 1.)
    foot = base - d * (size * .10)[:, None]
    mid = foot + d * (size * .5)[:, None]
    # Darkness deep in the crown and the soft normal of the crown surface.
    vis = np.clip(openness(mid), 0, 1)
    c = np.array([0, tree.sp['base'] + .40 * (tree.sp['H'] - tree.sp['base']), 0])
    soft = norm(norm(normal(mid)) * .8 + norm((mid - c) * [1, .8, 1]) * .30 + UP * .22)
    flip = rng.random(n) < .5
    which = rng.integers(0, 2, n)
    u0 = (tile % 4) / 4 + np.where(which == 1, .25, 0.)
    v0 = (tile // 4) / 8
    P, N, U, C, W = [], [], [], [], []
    cols = (-1, 0, 1) if folded else (-1, 1)
    fold, droop = rng.uniform(.10, .34, n) * tree.sp.get('fold', 1.), rng.uniform(.02, .20, n) * tree.sp.get('droop', 1.)
    for v in (0, 1):
        for x in cols:
            lift = (-fold * .30 if x else fold * .30) if folded else 0
            p = foot + d * (size * v)[:, None] + side * (x * size * .5 * aspect)[:, None] + face * ((lift - droop * v) * size)[:, None]
            tilt = side * (x * fold * .75)[:, None] if folded else 0
            P.append(p)
            N.append(norm(face + tilt + d * (v * droop * 1.2)[:, None]))
            q = np.where(flip, -x, x) * .5 + .5
            e = .0015
            U.append(np.stack([u0 + (e + q * (1 - 2 * e)) * .25, np.full(n, v0 + (1 - e - v * (1 - 2 * e)) * .125)], 1))
            C.append(np.concatenate([soft, vis[:, None]], 1))
            W.append(np.stack([ph, give, np.full(n, v * (.55 + .45 * abs(x))), np.ones(n)], 1))
    k = len(cols)
    order = lambda a: np.stack(a, 1).reshape(-1, a[0].shape[1])
    m = 2 * k
    f = [(0, 1, k), (1, k + 1, k)] if not folded else [(0, 1, 3), (1, 4, 3), (1, 2, 4), (2, 5, 4)]
    idx = (np.arange(n)[:, None, None] * m + np.array(f)[None]).reshape(-1)
    level.add(order(P), order(N), order(U), order(C), order(W), idx)
    return vis


# ------------------------------------------------------------------------- GLB
def write_glb(path, title, name, levels, card):
    """LOD0 and LOD1 as one mesh each, LOD2 as the quad that carries the picture of the tree."""
    blob, views, acc, meshes, nodes = bytearray(), [], [], [], []

    def put(a, target, comp, kind, normalized=False, box=False, stride=0):
        while len(blob) % 4:
            blob.append(0)
        raw = a.tobytes()
        views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(raw), target=target))
        blob.extend(raw)
        if stride:
            views[-1]['byteStride'] = stride
        e = dict(bufferView=len(views) - 1, componentType=comp, count=len(a) if a.ndim > 1 else a.size, type=kind)
        if normalized:
            e['normalized'] = True
        if box:
            e['min'], e['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(e)
        return len(acc) - 1

    def mesh(label, pos, nor, uv, crown, wind, idx, material):
        at = dict(POSITION=put(pos.astype('<f4'), 34962, 5126, 'VEC3', box=True), NORMAL=put(np.pad(np.round(np.clip(nor, -1, 1) * 127).astype('i1'), ((0, 0), (0, 1))), 34962, 5120, 'VEC3', True, stride=4),
                  TEXCOORD_0=put(uv.astype('<f4'), 34962, 5126, 'VEC2'))
        if crown is not None:
            at['_CROWN'] = put(np.round(np.clip(crown, -1, 1) * 127).astype('i1'), 34962, 5120, 'VEC4', True)
            at['_WIND'] = put(np.round(np.clip(wind, 0, 1) * 255).astype('u1'), 34962, 5121, 'VEC4', True)
        big = len(pos) > 65535
        i = put(idx.astype('<u4' if big else '<u2'), 34963, 5125 if big else 5123, 'SCALAR')
        meshes.append(dict(name=label, primitives=[dict(attributes=at, indices=i, material=material)]))
        nodes.append(dict(mesh=len(meshes) - 1, name=label))
        return len(nodes) - 1

    roots = []
    for i, l in enumerate(levels):
        k = mesh('tree%d' % i, *l, 0)
        nodes.append(dict(name='LOD%d' % i, children=[k]))
        roots.append(len(nodes) - 1)
    R, H = card
    q = np.array([[-R, 0, 0], [R, 0, 0], [-R, H, 0], [R, H, 0]], float)
    k = mesh('card', q, np.tile([0, 0, 1.], (4, 1)), np.array([[0, 1], [1, 1], [0, 0], [1, 0]], float), None, None, np.array([0, 1, 2, 1, 3, 2]), 1)
    nodes.append(dict(name='LOD2', children=[k]))
    roots.append(len(nodes) - 1)
    grey = dict(baseColorFactor=[.09, .13, .05, 1], metallicFactor=0, roughnessFactor=.9)
    doc = dict(asset=dict(version='2.0', generator='Zivinice tree_grow'), scene=0,
               extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'],
               scenes=[dict(name='Scene', nodes=roots, extras=dict(title=title, group='Drveće', status='estimated'))],
               nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))],
               materials=[dict(name='leaf_tree', doubleSided=True, pbrMetallicRoughness=grey), dict(name='treecard|' + name, doubleSided=True, pbrMetallicRoughness=grey)])
    js = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
    js += b' ' * (-len(js) % 4)
    blob.extend(b'\0' * (-len(blob) % 4))
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))


GROW = dict(crown=broadleaf, whorl=spruce, fan=fan, low=juniper)


def build(name, sp, seed, path):
    rng = np.random.default_rng(seed + 9)
    tree = GROW[sp.get('grow', 'crown')](sp, seed)
    # Fit the asked height and spread exactly: other modules place by these sizes.
    ends = np.array([s[0] + norm(np.asarray(s[1], float)) * s[3] * .8 for s in tree.sprays])
    ky = sp['H'] / ends[:, 1].max()
    kr = sp['R'] / np.quantile(np.hypot(ends[:, 0], ends[:, 2]), .985)
    k = np.array([kr, ky, kr])
    tree.chains = [(p * k, r, a, g) for p, r, a, g in tree.chains]
    tree.sprays = [(s[0] * k, *s[1:]) for s in tree.sprays]
    if hasattr(tree, 'core'):
        tree.core = [(c * k, r * kr) for c, r in tree.core]
    if sp.get('clear'):
        # Street trees are pruned so that people can walk under them.
        low = lambda t: t[0][1] + min(0, float(norm(np.asarray(t[1], float))[1])) * t[3] - .16 * t[3]
        tree.sprays = [t for t in tree.sprays if low(t) > sp['clear']]
        tree.chains = [t for t in tree.chains if t[0][0, 1] < 0 or t[1].max() > .03 or t[0][-1, 1] > sp['clear'] + .2]
    normal, openness = crown_field(tree.sprays)
    full, half = Level(), Level()
    big = sp['H'] > 7
    bark(full, tree, sp['bark'], sp.get('thin0', .0125 if big else .008), [(.16, 14), (.07, 8), (.03, 5), (.018, 4), (0, 3)], .45, normal, openness, sp.get('grow', 'crown') in ('crown', 'whorl'))
    core(full, tree, 8)
    leaves(full, tree, sp['tile'], tree.sprays, 1., True, normal, openness, np.random.default_rng(seed + 5))
    bark(half, tree, sp['bark'], sp.get('thin1', .022 if big else .014), [(.16, 8), (.07, 5), (0, 3)], .9, normal, openness, sp.get('grow', 'crown') in ('crown', 'whorl') and sp['r0'] >= .16)
    core(half, tree, 8)
    c = np.array([s[0] for s in tree.sprays])
    # Few large sprays read as giant leaves at 30 m: keep about 700, the smaller crowns nearly all.
    part = min(.85, max(sp.get('part', .50), 700 / len(c)))
    pick = spread(c, np.array([s[3] for s in tree.sprays]), int(len(c) * part), rng)
    leaves(half, tree, sp['tile'], [tree.sprays[i] for i in pick], (1 / part) ** .40, False, normal, openness, np.random.default_rng(seed + 5))
    a, b = full.done(), half.done()
    p = np.concatenate([a[0], b[0]])
    R = float(np.hypot(p[:, 0], p[:, 2]).max())
    H = float(p[:, 1].max())
    write_glb(path, sp['title'], name, [a, b], (R, H))
    return dict(R=round(R, 3), H=round(H, 3), tris=[len(a[5]) // 3, len(b[5]) // 3], sprays=len(tree.sprays), bark=[len(a[5]) // 3 - 4 * len(tree.sprays), len(b[5]) // 3 - 2 * len(pick)])
