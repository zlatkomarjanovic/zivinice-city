// Mesh builder for the railway station and its yard (station-house.js, station-yard.js,
// footbridge.js). A point is [u,v,y] in the frame of STATION.md: u along the track,
// v towards the river, y up. Everything of one material becomes one merged geometry with
// vertex colours and metric UVs, so engine/cook can export it as it is.
import {softFaces,worthIt} from './soft-box.js'
const {abs,hypot,min,max,floor,ceil,round,cos,sin,PI}=Math
// key: [scan or preset, options, size of the scan on this surface in metres or null].
// The vertex colour is the finished colour: the tint dc is where pbr.js stops scaling.
const LOOKS={
 white:['plaster_white',{roughness:.9}],
 plaster:['plaster_painted',{roughness:.92}],
 brick:['brick_red',{roughness:.95},[1.3,.53]],
 // whitewashed or bare pale brick: this scan has grey joints, three stones to a row
 bond:['concrete_blocks',{roughness:.95},[.78,.78]],
 aged:['roof_tile_aged',{roughness:.88},[3.36,4.55]],
 clay:['roof_tile_red',{roughness:.88},[3.12,4.42]],
 conc:['concrete',{roughness:.9}],
 cast:['concrete_weathered',{roughness:.92}],
 asph:['asphalt_worn',{roughness:.94}],
 grav:['gravel',{roughness:.97}],
 wood:['wood_planks',{roughness:.9}],
 timber:['wood_painted',{roughness:.86}],
 rust:['metal_rusty',{roughness:.86,metalness:0}],
 sheet:['metal_painted',{roughness:.55,metalness:0}],
 rib:['metal_corrugated',{roughness:.6,metalness:0}],
 grass:['grass_lawn',{roughness:.96}],
 flat:['plastic',{roughness:.7}],
 zinc:['steel',{roughness:.5}]
}
const SCAN=.7157
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(...a)||1;return a.map(q=>q/l)}
// Repeatable noise, the same building on every start.
export const noise=(a,b=0,c=0)=>{const q=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-floor(q)}

