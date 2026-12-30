// Real parts for the closest level of the street cars, made offline by
// prepare-cars.mjs from the full resolution source of each model.
//  lamps     the outer skin of a lamp turns into clear or red glass; behind it
//            lie the reflectors of the source, or bowls, bulbs and projectors
//            built to the outline of the lens
//  seals     rubber round every pane and the black ceramic edge of bonded glass
//  wheels    turned rim edge, vented disc with its bell, caliper on the hub carrier
//  cabin     dashboard, cowl, centre console, steering wheel, seats and door cards
//            for the sources that came without them
//  below     silencer, pipe, tail pipe and rear axle
// Dimensions are the usual ones of production cars (status: estimate); the
// place of each part is measured on the model it belongs to.
// Handed in by prepare-cars.mjs: importing it back would wait for itself.
let parts
const {abs,min,max,hypot,floor,round,sqrt,PI,sin,cos,atan2,acos,ceil,sign}=Math
export const KIND={PAINT:0,GLASS:1,TRIM:2,METAL:3,HEAD:4,TAIL:5,RUBBER:6,PLATE:7,CLOTH:8,GLOSS:12,DISC:13,LENS:14,RED:15}
const {PAINT,GLASS,TRIM,METAL,HEAD,TAIL,RUBBER,CLOTH,GLOSS,DISC,LENS,RED}=KIND
// A head lamp that also carries the indicator is a touch warmer: the shader reads that.
const TURN=[.78,.78,.72]
const BLACK=[.011,.012,.013],DARK=[.02,.021,.023],CHROME=[.78,.79,.8],CAST=[.3,.31,.32],BULB=[1,1,1],AMBER=[.92,.27,.012],SEAL=[.012,.012,.013]
// ---- small vector and mesh helpers -------------------------------------
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=(v,a=0,b=1)=>max(a,min(b,v))
class Bag{
 constructor(){this.tris=[]}
 // Counts what each step adds, for the note of the cook.
 mark(name,notes){const n=this.tris.length-(this.last||0);this.last=this.tris.length;notes.push(name+' '+n)}
 // Three corners with their normals. The winding follows the normals.
 tri(k,c,P,N,o=1){
  const f=cross(sub(P[1],P[0]),sub(P[2],P[0]));if(hypot(...f)<1e-10)return
  if(dot(f,add(add(N[0],N[1]),N[2]))<0){P=[P[0],P[2],P[1]];N=[N[0],N[2],N[1]]}
  const O=Array.isArray(o)?o:[o,o,o]
  this.tris.push({p:P.flat(),n:N.flat(),k,c,o:O,fine:true,seen:99,part:true})
 }
 // A surface of two parameters. Normals by difference, turned away from "from".
 sheet(k,c,f,us,vs,{out,o=1,flat=false}={}){
  const P=us.map(u=>vs.map(v=>f(u,v))),e=1e-4
  const N=us.map((u,i)=>vs.map((v,j)=>{
   const du=sub(f(min(us.at(-1),u+e),v),f(max(us[0],u-e),v)),dv=sub(f(u,min(vs.at(-1),v+e)),f(u,max(vs[0],v-e)))
   let n=unit(cross(du,dv));if(!(hypot(...n)>.5))n=unit(out(P[i][j]))
   return dot(n,out(P[i][j]))<0?n.map(q=>-q):n
  }))
  for(let i=0;i+1<us.length;i++)for(let j=0;j+1<vs.length;j++){
   const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],p=q.map(([a,b])=>P[a][b]);let n=q.map(([a,b])=>N[a][b])
   if(flat){const m=unit(n.reduce((a,b)=>add(a,b),[0,0,0]));n=[m,m,m,m]}
   const s=q.map(([a,b])=>typeof o==='function'?o(us[a],vs[b]):o),t=typeof c==='function'?c((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2):c
   this.tri(k,t,[p[0],p[1],p[2]],[n[0],n[1],n[2]],[s[0],s[1],s[2]]);this.tri(k,t,[p[0],p[2],p[3]],[n[0],n[2],n[3]],[s[0],s[2],s[3]])
  }
 }
 // A box with a rounded edge, leaning and tapering when asked.
 box(k,c,at,size,{bevel=.012,turn=0,lean=0,taper=0,o=1}={}){
  // Small things keep sharp edges, nobody sees them.
  if(min(...size)<.02||max(...size)<.06)bevel=0
  const h=size.map(v=>v/2),b=min(bevel,...h.map(v=>v*.98)),ca=cos(turn),sa=sin(turn),cl=cos(lean),sl=sin(lean)
  const put=(p,point)=>{let [x,y,z]=p;if(point&&taper){const t=1-taper*(y/size[1]+.5);x*=t}
   ;[y,z]=[y*cl-z*sl,y*sl+z*cl];[x,z]=[x*ca+z*sa,-x*sa+z*ca];return point?[x+at[0],y+at[1],z+at[2]]:[x,y,z]}
  const ring=b>.0005?[-1,-.5,0,.5,1]:[-1,1]
  for(let a=0;a<3;a++)for(const s of [-1,1]){
   const u=(a+1)%3,v=(a+2)%3
   // The face, with its bevel shared half by half with the neighbours.
   const line=n=>b>.0005?[[-h[n],-1],[-h[n]+b,0],[h[n]-b,0],[h[n],1]]:[[-h[n],0],[h[n],0]]
   const U=line(u),V=line(v),P=U.map(([p,m])=>V.map(([q,l])=>{
    const w=[0,0,0],n=[0,0,0],r=b*.29
    w[a]=s*(h[a]-(m||l?r*(m&&l?1.45:1):0));w[u]=p-(m?m*r:0)*(1);w[v]=q-(l?l*r:0)
    n[a]=s;n[u]=m*.95;n[v]=l*.95
    return [put(w,true),put(unit(n))]
   }))
   for(let i=0;i+1<U.length;i++)for(let j=0;j+1<V.length;j++){
    const q=[P[i][j],P[i+1][j],P[i+1][j+1],P[i][j+1]]
    this.tri(k,c,[q[0][0],q[1][0],q[2][0]],[q[0][1],q[1][1],q[2][1]],o);this.tri(k,c,[q[0][0],q[2][0],q[3][0]],[q[0][1],q[2][1],q[3][1]],o)
   }
  }
 }
 // A round bar along points; hollow ends show a dark inside.
 tube(k,c,path,r,{n=9,open=false,close=false,cap=true,o=1,ratio=1}={}){
  const R=path.map((_,i)=>Array.isArray(r)?r[i]:r),T=path.map((p,i)=>unit(sub(path[close?(i+1)%path.length:min(path.length-1,i+1)],path[close?(i-1+path.length)%path.length:max(0,i-1)])))
  let up=abs(T[0][1])>.9?[1,0,0]:[0,1,0]
  const F=path.map((p,i)=>{const a=unit(cross(up,T[i])),b=unit(cross(T[i],a));up=b;return [a,b]})
  const at=(i,j)=>{const w=j*2*PI/n,nn=add(F[i][0].map(v=>v*cos(w)),F[i][1],sin(w)*ratio);return [add(path[i],nn,R[i]),unit(nn)]}
  const m=close?path.length:path.length-1
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   const e=(i+1)%path.length,q=[at(i,j),at(i,j+1),at(e,j+1),at(e,j)]
   this.tri(k,c,[q[0][0],q[1][0],q[2][0]],[q[0][1],q[1][1],q[2][1]],o);this.tri(k,c,[q[0][0],q[2][0],q[3][0]],[q[0][1],q[2][1],q[3][1]],o)
  }
  if(close||!cap)return
  for(const [i,s] of [[0,-1],[path.length-1,1]]){
   const N=T[i].map(v=>v*s)
   if(open&&s>0){
    // Rolled lip, then a dark throat.
    for(let j=0;j<n;j++){
     const [a]=at(i,j),[b]=at(i,j+1),c0=mix(path[i],a,.8),d0=mix(path[i],b,.8),c1=add(c0,T[i],-R[i]*1.2),d1=add(d0,T[i],-R[i]*1.2)
     this.tri(k,c,[a,b,d0],[N,N,N],o);this.tri(k,c,[a,d0,c0],[N,N,N],o)
     const e=unit(sub(path[i],c0)),f=unit(sub(path[i],d0))
     this.tri(TRIM,BLACK,[c0,d0,d1],[e,f,f],.35);this.tri(TRIM,BLACK,[c0,d1,c1],[e,f,e],.35);this.tri(TRIM,[.003,.003,.003],[c1,d1,add(path[i],T[i],-R[i]*1.2)],[N,N,N],.3)
    }
   }else for(let j=1;j<n-1;j++)this.tri(k,c,[at(i,0)[0],at(i,j)[0],at(i,j+1)[0]],[N,N,N],o)
  }
 }
 // A turned part: rows of [along, radius] round the axis "dir" at "at".
 turn(k,c,at,dir,rows,{n=24,o=1,arc=[0,2*PI],hard=false}={}){
  const a=unit(dir),u=unit(cross(abs(a[1])>.9?[1,0,0]:[0,1,0],a)),v=cross(a,u)
  const P=(row,w)=>add(add(add(at,a,row[0]),u,row[1]*cos(w)),v,row[1]*sin(w))
  const nr=rows.map((r,i)=>{const p=rows[max(0,i-1)],q=rows[min(rows.length-1,i+1)];const d=[q[0]-p[0],q[1]-p[1]],l=hypot(...d)||1;return [-d[1]/l,d[0]/l]})
  const N=(m,w)=>unit(add(add(a.map(q=>q*m[0]),u,m[1]*cos(w)),v,m[1]*sin(w)))
  for(let i=0;i+1<rows.length;i++){
   const d=[rows[i+1][0]-rows[i][0],rows[i+1][1]-rows[i][1]],l=hypot(...d)||1,f=[-d[1]/l,d[0]/l],h=hard?[f,f]:[nr[i],nr[i+1]]
   const cc=typeof c==='function'?c(i):c,oo=typeof o==='function'?[o(i),o(i+1)]:[o,o],kk=typeof k==='function'?k(i):k
   for(let j=0;j<n;j++){
    const w0=arc[0]+(arc[1]-arc[0])*j/n,w1=arc[0]+(arc[1]-arc[0])*(j+1)/n
    const q=[P(rows[i],w0),P(rows[i],w1),P(rows[i+1],w1),P(rows[i+1],w0)],m=[N(h[0],w0),N(h[0],w1),N(h[1],w1),N(h[1],w0)]
    this.tri(kk,cc,[q[0],q[1],q[2]],[m[0],m[1],m[2]],[oo[0],oo[0],oo[1]]);this.tri(kk,cc,[q[0],q[2],q[3]],[m[0],m[2],m[3]],[oo[0],oo[1],oo[1]])
   }
  }
 }
}
// ---- outlines ----------------------------------------------------------
const mid=t=>[0,1,2].map(i=>(t.p[i]+t.p[i+3]+t.p[i+6])/3)
const face=t=>cross(sub(t.p.slice(3,6),t.p.slice(0,3)),sub(t.p.slice(6,9),t.p.slice(0,3)))
function boxOf(tris){
 const lo=[9,9,9],hi=[-9,-9,-9]
 for(const t of tris)for(let j=0;j<9;j++){lo[j%3]=min(lo[j%3],t.p[j]);hi[j%3]=max(hi[j%3],t.p[j])}
 return {lo,hi,size:sub(hi,lo)}
}
export function pieces(tris){
 const {part}=parts(tris),out=new Map()
 tris.forEach((t,i)=>{let l=out.get(part[i]);if(!l)out.set(part[i],l=[]);l.push(t)})
 return [...out.values()].map(list=>({tris:list,...boxOf(list)}))
}
// Closed rings of edges that belong to one triangle only, with the triangle.
export function rims(tris,grain=5e-4){
 const ids=new Map(),P=[],edges=new Map()
 const id=p=>{const k=p.map(v=>round(v/grain)).join();let i=ids.get(k);if(i===undefined){i=P.length;ids.set(k,i);P.push(p)}return i}
 for(const t of tris){
  const v=[0,3,6].map(j=>id(t.p.slice(j,j+3)));if(v[0]===v[1]||v[1]===v[2]||v[0]===v[2])continue
  for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3],k=min(a,b)+'_'+max(a,b),e=edges.get(k);if(e)e.n++;else edges.set(k,{a,b,n:1,t})}
 }
 const next=new Map()
 for(const e of edges.values())if(e.n===1){let l=next.get(e.a);if(!l)next.set(e.a,l=[]);l.push(e)}
 const out=[]
 for(const list of next.values())for(const start of list){
  if(start.used)continue
  const ring=[];let e=start
  while(e&&!e.used){
   e.used=true;ring.push({p:P[e.a],t:e.t})
   const open=(next.get(e.b)||[]).filter(q=>!q.used);if(!open.length){if(e.b!==start.a){ring.broken=true;ring.push({p:P[e.b],t:e.t,end:true})}break}
   // At a crossing go on as straight as possible.
   const d=unit(sub(P[e.b],P[e.a]));e=open.sort((p,q)=>dot(unit(sub(P[q.b],P[q.a])),d)-dot(unit(sub(P[p.b],P[p.a])),d))[0]
  }
  if(ring.length>2)out.push(ring)
 }
 return out
}
const length=ring=>ring.reduce((s,q,i)=>s+hypot(...sub(ring[(i+1)%ring.length].p,q.p)),0)
// Ramer, Douglas, Peucker on a closed ring, then no edge longer than "most".
function calmer(ring,least,most=.12){
 const far=(a,b,p)=>{const d=sub(b,a),l=dot(d,d)||1,t=clamp(dot(sub(p,a),d)/l);return hypot(...sub(p,add(a,d,t)))}
 let q=0,best=0;ring.forEach((r,i)=>{const d=hypot(...sub(r.p,ring[0].p));if(d>best){best=d;q=i}})
 const run=(i,j)=>{let m=-1,w=least;for(let k=i+1;k<j;k++){const d=far(ring[i].p,ring[j%ring.length].p,ring[k].p);if(d>w){w=d;m=k}}return m<0?[ring[i]]:[...run(i,m),...run(m,j)]}
 const s=[...run(0,q),...run(q,ring.length)],out=[]
 if(ring.at(-1).end&&s.at(-1)!==ring.at(-1))s.push(ring.at(-1))
 s.forEach((r,i)=>{const e=s[(i+1)%s.length],n=r.end?1:max(1,ceil(hypot(...sub(e.p,r.p))/most));for(let k=0;k<n;k++)out.push({p:mix(r.p,e.p,k/n),t:r.t,end:r.end})})
 return out
}
// ---- triangles in the plane --------------------------------------------
function delaunay(pts){
 const n=pts.length,big=10,P=[...pts,[-big,-big],[big,-big],[0,big]]
 const make=(a,b,c)=>{
  const [ax,ay]=P[a],[bx,by]=P[b],[cx,cy]=P[c],d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));if(abs(d)<1e-14)return {v:[a,b,c],x:0,y:0,r:Infinity}
  const x=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d,y=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d
  return {v:[a,b,c],x,y,r:(ax-x)**2+(ay-y)**2}
 }
 let list=[make(n,n+1,n+2)]
 for(let i=0;i<n;i++){
  const [x,y]=P[i],edge=new Map(),keep=[]
  for(const t of list){
   if((t.x-x)**2+(t.y-y)**2<t.r-1e-12){for(let j=0;j<3;j++){const a=t.v[j],b=t.v[(j+1)%3],k=min(a,b)+'_'+max(a,b);edge.set(k,edge.has(k)?null:[a,b])}}
   else keep.push(t)
  }
  for(const e of edge.values())if(e)keep.push(make(e[0],e[1],i))
  list=keep
 }
 return list.map(t=>t.v).filter(v=>v.every(i=>i<n))
}
const inside=(p,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[d,e]=ring[j];if(b>p[1]!==e>p[1]&&p[0]<(d-a)*(p[1]-b)/(e-b)+a)c=!c}return c}
const edgeGap=(p,ring)=>{let m=9;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[j],b=ring[i],d=[b[0]-a[0],b[1]-a[1]],l=d[0]**2+d[1]**2||1,t=clamp(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/l);m=min(m,hypot(p[0]-a[0]-t*d[0],p[1]-a[1]-t*d[1]))}return m}

