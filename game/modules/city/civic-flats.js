import {inTurns} from './engine/in-turns.js'
import {towerBlockSteps,towerRoof,ochreFrontSteps,ochreRoof} from './civic-blocks.js'
import {pavilions,pavilionId} from './civic-pavilions.js'
// Survey52 a08, a10, a28. The two sides of the amphitheatre are
// different buildings. Keep their original footprints for collisions.
const peach=942777932,ochre=238952188
const cream=0xefe5d7,white=0xeeeae2,blush=0xe1b9a0,graphite=0x44474b
const glass=[0x536167,0x627478,0x475357,0x6b7579,0x485961]
const tau=Math.PI*2

// A single chunk may contain several unrelated addresses. Cut only
// building materials inside each footprint and its shallow shop awnings.
export function clearApartments({mats,chunks},ring,streetRow=false){
 const keys=['flat','metal','blue','glass','vitrine','wood','sand']
 if(streetRow)keys.push('ivory','pink','white','tile')
 const byMat=new Set(keys.map(k=>mats[k]).filter(Boolean))
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 // The timber edge of the old shop awnings stands 1.30 m off the wall.
 const pad=1.35
 const left=Math.min(...xs)-pad,right=Math.max(...xs)+pad,top=Math.min(...zs)-pad,bottom=Math.max(...zs)+pad
 const edges=ring.map(([a,b],i)=>{
  const [c,d]=ring[(i+1)%ring.length],u=c-a,v=d-b
  return [a,b,u,v,1/(u*u+v*v)]
 })
 function belongs(x,z,margin){
  if(x<left||x>right||z<top||z>bottom)return false
  let inside=false
  for(const [a,b,u,v,inv] of edges){
   const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)*inv))
   if((x-a-u*t)**2+(z-b-v*t)**2<margin*margin)return true
   if((b>z)!==(b+v>z)&&x<a+u*(z-b)/v)inside=!inside
  }
  return inside
 }
 let total=0
 for(const [mesh,{center:p,radius:r}] of chunks){
  if(!byMat.has(mesh.material)||p.x+r<left||p.x-r>right||p.z+r<top||p.z-r>bottom)continue
  const g=mesh.geometry,a=g.getAttribute('position'),idx=g.index?.array,n=idx?.length??a.count
  const margin=mesh.material===mats.wood ? 1.35 :
   mesh.material===mats.sand ? .91 : streetRow ? .23 : .093
  let kept
  for(let i=0;i<n;i+=3){
   const A=idx?idx[i]:i,B=idx?idx[i+1]:i+1,C=idx?idx[i+2]:i+2
   if(belongs((a.getX(A)+a.getX(B)+a.getX(C))/3,(a.getZ(A)+a.getZ(B)+a.getZ(C))/3,margin)){
    kept??=idx?Array.from(idx.subarray(0,i)):Array.from({length:i},(_,j)=>j)
    total++
   }else if(kept)kept.push(A,B,C)
  }
  if(kept)g.setIndex(kept)
 }
 return total
}

// Openings, recessed glass, light roller shutters, white folded sills.
function pane(f,x,y,w,h,key,shade=false,trim=white){
 const b=f.box
 b(trim,x,y,.043,w+.128,h+.127,.135)
 b(glass[key%5],x,y,.118,w,h,.034,2)
 if(w>1.07)b(trim,x,y,.149,.058,h,.059,1,true)
 if(shade){
  const k=[.14,.32,.68,.97,0,0,.1,.97][key%8]
  if(k)b(key%3?0xbcbcb7:0xd0cec6,x,y+h*(1-k)/2,.166,w,h*k,.032,1)
 }
 b(0xcbcac4,x,y-h*.5-.058,.12,w+.21,.057,.295,1,true)
}
function shop(f,x,w,i){
 const b=f.box,n=Math.ceil(w/1.25)
 b(0x434849,x,1.629,.058,w,2.836,.174,1)
 for(let j=0;j<n;j++){
  const u=x-w/2+(j+.5)*w/n
  b(glass[(i+j)%5],u,1.623,.151,w/n-.062,2.702,.046,2)
  if(j===1){
   b(0xc4c4b9,u-w/n*.33,1.284,.213,.039,.65,.082,1,true)
   b(0xafa799,u,.344,.2,w/n-.05,.151,.05,1,true)
  }else if((j+i)%3===1)b(0xb9b8a7,u,2.39,.182,w/n-.06,1.103,.027,0,true)
 }
 b(0xb2b5ad,x,2.548,.182,w,.067,.077,1)
 b(0x999c98,x,3.037,.105,w+.15,.105,.398,1)
}
// Continuous swept white bands around a curved slab. Closely spaced
// pickets are single double-sided strips in the near masonry batch.
function balcony(f,path,y,screen=false){
 const band=(a,b,l,h,color,k=0,near=false)=>f.face(color,[[a[0],y+l,a[1]],[b[0],y+l,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]]],k,near)
 for(const h of [-.163,0])f.face(h?0xbab4ab:0xdeddd6,path.map(([x,z])=>[x,y+h,z]))
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  band(a,b,-.17,.056,white)
  band(a,b,.077,.152,0xcccfc9)
  band(a,b,1.018,1.088,white)
  if(screen)band(a,b,.148,.994,0xadaeaa)
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.117)
  const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  for(let j=0;j<n;j++){
   if(screen&&j)continue
   band(at(j/n),at((j+(j?.21:.42))/n),.15,1.022,white,0,true)
  }
 }
}
function* tower(nodes,frame,level,kit){
 const [u,v]=nodes[0],dx=nodes[3][0]-u,dz=nodes[3][1]-v,a=Math.atan2(dz,dx)
 const l=Math.hypot(dx,dz),w=Math.hypot(nodes[1][0]-u,nodes[1][1]-v)
 const f=frame(u,v,a,level),b=f.box
 const orient=(x,z,r)=>{
  const [U,,V]=f.pt(x,0,z)
  return frame(U,V,a+r,level)
 }
 // A recessed square at each corner leaves an open loggia behind the
 // rounded railing. The ground floor remains enclosed to the shop line.
 const r=2.46,top=24.35
 yield* towerBlockSteps({kit,f,l,w,r,top,orient})
 yield
 towerRoof({kit,f,l,w,r,top})
 for(const s of [-1,1])for(const d of [-1,1]){
  const corner=orient(l/2+d*(l/2-r),s<0?0:-w,s<0?0:Math.PI)
  const arc=Array.from({length:11},(_,i)=>[-d*s*r*Math.sin(i*tau/40),-r+r*Math.cos(i*tau/40)]),path=[[0,-r],...arc]
  corner.face(cream,path.map(([x,z])=>[x,top,z]))
 }
 const cabinet=orient(0,-1.303,Math.PI/2)
 cabinet.box(0xad3033,0,1.147,.085,.772,1.328,.183,1)
 cabinet.box(0xc5baba,.24,1.123,.187,.058,.178,.062,1,true)
}

