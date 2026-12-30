// A made-up street corner for judging surface.js: shop front, flats with windows,
// a brick house, painted bays, a shed, road, kerbs, paving, roofs, wood and metal.
// Everything goes through the vertex format of the tiles (24 bytes, see surface.js),
// so the lab tests the same path as the town.
import {FLAG} from '../surface.js'
const F=FLAG,lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
export const hex=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255))

// name: scan, tint, flags, {rough, metal, normal, macro, wear, night, contrast, row3}
const M={
 asphalt:['asphalt',null,F.GROUND|F.WORLD,{rough:.92,macro:.8,wear:.7}],
 tar:['tar','#4a4a4a',F.GROUND|F.WORLD,{rough:.9,macro:.6,wear:.3,contrast:.9}],
 slab:['slab','#a8a297',F.GROUND|F.WORLD,{rough:.84,macro:.7,wear:.6,contrast:.9}],
 paver:['paver','#9d9384',F.GROUND|F.WORLD,{rough:.86,macro:.7,wear:.6,contrast:.9}],
 cobble:['cobble','#8b857a',F.GROUND|F.WORLD,{rough:.86,macro:.7,wear:.6,contrast:1}],
 kerb:['kerb','#a39f95',F.WORLD,{rough:.86,normal:.4,macro:.7,wear:.6,contrast:.45}],
 grass:['grass','#5e6a35',F.GROUND|F.WORLD,{rough:.95,macro:1,wear:.3,contrast:1}],
 ivory:['plaster','#e2d6ba',F.WORLD|F.FACADE,{rough:.9,normal:.8,macro:.6,wear:.45,contrast:.8}],
 rose:['plaster','#c98f7c',F.WORLD|F.FACADE,{rough:.9,normal:.8,macro:.6,wear:.5,contrast:.8}],
 old:['stucco','#b9ad95',F.WORLD|F.FACADE,{rough:.92,normal:1,macro:.8,wear:.85,contrast:.8}],
 plinth:['render','#7d796f',F.WORLD|F.FACADE,{rough:.9,normal:.6,macro:.8,wear:.8,contrast:.6}],
 bays:['plaster','#cfa45c',F.WORLD|F.FACADE|F.INTERIOR,{rough:.9,normal:.8,macro:.6,wear:.5,contrast:.8,row3:[.8,0,0,0]}],
 brick:['brick',null,F.WORLD|F.FACADE,{rough:.88,macro:.5,wear:.5}],
 tiles:['roof_red','#8e4a35',F.WORLD|F.ROOF,{rough:.85,macro:.7,wear:.55,contrast:.9}],
 aged:['roof_aged',null,F.WORLD|F.ROOF,{rough:.88,macro:.8,wear:.9}],
 shed:['corrugated','#7f929c',F.WORLD|F.METAL,{rough:.45,macro:.4,wear:.62,contrast:.55}],
 rusty:['corrugated','#8d8676',F.WORLD|F.METAL,{rough:.5,macro:.5,wear:1,contrast:.7}],
 zinc:[null,'#b9bcbd',F.WORLD|F.METAL,{rough:.42,metal:1,macro:.3,wear:.35}],
 anthracite:[null,'#3a3d40',F.WORLD|F.METAL,{rough:.42,macro:.2,wear:.3}],
 white:[null,'#d9d9d5',F.WORLD,{rough:.38,macro:.1,wear:.2}],
 joinery:['wood','#6b4226',F.WORLD|F.WOOD,{rough:.5,macro:.3,wear:.3,contrast:.7}],
 planks:['planks',null,F.WORLD|F.WOOD,{rough:.75,macro:.5,wear:.7}],
 boards:['boards','#7c8f86',F.WORLD|F.WOOD,{rough:.6,macro:.4,wear:.6,contrast:.8}],
 stone:['plaster','#c4beaf',F.WORLD,{rough:.8,normal:.6,macro:.5,wear:.6,contrast:.8}],
 floor:['slab','#8d8a83',F.GROUND|F.WORLD,{rough:.4,macro:.2,wear:.2,contrast:.6}],
 inside:[null,'#cfc8ba',F.WORLD,{rough:.9,macro:.2,wear:.1}],
 goods:[null,'#a8542f',F.WORLD,{rough:.6,macro:.2,wear:.1}],
 lamp:[null,'#fff2dc',F.WORLD,{rough:.5,night:3}],
 room:[null,'#2a3032',F.UV|F.GLASS|F.INTERIOR,{rough:.05,wear:.3,cls:2}],
 // Panes that know neither their size nor their corner: rooms on a grid.
 grid:[null,'#2a3032',F.WORLD|F.GLASS|F.INTERIOR,{rough:.05,wear:.3,cls:2}],
 clear:[null,'#2c3230',F.GLASS,{rough:.03,wear:.2,cls:2}],
 marking:['asphalt','#cfcdc6',F.GROUND|F.WORLD,{rough:.7,normal:.7,macro:.3,wear:1,contrast:.3,cls:3}],
 far:[null,'#2a3032',F.GLASS,{rough:.06,wear:.3}],
 // Pictures: row 3 is the place on the page.
 fence:[null,'#c9cdd0',F.UV|F.ATLAS|F.REPEAT|F.METAL|F.TWO_SIDED,{rough:.45,metal:.8,wear:.3,page:0,row3:[0,0,.5,.5],cls:1}],
 poster:[null,'#ffffff',F.UV|F.ATLAS,{rough:.55,macro:.2,wear:.4,page:0,row3:[.5,0,.5,.5]}]
}
// real=1: the same street in the rows and scans of the town. What is not listed
// keeps the row of the lab, stored behind the last row of the library.
const TOWN={asphalt:'asphalt_main',tar:'asphalt_patch',slab:'slab_large',paver:'paver_grey',cobble:'cobble',kerb:'kerb',grass:'grass_lawn',ivory:'render_ivory',rose:'render_salmon',
 old:'render_dirty_sand',plinth:'render_plinth',bays:'town_ivory',brick:'brick_facing',tiles:'roof_clay_red',aged:'roof_aged',shed:'sheet_wave_worn',rusty:'sheet_wave_old',zinc:'metal_zinc',
 anthracite:'paint_metal_black',white:'pvc_white',joinery:'pvc_oak',planks:'wood_planks_brown',boards:'wood_painted_green',stone:'concrete_smooth',floor:'terrazzo',inside:'render_white',
 goods:'plastic_red',grid:'town_glass',clear:'glass_shop',marking:'road_paint_white',poster:'town_districtsign',fence:'town_hedge_mass'}
