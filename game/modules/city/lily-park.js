// Plan and stone work of the Spomen-park around the lily, in the axes of the park:
// u to the east-south-east, v to the south-south-west, origin at the lily pin.
// Measured by a bundle solution over thirteen frames of the walk film (Walk01
// seconds 480 to 511), checked on rectified views of the paving. The solution puts
// the monument within a few metres of the pin of the owner. The pin stays, the plan
// is laid around it.
import {flag} from './flags.js'
import {behaton,behatonTint,tileU,tileV,LONG,ROW} from './brick-paving.js'
const {sin,cos,PI,hypot,abs,min,max,floor,round,atan2}=Math
// Measurements were taken from the uncut front corner of the plinth: a along the
// side with three plates, b along the side with two.
export const loc=(a,b)=>[b-1.24,1.88-a]
const back=(u,v)=>[1.88-v,u+1.24]
// Front of the emblem and of the lily against the park axes. The rack stands on the
// diagonal of the plinth, 12 deg away from the emblem (24 deg were measured).
export const EMBLEM=-PI/4,RACK=-57*PI/180
export const BUST={at:loc(-8.39,7.97),turn:atan2(-.82,-.57),near:5.95,far:-1.2,half:1.06}
export const WILLOW=loc(3.4,14.6)
export const FLAGS=[loc(2.45,9.78),loc(1.32,11.07),loc(.25,12.5)]
// Steps: height of the tread and outline, corners cut parallel to the emblem.
const cut=(a0,a1,b0,b1,c,d=c,e=.2)=>[[a0+c,b0],[a1-e,b0],[a1,b0+e],[a1,b1-e],[a1-e,b1],[a0+d,b1],[a0,b1-d],[a0,b0+c]].map(p=>loc(...p))
export const STEPS=[[.16,cut(-1.45,5.75,-1.2,3.7,.63,.75)],[.3,cut(-1.1,5.4,-.8,3.25,.34,.55)],[.43,cut(-.56,5.05,-.3,2.92,.03,.1)]]
// Low slabs beside the bottom step.
const WINGS=[[.09,[[2.5,-1.2],[2.9,-1.78],[5.75,-1.78],[5.75,-1.2]].map(p=>loc(...p))],[.09,[[-.7,3.7],[-.25,4.25],[5.75,4.25],[5.75,3.7]].map(p=>loc(...p))]]
const PLINTH=[[.62,0],[3.76,0],[3.76,2.48],[0,2.48],[0,.62]].map(p=>loc(...p))
// Shared sections keep the curb, underfoot height and cut pavers aligned.
// Survey endpoints meet the retained streets under a half metre of paving.
const north=[[-5.6,-1.4,-2.2],[-5.45,-5,-1.7],[-4.85,-11,-1.69],[-3.9,-20,-1.6],[-3.24,-23,-1.22],[-2.1,-26.7,-.56],[-1.18,-30,.13],[-.99,-32,1.27]]
const south=[[-4.54,2.28,3.56],[-4.54,4.28,3.56],[-4.54,11.5,-1.5],[-4.32,12.6,-1.28],[-3.64,14.02,-.6],[-2.4,15.8,.64],[-1.74,17.1,1.34],[-1.54,18,1.54],[-1.54,35.8,1.54]]
const east=[[3.56,2.28,4.28],[10.86,2.28,4.24],[13.7,2.28,4.22],[15.5,2.28,4.2],[18,2.12,4.04],[20,1.8,3.77],[23,1.08,3.12],[28,-.54,1.84],[30,-1.08,1.44],[32,-1.29,1.29],[45.18,-1.29,1.29]]
const lateral=(rows,right=false)=>rows.map(([u,v,r])=>[right?r:u,v])
const verge=(rows,right=false)=>rows.map(([u,v,r])=>[u,right?r:v])
const bands=(a,b)=>a.slice(1).map((p,i)=>[a[i],p,b[i+1],b[i]])
const N=lateral(north),S=lateral(south),E=verge(east)
const n=lateral(north,true),s=lateral(south,true),e=verge(east,true)
export const PAVING=[
 ...bands(N,n),...bands(S,s),...bands(E,e),
 [[-14.3,-1.29],[-14.3,1.29],[-5.6,2.28],N[0]],
 [N[0],[-5.6,2.28],[3.36,2.28],[3.36,-1.4]],
 [n[0],[3.36,-1.4],[3.36,-5],n[1]],
 [[3.36,2.28],[10.86,2.28],[3.36,-5]],
 [[13.7,-.3],E[2],E[3],[15.5,-.3]]]
