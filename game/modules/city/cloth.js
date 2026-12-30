// Sewn cloth, bent tubes and rounded bodies as computed surfaces with smooth normals: awnings,
// valances, parasols, seats. Everything is a surface f(s,t) sampled on a grid, written into a
// bag {p,n,c,t,i} (places, normals, linear colours, metric texture places, corners), so the
// same code serves instanced shapes, merged meshes and the tests without a GPU.
const {PI,sin,cos,hypot,max,min,abs,floor,sqrt,ceil}=Math
export const bag=()=>({p:[],n:[],c:[],t:[],i:[]})
const tints=new Map()
export function rgb(hex){
 let c=tints.get(hex)
 if(!c)tints.set(hex,c=[hex>>16&255,hex>>8&255,hex&255].map(v=>(v/=255)<.04045?v/12.92:((v+.055)/1.055)**2.4))
 return c
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
// A smooth line through points: t from 0 to 1, even in length. Works for any number of values.
export function through(pts,closed=false){
 const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+max(1e-6,hypot(...pts[i].map((v,k)=>v-pts[i-1][k]))))
 const L=at.at(-1)
 return t=>{
  const x=min(1,max(0,t))*L;let i=1;while(i<pts.length-1&&at[i]<x)i++
  const a=pts[i-1],b=pts[i],h=at[i]-at[i-1],q=(x-at[i-1])/h
  const slope=k=>{if(k===0||k===pts.length-1){const [u,v]=k?[k-1,k]:[0,1];return pts[u].map((w,j)=>(pts[v][j]-w)/(at[v]-at[u]))}return pts[k].map((w,j)=>{const l=(w-pts[k-1][j])/(at[k]-at[k-1]),r=(pts[k+1][j]-w)/(at[k+1]-at[k]);return l*r<=0?0:2*l*r/(l+r)})}
  const m=slope(i-1),n=slope(i),q2=q*q,q3=q2*q
  return a.map((v,j)=>v*(2*q3-3*q2+1)+b[j]*(3*q2-2*q3)+h*(m[j]*(q3-2*q2+q)+n[j]*(q3-q2)))
 }
}
// The surface. ss, ts: grid lines. out: direction (or function of the place) the front looks to.
// thick > 0 gives a second layer that looks back and closes the edges. paint: colour of a column
// or cell (i,j), null leaves it out. Two colours meet in a sharp seam, the normals run through.
export function sheet(b,f,ss,ts,{hex=0xffffff,paint=null,out=[0,1,0],thick=0,rim=true}={}){
 const S=ss.length,Q=ts.length,P=[],N=[],es=(ss.at(-1)-ss[0])*1e-4,et=(ts.at(-1)-ts[0])*1e-4
 const slope=(s,t)=>{
  const s0=max(ss[0],s-es),s1=min(ss.at(-1),s+es),t0=max(ts[0],t-et),t1=min(ts.at(-1),t+et)
  return cross(sub(f(s1,t),f(s0,t)),sub(f(s,t1),f(s,t0)))
 }
 // At a tip, where a whole edge falls into one point, the normal is taken a little beside it.
 const inner=(v,l)=>v+(l[l.length>>1]-v)*.03
 let turn=0
 for(const s of ss)for(const t of ts){
  let n=slope(s,t);if(hypot(...n)<1e-14)n=slope(s,inner(t,ts));if(hypot(...n)<1e-14)n=slope(inner(s,ss),inner(t,ts))
  const p=f(s,t);n=unit(n);P.push(p);N.push(n);const o=typeof out==='function'?out(p):out;turn+=dot(n,o)
 }
 const flip=turn<0,k=(i,j)=>i*Q+j
 if(flip)for(const n of N){n[0]=-n[0];n[1]=-n[1];n[2]=-n[2]}
 const U=[0],V=[0],mi=S>>1,mj=Q>>1
 for(let i=1;i<S;i++)U.push(U[i-1]+hypot(...sub(P[k(i,mj)],P[k(i-1,mj)])))
 for(let j=1;j<Q;j++)V.push(V[j-1]+hypot(...sub(P[k(mi,j)],P[k(mi,j-1)])))
 const colour=(i,j)=>paint?paint(i,j):hex
 const put=(p,n,c,u,v)=>(b.p.push(...p),b.n.push(...n),b.c.push(...c),b.t.push(u,v),b.p.length/3-1)
 const same=(p,q)=>abs(p[0]-q[0])+abs(p[1]-q[1])+abs(p[2]-q[2])<1e-7
 for(const back of thick?[false,true]:[false]){
  const known=new Map(),at=(i,j,h)=>{
   const key=h*65536+k(i,j);let v=known.get(key)
   if(v===undefined){const n=N[k(i,j)],p=P[k(i,j)];known.set(key,v=back?put([p[0]-n[0]*thick,p[1]-n[1]*thick,p[2]-n[2]*thick],[-n[0],-n[1],-n[2]],rgb(h),U[i],V[j]):put(p,n,rgb(h),U[i],V[j]))}
   return v
  }
  for(let i=1;i<S;i++)for(let j=1;j<Q;j++){
   const h=colour(i-1,j-1);if(h==null)continue
   const q=[[i-1,j-1],[i,j-1],[i,j],[i-1,j]],e=q.map(([x,y])=>P[k(x,y)]),v=q.map(([x,y])=>at(x,y,h)),turned=flip!==back
   if(!same(e[0],e[1])&&!same(e[1],e[2])&&!same(e[0],e[2]))b.i.push(...(turned?[v[0],v[2],v[1]]:[v[0],v[1],v[2]]))
   if(!same(e[0],e[2])&&!same(e[2],e[3])&&!same(e[0],e[3]))b.i.push(...(turned?[v[0],v[3],v[2]]:[v[0],v[2],v[3]]))
  }
 }
 if(!thick||!rim)return b
 const edge=(list,inward)=>{
  for(let m=1;m<list.length;m++){
   const [i,j]=list[m-1],[x,y]=list[m],h=colour(min(i,x,S-2),min(j,y,Q-2));if(h==null)continue
   const a=P[k(i,j)],c=P[k(x,y)];if(same(a,c))continue
   const na=N[k(i,j)],nc=N[k(x,y)],w=sub(a,P[k(...inward(i,j))]);let o=unit(sub(w,na.map(v=>v*dot(w,na))))
   const lower=(p,n)=>p.map((v,q)=>v-n[q]*thick),q=[a,c,lower(c,nc),lower(a,na)],l=hypot(...sub(c,a)),e=q.map((p,g)=>put(p,o,rgb(h),g%3?l:0,g>1?thick:0))
   b.i.push(...(dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),o)>0?[e[0],e[1],e[2],e[0],e[2],e[3]]:[e[0],e[2],e[1],e[0],e[3],e[2]]))
  }
 }
 const I=ss.map((_,i)=>i),J=ts.map((_,j)=>j),shut=(a,c)=>a.every((p,q)=>same(p,c[q]))
 if(!shut(J.map(j=>P[k(0,j)]),J.map(j=>P[k(S-1,j)]))){edge(J.map(j=>[0,j]),(i,j)=>[1,j]);edge(J.map(j=>[S-1,j]),(i,j)=>[S-2,j])}
 edge(I.map(i=>[i,0]),(i,j)=>[i,1]);edge(I.map(i=>[i,Q-1]),(i,j)=>[i,Q-2])
 return b
}
// Round bar along points. r: radius or a function of 0..1. smooth: pieces between two points.
export function tube(b,pts,r,hex=0xffffff,{sides=12,smooth=0,caps=true}={}){
 let line=pts
 if(smooth){const f=through(pts);line=steps(0,1,(pts.length-1)*smooth).map(f)}
 const R=typeof r==='function'?r:()=>r,c=rgb(hex);let x=null,run=0
 const n=line.length,rings=[]
 line.forEach((p,m)=>{
  const d=unit(sub(line[min(m+1,n-1)],line[max(m-1,0)]))
  x=x?sub(x,d.map(v=>v*dot(x,d))):cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0]);x=unit(x)
  const y=cross(d,x),rr=R(m/(n-1));if(m)run+=hypot(...sub(p,line[m-1]))
  rings.push(b.p.length/3)
  for(let k=0;k<=sides;k++){const a=k*2*PI/sides,q=[0,1,2].map(j=>x[j]*cos(a)+y[j]*sin(a));b.p.push(...p.map((v,j)=>v+q[j]*rr));b.n.push(...q);b.c.push(...c);b.t.push(k/sides*2*PI*rr,run)}
  if(caps&&(m===0||m===n-1)){
   const o=d.map(v=>m?v:-v),at=b.p.length/3
   b.p.push(...p);b.n.push(...o);b.c.push(...c);b.t.push(0,0)
   for(let k=0;k<=sides;k++){const a=k*2*PI/sides;b.p.push(...p.map((v,j)=>v+(x[j]*cos(a)+y[j]*sin(a))*rr));b.n.push(...o);b.c.push(...c);b.t.push(cos(a)*rr,sin(a)*rr)}
   for(let k=1;k<=sides;k++)b.i.push(...(m?[at,at+k,at+k+1]:[at,at+k+1,at+k]))
   }
 })
 for(let m=1;m<n;m++)for(let k=0;k<sides;k++){const p=rings[m-1]+k,q=rings[m]+k;b.i.push(p,p+1,q,q,p+1,q+1)}
 return b
}
// Box with a rounded looking edge: 44 triangles. turn: [matrix columns] of a small rotation or yaw.
export function block(b,x,y,z,w,h,d,hex=0xffffff,{r=min(w,h,d)*.22,yaw=0,lean=0}={}){
 const c=rgb(hex),H=[w/2,h/2,d/2],at=b.p.length/3,cy=cos(yaw),sy=sin(yaw),cl=cos(lean),sl=sin(lean)
 const spin=([a,e,g])=>{const e2=e*cl-g*sl,g2=e*sl+g*cl;return [a*cy+g2*sy,e2,-a*sy+g2*cy]},id=new Map()
 const corner=(sg,ax)=>{const key=sg.join()+ax;if(!id.has(key)){
  const l=sg.map((s,k)=>s*(H[k]-(k===ax?0:r))),p=spin(l),n=spin([0,1,2].map(k=>k===ax?sg[k]:0));id.set(key,b.p.length/3)
  b.p.push(p[0]+x,p[1]+y,p[2]+z);b.n.push(...n);b.c.push(...c);const [u,v]=[0,1,2].filter(k=>k!==ax);b.t.push(...(H[u]>H[v]?[l[v],l[u]]:[l[u],l[v]]))}
  return id.get(key)}
 const P=i=>[b.p[3*i],b.p[3*i+1],b.p[3*i+2]],mid=[x,y,z]
 const tri=(...q)=>{const [e,f,g]=q.map(P),n=cross(sub(f,e),sub(g,e)),o=[0,1,2].map(k=>(e[k]+f[k]+g[k])/3-mid[k]);b.i.push(...(dot(n,o)>0?q:[q[0],q[2],q[1]]))}
 const signs=[-1,1]
 for(let ax=0;ax<3;ax++){const [u,v]=[0,1,2].filter(k=>k!==ax)
  for(const s of signs){const g=(a,e)=>{const q=[0,0,0];q[ax]=s;q[u]=a;q[v]=e;return corner(q,ax)};tri(g(-1,-1),g(1,-1),g(1,1));tri(g(-1,-1),g(1,1),g(-1,1))}
  for(const s of signs)for(const t of signs){const g=(a,face)=>{const q=[0,0,0];q[ax]=a;q[u]=s;q[v]=t;return corner(q,face)};tri(g(-1,u),g(1,u),g(1,v));tri(g(-1,u),g(1,v),g(-1,v))}
 }
 for(const i of signs)for(const j of signs)for(const k of signs)tri(corner([i,j,k],0),corner([i,j,k],1),corner([i,j,k],2))
 return b
}
// A body turned about the upright line through x, z. line: [radius, height] from below to the top.
export function turned(b,x,y,z,line,hex=0xffffff,{sides=20,lobes=null}={}){
 const f=through(line.map((p,i)=>[...p,i])),rows=line.map((_,i)=>i)
 // The corners of the outline stay where they are, the normals lie between their neighbours.
 const at=t=>{const i=min(line.length-2,floor(t)),q=t-i;return [line[i][0]+(line[i+1][0]-line[i][0])*q,line[i][1]+(line[i+1][1]-line[i][1])*q]}
 return sheet(b,(s,t)=>{const [r,h]=at(t),k=lobes?lobes(s,h):1;return [x+r*k*cos(s),y+h,z+r*k*sin(s)]},steps(0,2*PI,sides),rows,{hex,out:p=>[p[0]-x,0,p[2]-z]})
}
// A rounded plate or bar: s runs around the outline (superellipse of power e), rows are the places
// [x,y,z,half width,half height] along z of a loft, closed at both ends.
export function loft(b,rows,hex=0xffffff,{sides=16,e=4,axis='z'}={}){
 const first=rows[0],last=rows.at(-1),all=[[...first.slice(0,3),0,0],...rows,[...last.slice(0,3),0,0]]
 const ring=a=>{const c=cos(a),s=sin(a),k=(abs(c)**e+abs(s)**e)**(-1/e);return [c*k,s*k]}
 const at=t=>{const i=min(all.length-2,floor(t)),q=t-i;return all[i].map((v,k)=>v+(all[i+1][k]-v)*q)}
 const mid=[0,1,2].map(k=>rows.reduce((n,r)=>n+r[k],0)/rows.length)
 return sheet(b,(s,t)=>{const [x,y,z,w,h]=at(t),[c,u]=ring(s);return axis==='x'?[x,y+u*h,z+c*w]:axis==='y'?[x+c*w,y,z+u*h]:[x+c*w,y+u*h,z]},steps(0,2*PI,sides),all.map((_,i)=>i),{hex,out:p=>sub(p,mid)})
}
// ---- cloth ----------------------------------------------------------------------------------
// Lower edge of a valance: one bow for every whole number of s.
export const bow=s=>{const q=s-floor(s);return sqrt(max(0,4*q*(1-q)))}
// Hanging strip between a rail and its sewn lower edge. edge(u): place on the rail, u from 0 to n,
// one bow per unit. out: where its face looks, wave: how far the lower edge moves in the wind.
export function valance(b,edge,n,drop,out,{hex,paint,deep=.3,wave=.012,cols=6,rows=2,trim=null,thick=.004}={}){
 const turn=typeof out==='function'?s=>unit(out(s)):(o=>()=>o)(unit(out)),f=(s,t)=>{const p=edge(s),o=turn(s),w=wave*t*sin(s*2.1+.7),h=t*drop*(1-deep+deep*bow(s));return [p[0]+o[0]*w,p[1]-h,p[2]+o[2]*w]}
 sheet(b,f,steps(0,n,n*cols),steps(0,1,rows),{hex,paint:paint&&(i=>paint(floor(i/cols))),out:typeof out==='function'?p=>{const m=edge(0),k=edge(n/2);return unit([p[0]-(m[0]+k[0])/2,0,p[2]-(m[2]+k[2])/2])}:turn(0),thick})
 // The bias binding along the bows.
 if(trim!=null)tube(b,steps(0,n,n*cols).map(s=>f(s,1)),.0055,trim,{sides:5,caps:false})
 return b
}
// A shop awning. P(u,d,h) puts a point: along the front, away from the wall, up. Stripes of
// colors, a sagging cloth between wall and front rail, bows along the rail and closed cheeks.
export function awning(b,P,{w,near=.05,reach=1.5,top=2.62,drop=.5,colors=[0x2f6b4a,0xf0ead8],band=.3,n=max(2,Math.round(w/band)),center=0,hang=.24,sag=.05,cheeks=true,rail=0xb9bcba,pick=null,fine=1}={}){
 const u=s=>center-w/2+w*s/n,origin=P(0,0,0),up=sub(P(0,0,1),origin),front=sub(P(0,1,0),origin),side=sub(P(1,0,0),origin)
 const paint=i=>{const c=colors[i%colors.length];return pick&&!pick(i)?null:c}
 const low=(s,q)=>sag*sin(PI*q)*(.5+.5*sin(PI*s/n))+.006*sin(PI*q)*sin(s*PI*2)
 const f=(s,q)=>P(u(s),near+(reach-near)*q,top-drop*q-low(s,q)),k=fine?3:1
 sheet(b,f,steps(0,n,n*k),steps(0,1,fine?8:4),{paint:i=>paint(floor(i/k)),out:up,thick:.006})
 valance(b,s=>P(u(s),reach+.012,top-drop+.004),n,hang,front,{paint,trim:pick?null:colors[0],cols:fine?6:3,rows:fine?2:1})
 if(rail!=null&&(!pick||pick(0)))tube(b,[P(u(0),reach,top-drop-.016),P(u(n),reach,top-drop-.016)],.017,rail,{sides:fine?10:6})
 if(cheeks&&(!pick||pick(0)))for(const e of [-1,1]){
  const m=max(2,Math.round((reach-near)/.3)),x=center+e*w/2
  valance(b,s=>{const q=s/m;return P(x,near+(reach-near)*q,top-drop*q-.004)},m,.22,side.map(v=>v*e),{hex:colors[0],trim:pick?null:colors[0],wave:.006,cols:fine?6:3,rows:fine?2:1})
 }
 return b
}
// A parasol of eight ribs. Half size R, edge at height low, tip at height high. square: the four
// corner ribs are longer. Between two ribs the panel hangs inwards and its edge is cut hollow.
export function canopy(b,{x=0,y=0,z=0,R=1.5,low=2.65,high=2.91,square=true,hex=0x1f6b3f,trim=null,hang=.22,detail=2,yaw=0,bows=5}={}){
 const rib=k=>square&&k%2?R*Math.SQRT2:R,A=PI/4,cols=[2,4,8][detail],rows=[2,4,7][detail]
 const put=(r,a,h)=>[x+r*cos(a+yaw),y+h,z+r*sin(a+yaw)]
 // The straight line between two rib tips in polar form keeps the outline of the old one.
 const reach=s=>{const k=min(7,floor(s)),q=s-k,a=rib(k%8),c=rib((k+1)%8);return [k,q,a*c*sin(A)/(a*sin(q*A)+c*sin((1-q)*A))]}
 const g=(s,t)=>{const [,q,r]=reach(s),m=sin(PI*q),d=t*(r-.035*m*t*t);return put(d,s*A,low+(high-low)*(1-t+.16*sin(PI*t))-.062*m*sin(PI*t*.72))}
 const ss=[];for(let k=0;k<8;k++)for(let i=0;i<cols;i++)ss.push(k+i/cols);ss.push(8)
 sheet(b,g,ss,steps(.02,1,rows),{hex,thick:.005,rim:false})
 // The cap over the vent at the tip.
 if(detail){const h=high-low;sheet(b,(s,t)=>put(.3*(R/1.5)*t*(1-.05*sin(PI*(s%1))),s*A,high+.03-h*.2*t-.012*sin(PI*(s%1))*t),steps(0,8,detail>1?32:16),steps(.02,1,2),{hex,thick:.005})}
 const m=bows*8,c=detail>1?6:detail?3:1
 if(hang)valance(b,s=>g(s/bows,1),m,hang,s=>{const a=s/bows*A+yaw;return [cos(a),0,sin(a)]},{hex:trim??hex,cols:c,rows:detail>1?2:1,wave:.01})
 return {point:g,rib,A,put}
}
// ---- into the scene --------------------------------------------------------------------------
export function geometry(T,b,{color=true,uv=true}={}){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(b.t,2))
 if(color)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
 g.setIndex(b.i);g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
// Woven cloth: the relief of the scan, the colour of the vertices alone.
export function weave(city,{colors=true}={}){
 const {T,pbr}=city;let m=null
 if(pbr?.has?.('fabric_awning'))try{m=pbr.get('fabric_awning',{scale:.3513,normalScale:.22,detail:.12,metalness:0,roughness:.9});m.map=null}catch{m=null}
 m??=new T.MeshStandardMaterial({roughness:.9,metalness:0})
 m.vertexColors=colors;m.name='platno'
 return m
}
