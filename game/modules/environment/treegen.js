// Turns a complete TreeGen Studio tree (see treegen-license.txt) into the two mesh levels of
// the town. Nothing is redrawn: trunk with its root flare, limbs, secondary branches and every
// twig are the grown ones with fewer rings, and the leaf sprays sit where the grown shoots sit
// and point the way their twig points. Offline only, export-treegen.mjs writes the GLBs.
const TAU=Math.PI*2,UP=[0,1,0]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296

// ---- the grown tree as limbs ------------------------------------------------
// limb: centres c, radii r, level (0 trunk), parent, place on the parent, leaves [t].
export function limbsOf({wood,foliage}){
 const G=wood.lodGrids,L=wood.rigLinks,P=wood.attributes.position.array,limbs=[];let at=0
 for(let i=0;i<G.length/3;i++){
  const rows=G[i*3],cols=G[i*3+1],c=[],r=[]
  for(let j=0;j<=rows;j++){
   const m=[0,0,0],o=(at+j*(cols+1))*3
   for(let k=0;k<cols;k++)for(let a=0;a<3;a++)m[a]+=P[o+k*3+a]/cols
   let q=0;for(let k=0;k<cols;k++)q+=Math.hypot(P[o+k*3]-m[0],P[o+k*3+1]-m[1],P[o+k*3+2]-m[2])/cols
   c.push(m);r.push(q)
  }
  const parent=L[i*3];limbs.push({i,parent:i?parent:-1,t:L[i*3+1],c,r,rows,cols,start:at,leaves:[],root:i>0&&parent<0})
  at+=(rows+1)*(cols+1)
 }
 for(const l of limbs){let k=l,d=0;while(k.parent>=0&&d<9){k=limbs[k.parent];d++}l.level=d;if(k.i||k.root)l.root=l.root||k.root}
 const F=foliage.leafFrames,B=foliage.rigLinks
 for(let i=0;i<B.length/2;i++)limbs[B[i*2]].leaves.push([B[i*2+1],F[i*11+1],F[i*11+2],F[i*11+3],F[i*11+9]])
 return limbs
}
// Height and spread of the crown; the outermost one and a half percent may stick out.
export function extent(limbs){
 const h=[],r=[]
 for(const l of limbs)for(const [,x,y,z] of l.leaves){h.push(y);r.push(Math.hypot(x,z))}
 r.sort((a,b)=>a-b);return {H:Math.max(...h.reduce((m,v)=>v>m[0]?[v]:m,[0])),R:r[Math.floor(r.length*.985)]||1}
}
const along=(l,t)=>{const u=clamp(t)*(l.c.length-1),i=Math.min(l.c.length-2,Math.floor(u)),f=u-i;return [mix(l.c[i],l.c[i+1],f),l.r[i]+(l.r[i+1]-l.r[i])*f,unit(sub(l.c[i+1],l.c[i]))]}
// Rings that matter: Douglas-Peucker, the error is allowed to be a share of the thickness.
function thin(c,r,tol){
 const keep=new Set([0,c.length-1]),todo=[[0,c.length-1]]
 while(todo.length){
  const [a,b]=todo.pop();if(b-a<2)continue
  const d=sub(c[b],c[a]),q=dot(d,d)||1e-9;let worst=0,at=-1
  for(let k=a+1;k<b;k++){
   const t=clamp(dot(sub(c[k],c[a]),d)/q),e=Math.max(len(sub(sub(c[k],c[a]),d.map(v=>v*t))),Math.abs(r[k]-(r[a]+(r[b]-r[a])*t)))
   if(e>worst){worst=e;at=k}
  }
  if(worst>tol){keep.add(at);todo.push([a,at],[at,b])}
 }
 return [...keep].sort((a,b)=>a-b)
}