// ---- lamps -------------------------------------------------------------
// head and tail of each model. "own": the source has reflectors behind its
// opaque lens. "make": built here. "open": the source has no lens in front, a
// clear one is laid over it. u runs from the middle of the car outwards, v
// upwards, both 0..1 over the lens; radii in metres.
//  bowls  [u, v, radius, kind]: 'bulb' reflector with a shaded bulb, 'eye' projector, 'turn' amber bulb
//  bands  [v0, v1, u0, u1, colour] of the lens; walls [v] and posts [u] divide the inside
// Red with a trace more green marks a rear lamp without amber glass: its outer
// end blinks (fleet.js).
let red=[.42,.006,.008]
const amber=[.75,.2,.008],white=[.62,.64,.66]
const LAMPS={
 golf2:{head:{make:1,depth:.075},tail:{make:1,walls:[.5],posts:[.5]}},
 golf4:{head:{},tail:{make:1,walls:[.38]}},
 passat:{head:{make:1,depth:.07,bowls:[[.3,.52,.044,'eye'],[.66,.55,.037,'eye']],turn:.88},tail:{own:1}},
 tiguan:{head:{},tail:{own:1}},merc:{head:{},tail:{own:1}},astra:{head:{own:1},tail:{own:1}},
 van:{head:{},tail:{}},truck:{head:{make:1,depth:.07},tail:{make:1,posts:[.33,.66],bands:[[0,1,0,.33,white],[0,1,.66,1,amber]]}},
 bus:{head:{make:1,depth:.07},tail:{make:1}},a3:{head:{},tail:{own:1}},bmw4:{head:{own:1},tail:{own:1}},
 e34:{head:{make:1,depth:.075},tail:{make:1,walls:[.5],posts:[.34,.67]}},
 e46:{head:{},tail:{own:1}},q7:{head:{},tail:{own:1}},duster:{head:{},tail:{own:1}},tucson:{head:{},tail:{own:1}},
 superb:{head:{},tail:{make:1,walls:[.27,.42,.6,.78]}},
 felicia:{head:{make:1,depth:.075,bowls:[[.32,.5,.066,'bulb']],turn:.8},tail:{make:1,walls:[.3,.62],bands:[[.62,1,0,1,amber],[0,.3,0,.42,white]],posts:[.42]}},
 zastava:{head:{make:1,depth:.08},tail:{make:1}},
 punto:{head:{},tail:{make:1,walls:[.2,.4,.7],bands:[[0,.2,0,1,white],[.2,.4,0,1,amber]]}},
 fiat126:{head:{make:1,depth:.075,bowls:[[.5,.52,.088,'bulb']]},tail:{make:1,walls:[.27,.62],bands:[[.62,1,0,1,amber],[0,.27,0,1,white]]}},
 jetta:{head:{make:1,depth:.08},tail:{make:1,walls:[.48],posts:[.5],bands:[[.48,1,.5,1,amber],[.48,1,0,.5,white]]}},
 scania:{head:{own:1},tail:{}}
}
export const lampPlan=name=>LAMPS[name]||{head:{},tail:{}}
// The lens as a height over a plane across its mean direction.
function plane(tris,front){
 let n=[0,0,0];for(const t of tris){const f=face(t),s=f[2]*front>0?1:-1;n=add(n,f,s)}
 n=unit([n[0],n[1]*.6,n[2]])
 const u=unit(cross([0,1,0],n)),v=cross(n,u),to=p=>[dot(p,u),dot(p,v)],flat=tris.map(t=>[0,3,6].map(j=>{const p=t.p.slice(j,j+3);return [...to(p),dot(p,n)]}))
 // Height of the outermost skin above a place, null beside the lens.
 const height=([x,y])=>{let best=null;for(const [a,b,c] of flat){
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(abs(d)<1e-12)continue
  const i=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,j=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,k=1-i-j
  if(i<-1e-3||j<-1e-3||k<-1e-3)continue
  const h=i*a[2]+j*b[2]+k*c[2];if(best===null||h>best)best=h
 }return best}
 return {n,u,v,to,height,back:([x,y],h)=>add(add(u.map(q=>q*x),v,y),n,h)}
}
function outline(piece,pl){
 const ring=rims(piece.tris).sort((a,b)=>length(b)-length(a))[0];if(!ring)return null
 const out=calmer(ring,.0014,.024).map(q=>pl.to(q.p))
 return out.length>5?out:null
}
const area2=ring=>abs(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2)
// One lamp: a moulded reflector under the lens, down to the depth of its bowls.
function reflector(bag,piece,front,spec,rear){
 const pl=plane(piece.tris,front),ring=outline(piece,pl);if(!ring)return false
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),x0=min(...xs),x1=max(...xs),y0=min(...ys),y1=max(...ys),W=x1-x0,H=y1-y0
 const out=sign(dot(pl.u,[sign(piece.lo[0]+piece.hi[0]),0,0]))||1,at=(u,v)=>[out>0?x0+u*W:x1-u*W,y0+v*H]
 const round_=area2(ring)/(W*H)<.82&&W/H>.86&&W/H<1.16,D=spec.depth||(rear?.045:.07)
 let bowls=(spec.bowls||[]).map(([u,v,r,k])=>({c:at(u,v),r:min(r,H*.62),k}))
 if(!bowls.length&&!rear){
  if(round_)bowls=[{c:[(x0+x1)/2,(y0+y1)/2],r:W*.5,k:'bulb',whole:true}]
  else{const n=max(1,min(3,round(W/H/1.15)));bowls=Array.from({length:n},(_,i)=>({c:at((i+.5)/n,.5),r:min(H*.6,W/n*.55),k:'bulb'}))}
 }
 const walls=(spec.walls||[]).map(v=>y0+v*H),posts=(spec.posts||[]).map(u=>at(u,0)[0])
 if(rear&&!bowls.length){
  // One small reflector with a bulb in each chamber of a rear lamp.
  const X=[x0,...[...posts].sort((a,b)=>a-b),x1],Y=[y0,...walls,y1]
  for(let i=0;i+1<X.length;i++)for(let j=0;j+1<Y.length;j++){
   const w=X[i+1]-X[i],h=Y[j+1]-Y[j],c=[(X[i]+X[i+1])/2,(Y[j]+Y[j+1])/2];if(min(w,h)<.025||!inside(c,ring))continue
   const n=max(1,min(3,round(w/h/1.3)))
   for(let q=0;q<n;q++){const p=[X[i]+w*(q+.5)/n,c[1]];if(inside(p,ring))bowls.push({c:p,r:min(w/n,h)*.47,k:'rear'})}
  }
 }
 // Depth below the lens. It falls in the first millimetres behind the edge.
 const base=round_||rear?.62:.45
 const depth=p=>{
  const e=edgeGap(p,ring);let d=D*base
  for(const b of bowls){const r=hypot(p[0]-b.c[0],p[1]-b.c[1])/b.r;if(r<1)d=max(d,D*(base*(b.whole?.12:1)+(1-base*(b.whole?.12:1))*(1-r*r)))}
  if(round_&&bowls[0]?.whole){const r=hypot(p[0]-bowls[0].c[0],p[1]-bowls[0].c[1])/bowls[0].r;d=D*max(.1,1-r*r*.9)}
  for(const y of walls)d=min(d,.004+max(0,abs(p[1]-y)-.0016)*9)
  for(const x of posts)d=min(d,.004+max(0,abs(p[0]-x)-.0016)*9)
  return max(.0022,min(d,.0022+e*8))
 }
 // Places: outline, a second ring inside it, the circles of the bowls, walls, a loose grid.
 const pts=ring.map(p=>[...p]),seen=[...pts],add2=(p,gap)=>{for(const q of seen)if((q[0]-p[0])**2+(q[1]-p[1])**2<gap*gap)return;seen.push(p);pts.push(p)}
 const put=(p,gap=.004,edge=.003)=>{if(inside(p,ring)&&edgeGap(p,ring)>edge)add2(p,gap)}
 for(const b of bowls){
  const n=max(10,min(28,round(b.r*2*PI/.015)))
  put(b.c);for(const [r,m] of [[1.03,1],[.985,1],[.82,1],[.58,.7],[.3,.5]])for(let i=0;i<round(n*m);i++){const w=(i+(m<1?.5:0))*2*PI/round(n*m);put([b.c[0]+b.r*r*cos(w),b.c[1]+b.r*r*sin(w)],.0035)}
 }
 for(const y of walls)for(const s of [-.006,0,.006])for(let x=x0;x<x1;x+=.022)put([x,y+s],.003)
 for(const x of posts)for(const s of [-.006,0,.006])for(let y=y0;y<y1;y+=.022)put([x+s,y],.003)
 const cen=[(x0+x1)/2,(y0+y1)/2]
 ring.forEach((p,i)=>{const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length],l=hypot(b[0]-a[0],b[1]-a[1])||1;let nn=[(a[1]-b[1])/l,(b[0]-a[0])/l];const q=[p[0]+nn[0]*.007,p[1]+nn[1]*.007];if(!inside(q,ring))nn=nn.map(v=>-v);put([p[0]+nn[0]*.007,p[1]+nn[1]*.007],.005,.004)})
 for(let x=x0+.012;x<x1;x+=.028)for(let y=y0+.012;y<y1;y+=.028)put([x,y],.013,.006)
 const skin=p=>{const h=pl.height(p);return h??pl.height(mix(p,cen,.02))??pl.height(mix(p,cen,.06))}
 const H0=pts.map(skin),ok=H0.map(h=>h!==null)
 // The lens may bend round the corner, but the reflector faces the road.
 const S=pts.map((p,i)=>ok[i]?pl.back(p,H0[i]-depth(p)):null)
 const slope=p=>{const e=.0012,dx=(depth([p[0]+e,p[1]])-depth([p[0]-e,p[1]]))/(2*e),dy=(depth([p[0],p[1]+e])-depth([p[0],p[1]-e]))/(2*e);return unit(add(add(pl.n,pl.u,dx),pl.v,dy))}
 const N=pts.map(slope),K=rear?TAIL:HEAD
 const bandAt=p=>{let c=red;for(const [v0,v1,u0,u1,col] of spec.bands||[]){const v=(p[1]-y0)/H,u=out>0?(p[0]-x0)/W:(x1-p[0])/W;if(v>=v0&&v<=v1&&u>=u0&&u<=u1)c=col}return c}
 for(const v of delaunay(pts)){
  if(!v.every(i=>ok[i]))continue
  const c=[0,1].map(a=>(pts[v[0]][a]+pts[v[1]][a]+pts[v[2]][a])/3);if(!inside(c,ring))continue
  let dark=spec.dark&&!bowls.some(b=>hypot(c[0]-b.c[0],c[1]-b.c[1])<b.r)
  const o=v.map(i=>clamp(1-(depth(pts[i])/D)*.45,.4,1)),turn=!rear&&spec.turn&&(out>0?(c[0]-x0)/W:(x1-c[0])/W)>spec.turn
  // Bright steps of the walls get the normal of their own face.
  const f=unit(face({p:v.flatMap(i=>S[i])})),nn=v.map(i=>N[i]),steep=nn.some(q=>abs(dot(q,f))<.6)
  const g=dot(f,pl.n)<0?f.map(q=>-q):f
  bag.tri(dark?TRIM:K,dark?DARK:rear?bandAt(c).map(q=>min(.98,q*1.15)):turn?AMBER.map(q=>q*.8):spec.blink?TURN:CHROME,v.map(i=>S[i]),steep?[g,g,g]:nn,o)
 }
 for(const b of bowls){
  const h=skin(b.c);if(h===null)continue
  const bottom=pl.back(b.c,h-depth(b.c)),n=pl.n
  if(b.k==='eye'){
   // Projector: chromed shroud, clear ball lens in front of a dark throat.
   const r=b.r*.86,f=add(bottom,n,D*.34)
   bag.turn(METAL,CHROME,bottom,n,[[D*.1,r*1.02],[D*.5,r*1.04],[D*.56,r*.98],[D*.5,r*.9],[D*.3,r*.86]],{n:24,o:i=>[.5,.9,1,.8,.4][i]??.6})
   bag.turn(HEAD,i=>i>2?BULB:[.86,.9,.95],f,n,[[0,r*.86],[D*.12,r*.78],[D*.24,r*.56],[D*.31,r*.28],[D*.33,.0004]],{n:20})
  }else if(b.k==='rear'){
   const c=bandAt(b.c),z=.012
   bag.turn(TAIL,c===red?[1,.12,.08]:c===amber?[1,.5,.1]:BULB,add(bottom,n,.002),n,[[0,.0045],[z,.0085],[z*1.7,.0065],[z*2,.0004]],{n:9})
  }else{
   // Bulb in its socket with a chromed cap that hides the filament.
   const L=D*.34
   bag.turn(METAL,CAST,bottom,n,[[0,.013],[.006,.0125],[.008,.008]],{n:12,o:.7})
   bag.turn(HEAD,BULB,add(bottom,n,.007),n,[[0,.0075],[L*.5,.0085],[L*.8,.0085]],{n:12})
   bag.turn(METAL,CHROME,add(bottom,n,.007),n,[[L*.72,.0125],[L*.98,.0125],[L*1.1,.0085],[L*1.13,.0004]],{n:14})
  }
 }
 return true
}
// Colour bands of a rear lens are cut along their borders.
function cut(tris,f){
 const out=[[],[]]
 for(const t of tris){
  const d=[0,3,6].map(j=>f(t.p.slice(j,j+3))),s=d.map(v=>v>=0)
  if(s[0]===s[1]&&s[1]===s[2]){out[s[0]?1:0].push(t);continue}
  const poly=[[],[]],V=j=>({p:t.p.slice(3*j,3*j+3),n:t.n.slice(3*j,3*j+3),o:t.o[j]})
  for(let j=0;j<3;j++){
   const a=V(j),b=V((j+1)%3),e=d[j],g=d[(j+1)%3];poly[e>=0?1:0].push(a)
   if(e>=0!==g>=0){const w=e/(e-g),c={p:mix(a.p,b.p,w),n:mix(a.n,b.n,w),o:a.o+(b.o-a.o)*w};poly[0].push(c);poly[1].push(c)}
  }
  poly.forEach((q,i)=>{for(let j=1;j+1<q.length;j++){const v=[q[0],q[j],q[j+1]];out[i].push({...t,p:v.flatMap(e=>e.p),n:v.flatMap(e=>e.n),o:v.map(e=>e.o),f:null})}})
 }
 return out
}
function banded(piece,front,spec){
 const pl=plane(piece.tris,front),P=piece.tris.flatMap(t=>[0,3,6].map(j=>pl.to(t.p.slice(j,j+3)))),xs=P.map(p=>p[0]),ys=P.map(p=>p[1])
 const x0=xs.reduce((a,b)=>min(a,b)),x1=xs.reduce((a,b)=>max(a,b)),y0=ys.reduce((a,b)=>min(a,b)),y1=ys.reduce((a,b)=>max(a,b)),out=dot(pl.u,[sign(piece.lo[0]+piece.hi[0]),0,0])>0
 const u=p=>{const q=pl.to(p)[0];return out?(q-x0)/(x1-x0):(x1-q)/(x1-x0)},v=p=>(pl.to(p)[1]-y0)/(y1-y0)
 let rest=piece.tris;const done=[]
 for(const [v0,v1,u0,u1,c] of spec.bands||[]){
  let [a,m]=cut(rest,p=>v(p)-v0),b,e,g;[m,b]=cut(m,p=>v(p)-v1);[e,m]=cut(m,p=>u(p)-u0);[m,g]=cut(m,p=>u(p)-u1)
  for(const t of m)done.push({...t,band:c});rest=[...a,...b,...e,...g]
 }
 return [...rest,...done]
}
function lamps(name,full,bag,drop,notes){
 const plan=lampPlan(name),orange=full.some(t=>t.amber&&mid(t)[2]>1.1)||(plan.tail.bands||[]).some(b=>b[4]===amber)
 red=orange?[.42,.006,.008]:[.42,.0088,.0038]
 const blink=full.some(t=>t.amber&&mid(t)[2]<-1.1)||plan.head.turn
 // Amber lenses in front and behind are lamps of their own.
 for(const q of pieces(full.filter(t=>t.amber&&abs(mid(t)[2])>1.1&&abs(mid(t)[0])>.25))){
  const front=q.hi[2]<0?-1:1,look=plane(q.tris,front),flat=abs(look.n[2])
  if(flat<.5||q.size[0]*q.size[1]<1.2e-3)continue
  for(const t of q.tris)drop.add(t)
  q.lens=q.tris.map(t=>({...t,k:RED,c:amber,part:true}));bag.lenses.push({tris:q.lens,kind:RED})
  reflector(bag,q,front,{depth:.034,bands:[[0,1,0,1,amber]]},true)
 }
 // The reflectors of the source are chrome, its round eyes are the light.
 for(const q of pieces(full.filter(t=>t.k===HEAD))){
  const eye=q.size[0]>.03&&q.size[0]<.105&&abs(q.size[0]/q.size[1]-1)<.3
  for(const t of q.tris)t.c=eye?BULB:blink?CHROME:TURN
 }
 for(const t of full)if(t.k===TAIL)t.c=red.map(v=>v*1.2)
 for(const t of full)if(t.white&&mid(t)[2]>0){t.k=TAIL;t.c=white}
 for(const [kind,front,glass,spec] of [[HEAD,-1,LENS,plan.head],[TAIL,1,RED,plan.tail]]){
  const mine=full.filter(t=>t.k===kind&&mid(t)[2]*front>0);if(!mine.length)continue
  if(!spec.own&&!spec.make)continue
  const list=pieces(mine).filter(q=>q.size[0]*q.size[1]>6e-4||q.size[1]*q.size[2]>2e-3)
  for(const side of [-1,1]){
   const near=list.filter(q=>(q.lo[0]+q.hi[0])*side>.04)
   // From outside a lens is seen before anything else of its lamp.
   for(const q of near){
    const others=near.filter(o=>o!==q&&o.lo[0]<q.hi[0]&&o.hi[0]>q.lo[0]&&o.lo[1]<q.hi[1]&&o.hi[1]>q.lo[1])
    const pl=plane(q.tris,front);let hit=0,first=0,over=0
    for(const o of [q])for(let i=0;i<9;i++)for(let j=0;j<9;j++){
     const p=add(o.lo,[o.size[0]*(i+.5)/9,o.size[1]*(j+.5)/9,o.size[2]/2]),a=pl.to(p),h=pl.height(a);if(h===null)continue
     hit++;let top=true;for(const e of others){e.pl??=null;const k=heightIn(e,pl,a);if(k!==null){over++;if(k>h+.0015)top=false}}
     if(top)first++
    }
    q.first=hit?first/hit:0;q.cover=q.size[0]*q.size[1];q.behind=hit?over/hit:0
   }
   const largest=max(...near.map(q=>q.cover),0)
   const lenses=near.filter(q=>q.first>.7&&(q.cover>largest*.2||q.cover>.006))
   for(const q of near){
    if(lenses.includes(q)){
     const src=kind===TAIL?banded(q,front,spec):q.tris
     for(const t of q.tris)drop.add(t)
     q.lens=src.map(t=>({...t,k:glass,c:kind===HEAD?[.9,.95,1]:t.band||(t.white?white:red),part:true}))
     bag.lenses.push({tris:q.lens,kind:glass})
     if(spec.make)q.made=reflector(bag,q,front,{...spec,blink:!blink},kind===TAIL)
    }else if(spec.make)for(const t of q.tris)drop.add(t)
   }
   notes.push(`${kind===HEAD?'head':'tail'}${side<0?'L':'R'} ${lenses.length} lens of ${near.length}${spec.make?' made '+lenses.filter(q=>q.made).length:''}`)
  }
 }
}
function heightIn(piece,pl,a){
 const key=pl.n.map(v=>v.toFixed(3)).join();piece.maps??=new Map()
 let m=piece.maps.get(key);if(!m)piece.maps.set(key,m=plane2(piece.tris,pl))
 return m(a)
}
function plane2(tris,pl){
 const flat=tris.map(t=>[0,3,6].map(j=>{const p=t.p.slice(j,j+3);return [...pl.to(p),dot(p,pl.n)]})),cell=.012,grid=new Map()
 for(const f of flat){
  const i0=floor(min(f[0][0],f[1][0],f[2][0])/cell),i1=floor(max(f[0][0],f[1][0],f[2][0])/cell),j0=floor(min(f[0][1],f[1][1],f[2][1])/cell),j1=floor(max(f[0][1],f[1][1],f[2][1])/cell)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i+','+j;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(f)}
 }
 return ([x,y])=>{let best=null;for(const [a,b,c] of grid.get(floor(x/cell)+','+floor(y/cell))||[]){
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(abs(d)<1e-12)continue
  const i=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,j=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,k=1-i-j
  if(i<0||j<0||k<0)continue
  const h=i*a[2]+j*b[2]+k*c[2];if(best===null||h>best)best=h
 }return best}
}
// ---- window seals ------------------------------------------------------
function seals(name,full,bag,notes){
 let rings=0,run=0
 for(const q of pieces(full.filter(t=>t.k===GLASS))){
  if(max(...q.size)<.22||q.hi[1]<.75)continue
  const ends=abs(q.lo[2]+q.hi[2])/2>.5&&q.size[0]>.8,roof=q.size[1]<.12&&q.size[2]>.3&&q.size[0]>.3
  for(const raw of rims(q.tris)){
   if(length(raw)<(raw.broken?.16:.55))continue
   const ring=calmer(raw,.0028,.16),n=ring.length;if(n<4)continue
   rings++;run+=length(raw)
   const width=roof?.012:ends?.011:.012,band=ends?(name==='zastava'||name==='golf2'||name==='jetta'||name==='fiat126'||name==='e34'?0:.03):0
   const row=ring.map((r,i)=>{
    const a=ring[ring[(i+n-1)%n].end?i:(i+n-1)%n].p,b=ring[r.end?i:(i+1)%n].p,t=unit(sub(b,a))
    let m=unit(face(r.t));if(dot(m,[r.p[0]*(ends?0:1),.35,ends?r.p[2]:0])<0)m=m.map(v=>-v)
    let s=unit(cross(m,t));const c=mid(r.t);if(dot(s,sub(c,r.p))<0)s=s.map(v=>-v)
    const at=(k,h)=>add(add(r.p,s,k),m,h)
    return {m,s,p:[at(-.002,.0008),at(width*.3,.0042),at(width*.72,.0036),at(width,.0006),at(width+band,.0005)]}
   })
   for(let i=0;i<n;i++){
    const a=row[i],b=row[(i+1)%n];if(ring[i].end||dot(a.s,b.s)<-.2)continue
    const N=(r,k)=>unit(add(r.m,r.s,k))
    for(const [j,k0,k1] of [[0,-1.2,-.2],[1,-.2,.3],[2,.3,1.3]]){
     const P=[a.p[j],b.p[j],b.p[j+1],a.p[j+1]],M=[N(a,k0),N(b,k0),N(b,k1),N(a,k1)]
     bag.tri(RUBBER,SEAL,[P[0],P[1],P[2]],[M[0],M[1],M[2]],.85);bag.tri(RUBBER,SEAL,[P[0],P[2],P[3]],[M[0],M[2],M[3]],.85)
    }
    if(band){const P=[a.p[3],b.p[3],b.p[4],a.p[4]];bag.tri(GLOSS,BLACK,[P[0],P[1],P[2]],[a.m,b.m,b.m],.9);bag.tri(GLOSS,BLACK,[P[0],P[2],P[3]],[a.m,b.m,a.m],.9)}
   }
  }
 }
 notes.push('seals '+rings+' rings '+run.toFixed(1)+' m')
}
// ---- wheels, brakes ----------------------------------------------------
// A turned tyre for the wheel of 0.31 m. The colour of its corners is a place,
// not a colour: across the tread, up the side wall, and blue as the sign for
// the shader, which cuts the grooves and raises the ribs of the side wall.
export function tyre(rubber,rim){
 let r0=.31,x0=9,x1=-9;const edge=[]
 for(const t of rubber)for(let j=0;j<9;j+=3){const r=hypot(t.p[j+1],t.p[j+2]);r0=min(r0,r);if(r>.24){x0=min(x0,t.p[j]);x1=max(x1,t.p[j])}}
 for(const t of rim)if(max(t.p[0],t.p[3],t.p[6])>0)for(let j=0;j<9;j+=3)edge.push(hypot(t.p[j+1],t.p[j+2]))
 edge.sort((a,b)=>a-b);r0=clamp(max(r0,(edge[floor(edge.length*.985)]||.2)-.006),.165,.27)
 if(!(x1>x0+.06)){x0=-.095;x1=.095}
 const bag=new Bag,c=(x0+x1)/2,h=(x1-x0)/2,d=.31-r0,n=44
 // Bead, bulging side wall, shoulder, tread; [radius, share of the half width].
 const half=[[r0,.78],[r0+d*.14,.93],[r0+d*.46,1],[r0+d*.8,.965],[.31-d*.05,.875],[.3085,.8],[.31,.6]],line=[...half.map(([r,x])=>[r,x]),...half.map(([r,x])=>[r,-x]).reverse()]
 const at=(i,w)=>[c+line[i][1]*h,line[i][0]*cos(w),line[i][0]*sin(w)]
 const nn=line.map((q,i)=>{const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],t=[b[0]-a[0],(b[1]-a[1])*h],l=hypot(...t)||1;return [t[0]/l,-t[1]/l]})
 const uv=a=>[line[a][1]*.5+.5,clamp((line[a][0]-r0)/d),1]
 for(let i=0;i+1<line.length;i++)for(let j=0;j<n;j++){
  const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([a,b])=>{const w=b*2*PI/n;return {p:at(a,w),n:[nn[a][0],nn[a][1]*cos(w),nn[a][1]*sin(w)],uv:uv(a)}})
  for(const e of [[0,1,2],[0,2,3]]){
   let v=e.map(a=>q[a]);const f=cross(sub(v[1].p,v[0].p),sub(v[2].p,v[0].p));if(dot(f,v[0].n)<0)v=[v[0],v[2],v[1]]
   bag.tris.push({p:v.flatMap(a=>a.p),n:v.flatMap(a=>a.n),uv3:v.flatMap(a=>a.uv),k:RUBBER,c:SEAL,o:[.92,.92,.92],fine:true,seen:99,part:true})
  }
 }
 return bag.tris
}
// Discs behind open spokes for the sources without any, and a caliper that
// does not turn. ratio: disc over tyre radius.
const BRAKES={passat:.44,bmw4:.5,a3:.47,felicia:.4,jetta:.41,duster:.42,q7:.49,superb:.45,golf4:.45,van:.42,punto:.4}
const CALIPER={passat:CAST,bmw4:[.05,.11,.32],a3:CAST,felicia:CAST,jetta:CAST,duster:CAST,q7:DARK,superb:CAST,van:CAST,punto:CAST}
function brakes(name,wheel,hubs,bag,notes){
 // The wheel comes in the measure of the shared one: 0.31 m, face to +x.
 let r0=.31,x1=-9,xr=-9
 for(const t of wheel)for(let j=0;j<9;j+=3){const r=hypot(t.p[j+1],t.p[j+2]);if(t.k===RUBBER){if(r>.2){r0=min(r0,r);x1=max(x1,t.p[j])}}}
 r0=clamp(r0,.17,.27)
 let tone=[.55,.56,.57],kind=METAL,best=0
 for(const t of wheel)if(t.k!==RUBBER)for(let j=0;j<9;j+=3){const r=hypot(t.p[j+1],t.p[j+2]);if(r>r0*.86&&r<r0*1.04&&t.p[j]>xr){xr=t.p[j]}}
 for(const t of wheel)if(t.k!==RUBBER&&max(t.p[0],t.p[3],t.p[6])>xr-.02){const m=mid(t),r=hypot(m[1],m[2]),a=hypot(...face(t));if(r>r0*.7&&a>best){best=a;tone=t.c;kind=t.k}}
 const spin=new Bag,still=new Bag
 xr=clamp(xr,x1-.03,x1+.004)
 // Rolled edge of the rim, round where the simplified wheel has corners.
 spin.turn(kind,tone,[0,0,0],[1,0,0],[[xr-.014,r0*.955],[xr+.0005,r0*.97],[xr+.001,r0*1.005],[xr-.006,r0*1.025]],{n:40,o:i=>[.6,1,1,.8][i]})
 const k=BRAKES[name]
 if(k){
  const R=.31*k,x=min(.012,xr-.06)
  spin.turn(i=>i<2?TRIM:DISC,i=>i<2?CAST.map(v=>v*.8):[.42,.42,.43],[0,0,0],[1,0,0],[[x+.03,.02],[x+.03,R*.5],[x,R*.55],[x,R],[x-.022,R]],{n:32,hard:true,o:.8})
  const c=CALIPER[name]
  if(c){
   // A cast bridge over the disc, 56 degrees long, with two bolts.
   const S=(w,h)=>[h,R*(w>0?1.13:.66),0]
   const rows=[[x+.03,R*.64],[x+.042,R*.72],[x+.043,R*1.0],[x+.03,R*1.13],[x-.045,R*1.13]]
   still.turn(TRIM,c,[0,0,0],[1,0,0],rows,{n:9,arc:[2.35,3.3],o:.85})
   for(const w of [2.35,3.3]){const q=rows.map(([a,r])=>[a,r]),dir=[0,cos(w),sin(w)];const P=q.map(([a,r])=>[a,...rot(r,w)]),e=w<3?[0,...rot(1,w-PI/2)]:[0,...rot(1,w+PI/2)]
    const inner=[x-.045,...rot(R*.64,w)];for(let i=0;i+1<P.length;i++)still.tri(TRIM,c,[inner,P[i],P[i+1]],[e,e,e],.7)}
   for(const w of [2.55,3.1])still.turn(METAL,CAST,[x+.04,...rot(R*.86,w)],[1,0,0],[[0,.0085],[.007,.008],[.008,.0004]],{n:6,hard:true})
  }
 }
 const put=(list,q,turns)=>{
  const s=q[0]<0?-1:1,z=abs(q[1])/.31
  for(const t of list){
   // The caliper sits behind the axle in front and before it at the rear.
   const flip=!turns&&q[2]>0?-1:1,p=[],n=[]
   for(let j=0;j<9;j+=3){p.push(q[0]+s*t.p[j]*z,q[1]+t.p[j+1]*z,q[2]+t.p[j+2]*z*flip);n.push(s*t.n[j],t.n[j+1],t.n[j+2]*flip)}
   const w=s*flip<0,e=w?{p:[...p.slice(0,3),...p.slice(6,9),...p.slice(3,6)],n:[...n.slice(0,3),...n.slice(6,9),...n.slice(3,6)],o:[t.o[0],t.o[2],t.o[1]]}:{p,n,o:t.o}
   bag.tris.push({...t,...e,...(turns?{hub:q.map(v=>round(v*1000))}:{})})
  }
 }
 for(const q of hubs){put(spin.tris,q,true);put(still.tris,q,false)}
 notes.push('rim '+r0.toFixed(3)+(k?' disc '+(k*2*abs(hubs[0][1])).toFixed(2)+' m':''))
}
// turn() starts its angle at the axis u of its frame; for +x that is -z, v is y.
const rot=(r,w)=>{const u=unit(cross([0,1,0],[1,0,0])),v=cross([1,0,0],u);return [u[1]*r*cos(w)+v[1]*r*sin(w),u[2]*r*cos(w)+v[2]*r*sin(w)]}