export const KERBS=[
 [...N.slice().reverse(),[-14.3,-1.29]],
 [[-14.3,1.29],[-5.6,2.28],...S],
 [...s.slice(1).reverse(),...e.slice(1)],
 [...E.slice(3).reverse(),[15.5,-.3]],
 [[13.7,-.3],E[2],E[1],[3.36,-5],n[1]],
 n.slice(1)]
const inside=(ring,u,v)=>{let q=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)q=!q}return q}
export const bustLocal=(u,v)=>{const x=u-BUST.at[0],y=v-BUST.at[1],c=cos(BUST.turn),s=sin(BUST.turn);return [x*c-y*s,x*s+y*c]}
export const onBustPath=(u,v)=>{const [x,y]=bustLocal(u,v);return abs(x)<BUST.half+.1&&y>BUST.far-.1&&y<BUST.near+.05}
export const onPaving=(u,v)=>PAVING.some(r=>inside(r,u,v))
export const inSteps=(u,v)=>inside(STEPS[0][1],u,v)||WINGS.some(w=>inside(w[1],u,v))
// Height of the walkable surface. level: ground at the pin minus ground at the point.
// 2 cm above the footways of the town, whose strips cross the square underneath.
export const LIFT=.3
export function parkHeight(u,v,level=0){
 if(u<-16||u>46||v<-33||v>36)return 0
 let h=0
 for(const [y,ring] of [...WINGS,...STEPS])if(inside(ring,u,v))h=LIFT+y+level
 return h||(onPaving(u,v)?LIFT:onBustPath(u,v)?LIFT+.005:0)
}
// Colour of one stone, read from the rectified frames 480, 485 and 500.
const ROSE=0xa06f61,ROSES=[0xa06f61,0x99675a,0xa67767],OCHRE=0xad8e62,CREAM=0xb8a27a
const hash=(a,b)=>{let t=Math.imul(a*374761393+b*668265263|0,1274126177);t^=t>>>13;t=Math.imul(t,1103515245);return ((t^t>>>16)>>>0)/4294967296}
export function stone(i,k){
 const u=(i+.5)*LONG,v=(k+.5)*ROW,r=hash(i,k),rose=r<.74?ROSE:ROSES[1+(r>.87)]
 // Continuous straw-coloured borders follow the turns of the brick lanes.
 const border=(rows,t,a,vertical=false)=>{
  for(let j=1;j<rows.length;j++){
   const p=rows[j-1],q=rows[j],axis=vertical?1:0
   if(t<min(p[axis],q[axis])||t>max(p[axis],q[axis]))continue
   const f=(t-p[axis])/(q[axis]-p[axis]),at=i=>p[i]+(q[i]-p[i])*f
   return abs(min(a-at(1-axis),at(2)-a)-.43)<.087?CREAM:rose
  }
  return rose
 }
 if(v>4.28)return border(south,v,u,true)
 if(u>10.86)return border(east,u,v)
 if(u< -5.6)return abs(abs(v)-.86)<.08?CREAM:rose
 if(v< -5)return border(north,v,u,true)
 if(u>3.36&&v<2.28&&abs((u-3.36)*7.28-(v+5)*7.5+4)<.8)return OCHRE
 if(v>2.28&&abs(v-3.8)<.08)return CREAM
 return rose
}
// Keep the part of a convex polygon inside another one (both u right, v down).
function clip(poly,ring){
 let area=0;for(let i=0;i<ring.length;i++){const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];area+=a*d-c*b}
 const s=area<0?-1:1
 for(let e=0;e<ring.length&&poly.length;e++){
  const [a,b]=ring[e],[c,d]=ring[(e+1)%ring.length],side=([x,y])=>s*((c-a)*(y-b)-(d-b)*(x-a)),out=[]
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],f=side(p),g=side(q)
   if(f>=0)out.push(p)
   if(f<0!==g<0){const t=f/(f-g);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  }
  poly=out
 }
 return poly
}
export function pavingMesh(T,world,height){
 const p=[],uv=[],col=[],idx=[],tints=new Map(),tint=c=>{if(!tints.has(c))tints.set(c,behatonTint(T,c));return tints.get(c)}
 let area=0
 for(const ring of PAVING){
  const lo=k=>min(...ring.map(q=>q[k])),hi=k=>max(...ring.map(q=>q[k]))
  for(let k=floor(lo(1)/ROW);k*ROW<hi(1);k++){
   const a=floor(lo(0)/LONG),b=Math.ceil(hi(0)/LONG)
   for(let i=a;i<b;){
    // Stones of one colour in a row are one face, at most 1.2 m long.
    const c=stone(i,k);let n=1;while(i+n<b&&n<6&&stone(i+n,k)===c)n++
    const f=clip([[i*LONG,k*ROW],[(i+n)*LONG,k*ROW],[(i+n)*LONG,(k+1)*ROW],[i*LONG,(k+1)*ROW]],ring);i+=n
    if(f.length<3)continue
    const base=p.length/3,t=tint(c)
    for(const [u,v] of f){
     const [x,z]=world(u,v),q=1+.05*sin(.83*x+.21*z+1.3*sin(.31*z))+.04*sin(1.47*z-.52*x)
     p.push(x,height(x,z),z);uv.push(u/tileU,(v+.0137)/tileV);col.push(t[0]*q,t[1]*q,t[2]*q)
    }
    for(let j=2;j<f.length;j++){
     const [A,B,C]=[f[0],f[j-1],f[j]],w=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
     if(abs(w)<1e-7)continue
     area+=abs(w)/2;w>0?idx.push(base,base+j,base+j-1):idx.push(base,base+j-1,base+j)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,behaton(T));m.name='Spomen-park · behaton';m.receiveShadow=true;m.userData.area=area
 return m
}
// Speckled granite, one picture for polished and sawn faces.
let grain=null
export function granite(T,color,roughness){
 if(!grain){
  const N=256,d=new Uint8Array(N*N*4);let s=977;const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<N*N;i++){const r=rand(),v=r<.1?92+rand()*60:r>.86?244:188+rand()*38;d.set([v,v,v*.985,255],i*4)}
  grain=new T.DataTexture(d,N,N);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.colorSpace=T.SRGBColorSpace;grain.generateMipmaps=true
  grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.anisotropy=8;grain.needsUpdate=true;grain.name='granit'
 }
 return new T.MeshStandardMaterial({color,map:grain,roughness,metalness:0})
}
// Prism over an outline in park axes: top and sides with metric UV (0.6 m a repeat).
// The ring may run either way, the faces look outward and up.
function prism(out,ring,y0,y1,{top=true,grow=0}={}){
 let area=0;for(let i=0;i<ring.length;i++){const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];area+=a*d-c*b}
 let r=area<0?[...ring].reverse():ring
 if(grow){const m=r.reduce((s,q)=>[s[0]+q[0]/r.length,s[1]+q[1]/r.length],[0,0]);r=r.map(([u,v])=>{const l=hypot(u-m[0],v-m[1]);return [u+(u-m[0])/l*grow,v+(v-m[1])/l*grow]})}
 const put=(q,w)=>{const n=out.p.length/3;q.forEach((e,i)=>{out.p.push(...e);out.uv.push(...w[i])});for(let i=2;i<q.length;i++)out.q.push(n,n+i-1,n+i)}
 let run=0
 for(let i=0;i<r.length;i++){
  const [a,b]=r[i],[c,d]=r[(i+1)%r.length],l=hypot(c-a,d-b);if(l<1e-4)continue
  put([[a,y0,b],[a,y1,b],[c,y1,d],[c,y0,d]],[[run/.6,y0/.6],[run/.6,y1/.6],[(run+l)/.6,y1/.6],[(run+l)/.6,y0/.6]]);run+=l
 }
 if(top){const q=[...r].reverse().map(([u,v])=>[u,y1,v]);put(q,q.map(([u,,v])=>[u/.6,v/.6]))}
}
const geometry=(T,o)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));g.setIndex(o.q);g.computeVertexNormals();return g}
// Steps, plinth, wedge and plates in one group, y=0 on the paving, axes u and v.
export const BODY=[.78,1.66,1.735]
export function monumentStone(T){
 const root=new T.Group();root.name='Ljiljan · postament'
 const add=(o,m,name)=>{const e=new T.Mesh(geometry(T,o),m);e.name=name;e.castShadow=e.receiveShadow=true;root.add(e);return e},fresh=()=>({p:[],uv:[],q:[]})
 const tread=granite(T,0xb9b8b5,.34),rough=granite(T,0xb2b0ab,.72),body=granite(T,0xa9a8a4,.6),dark=granite(T,0x3b3b3c,.42)
 const treads=fresh(),risers=fresh()
 let y=-.3
 for(const [h,ring] of STEPS){prism(risers,ring,y,h-.03,{top:false});prism(treads,ring,h-.03,h,{grow:.02});y=h-.03}
 for(const [h,ring] of WINGS)prism(treads,ring,-.3,h)
 add(risers,rough,'Ljiljan · čela stepenica');add(treads,tread,'Ljiljan · gazišta')
 const wall=fresh(),foot=fresh(),cap=fresh(),strip=fresh()
 prism(foot,[[.72,.42],[3.3,.42],[3.3,2.06],[.42,2.06],[.42,.72]].map(p=>loc(...p)),.42,BODY[0]+.01,{top:false})
 prism(wall,PLINTH,BODY[0],BODY[1])
 // Underside of the overhang.
 {const n=wall.p.length/3,r=PLINTH.map(([u,v])=>[u,BODY[0],v]);r.forEach(q=>{wall.p.push(...q);wall.uv.push(q[0]/.6,q[2]/.6)});let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[2]-q[0]*p[2]}for(let i=2;i<r.length;i++)a>0?wall.q.push(n,n+i-1,n+i):wall.q.push(n,n+i,n+i-1)}
 prism(strip,PLINTH,BODY[1],BODY[1]+.035,{top:false,grow:-.02});prism(cap,PLINTH,BODY[1]+.035,BODY[2],{grow:.045})
 // Bright pyramid that seems to carry the corner of the emblem.
 {const A=loc(.02,.02),B=loc(.98,.1),C=loc(.1,.98),D=loc(.9,.9),t=loc(.4,.4),y0=.43,y1=.755,tri=(a,b,c)=>{const n=wall.p.length/3,U=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],V=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],N=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];const o=N[1]<0?[a,c,b]:[a,b,c];for(const q of o){wall.p.push(...q);wall.uv.push((q[0]+q[1])/.6,(q[2]+q[1])/.6)}wall.q.push(n,n+1,n+2)}
  const P=([u,v],h=y0)=>[u,h,v];for(const [p,q] of [[A,B],[B,D],[D,C],[C,A]])tri(P(p),P(q),P(t,y1))}
 add(foot,dark,'Ljiljan · tamna stopa');add(wall,body,'Ljiljan · granit');add(strip,dark,'Ljiljan · fuga');add(cap,rough,'Ljiljan · ploča')
 return root
}
// Name plates. The names cannot be read in the film, so the rows stay strokes.
export function plateSpots(){
 const list=[],a0=.7,a1=3.7,b0=.68,b1=2.44,y=(BODY[0]+BODY[1])/2
 const side=(n,from,to,at,turn)=>{const w=(to-from)/n;for(let i=0;i<n;i++)list.push([...at(from+w*(i+.5)),turn,w-.07,i])}
 side(3,a0,a1,t=>loc(t,-.012),-PI/2);side(2,b0,b1,t=>loc(-.012,t),0)
 side(2,.06,2.42,t=>loc(3.772,t),PI);side(3,.06,3.7,t=>loc(t,2.492),PI/2)
 return list.map(([u,v,turn,w,i])=>({u,v,y,turn,w,h:.8,i}))
}
export function plateGeometry(T){
 const p=[],uv=[],q=[]
 for(const {u,v,y,turn,w,h} of plateSpots()){
  const n=p.length/3,c=cos(turn),s=sin(turn)
  for(const [x,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(u+x*w/2*c,y+t*h/2,v-x*w/2*s);uv.push(x/2+.5,t/2+.5)}
  q.push(n,n+1,n+2,n,n+2,n+3)
 }
 return geometry(T,{p,uv,q})
}
export function plateTexture(T){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d');g.fillStyle='#4a4b4d';g.fillRect(0,0,512,512)
 let s=31;const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<900;i++){g.fillStyle=`rgba(${rand()<.5?'20,20,22':'150,150,152'},.05)`;g.fillRect(0,rand()*512,512,1)}
 g.strokeStyle='#8d8d8b';g.lineWidth=3;g.strokeRect(9,9,494,494)
 g.fillStyle='#8f8d86';g.fillRect(150,30,212,9)
 for(let row=0;row<19;row++)for(const x of [46,276]){let t=x;const y=62+row*22.4,end=x+130+rand()*50;while(t<end){const w=5+rand()*13;g.fillRect(t,y+rand()*1.5,w,5.5);t+=w+3+rand()*3}}
 for(const [x,y] of [[22,22],[490,22],[22,490],[490,490]]){g.fillStyle='#b9b8b4';g.beginPath();g.arc(x,y,6,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
// Grey concrete pavers of the path to the bust, 10 stones across in running bond.
export function bustPaving(T,level){
 const out={p:[],uv:[],q:[],c:[]},{half,near,far}=BUST,w=half*2/10,l=.1,rows=round((near-far)/l/1),col=[]
 const N=round((near-far)/.2);void l;void rows
 let s=73;const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296),tone=new T.Color()
 const quad=(x0,x1,z0,z1,y,k)=>{const n=out.p.length/3;for(const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x1,z0]]){out.p.push(x,y+level(x,z),z);out.uv.push(x/1.6,z/1.6);col.push(...k)}out.q.push(n,n+1,n+2,n,n+2,n+3)}
 const moss=tone.setHex(0x55583f).toArray();quad(-half,half,far,near,-.006,moss)
 const g=.007,step=(near-far)/N
 for(let j=0;j<N;j++)for(let i=0;i<=10;i++){
  // Every other row starts with half a stone.
  const o=j%2?-.5:0,x0=max(-half,-half+(i+o)*w),x1=min(half,-half+(i+1+o)*w);if(x1-x0<.03)continue
  const k=.86+rand()*.26;tone.setHex(rand()<.12?0x7f7d74:0x96948c);quad(x0+g/2,x1-g/2,far+j*step+g/2,far+(j+1)*step-g/2,0,[tone.r*k,tone.g*k,tone.b*k])
 }
 const m=geometry(T,out);m.setAttribute('color',new T.Float32BufferAttribute(col,3));return m
}
// Half of the lily as cut from sheet steel: x from the straight inner edge
// outwards, y from the lower point. Traced from second 494, 3.82 m high.
export const HALF=[[0,3.82],[.2,3.63],[.37,3.36],[.47,2.98],[.47,2.7],[.42,2.36],[.33,2.0],[.3,1.86],[.36,2.0],[.52,2.24],[.72,2.38],[.97,2.41],[1.26,2.31],[1.5,2.08],[1.63,1.78],[1.58,1.44],[1.29,1.22],
 [1.13,1.56],[1.02,1.7],[.88,1.73],[.7,1.66],[.53,1.48],[.41,1.31],[.33,1.2],[.92,1.2],[.92,.96],[.29,.96],[.27,.78],[.36,.54],[.2,.38],[.08,.18],[0,0]]
