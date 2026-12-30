// Curved wood slats, galvanized bins and 1100-litre street containers.
// Authored for this project with Claude CLI. Metres, +Z faces forward.
export function streetFurniture(T, opts) {
  opts = opts || {};
  const PI = Math.PI;

  // ---------- vector, colour and noise helpers ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const s2l = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const hex = h => [s2l(((h >> 16) & 255) / 255), s2l(((h >> 8) & 255) / 255), s2l((h & 255) / 255)];
  const K = (col, p) => (typeof col === 'function' ? col(p) : col);

  const rng = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (i, j, k) => {
    let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (p, f) => {
    const x = p[0] * f, y = p[1] * f, z = p[2] * f;
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const sm = t => t * t * (3 - 2 * t), u = sm(x - i), v = sm(y - j), w = sm(z - k);
    const L = (a, b, t) => a + (b - a) * t;
    return L(
      L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
      L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
      w
    );
  };

  // two unit vectors perpendicular to unit direction d (second one leans toward "up")
  const frame = (d, up) => {
    let u = up || [0, 1, 0];
    if (Math.abs(dot(d, u)) > 0.97) u = Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0];
    const X = nrm(cross(u, d));
    return [X, cross(d, X)];
  };

  // Catmull-Rom through control points (arrays of numbers)
  const spline = (cp, sub) => {
    const out = [], n = cp.length;
    for (let i = 0; i < n - 1; i++) {
      const a = cp[Math.max(i - 1, 0)], b = cp[i], c = cp[i + 1], d = cp[Math.min(i + 2, n - 1)];
      for (let s = 0; s < sub; s++) {
        const t = s / sub, t2 = t * t, t3 = t2 * t;
        out.push(b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t2 + (3 * v - a[k] - 3 * c[k] + d[k]) * t3)));
      }
    }
    out.push(cp[n - 1].slice());
    return out;
  };

  // ---------- mesh builder (non-indexed, auto-oriented faces) ----------
  const Mesh = () => {
    const P = [], N = [], C = [];
    let xf = null;
    const put = (p, n, c) => {
      if (xf) {
        P.push(p[0] * xf.c + p[2] * xf.s + xf.x, p[1] + xf.y, p[2] * xf.c - p[0] * xf.s + xf.z);
        N.push(n[0] * xf.c + n[2] * xf.s, n[1], n[2] * xf.c - n[0] * xf.s);
      } else {
        P.push(p[0], p[1], p[2]);
        N.push(n[0], n[1], n[2]);
      }
      C.push(c[0], c[1], c[2]);
    };
    // col: [r,g,b] | [c,c,c] | function(p). ref: point the face must look away from. ns: smooth normals.
    const tri = (a, b, c, col, ref, ns) => {
      let g = cross(sub(b, a), sub(c, a));
      const l = len(g);
      if (l < 1e-10) return;
      g = mul(g, 1 / l);
      const cs = typeof col === 'function' ? [col(a), col(b), col(c)] : typeof col[0] === 'number' ? [col, col, col] : col;
      let flip = false, n3;
      if (ns) {
        flip = dot(g, add(add(ns[0], ns[1]), ns[2])) < 0;
        n3 = ns;
      } else {
        if (ref && dot(g, sub(mul(add(add(a, b), c), 1 / 3), ref)) < 0) { flip = true; g = mul(g, -1); }
        n3 = [g, g, g];
      }
      put(a, n3[0], cs[0]);
      if (flip) { put(c, n3[2], cs[2]); put(b, n3[1], cs[1]); } else { put(b, n3[1], cs[1]); put(c, n3[2], cs[2]); }
    };
    const quad = (a, b, c, d, col, ref, ns) => {
      const cs = typeof col === 'function' ? [col(a), col(b), col(c), col(d)] : typeof col[0] === 'number' ? [col, col, col, col] : col;
      tri(a, b, c, [cs[0], cs[1], cs[2]], ref, ns && [ns[0], ns[1], ns[2]]);
      tri(a, c, d, [cs[0], cs[2], cs[3]], ref, ns && [ns[0], ns[2], ns[3]]);
    };
    // convex hexahedron: ring 0..3 and matching ring 4..7. Faces: 0..3 sides, 4 far ring, 5 near ring.
    const HF = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
    const hexa = (p, col, skip) => {
      const ctr = [0, 0, 0];
      for (const q of p) { ctr[0] += q[0] / 8; ctr[1] += q[1] / 8; ctr[2] += q[2] / 8; }
      HF.forEach((f, i) => {
        if (skip && skip.indexOf(i) >= 0) return;
        quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, ctr);
      });
    };
    // axis aligned box. skip: 0 +Z, 1 +X, 2 -Z, 3 -X, 4 top, 5 bottom
    const box = (x0, x1, y0, y1, z0, z1, col, skip) =>
      hexa([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], col, skip);
    // oriented box from p0 to p1, section w (sideways) by h (toward up)
    const beam = (p0, p1, w, h, col, up, caps, w1, h1) => {
      const fr = frame(nrm(sub(p1, p0)), up);
      const ring = (p, ww, hh) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(s => add(p, add(mul(fr[0], s[0] * ww / 2), mul(fr[1], s[1] * hh / 2))));
      hexa(ring(p0, w, h).concat(ring(p1, w1 || w, h1 || h)), col, caps === false ? [4, 5] : null);
    };
    // open triangular prism, cheap lattice member visible from every side (6 triangles)
    const strut = (p0, p1, r, col) => {
      const fr = frame(nrm(sub(p1, p0))), mid = mix(p0, p1, 0.5), c0 = K(col, p0), c1 = K(col, p1), o = [];
      for (let i = 0; i < 3; i++) {
        const a = i * 2.0944 + 0.6;
        o.push(add(mul(fr[0], Math.cos(a) * r), mul(fr[1], Math.sin(a) * r)));
      }
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        quad(add(p0, o[i]), add(p0, o[j]), add(p1, o[j]), add(p1, o[i]), [c0, c0, c1, c1], mid);
      }
    };
    // surface of revolution. prof: [[radius, along], ...] traced up the outside, in over the top, down the inside.
    // col: [r,g,b] or function(profileIndex, ringIndex, point). o: { o: origin, a: axis, smooth }
    const lathe = (prof, n, col, o) => {
      o = o || {};
      const O = o.o || [0, 0, 0], A = o.a || [0, 1, 0], fr = frame(A), m = prof.length, sn = [];
      for (let j = 0; j < m - 1; j++) {
        const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dy);
        sn.push(l < 1e-9 ? [0, 0] : [dy / l, -dr / l]);
      }
      const vn = (j, seg) => {
        if (!o.smooth) return sn[seg];
        const a = sn[Math.max(j - 1, 0)], b = sn[Math.min(j, m - 2)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
        return l < 1e-9 ? sn[seg] : [x / l, y / l];
      };
      const rad = k => {
        const a = (k / n) * 2 * PI, c = Math.cos(a), s = Math.sin(a);
        return [fr[0][0] * c + fr[1][0] * s, fr[0][1] * c + fr[1][1] * s, fr[0][2] * c + fr[1][2] * s];
      };
      const pt = (q, r) => add(add(O, mul(A, q[1])), mul(r, q[0]));
      const nm = (q, r) => add(mul(r, q[0]), mul(A, q[1]));
      const cf = typeof col === 'function' ? col : () => col;
      for (let j = 0; j < m - 1; j++) {
        if (!sn[j][0] && !sn[j][1]) continue;
        const n0 = vn(j, j), n1 = vn(j + 1, j);
        for (let k = 0; k < n; k++) {
          const r0 = rad(k), r1 = rad(k + 1);
          const a = pt(prof[j], r0), b = pt(prof[j], r1), c = pt(prof[j + 1], r1), d = pt(prof[j + 1], r0);
          quad(a, b, c, d, [cf(j, k, a), cf(j, k + 1, b), cf(j + 1, k + 1, c), cf(j + 1, k, d)], null,
            [nm(n0, r0), nm(n0, r1), nm(n1, r1), nm(n1, r0)]);
        }
      }
    };
    const xform = (yaw, x, y, z) => {
      xf = yaw === undefined ? null : { c: Math.cos(yaw), s: Math.sin(yaw), x: x, y: y, z: z };
    };
    const geo = name => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      g.name = name;
      g.userData.triangles = P.length / 9;
      return g;
    };
    return { tri, quad, hexa, box, beam, strut, lathe, xform, geo };
  };

  // =====================================================================
  // BENCH: 1.9 m, six wooden slats (3 seat, 3 back), black cast iron ends
  // =====================================================================
  const buildBench = () => {
    const m = Mesh(), rs = rng(7);
    const IRON = hex(0x1d1e21), WOOD = hex(0x8b5a30), GREY = hex(0x8d8780), STEEL = hex(0x55585b);
    const iron = p => mul(IRON, 0.75 + 0.6 * noise(p, 14));
    const cen = R => mul(add(add(R[0], R[1]), add(R[2], R[3])), 0.25);

    // sweep a rectangular section along a curve in the YZ plane. path: [z, y, halfWidth]
    const sweep = (path, x, hx) => {
      const n = path.length, rings = [], nrms = [];
      for (let i = 0; i < n; i++) {
        const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, n - 1)];
        let tz = b[0] - a[0], ty = b[1] - a[1];
        const l = Math.hypot(tz, ty) || 1;
        tz /= l; ty /= l;
        const nz = -ty, ny = tz, w = path[i][2], z = path[i][0], y = path[i][1];
        rings.push([[x - hx, y + ny * w, z + nz * w], [x + hx, y + ny * w, z + nz * w], [x + hx, y - ny * w, z - nz * w], [x - hx, y - ny * w, z - nz * w]]);
        nrms.push([[0, ny, nz], [1, 0, 0], [0, -ny, -nz], [-1, 0, 0]]);
      }
      for (let i = 0; i < n - 1; i++) {
        const A = rings[i], B = rings[i + 1], na = nrms[i], nb = nrms[i + 1];
        for (let f = 0; f < 4; f++) {
          const g = (f + 1) % 4;
          m.quad(A[f], A[g], B[g], B[f], iron, null, [na[f], na[f], nb[f], nb[f]]);
        }
      }
      m.quad(rings[0][0], rings[0][1], rings[0][2], rings[0][3], iron, cen(rings[1]));
      m.quad(rings[n - 1][0], rings[n - 1][1], rings[n - 1][2], rings[n - 1][3], iron, cen(rings[n - 2]));
    };

    const FX = 0.8;
    const back = spline([[-0.335, 0.012, 0.027], [-0.3, 0.13, 0.022], [-0.245, 0.3, 0.02], [-0.215, 0.42, 0.022],
      [-0.235, 0.55, 0.02], [-0.27, 0.7, 0.018], [-0.305, 0.84, 0.016], [-0.332, 0.905, 0.013]], 3);
    const front = spline([[0.29, 0.012, 0.027], [0.248, 0.11, 0.021], [0.228, 0.24, 0.019], [0.24, 0.37, 0.02],
      [0.258, 0.47, 0.019], [0.268, 0.585, 0.018], [0.238, 0.662, 0.019], [0.14, 0.684, 0.02], [-0.04, 0.676, 0.019], [-0.208, 0.668, 0.017]], 3);
    const arch = spline([[0.232, 0.235, 0.012], [0.13, 0.34, 0.012], [0, 0.382, 0.013], [-0.13, 0.34, 0.012], [-0.252, 0.25, 0.012]], 3);
    const rail = [[-0.215, 0.412, 0.017], [0.25, 0.432, 0.017]];
    for (const sx of [-1, 1]) {
      const x = sx * FX;
      sweep(back, x, 0.023);
      sweep(front, x, 0.023);
      sweep(rail, x, 0.019);
      sweep(arch, x, 0.014);
      m.box(x - 0.045, x + 0.045, 0, 0.016, -0.385, -0.285, iron, [5]);
      m.box(x - 0.045, x + 0.045, 0, 0.016, 0.24, 0.34, iron, [5]);
    }
    m.beam([-FX, 0.372, 0], [FX, 0.372, 0], 0.028, 0.028, iron, null, false);

    // one slat: centre (cz, cy) in the YZ plane, unit width direction (dz, dy); outer face normal is (-dy, dz)
    const slat = (cz, cy, dz, dy) => {
      const hw = 0.056, ht = 0.0175, bv = 0.007, nz = -dy, ny = dz, tint = 0.82 + rs() * 0.36;
      const sp = (x, w, t) => [x, cy + dy * w + ny * t, cz + dz * w + nz * t];
      const sec = [[-hw, -ht], [hw, -ht], [hw, ht - bv], [hw - bv, ht], [-hw + bv, ht], [-hw, ht - bv]];
      const wood = p => mul(WOOD, tint * (Math.abs(p[0]) > 0.9 ? 0.78 : 1) * (0.8 + 0.4 * noise([p[0] * 0.5, p[1] * 3, p[2] * 3], 4)));
      const top = p => mix(wood(p), GREY, 0.16 + 0.26 * noise(p, 5));
      const xs = [-0.95, -0.34, 0.31, 0.95], R = xs.map(x => sec.map(s => sp(x, s[0], s[1])));
      for (let s = 0; s < 3; s++) {
        const ref = sp((xs[s] + xs[s + 1]) / 2, 0, 0);
        for (let q = 0; q < 6; q++) {
          const g = (q + 1) % 6;
          m.quad(R[s][q], R[s][g], R[s + 1][g], R[s + 1][q], q >= 2 && q <= 4 ? top : wood, ref);
        }
      }
      const endc = mul(WOOD, tint * 0.55);
      for (const e of [0, 3]) for (let q = 1; q < 5; q++) m.tri(R[e][0], R[e][q], R[e][q + 1], endc, sp(0, 0, 0));
      for (const x of [-FX, FX]) m.lathe([[0.015, 0], [0, 0.007]], 6, STEEL, { o: sp(x, 0, ht), a: [0, ny, nz], smooth: true });
    };
    // seat slats rest on the rail
    const rl = Math.hypot(0.465, 0.02), sdz = 0.465 / rl, sdy = 0.02 / rl;
    for (const z of [-0.112, 0.02, 0.152]) {
      const ry = 0.412 + (z + 0.215) * 0.02 / 0.465;
      slat(z - sdy * 0.036, ry + sdz * 0.036, sdz, sdy);
    }
    // back slats lean on the reclined support
    const ul = Math.hypot(0.07, 0.29), udz = -0.07 / ul, udy = 0.29 / ul;
    for (const s of [0, 0.132, 0.264]) slat(-0.235 + udz * s + udy * 0.0385, 0.55 + udy * s - udz * 0.0385, -udz, -udy);
    return m.geo('bench');
  };

  // =====================================================================
  // SKIP: weathered 1100 L four wheel container with sloped closed lid
  // =====================================================================
  const buildSkip = () => {
    const m = Mesh(), r = rng(11), galv = !!opts.galvanized;
    const BASE = galv ? hex(0x8e969a) : hex(0x2c6a3e), LIDB = galv ? hex(0x7d8589) : hex(0x245a35);
    const FADE = galv ? hex(0xb4babd) : hex(0x8fae96);
    const DIRT = hex(0x3a3228), RUST = hex(0x6e3b1c), BARE = hex(0xa9aeae), ZN = hex(0x8a9195);
    const BLK = hex(0x0e0e0f), RUB = hex(0x161617), YEL = hex(0xe0b010), HUB = hex(0x6c7074);
    const paint = base => p => {
      const h = p[1] - 0.24;
      let c = mul(base, 0.72 + 0.5 * noise(p, 2.6));
      c = mix(c, DIRT, clamp(0.5 - h * 1.5, 0, 0.5) * (0.5 + noise(p, 6)));
      return mix(c, FADE, clamp((h - 0.55) * 0.35, 0, 0.22) * noise(p, 4));
    };
    const body = paint(BASE), lidc = paint(LIDB), zn = p => mul(ZN, 0.8 + 0.4 * noise(p, 7));

    const Y0 = 0.24, YF = 1.13, YB = 1.3, bx = 0.5, bz = 0.37, tx = 0.64, tz = 0.5, CTR = [0, 0.8, 0];
    const cr = {
      fl: [-bx, Y0, bz], fr: [bx, Y0, bz], br: [bx, Y0, -bz], bl: [-bx, Y0, -bz],
      FL: [-tx, YF, tz], FR: [tx, YF, tz], BR: [tx, YB, -tz], BL: [-tx, YB, -tz]
    };
    // wall patch: bottom-left, bottom-right, top-right, top-left as seen from outside
    const wall = (a, b, c, d) => {
      let n = nrm(cross(sub(b, a), sub(d, a)));
      if (dot(n, sub(mix(a, c, 0.5), CTR)) < 0) n = mul(n, -1);
      return {
        n: n,
        w: len(sub(mix(b, c, 0.5), mix(a, d, 0.5))),
        h: len(sub(mix(d, c, 0.5), mix(a, b, 0.5))),
        P: (u, v, e) => add(mix(mix(a, b, u), mix(d, c, u), v), mul(n, e || 0))
      };
    };
    const W = [wall(cr.fl, cr.fr, cr.FR, cr.FL), wall(cr.fr, cr.br, cr.BR, cr.FR), wall(cr.br, cr.bl, cr.BL, cr.BR), wall(cr.bl, cr.fl, cr.FL, cr.BL)];

    // raised pressed feature on a wall (base face omitted)
    const rib = (w, u0, v0, u1, v1, d, col, iu, iv) => {
      iu = iu || 0; iv = iv || 0;
      m.hexa([w.P(u0, v0), w.P(u1, v0), w.P(u1, v1), w.P(u0, v1),
        w.P(u0 + iu, v0 + iv, d), w.P(u1 - iu, v0 + iv, d), w.P(u1 - iu, v1 - iv, d), w.P(u0 + iu, v1 - iv, d)], col, [5]);
    };
    const dec = (w, u0, v0, u1, v1, col, e) => m.quad(w.P(u0, v0, e), w.P(u1, v0, e), w.P(u1, v1, e), w.P(u0, v1, e), col, CTR);
    // yellow and black diagonal hazard band clipped to a rectangle
    const hazard = (w, ua, ub, va) => {
      const rise = Math.abs(ub - ua) * w.w / w.h, s = 0.075 / w.h, k = 6, q = (u, v) => w.P(u, v, 0.008);
      m.tri(q(ua, va), q(ub, va), q(ub, va + rise), BLK, CTR);
      for (let i = 0; i < k; i++) {
        m.quad(q(ua, va + i * s), q(ub, va + rise + i * s), q(ub, va + rise + (i + 1) * s), q(ua, va + (i + 1) * s), i % 2 ? BLK : YEL, CTR);
      }
      m.tri(q(ua, va + k * s), q(ub, va + rise + k * s), q(ua, va + rise + k * s), k % 2 ? BLK : YEL, CTR);
    };

    const SEAM = mix(mul(BASE, 0.3), DIRT, 0.4);
    W.forEach((w, i) => {
      const side = i % 2 === 1, nu = side ? 5 : 6, nv = 5;
      for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
        m.quad(w.P(a / nu, b / nv), w.P((a + 1) / nu, b / nv), w.P((a + 1) / nu, (b + 1) / nv), w.P(a / nu, (b + 1) / nv), body, CTR);
      }
      rib(w, -0.028, 0.925, 1.028, 1, 0.032, body);                                   // top rim
      if (side) rib(w, 0.06, 0.47, 0.94, 0.515, 0.016, body, 0.015, 0.012);           // pressed bead
      else rib(w, 0.13, 0.47, 0.87, 0.515, 0.016, body, 0.015, 0.012);
      dec(w, 0, 0.2, 1, 0.208, SEAM, 0.005);                                          // pan weld seam
      if (side) {
        // lifting arm: galvanized channel, V brace and DIN trunnion pin
        rib(w, 0.46, 0.3, 0.54, 0.9, 0.034, zn, 0.006, 0.02);
        m.beam(w.P(0.5, 0.42, 0.012), w.P(0.2, 0.86, 0.012), 0.05, 0.02, zn, w.n);
        m.beam(w.P(0.5, 0.42, 0.012), w.P(0.8, 0.86, 0.012), 0.05, 0.02, zn, w.n);
        m.lathe([[0.027, 0], [0.027, 0.06], [0.042, 0.06], [0.042, 0.072], [0, 0.072]], 8, (j, k, p) => zn(p), { o: w.P(0.5, 0.76, 0.03), a: w.n });
      } else {
        for (const u of [0.3, 0.5, 0.7]) rib(w, u - 0.022, 0.06, u + 0.022, 0.9, 0.022, body, 0.006, 0.03);
        dec(w, 0.012, 0, 0.02, 0.925, SEAM, 0.005);
        dec(w, 0.98, 0, 0.988, 0.925, SEAM, 0.005);
        hazard(w, 0.03, 0.105, 0.23);
        hazard(w, 0.97, 0.895, 0.23);
      }
      // scuffs: bare metal scratches, rust streaks and grime patches
      for (let j = 0; j < 7; j++) {
        const u = 0.18 + r() * 0.64, v = 0.04 + r() * 0.8, t = r(), thin = t < 0.6;
        const a = (r() - 0.5) * (thin ? 0.7 : 3), L = thin ? 0.05 + r() * 0.15 : 0.03 + r() * 0.06, wd = thin ? 0.004 + r() * 0.009 : L * (0.5 + r() * 0.5);
        const col = t < 0.4 ? mix(BARE, BASE, 0.25) : thin ? RUST : mix(DIRT, BASE, 0.3);
        const du = [Math.cos(a) * L / w.w, Math.sin(a) * L / w.h], dv = [-Math.sin(a) * wd / w.w, Math.cos(a) * wd / w.h];
        const q = (su, sv) => w.P(clamp(u + su * du[0] + sv * dv[0], 0.13, 0.87), clamp(v + su * du[1] + sv * dv[1], 0.02, 0.9), 0.004);
        m.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), col, CTR);
      }
    });
    m.quad(cr.fl, cr.fr, cr.br, cr.bl, mul(DIRT, 0.5), CTR);                          // underside
    rib(W[0], 0.08, 0.845, 0.92, 0.905, 0.05, body, 0.004, 0.012);                    // front comb lift bar
    dec(W[0], 0.345, 0.6, 0.465, 0.77, hex(0xd8d6cc), 0.006);                         // label
    dec(W[0], 0.36, 0.69, 0.45, 0.75, hex(0x1f4f9a), 0.009);
    dec(W[0], 0.36, 0.62, 0.45, 0.67, hex(0x3a3c3e), 0.009);

    // lid: crowned slab following the sloped rim, hinged at the back
    const lx = [-0.69, -0.46, -0.16, 0.16, 0.46, 0.69], la = [0.034, 0.058, 0.07, 0.07, 0.058, 0.034];
    const lz = [0.565, 0.27, -0.03, -0.3, -0.535], LC = [0, 1.1, 0];
    const ly = z => YF + (tz - z) * (YB - YF) / (2 * tz) + 0.003;
    const LP = (i, j, top) => [lx[i], ly(lz[j]) + (top ? la[i] : 0), lz[j]];
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 4; j++) m.quad(LP(i, j, 1), LP(i + 1, j, 1), LP(i + 1, j + 1, 1), LP(i, j + 1, 1), lidc, LC);
      m.quad(LP(i, 0, 0), LP(i + 1, 0, 0), LP(i + 1, 0, 1), LP(i, 0, 1), lidc, LC);
      m.quad(LP(i, 4, 0), LP(i + 1, 4, 0), LP(i + 1, 4, 1), LP(i, 4, 1), lidc, LC);
    }
    for (let j = 0; j < 4; j++) for (const i of [0, 5]) m.quad(LP(i, j, 0), LP(i, j + 1, 0), LP(i, j + 1, 1), LP(i, j, 1), lidc, LC);
    for (const x of [-0.31, 0, 0.31]) {
      const up = x === 0 ? 0.072 : 0.066;
      m.beam([x, ly(0.46) + up, 0.46], [x, ly(-0.45) + up, -0.45], 0.07, 0.022, lidc, [0, 1, 0]);
    }
    const yl = ly(0.565);
    m.box(-0.69, 0.69, yl - 0.05, yl, 0.543, 0.567, lidc, [4]);                       // front lip
    for (const x of [-0.36, 0.36]) m.box(x - 0.09, x + 0.09, yl - 0.034, yl - 0.008, 0.567, 0.602, RUB, [2]);
    m.lathe([[0, 0], [0.024, 0], [0.024, 1.24], [0, 1.24]], 6, (j, k, p) => zn(p), { o: [-0.62, YB + 0.032, -0.558], a: [1, 0, 0] });
    for (const x of [-0.42, 0.42]) m.box(x - 0.04, x + 0.04, YB - 0.08, YB + 0.05, -0.575, -0.52, zn);

    // swivel casters at mixed angles
    const caster = (x, z, yaw) => {
      m.xform(yaw, x, 0, z);
      m.lathe([[0, 0], [0.1, 0], [0.1, 0.046], [0, 0.046]], 12, RUB, { o: [-0.023, 0.1, -0.04], a: [1, 0, 0] });
      m.lathe([[0, 0], [0.056, 0], [0.056, 0.058], [0, 0.058]], 8, HUB, { o: [-0.029, 0.1, -0.04], a: [1, 0, 0] });
      m.box(-0.05, 0.05, 0.212, Y0, -0.06, 0.05, zn, [4]);
      for (const s of [-1, 1]) m.beam([s * 0.034, 0.214, -0.004], [s * 0.034, 0.085, -0.042], 0.006, 0.055, zn, [0, 0, 1]);
      m.xform();
    };
    caster(-0.4, 0.27, 0.3);
    caster(0.4, 0.27, -0.5);
    caster(-0.4, -0.27, 2.6);
    caster(0.4, -0.27, 1.2);
    return m.geo('skip');
  };

  // =====================================================================
  // BIN: cylindrical steel mesh litter bin with dark liner and rolled rim
  // =====================================================================
  const buildBin = () => {
    const m = Mesh(), r = rng(5), n = 24;
    const GAL = hex(0x8b9296), DARK = hex(0x101113), RUSTY = hex(0x6b4a34);
    const gal = p => mix(mul(GAL, 0.76 + 0.42 * noise(p, 11)), RUSTY, clamp(0.3 - p[1] * 1.5, 0, 0.3) * (0.4 + noise(p, 23)));
    const lc = (j, k, p) => gal(p);
    m.lathe([[0.205, 0], [0.205, 0.03], [0.229, 0.046], [0.229, 0.13], [0.213, 0.13]], n, lc);     // plinth and lower band
    m.lathe([[0.211, 0.13], [0.211, 0.7]], n, DARK);                                               // liner seen through the mesh
    m.lathe([[0.227, 0.398], [0.227, 0.428], [0.213, 0.428]], n, lc);                              // mid hoop
    m.lathe([[0.213, 0.7], [0.229, 0.7], [0.229, 0.776]], n, lc);                                  // upper band
    m.lathe([[0.229, 0.776], [0.243, 0.786], [0.243, 0.806], [0.229, 0.818], [0.204, 0.812]], n, lc, { smooth: true }); // rolled rim
    m.lathe([[0.204, 0.812], [0.204, 0.16], [0, 0.16]], n, (j, k, p) => mul(DARK, 0.5 + p[1]));     // inside

    // diamond mesh: two families of helical flat strips
    const NS = 26, SEG = 6, y0 = 0.13, y1 = 0.7, tw = 1.5, hw = 0.004;
    for (let f = 0; f < 2; f++) {
      const R = 0.2195 + f * 0.003, dir = f ? -1 : 1;
      for (let s = 0; s < NS; s++) {
        const a0 = (s / NS) * 2 * PI + f * 0.06, tint = 0.8 + r() * 0.3;
        let prev = null;
        for (let i = 0; i <= SEG; i++) {
          const t = i / SEG, a = a0 + dir * tw * t, y = y0 + (y1 - y0) * t;
          const rad = [Math.cos(a), 0, Math.sin(a)];
          const tan = nrm([-Math.sin(a) * dir * tw * R, y1 - y0, Math.cos(a) * dir * tw * R]);
          const wd = nrm(cross(rad, tan)), c = [R * rad[0], y, R * rad[2]];
          const cur = [add(c, mul(wd, -hw)), add(c, mul(wd, hw)), rad, mul(gal(c), tint)];
          if (prev) m.quad(prev[0], prev[1], cur[1], cur[0], [prev[3], prev[3], cur[3], cur[3]], null, [prev[2], prev[2], cur[2], cur[2]]);
          prev = cur;
        }
      }
    }
    // four flat uprights
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * PI / 2, d = [Math.cos(a), 0, Math.sin(a)];
      m.beam(add(mul(d, 0.2265), [0, 0.13, 0]), add(mul(d, 0.2265), [0, 0.7, 0]), 0.034, 0.011, gal, d, false);
    }
    // curved sign plate on the front (+Z)
    const plate = (r0, a0, a1, ya, yb, col, sg) => {
      for (let i = 0; i < sg; i++) {
        const A = a0 + (a1 - a0) * i / sg, B = a0 + (a1 - a0) * (i + 1) / sg;
        const na = [Math.sin(A), 0, Math.cos(A)], nb = [Math.sin(B), 0, Math.cos(B)];
        m.quad([r0 * na[0], ya, r0 * na[2]], [r0 * nb[0], ya, r0 * nb[2]], [r0 * nb[0], yb, r0 * nb[2]], [r0 * na[0], yb, r0 * na[2]], col, null, [na, nb, nb, na]);
      }
    };
    plate(0.2335, -0.3, 0.3, 0.47, 0.63, hex(0x1e4d2b), 4);
    plate(0.238, -0.2, 0.2, 0.5, 0.6, hex(0xdad8cf), 2);
    return m.geo('bin');
  };

  // =====================================================================
  return { bench: buildBench(), skip: buildSkip(), bin: buildBin() }
}
