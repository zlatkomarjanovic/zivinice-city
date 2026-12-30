// Mesh builder for the buildings around the Sebilj court. All faces of one
// finish go into one buffer, so a whole building costs one draw per finish.
// Coordinates are those of the promenade: s along it, v across it, metres.
// The group turns them into the world, therefore local x is s and z is -v.
import {addFixture} from './fixture-lights.js'
const A=Math.atan2(6.78,2.61),C=Math.cos(A),S=Math.sin(A)
export const court=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
const {hypot,cos,sin,PI}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
// The scans bring the grain and the relief, the colour is the measured one.
// Divided by its own mean a scan no longer changes the colour of the paint.
const finishes={
 plaster:{scan:'plaster_painted',normal:.5,mean:[.407,.366,.351],relief:true,rough:.92},
 stone:{scan:'concrete',normal:.7,mean:[.172,.163,.146]},
 brick:{scan:'brick_red',normal:.7,mean:[.155,.1,.083]},
 shingle:{scan:'asphalt_fresh',normal:1.1,mean:[.059,.062,.062]},
 tiles:{scan:'roof_tile_red',normal:1.15,relief:true,rough:.8},
 rib:{scan:'metal_corrugated',normal:1,relief:true,rough:.6},
 // Powder coated profiles: the scans show chipped paint, this is smooth.
 metal:{rough:.45},
 wood:{scan:'wood_painted',normal:.6,relief:true,rough:.7},
 // Cloth of parasols and awnings, glazed or quarry floor tiles, block paving.
 cloth:{rough:.95},
 tile:{scan:'tile_porcelain',normal:.6,mean:[.238,.219,.179]},
 paver:{scan:'paver_grey',normal:.7,mean:[.243,.202,.163]}
}
const store=new WeakMap()
// Vertex colour of a lit pane: the streamed town takes the hue of the glow from it.
export const litTone=0x382e22
function materials(city){
 const owner=city.pbr||city.scene
 if(store.has(owner))return store.get(owner)
 const {T,pbr}=city,made=new Map()
 const get=key=>{
  if(made.has(key))return made.get(key)
  let m
  const f=finishes[key]
  // Dark film or a dark room far behind: an opaque dielectric that mirrors.
  if(key==='film')m=new T.MeshStandardMaterial({roughness:.09,metalness:0,envMapIntensity:1.15})
  else if(key==='glass'){
   m=new T.MeshStandardMaterial({color:0x3c484a,roughness:.05,metalness:0,transparent:true,opacity:.42,depthWrite:false,envMapIntensity:1.4})
   made.set(key,m);m.name='centre-glass';return m
  }else if(key==='room')m=new T.MeshStandardMaterial({roughness:.95,metalness:0,emissive:0xffe2b8,emissiveIntensity:.035})
  // Rooms where somebody is at home: a warm pane that is dark by day (finish() follows the evening).
  else if(key==='litA'||key==='litB'){
   m=new T.MeshStandardMaterial({roughness:.3,metalness:0,envMapIntensity:.9,emissive:key==='litA'?0xecbd84:0xc8935c,emissiveIntensity:0})
   m.vertexColors=true;m.name=key==='litA'?'lit_warm':'lit_dim';made.set(key,m);return m
  }
  // Outdoor lanterns and shop tubes: pale glass by day, a lamp in the evening.
  else if(key==='litLamp'||key==='litTube'){
   m=new T.MeshStandardMaterial({roughness:.35,metalness:0,emissive:key==='litLamp'?0xffc887:0xfff0d2,emissiveIntensity:0})
   m.vertexColors=true;m.name=key==='litLamp'?'lit_lantern':'lit_tube';made.set(key,m);return m
  }
  else if(key==='globe')m=new T.MeshStandardMaterial({roughness:.35,metalness:0,emissive:0xffe6c2,emissiveIntensity:.5})
  else if(f&&pbr?.has?.(f.scan)){
   // The odd scale keeps this copy apart in the cache of the library.
   m=pbr.get(f.scan,{scale:1.0011,normalScale:f.normal,metalness:0,roughness:f.rough??1})
   if(f.relief)m.map=null
   else if(f.mean)m.color.setRGB(...f.mean.map(v=>1/v))
  }else m=new T.MeshStandardMaterial({roughness:f?.rough??.8,metalness:0})
  m.vertexColors=true;m.name='centre-'+key
  made.set(key,m)
  return m
 }
 store.set(owner,get)
 return get
}
export function builder(city,name,{atlasWidth=2048,atlasHeight=1024}={}){
 const {T}=city,bags=new Map(),tints=new Map(),get=materials(city)
 const root=new T.Group();root.name=name
 root.position.set(94.635,0,-437.2);root.rotation.y=-A
 const rgb=hex=>{let c=tints.get(hex);if(!c){const k=new T.Color(hex);tints.set(hex,c=[k.r,k.g,k.b])}return c}
 const bag=k=>{let b=bags.get(k);if(!b)bags.set(k,b={p:[],n:[],c:[],t:[],i:[]});return b}
 const base=(s,v)=>city.ground(...court(s,v))+.284
 // Flat polygon, corners counter-clockwise seen from outside. The texture
 // axes are the level line and the steepest line of the plane, in metres.
 function poly(mat,pts,col,{holes=[],tint,uv}={}){
  let n=[0,0,0]
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length]
   n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])
  }
  if(hypot(...n)<1e-7)return
  n=unit(n)
  const t=Math.abs(n[1])>.9999?[1,0,0]:unit(cross([0,1,0],n)),u=cross(n,t)
  const b=bag(mat),at=b.p.length/3,c=rgb(col),all=[pts,...holes].flat()
  all.forEach((p,i)=>{
   const k=tint?tint(p):1
   b.p.push(...p);b.n.push(...n);b.c.push(c[0]*k,c[1]*k,c[2]*k)
   uv?b.t.push(...uv[i]):b.t.push(dot(p,t),dot(p,u))
  })
  if(pts.length===3&&!holes.length)b.i.push(at,at+1,at+2)
  else if(pts.length===4&&!holes.length)b.i.push(at,at+1,at+2,at,at+2,at+3)
  else{
   const flat=l=>l.map(p=>new T.Vector2(dot(p,t),dot(p,u)))
   for(const [i,j,k] of T.ShapeUtils.triangulateShape(flat(pts),holes.map(flat))){
    const m=cross(sub(all[j],all[i]),sub(all[k],all[i]))
    b.i.push(at+i,...(dot(m,n)>0?[at+j,at+k]:[at+k,at+j]))
   }
  }
 }
 const point=(s,v,y)=>[s,y,-v]
 // Upright or lying body between two points with a rectangular section.
 function beam(mat,a,b,w,h,col,skip=''){
  const d=unit(sub(b,a))
  let x=cross(d,[0,1,0]);x=hypot(...x)<1e-4?[1,0,0]:unit(x)
  const y=cross(x,d),at=(e,i,k)=>e.map((q,j)=>q+x[j]*i*w/2+y[j]*k*h/2)
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){
   const [p,q]=ring[i],[r,t]=ring[(i+1)%4]
   poly(mat,[at(a,p,q),at(a,r,t),at(b,r,t),at(b,p,q)].reverse(),col)
  }
  if(!skip.includes('a'))poly(mat,ring.map(q=>at(a,...q)),col)
  if(!skip.includes('b'))poly(mat,ring.map(q=>at(b,...q)).reverse(),col)
 }
 // Round pipe along a list of points.
 function pipe(mat,pts,r,col,n=8){
  const b=bag(mat),c=rgb(col)
  const rings=pts.map((p,i)=>{
   const d=unit(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]))
   const x=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),at=b.p.length/3
   for(let k=0;k<=n;k++){
    const a=k*2*PI/n,q=x.map((v,j)=>v*cos(a)+y[j]*sin(a))
    b.p.push(...p.map((v,j)=>v+q[j]*r));b.n.push(...q);b.c.push(...c);b.t.push(k/n*2*PI*r,i)
   }
   return at
  })
  for(let i=1;i<rings.length;i++)for(let k=0;k<n;k++){
   const p=rings[i-1]+k,q=rings[i]+k
   b.i.push(p,p+1,q,q,p+1,q+1)
  }
 }
 // Curved surface from rows of points with their own normals.
 function grid(mat,P,N,col,tint){
  const b=bag(mat),c=rgb(col),at=b.p.length/3,w=P[0].length
  P.forEach((row,i)=>row.forEach((p,j)=>{
   const k=tint?tint(i,j):1
   b.p.push(...p);b.n.push(...N[i][j]);b.c.push(c[0]*k,c[1]*k,c[2]*k);b.t.push(j*.1,i*.1)
  }))
  for(let i=1;i<P.length;i++)for(let j=1;j<w;j++){
   const a=at+(i-1)*w+j-1,q=[a,a+1,a+w+1,a+w],pt=k=>b.p.slice(k*3,k*3+3)
   for(const [x,y,z] of [[0,1,2],[0,2,3]]){
    const A=pt(q[x]),B=pt(q[y]),D=pt(q[z]),n=cross(sub(B,A),sub(D,A)),l=hypot(...n);if(l<1e-10)continue
    dot(n,b.n.slice(q[x]*3,q[x]*3+3))+dot(n,b.n.slice(q[z]*3,q[z]*3+3))>0?b.i.push(q[x],q[y],q[z]):b.i.push(q[x],q[z],q[y])
   }
  }
 }
 // Roof plane with a real edge: the sheet, its underside and the verge.
 function roof(mat,pts,col,{thick=.09,edge=0x3a2c2a,under=0x5a4b45,tint}={}){
  poly(mat,pts,col,{tint})
  const low=pts.map(p=>[p[0],p[1]-thick,p[2]])
  poly('plaster',[...low].reverse(),under)
  pts.forEach((p,i)=>{
   const j=(i+1)%pts.length
   poly('metal',[p,low[i],low[j],pts[j]],edge)
  })
 }
 // A row of folded tiles over a ridge or a hip.
 const cap=(a,b,col,w=.24)=>beam('metal',a,b,w,.1,col)
 // Front with its own axes: u to the right along the wall seen from
 // outside, h up from y, d out of the wall.
 function front(s0,v0,ns,nv,y){
  const at=(u,h,d=0)=>[s0-nv*u+ns*d,y+h,-(v0+ns*u+nv*d)]
  const rect=(mat,u0,u1,h0,h1,d,col,o)=>poly(mat,[at(u0,h0,d),at(u1,h0,d),at(u1,h1,d),at(u0,h1,d)],col,o)
  // Lying slab face, up or down.
  const slab=(mat,u0,u1,d0,d1,h,col,down)=>{
   const p=[at(u0,h,d1),at(u1,h,d1),at(u1,h,d0),at(u0,h,d0)]
   poly(mat,down?p.reverse():p,col)
  }
  function box(mat,u0,u1,h0,h1,d0,d1,col,skip='k'){
   rect(mat,u0,u1,h0,h1,d1,col)
   if(!skip.includes('k'))poly(mat,[at(u1,h0,d0),at(u0,h0,d0),at(u0,h1,d0),at(u1,h1,d0)],col)
   if(!skip.includes('l'))poly(mat,[at(u0,h0,d0),at(u0,h0,d1),at(u0,h1,d1),at(u0,h1,d0)],col)
   if(!skip.includes('r'))poly(mat,[at(u1,h0,d1),at(u1,h0,d0),at(u1,h1,d0),at(u1,h1,d1)],col)
   if(!skip.includes('t'))slab(mat,u0,u1,d0,d1,h1,col)
   if(!skip.includes('u'))slab(mat,u0,u1,d0,d1,h0,col,true)
  }
  // Outline of an opening, counter-clockwise. arch is the rise of the head.
  function ring({u0,u1,h0,h1,arch=0},e=0){
   const a=u0+e,b=u1-e,l=h0+e,t=h1-e
   if(!arch)return [[a,l],[b,l],[b,t],[a,t]]
   const r=arch-e*.5,m=(a+b)/2,w=(b-a)/2,out=[[a,l],[b,l]]
   for(let i=0;i<=10;i++){const q=PI*i/10;out.push([m+w*cos(q),t-r+r*sin(q)])}
   return out
  }
  // Wall with openings and their reveals.
  function wall(mat,outline,d,col,holes=[],deep=.16,inner=col){
   poly(mat,outline.map(([u,h])=>at(u,h,d)),col,{holes:holes.map(q=>ring(q).map(([u,h])=>at(u,h,d)))})
   for(const q of holes)ring(q).forEach(([u,h],i,r)=>{
    const [x,k]=r[(i+1)%r.length]
    poly(mat,[at(u,h,d),at(x,k,d),at(x,k,d-deep),at(u,h,d-deep)],inner)
   })
  }
  // Frame, bars and panes in an opening. cols and rows are the axes of the
  // bars, sash lists the panes [column,row] that carry a casement.
  // Which panes are lit in the evening, the same ones on every visit: about four in ten.
  const evening=(u,h,d=0)=>{const p=at(u,h,d),v=Math.sin(p[0]*12.9898+p[1]*78.233+p[2]*37.719)*43758.5453,r=v-Math.floor(v);return r<.24?'litA':r<.4?'litB':''}
  function window(q,{d=-.13,f=.06,col=0xe8e8e6,cols=[],rows=[],glass='film',shade=0x1b2226,sash=[],sill=0,sillCol=0xd9d5cb,deep=.06}={}){
   if(glass==='film'&&q.h0>2.6){const lit=evening((q.u0+q.u1)/2,q.h0,d);if(lit){glass=lit;shade=litTone}}
   const o=ring(q),i=ring(q,f)
   o.forEach((p,k)=>{
    const l=(k+1)%o.length
    poly('metal',[at(...p,d),at(...o[l],d),at(...i[l],d),at(...i[k],d)],col)
    poly('metal',[at(...i[k],d),at(...i[l],d),at(...i[l],d-deep),at(...i[k],d-deep)],col)
   })
   poly(glass,i.map(p=>at(...p,d-deep*.7)),shade)
   for(const u of cols)box('metal',u-f/2,u+f/2,q.h0+f,q.h1-f-(q.arch?q.arch*(1-Math.sqrt(Math.max(0,1-((u-(q.u0+q.u1)/2)/((q.u1-q.u0)/2))**2))):0),d-deep,d,col,'ktu')
   for(const h of rows)box('metal',q.u0+f,q.u1-f,h-f/2,h+f/2,d-deep,d-.004,col,'klr')
   const U=[q.u0,...cols,q.u1],H=[q.h0,...rows,q.h1]
   for(const [a,b] of sash){
    const u0=U[a]+f*.7,u1=U[a+1]-f*.7,h0=H[b]+f*.7,h1=H[b+1]-f*.7,w=.075,e=d+.028
    box('metal',u0,u1,h0,h0+w,d-.01,e,col);box('metal',u0,u1,h1-w,h1,d-.01,e,col)
    box('metal',u0,u0+w,h0+w,h1-w,d-.01,e,col,'ktu');box('metal',u1-w,u1,h0+w,h1-w,d-.01,e,col,'ktu')
   }
   if(sill)box('stone',q.u0-.06,q.u1+.06,q.h0-.05,q.h0,d-.02,sill,sillCol)
  }
  // Dark room behind clear panes: five faces that look inwards.
  function room(u0,u1,h0,h1,d,deep,{back=0x514b42,side=0x37322b,floor=0x443d35,top=0x605b52}={}){
   const e=d-deep
   rect('room',u0,u1,h0,h1,e,back)
   poly('room',[at(u0,h0,d),at(u0,h0,e),at(u0,h1,e),at(u0,h1,d)],side)
   poly('room',[at(u1,h0,e),at(u1,h0,d),at(u1,h1,d),at(u1,h1,e)],side)
   slab('room',u0,u1,e,d,h0,floor);slab('room',u0,u1,e,d,h1,top,true)
  }
  // Ceiling lamp of a shop, for the evening light on the pavement.
  const lamp=(u,h=2.35,d=-.7,power=1.1)=>{const [s,k,z]=at(u,h,d),[x,q]=court(s,-z);addFixture(city.scene,{x,y:k,z:q},0xffdfae,4.6,power)}
  const bar=(mat,a,b,w,h,col)=>beam(mat,at(...a),at(...b),w,h,col)
  const tube=(mat,pts,r,col,n)=>pipe(mat,pts.map(p=>at(...p)),r,col,n)
  const text=(label,u0,u1,h0,h1,d,o)=>sign(at,label,u0,u1,h0,h1,d,o)
  // Turned body on an upright axis: list of [radius,height], sides, flat for cut glass and sheet.
  function lathe(mat,u,d,list,col,{n=12,flat=false,sx=1,sd=1,turn=0}={}){
   if(flat)return list.slice(1).forEach(([R,H],i)=>{
    const [r,h]=list[i]
    for(let k=0;k<n;k++){
     const a=turn+k*2*PI/n,e=turn+(k+1)*2*PI/n,q=(m,x,y)=>at(u+x*sx*cos(m),y,d+x*sd*sin(m))
     poly(mat,[q(e,r,h),q(a,r,h),q(a,R,H),q(e,R,H)].filter((p,j,l)=>hypot(...sub(p,l[(j+1)%l.length]))>1e-6),col)
    }
   })
   const o=at(0,0,0),dir=(x,y,z)=>sub(at(x,y,z),o),P=[],N=[]
   list.forEach(([r,h],i)=>{
    const p=list[Math.max(0,i-1)],q=list[Math.min(list.length-1,i+1)],m=unit([q[1]-p[1],p[0]-q[0],0]),row=[],nor=[]
    for(let k=0;k<=n;k++){const a=turn+k*2*PI/n;row.push(at(u+r*sx*cos(a),h,d+r*sd*sin(a)));nor.push(dir(m[0]*cos(a),m[1],m[0]*sin(a)))}
    P.push(row);N.push(nor)
   })
   grid(mat,P,N,col)
  }
  // Own axes for something that stands turned in front of the wall. a turns to the left seen from above.
  const turn=(u,d,a=0,h=0)=>{const [s,k,z]=at(u,h,d);return front(s,-z,ns*cos(a)-nv*sin(a),nv*cos(a)+ns*sin(a),k)}
  // Moulding: a section [d,h] drawn along u. ends closes both faces.
  function mould(mat,section,u0,u1,col,ends=true){
   const flat=section.map(([d,h])=>new T.Vector2(d,h)),area=T.ShapeUtils.area(flat),list=area>0?section:[...section].reverse()
   list.forEach(([d,h],i)=>{const [e,k]=list[(i+1)%list.length];poly(mat,[at(u0,h,d),at(u0,k,e),at(u1,k,e),at(u1,h,d)].reverse(),col)})
   if(ends){poly(mat,list.map(([d,h])=>at(u1,h,d)).reverse(),col);poly(mat,list.map(([d,h])=>at(u0,h,d)),col)}
  }
  return {at,rect,slab,box,wall,window,evening,room,lamp,bar,tube,text,ring,lathe,turn,mould,poly:(mat,pts,col,o)=>poly(mat,pts.map(p=>at(...p)),col,o)}
 }
 // Lettering: one atlas for the whole group, drawn here, no photographs.
 const rows=[],WIDE=atlasWidth,HIGH=atlasHeight
 let ink,sheet,print,cx=0,cy=0,tall=0
 function sign(at,label,u0,u1,h0,h1,d,{font='bold {}px Arial',fg='#fff',bg='',draw,px=96,key='',glow=false}={}){
  if(!sheet){sheet=document.createElement('canvas');sheet.width=WIDE;sheet.height=HIGH;ink=sheet.getContext('2d')}
  const id=label+font+fg+bg+px+key,w=Math.min(WIDE-4,Math.round(px*(u1-u0)/(h1-h0)))
  let r=rows.find(r=>r.id===id&&r.w===w)
  if(!r){
   if(cx+w+4>WIDE){cx=0;cy+=tall;tall=0}
   tall=Math.max(tall,px+4)
   if(cy+px+2>HIGH){console.warn('[centre] sign atlas full',label);return}
   r={id,w,x:cx+2,y:cy+1};rows.push(r);cx+=w+4
   ink.save();ink.translate(r.x,r.y)
   ink.beginPath();ink.rect(0,0,w,px);ink.clip()
   if(bg){ink.fillStyle=bg;ink.fillRect(0,0,w,px)}
   ink.fillStyle=ink.strokeStyle=fg;ink.textAlign='center';ink.textBaseline='middle'
   if(draw)draw(ink,w,px)
   else{ink.font=font.replace('{}',Math.round(px*.94));ink.fillText(label,w/2,px*.53,w*.98)}
   ink.restore()
  }
  const a=r.x/WIDE,b=(r.x+w)/WIDE,e=1-(r.y+px)/HIGH,f=1-r.y/HIGH
  poly(glow?'signLit':'sign',[at(u0,h0,d),at(u1,h0,d),at(u1,h1,d),at(u0,h1,d)],0xffffff,{uv:[[a,e],[b,e],[b,f],[a,f]]})
 }
 function finish(parent=city.scene,{shadow=new Set(['plaster','stone','brick','shingle','tiles','rib','metal','wood','film'])}={}){
  for(const [key,b] of bags){
   if(!b.i.length)continue
   let m
   if(key==='sign'||key==='signLit'){
    if(!print){print=new T.CanvasTexture(sheet);print.colorSpace=T.SRGBColorSpace;print.anisotropy=8}
    m=new T.MeshStandardMaterial({map:print,alphaTest:.45,roughness:.6,metalness:0});m.name='centre-sign'
    if(key==='signLit'){m.name='lit_sign';m.emissive.set(0xffffff);m.emissiveMap=print;m.emissiveIntensity=0}
   }else m=get(key)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(b.t,2))
   if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   g.setIndex(b.i);g.computeBoundingSphere()
   const o=new T.Mesh(g,m);o.name=name+' · '+key
   o.castShadow=shadow.has(key);o.receiveShadow=true
   if(m.name.startsWith('lit_')){const full={litA:.72,litB:.4,litLamp:2.2,litTube:1.5,signLit:.95}[key];o.onBeforeRender=()=>{m.emissiveIntensity=full*Math.min(1,city.scene.userData.lightState?.[17]||0)}}
   root.add(o)
   // The numbers are in the mesh now. The kit itself is held by its helpers for the whole visit.
   b.p=[];b.n=[];b.t=[];b.c=[];b.i=[]
  }
  root.updateMatrixWorld(true);parent.add(root)
  return root
 }
 return {root,bags,poly,grid,beam,pipe,roof,cap,front,point,base,finish}
}