// ---- light in the crown -----------------------------------------------------
function field(sprays,fine){
 const cell=.34,c=sprays.map(s=>add(s.p,s.d,s.s*.5)),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(const p of c)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[a]-2);hi[a]=Math.max(hi[a],p[a]+2)}
 const n=[0,1,2].map(a=>Math.ceil((hi[a]-lo[a])/cell)+1),N=n[0]*n[1]*n[2],g=new Float32Array(N),id=(x,y,z)=>(z*n[1]+y)*n[0]+x
 c.forEach((p,i)=>{const q=p.map((v,a)=>clamp(Math.round((v-lo[a])/cell),0,n[a]-1));g[id(...q)]+=sprays[i].s**2})
 const blur=(src,sigma)=>{
  const w=Math.ceil(sigma*3),k=Array.from({length:2*w+1},(_,i)=>Math.exp(-.5*((i-w)/sigma)**2)),sum=k.reduce((a,b)=>a+b);let a=src
  for(let axis=0;axis<3;axis++){
   const o=new Float32Array(N),step=[1,n[0],n[0]*n[1]][axis]
   for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++){
    const i=id(x,y,z),at=[x,y,z][axis];let v=0
    for(let j=-w;j<=w;j++)if(at+j>=0&&at+j<n[axis])v+=a[i+j*step]*k[j+w]
    o[i]=v/sum
   }
   a=o
  }
  return a
 }
 const solid=blur(g,1.1).map(v=>v/cell**3),soft=blur(g,fine?.85:1.5)
 const read=(f,p)=>{
  const q=p.map((v,a)=>clamp((v-lo[a])/cell,0,n[a]-1.001)),i=q.map(Math.floor),t=q.map((v,a)=>v-i[a]);let s=0
  for(let k=0;k<8;k++){const x=k&1,y=k>>1&1,z=k>>2;s+=f[id(i[0]+x,i[1]+y,i[2]+z)]*(x?t[0]:1-t[0])*(y?t[1]:1-t[1])*(z?t[2]:1-t[2])}
  return s
 }
 const inside=p=>p.every((v,a)=>v>lo[a]&&v<hi[a]),dirs=Array.from({length:22},(_,k)=>{const y=-.25+1.25*(k+.5)/22,a=k*2.39996,r=Math.sqrt(Math.max(0,1-y*y));return [[Math.cos(a)*r,y,Math.sin(a)*r],.35+.65*Math.max(0,y)]})
 return {
  out:p=>[0,1,2].map(a=>{const u=[...p],v=[...p];u[a]+=cell*.8;v[a]-=cell*.8;return read(soft,v)-read(soft,u)}),
  open(p,k=.42){let t=0,w=0;for(const [d,q] of dirs){let depth=0;for(let s=.35;s<6.5;s+=.45){const x=add(p,d,s);if(!inside(x))break;depth+=read(solid,x)*.45}t+=Math.exp(-k*depth)*q;w+=q}return t/w}
 }
}

// ---- leaf sprays ------------------------------------------------------------
// Sprays follow the grown twigs: one ends the twig, the others leave it left and right.
function spraysOf(limbs,sp,size,rand){
 const out=[],conifer=sp.habit==='whorl',closed=sp.habit==='fan'
 for(const l of limbs){
  if(l.root||!l.level)continue
  // Needles clothe the boughs themselves, not only their last twigs.
  const bough=sp.clothe!==undefined&&l.level<3
  if(!l.leaves.length&&!bough)continue
  const ts=l.leaves.map(v=>v[0]).sort((a,b)=>a-b),t0=bough?(l.level===1?sp.clothe:.12):ts[0],t1=bough?1:ts.at(-1);let L=0
  for(let k=1;k<l.c.length;k++)L+=len(sub(l.c[k],l.c[k-1]))
  const span=Math.max(.02,(t1-t0))*L,s=size*(bough&&l.level===1?1.12:1)*(.82+.36*rand())*clamp(.55+span/size*.42,.62,1.12)
  const n=Math.max(1,Math.round(span/(s*(sp.step||(conifer?.40:closed?.55:.44)))))
  for(let k=0;k<n;k++){
   const u=n>1?t1-(t1-t0)*(k+rand()*.4)/n:t1,[p,,d]=along(l,u),far=Math.hypot(p[0],p[2]),o=far>.05?[p[0]/far,0,p[2]/far]:[Math.cos(k),0,Math.sin(k)]
   let side=cross(d,UP);side=len(side)>.08?unit(side):unit(cross(d,[o[2],0,-o[0]]))
   const q=(k&1?1:-1),w=k?.55+.55*rand():0,own=s*(k?.72+.34*rand():1)
   let to=unit(add(d.map(v=>v*Math.cos(w)),side,q*Math.sin(w))),face
   if(conifer){to=unit(add(to,UP,k?-(.08+.42*rand()):-.02));face=add(add([0,.95,0],side,q*.45*rand()),[rand()-.5,rand()-.5,rand()-.5],.40)}
   else if(closed){to=unit(add(add(to,UP,.75),o,.25));face=add(add(o.map(v=>v*(.5+.6*rand())),cross(o,UP),(rand()-.5)*1.9),UP,.1)}
   else if(sp.habit==='weep'){to=unit(add(add(d,side,k?q*.30*rand():0),UP,-.9));face=add(o,[rand()-.5,rand()*.3,rand()-.5],1.5)}
   else{to=unit(add(add(to,UP,-(sp.hang||0)*(.4+.8*rand())),o,.12));face=add(add(UP.map(v=>v*.62),o,.42),[rand()-.5,rand()-.5,rand()-.5],.95)}
   const foot=add(p,to,-own*(k?.10:.42))
   out.push({p:foot,d:to,f:face,s:own,limb:l,u,which:rand()<.5?1:0,flip:rand()<.5,fold:(.10+.22*rand())*(sp.fold||1),droop:(.02+.16*rand())*(sp.droop||1),key:rand()})
  }
 }
 return out
}