export function townTable({table,doc}){
 const ids={},names=Object.keys(M),used=new Set(),own=makeTable({DataTexture:class{constructor(d){this.data=d}}},{}),to=table.image.data
 let free=doc.rows.length
 names.forEach((name,k)=>{
  const row=doc.rows.find(r=>r.name===TOWN[name])
  if(row){ids[name]=row.id;if(row.layer>=0&&!(row.flags&F.ATLAS))used.add(row.layer);return}
  if(TOWN[name])console.warn('no row '+TOWN[name])
  if(free>=doc.table.layerLine*64)throw Error('No free row in the table')
  to.set(own.table.data.subarray(k*16,k*16+16),free*16);ids[name]=free++
 })
 table.needsUpdate=true
 return {ids,cls:Object.fromEntries(names.map((n,k)=>[ids[n],own.cls[k]])),used:[...used]}
}
export function makeTable(T,layers){
 const ids={},names=Object.keys(M),data=new Float32Array(256*4*Math.ceil(names.length/64))
 names.forEach((name,k)=>{
  const [scan,tint,flags,o]=M[name],l=scan&&layers[scan],t=tint?hex(tint):[1,1,1];ids[name]=k
  const bits=flags|(l&&tint?F.PAINTED:0)|(l?.structured?F.STRUCTURED:0),r=o.row3||[l?(tint?o.contrast??1:1):0,...(l?.unit||[0,0,0])]
  data.set([...t,l?l.layer:o.page??-1, 1/(l?.size||1),l?o.rough/(l.rough||.8):o.rough,o.metal||0,l?o.normal??1:0, bits,o.macro||0,o.wear||0,o.night||0, ...r],k*16)
 })
 const table=new T.DataTexture(data,256,data.length/1024,T.RGBAFormat,T.FloatType);table.needsUpdate=true
 return {table,ids,cls:names.map(n=>M[n][3].cls||0)}
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const BASE=[-64,-8,-64],STEP=1/256

// Texture coordinates in metres in the plane of a face, for rows that want them.
const metres=(p,n)=>{const t=Math.abs(n[1])>.97?[1,0,0]:unit(cross([0,1,0],n));return [dot(p,t),dot(p,cross(n,t))]}

// only 'bollard': one prototype around the origin instead of the street.
export function buildScene({ids,cls,only=''}){
 const parts=[0,1,2,3].map(()=>({p:[],i:[]})),solids=[]
 // A patch from corner o along the edges a and b, seen from the side of a x b.
 // cell: size of its grid, because openness is stored per vertex.
 function patch(mat,o,a,b,{cell=1.2,uv=null,colour=[1,1,1],raw=null,open=null}={}){
  const id=ids[mat],part=parts[cls[id]],n=unit(cross(a,b)),nu=Math.max(1,Math.ceil(Math.hypot(...a)/cell)),nv=Math.max(1,Math.ceil(Math.hypot(...b)/cell)),at=part.p.length
  for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){const p=add(add(o,a,u/nu),b,v/nv);part.p.push({p,n,uv:uv?uv(u/nu,v/nv):metres(p,n),id,colour,raw,open})}
  for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const q=at+v*(nu+1)+u;part.i.push(q,q+1,q+nu+2,q,q+nu+2,q+nu+1)}
 }
 function box(mat,x0,y0,z0,x1,y1,z1,o={}){
  const X=[x1-x0,0,0],Y=[0,y1-y0,0],Z=[0,0,z1-z0],m=k=>typeof mat==='string'?mat:mat[k]||mat.all
  patch(m('front'),[x0,y0,z1],X,Y,o);patch(m('back'),[x1,y0,z0],[-X[0],0,0],Y,o)
  patch(m('right'),[x1,y0,z1],[0,0,-Z[2]],Y,o);patch(m('left'),[x0,y0,z0],Z,Y,o)
  patch(m('top'),[x0,y1,z1],X,[0,0,-Z[2]],o);if(!o.lid)patch(m('bottom'),[x0,y0,z0],X,Z,o)
  if(!o.ghost)solids.push([x0,y0,z0,x1,y1,z1])
 }
 function pipe(mat,x,z,y0,y1,r,seg=20){
  const id=ids[mat],part=parts[cls[id]],at=part.p.length,rows=Math.ceil((y1-y0)/.6)
  for(let v=0;v<=rows;v++)for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,n=[Math.sin(a),0,Math.cos(a)];part.p.push({p:[x+n[0]*r,y0+(y1-y0)*v/rows,z+n[2]*r],n,uv:[a*r,y0+(y1-y0)*v/rows],id,colour:[1,1,1]})}
  for(let v=0;v<rows;v++)for(let k=0;k<seg;k++){const q=at+v*(seg+1)+k;part.i.push(q,q+1,q+seg+2,q,q+seg+2,q+seg+1)}
  const c=part.p.length;part.p.push({p:[x,y1,z],n:[0,1,0],uv:[0,0],id,colour:[1,1,1]})
  for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2;part.p.push({p:[x+Math.sin(a)*r,y1,z+Math.cos(a)*r],n:[0,1,0],uv:[0,0],id,colour:[1,1,1]})}
  for(let k=0;k<seg;k++)part.i.push(c,c+1+k,c+2+k)
  solids.push([x-r,y0,z-r,x+r,y1,z+r])
 }
 // Wall from o along the unit vector r with height h, holes {x,y,w,h,kind}.
 let serial=0
 function wall(mat,o,r,len,h,holes=[],{y0=0}={}){
  const n=cross(r,[0,1,0]),at=(x,y,z=0)=>[o[0]+r[0]*x+n[0]*z,o[1]+y,o[2]+r[2]*x+n[2]*z]
  const xs=[...new Set([0,len,...holes.flatMap(q=>[q.x,q.x+q.w])])].sort((a,b)=>a-b),ys=[...new Set([y0,h,...holes.flatMap(q=>[q.y,q.y+q.h])])].sort((a,b)=>a-b)
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
   const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2
   if(holes.some(q=>cx>q.x&&cx<q.x+q.w&&cy>q.y&&cy<q.y+q.h))continue
   patch(typeof mat==='function'?mat(cx,cy):mat,at(xs[i],ys[j]),r.map(v=>v*(xs[i+1]-xs[i])),[0,ys[j+1]-ys[j],0])
  }
  const R=k=>r.map(v=>v*k),N=k=>n.map(v=>v*k)
  // A bar in front of or behind the wall plane, in wall coordinates.
  const bar=(m,x,y,w,q,z0,z1)=>{
   patch(m,at(x,y,z1),R(w),[0,q,0]);patch(m,at(x+w,y,z1),N(z0-z1),[0,q,0]);patch(m,at(x,y,z0),N(z1-z0),[0,q,0])
   patch(m,at(x,y+q,z1),R(w),N(z0-z1));patch(m,at(x,y,z0),R(w),N(z1-z0))
  }
  for(const q of holes){
   const d=q.deep??.14,side=typeof mat==='function'?mat(q.x-.01,q.y+.3):mat,m=q.frame||'white',t=q.bar||.06
   patch(side,at(q.x,q.y,0),N(-d),[0,q.h,0]);patch(side,at(q.x+q.w,q.y,-d),N(d),[0,q.h,0])
   patch(side,at(q.x,q.y+q.h,-d),R(q.w),N(d));patch(q.sill||'stone',at(q.x,q.y,0),R(q.w),N(-d))
   if(q.ledge!==false)bar('stone',q.x-.06,q.y-.05,q.w+.12,.05,0,.05)
   const seed=(serial++*.618034)%1,cols=q.cols||2,glass=q.glass||'room'
   const raw=[q.w/10,q.h/10,seed]
   patch(glass,at(q.x,q.y,-d-.03),R(q.w),[0,q.h,0],{cell:9,uv:(u,v)=>[u*q.w,v*q.h],raw:glass==='room'?raw:null})
   bar(m,q.x,q.y,q.w,t,-d-.05,-d+.02);bar(m,q.x,q.y+q.h-t,q.w,t,-d-.05,-d+.02)
   for(let k=0;k<=cols;k++)bar(m,q.x+(q.w-t)*k/cols,q.y+t,t,q.h-2*t,-d-.05,-d+.02)
   if(q.transom)bar(m,q.x+t,q.y+q.transom,q.w-2*t,t*.8,-d-.05,-d+.015)
  }
 }
 const E=[1,0,0],W=[-1,0,0],S=[0,0,1],Nn=[0,0,-1],row=(n,x,step,o)=>Array.from({length:n},(_,k)=>({...o,x:x+k*step}))

 if(only==='bollard'){pipe('anthracite',0,0,0,.95,.055);pipe('zinc',0,0,.95,1,.06);solids.length=0}else street()
 function street(){
 // ---- ground. Street along x between z 0 and 7, side street along z from x 16 to 22.
 patch('asphalt',[-50,0,7],[110,0,0],[0,0,-7],{cell:2.5});patch('asphalt',[16,0,0],[6,0,0],[0,0,-44],{cell:2.5})
 patch('tar',[-50,0,7],[1,0,0],[0,0,-.02])
 const kerb=(x0,z0,x1,z1)=>box('kerb',x0,-.1,z0,x1,.13,z1,{cell:2,lid:1})
 kerb(-50,-.15,16,0);kerb(22,-.15,60,0);kerb(-50,7,60,7.15);kerb(15.85,-44,16,-.15);kerb(22,-44,22.15,-.15)
 patch('paver',[-50,.12,-.15],[65.85,0,0],[0,0,-3.35],{cell:1});patch('paver',[14,.12,-3.5],[1.85,0,0],[0,0,-40],{cell:1})
 patch('slab',[-50,.12,10.65],[110,0,0],[0,0,-3.5],{cell:1.2});patch('cobble',[22.15,.12,-.15],[38,0,0],[0,0,-4],{cell:1.2})
 patch('grass',[22.15,.11,-4.15],[38,0,0],[0,0,-40],{cell:3});patch('grass',[-60,.05,44],[120,0,0],[0,0,-33.35],{cell:4});patch('grass',[-60,-.05,-44],[120,0,0],[0,0,-16],{cell:6})
 for(let x=-48;x<14;x+=4.5)patch('marking',[x,.004,3.58],[2.2,0,0],[0,0,-.14],{cell:3})
 for(let z=.7;z<6.5;z+=1)patch('marking',[11,.004,z+.5],[3,0,0],[0,0,-.5],{cell:3})
 // ---- A: corner house with a shop, flats above, clay roof.
 {
  const x0=-2,x1=14,z=-3.5,d=10,h=9.6,win={y:4.3,w:1.35,h:1.45,cols:2},ground=(x,y)=>y<.55?'plinth':y<3.35?'stone':'ivory'
  const shop=[{x:.7,y:.5,w:3.4,h:2.35,cols:2,glass:'clear',frame:'anthracite',ledge:false,deep:.25},{x:4.5,y:.13,w:1.1,h:2.72,cols:1,glass:'clear',frame:'anthracite',ledge:false,deep:.3},
   {x:6,y:.5,w:3.4,h:2.35,cols:2,glass:'clear',frame:'anthracite',ledge:false,deep:.25},{x:10.6,y:.5,w:2.1,h:2.35,cols:1,glass:'room',frame:'anthracite',ledge:false,deep:.2},{x:13.2,y:.5,w:2.1,h:2.35,cols:1,glass:'room',frame:'anthracite',ledge:false,deep:.2}]
  wall(ground,[x0,0,z],E,16,h,[...shop,...row(5,1.1,3.1,win),...row(5,1.1,3.1,{...win,y:7.2})])
  wall(ground,[x1,0,z],Nn,d,h,[...row(3,1.2,3.1,win),...row(3,1.2,3.1,{...win,y:7.2}),{x:1.2,y:1,w:1.5,h:1.4}])
  wall(ground,[x1,0,z-d],W,16,h);wall(ground,[x0,0,z-d],S,d,h)
  // The shop is real: floor, walls, shelves.
  patch('floor',[x0+.3,.13,z-.3],[9.6,0,0],[0,0,-6]);patch('inside',[x0+.3,3.1,z-6.3],[9.6,0,0],[0,0,6]);patch('inside',[x0+.3,.13,z-6.3],[9.6,0,0],[0,3,0])
  patch('inside',[x0+.3,.13,z-.3],[0,0,-6],[0,3,0]);patch('inside',[x0+9.9,.13,z-6.3],[0,0,6],[0,3,0])
  for(let k=0;k<4;k++)box('joinery',x0+1+k*2.2,.13,z-4.6,x0+2.4+k*2.2,1.5,z-4.1);for(let k=0;k<14;k++)box('goods',x0+1.02+(k%4)*2.2+(k>>2)*.33,1.5,z-4.5,x0+1.25+(k%4)*2.2+(k>>2)*.33,1.72+.05*(k%3),z-4.2,{ghost:1})
  for(let k=0;k<3;k++)patch('lamp',[x0+1.4+k*3,3.09,z-3],[1.2,0,0],[0,0,.3])
  solids.push([x0,3.35,z-d,x1,h,z],[x0,0,z-d,x0+.3,3.4,z],[x0+10,0,z-d,x1,3.4,z],[x0,0,z-d,x1,3.4,z-6.4])
  box('anthracite',x0+.4,2.95,z,x0+9.8,3.4,z+.12);box('stone',x0-.05,3.45,z,x1+.05,3.6,z+.08);box('stone',x0-.3,h,z-d-.3,x1+.3,h+.22,z+.3)
  const e=h+.22,o=.55,rise=3.6,half=d/2+o,L=16+2*o
  patch('tiles',[x0-o,e,z+o],[L,0,0],[0,rise,-half],{cell:1.5});patch('tiles',[x1+o,e,z-d-o],[-L,0,0],[0,rise,half],{cell:1.5})
  for(const [x,s]of[[x1,1],[x0,-1]]){const a=[x,e,z],b=[x,e,z-d],c=[x,e+rise-.3,z-d/2],id=ids.ivory,p=parts[0],q=p.p.length;for(const v of s>0?[a,b,c]:[b,a,c])p.p.push({p:v,n:[s,0,0],uv:[0,0],id,colour:[1,1,1]});p.i.push(q,q+1,q+2)}
  box('zinc',x0-o,e-.06,z+o,x1+o,e+.05,z+o+.12);pipe('zinc',x0+.12,z+.1,.13,h+.1,.05)
  box('brick',x0+4,e+1.6,z-3.6,x0+4.7,e+3.6,z-2.9)
  solids.push([x0-o,e,z-d-o,x1+o,e+1.2,z+o],[x0-o,e+1.2,z-d+2,x1+o,e+2.6,z-2])
 }
 // ---- B: brick below, rose plaster above. C: painted bays.
 {
  const x0=-14,z=-3.5,h=6.4,face=(x,y)=>y<3.2?'brick':'rose'
  wall(face,[x0,0,z],E,12,h,[{x:1,y:1,w:1.6,h:1.4,frame:'joinery'},{x:4,y:.13,w:1,h:2.2,cols:1,frame:'joinery',ledge:false},{x:6.4,y:1,w:1.6,h:1.4,frame:'joinery'},{x:9.3,y:1,w:1.6,h:1.4,frame:'joinery'},...row(4,1,2.8,{y:4,w:1.5,h:1.4,frame:'joinery'})])
  wall(face,[x0,0,z-9],S,9,h);wall(face,[-2,0,z],Nn,9,h);solids.push([x0,0,z-9,-2,h,z])
  patch('aged',[x0-.4,h,z+.5],[12.4,0,0],[0,2.9,-5],{cell:1.5});patch('aged',[-2,h,z-9.5],[-12.4,0,0],[0,2.9,5],{cell:1.5});box('joinery',x0-.4,h-.18,z+.4,-2,h,z+.5)
  const bx=-34,n=6,f=4,bw=3.35,bh=2.95
  patch('bays',[bx,.0,z],[n*bw,0,0],[0,f*bh,0],{uv:(u,v)=>[u*n,v*f]});patch('bays',[bx+n*bw,0,z],[0,0,-10],[0,f*bh,0],{uv:(u,v)=>[u*3,v*f]});solids.push([bx,0,z-10,bx+n*bw,f*bh,z]);box('stone',bx-.2,f*bh,z-10.2,bx+n*bw+.2,f*bh+.3,z+.2)
 }
 // ---- south side: old house, shed, fence, wall.
 {
  const z=10.65,face=(x,y)=>y<.6?'plinth':'old'
  wall(face,[10,0,z],W,14,6.2,[...row(4,1.3,3.3,{y:1.1,w:1.2,h:1.4,frame:'joinery'}),...row(4,1.3,3.3,{y:3.9,w:1.2,h:1.4,frame:'joinery',glass:'grid'})])
  wall(face,[-4,0,z],S,9,6.2);wall(face,[10,0,z+9],Nn,9,6.2);solids.push([-4,0,z,10,6.2,z+9])
  patch('tiles',[10.5,6.2,z-.5],[-15,0,0],[0,2.6,5],{cell:1.5});patch('tiles',[-4.5,6.2,z+9.5],[15,0,0],[0,2.6,-5],{cell:1.5})
  box({front:'shed',all:'shed'},14,0,z+1,22,3.2,z+7);patch('rusty',[22.3,3.2,z+.7],[-8.6,0,0],[0,.6,6.6],{cell:1.5});patch('rusty',[23.5,0,z+1.4],[-1,0,0],[0,2,0])
  box('boards',24,.1,z+.6,30,1.7,z+.64);box('planks',30.4,.1,z+.6,36,1.8,z+.66)
  box('kerb',-24,0,z+.3,-5,2,z+.5);box('far',-24,3,z+4,-8,9,z+12)
  patch('fence',[36,.1,z-1.2],[-14,0,0],[0,1.6,0],{cell:2,uv:(u,v)=>[u*28,v*3.2],open:.95});for(let k=0;k<8;k++)pipe('zinc',22+k*2,z-1.17,.1,1.75,.025,10)
  patch('poster',[28.6,.45,z+.58],[-2.4,0,0],[0,1.2,0],{uv:(u,v)=>[u,v]})
 }
 // ---- small things
 for(let k=0;k<5;k++)pipe('anthracite',-1+k*2.6,-.6,.12,1.02,.05)
 pipe('zinc',15,-.75,.12,6.5,.07);box('zinc',14.2,6.4,-.8,15.1,6.5,-.7)
 box('anthracite',-4.6,.13,-1.5,-4.5,.55,-1.0);box('anthracite',-3.3,.13,-1.5,-3.2,.55,-1.0);for(let k=0;k<4;k++)box('planks',-4.8,.55,-1.52+k*.14,-3,.59,-1.40+k*.14)
 box('anthracite',15.1,.13,-3.4,15.5,1.0,-3.0);box('white',-6.9,.12,-3.45,-6.1,1.5,-3.15)

 }
 // ---- openness: share of a cosine weighted sky seen from each vertex
 const rays=Array.from({length:40},(_,k)=>{const r=Math.sqrt((k+.5)/40),a=k*2.399963;return [r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r)]})
 const blocked=(p,d)=>{for(const b of solids){let t0=.02,t1=14;for(let k=0;k<3;k++){const v=Math.abs(d[k])<1e-6?1e-6:d[k],a=(b[k]-p[k])/v,c=(b[k+3]-p[k])/v;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));if(t0>=t1)break}if(t0<t1)return true}return false}
 const known=new Map(),open=v=>{
  if(v.open!=null)return v.open
  const key=v.p.map(q=>q.toFixed(2)).join()+v.n.map(q=>q.toFixed(1)).join();if(known.has(key))return known.get(key)
  const n=v.n,t=unit(Math.abs(n[1])<.9?cross([0,1,0],n):[1,0,0]),b=cross(n,t),p=add(v.p,n,.03);let sum=0,all=0
  for(const r of rays){const d=add(add(t.map(q=>q*r[0]),b,r[1]),n,r[2]);const w=d[1]>0?1:.35;all+=w;if(!blocked(p,d))sum+=w}
  const s=sum/all;known.set(key,s);return s
 }
 return parts.map(({p,i})=>{
  const b=new ArrayBuffer(p.length*24),u16=new Uint16Array(b),i16=new Int16Array(b),f32=new Float32Array(b),u8=new Uint8Array(b)
  p.forEach((v,k)=>{
   for(let c=0;c<3;c++)u16[k*12+c]=Math.round((v.p[c]-BASE[c])/STEP);u16[k*12+3]=v.id
   const l=Math.abs(v.n[0])+Math.abs(v.n[1])+Math.abs(v.n[2]);let x=v.n[0]/l,y=v.n[1]/l
   if(v.n[2]<0){const a=x;x=(1-Math.abs(y))*(a<0?-1:1);y=(1-Math.abs(a))*(y<0?-1:1)}
   i16[k*12+4]=Math.round(x*32767);i16[k*12+5]=Math.round(y*32767);f32[k*6+3]=v.uv[0];f32[k*6+4]=v.uv[1]
   for(let c=0;c<3;c++)u8[k*24+20+c]=v.raw?Math.round(v.raw[c]*255):Math.min(255,Math.round(srgb(v.colour[c])*128))
   u8[k*24+23]=Math.round(open(v)*255)
  })
  return {vertex:u8,index:new Uint32Array(i),base:BASE,step:STEP}
 })
}

