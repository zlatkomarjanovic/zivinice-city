# Small software renderer for the bake: pictures of a body from any side, for the
# far picture of the crowd and for contact sheets. Points on the triangles, the
# nearest one wins. No graphics card and no Blender needed.
import numpy as np


def spread(p, tri, density, rng):
    a, b, c = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    n = np.maximum(1, np.ceil(area * density)).astype(int)
    t = np.repeat(np.arange(len(tri)), n)
    r = np.sqrt(rng.random(len(t)))
    s = rng.random(len(t))
    return t, np.stack([1 - r, r * (1 - s), r * s], 1).astype('f4')


def texel(img, uv):
    h, w = img.shape[:2]
    x = np.clip((uv[:, 0] % 1.0000001) * w, 0, w - 1).astype(int)
    y = np.clip((uv[:, 1] % 1.0000001) * h, 0, h - 1).astype(int)
    return img[y, x]


def picture(p, tri, uv, image, w, h, height, yaw=0., over=2, light=None, seed=1, back=None, foot=0., wide=None):
    """RGBA picture of w by h, the body `height` metres fills it from the sole up.
    image: RGBA of the atlas or a list with one per material and `back` the index
    per triangle. The result is averaged from `over` times the size."""
    W, H = w * over, h * over
    scale = H / height
    rng = np.random.default_rng(seed)
    c, s = np.cos(yaw), np.sin(yaw)
    q = np.stack([p[:, 0] * c + p[:, 2] * s, p[:, 1] - foot, -p[:, 0] * s + p[:, 2] * c], 1)
    t, bary = spread(q, tri, scale * scale * 2.2, rng)
    f = tri[t]
    at = (q[f] * bary[:, :, None]).sum(1)
    u = (uv[f] * bary[:, :, None]).sum(1)
    if back is None:
        col = texel(image, u).astype('f4')
    else:
        col = np.zeros((len(t), 4), 'f4')
        for k, im in enumerate(image):
            m = back[t] == k
            col[m] = texel(im, u[m])
    keep = col[:, 3] > 110
    x = np.floor(at[:, 0] * scale + W / 2).astype(int)
    y = np.floor(H - 1 - at[:, 1] * scale).astype(int)
    keep &= (x >= 0) & (x < W) & (y >= 0) & (y < H)
    if light is not None:
        e1, e2 = q[tri[:, 1]] - q[tri[:, 0]], q[tri[:, 2]] - q[tri[:, 0]]
        n = np.cross(e1, e2)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        k = np.abs(n[t] @ np.array(light, 'f4') / np.linalg.norm(light))
        col[:, :3] *= (.45 + .6 * k)[:, None]
    x, y, z, col = x[keep], y[keep], at[keep, 2], col[keep]
    order = np.argsort(z, kind='stable')
    out = np.zeros((H * W, 4), 'f4')
    out[(y * W + x)[order]] = np.concatenate([col[order, :3], np.full((len(order), 1), 255, 'f4')], 1)
    out = out.reshape(h, over, w, over, 4).transpose(0, 2, 1, 3, 4).reshape(h, w, over * over, 4)
    a = out[..., 3:].sum(2)
    rgb = (out[..., :3] * out[..., 3:]).sum(2) / np.maximum(a, 1)
    return np.concatenate([rgb, a / (over * over)], 2).clip(0, 255).astype('u1')
