import {dressTrees} from './tree-cards.js'

export function fields(city, data) {
  // This runs before homes, streets and squares take trees from the kit, so all of
  // them share one leaf and one bark material.
  dressTrees(city.kit, {reduced: city.reduced, time: city.scene.userData.surfaceTime, scene: city.scene});
  const T = city.T, G = city.ground, TAU = Math.PI * 2, uT = { value: 0 };
  const C = 12, R = 2, FADE = R * C;
  const hs = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  const key = (i, j) => (i + 32768) * 65536 + (j + 32768);
  const GL = `uniform float uT;const vec2 WD=vec2(.92,.39);
float fh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+1.),f.x),f.y);}
float wv(vec2 p){return fn(vec2(dot(p,WD)*.07-uT*.7,dot(p,vec2(-WD.y,WD.x))*.025))*.65+fn(p*.03+uT*.04)*.35;}
`;
  let pid = 0;
  const mat = (o, vh, vr, fhd, fr) => {
    const m = new T.MeshLambertMaterial(o), id = 'zfields' + pid++;
    m.customProgramCacheKey = () => id;
    m.onBeforeCompile = s => {
      s.uniforms.uT = uT;
      let v = GL + vh + s.vertexShader, f = GL + fhd + s.fragmentShader;
      for (const k in vr) v = v.replace(`#include <${k}>`, vr[k]);
      for (const k in fr) f = f.replace(`#include <${k}>`, fr[k]);
      s.vertexShader = v; s.fragmentShader = f;
    };
    return m;
  };

  // The outer relief shares weather extinction with the streets. The
  // overlapping inner skirt is sunk so it cannot become a second road.
  let terrainLOD
  const far=data.far
  if(far){
    const n=far.size,r=(n-1)/2,vertex=[],index=[]
    for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){
      const x=(ix-r)*far.step,z=(iz-r)*far.step,i=iz*n+ix
      const edge=Math.max(Math.abs(x)-4000,Math.abs(z)-3000)
      const fade=T.MathUtils.smoothstep(edge,100,540)
      const h=edge<540?T.MathUtils.lerp(G(x,z)-Math.max(2,12-edge*.035),far.meters[i],fade):far.meters[i]
      vertex.push(x,h,z)
      if(ix&&iz&&edge>-215)index.push(i-n-1,i-1,i,i-n-1,i,i-n)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertex,3));g.setIndex(index)
    g.computeVertexNormals()
    const m=new T.ShaderMaterial({
      uniforms:{density:{value:0},fogTint:{value:new T.Color()},floorY:{value:0},key:{value:new T.Vector3(0,1,0)},sunE:{value:new T.Vector3()},skyE:{value:new T.Vector3()}},
      vertexShader:`varying vec3 shade;
      varying vec2 valley;
      uniform vec3 key,sunE,skyE;
      void main(){
        // Wooded relief in the light of the hour. The renderer adds the air.
        float wood=.8+.2*sin(position.x*.0031+position.z*.0043)*sin(position.x*.0011-position.z*.0017);
        shade=vec3(.027,.042,.022)*wood*(sunE*(.12+.88*max(0.,dot(normal,key)))+skyE*(.55+.45*normal.y));
        vec4 viewPos=modelViewMatrix*vec4(position,1.);
        valley=vec2(-viewPos.z,position.y);
        gl_Position=projectionMatrix*viewPos;
        // The last ridges round to the empty depth and would count as sky.
        gl_Position.z=min(gl_Position.z,gl_Position.w*.9999996);
      }`,
      fragmentShader:`varying vec3 shade;
      varying vec2 valley;
      uniform float density,floorY;
      uniform vec3 fogTint;
      void main(){
        // At the foot of the hills match Three's exponential squared fog.
        // Let a ridge rise out of the fog bank gradually, even in an aerial view.
        float height=max(0.,valley.y-floorY);
        float column=1.-.92*smoothstep(15.,340.,height);
        float tau=max(0.,valley.x)*density*column;
        gl_FragColor=vec4(mix(fogTint,shade,exp(-tau*tau)),1.);
        #include <colorspace_fragment>
      }`
    })
    const hills=new T.Mesh(g,m);
    hills.onBeforeRender=()=>{
      const s=city.scene.userData.lightState,u=m.uniforms,fog=city.scene.fog
      u.density.value=fog?.density||0
      u.floorY.value=city.scene.userData.fogGround??0
      if(fog)u.fogTint.value.copy(fog.color)
      if(s){u.key.value.fromArray(s);u.sunE.value.fromArray(s,6).multiplyScalar(s[9]/Math.PI);u.skyE.value.fromArray(s,24).multiplyScalar(1/Math.PI)}
    };hills.name='Copernicus | outer terrain'
    hills.renderOrder=8;city.scene.add(hills)
    // Keep the sampled ridge peaks and normals. Only simplify broad slopes
    // beyond the city. Both tiers share the same vertex buffers.
    if(n%2===1){
      const coarse=new T.BufferGeometry(),faces=[]
      coarse.setAttribute('position',g.attributes.position)
      coarse.setAttribute('normal',g.attributes.normal)
      for(let iz=2;iz<n;iz+=2)for(let ix=2;ix<n;ix+=2){
        const edge=Math.max(Math.abs((ix-r-1)*far.step)-4000,Math.abs((iz-r-1)*far.step)-3000)
        if(edge<=-215-far.step)continue
        const i=iz*n+ix,a=i-2*n-2,b=i-2,c=i-2*n,mid=i-n-1
        // Follow the diagonal that most closely reproduces the centre elevation.
        const height=j=>vertex[3*j+1]
        if(Math.abs(height(a)+height(i)-2*height(mid))<=Math.abs(height(b)+height(c)-2*height(mid)))
          faces.push(a,b,i,a,i,c)
        else faces.push(a,b,c,b,i,c)
      }
      coarse.setIndex(faces)
      terrainLOD=(x,z,h)=>{
        const close=Math.max(Math.abs(x)-4000,Math.abs(z)-3000)
        hills.geometry=h>220||close> -1200?g:coarse
      }
    }
  }
  const F = data.fields || [];
  let nv = 0; for (const f of F) nv += f.tri.length;
  nv -= nv % 3;
  const pos = new Float32Array(nv * 3), ak = new Float32Array(nv);
  let p = 0;
  for (const f of F) {
    const kk = Math.min(3, Math.max(0, f.kind | 0)) * 8 + (((f.angle || 0) % TAU) + TAU) % TAU;
    for (const q of f.tri) { if (p >= nv) break; pos[p * 3] = q[0]; pos[p * 3 + 1] = G(q[0], q[1]) + .105; pos[p * 3 + 2] = q[1]; ak[p++] = kk; }
  }
  // Source polygons use both ring orientations. Face the daylight.
  for(let i=0;i<pos.length;i+=9){
    if((pos[i+3]-pos[i])*(pos[i+8]-pos[i+2])>(pos[i+6]-pos[i])*(pos[i+5]-pos[i+2])){
      for(let j=i+3;j<i+6;j++){const t=pos[j];pos[j]=pos[j+3];pos[j+3]=t}
    }
  }
  const og = new T.BufferGeometry();
  og.setAttribute('position', new T.BufferAttribute(pos, 3));
  og.setAttribute('aK', new T.BufferAttribute(ak, 1));
  og.computeVertexNormals();
  const om = mat({ flatShading: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
    'attribute float aK;varying vec2 vW;varying float vK;\n',
    { begin_vertex: '#include <begin_vertex>\nvW=position.xz;vK=aK;' },
    'varying vec2 vW;varying float vK;\n',
    { color_fragment: `{float k=floor(vK/8.+.01),a=vK-k*8.;vec2 d=vec2(cos(a),sin(a));
float u=dot(vW,vec2(-d.y,d.x)),l=dot(vW,d),mz=step(1.5,k),f=u/mix(.25,.75,mz),fw=fwidth(f),cw=mz>.5?(k>2.5?.85:.45):.7;
float m=1.-smoothstep(cw*.5-fw,cw*.5+fw,abs(fract(f+.5)-.5));m=mix(m,cw,smoothstep(.15,.7,fw));
if(mz<.5)m=mix(.83+.13*fn(vW*9.),1.,m);
float pv=fn(vW*.01),w=wv(vW),st=mix(fn(vec2(l*mix(9.,4.,mz),floor(f+.5)*7.)),.5,smoothstep(.1,.6,fw));
// Ripe grain and leaves as a camera sees them from the air: straw and olive.
vec3 c=k<.5?vec3(.31,.24,.122):k<1.5?vec3(.088,.118,.036):k<2.5?vec3(.060,.092,.028):vec3(.094,.124,.040);
c*=(.8+.35*pv)*(.65+.6*w)*(.75+.5*st);
vec3 so=vec3(.13,.085,.05)*(.75+.5*fn(vW*.3+pv*5.));
diffuseColor.rgb=mix(so,c,m);}` });
  const ov = new T.Mesh(og, om); ov.matrixAutoUpdate = false; city.scene.add(ov);

  const build = (hm, fill) => {
    const P = [], H = [], heads=[];
    fill((a, b, c, d, head=false) => {
      heads.push(...(head?[0,0,1,0,0,1,0,1,1,0,1,1]:Array(12).fill(-1)))
      P.push(...a, ...b, ...c, ...c, ...b, ...d); H.push(a[1] / hm, b[1] / hm, c[1] / hm, c[1] / hm, b[1] / hm, d[1] / hm); });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('aH', new T.Float32BufferAttribute(H, 1));
    g.setAttribute('headUV',new T.Float32BufferAttribute(heads,2));
    g.computeVertexNormals();
    return g;
  };
  const wheat = build(1.1, q => {
    for (let i = 0; i < 9; i++) {
      const r = Math.sqrt(hs(i, 1)) * .134, t = hs(i, 2) * TAU, ox = Math.cos(t) * r, oz = Math.sin(t) * r, h = .83 + hs(i, 3) * .235;
      const lx = ox * .6 + (hs(i, 4) - .5) * .06, lz = oz * .6 + (hs(i, 5) - .5) * .06, f = hs(i, 6) * TAU, cx = Math.cos(f), cz = Math.sin(f);
      const tx = ox + lx, tz = oz + lz, w = .007, e = .018, ex = tx + lx * .15, ez = tz + lz * .15;
      q([ox - cx * w, 0, oz - cz * w], [ox + cx * w, 0, oz + cz * w], [tx - cx * w, h, tz - cz * w], [tx + cx * w, h, tz + cz * w]);
      q([tx - cx * e, h - .02, tz - cz * e], [tx + cx * e, h - .02, tz + cz * e], [ex - cx * e * .5, h + .1, ez - cz * e * .5], [ex + cx * e * .5, h + .1, ez + cz * e * .5],true);
      const la = f + 1.3, dx = Math.cos(la), dz = Math.sin(la), ly = .25 + hs(i, 7) * .2, bx = ox + lx * ly / h, bz = oz + lz * ly / h, sx = bx + dx * .18, sz = bz + dz * .18;
      q([bx + dz * .008, ly, bz - dx * .008], [bx - dz * .008, ly, bz + dx * .008], [sx + dz * .002, ly + .04, sz - dx * .002], [sx - dz * .002, ly + .04, sz + dx * .002]);
    }
  });
  const maize = build(.7, q => {
    const s = .014;
    q([-s, 0, 0], [s, 0, 0], [-s * .7, .55, 0], [s * .7, .55, 0]);
    q([0, 0, -s], [0, 0, s], [0, .55, -s * .7], [0, .55, s * .7]);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI + (hs(i, 8) - .5) * .7, dx = Math.cos(a), dz = Math.sin(a), y0 = .05 + i * .065, L = .28 + .22 * Math.sin(i * .5 + .4);
      let pl, pr;
      for (let k = 0; k <= 4; k++) {
        const t = k / 4, r = t * L + .01, y = Math.max(.02, y0 + t * L * (.8 - 1.1 * t)), w = .05 * Math.sin(Math.PI * (t * .85 + .1)), x = dx * r, z = dz * r;
        const l = [x + dz * w, y, z - dx * w], rr = [x - dz * w, y, z + dx * w];
        if (k) q(pl, pr, l, rr);
        pl = l; pr = rr;
      }
    }
  });
  const pm = mat({ side: T.DoubleSide },
    'attribute vec4 aI;attribute float aH;attribute vec2 headUV;varying vec2 kernel;varying float vH;varying float vPK;varying float vR;\n',
    { beginnormal_vertex: `float pK=floor(aI.w/8.+.01),pA=aI.w-pK*8.,pR=fh(aI.xz),pC=cos(pA),pS=sin(pA),pD=distance(aI.xyz,cameraPosition);
float pF=(1.-smoothstep(${(FADE * .7).toFixed(1)},${FADE.toFixed(1)},pD))*(.84+.33*pR),pW=wv(aI.xz)-.35+.08*sin(uT*4.+pR*30.);
mat2 pM=mat2(pC,-pS,pS,pC);vec3 objectNormal=normal;objectNormal.xz=pM*objectNormal.xz;objectNormal=mix(objectNormal,vec3(0,1,0),.5);
kernel=headUV;vH=aH;vPK=pK;vR=pR;`,
      begin_vertex: `vec3 transformed=position*pF*(pK>2.5?vec3(1.5,2.4,1.5):vec3(1));transformed.xz=pM*transformed.xz;
float pB=aH*aH*pW*(pK>1.5?.35:.6);transformed.xz+=WD*pB;transformed.y-=abs(pB)*.4*aH;transformed+=aI.xyz;` },
    'varying vec2 kernel;varying float vH;varying float vPK;varying float vR;\n',
    { color_fragment: `{float h=clamp(vH,0.,1.);vec3 a=vPK<.5?vec3(.17,.118,.052):vPK<1.5?vec3(.040,.062,.019):vec3(.032,.053,.017);
vec3 b=vPK<.5?vec3(.37,.285,.14):vPK<1.5?vec3(.108,.145,.044):vec3(.086,.128,.036);diffuseColor.rgb=mix(a,b,h)*(.74+.46*vR);
if(kernel.x>=0.){
 float r=abs(kernel.x-.5)*2., v=kernel.y;
 float tooth=sin(43.*v+2.7*r+step(.5,kernel.x)*3.14);
 float outline=.8+.1*tooth-.84*pow(abs(v*2.-1.),3.);
 if(r>outline)discard;
 diffuseColor.rgb*=(1.05+.19*tooth-.3*r);
}}` });

  const CW = C * C * 9, CM = C * C * 6, grp = new T.Group(), slots = [];
  const ig = (b, cap) => {
    const g = new T.InstancedBufferGeometry();
    for (const k in b.attributes) g.setAttribute(k, b.attributes[k]);
    const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(T.DynamicDrawUsage); g.setAttribute('aI', a); g.instanceCount = 0;
    g.boundingSphere = new T.Sphere(new T.Vector3(), C * .75 + 8);
    const m = new T.Mesh(g, pm); m.matrixAutoUpdate = false; m.visible = false; grp.add(m);
    return m;
  };
  for (let i = 0; i < (2 * R + 1) ** 2; i++) slots.push({ ix: 1e9, iz: 1e9, w: ig(wheat, CW), m: ig(maize, CM) });
  city.scene.add(grp);

  const idx = new Map(), nT = nv / 3;
  for (let t = 0; t < nT; t++) {
    // A clipped triangle can span several crop tiles. Register every
    // intersected bounding cell, then assign each stalk to one tile only.
    const o=t*9, x=pos[o], y=pos[o+3], z=pos[o+6], a=pos[o+2], b=pos[o+5], c=pos[o+8];
    for(let u=Math.floor(Math.min(x,y,z)/C);u<=Math.floor(Math.max(x,y,z)/C);u++)
    for(let v=Math.floor(Math.min(a,b,c)/C);v<=Math.floor(Math.max(a,b,c)/C);v++){
      const k=key(u,v);
      let L=idx.get(k); if(!L)idx.set(k,L=[]);L.push(t);
    }
  }
  const U = new Float64Array(3), V = new Float64Array(3);
  const commit = (m, n, ix, iz) => {
    const g = m.geometry, a = g.attributes.aI;
    g.instanceCount = n; m.visible = n > 0;
    if (!n) return;
    a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true;
    g.boundingSphere.center.set((ix + .5) * C, G((ix + .5) * C, (iz + .5) * C), (iz + .5) * C);
  };
  const fill = (s, ix, iz) => {
    s.ix = ix; s.iz = iz;
    const L = idx.get(key(ix, iz)), W = s.w.geometry.attributes.aI.array, M = s.m.geometry.attributes.aI.array;
    let nw = 0, nm = 0;
    if (L) for (let li = 0; li < L.length; li++) {
      const t = L[li], o = t * 9, kk = ak[t * 3], k = (kk / 8 + .01) | 0, a = kk - k * 8, dx = Math.cos(a), dz = Math.sin(a);
      const mz = k > 1, sv = mz ? .75 : .25, su = mz ? .25 : .5, D = mz ? M : W, cap = mz ? CM : CW;
      for (let j = 0; j < 3; j++) { const x = pos[o + j * 3], z = pos[o + j * 3 + 2]; U[j] = x * dx + z * dz; V[j] = z * dx - x * dz; }
      const den = (V[1] - V[2]) * (U[0] - U[2]) + (U[2] - U[1]) * (V[0] - V[2]);
      if (Math.abs(den) < 1e-6) continue;
      const v0 = Math.floor(Math.min(V[0], V[1], V[2]) / sv), v1 = Math.ceil(Math.max(V[0], V[1], V[2]) / sv);
      const u0 = Math.floor(Math.min(U[0], U[1], U[2]) / su), u1 = Math.ceil(Math.max(U[0], U[1], U[2]) / su);
      for (let iv = v0; iv <= v1; iv++) for (let iu = u0; iu <= u1; iu++) {
        const n = mz ? nm : nw; if (n >= cap) break;
        const r = hs(iu, iv), vv = iv * sv + (r - .5) * .04, uu = (iu + (hs(iv, iu) - .5) * .7) * su;
        const wx=uu*dx-vv*dz, wz=uu*dz+vv*dx;
        if(Math.floor(wx/C)!==ix||Math.floor(wz/C)!==iz)continue;
        const b0 = ((V[1] - V[2]) * (uu - U[2]) + (U[2] - U[1]) * (vv - V[2])) / den, b1 = ((V[2] - V[0]) * (uu - U[2]) + (U[0] - U[2]) * (vv - V[2])) / den, b2 = 1 - b0 - b1;
        if (b0 < 0 || b1 < 0 || b2 < 0) continue;
        const i4 = n * 4;
        D[i4] = wx; D[i4 + 1] = b0 * pos[o + 1] + b1 * pos[o + 4] + b2 * pos[o + 7] - .105; D[i4 + 2] = wz;
        D[i4 + 3] = k * 8 + (mz ? (a + 1.57 + (r - .5) * .8) % TAU : r * TAU);
        if (mz) nm++; else nw++;
      }
    }
    commit(s.w, nw, ix, iz); commit(s.m, nm, ix, iz);
  };

  // The woods are planted by forest.js, tree by tree.
  const wd = data.woods || [];
  let lx = 1e9, lz = 1e9;
  return {
    woods: wd,
    tick(x, z, alt) {
      terrainLOD?.(x,z,alt)
      uT.value = (performance.now() * .001) % 3600;
      const on = alt < 70;
      grp.visible = on;
      if (!on) return;
      const cx = Math.floor(x / C), cz = Math.floor(z / C);
      if (cx === lx && cz === lz) return;
      lx = cx; lz = cz;
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
        const ix = cx + i, iz = cz + j;
        let hit = false;
        for (let s = 0; s < slots.length; s++) if (slots[s].ix === ix && slots[s].iz === iz) { hit = true; break; }
        if (hit) continue;
        for (let s = 0; s < slots.length; s++) {
          const o = slots[s];
          if (Math.abs(o.ix - cx) > R || Math.abs(o.iz - cz) > R) { fill(o, ix, iz); break; }
        }
      }
    }
  };
}