// One page of pictures: wire mesh at the lower left, a poster beside it.
export function drawAtlas(T){
 const N=512,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),H=N/2
 g.fillStyle='#8f9498';g.globalAlpha=.004;g.fillRect(0,0,N,N);g.globalAlpha=1
 g.save();g.beginPath();g.rect(0,H,H,H);g.clip();g.strokeStyle='#c2c7cb';g.lineWidth=5
 for(let k=-8;k<16;k++)for(const d of [1,-1]){g.beginPath();g.moveTo(k*32,d>0?H:N);g.lineTo(k*32+H,d>0?N:H);g.stroke()}
 g.restore();g.fillStyle='#16417c';g.fillRect(H,H,H,H);g.fillStyle='#e9e3d2';g.fillRect(H+12,H+12,H-24,H-24)
 g.fillStyle='#b3261e';g.fillRect(H+12,N-84,H-24,72);g.fillStyle='#1b2430';g.font='700 50px sans-serif';g.textAlign='center';g.fillText('PEKARA',H*1.5,H+74)
 g.font='400 25px sans-serif';g.fillText('hljeb i peciva',H*1.5,H+112);g.fillStyle='#fff';g.font='600 27px sans-serif';g.fillText('od 6 do 20 sati',H*1.5,N-40)
 // The first row of every texture is the bottom of the picture.
 const d=g.getImageData(0,0,N,N).data,out=new Uint8Array(N*N*4);for(let y=0;y<N;y++)out.set(d.subarray((N-1-y)*N*4,(N-y)*N*4),y*N*4)
 const t=new T.DataArrayTexture(out,N,N,1);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true
 return t
}