// ---- cabin -------------------------------------------------------------
// dash: z of its front face towards the driver, y of its top; width inside at
// the elbow; seats when the source has none. Measured on the models.
const CABIN={
 golf2:{z:-.42,y:.93,w:.64,style:'old',clear:1,seats:1},golf4:{deep:.6,z:-.4,y:.94,w:.66,style:'round',seats:0,clear:0},superb:{deep:.6,z:-.52,y:.95,w:.68,style:'round',clear:0},
 jetta:{z:-.42,y:.93,w:.64,style:'old',seats:1},bmw4:{deep:.66,z:-.42,y:.92,w:.7,style:'new',clear:1,seats:1},a3:{deep:.62,z:-.4,y:.94,w:.68,style:'new',clear:1,seats:1},
 zastava:{z:-.36,y:.94,w:.6,style:'plain',clear:1,seats:1}
}
export const cabinPlan=name=>CABIN[name]
function wheelOf(bag,at,style){
 // Column rises towards the driver, the rim lies across it.
 const tilt=.42,ax=[0,sin(tilt),cos(tilt)],u=[1,0,0],v=cross(ax,u),R=style==='plain'?.195:.184,P=(r,w,h=0)=>add(add(add(at,u,r*cos(w)),v,r*sin(w)),ax,h)
 bag.tube(style==='plain'?GLOSS:TRIM,DARK,Array.from({length:28},(_,i)=>P(R,i*PI/14)),style==='plain'?.0095:.0145,{n:7,close:true})
 const arms=style==='plain'?[PI*1.03,-PI*.03]:style==='old'?[PI*.97,PI*.03,-PI*.3,-PI*.7]:[PI,0,-PI/2]
 for(const w of arms){
  const wide=style==='plain'?.012:.026,s=[-sin(w),cos(w)],Q=(r,k,h)=>add(P(r,w,h),add(u.map(q=>q*s[0]),v,s[1]),k)
  bag.sheet(TRIM,DARK,(a,b)=>Q(.03+a*(R-.034),(b-.5)*wide*2*(1.25-.5*a),-.016+a*.016+.006*(1-(2*b-1)**2)),[0,.35,.7,1],[0,.25,.5,.75,1],{out:()=>ax})
 }
 // Padded hub with the badge, then the cowl of the column.
 bag.turn(TRIM,DARK,at,ax,[[-.05,.045],[-.022,.066],[-.004,.062],[.004,.048],[.006,.0004]],{n:20,o:.9})
 bag.turn(METAL,CHROME,add(at,ax,.0055),ax,[[0,.017],[.002,.0155],[.0025,.0004]],{n:16})
 bag.tube(TRIM,BLACK,[add(at,ax,-.03),add(at,ax,-.24)],[.042,.055],{n:10,o:.6})
 for(const s of [-1,1])bag.tube(TRIM,BLACK,[add(add(at,ax,-.05),u,s*.04),add(add(at,ax,-.045),u,s*.15)],[.007,.0085],{n:6})
}
function cabin(name,full,bag,drop,notes){
 const c=CABIN[name];if(!c)return
 const {z,y,w,style}=c
 // The bare box and hoop of the first cook leave the car.
 if(c.clear)for(const t of full)if(t.k===TRIM||t.k===CLOTH){
  const m=mid(t);if(abs(m[0])<w+.08&&m[1]>.3&&m[1]<y+.34&&m[2]>z-.5&&m[2]<z+.36&&t.cabin!==false&&inCabin(m,full,name))drop.add(t)
 }
 const X=w,driver=-w*.52,D=v=>v
 // The top: a soft rounded shelf that runs to the windscreen.
 const lean=style==='plain'?.03:.07,deep=c.deep||.42
 const prof=style==='plain'?[[-deep,-.02],[-.05,0],[-.008,-.006],[0,-.02],[.004,-.1],[-.004,-.13],[-.05,-.15]]:[[-deep,-.05],[-.2,.0],[-.09,.002],[-.03,-.012],[-.004,-.04],[.004,-.075],[-.012,-.12],[.012,-.16],[.0,-.24],[-.07,-.3]]
 const line=t=>{const i=min(prof.length-2,floor(t)),q=t-i;return mix(prof[i],prof[i+1],q)}
 const side=x=>1-.1*(abs(x)/X)**6
 bag.sheet(TRIM,(u,t)=>t<prof.length*.45?BLACK:DARK,(x,t)=>{const [a,b]=line(t);return [x,y+b*side(x)-.012*(abs(x)/X)**4,z+a*(1-.12*(abs(x)/X)**2)]},Array.from({length:13},(_,i)=>-X+2*X*i/12),prof.map((_,i)=>i),{out:p=>[0,p[1]-(y-.12),p[2]-(z-.3)],o:.8})
 // Cowl over the instruments and the dials behind glass.
 const cy=y-.03,cz=z+.012,iw=style==='plain'?.15:.165
 bag.sheet(TRIM,BLACK,(a,b)=>[driver+iw*cos(a)*1.06,cy-.03+(.062+.012*b)*sin(a),cz-.14+b*(.17+lean*.4*sin(a))],Array.from({length:13},(_,i)=>PI*i/12),[0,.5,1],{out:p=>[p[0]-driver,p[1]-cy+.05,0]})
 bag.sheet(TRIM,[.004,.004,.005],(a,b)=>[driver+(a-.5)*2*iw,cy-.085+b*.095,cz-.045-b*.03],[0,.5,1],[0,.5,1],{out:()=>[0,.2,1],o:.8})
 for(const [q,r] of [[-.45,.046],[.45,.046],[0,.024],[-.9,.018],[.9,.018]]){
  const at=[driver+q*iw*.92,cy-.035+(r<.03?.012:0),cz-.05]
  bag.turn(METAL,CAST,at,[0,.3,1],[[.001,r],[.004,r*.985],[.002,r*.94]],{n:18})
  bag.turn(HEAD,[.22,.23,.24],at,[0,.3,1],[[.0012,r*.94],[.0013,r*.76]],{n:18})
  bag.tube(TAIL,[.95,.12,.05],[add(at,[0,.0006,.003]),add(at,[-r*.52,-r*.5,.003])],[.0016,.0008],{n:4})
 }
 // Centre stack: vents, radio or screen, heater knobs.
 const face_=(a,b,h=0)=>[a,y-.06-b,z+.012-b*.05+h]
 if(style!=='plain'){
  for(const a of [-X*.9,-.075,.075,X*.9])ventAt(bag,face_(a,.02,.002),a===-.075||a===.075?.056:.05)
  if(style==='new'){bag.box(GLOSS,[.004,.005,.007],[.0,y+.028,z-.03],[.21,.086,.012],{bevel:.004,lean:-.16});bag.box(METAL,CHROME,face_(.12,.075,.002),[.5,.005,.004],{bevel:.001})}
  else bag.box(GLOSS,[.006,.007,.008],face_(0,.105),[.178,.05,.014],{bevel:.003})
  for(const a of [-.055,0,.055])bag.turn(GLOSS,DARK,face_(a,.17),[0,.12,1],[[0,.0175],[.014,.016],[.0155,.0135],[.0155,.0004]],{n:14})
  bag.box(TRIM,DARK,[0,y-.24,z-.02],[.21,.24,.16],{bevel:.02})
  bag.box(TRIM,DARK,[0,y-.38,z+.2],[.17,.16,.52],{bevel:.025})
 }else{bag.box(METAL,CHROME,face_(.18,.07,0),[.62,.006,.004],{bevel:.001});ventAt(bag,face_(0,.045),.045)}
 // Glove box line, gear lever in its gaiter, hand brake.
 bag.box(TRIM,DARK,[X*.52,y-.17,z+.004],[X*.72,.115,.022],{bevel:.008});bag.box(GLOSS,BLACK,[X*.52,y-.125,z+.017],[.07,.014,.006],{bevel:.002})
 const g=[0,y-.31,z+.16];bag.turn(CLOTH,BLACK,g,[0,1,.1],[[0,.05],[.03,.036],[.06,.016],[.07,.0095]],{n:14});bag.tube(METAL,CAST,[add(g,[0,.06,.006]),add(g,[0,.13,.014])],.0055,{n:6});bag.turn(GLOSS,DARK,add(g,[0,.125,.013]),[0,1,.1],[[0,.012],[.012,.022],[.03,.024],[.043,.017],[.048,.0004]],{n:12})
 bag.tube(TRIM,DARK,[[.03,y-.35,z+.5],[.03,y-.31,z+.36],[.03,y-.285,z+.3]],[.013,.012,.013],{n:7})
 wheelOf(bag,[driver,y-.045,z+.2],style)
 // Pedals, floor and tunnel, and door cards with their arm rests.
 for(const a of [-.1,-.01,.075])bag.box(RUBBER,BLACK,[driver+a,.36,z-.2],[.05,.075,.012],{bevel:.004,lean:-.5})
 for(const s of [-1,1]){
  bag.box(TRIM,DARK,[s*(X+.012),y-.2,z+.48],[.03,.34,.86],{bevel:.012});bag.box(CLOTH,[.03,.031,.034],[s*(X-.004),y-.15,z+.5],[.018,.14,.66],{bevel:.008})
  bag.box(TRIM,BLACK,[s*(X-.022),y-.235,z+.46],[.055,.04,.34],{bevel:.014});bag.box(METAL,CHROME,[s*(X-.012),y-.1,z+.24],[.012,.016,.075],{bevel:.004})
 }
 if(c.seats)for(const s of [-1,1])seat(bag,[s*w*.52,.3,z+.66],y)
 notes.push('cabin '+style)
}
const spot=new Map()
// Only parts below the panes and behind the windscreen belong to the cabin.
function inCabin(m,full,name){let b=spot.get(name);if(!b){spot.clear();b=boxOf(full.filter(t=>t.k===GLASS&&max(t.p[1],t.p[4],t.p[7])>1));spot.set(name,b)}return m[2]>b.lo[2]+.1&&m[2]<b.hi[2]}
function ventAt(bag,at,r){
 bag.box(GLOSS,BLACK,at,[r*2,r*1.05,.012],{bevel:.004})
 for(let i=0;i<4;i++)bag.box(TRIM,DARK,add(at,[0,(i-1.5)*r*.22,.006]),[r*1.8,.0035,.007],{bevel:0,lean:.4})
}
// A front seat with bolsters, a stitched middle panel and a head rest on posts.
function seat(bag,[x,y,z],top){
 const cloth=[.034,.035,.039],panel=[.062,.064,.071]
 const pad=(f,us,vs,out,c=cloth)=>bag.sheet(CLOTH,c,f,us,vs,{out,o:.82})
 const N=[0,.12,.24,.34,.5,.66,.76,.88,1],bol=u=>{const e=abs(u-.5)*2;return e>.5?.035*sin((e-.5)/.5*PI)**1:0}
 const V=[0,.05,.3,.6,.9,1],mid_=u=>abs(u-.5)<.17
 // Cushion, seen from above; it rises towards the knees.
 pad((u,v)=>{const e=abs(u-.5)*2;return [x+(u-.5)*.5,y+.02+.13*(1-(2*u-1)**14)*(1-.35*(v<.05?1-v/.05:0))+bol(u)-.03*v*(1-v)*2+(1-v)*.045,z-.02-.5+v*.5]},N,V,()=>[0,1,-.1],(u,v)=>mid_(u)&&v>.05?panel:cloth)
 pad((u,v)=>[x+(u-.5)*.5,y-.02+v*.13,z-.52-.02*sin(v*PI)],[0,.5,1],[0,.5,1],()=>[0,0,-1])
 for(const s of [-1,1])pad((u,v)=>[x+s*(.25+.012*sin(v*PI)),y-.03+v*(.17+(1-u)*.03),z-.52+u*.52],[0,.5,1],[0,.5,1],()=>[s,0,0])
 // Back rest, leaning; the same three fields.
 const h=top-y+.08,lean=.24,B=(u,v,d)=>{const t=v*h;return [x+(u-.5)*(.49-.09*v*v),y+.1+t,z-.05+t*lean+d]}
 pad((u,v)=>B(u,v,-.005-bol(u)*1.1-.028*sin(clamp(v*1.6)*PI)+.05*((2*u-1)**10)+.045*max(0,v-.86)/.14),N,[0,.15,.35,.55,.75,.88,1],()=>[0,.1,-1],(u,v)=>mid_(u)&&v<.8?panel:cloth)
 pad((u,v)=>B(u,v,.085-.02*v),[0,.2,.8,1],[0,.5,1],()=>[0,.1,1])
 for(const s of [0,1])pad((u,v)=>B(s,v,.045+u*(.04-.02*v)),[0,1],[0,.3,.7,1],()=>[s*2-1,0,0])
 pad((u,v)=>B(u,1,.045+v*.02),[0,.5,1],[0,1],()=>[0,1,0])
 const H=B(.5,1,.03);bag.box(CLOTH,cloth,add(H,[0,.115,.02]),[.255,.15,.085],{bevel:.032,lean:-.12})
 for(const s of [-1,1])bag.tube(METAL,CAST,[add(H,[s*.055,-.01,0]),add(H,[s*.055,.07,.012])],.0055,{n:6})
}
// ---- below -------------------------------------------------------------
// Silencer, pipe and beam axle. "tip": x, y of tail pipes; null when the
// source has its own at the rear.
const PIPES={golf2:[[-.38,.27]],passat:[[-.45,.25]],felicia:[[-.42,.26]],zastava:[[-.4,.27]],fiat126:[[-.3,.24]],superb:[[-.5,.25]],a3:null,bmw4:[[-.42,.27],[.42,.27]],duster:null,e34:null,tucson:null,van:[[-.55,.33]]}
function below(name,full,hubs,bag,notes){
 const tall=['bus','truck','scania'].includes(name);if(tall)return
 const rear=max(...hubs.map(q=>q[2])),front=min(...hubs.map(q=>q[2])),r=abs(hubs[0][1]),wide=abs(hubs[0][0])
 let end=0;for(const t of full)if(t.k===PAINT||t.k===TRIM)for(let j=0;j<9;j+=3)if(abs(t.p[j])<.6&&t.p[j+1]<.6)end=max(end,t.p[j+2])
 const own=name==='merc'||name==='punto',floor_=.17,tips=PIPES[name]
 if(!own){
  const x=-.06,far=end-.42
  bag.tube(METAL,CAST,[[x,floor_+.02,front+.55],[x,floor_,0],[x,floor_+.01,rear-.45],[x-.1,floor_+.05,rear-.1],[-.3,floor_+.06,rear+.22]],.026,{n:8,o:.55})
  bag.tube(METAL,CAST.map(v=>v*.9),[[x,floor_+.005,.05],[x,floor_+.005,.5]],[.07,.07],{n:12,ratio:.62,o:.55})
  bag.box(METAL,CAST,[-.3,floor_+.09,min(far,rear+.42)],[.42,.13,.3],{bevel:.045,o:.55})
 }
 for(const [x,y] of tips||[])bag.tube(METAL,CHROME.map(v=>v*.8),[[x*.85,floor_+.09,end-.4],[x,y+.012,end-.22],[x,y,end-.08],[x,y-.004,end-.005]],[.024,.024,.026,.027],{n:14,open:true,o:.8})
 // Rear beam and lower front arms.
 bag.tube(TRIM,DARK,[[-wide+.1,r*.86,rear],[-wide+.24,r*.8,rear-.02],[wide-.24,r*.8,rear-.02],[wide-.1,r*.86,rear]],.032,{n:8,o:.5})
 for(const s of [-1,1])bag.tube(TRIM,DARK,[[s*(wide-.1),r*.7,front],[s*.3,r*.74,front+.06]],[.02,.03],{n:7,o:.5})
 notes.push('exhaust'+(tips?' '+tips.length+' tip':' own tip'))
}
export function carParts(name,full,hubs,wheel,tools){
 parts=tools.parts
 const bag=new Bag,drop=new Set,notes=[];bag.lenses=[]
 lamps(name,full,bag,drop,notes);bag.mark('lamps',notes)
 seals(name,full,bag,notes);bag.mark('seals',notes)
 brakes(name,wheel,hubs,bag,notes);bag.mark('brakes',notes)
 cabin(name,full,bag,drop,notes);bag.mark('cabin',notes)
 below(name,full,hubs,bag,notes);bag.mark('below',notes)
 return {add:bag.tris,lenses:bag.lenses,drop,notes}
}