// The return block changes direction twice before meeting II ulica.
// Follow the setbacks in the plan rather than bridging them with one box.
function* terrace(nodes,frame,level,kit){
 const f=frame(0,0,0,level),top=15.99
 for(let i=0;i<nodes.length;i++){
  yield
  const [u,v]=nodes[i],[U,V]=nodes[(i+1)%nodes.length]
  const w=Math.hypot(u-U,v-V),a=Math.atan2(v-V,u-U)
  const side=frame((u+U)*.5,(v+V)*.5,a,level),b=side.box
  if(i===16){
   // the outline in the frame of the front, for the roof behind it
   const ring=nodes.map(([p,q])=>{const x=p-(u+U)*.5,z=q-(v+V)*.5;return [x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)]})
   yield* ochreFrontSteps({kit,side,w,top})
   yield
   ochreRoof({kit,side,ring,top});continue
  }
  const visible=i===13||i===11||i===1
  const render=visible?0xcdb796:0xd4c7b3
  b(render,0,7.72,-.106,w+.084,16.73,.212)
  b(0xa29482,0,.24,.069,w+.085,.663,.199)
  b(0xe1dfd8,0,15.834,.047,w+.31,1.141,.303,1)
  b(0x767773,0,16.466,.057,w+.386,.136,.416,1)
  if(w<2)continue
  const shops=Math.max(1,Math.floor(w/4.21))
  for(let j=0;j<shops;j++)shop(side,w*((j+.5)/shops-.5),w/shops-.382,j)
  for(let j=0;j<4;j++){
   const y=3.438+j*2.952
   b(white,0,y-.106,.058,w+.218,.235,.228)
   {
    const n=Math.max(1,Math.floor(w/2.93))
    for(let k=0;k<n;k++){
     const x=w*((k+.5)/n-.5)
     pane(side,x,y+1.515,Math.min(1.574,w/n-.52),1.434,i+j*7+k,true)
     if(i>=1&&i<=13&&w>6&&k%3===1){
      balcony(side,[[x-1.42,0],[x-1.42,1.19],[x+1.42,1.19],[x+1.42,0]],y,true)
     }
    }
   }
  }
 }
 for(const [x,z,a] of [[83,-29,1.467],[85,-17,1.467],[94,-1,.625],[105,6,.625],[118,15,.625]]){
  const roof=frame(x,z,a,level+top)
  roof.box(0xcac7bd,0,.934,0,3.807,1.925,3.245)
  roof.box(0x6a6a65,0,1.925,0,4.123,.142,3.538,1)
  roof.box(0x605f5d,0,.885,1.652,1.098,1.78,.132,1)
  for(const d of [-1,1]){
   roof.box(0x99988f,2.77*d,.53,.023,.75,1.119,.825)
   roof.box(0x646563,2.77*d,1.123,.023,.898,.097,.954,1)
  }
 }
}
export function civicFlats(...args){return inTurns(null,civicFlatSteps(...args))}
export function* civicFlatSteps(city,frame,local,base,kit){
 for(const id of [peach,ochre]){
  yield
  const ring=city.D.blocks.find(t=>t[1]===id)?.[0]
  if(!ring||ring.length!==(id===peach?4:26))continue
  clearApartments(city,ring)
  const pts=ring.map(p=>local(...p))
  const level=city.ground(...ring[id===peach?0:17])-base
  if(id===peach)yield* tower(pts,frame,level,kit)
  else yield* terrace(pts,frame,level,kit)
 }
 // The low huts keep their mapped outline for collisions; the generic block
 // that stood on it is cut out of the shared chunks.
 const ring=city.D.blocks.find(t=>t[1]===pavilionId)?.[0]
 if(ring?.length===22){
  yield
  clearApartments(city,ring,true)
  const f=frame(0,0,0,Math.max(...ring.map(p=>city.ground(...p)))-base)
  pavilions({kit,pt:f.pt})
 }
}