// ---- one level --------------------------------------------------------------
export function shapeTree(limbs,sp,lod,seed=71){
 const rand=random(seed),{H,R}=extent(limbs),kr=sp.R/R*.965,ky=sp.H/H*.985,aspect=sp.aspect||1
 
 // The asked thickness holds at breast height, for shrubs a little above the ground.
 const chest=Math.min(1.3,sp.H*.14),stem=limbs[0],k0=stem.c.findIndex(p=>p[1]*ky>=chest),trunk0=stem.r[Math.max(1,k0)]*kr,thick=clamp(sp.r0/trunk0,.12,1.8)
 const own=limbs.map(l=>({...l,c:l.c.map(p=>[p[0]*kr,p[1]*ky,p[2]*kr]),r:l.r.map(r=>r*kr*(l.level<2?thick:1+(thick-1)*.5))}))
 // A limb grows out of the heart of its parent and is never thicker than it.
 for(const l of own)if(l.parent>=0&&!l.root){const g=own[l.parent],[p,r]=along(g,l.t);l.c[0]=mix(l.c[0],p,.85);l.r=l.r.map((q,k)=>Math.min(q,r*(k?.92:.80)))}
 // How far a point swings: its way along the wood from the trunk, 1 at the tips.
 for(const l of own){
  const g=l.parent>=0?own[l.parent]:null,from=g?(g.give?g.give[0]+(g.give.at(-1)-g.give[0])*l.t:0):0;let L=0
  l.give=l.c.map((p,k)=>{if(k)L+=len(sub(p,l.c[k-1]));return l.level?Math.min(1,from+L/(sp.R*2.1+1)):.10*(p[1]/sp.H)**2})
  l.phase=l.level<2?((l.i*.6180339)%1):own[l.parent].phase
 }
 const fine=sp.habit==='whorl',budget=(lod?sp.far:sp.near)||(lod?2400:13500)
 // Wood first, the leaves get what is left of the triangles.
 const wood=[],twig=[]
 for(const l of own){
  if(l.root)continue
  const top=Math.max(...l.r)
  if(l.level===0)wood.push([l,lod?7:14,(lod?.055:.014)*top+.004])
  else if(sp.dense){if(l.level===1&&top>.012&&!lod)wood.push([l,3,.05])}
  else if(lod){if(top>.020*(sp.H/10))wood.push([l,l.level===1?4:3,.06+top*.6])}
  else if(l.level<3&&top>.006)wood.push([l,top>.07?7:top>.035?5:top>.016?4:3,.018+top*.30])
  else if(!sp.dense)twig.push(l)
 }
 let size=sp.spray,sprays=[]
 const M={p:[],n:[],uv:[],c:[],w:[],i:[]},pend=[]
 const vertex=(p,n,u,v,phase,give,flutter,layer)=>{M.p.push(...p);M.n.push(...n);M.uv.push(u,v);M.w.push(phase,give,flutter,layer);return M.p.length/3-1}
 wood.sort((a,b)=>a[0].level-b[0].level||b[0].r[0]-a[0].r[0])
 for(const [l,sides,tol] of wood){
  if(l.level>1&&M.i.length/3>budget*(sp.wooden||.34))break
  if(sp.low&&l.level)continue
  let ks=thin(l.c,l.r,tol),foot=l.level===0
  if(foot&&!lod)for(let k=0;k<l.c.length&&l.c[k][1]<1.3;k++)if(!ks.includes(k)&&(k%2===0||l.c[k][1]<.35))ks.push(k)
  if(foot)ks.sort((a,b)=>a-b)
  if(l.level&&ks.length<3&&!lod&&l.c.length>4)ks=[0,l.c.length>>1,l.c.length-1]
  const top=Math.max(...ks.map(k=>l.r[k])),mid=l.r[Math.floor(l.r.length*.25)],circ=Math.max(1,Math.round(TAU*mid/.95)),scale=circ/Math.max(TAU*mid,.12);let run=0,a=unit(cross(unit(sub(l.c[1],l.c[0])),[.3,.1,.9])),prev=null
  ks.forEach((k,row)=>{
   const c=l.c[k],t=unit(sub(l.c[Math.min(l.c.length-1,k+1)],l.c[Math.max(0,k-1)]));if(prev)run+=len(sub(c,prev))*scale;prev=c
   a=unit(add(a,t,-dot(a,t)));const b=cross(t,a),ring=[]
   for(let s=0;s<=sides;s++){
    const h=s/sides*TAU
    if(foot){ // the grown section itself, with its buttresses
     const P=sp.wood,o=(l.start+k*(l.cols+1)+Math.round(s/sides*l.cols)%l.cols)*3,q=[P[o]*kr,P[o+1]*ky,P[o+2]*kr],dir=sub(q,c),g=add(c,dir,thick)
     if(!row)g[1]=Math.min(g[1],0)-.16;ring.push([g,unit([dir[0],dir[1]*.2,dir[2]])])
    }else{const o=add(a.map(v=>v*Math.cos(h)),b,Math.sin(h));ring.push([add(c,o,l.r[k]),o])}
   }
   ring.forEach(([p,n],s)=>{const i=vertex(p,n,s/sides*circ,run,l.phase,l.give[k],0,sp.bark);pend.push([i,.25,.30,1]);if(row&&s){const b=i-sides-1;M.i.push(b-1,i-1,b,b,i-1,i)}})
  })
 }
 // Twigs: a slim three sided cone each, bent once where it is long.
 const cones=twig.length?Math.min(twig.length,Math.floor(budget*(sp.twigs??.27)/3)):0
 for(const l of twig.map(l=>[l.r[0]*len(sub(l.c.at(-1),l.c[0]))*(.7+.6*rand()),l]).sort((a,b)=>b[0]-a[0]).slice(0,cones).map(v=>v[1])){
  const c=l.c[0],e=l.c.at(-1),t=unit(sub(e,c)),a=unit(cross(t,[.3,.2,.9])),b=cross(t,a),r=Math.max(.0045,l.r[0]),L=len(sub(e,c)),ids=[]
  for(let s=0;s<3;s++){const o=add(a.map(v=>v*Math.cos(s*TAU/3)),b,Math.sin(s*TAU/3));const i=vertex(add(c,o,r),o,s/3,0,l.phase,l.give[0],0,sp.bark);pend.push([i,.2,.30,1]);ids.push(i)}
  const tip=vertex(e,t,.5,L,l.phase,l.give.at(-1),0,sp.bark);pend.push([tip,.1,.30,1])
  for(let s=0;s<3;s++)M.i.push(ids[s],tip,ids[(s+1)%3])
 }
 if(sp.dense){ // the closed dark body behind the fans of thuja and cypress
  const rows=lod?6:9,n=lod?6:9,pts=own.flatMap(l=>l.leaves.map(([,x,y,z])=>[y*ky,Math.hypot(x,z)*kr])),first=M.p.length/3
  for(let j=0;j<rows;j++){
   const y=(.02+.90*j/(rows-1))*sp.H,near=pts.filter(p=>Math.abs(p[0]-y)<sp.H*.07).map(p=>p[1]).sort((a,b)=>a-b),r=(near[near.length*.72|0]||.05)*.74
   for(let k=0;k<n;k++){const o=[Math.cos(k/n*TAU),0,Math.sin(k/n*TAU)];const i=vertex([o[0]*r,y,o[2]*r],o,o[0]*r*.5,y*.5,.5,.1,0,8);M.c[i]=[...o,.30]}
   if(j)for(let k=0;k<n;k++){const a=first+(j-1)*n+k,b=first+(j-1)*n+(k+1)%n;M.i.push(a,a+n,b,b,a+n,b+n)}
  }
 }
 // Sprays keep the size of real branch ends. There are more places than triangles: those that
 // see the sky come first, a part of the hidden ones stays so that the crown has depth.
 const each=lod?2:4,room=Math.max(120,Math.floor((budget-M.i.length/3)/each)),clear=sp.clear||(sp.low?-.12:0)
 sprays=spraysOf(own,sp,size,random(seed+5)).filter(s=>s.p[1]+Math.min(0,s.d[1])*s.s-.14*s.s>clear)
 const places=sprays.length
 if(places>room){
  const all=field(sprays,fine),seen=sprays.map(s=>all.open(add(s.p,s.d,s.s*.6))),order=[...seen].sort((a,b)=>b-a),limit=order[Math.min(places-1,Math.floor(room*1.25))]
  sprays=sprays.map((s,i)=>[s.key*(seen[i]>limit?1:.30),s]).sort((a,b)=>b[0]-a[0]).slice(0,room).map(v=>v[1])
  const g=Math.min(lod?1.75:1.22,Math.max(lod?1.25:1,(places/room)**(lod?.34:.16)));for(const s of sprays){s.p=add(s.p,s.d,-s.s*(g-1)*.45);s.s*=g}
  size*=g
 }
 const f=field(sprays,fine),base=Math.max(clear,0)||sp.H*.12,heart=[0,base+.40*(sp.H-base),0]
 for(const [i,push,k,gain] of pend){const p=[M.p[i*3],M.p[i*3+1],M.p[i*3+2]],n=[M.n[i*3],M.n[i*3+1],M.n[i*3+2]];M.c[i]=[...n,clamp((.20+.80*f.open(add(p,n,push),k))*(p[1]<.12?.55:1)*gain)]}
 const cols=lod?[-1,1]:[-1,0,1]
 for(const s of sprays){
  s.d=unit(s.d);const side=unit(cross(s.d,s.f)),face=cross(side,s.d),tile=sp.tile+s.which,u0=(tile%4)/4,v0=(tile>>2)/8,ids=[],give=s.limb.give[0]+(s.limb.give.at(-1)-s.limb.give[0])*s.u
  for(const v of [0,1])for(const x of cols){
   const lift=lod?0:(x?-1:1)*s.fold*.30,p=add(add(add(s.p,s.d,s.s*v),side,x*s.s*.5*aspect),face,(lift-s.droop*v)*s.s)
   const n=unit(add(add(face,side,lod?0:x*s.fold*.75),s.d,v*s.droop*1.2)),q=(s.flip?-x:x)*.5+.5,e=.0015
   const i=vertex(p,n,u0+(e+q*(1-2*e))*.25,v0+(1-e-v*(1-2*e))*.125,s.limb.phase,give,v*(.55+.45*Math.abs(x)),255)
   const g=f.out(p),gl=len(g);let soft=add(add(g.map(z=>z/(gl||1)*(fine?.95:.8)),unit(sub(p,heart).map((z,a)=>a===1?z*.8:z)),fine?.16:.30),UP,fine?.10:.22)
   M.c[i]=[...unit(soft),clamp(f.open(add(p,face,.02)))];ids.push(i)
  }
  if(lod)M.i.push(ids[0],ids[1],ids[2],ids[1],ids[3],ids[2]);else M.i.push(ids[0],ids[1],ids[3],ids[1],ids[4],ids[3],ids[1],ids[2],ids[4],ids[2],ids[5],ids[4])
 }
 // The surveyed envelope is kept exactly: gardens and avenues were laid out with it.
 let top=0,wide=[];for(let i=0;i<M.p.length;i+=3){top=Math.max(top,M.p[i+1]);wide.push(Math.hypot(M.p[i],M.p[i+2]))}
 const ry=sp.H/top,rr=Math.min(1.05,sp.R*1.03/wide.reduce((a,b)=>Math.max(a,b),0))
 for(let i=0;i<M.p.length;i+=3){if(M.p[i+1]>1)M.p[i+1]=1+(M.p[i+1]-1)*(sp.H-1)/(top-1);const k=Math.hypot(M.p[i],M.p[i+2])>sp.r0*2?rr:1;M.p[i]*=k;M.p[i+2]*=k}
 return {pos:M.p,nor:M.n,uv:M.uv,crown:M.c.flat(),wind:M.w,idx:M.i,stats:{tris:M.i.length/3,sprays:sprays.length,size:+size.toFixed(2),limbs:wood.length,twigs:cones,ry:+ry.toFixed(3)}}
}
