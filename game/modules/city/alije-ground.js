// Ulica Alije Izetbegovica: the ground people walk on, 6 to 628 m, and the hard forecourts of the southern part.
// Source: the owner's film of 28 September 2024 (frames 00:20 to 06:35) and Street View of September 2025.
// Seen: a raised pavement with kerb stones on both sides, grey hexagonal blocks in the north, large grey slabs with
// brick-coloured stripes past Mese Selimovica, yellow wedge blocks set against the kerb every two to three metres,
// planes in round stone rings or cobbled beds. Offsets are read off the film (estimated to half a metre).
import {walks,forecourts,WALK_LIFT,OWN_KERB,surface,strip,cover} from './alije-roads.js'
import {trees as trees2} from './alije-2-data.js'
import {trees as trees3} from './alije-3-data.js'
import {locate,point} from './alije-data.js'
import {pattern} from './alije-paving.js'
import {legsNear} from './engine/legs-near.js'
import {kerbStone,softFaces} from './soft-box.js'
const {abs,min,max,floor,round,hypot,atan2,sign}=Math

// A plane of the street: the photographed crowns are wide and carried high, the kit tree is slim.
export function crown(T,x,y,z,yaw,s){
 const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),new T.Vector3(s*1.3,s*1.1,s*1.3))
 return [x,y,z,yaw,s,m]
}

// ---- rows: half a metre of pavement each, left out where a side street comes in ------------------------------------
const STEP=.5,CORNER=2.8
export function openRows(roads){
 const segs=[]
 for(const [k,w,p,name,bridge] of roads){
  if(k!=='road'||bridge)continue
  const main=[p[0],p[p.length>>1],p.at(-1)].every(q=>locate(q[0],q[1]).distance<3.5)
  if(!main)for(let i=1;i<p.length;i++)segs.push([...p[i-1],...p[i],w/2])
 }
 const at=legsNear(segs,.6)
 const near=(x,z)=>{for(const [a,b,c,d,h] of at(x,z)){const dx=c-a,dz=d-b,l=dx*dx+dz*dz||1,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/l));if(hypot(a+dx*t-x,b+dz*t-z)<h+.55)return true}return false}
 return walks.map(w=>{
  const n=round((w.to-w.from)/STEP),open=new Uint8Array(n),s=sign(w.inner),far=min(abs(w.outer),8.5)
  for(let i=0;i<n;i++){
   const m=w.from+(i+.5)*STEP;let ok=1
   for(let o=abs(w.inner)+.1;o<=far&&ok;o+=.8){const p=point(m,s*o);if(near(p.x,p.z))ok=0}
   open[i]=ok
  }
  return open
 })
}
// The carriageway drawn by the game wanders up to .7 m from the axis of alije-data.js: the kerb follows the carriageway.
export function drift(roads){
 const way=roads.filter(([k,,,name])=>k==='road'&&name==='Alije Izetbegovića').sort((a,b)=>b[2].length-a[2].length)[0]
 const l=(way?way[2]:[]).map(q=>locate(q[0],q[1])).sort((a,b)=>a.metres-b.metres)
 return m=>{
  if(!l.length)return 0
  let i=l.findIndex(q=>q.metres>=m);if(i<0)i=l.length-1
  if(!i)return l[0].offset
  const a=l[i-1],b=l[i];return a.offset+(b.offset-a.offset)*min(1,max(0,(m-a.metres)/((b.metres-a.metres)||1)))
 }
}
let rows=null,shift=()=>0
export function height(x,z){
 if(!rows||x<-80||x>235||z<-490||z>150)return 0
 const L=locate(x,z)
 if(L.distance>26)return 0
 for(let k=0;k<walks.length;k++){
  const w=walks[k]
  if(L.metres<w.from||L.metres>=w.to||L.offset*w.inner<0)continue
  const o=abs(L.offset)
  if(o>=abs(w.inner)+sign(w.inner)*shift(L.metres)&&o<=abs(w.outer)&&rows[k][min(rows[k].length-1,floor((L.metres-w.from)/STEP))])return w.lift||WALK_LIFT
 }
 return 0
}