export const HALVES=[{side:-1,low:3.5-.09,top:8.12},{side:1,low:3.98-.09,top:8.58}],GAP=.12,BARS=5,SPAN=1.05
function flagPicture(T,i){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d')
 g.fillStyle=['#f1efe9','#1d3f9b','#22357f'][i];g.fillRect(0,0,256,512)
 if(i===1){
  g.fillStyle='#f3c820';g.beginPath();g.moveTo(256,121);g.lineTo(0,121);g.lineTo(0,377);g.fill();g.fillStyle='#fff'
  for(let k=0;k<=8;k++){g.beginPath();for(let j=0;j<10;j++){const a=PI*.2*j-PI/2,r=j%2?6:14;g.lineTo(k*32+r*cos(a),409-k*32+r*sin(a))}g.fill()}
 }else{
  // The two emblems are too small in the film to be drawn exactly: patches of
  // the measured colours at the measured size.
  const [A,B]=i?['#5fae62','#eceadf']:['#6a4b86','#dfae3a']
  g.fillStyle=A;g.beginPath();g.ellipse(128,236,i?44:36,i?52:46,0,0,7);g.fill()
  g.fillStyle=B;g.beginPath();g.ellipse(128,246,i?28:20,i?30:26,0,0,7);g.fill()
  if(i){g.fillStyle='#e2c33f';for(let k=0;k<10;k++){const a=k*PI/5;g.beginPath();g.arc(128+70*cos(a),238+80*sin(a),6,0,7);g.fill()}}
 }
 g.fillStyle='#e0bd3e';g.fillRect(0,494,256,18);g.fillRect(0,0,9,512);g.fillRect(247,0,9,512)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function emblemPicture(T){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=512;c.height=512;const p=c.getContext('2d')
 p.fillStyle='#a9abb0';p.fillRect(0,0,512,512);p.strokeStyle='#8a8c91';p.lineWidth=3;p.strokeRect(6,6,500,500)
 p.lineWidth=1.5;p.beginPath();p.moveTo(96,190);p.lineTo(96,330);p.quadraticCurveTo(104,440,256,478);p.quadraticCurveTo(408,440,416,330);p.lineTo(416,190);p.stroke()
 p.fillStyle='#15171a';p.textAlign='center';p.font='900 56px Arial';p.fillText('ŽIVINICE',256,92,300)
 p.font='900 38px Arial';p.fillText('1533.',256,436)
 const area=q=>{p.beginPath();for(const e of q)p.lineTo(...e);p.closePath();p.fill()}
 // Hills over the town, and the river as rows of dashes.
 area([[92,262],[132,222],[176,206],[206,214],[238,184],[262,176],[288,204],[318,170],[352,168],[392,206],[410,252],[410,268],[92,268]])
 p.strokeStyle='#a9abb0';p.lineWidth=5;p.beginPath();for(const e of [[150,286],[172,262],[206,262],[206,232],[222,232],[222,262],[250,262],[256,206],[264,262],[296,262],[296,236],[322,236],[322,262],[352,262],[386,288]])p.lineTo(...e);p.stroke()
 area([[128,300],[162,270],[204,270],[204,240],[220,240],[220,270],[250,270],[257,220],[264,270],[298,270],[298,244],[320,244],[320,270],[366,270],[404,300]])
 for(let j=0;j<3;j++)for(let i=0;i<11;i++)p.fillRect(108+j*40+i*17,314+j*22,11,6)
 for(const [x,y] of [[24,24],[488,24],[24,488],[488,488]]){p.beginPath();p.arc(x,y,7,0,7);p.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
// Rack of black steel bars with the two sheet steel halves. Origin on the cap.
export function rack(T){
 const root=new T.Group();root.name='Ljiljan · čelik'
 const black=new T.MeshStandardMaterial({color:0x1b1d20,roughness:.42,metalness:.35}),steel=new T.MeshStandardMaterial({color:0xd4d6d8,roughness:.27,metalness:.86,envMapIntensity:1.35}),rim=new T.MeshStandardMaterial({color:0xb9b7b1,roughness:.34,metalness:.8,envMapIntensity:1.2})
 const put=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 const box=[]
 for(const {side,low,top} of HALVES){
  const y0=BODY[2],h=top-y0
  for(let i=0;i<BARS;i++){
   const x=side*(GAP+.05+i*(SPAN-.1)/(BARS-1))
   box.push([x,y0+h/2,0,.09,h,.12],[x,y0+.16,0,.02,.32,.3],[x,y0+.012,0,.17,.024,.34])
  }
  box.push([side*(GAP+SPAN/2),top-.045,0,SPAN,.09,.13])
  const shape=new T.Shape(),n=HALF.map(([x,y])=>[side*x,y]);shape.moveTo(...n[0])
  // Smooth outline, true corners at the points, the bar and the hook.
  const hard=new Set([0,7,16,23,24,25,26,28,31]);let run=[]
  for(let i=1;i<n.length;i++){run.push(new T.Vector2(...n[i]));if(hard.has(i)){run.length>1?shape.splineThru(run):shape.lineTo(run[0].x,run[0].y);run=[]}}
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:false,curveSegments:22})
  put(g,[steel,rim],side*GAP,low,.075)
 }
 const p=[],nor=[],q=[]
 for(const [x,y,z,w,h,d] of box){const g=new T.BoxGeometry(w,h,d).translate(x,y,z),o=p.length/3;p.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);q.push(...[...g.index.array].map(i=>i+o));g.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(q);put(g,black,0,0,0)
 // White floodlights on the cap at both sides of the lily.
 const white=new T.MeshStandardMaterial({color:0xe9e8e4,roughness:.5});for(const s of [-1,1]){const o=put(new T.BoxGeometry(.42,.07,.17),white,s*.93,BODY[2]+.16,.62);o.rotation.x=-.45;put(new T.BoxGeometry(.05,.13,.05),white,s*.93,BODY[2]+.065,.6)}
 return root
}
// Everything of the park that belongs to the plan above. garden turns park axes
// into world metres, azimuth is the turn of the axes.
export function lilyPark({T,kit,ground,scene},root,garden,azimuth,pin,seat,plants){
 const h=ground(...pin)+LIFT,at=(u,v,turn=0,y)=>{const [x,z]=garden(u,v),g=new T.Group();g.position.set(x,y??ground(x,z)+LIFT,z);g.rotation.y=azimuth+turn;root.add(g);return g}
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 const std=(color,roughness=.7,more={})=>new T.MeshStandardMaterial({color,roughness,...more})
 root.add(pavingMesh(T,garden,(x,z)=>ground(x,z)+LIFT))
 const stone=at(0,0,0,h);stone.add(monumentStone(T))
 mesh(stone,plateGeometry(T),std(0xffffff,.45,{map:plateTexture(T),metalness:.25})).name='Ljiljan · ploče s imenima'
 const front=at(0,0,EMBLEM,h);mesh(front,new T.PlaneGeometry(.8,.8),std(0xffffff,.4,{map:emblemPicture(T),metalness:.25}),.4525,1.225,1.782).name='Ljiljan · grb'
 at(-.085,-.13,RACK,h).add(rack(T))
 // Three flags hang along their poles from a short arm.
 const chrome=std(0xc9cbcc,.3,{metalness:.7})
 FLAGS.forEach(([u,v],i)=>{
  const g=at(u,v,-PI/2+.25);mesh(g,new T.CylinderGeometry(.028,.042,5.6,12),chrome,0,2.8,0);mesh(g,new T.SphereGeometry(.05,12,8),chrome,0,5.62,0)
  mesh(g,new T.CylinderGeometry(.012,.012,.86,8),chrome,.41,5.42,0).rotation.z=PI/2
  // Cloth in the shared wind (flags.js).
  flag({T,scene},g,{at:[.05,5.415,0],w:.76,h:1.75,hang:'rod',map:flagPicture(T,i),phase:i*2.3,name:'Zastava '+(i+1)})
 })
 // Kerbs of one metre, 3 cm above the paving.
 const parts=[],m=new T.Matrix4(),e=new T.Euler(),Q=new T.Quaternion(),one=new T.Vector3(1,1,1)
 const kerb=(a,b,lift=.03,w=.1)=>{const [x,z]=garden(...a),[X,Z]=garden(...b),l=hypot(X-x,Z-z),n=max(1,round(l));for(let i=0;i<n;i++){const t=(i+.5)/n,px=x+(X-x)*t,pz=z+(Z-z)*t;parts.push(m.compose(new T.Vector3(px,ground(px,pz)+LIFT+lift-.2,pz),Q.setFromEuler(e.set(0,-atan2(Z-z,X-x),0)),one.clone().set(l/n-.008,.4,w)).clone())}}
 for(const line of KERBS)for(let i=1;i<line.length;i++){
  // The path to the bust passes through the kerb.
  const [a,b]=[line[i-1],line[i]],n=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1])))
  let from=null;for(let k=0;k<=n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],mid=k<n&&onBustPath(p[0]+(b[0]-a[0])/n/2,p[1]+(b[1]-a[1])/n/2);if(from&&(k===n||mid)){kerb(from,p);from=null}if(!from&&!mid&&k<n)from=p}
 }
 const out=(x,y)=>{const c=cos(BUST.turn),s=sin(BUST.turn);return [BUST.at[0]+x*c+y*s,BUST.at[1]-x*s+y*c]},r=BUST.half+.06
 kerb(out(-r,BUST.far),out(-r,BUST.near-.5));kerb(out(r,BUST.far),out(r,BUST.near-.5));kerb(out(-r,BUST.far),out(r,BUST.far))
 const kerbs=new T.InstancedMesh(new T.BoxGeometry(),std(0xb3afa4,.92),parts.length);parts.forEach((q,i)=>kerbs.setMatrixAt(i,q));kerbs.name='Spomen-park · rubnjaci';kerbs.receiveShadow=kerbs.castShadow=true;kerbs.computeBoundingSphere();root.add(kerbs)
 const [bx,bz]=garden(...BUST.at),by=ground(bx,bz)+LIFT+.005,ba=azimuth+BUST.turn
 const path=mesh(at(...BUST.at,BUST.turn,by),bustPaving(T,(x,z)=>ground(bx+x*cos(ba)+z*sin(ba),bz-x*sin(ba)+z*cos(ba))+LIFT+.005-by),std(0xffffff,.92,{vertexColors:true}));path.castShadow=false;path.name='Bista · opločenje'
 // Yellow bench with green cast sides, white bins and the board behind it.
 const spot=(a,b)=>loc(a,b)
 {const [u,v]=spot(3.5,7),turn=atan2(-u,-v);seat(u,v,turn)}
 const white=std(0xe3e1da,.85),grey=std(0x5b5a55,.9)
 for(const [a,b] of [[4.6,6.1],[1,9.4],[6.8,-3.9],[-5.8,.6]]){const g=at(...spot(a,b));mesh(g,new T.CylinderGeometry(.24,.22,.72,24),white,0,.36,0);mesh(g,new T.CylinderGeometry(.19,.19,.02,20),grey,0,.722,0)}
 {const [u,v]=spot(6.1,9.6),g=at(u,v,atan2(-u,-v+2)),post=std(0xb8b2a2,.8)
  for(const x of [-.55,.55])mesh(g,new T.BoxGeometry(.08,1.2,.05),post,x,.5,-.03)
  mesh(g,new T.BoxGeometry(1.5,1.95,.04),std(0x1d5fae,.55),0,1.95,0)
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=512;c.height=666;const q=c.getContext('2d');q.fillStyle='#1d5fae';q.fillRect(0,0,512,666);q.fillStyle='#fff';q.textAlign='center';q.font='bold 46px Arial';q.fillText('GRADA ŽIVINICE',256,112,440)
   // Lines above the title cannot be read: they stay strokes. Two views below.
   for(const [y,w] of [[34,230],[62,330]])q.fillRect(256-w/2,y,w,8)
   for(const [y,sky,land] of [[140,'#a9c9dc','#54634a'],[400,'#bcd6e6','#8b8a5c']]){q.fillStyle='#e9ece8';q.fillRect(28,y,456,240);q.fillStyle=sky;q.fillRect(36,y+8,440,110);q.fillStyle=land;q.fillRect(36,y+118,440,50);q.fillStyle='#c9c6ba';q.fillRect(36,y+168,440,64);q.fillStyle='#46573f';for(let i=0;i<7;i++){q.beginPath();q.arc(66+i*62,y+110,24+i%3*7,0,7);q.fill()}}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;mesh(g,new T.PlaneGeometry(1.46,1.9),std(0xffffff,.55,{map:t}),0,1.95,.022)}
 }
 // Planting seen in the film: willow, laurel wall behind bench and board, burgundy
 // shrub and juniper across the north path, junipers left of the bust path.
 const P=plants({T,kit,ground,scene},root),W=(u,v,...r)=>{const [x,z]=garden(u,v);return [x,z,...r]},pick=(...n)=>n.find(P.has)
 P.set('tree_willow_a',[W(...WILLOW,.82,10,.8)],{near:[80,195],far:400,shadowFar:90})
 // A small beech sunk to its first branches gives a loose shrub without a trunk.
 const bush=pick('tree_beech_b','tree_beech_a'),jun=pick('tree_juniper_a')
 if(bush){
  // Loose laurel: overlapping balls of different size, no clipped block.
  const wall=(list,tall)=>list.flatMap(([u,v],i)=>[W(u,v,i*1.7,.9+tall*(.86+.14*sin(i*2.1)),.85),W(u+.55*sin(i*4),v+.5*cos(i*3),i+.4,.9+tall*.55,1.05)])
  P.set(bush,[...wall([4.2,5.7,7.2,8.7,10.2].map(t=>[14.6-.745*t+1.3,-.668*t-1.45]),2.9),...wall([out(-.9,-2.1),out(.5,-2.3),out(1.6,-1.9)],2.3),
   W(...spot(12.5,-5.4),.3,2.4,.9),W(...spot(9.4,-6.3),1.2,2,.9),
   // Hedge bed on the left of the way from the south, seconds 476 to 485.
   ...[[-5.6,3.1],[-5.5,4.4],[-5.7,5.6],[-7,3.3],[-7.2,4.5],[-8.5,3]].map(([u,v],i)=>W(u,v,i*2.2,1.3+.3*(i>2)+.12*sin(i*3),1.15))],{near:[40,110],far:260,lift:-.9})
 }
 if(jun){const s=[out(-2.1,3.9),out(-2.3,2.2),out(-2.2,.4)].map(([u,v],i)=>W(u,v,i*2,.95,1.6)),[u,v]=spot(14,-5.6);P.set(jun,[...s,W(u,v,1,2.2,1)])}
 const thuja=pick('tree_thuja_a');if(thuja)P.set(thuja,[W(...out(1.75,.4),0,.95,1.1)])
 const dark=pick('tree_linden_b','tree_linden_a');if(dark)P.set(dark,[W(...out(5.6,1),.4,10.5,1.05),W(...out(6,-4.5),1.4,11.5,1)],{near:[55,180],far:330})
 return {h}
}