export function stationKit(city,parent,name,{near=110}={}){
 const {T,pbr}=city,looks=new Map(),layers=[new Map(),new Map()],tones=new Map(),pen=new T.Color()
 let layer=0,raised=0
 function look(key){
  if(looks.has(key))return looks.get(key)
  let m
  if(key==='pane')m=pbr?.get?pbr.get('glass_dark'):new T.MeshStandardMaterial({color:0x151e23,roughness:.05,metalness:0,transparent:true,opacity:.82,depthWrite:false})
  else if(key==='lamp')m=new T.MeshStandardMaterial({color:0xd9d4c4,roughness:.5,metalness:0,emissive:0xffe9c2,emissiveIntensity:.1})
  else{
   const [scan,opts]=LOOKS[key],textured=!!pbr?.index?.[scan]
   m=pbr?.get?pbr.get(scan,{color:textured?0xdcdcdc:0xffffff,scale:1,...opts}):new T.MeshStandardMaterial({roughness:opts.roughness,metalness:0})
   m.vertexColors=true;m.userData.stationScale=textured?1/SCAN:1
   // The paving of the base map is pulled towards the camera (app.js, flat). Ground laid a
   // centimetre or two over it needs the same slope factor, or the pale paving wins from the
   // air. With equal factors the real heights decide, so the crossing path stays on the gravel.
   if(key==='asph'||key==='grass'||key==='grav'){m.polygonOffset=true;m.polygonOffsetFactor=-.4;m.polygonOffsetUnits=key==='grav'?-9:-16}
   m.userData.stationSize=pbr?.index?.[scan]?.size||1
  }
  looks.set(key,m)
  return m
 }
 const linear=c=>{if(!tones.has(c)){pen.setHex(c);tones.set(c,[pen.r,pen.g,pen.b])}return tones.get(c)}
 function batch(key){
  const m=layers[layer]
  if(!m.has(key))m.set(key,{p:[],n:[],uv:[],c:[],i:[]})
  return m.get(key)
 }
 // Everything after raise(h) stands h higher: a building on its own piece of ground.
 const raise=h=>{raised=h}
 const detail=f=>{const old=layer;layer=1;f();layer=old}
 // Flat polygon. out is any vector towards the side that is seen. uv: function of a
 // point in metres, or null for metres along the surface (level lines stay level).
 function face(key,color,pts,out,{uv=null,shade=null,tris=null,known=null,rgb=null,bend=null}={}){
  let n=known||[0,0,0]
  if(!known)for(let j=0;j<pts.length;j++){const c=cross(pts[j],pts[(j+1)%pts.length]);n=[n[0]+c[0],n[1]+c[1],n[2]+c[2]]}
  if(hypot(...n)<1e-7)return
  n=unit(n)
  const back=dot(n,out)<0
  if(back)n=n.map(q=>-q)
  const b=batch(key),base=b.p.length/3,m=look(key),col=linear(color),k=m.userData.stationScale||1
  const size=LOOKS[key]?.[2],real=m.userData.stationSize||1,su=size?real/size[0]:1,sv=size?real/size[1]:1
  const level=abs(n[2])>.9,h=level?[1,0,0]:unit([-n[1],n[0],0]),up=level?[0,1,0]:cross(n,h)
  const lift=up[2]<0?-1:1
  pts.forEach((p,j)=>{
   b.p.push(p[0],p[2]+raised,-p[1]);const q3=bend?bend[j]:n;b.n.push(q3[0],q3[2],-q3[1])
   const [s,t]=uv?uv(p):[dot(p,h),dot(p,up)*lift]
   b.uv.push(s*su,t*sv)
   if(rgb){b.c.push(min(1.4,rgb[j].r*k),min(1.4,rgb[j].g*k),min(1.4,rgb[j].b*k));return}
   const q=k*(shade?shade[j]:1)
   b.c.push(min(1,col[0]*q),min(1,col[1]*q),min(1,col[2]*q))
  })
  // The step from (u,v,y) to (u,y,-v) keeps the hand, so the winding follows n.
  const T3=tris||Array.from({length:pts.length-2},(_,j)=>[0,j+1,j+2])
  for(const [a,c,d] of T3){
   const w=dot(cross(sub(pts[c],pts[a]),sub(pts[d],pts[a])),n)
   if(abs(w)<1e-9)continue
   b.i.push(base+a,base+(w>0?c:d),base+(w>0?d:c))
  }
 }
 // Axis aligned box in the frame, turned by r about its middle. y is the underside.
 // open names the sides nobody sees: u+ u- v+ v- as r l f b, t top, d down.
 function box(key,color,u,v,y,w,d,h,{r=0,open='d',tilt=0,top=null}={}){
  const c=cos(r),s=sin(r)
  const P=(a,b,t)=>[u+c*a*w/2-s*b*d/2,v+s*a*w/2+c*b*d/2,y+t*h+tilt*a*w/2]
  const D=(a,b)=>[c*a-s*b,s*a+c*b,0]
  if(!tilt&&y<3.4&&!/^(pane|lamp|asph|grass|grav)$/.test(key)&&worthIt(w,h,d)){
   const side={r:'x+',l:'x-',f:'y+',b:'y-',t:'z+',d:'z-'}
   for(const q of softFaces(w,d,h,undefined,[...open].map(k=>side[k]))){
    const N=q.n.map(([i,j,k])=>[c*i-s*j,s*i+c*j,k]),mean=[0,1,2].map(k=>N.reduce((a,m)=>a+m[k],0))
    face(key,q.face==='z+'?top??color:color,q.p.map(([i,j,k])=>[u+c*i-s*j,v+s*i+c*j,y+h/2+k]),mean,{bend:N})
   }
   return
  }
  if(!open.includes('r'))face(key,color,[P(1,-1,0),P(1,1,0),P(1,1,1),P(1,-1,1)],D(1,0))
  if(!open.includes('l'))face(key,color,[P(-1,-1,0),P(-1,1,0),P(-1,1,1),P(-1,-1,1)],D(-1,0))
  if(!open.includes('f'))face(key,color,[P(-1,1,0),P(1,1,0),P(1,1,1),P(-1,1,1)],D(0,1))
  if(!open.includes('b'))face(key,color,[P(-1,-1,0),P(1,-1,0),P(1,-1,1),P(-1,-1,1)],D(0,-1))
  if(!open.includes('t'))face(key,top??color,[P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1)],[0,0,1])
  if(!open.includes('d'))face(key,color,[P(-1,-1,0),P(1,-1,0),P(1,1,0),P(-1,1,0)],[0,0,-1])
 }
 // Bar between two points, square (4 sides) or round.
 function bar(key,color,a,b,r,sides=4,r2=r,caps=true){
  const d=sub(b,a),l=hypot(...d)
  if(l<.002)return
  if(sides>4)sides=max(sides,max(r,r2)<.012?8:14);else if(sides===3)sides=5
  const w=unit(d),e=unit(cross(w,abs(w[2])>.9?[1,0,0]:[0,0,1])),g=cross(w,e)
  const ring=(p,q)=>Array.from({length:sides},(_,j)=>{
   const t=(j+(sides===4?.5:0))/sides*2*PI,m=q*(sides===4?1.414:1),x=cos(t)*m,y=sin(t)*m
   return [p[0]+e[0]*x+g[0]*y,p[1]+e[1]*x+g[1]*y,p[2]+e[2]*x+g[2]*y]})
  const A=ring(a,r),B=ring(b,r2)
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides,m=[(A[j][0]+A[k][0])/2-a[0],(A[j][1]+A[k][1])/2-a[1],(A[j][2]+A[k][2])/2-a[2]]
   const N=[j,k,k,j].map(i=>{const t=i/sides*2*PI;return [0,1,2].map(q=>e[q]*cos(t)+g[q]*sin(t))})
   face(key,color,[A[j],A[k],B[k],B[j]],m,sides===4?{}:{bend:N})
  }
  if(caps){face(key,color,A,w.map(q=>-q));face(key,color,B,w)}
 }
 const rope=(key,color,a,b,r,sag,n=8,sides=3)=>{
  let p=a
  for(let j=1;j<=n;j++){
   const t=j/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-sag*4*t*(1-t)]
   bar(key,color,p,q,r,sides,r,false);p=q
  }
 }
 // Upright wall from A to B. outline and holes are lists of [t,y], t in metres from A.
 // out is any level vector towards the side that is seen.
 function wall(key,color,A,B,outline,out,{holes=[],back=0,uv=null}={}){
  const L=hypot(B[0]-A[0],B[1]-A[1]),e=[(B[0]-A[0])/L,(B[1]-A[1])/L],side=out[1]*e[0]-out[0]*e[1]<0?-1:1,n=[-e[1]*side,e[0]*side,0]
  const at=(t,y,k=0)=>[A[0]+e[0]*t-n[0]*k,A[1]+e[1]*t-n[1]*k,y]
  const v2=p=>p.map(([a,b])=>new T.Vector2(a,b))
  let o=v2(outline),hs=holes.map(v2)
  if(T.ShapeUtils.isClockWise(o))o=o.reverse()
  hs=hs.map(h=>T.ShapeUtils.isClockWise(h)?h:h.reverse())
  const all=[...o,...hs.flat()]
  face(key,color,all.map(q=>at(q.x,q.y,back)),n,{tris:T.ShapeUtils.triangulateShape(o,hs),uv,known:n})
  return {at,n,e,L}
 }
 // Sides of a hole, from the face of the wall k0 to k1 behind it.
 function reveal(key,color,w,hole,k0,k1){
  const m=hole.reduce((a,q)=>[a[0]+q[0]/hole.length,a[1]+q[1]/hole.length],[0,0])
  hole.forEach((p,j)=>{
   const q=hole[(j+1)%hole.length],P=w.at(p[0],p[1]),Q=w.at(q[0],q[1])
   const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2]
   let nt=q[1]-p[1],ny=p[0]-q[0]
   if(nt*(m[0]-mid[0])+ny*(m[1]-mid[1])<0){nt=-nt;ny=-ny}
   face(key,color,[w.at(p[0],p[1],k0),w.at(q[0],q[1],k0),w.at(q[0],q[1],k1),w.at(p[0],p[1],k1)],[w.e[0]*nt,w.e[1]*nt,ny])
  })
 }
 const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
 // Window or door in a hole [t0,t1,y0,y1] of a wall made by wall(): reveal, casement
 // frame, glazing bars, pane and a dark room behind it.
 function opening(w,[a,b,c,d],{key='white',color=0xdcdad3,deep=.17,frame=0xe4e2da,cols=2,rows=[.68],sill=0x8d8a84,door=null,curtain=0,room=.9,bars=0}={}){
  reveal(key,color,w,rect(a,b,c,d),0,deep)
  const q=(t0,t1,y0,y1,k)=>[w.at(t0,y0,k),w.at(t1,y0,k),w.at(t1,y1,k),w.at(t0,y1,k)]
  const beam=(t0,t1,y0,y1,k0,k1,c=frame,K='timber')=>{
   face(K,c,q(t0,t1,y0,y1,k0),w.n)
   if(k1-k0<.02)return
   const e=w.e
   face(K,c,[w.at(t0,y0,k0),w.at(t0,y0,k1),w.at(t0,y1,k1),w.at(t0,y1,k0)],[-e[0],-e[1],0])
   face(K,c,[w.at(t1,y0,k0),w.at(t1,y0,k1),w.at(t1,y1,k1),w.at(t1,y1,k0)],[e[0],e[1],0])
   face(K,c,[w.at(t0,y1,k0),w.at(t1,y1,k0),w.at(t1,y1,k1),w.at(t0,y1,k1)],[0,0,1])
  }
  const f=.062,g=deep+.045,k=deep-.02
  if(door!==null){
   beam(a,b,d-.07,d,k,g+.03);beam(a,a+.07,c,d-.07,k,g+.03);beam(b-.07,b,c,d-.07,k,g+.03)
   const top=door.top?d-.07-door.top:d-.07,n=door.leaves||2
   for(let j=0;j<n;j++){
    const p=a+.075+(b-a-.15)*j/n,s=a+.075+(b-a-.15)*(j+1)/n-.008
    face('timber',door.color,q(p,s,c+.02,top,g),w.n)
    // Sunk fields and rails of a panelled leaf
    detail(()=>{
     for(const [y0,y1] of door.fields||[[.1,.42],[.5,.92]]){
      const Y0=c+(top-c)*y0,Y1=c+(top-c)*y1
      beam(p+.08,s-.08,Y0,Y0+.035,g-.022,g,door.color);beam(p+.08,s-.08,Y1-.035,Y1,g-.022,g,door.color)
      beam(p+.08,p+.115,Y0,Y1,g-.022,g,door.color);beam(s-.115,s-.08,Y0,Y1,g-.022,g,door.color)
     }
    })
   }
   detail(()=>beam((a+b)/2+.06,(a+b)/2+.19,c+1.02,c+1.05,g-.06,g,0x8e8f8c,'zinc'))
   if(door.top){
    beam(a,b,top,top+.07,k,g+.03)
    face('flat',0x15181a,q(a+.07,b-.07,top+.07,d-.07,g+.35),w.n)
    face('pane',0xffffff,q(a+.07,b-.07,top+.07,d-.07,g),w.n)
   }
   return
  }
  // The room: back wall and four sides, so that the pane has depth.
  const r=g+room
  face('flat',0x1a1c1d,q(a,b,c,d,r),w.n)
  reveal('flat',0x26282a,w,rect(a,b,c,d),g,r)
  if(curtain)face('white',0xb9b5a8,q(a+.05,b-.05,d-(d-c)*curtain,d,g+.09),w.n)
  face('pane',0xffffff,q(a+f,b-f,c+f,d-f,g),w.n)
  beam(a,b,c,c+f,k,g);beam(a,b,d-f,d,k,g);beam(a,a+f,c+f,d-f,k,g);beam(b-f,b,c+f,d-f,k,g)
  for(let j=1;j<cols;j++){const t=a+(b-a)*j/cols;beam(t-.042,t+.042,c+f,d-f,k,g)}
  detail(()=>{for(const y of rows)beam(a+f,b-f,c+(d-c)*y-.022,c+(d-c)*y+.022,k+.012,g)})
  if(bars)detail(()=>{for(let t=a+.09;t<b-.04;t+=.13)bar('sheet',0x3c3a37,w.at(t,c,.06),w.at(t,d,.06),.009,4)})
  if(sill){
   beam(a-.07,b+.07,c-.06,c,-.075,deep,sill,'conc')
   face('conc',sill,[w.at(a-.07,c-.06,-.075),w.at(b+.07,c-.06,-.075),w.at(b+.07,c-.06,.0),w.at(a-.07,c-.06,.0)],[0,0,-1])
  }
 }
 // Tiled roof plane. O is a point of the eave, e the direction along the eave, s up the
 // slope (unit vectors), poly the outline in metres [along,up]. Real courses: each row is
 // a strip whose lower edge stands proud, split into short runs with their own colour.
 function tiled(key,O,e,s,poly,tone,{course=.35,run=.63,lift=.034,phase=.61}={}){
  let n=unit(cross(e,s));if(n[2]<0)n=n.map(q=>-q)
  const P=(a,b,k)=>[0,1,2].map(j=>O[j]+e[j]*a+s[j]*b+n[j]*k)
  const lo=min(...poly.map(q=>q[1])),hi=max(...poly.map(q=>q[1]))
  // left and right end of the outline at height b (the outlines here are convex rows)
  const span=b=>{
   let l=1e9,r=-1e9
   for(let j=0;j<poly.length;j++){
    const [a0,b0]=poly[j],[a1,b1]=poly[(j+1)%poly.length]
    if((b<min(b0,b1)-1e-6)||(b>max(b0,b1)+1e-6))continue
    if(abs(b1-b0)<1e-6){l=min(l,a0,a1);r=max(r,a0,a1);continue}
    const a=a0+(a1-a0)*(b-b0)/(b1-b0);l=min(l,a);r=max(r,a)
   }
   return [l,r]
  }
  const knots=[...new Set(poly.map(q=>q[1]))].sort((a,b)=>a-b)
  const rows=ceil((hi-lo)/course-.02),up=course/.35
  for(let i=0;i<rows;i++){
   const y0=lo+i*course,y1=min(hi,y0+course),cut=[y0,...knots.filter(k=>k>y0+.03&&k<y1-.03),y1]
   for(let c=1;c<cut.length;c++){
    const b0=cut[c-1],b1=cut[c],e0=span(b0+(c===1&&i===0?1e-5:1e-5)),e1=span(b1-1e-5)
    const L=min(e0[0],e1[0]),R=max(e0[1],e1[1]),first=floor(L/run)
    for(let j=first;j*run<R;j++){
     const a0=j*run,a1=a0+run,q=(a,[l,r])=>min(r,max(l,a))
     const p0=q(a0,e0),p1=q(a1,e0),p2=q(a1,e1),p3=q(a0,e1)
     if(p1-p0<.004&&p2-p3<.004)continue
     // Old roofs are never even: every run lies a few millimetres off.
     const w=(noise(i,j,3)-.5)*.014,k0=lift*(1-(b0-y0)/course)+w+.004,k1=lift*(1-(b1-y0)/course)+w*.3+.004
     const color=tone((p0+p1+p2+p3)/4,(b0+b1)/2-lo,i,j)
     const uv=x=>{const a=dot(sub(x,O),e),b=dot(sub(x,O),s);return [a+.042,(i+phase)*.35+(b-y0)/up]}
     face(key,color,[P(p0,b0,k0),P(p1,b0,k0),P(p2,b1,k1),P(p3,b1,k1)],n,{uv})
     if(c===1&&p1-p0>.004)face(key,color,[P(p0,b0,-.03),P(p1,b0,-.03),P(p1,b0,k0),P(p0,b0,k0)],s.map(q=>-q),{shade:[.5,.5,.72,.72],uv:x=>[dot(sub(x,O),e)+.042,(i+phase+.1)*.35]})
    }
   }
  }
  return P
 }
 // Half round caps in a row from a to b.
 function caps(key,color,a,b,r=.115,len=.36,tone=null){
  const l=hypot(...sub(b,a)),n=max(1,round(l/len)),w=unit(sub(b,a)),side=unit(cross(w,[0,0,1])),up=unit(cross(side,w))
  const N=5,arc=(p,q)=>Array.from({length:N+1},(_,j)=>{const t=PI*j/N;return [0,1,2].map(k=>p[k]+side[k]*cos(t)*q+up[k]*(sin(t)*q-.03))})
  for(let j=0;j<n;j++){
   const p=a.map((q,k)=>q+(b[k]-q)*j/n),q=a.map((x,k)=>x+(b[k]-x)*(j+1.06)/n)
   const A=arc(p,r*1.06),B=arc(q,r*.93),c=tone?tone(j,n):color
   for(let k=0;k<N;k++){const t=PI*(k+.5)/N;face(key,c,[A[k],A[k+1],B[k+1],B[k]],[0,1,2].map(m=>side[m]*cos(t)+up[m]*sin(t)))}
   face(key,c,A,w.map(m=>-m),{shade:A.map(()=>.55)})
  }
 }
 // Gutter, half round and open above, from a to b, with its brackets.
 function gutter(a,b,color=0x4a4644,r=.075){
  const w=unit(sub(b,a)),side=unit(cross(w,[0,0,1])),N=6
  const arc=(p,q)=>Array.from({length:N+1},(_,j)=>{const t=PI+PI*j/N;return [p[0]+side[0]*cos(t)*q,p[1]+side[1]*cos(t)*q,p[2]+sin(t)*q]})
  const A=arc(a,r),B=arc(b,r)
  for(let k=0;k<N;k++){
   const t=PI+PI*(k+.5)/N,o=[side[0]*cos(t),side[1]*cos(t),sin(t)]
   face('sheet',color,[A[k],A[k+1],B[k+1],B[k]],o);face('sheet',0x2c2a29,[A[k],A[k+1],B[k+1],B[k]],o.map(q=>-q))
  }
  face('sheet',color,A,w.map(q=>-q));face('sheet',color,B,w)
 }
 // Sheet laid over the ground: g(u,v) gives the terrain, lift the height above it.
 function ground(key,color,g,outline,lift,{step=2.5,skirt=0,tone=null}={}){
  const us=outline.map(q=>q[0]),vs=outline.map(q=>q[1])
  const u0=min(...us),u1=max(...us),v0=min(...vs),v1=max(...vs),n=max(1,ceil((u1-u0)/step)),m=max(1,ceil((v1-v0)/step))
  const clip=(p,k,x,s)=>{
   const out=[]
   p.forEach((a,j)=>{
    const b=p[(j+1)%p.length],da=(a[k]-x)*s,db=(b[k]-x)*s
    if(da>=0)out.push(a)
    if(da*db<0){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
   })
   return out
  }
  const Y=q=>g(q[0],q[1])+(typeof lift==='function'?lift(q[0],q[1]):lift)
  for(let i=0;i<n;i++){
   const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,col=clip(clip(outline,0,a,1),0,b,-1)
   for(let j=0;j<m&&col.length>2;j++){
    const c=v0+(v1-v0)*j/m,d=v0+(v1-v0)*(j+1)/m,p=clip(clip(col,1,c,1),1,d,-1)
    if(p.length<3)continue
    // A bilinear terrain is not flat, so the cell is a fan about its middle.
    const mid=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]
    const t=tone?tone(mid[0],mid[1]):color
    p.forEach((q,k)=>{const r=p[(k+1)%p.length];face(key,t,[[...mid,Y(mid)],[...q,Y(q)],[...r,Y(r)]],[0,0,1],{uv:x=>[x[0],x[1]]})})
   }
  }
  if(skirt)outline.forEach((a,j)=>{
   const b=outline[(j+1)%outline.length],l=hypot(b[0]-a[0],b[1]-a[1]),k=max(1,ceil(l/step))
   const area=outline.reduce((s,q,i)=>{const r=outline[(i+1)%outline.length];return s+q[0]*r[1]-r[0]*q[1]},0)
   const o=[(b[1]-a[1])*(area>0?1:-1),(a[0]-b[0])*(area>0?1:-1),0]
   for(let i=0;i<k;i++){
    const p=[a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k],q=[a[0]+(b[0]-a[0])*(i+1)/k,a[1]+(b[1]-a[1])*(i+1)/k]
    face(key,color,[[...p,Y(p)-skirt],[...q,Y(q)-skirt],[...q,Y(q)],[...p,Y(p)]],o)
   }
  })
 }
 const close=new T.Group();close.name=name+' | near'
 let triangles=0
 function commit(){
  parent.add(close)
  layers.forEach((set,l)=>{for(const [key,b] of set){
   if(!b.i.length)continue
   const g=new T.BufferGeometry(),m=look(key)
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   g.setIndex(b.i);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,m)
   mesh.name=name+' | '+key+(l?' | near':'')
   mesh.castShadow=!m.transparent&&key!=='lamp'&&key!=='asph'&&key!=='grav'&&key!=='grass';mesh.receiveShadow=true
   ;(l?close:parent).add(mesh);triangles+=b.i.length/3
  }})
  for(const set of layers)set.clear()
  return triangles
 }
 const lamp=()=>looks.get('lamp')
 return {face,box,bar,rope,wall,reveal,opening,tiled,caps,gutter,ground,detail,raise,rect,commit,look,lamp,close,near,noise}
}