// The OSM way runs north, opposite the increasing survey station. Show both
// live traffic lanes before the zebra, after the side junctions. Positions
// are estimates. Keep the surveyed gap in the longitudinal line intact.
export function approachArrows({T,scene,ground},driftAt){
 const coords=[]
 for(const m of [65,137,270,379,487,650,774,944]){
  for(const lane of [-1.69,1.69]){
   const p=(u,v)=>{
    const q=point(m+v,lane+u+driftAt(m+v))
    return [q.x,ground(q.x,q.z)+.155,q.z]
   }
   const a=p(-.108,1.97),b=p(.108,1.97),c=p(.108,-.52),d=p(-.108,-.52)
   coords.push(...a,...c,...b,...c,...a,...d,...p(.58,-.52),...p(-.58,-.52),...p(0,-2.05))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.computeVertexNormals()
 const paint=new T.MeshStandardMaterial({color:0xd2d0bf,roughness:.84,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const mesh=new T.Mesh(g,paint)
 mesh.name='Alije · smjer dvije trake'
 mesh.receiveShadow=true
 scene.add(mesh)
 return mesh
}
export function pavement(city){
 const {T,scene,ground,D}=city
 rows=openRows(D.roads);shift=drift(D.roads)
 approachArrows(city,shift)
 const group=new T.Group();group.name='alije-ground';group.userData.street=true
 const kinds=new Map(),bucket=k=>{let b=kinds.get(k);if(!b)kinds.set(k,b={p:[],uv:[],c:[],i:[]});return b}
 const kerbs=[],wedges=[],corners=[]
 const Y=(x,z,lift=WALK_LIFT)=>ground(x,z)+lift
 for(let k=0;k<walks.length;k++){
  const w=walks[k],s=sign(w.inner),a=abs(w.inner),b=abs(w.outer),open=rows[k],lift=w.lift||WALK_LIFT,edge=m=>w.from>=511?0:shift(m)
  cover(strip(w.from,w.to,w.inner,w.outer))
  // across the pavement: one metre of the pattern, the brick-coloured band, the pattern to the front
  const cuts=[[a,a+1.1,w.type],[a+1.1,min(b,a+1.95),'band']]
  for(let o=a+1.95;o<b-.05;o+=2)cuts.push([o,min(b,o+2),w.type])
  const joins=(m,end)=>walks.some(q=>q!==w&&q.inner*w.inner>0&&abs((end?q.from:q.to)-m)<.01)
  for(let i=0;i<open.length;){
   if(!open[i]){i++;continue}
   let j=i;while(j<open.length&&open[j])j++
   const m0=w.from+i*STEP,m1=w.from+j*STEP
   // Free ends turn into the side street in a quarter circle, as every corner of the street does.
   const turn=[joins(m0,false)?0:min(CORNER,(m1-m0)/3,b-a-.4),joins(m1,true)?0:min(CORNER,(m1-m0)/3,b-a-.4)]
   const swing=m=>{let r=0;for(const [R,d] of [[turn[0],m0+turn[0]-m],[turn[1],m-m1+turn[1]]])if(R&&d>0)r=max(r,R-Math.sqrt(max(0,R*R-d*d)));return r}
   const rows=[];for(let q=0,n=max(1,round((m1-m0)/2));q<=n;q++)rows.push(m0+(m1-m0)*q/n)
   for(const [R,m,k] of [[turn[0],m0,1],[turn[1],m1,-1]])if(R)for(let q=1;q<9;q++)rows.push(m+k*R*(1-Math.cos(q*Math.PI/18)))
   rows.sort((p,q)=>p-q);const n=rows.length-1
   for(const [o0,o1,kind] of cuts){
    const t=bucket(kind)
    for(let q=0;q<=n;q++){
     const m=rows[q],low=a+swing(m)+s*edge(m)
     for(const o_ of [o0,o1]){
      const o=o_===a?low:max(o_,low)
      const P=point(m,s*o),v=.93+.1*Math.sin(m*.37+o)*Math.cos(o*.9-m*.11)
      t.p.push(P.x,Y(P.x,P.z,lift),P.z);t.uv.push(m/2.4,o/2.4);t.c.push(v,v,v)
     }
     if(q<n){
      // in a rounded corner a row can shrink to nothing: no empty triangles
      const e=t.p.length/3-2,wide=r=>{const l=a+swing(r)+s*edge(r);return max(o1,l)-(o0===a?l:max(o0,l))>1e-4}
      if(wide(m))s>0?t.i.push(e,e+1,e+2):t.i.push(e,e+2,e+1)
      if(wide(rows[q+1]))s>0?t.i.push(e+1,e+3,e+2):t.i.push(e+1,e+2,e+3)
     }
    }
   }
   // slab pavements carry a brick-coloured cross stripe about every six metres
   if(w.type==='slab')for(let m=m0+3;m<m1-1;m+=6.2){
    const t=bucket('band'),e=t.p.length/3
    for(const mm of [m,m+.42])for(const o of [a+1.95,b]){const P=point(mm,s*o);t.p.push(P.x,Y(P.x,P.z,lift)+.006,P.z);t.uv.push(mm/2.4,o/2.4);t.c.push(1,1,1)}
    s>0?t.i.push(e,e+1,e+2,e+1,e+3,e+2):t.i.push(e,e+2,e+1,e+1,e+2,e+3)
   }
   // between 557 and 627 m the yellow and white kerb blocks of walk-start.js stand in front of the stones
   const own=m=>m>OWN_KERB[0]&&m<OWN_KERB[1]
   for(let m=m0+turn[0]+.5;m<m1-turn[1]-.3;m+=1)kerbs.push([m,s*(own(m)?a+.03:a-.07)+edge(m),0,lift])
   // the kerb follows the corner and goes on into the side street
   for(const [R,m,k] of [[turn[0],m0,1],[turn[1],m1,-1]]){
    if(!R)continue
    const stones=max(3,round(R*Math.PI/2/.62)),patch=[]
    for(let q=0;q<stones;q++){const f=(q+.5)/stones*Math.PI/2,r=R+.07;kerbs.push([m+k*(R-r*Math.sin(f)),s*(a+R-r*Math.cos(f))+edge(m),s*k*f,lift,R*Math.PI/2/stones+.03])}
    for(let o=a+R+s*edge(m)+.5;o<min(b,a+5);o+=1)kerbs.push([m+k*.05,s*o,Math.PI/2,lift])
    // asphalt in the corner that the square end used to cover
    for(let q=0;q<=8;q++){const f=q/8*Math.PI/2,r=R+.02;patch.push(point(m+k*(R-r*Math.sin(f)),s*(a+R-r*Math.cos(f))+edge(m)))}
    corners.push([point(m-k*.35,s*(a-.35)+edge(m)),point(m+k*(R+.3),s*(a-.35)+edge(m)),...patch,point(m-k*.35,s*(a+R+.1)+edge(m))].map(P=>[P.x,P.z]))
   }
   if(w.yellow||s>0)for(let m=m0+turn[0]+.8;m<m1-turn[1]-.6;m+=2.6)if(!own(m))wedges.push([m,s])
   i=j
  }
 }
 for(const [kind,t] of kinds){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(t.c,3))
  g.setIndex(t.i);g.computeVertexNormals();g.computeBoundingSphere()
  const n=g.attributes.normal.array;for(let q=1;q<n.length;q+=3)n[q]=abs(n[q])
  const mat=new T.MeshStandardMaterial({map:pattern(T,kind),vertexColors:true,roughness:.93,side:T.DoubleSide,envMapIntensity:.35})
  mat.userData.weather={value:1}
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='Pločnik: '+kind;group.add(mesh)
 }
 const M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),size=new T.Vector3(),v=new T.Vector3(),tone=new T.Color()
 const stone=new T.MeshStandardMaterial({color:0xbdbab2,roughness:.88,envMapIntensity:.6});stone.userData.cityFinish='masonry'
 // kerb stones, one metre long
 {
  const kinds=[0,1,2].map(variant=>kerbs.map((k,i)=>[k,i]).filter(([,i])=>(i*5+(i>>2))%3===variant))
  kinds.forEach((list,variant)=>{
  const im=new T.InstancedMesh(kerbStone(T,{w:.17,h:.36,r:.022,variant,along:'z',length:.985}),stone,list.length)
  list.forEach(([[m,o,turn,lift,long=1],i],j)=>{
   const P=point(m,o);q.setFromAxisAngle(up,P.yaw+turn)
   M.compose(v.set(P.x,Y(P.x,P.z,lift)+.012-.18,P.z),q,size.set(1,1,long));im.setMatrixAt(j,M)
   im.setColorAt(j,tone.setScalar(.84+((i*37)%11)/11*.2))
  })
  im.receiveShadow=true;im.name='Ivičnjaci';im.computeBoundingSphere();group.add(im)
  })
 }
 // yellow wedge blocks against the kerb, paint worn
 {
  // A wedge with broken edges: the upper side leans back towards the kerb.
  const at=[],out=[],lean=([x,y,z])=>[x>0&&y>0?-.02-(.12-x):x,y,z],slope=[.13/Math.hypot(.13,.14),.14/Math.hypot(.13,.14),0]
  for(const {p,n} of softFaces(.24,.13,.46,.012,['y-']))for(let i=2;i<p.length;i++)for(const k of [0,i-1,i]){at.push(...lean(p[k]));out.push(...(n[k][0]>0?slope:n[k]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute(out,3));g.setAttribute('uv',new T.Float32BufferAttribute(at.flatMap((_,i)=>i%3===2?[]:[at[i]*2]),2))
  const im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:.86}),wedges.length)
  const paint=['#c79f2e','#b98f2c','#cda73a','#c4b78f']
  wedges.forEach(([m,s],i)=>{
   const P=point(m,s*3.52+shift(m));q.setFromAxisAngle(up,P.yaw+(s>0?0:Math.PI))
   M.compose(v.set(P.x,ground(P.x,P.z)+.135+.06,P.z),q,one);im.setMatrixAt(i,M);im.setColorAt(i,tone.set(paint[(i*7)%4]))
  })
  im.receiveShadow=true;im.name='Žuti rubnici';im.computeBoundingSphere();group.add(im)
 }
 // planted beds: a round stone ring north of 352 m, a low square of cobbles further south
 try{
  const beds=[...trees2.filter(t=>t.kind==='plane').map(t=>[t.metres,t.offset,t.ring]),...trees3.filter(t=>t.kind==='plane'&&abs(t.off)<8).map(t=>[t.m,t.off,false])]
  const make=(list,geo,mat,lift)=>{if(!list.length)return;const im=new T.InstancedMesh(geo,mat,list.length);list.forEach(([m,o],i)=>{const P=point(m,o);q.setFromAxisAngle(up,P.yaw);M.compose(v.set(P.x,Y(P.x,P.z)+lift,P.z),q,one);im.setMatrixAt(i,M)});im.receiveShadow=im.castShadow=true;im.computeBoundingSphere();im.name='Sadni krug';group.add(im)}
  const cobble=city.pbr?.has?.('river_stones')?city.pbr.get('river_stones',{color:'#97958f',scale:.6}):stone,soil=city.pbr?.has?.('earth')?city.pbr.get('earth',{color:'#6b5a48'}):stone
  // Rim segments and guards belong to the same live layer as the trunks.
  make(beds.filter(b=>b[2]),new T.CylinderGeometry(.74,.74,.1,40),soil,.1)
  const frame=new T.Shape([[-.75,-.75],[.75,-.75],[.75,.75],[-.75,.75]].map(a=>new T.Vector2(...a)));frame.holes.push(new T.Path([[-.6,-.6],[-.6,.6],[.6,.6],[.6,-.6]].map(a=>new T.Vector2(...a))))
  const edge=new T.ExtrudeGeometry(frame,{depth:.09,bevelEnabled:true,bevelSize:.01,bevelOffset:-.01,bevelThickness:.01,bevelSegments:1});edge.rotateX(-Math.PI/2)
  make(beds.filter(b=>!b[2]),edge,stone,-.03);make(beds.filter(b=>!b[2]),new T.BoxGeometry(1.22,.03,1.22),soil,.015)
 }catch(e){console.error('[alije-ground] beds',e)}
 for(const p of corners)surface(city,p,{type:'road'})
 // flush hard ground further south: asphalt, concrete, cobbles and gravel where the cars stand
 const kindOf={terracotta:'pavers_terracotta'}
 for(const f of forecourts){
  // short pieces, so that a side street can stay open
  const probe=openPieces(D.roads,f)
 for(const [a,b] of probe){
   // the inner edge follows the drawn carriageway, no strip of lawn stays between them
   const A=[],B=[],n=max(1,round((b-a)/4))
   for(let i=0;i<=n;i++){const m=a+(b-a)*i/n,s=sign(f.inner),e=point(m,abs(f.inner)>5?f.inner:s*3.45+shift(m)),o=point(m,f.outer);A.push([e.x,e.z]);B.push([o.x,o.z])}
   surface(city,[...A,...B.reverse()],{type:kindOf[f.surface]||f.surface})
  }
 }
 scene.add(group)
 return group
}
// Pieces of a strip that no side street crosses.
export function openPieces(roads,f){
 const segs=[]
 for(const [k,w,p,,bridge] of roads){
  if(k!=='road'||bridge||[p[0],p[p.length>>1],p.at(-1)].every(q=>locate(q[0],q[1]).distance<3.5))continue
  for(let i=1;i<p.length;i++)segs.push([...p[i-1],...p[i],w/2+.1])
 }
 const at=legsNear(segs,.05),s=sign(f.inner),far=min(abs(f.outer),9),out=[];let start=null
 for(let m=f.from;m<=f.to+1e-6;m+=.5){
  let hit=m>f.to-.01
  for(let o=abs(f.inner)+.3;o<=far&&!hit;o+=1){const P=point(m,s*o);hit=at(P.x,P.z).some(([a,b,c,d,h])=>{const dx=c-a,dz=d-b,t=max(0,min(1,((P.x-a)*dx+(P.z-b)*dz)/(dx*dx+dz*dz||1)));return hypot(a+dx*t-P.x,b+dz*t-P.z)<h})}
  if(hit){if(start!==null&&m-start>=1)out.push([start,m]);start=null}else if(start===null)start=m
 }
 if(start!==null&&f.to-start>=1)out.push([start,f.to])
 return out
}
