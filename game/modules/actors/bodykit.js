export function bodyKit(T, group) {
  const P = [], I = [], ss = (a, b, x) => (x = Math.min(1, Math.max(0, (x - a) / (b - a))), x * x * (3 - 2 * x));
  // Sweep a closed profile [u,v,hard?] along t∈[0,1] via map(u,v,t)->[x,y,z]; capped, auto-oriented outward.
  const piece = (pr, seg, map) => {
    const b0 = P.length / 3, f0 = I.length, m = pr.length, sl = [], iI = [], oI = [];
    pr.forEach((p, k) => { iI[k] = sl.length; sl.push(k); if (p[2]) sl.push(k); oI[k] = sl.length - 1; });
    const n = sl.length;
    for (let i = 0; i <= seg; i++) for (const k of sl) P.push(...map(pr[k][0], pr[k][1], i / seg));
    for (let i = 0; i < seg; i++) for (let k = 0; k < m; k++) {
      const a = b0 + i * n + oI[k], b = b0 + i * n + iI[(k + 1) % m];
      I.push(a, b, b + n, a, b + n, a + n);
    }
    for (const e of [0, 1]) {
      const c = P.length / 3, q = [0, 0, 0];
      for (const p of pr) { const v = map(p[0], p[1], e); P.push(...v); v.forEach((w, j) => q[j] += w / m); }
      P.push(...q);
      for (let k = 0; k < m; k++) e ? I.push(c + m, c + k, c + (k + 1) % m) : I.push(c + m, c + (k + 1) % m, c + k);
    }
    let v = 0;
    for (let f = f0; f < I.length; f += 3) {
      const a = I[f] * 3, b = I[f + 1] * 3, c = I[f + 2] * 3;
      v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    if (v < 0) for (let f = f0; f < I.length; f += 3) [I[f + 1], I[f + 2]] = [I[f + 2], I[f + 1]];
  };
  const both = (pr, seg, map) => { piece(pr, seg, map); piece(pr, seg, (u, w, t) => { const p = map(u, w, t); p[0] = -p[0]; return p; }); };

  // Widebody arches: rolled-lip flare swept around each wheel, open below centre, tapering into body at both ends.
  const AR = [[.372, .85, 1], [.372, .962], [.377, .988], [.392, 1], [.42, 1.002], [.455, .99], [.49, .965], [.525, .935, 1], [.48, .85, 1]];
  for (const [cz, k] of [[-1.425, .8], [1.432, 1]]) both(AR, 64, (r, x, t) => {
    const th = -.28 + (Math.PI + .56) * t, f = .3 + .7 * ss(0, .22, Math.min(t, 1 - t)), R = .372 + (r - .372) * (.55 + .45 * f);
    return [.9 + (x - .9) * f * k, .34 + R * Math.sin(th), cz - R * Math.cos(th)];
  });

  // Side skirts: sill blade bridging front and rear arches.
  const SK = [[.87, .31, 1], [.935, .31], [.955, .285], [.966, .2], [.982, .14], [.99, .122], [.978, .108], [.93, .112], [.87, .13, 1]];
  both(SK, 40, (x, y, t) => { const f = .5 + .5 * ss(0, .15, Math.min(t, 1 - t)); return [.9 + (x - .9) * f, y, -1.04 + 2.08 * t]; });

  // Front splitter: blade following curved bumper plan, offset along plan normal.
  const SP = [[.32, .21, 1], [.04, .21], [.015, .17], [-.01, .148], [-.04, .124], [-.056, .11], [-.046, .097], [0, .092], [.32, .092, 1]];
  piece(SP, 72, (d, y, t) => {
    const x = -.86 + 1.72 * t, s = x / .86, zf = -2.27 + .15 * s ** 4, g = .698 * s ** 3, L = Math.hypot(1, g);
    if (d < 0) d *= .3 + .7 * ss(0, .05, Math.min(t, 1 - t));
    return [x - d * g / L, y, zf + d / L];
  });

  // Rear diffuser: upswept undertray with rear lip plus vertical strakes.
  const u = z => .15 + .145 * ((z - 1.9) / .63) ** 2, zs = x => -.1 * (Math.abs(x) / .8) ** 4, DF = [];
  for (let i = 0; i <= 8; i++) { const z = 1.9 + .63 * i / 8; DF.push([z, u(z), +!i]); }
  DF.push([2.55, .31], [2.545, .335], [2.52, .35, 1], [1.9, .35, 1]);
  piece(DF, 48, (z, y, t) => { const x = -.8 + 1.6 * t; return [x, y, z + zs(x)]; });
  const FN = [[-.007, 1, 1], [-.007, .2], [-.005, .05], [0, 0], [.005, .05], [.007, .2], [.007, 1, 1]];
  for (const xc of [.2, .45, .68]) both(FN, 24, (dx, v, t) => {
    const z = 1.92 + .6 * t, a = u(z) + .02, b = u(z) - .09 * ss(1.92, 2.3, z) - .004;
    return [xc + dx, b + (a - b) * v, z + zs(xc)];
  });

  // Ducktail spoiler: wedge rising from trunk deck, curved plan, fading at the sides.
  const DT = [[2, .985, 1], [2.03, 1.02], [2.2, 1.04], [2.36, 1.075], [2.44, 1.105], [2.462, 1.106], [2.472, 1.09], [2.455, 1.04], [2.42, .985, 1]];
  piece(DT, 56, (z, y, t) => {
    const x = -.72 + 1.44 * t, s = x / .72, f = .35 + .65 * ss(0, .12, Math.min(t, 1 - t));
    return [x, .985 + (y - .985) * f - .035 * s * s, z - .1 * s ** 4 - .03 * s * s];
  });

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: 0x40444a, metalness: .6, roughness: .35, clearcoat: 1, clearcoatRoughness: .06 }));
  mesh.name = 'bodyKit';
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
