// Small mesh builder for the mosque and its wing. Every surface goes into one
// buffer per finish, so a whole building part costs one draw per material.
// Coordinates are u, height, v of a frame with +v toward the viewer, metres.
// UVs are metric (one unit is one metre) unless a surface brings its own.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const len=a=>Math.hypot(a[0],a[1],a[2])
export function meshes(){
 const bags=new Map()
 const bag=k=>{let b=bags.get(k);if(!b)bags.set(k,b={p:[],n:[],t:[],c:[],i:[]});return b}
 // A sheet of (ni+1) x (nj+1) points. It faces the side from which i runs to
 // the right and j runs up. smooth joins the normals across the sheet, wrap
 // also joins the first column with the last one.
 function grid(key,f,ni,nj,{uv,tint,flip=false,smooth=true,wrap=false}={}){
  const b=bag(key),P=[],N=[]
  for(let j=0;j<=nj;j++)for(let i=0;i<=ni;i++){P.push(f(i/ni,j/nj,i,j));N.push([0,0,0])}
  const w=ni+1,cells=[]
  for(let j=0;j<nj;j++)for(let i=0;i<ni;i++){
   const a=j*w+i,q=[a,a+1,a+w+1,a+w]
   const n=cross(sub(P[q[2]],P[q[0]]),sub(P[q[3]],P[q[1]]))
   if(flip)for(let k=0;k<3;k++)n[k]=-n[k]
   if(len(n)<1e-9)continue
   cells.push([q,n]);for(const k of q)for(let d=0;d<3;d++)N[k][d]+=n[d]
  }
  if(wrap)for(let j=0;j<=nj;j++)for(let d=0;d<3;d++)N[j*w][d]=N[j*w+ni][d]=N[j*w][d]+N[j*w+ni][d]
  const T=[]
  if(!uv){
   // Lengths along the middle row and the first column keep the scale metric.
   const m=(nj>>1)*w,U=[0],V=[0]
   for(let i=1;i<=ni;i++)U.push(U[i-1]+len(sub(P[m+i],P[m+i-1])))
   for(let j=1;j<=nj;j++)V.push(V[j-1]+Math.max(len(sub(P[j*w],P[j*w-w])),len(sub(P[j*w+ni],P[j*w-w+ni]))))
   for(let j=0;j<=nj;j++)for(let i=0;i<=ni;i++)T.push([U[i],V[j]])
  }else for(let j=0;j<=nj;j++)for(let i=0;i<=ni;i++)T.push(uv(i/ni,j/nj,P[j*w+i]))
  const put=(k,n)=>{
   const l=len(n)||1,c=tint?tint(P[k],[n[0]/l,n[1]/l,n[2]/l],T[k]):1
   b.p.push(...P[k]);b.n.push(n[0]/l,n[1]/l,n[2]/l);b.t.push(...T[k])
   typeof c==='number'?b.c.push(c,c,c):b.c.push(...c)
   return b.p.length/3-1
  }
  // A point where the whole edge meets (apex) takes the normal of its cell.
  const ids=smooth?P.map((_,k)=>put(k,N[k])):null
  for(const [q,n] of cells){
   const [a,c,d,e]=smooth?q.map(k=>ids[k]):q.map(k=>put(k,n))
   const tri=(x,y,z)=>{const at=k=>b.p.slice(3*k,3*k+3);if(len(cross(sub(at(y),at(x)),sub(at(z),at(x))))>1e-10)b.i.push(...(flip?[x,z,y]:[x,y,z]))}
   tri(a,c,d);tri(a,d,e)
  }
 }
 // Turned body. profile lists [radius, height] upward along the outer face.
 // hard keeps the edge between two courses.
 function lathe(key,x,z,profile,n=24,{a0=0,a1=2*Math.PI,hard=false,sx=1,sz=1,...o}={}){
  const full=a1-a0>6.283,at=(i,[r,h])=>[x+sx*r*Math.sin(a0+(a1-a0)*i),h,z+sz*r*Math.cos(a0+(a1-a0)*i)]
  if(!hard)return grid(key,(i,_,k,j)=>at(i,profile[j]),n,profile.length-1,{wrap:full,...o})
  for(let k=1;k<profile.length;k++)grid(key,(i,_,q,j)=>at(i,profile[k-1+j]),n,1,{wrap:full,...o})
 }
 // Box centred on (x, z), foot at y, turned by yaw. Faces can be left out.
 function box(key,x,y,z,w,h,d,yaw=0,{tint,skip=''}={}){
  const c=Math.cos(yaw),s=Math.sin(yaw),at=(i,j,k)=>[x+c*i*w/2+s*k*d/2,y+j*h,z-s*i*w/2+c*k*d/2]
  const face=(id,f)=>{if(!skip.includes(id))grid(key,f,1,1,{smooth:false,tint})}
  face('f',(i,j)=>at(2*i-1,j,1));face('b',(i,j)=>at(1-2*i,j,-1))
  face('r',(i,j)=>at(1,j,1-2*i));face('l',(i,j)=>at(-1,j,2*i-1))
  face('t',(i,j)=>at(2*i-1,1,1-2*j));face('u',(i,j)=>at(2*i-1,0,2*j-1))
 }
 // Bar with a rectangular section between two points.
 function bar(key,a,b,w,h,{tint}={}){
  const d=sub(b,a),l=len(d);if(l<1e-6)return
  let s=cross([0,1,0],d);if(len(s)<1e-6*l)s=[1,0,0];const m=len(s);s=s.map(v=>v/m)
  const t=cross(d,s).map(v=>v/l),at=(e,i,k)=>e.map((v,q)=>v+s[q]*i*w/2+t[q]*k*h/2)
  const ring=[[1,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
  for(let k=0;k<4;k++)grid(key,(i,j)=>at(i?b:a,...ring[k+j]),1,1,{smooth:false,tint,flip:false})
  grid(key,(i,j)=>at(b,2*i-1,2*j-1),1,1,{smooth:false,tint})
  grid(key,(i,j)=>at(a,1-2*i,2*j-1),1,1,{smooth:false,tint})
 }
 // Flat polygon with holes, points [x, y] put into space by place.
 function flat(T,key,ring,holes,place,{tint,flip=false}={}){
  const V=a=>a.map(([x,y])=>new T.Vector2(x,y)),R=V(ring),H=holes.map(V)
  if(T.ShapeUtils.isClockWise(R))R.reverse()
  for(const h of H)if(!T.ShapeUtils.isClockWise(h))h.reverse()
  const all=[R,...H].flat(),b=bag(key),P=all.map(p=>place(p.x,p.y)),tris=T.ShapeUtils.triangulateShape(R,H)
  if(!tris.length)return
  let n=[0,0,0];for(const [i,j,k] of tris){const m=cross(sub(P[j],P[i]),sub(P[k],P[i]));for(let d=0;d<3;d++)n[d]+=m[d]}
  const l=len(n)*(flip?-1:1);n=n.map(v=>v/l)
  const s=b.p.length/3
  P.forEach((p,i)=>{
   const c=tint?tint(p,n,[all[i].x,all[i].y]):1
   b.p.push(...p);b.n.push(...n);b.t.push(all[i].x,all[i].y);typeof c==='number'?b.c.push(c,c,c):b.c.push(...c)
  })
  for(const [i,j,k] of tris)b.i.push(s+i,...(flip?[s+k,s+j]:[s+j,s+k]))
 }
 // Upright prism over a plan outline [u, v], counted either way round.
 function prism(T,key,ring,y0,y1,{tint,caps='tu'}={}){
  let a=0;ring.forEach(([x,z],i)=>{const [X,Z]=ring[(i+1)%ring.length];a+=x*Z-X*z})
  const r=a<0?ring:[...ring].reverse()
  for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];grid(key,(s,t)=>[p[0]+(q[0]-p[0])*s,y0+(y1-y0)*t,p[1]+(q[1]-p[1])*s],1,1,{smooth:false,tint})}
  if(caps.includes('t'))flat(T,key,ring.map(([x,z])=>[x,-z]),[],(x,y)=>[x,y1,-y],{tint})
  if(caps.includes('u'))flat(T,key,ring.map(([x,z])=>[x,-z]),[],(x,y)=>[x,y0,-y],{tint,flip:true})
 }
 function triangles(){let n=0;for(const b of bags.values())n+=b.i.length/3;return n}
 // One mesh per finish. material(key) may answer null to leave a finish out.
 function build(T,parent,material,name){
  for(const [key,b] of bags){
   const m=material(key);if(!m||!b.i.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(b.t,2))
   if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   g.setIndex(b.i)
   const o=new T.Mesh(g,m);o.name=name+' · '+key
   o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o)
   // The numbers are in the mesh now. The kit itself is held by its helpers for the whole visit.
   b.p=[];b.n=[];b.t=[];b.c=[];b.i=[]
  }
  return parent
 }
 return {bags,grid,lathe,box,bar,flat,prism,triangles,build}
}
// Seeded noise in 0..1, the same on every machine.
export const rnd=(a,b=0)=>{let h=Math.imul(a*7919+b*104729|0,0x9e3779b1);h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return ((h^h>>>16)>>>0)/4294967296}
export const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b)
 return (rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v
}
