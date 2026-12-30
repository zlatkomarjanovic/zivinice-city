// Mesh builder for the places along the magistrala (m18-strip.js, corridor.js, fuel.js).
// Everything a place is made of goes into one geometry per cell, distance level and
// material, with vertex colours and metric UVs on the scans of pbr.js, so the cook can
// export it as it is. A frame puts u to the right along a front, v out of it, y up.
import {softFaces,worthIt} from './soft-box.js'
const {abs,cos,sin,hypot,max,min,round,ceil,floor,PI,atan2}=Math

// name: [scan or preset, options]. A tint of dc is where pbr.js stops scaling the
// scan, so a vertex colour stays the finished colour of the surface.
const LOOKS={
 // powder coated sheet; the painted metal scan is chipped and reads as concrete from 5 m
 sheet:['plastic',{roughness:.46}],
 rib:['metal_corrugated',{roughness:.5,metalness:0}],
 seam:['roof_metal_seam',{roughness:.5,metalness:0}],
 cast:['concrete_weathered',{roughness:.9}],
 conc:['concrete',{roughness:.88}],
 plast:['plaster_painted',{roughness:.9}],
 brick:['brick_hollow',{roughness:.94}],
 tile:['roof_tile_red',{roughness:.86}],
 asph:['asphalt_worn',{roughness:.93}],
 grav:['gravel',{roughness:.96}],
 pave:['paver_grey',{roughness:.88}],
 wood:['wood_planks',{roughness:.9}],
 fabric:['fabric_awning',{roughness:.86}],
 grass:['grass_lawn',{roughness:.95}],
 flat:['plastic',{roughness:.62}],
 zinc:['steel',{roughness:.44}]
}
const SCAN=.7157 // linear value of the tint dc

export function frame(x,z,a,y=0){
 const c=cos(a),s=sin(a)
 return {x,z,a,y,c,s,at:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  local:(X,Z)=>[c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)],
  // the frame of the wall that starts at (u,v), k quarter turns further round the corner
  turn:(u,v,k)=>frame(x+c*u-s*v,z+s*u+c*v,a-k*PI/2,y),
  lift:h=>frame(x,z,a,y+h)}
}
// Frame of a front from its left to its right corner, seen from outside.
export const front=(A,B,y=0)=>frame(A[0],A[1],atan2(B[1]-A[1],B[0]-A[0]),y)
export const area=p=>p.reduce((s,[x,z],i)=>{const [a,b]=p[(i+1)%p.length];return s+x*b-a*z},0)/2
// Corners of an outline in the order in which its walls run from left to right.
export const outward=p=>area(p)<0?p:[...p].reverse()
export function inside(p,x,z){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}
 return hit
}

export function builder(city,name,{range=1100,near=170,atlas=2048,baked=null}={}){
 // The 69 halls and the log yard have one budget of triangles (test-roadside.mjs): it goes into round
 // logs and posts there, the boxes keep their plain edges.
 const works=range>1200
 const {T,D,scene,pbr}=city
 const cells=new Map(),looks=new Map(),tone=new T.Color(),tones=new Map()
 let cell=null,layer=0
 const linear=c=>{
  if(!tones.has(c)){tone.setHex(c);tones.set(c,[tone.r,tone.g,tone.b])}
  return tones.get(c)
 }
 function look(key){
  if(looks.has(key))return looks.get(key)
  let m
  if(key==='pane')m=pbr?.get?pbr.get('glass_dark'):new T.MeshStandardMaterial({color:0x151e23,roughness:.05,metalness:0,transparent:true,opacity:.7,depthWrite:false})
  else if(key==='shop')m=pbr?.get?pbr.get('glass',{opacity:.3}):new T.MeshStandardMaterial({color:0x8ea4ae,roughness:.05,metalness:0,transparent:true,opacity:.3,depthWrite:false})
  else if(key==='lamp')m=new T.MeshStandardMaterial({color:0x6e6a62,roughness:.6,metalness:0,emissive:0xffefd2,emissiveIntensity:.12})
  else if(key==='sign'||key==='cut'){
   m=new T.MeshStandardMaterial({map:board,roughness:.5,metalness:0,emissive:0xffffff,emissiveMap:board,emissiveIntensity:0})
   if(key==='cut'){m.alphaTest=.5;m.side=T.DoubleSide}
  }else{
   const [scan,opts]=LOOKS[key],textured=!!pbr?.index?.[scan]
   m=pbr?.get?pbr.get(scan,{color:textured?0xdcdcdc:0xffffff,scale:1,...opts}):new T.MeshStandardMaterial({roughness:opts.roughness,metalness:0})
   m.vertexColors=true
   looks.set(key,m);m.userData.scale=textured?1/SCAN:1
   return m
  }
  looks.set(key,m)
  return m
 }

 // ---- signs ---------------------------------------------------------------------
 // One canvas for all lettering of a builder. A picture is painted once and may be
 // used on several boards.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=atlas
 const pen=canvas.getContext('2d'),board=new T.CanvasTexture(canvas),pictures=new Map()
 board.colorSpace=T.SRGBColorSpace;board.anisotropy=8
 // rows of pictures; each goes on the row where it leaves the least height unused
 const rows=[];let foot=2
 const real=!!pen.beginPath // the checks run with a stub that can only fill
 function paint(key,w,h,draw){
  if(pictures.has(key))return key
  let row=rows.filter(q=>q.h>=h&&q.h<h*1.7+12&&q.x+w+2<=atlas).sort((a,b)=>a.h-b.h)[0]
  if(!row&&foot+h+2>atlas)row=rows.filter(q=>q.h>=h&&q.x+w+2<=atlas).sort((a,b)=>a.h-b.h)[0]
  if(!row){
   if(foot+h+2>atlas)throw Error(name+': sign atlas is full at '+key)
   rows.push(row={x:2,y:foot,h});foot+=h+4
  }
  const px=row.x,py=row.y
  row.x+=w+4
  if(real){pen.save();pen.beginPath();pen.rect(px,py,w,h);pen.clip();pen.translate(px,py);draw(pen,w,h);pen.restore()}
  pictures.set(key,[px/atlas,1-(py+h)/atlas,(px+w)/atlas,1-py/atlas])
  return key
 }
 // Lettering that fills the given box, whatever the width of the installed font is.
 function text(g,s,x,y,w,h,{fill='#fff',font='900 {}px Arial, sans-serif',align='center',stroke=null,line=.1}={}){
  const size=h*1.32
  g.font=font.replace('{}',size);g.textBaseline='alphabetic';g.textAlign='left';g.lineJoin='round'
  const m=g.measureText(s),k=min(1.35,w/max(1,m.width)),wide=m.width*k
  g.save();g.translate(align==='left'?x:align==='right'?x+w-wide:x+(w-wide)/2,y+h);g.scale(k,1)
  if(stroke){g.strokeStyle=stroke;g.lineWidth=size*line;g.strokeText(s,0,0)}
  if(fill){g.fillStyle=fill;g.fillText(s,0,0)}
  g.restore()
 }

 // ---- geometry --------------------------------------------------------------------
 function at(key,x,z,y=0){
  if(baked?.has(key)){cell=null;return}
  if(!cells.has(key))cells.set(key,{x,y,z,parts:[new Map(),new Map()]})
  cell=cells.get(key)
 }
 const detail=(on,f)=>{const old=layer;layer=on?1:0;f();layer=old}
 function batch(key){
  const m=cell.parts[layer]
  if(!m.has(key))m.set(key,{p:[],n:[],uv:[],c:[],i:[]})
  return m.get(key)
 }
 // Corners run counterclockwise seen from the side that is looked at. uv: null takes
 // metres along the surface, or four pairs.
 function face(key,color,f,pts,uv=null,shade=null,bend=null){
  if(!cell)return
  const b=batch(key),base=b.p.length/3,[p,q,,r]=pts.length>3?pts:[pts[0],pts[1],0,pts[2]]
  const e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],g=[r[0]-p[0],r[1]-p[1],r[2]-p[2]]
  let nx=e[1]*g[2]-e[2]*g[1],ny=e[2]*g[0]-e[0]*g[2],nz=e[0]*g[1]-e[1]*g[0]
  const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
  const col=linear(color),k=look(key).userData.scale||1,flat=abs(ny)>.72
  const t=hypot(nx,nz)||1,tx=nz/t,tz=-nx/t
  for(let j=0;j<pts.length;j++){
   const [u,y,v]=pts[j]
   b.p.push(f.x+f.c*u-f.s*v-cell.x,f.y+y-cell.y,f.z+f.s*u+f.c*v-cell.z)
   const [X,Y,Z]=bend?bend[j]:[nx,ny,nz]
   b.n.push(f.c*X-f.s*Z,Y,f.s*X+f.c*Z)
   if(uv)b.uv.push(uv[j][0],uv[j][1]);else if(flat)b.uv.push(u,v);else b.uv.push(u*tx+v*tz,y)
   const s=k*(shade?shade[j]:1)
   b.c.push(min(1,col[0]*s),min(1,col[1]*s),min(1,col[2]*s))
  }
  for(let j=2;j<pts.length;j++)b.i.push(base,base+j-1,base+j)
 }
 // u and v are the middle, y the underside. open leaves out faces nobody can see.
 function box(key,color,f,u,y,v,w,h,d,{r=0,open='',soft}={}){
  if(!cell||!(w>0&&h>0&&d>0))return
  const g=r?frame(...f.at(u,v),f.a-r,f.y):f,a=r?0:u,b=r?0:v
  // Whatever stands within reach of a visitor has broken edges.
  if(soft!==0&&!works&&y<2.5&&open.length<3&&!/^(pane|shop|sign|cut|asph|grass|grav|pave)$/.test(key)&&worthIt(w,h,d)){
   const side={f:'z+',b:'z-',r:'x+',l:'x-',t:'y+',u:'y-'}
   for(const q of softFaces(w,h,d,soft,[...open].map(k=>side[k])))face(key,color,g,q.p.map(([i,j,k])=>[a+i,y+h/2+j,b+k]),null,null,q.n)
   return
  }
  const l=a-w/2,m=a+w/2,n=b-d/2,o=b+d/2,t=y+h
  if(!open.includes('f'))face(key,color,g,[[l,y,o],[m,y,o],[m,t,o],[l,t,o]])
  if(!open.includes('b'))face(key,color,g,[[m,y,n],[l,y,n],[l,t,n],[m,t,n]])
  if(!open.includes('r'))face(key,color,g,[[m,y,o],[m,y,n],[m,t,n],[m,t,o]])
  if(!open.includes('l'))face(key,color,g,[[l,y,n],[l,y,o],[l,t,o],[l,t,n]])
  if(!open.includes('t'))face(key,color,g,[[l,t,o],[m,t,o],[m,t,n],[l,t,n]])
  if(!open.includes('u'))face(key,color,g,[[l,y,n],[m,y,n],[m,y,o],[l,y,o]])
 }
 // Round or square bar between two points of a frame.
 function bar(key,color,f,a,b,r,sides=6,r2=r){
  if(!cell)return
  if(sides>4&&min(a[1],b[1])<3.2)sides=max(sides,works||max(r,r2)<.06?8:12) // round means round where a visitor stands next to it
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d);if(l<.001)return
  const w=d.map(q=>q/l),s=abs(w[1])>.9?[1,0,0]:[0,1,0]
  let e=[w[1]*s[2]-w[2]*s[1],w[2]*s[0]-w[0]*s[2],w[0]*s[1]-w[1]*s[0]];const m=hypot(...e);e=e.map(q=>q/m)
  const g=[w[1]*e[2]-w[2]*e[1],w[2]*e[0]-w[0]*e[2],w[0]*e[1]-w[1]*e[0]]
  const ring=(p,q)=>Array.from({length:sides},(_,j)=>{const t=(j+(sides===4?.5:0))/sides*2*PI,x=cos(t)*q*(sides===4?1.414:1),y=sin(t)*q*(sides===4?1.414:1);return [p[0]+e[0]*x+g[0]*y,p[1]+e[1]*x+g[1]*y,p[2]+e[2]*x+g[2]*y]})
  const A=ring(a,r),B=ring(b,r2)
  for(let j=0;j<sides;j++){const k=(j+1)%sides;const out=[j,k,k,j].map(i=>{const t=i/sides*2*PI;return [0,1,2].map(q=>e[q]*cos(t)+g[q]*sin(t))});face(key,color,f,[A[j],A[k],B[k],B[j]],null,null,sides===4?null:out)}
  if(sides>3||r2>.02)face(key,color,f,B)
  if((sides>3||r>.02)&&!(w[1]>.9&&a[1]<.2))face(key,color,f,[...A].reverse()) // nobody looks under a post that stands
 }
 const post=(key,color,f,u,y,v,r,h,sides=10,r2=r)=>bar(key,color,f,[u,y,v],[u,y+h,v],r,sides,r2)
 // Wall in the plane v with rectangular openings [u0,u1,y0,y1] and their reveals.
 function wall(key,color,f,u0,u1,y0,y1,v=0,holes=[],deep=.16,inner=color){
  const cut=(list,a,b)=>[...new Set([a,b,...list.filter(q=>q>a+.001&&q<b-.001)])].sort((p,q)=>p-q)
  const Y=cut(holes.flatMap(h=>[h[2],h[3]]),y0,y1)
  for(let j=1;j<Y.length;j++){
   const m=(Y[j]+Y[j-1])/2,row=holes.filter(h=>h[2]<m&&h[3]>m).sort((p,q)=>p[0]-q[0])
   let u=u0
   for(const h of [...row,[u1,u1]]){if(h[0]-u>.001)face(key,color,f,[[u,Y[j-1],v],[h[0],Y[j-1],v],[h[0],Y[j],v],[u,Y[j],v]]);u=max(u,h[1])}
  }
  for(const [a,b,c,d] of holes){
   const w=v-deep
   face(key,inner,f,[[a,c,v],[a,c,w],[a,d,w],[a,d,v]])
   face(key,inner,f,[[b,c,w],[b,c,v],[b,d,v],[b,d,w]])
   face(key,inner,f,[[a,d,v],[a,d,w],[b,d,w],[b,d,v]])
   if(c>y0+.02)face(key,inner,f,[[a,c,w],[a,c,v],[b,c,v],[b,c,w]])
  }
 }
 // The dark room behind a window, or a lit one behind a shop front.
 function room(f,a,b,c,d,v,deep=.7,tones=[0x15181b,0x1b1f22,0x24282a]){
  const w=v-deep,[back,side,floorTone]=tones
  face('flat',back,f,[[a,c,w],[b,c,w],[b,d,w],[a,d,w]])
  face('flat',side,f,[[a,c,v],[a,c,w],[a,d,w],[a,d,v]])
  face('flat',side,f,[[b,c,w],[b,c,v],[b,d,v],[b,d,w]])
  face('flat',side,f,[[a,d,w],[b,d,w],[b,d,v],[a,d,v]])
  face('flat',floorTone,f,[[a,c,v],[b,c,v],[b,c,w],[a,c,w]])
 }
 // Frame, bars, pane and room of one opening. cols and rows divide the glass.
 function window_(f,[a,b,c,d],v,{cols=2,rows=1,color=0x2b2e31,bar:t=.06,set=.11,pane='pane',deep=.7,tones,sill=0,split=null,plain=false}={}){
  const g=v-set,W=b-a,H=d-c,m=(a+b)/2
  // plain: a dark ground behind the pane, for the many windows of a workshop
  if(plain)face('flat',0x1d2225,f,[[a,c,g-.05],[b,c,g-.05],[b,d,g-.05],[a,d,g-.05]]);else room(f,a,b,c,d,g-.02,deep,tones)
  face(pane,0xffffff,f,[[a,c,g],[b,c,g],[b,d,g],[a,d,g]])
  const soft=plain?0:undefined
  box('flat',color,f,m,c,g+.02,W,t,.07,{open:'b',soft});box('flat',color,f,m,d-t,g+.02,W,t,.07,{open:'b',soft})
  for(const u of [a+t/2,b-t/2])box('flat',color,f,u,c+t,g+.02,t,H-2*t,.07,{open:'btu'})
  const bars=()=>{
  for(let j=1;j<cols;j++)box('flat',color,f,a+W*j/cols,c+t,g+.02,t*.9,H-2*t,.06,{open:'btu'})
  for(const y of split||Array.from({length:rows-1},(_,j)=>c+H*(j+1)/rows))box('flat',color,f,m,y-t*.4,g+.02,W-2*t,t*.8,.055,{open:'blr'})
  }
  if(plain)detail(true,bars);else bars()
  if(sill)box('sheet',sill,f,m,c-.05,v-.02,W+.12,.05,.2,{soft})
 }
 // Flat extruded outline [[u,v],...].
 function slab(key,color,f,p,y0,y1,{top=true,sides=true,under=false,topKey=key,topColor=color}={}){
  const q=area(p)<0?p:[...p].reverse()
  if(sides)q.forEach(([a,b],j)=>{const [c,d]=q[(j+1)%q.length];face(key,color,f,[[a,y0,b],[c,y0,d],[c,y1,d],[a,y1,b]])})
  if(!top&&!under)return
  const v2=q.map(([a,b])=>new T.Vector2(a,b))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(v2,[])){
   const t=[q[a],q[b],q[c]],up=area(t)>0?[t[0],t[2],t[1]]:t
   if(top)face(topKey,topColor,f,up.map(([u,v])=>[u,y1,v]))
   if(under)face(key,color,f,[...up].reverse().map(([u,v])=>[u,y0,v]))
  }
 }
 function sign(f,key,u,y,v,w,h,{cut=false,back=null,tilt=0}={}){
  const [a,b,c,d]=pictures.get(key)
  if(back!==null)box('sheet',back,f,u,y,v-.05,w,h,.09)
  face(cut?'cut':'sign',0xffffff,f,[[u-w/2,y,v],[u+w/2,y,v],[u+w/2,y+h,v-tilt],[u-w/2,y+h,v-tilt]],[[a,b],[c,b],[c,d],[a,d]])
 }

 // ---- goods and street furniture ------------------------------------------------------
 let seed=7919
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const reseed=n=>{seed=(n>>>0)+7919}
 // One pallet with what lies on it. The kinds are the ones that stand in these yards.
 function pallet(f,u,v,kind,{r=0,h=0,y=0}={}){
  const g=frame(...f.at(u,v),f.a-r,f.y+y),w=1.2,d=1
  for(const x of [-.52,0,.52])box('wood',0x8a6f4d,g,x,0,0,.1,.1,d,{open:'u',soft:0})
  box('wood',0x9b7d57,g,0,.1,0,w,.035,d,{open:'u',soft:0})
  const top=.135
  if(kind==='wrap'){
   const H=h||1.5
   box('flat',0xe4e8e8,g,0,top,0,1.14,H,.96,{open:'u'})
   for(let k=1;k<4;k++)box('flat',0xcfd6d8,g,0,top+H*k/4,0,1.155,.02,.975,{open:'tu'})
  }else if(kind==='blocks'){
   const n=max(2,round((h||.95)/.2)),c=[0x9a9c9c,0x8d8a85,0xa79c8c,0x83645c][floor(rand()*4)]
   for(let k=0;k<n;k++)for(const s of [-1,1])box('conc',c,g,s*.285,top+k*.2,0,.555,.19,.93+.03*(k%2),{open:'u',soft:0})
  }else if(kind==='bags'){
   const n=max(3,round((h||.8)/.15))
   for(let k=0;k<n;k++)for(const s of [-1,1])box('fabric',k%2?0xdcdad2:0xcfccc2,g,k%2?0:s*.29,top+k*.15,k%2?s*.24:0,k%2?1.1:.55,.14,k%2?.46:.92,{open:'u',soft:.045})
  }else if(kind==='tiles'){
   const c=[0x9b4a36,0x5b3b33,0x7a7f84][floor(rand()*3)]
   for(let k=0;k<5;k++)for(let j=-2;j<=2;j++)box('conc',c,g,j*.225,top+k*.2,0,.2,.19,.9,{open:'u',soft:0})
  }else if(kind==='boards'){
   for(let k=0;k<(h?round(h/.13):6);k++)box('wood',k%2?0xc7a26d:0xb48f5c,g,0,top+k*.13,0,1.16,.1,2.2,{open:'u',soft:0})
  }else for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2)post('sheet',kind==='drums'?0x274f86:0xb9bdbf,g,j*.29,top,k*.24,.235,.86,10)
 }
 const goods=(f,u0,u1,v,kinds,{gap=1.45,double=.4,skip=.12,r=0}={})=>{
  for(let u=u0+.6;u<=u1-.6;u+=gap){
   if(rand()<skip)continue
   const kind=kinds[floor(rand()*kinds.length)]
   pallet(f,u+(rand()-.5)*.2,v+(rand()-.5)*.22,kind,{r:r+(rand()-.5)*.14})
   if(rand()<double&&kind!=='drums')pallet(f,u+(rand()-.5)*.1,v+(rand()-.5)*.1,kind,{r:r+(rand()-.5)*.1,y:kind==='boards'?.95:kind==='wrap'?1.64:kind==='bags'?.9:1.1})
  }
 }
 // Fence of posts, rails and bars between two points, laid over the ground.
 function fence(level,A,B,{h=1.8,color=0x33383a,kind='mesh',base=0,step=2.5,gate=null,wire=.21}={}){
  const L=hypot(B[0]-A[0],B[1]-A[1]),n=max(1,round(L/step)),dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L
  const F=frame(A[0],A[1],atan2(dz,dx),0),y=u=>level(A[0]+dx*u,A[1]+dz*u)
  for(let i=0;i<=n;i++){
   const u=L*i/n
   if(gate&&u>gate[0]+.01&&u<gate[1]-.01)continue
   box('sheet',color,F,u,y(u)-.25,0,.06,h+base+.27,.06,{open:'u'})
   if(i===n)break
   const w=L*(i+1)/n
   if(gate&&w>gate[0]+.01&&u<gate[1]-.01)continue
   const a=y(u)+base,b=y(w)+base
   if(base)for(const s of [-1,1])face('conc',0xb3b0a8,F,(s>0?[[u,a-base-.3,.1],[w,b-base-.3,.1],[w,b,.1],[u,a,.1]]:[[w,b-base-.3,-.1],[u,a-base-.3,-.1],[u,a,-.1],[w,b,-.1]]))
   if(base)face('conc',0xbdbab2,F,[[u,a,.1],[w,b,.1],[w,b,-.1],[u,a,-.1]])
   const rails=kind==='bars'?[.14,h-.14]:[.06,h*.5,h-.04]
   for(const t of rails)bar('sheet',color,F,[u,a+t,0],[w,b+t,0],kind==='bars'?.022:.011,4)
   const m=kind==='bars'?round((w-u)/.135):round((w-u)/wire)
   detail(true,()=>{for(let k=1;k<m;k++){const t=k/m,x=u+(w-u)*t,q=a+(b-a)*t;box('sheet',color,F,x,q+.05,0,kind==='bars'?.026:.009,h-.08,kind==='bars'?.026:.009,{open:'tu'})}})
   if(kind==='mesh')detail(true,()=>{for(let t=.05+wire;t<h-.1;t+=wire)bar('sheet',color,F,[u,a+t,0],[w,b+t,0],.0045,3)})
  }
 }
 // Two post board of the roadside, face towards +v of the frame.
 function billboard(f,key,w,h,{y=1.35,color=0x9da2a4,rear=0x8d9294,legs=.36,back=null}={}){
  for(const s of [-1,1])box('sheet',color,f,s*w*legs,-.4,-.09,.1,y+h+.4,.1,{open:'u'})
  box('sheet',rear,f,0,y,-.03,w,h,.05)
  for(const [u,q,a,b] of [[0,y-.05,w+.1,.05],[0,y+h,w+.1,.05],[-w/2-.025,y,.05,h],[w/2+.025,y,.05,h]])box('sheet',0xc9cccc,f,u,q,-.02,a,b,.09,{soft:0})
  sign(f,key,0,y+.02,.004,w-.04,h-.04)
  if(back){const g=f.turn(0,-.066,2);sign(g,back,0,y+.02,.004,w-.04,h-.04)}
 }
 // Box trailer with chassis, axles, doors and mudguards. Nose towards +v.
 function trailer(f,{color=0x2e5f9e,ends=0x8f2a2a,length=13.4,key=null}={}){
  const L=length,w=2.5,b=1.12
  box('fabric',color,f,0,b,0,w,2.72,L)
  for(const s of [-1,1])box('sheet',ends,f,0,b-.05,s*(L/2+.02),w+.04,2.82,.06)
  box('sheet',0x24282b,f,0,.86,0,1.05,.26,L-.5)
  for(let k=0;k<3;k++){const v=-L/2+2.1+k*1.31;for(const s of [-1,1]){bar('flat',0x17191a,f,[s*1.22,.5,v],[s*.9,.5,v],.5,14);bar('zinc',0xb9bdbf,f,[s*1.235,.5,v],[s*1.2,.5,v],.24,10)}}
  for(const s of [-1,1]){box('sheet',0x565b5e,f,s*.7,0,L/2-2.7,.14,.9,.14);box('sheet',0x3a3e41,f,s*.95,.32,L/2-6.2,.09,.5,3.4)}
  box('sheet',0x1f2224,f,0,.42,-L/2-.02,2.3,.12,.1);for(const s of [-1,1])box('flat',0xa3221e,f,s*.95,.6,-L/2-.04,.34,.12,.05)
  if(key)for(const s of [-1,1]){const g=f.turn(0,0,s);sign(g,key,0,b+.7,w/2+.012,min(7.4,L*.55),1.35)}
 }

 // ---- result ----------------------------------------------------------------------
 const groups=[],glowing=[]
 let triangles=0
 function commit(parent=scene){
  board.needsUpdate=true
  for(const [key,c] of cells){
   const root=new T.Group(),close=new T.Group()
   root.name=name+' | '+key;close.name=name+' | '+key+' | near'
   root.position.set(c.x,c.y,c.z);root.add(close);parent.add(root)
   let r=0
   c.parts.forEach((m,j)=>{for(const [k,b] of m){
    if(!b.i.length)continue
    const g=new T.BufferGeometry(),mat=look(k)
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    if(mat.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
    g.setIndex(b.i);g.computeBoundingSphere()
    const mesh=new T.Mesh(g,mat),solid=!mat.transparent&&k!=='lamp'
    mesh.name=root.name+' | '+k;mesh.castShadow=solid&&!(k==='asph'||k==='grav');mesh.receiveShadow=true
    ;(j?close:root).add(mesh);r=max(r,g.boundingSphere.center.length()+g.boundingSphere.radius);triangles+=b.i.length/3
   }})
   groups.push({root,close,x:c.x,z:c.z,r})
   c.parts=null
  }
  for(const k of ['lamp','sign','cut'])if(looks.has(k))glowing.push([looks.get(k),k==='lamp'?.12:0,k==='lamp'?2.1:.42])
  return {triangles,cells:groups.length}
 }
 function tick(x,z,alt=0){
  const n=max(0,min(1,D.market?.night?.()??0))
  for(const [m,day,dark] of glowing)m.emissiveIntensity=day+(dark-day)*n
  for(const g of groups){
   const d=max(0,hypot(x-g.x,z-g.z)-g.r)
   g.root.visible=hypot(d,alt)<range;g.close.visible=hypot(d,alt)<near
  }
 }
 return {frame,front,at,detail,face,box,bar,post,wall,room,window:window_,slab,sign,paint,text,uv:key=>pictures.get(key),pallet,goods,fence,billboard,trailer,rand,reseed,commit,tick,look,groups}
}
