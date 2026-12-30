// Puts the houses of homes-form.js on the family houses of the map. The base mesh (city.py) drew every one
// of them as the same block: plinth, four walls with painted windows, a dark red hip. That block is taken
// out here triangle by triangle, on the whole outline, and the new house stands on the same outline.
// homes-dress.js asks for the houses cell by cell, near the visitor or for the cook; far away in the
// browser the same house stands as a plain body without openings.
import {buildHouse,makeSink,ringOf,pieces} from './homes-form.js'
import {chooseHouseSteps} from './homes-choose.js'
import {inTurns} from './engine/in-turns.js'
const {hypot,abs,floor,cos,sin,min,max}=Math
// Wall colours read from the film, by building number.
const SEEN={944701749:'e6dcc3',944701750:'e6c9c0',944701751:'e8dcc6'}
// What the base mesh builds a house of.
const BODY=['flat','white','ivory','cream','apricot','pink','blue','tile','rust','wood','glass','metal']

// The cook already cut the base shells and baked the houses, gardens and openings.
// Only bypass the classic planner if the verified index accounts for every shell.
export function tiledHouseShells({tileFacades,facts,drawn,exportParts,chunks,mats}){
 if(!tileFacades||!facts||!drawn||!exportParts||globalThis.bakeStart)return false
 if(!['homes','windows','house-openings'].every(k=>facts.whole.includes(k)&&Object.hasOwn(facts.rest,k)))return false
 const body=new Set(BODY.map(k=>mats[k]).filter(Boolean)),rows=new Map(),retired=[]
 for(let i=0;i<exportParts.length;i++){
  const mesh=exportParts[i]
  if(mesh&&body.has(mesh.material))rows.set(mesh,facts.parts[i])
 }
 for(const [mesh] of chunks){
  if(!body.has(mesh.material))continue
  const kind=rows.get(mesh)
  if(kind==='r')retired.push(mesh)
  else if(kind!=='t')return false
 }
 // town.replace hides 't'. Fully cut rows have no replacement ID and the
 // distance pass would otherwise bring the original buildings back.
 for(const mesh of retired){mesh.visible=false;mesh.userData.replaced=true}
 return true
}

export function townHouses(o){const run=townHousesSteps(o);for(;;){const r=run.next();if(r.done)return r.value}}
export function* townHousesSteps({T,D,ground,pbr,dress,polys,cent,bb,near,inside,byId,entryOf,roadFor,taken,tall}){
 const plans=new Map(),blocks=D.blocks,list=[]
 for(const i of dress){
  yield
  const id=blocks[i][1],row=byId.get(id),ring=ringOf(polys[i]),n=ring.length,floors=max(1,min(4,row[3]))
  let area=0;ring.forEach(([a,b],k)=>{const [c,d]=ring[(k+1)%n];area+=(a*d-c*b)/2});area=abs(area)
  if(row[3]>4||tall.has(i)&&area>340)continue
  const E=ring.map((a,k)=>{const b=ring[(k+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)||1;return {a,L,t:[dx/L,dz/L],n:[-dz/L,dx/L]}})
  let front=-1,entry=entryOf.get(i),u=0,bd=1e9
  if(entry)E.forEach((e,k)=>{if(cos(entry.a)*e.n[0]+sin(entry.a)*e.n[1]<.7)return
   const s=(entry.x-e.a[0])*e.t[0]+(entry.z-e.a[1])*e.t[1],l=abs((entry.x-e.a[0])*e.n[0]+(entry.z-e.a[1])*e.n[1]);if(l<bd&&s>-.5&&s<e.L+.5){bd=l;front=k;u=max(0,min(e.L,s))}})
  if(front<0){entry=null;let bs=1e9;E.forEach((e,k)=>{if(e.L<3)return;const rd=roadFor(e.a[0]+e.t[0]*e.L/2,e.a[1]+e.t[1]*e.L/2);if(!rd)return;const al=(e.n[0]*rd.rx+e.n[1]*rd.rz)/rd.l;if(al<.6||rd.d>45)return;const sc=rd.d-e.L*.05-al*3;if(sc<bs){bs=sc;front=k}})}
  if(front<0){let l=0;E.forEach((e,k)=>{if(e.L>l){l=e.L;front=k}})}
  const form=pieces(ring,front);if(!form)continue
  const m=form.list[0],W=m.u1-m.u0,Dp=m.v1-m.v0,f=E[front],rd=roadFor(f.a[0]+f.t[0]*f.L/2,f.a[1]+f.t[1]*f.L/2)
  if(min(W,Dp)<2.2)continue
  const [cx,cz]=cent[i],side=E.filter((e,k)=>k!==front&&e.L>3&&[.3,.7].every(s=>taken(e.a[0]+e.t[0]*e.L*s+e.n[0]*1.1,e.a[1]+e.t[1]*e.L*s+e.n[1]*1.1,i))).length
  const q={i,id,x:cx,z:cz,floors,W,area,short:min(W,Dp),garage:!!entry?.garage,entry:!!entry,road:rd?rd.d:99,roadW:rd?.w||0,narrow:side,centre:hypot(cx,cz+330)}
  list.push(q);plans.set(i,{i,id,ring,front,floors,entry:entry?{u,garage:!!entry.garage}:null,colour:SEEN[id],ground,base:ground(cx,cz),blind:(x,z)=>taken(x,z,i)})
 }
 list.sort((a,b)=>a.id-b.id)
 yield
 const chosen=yield* chooseHouseSteps(list)
 for(const [i,p] of plans){p.design=chosen.of.get(i);if(!p.design)plans.delete(i)}

 yield
 // The old block of a house: a triangle belongs to it when a point just behind its face lies on the outline.
 function clear(...args){return inTurns(null,clearSteps(...args))}
 function* clearSteps(chunks,mats){
  const body=new Set(BODY.map(k=>mats[k]).filter(Boolean));let gone=0
  for(const [mesh] of chunks){
   if(!body.has(mesh.material))continue
   const g=mesh.geometry,p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:min(p.length/3,g.drawRange.start+g.drawRange.count)
   let cut=0,keep=null
   for(let q=0;q<n;q+=3){
    if(!(q&2047))yield
    const a=ix?ix[q]:q,b=ix?ix[q+1]:q+1,c=ix?ix[q+2]:q+2,A=a*3,B=b*3,C=c*3
    let nx=(p[B+1]-p[A+1])*(p[C+2]-p[A+2])-(p[B+2]-p[A+2])*(p[C+1]-p[A+1]),ny=(p[B+2]-p[A+2])*(p[C]-p[A])-(p[B]-p[A])*(p[C+2]-p[A+2]),nz=(p[B]-p[A])*(p[C+1]-p[A+1])-(p[B+1]-p[A+1])*(p[C]-p[A]);const l=hypot(nx,ny,nz)||1
    const x0=(p[A]+p[B]+p[C])/3,z0=(p[A+2]+p[B+2]+p[C+2])/3,x=x0-nx/l*.45,z=z0-nz/l*.45
    let hit=false;for(const i of near(x,z))if(plans.has(i)&&x>=bb[i][0]&&x<=bb[i][2]&&z>=bb[i][1]&&z<=bb[i][3]&&inside(polys[i],x,z)){hit=true;break}
    if(hit){
     if(!keep){
      keep=new Array(q)
      for(let l=0;l<q;l++)keep[l]=ix?ix[l]:l
     }
     cut++
    }else if(keep)keep.push(a,b,c)
   }
   if(cut){gone+=cut;g.setIndex(keep);if(!keep.length)mesh.visible=false;if(!ix)g.setDrawRange(0,Infinity)}
  }
  return gone
 }
 const materials=new Map(),material=name=>{let m=materials.get(name);if(!m){m=pbr.get(name,{color:'#fcfcfc'});m.vertexColors=true;materials.set(name,m)}return m}
 const far=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,envMapIntensity:.5});far.name='Dressed far'
 const geometry=(g,k=1)=>{const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(g.p,3));o.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));o.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));o.setAttribute('color',new T.Float32BufferAttribute(k===1?g.c:g.c.map(v=>v*k),3));o.setIndex(g.i);o.computeBoundingSphere();return o}
 // All houses of one cell into one sink.
 function cell(ids,x,z,isFar){
  const S=makeSink([x,z]);S.far=!!isFar
  for(const i of ids){const p=plans.get(i);if(!p)continue;try{const r=buildHouse(p,p.design,S);if(r&&!isFar)p.info=r}catch(e){console.error('[houses]',p.id,p.design.n,e)}}
  return S
 }
 function farMesh(ids,x,z){
  const S=cell(ids,x,z,true),g={p:[],n:[],uv:[],c:[],i:[]}
  for(const q of Object.values(S.G)){const o=g.p.length/3;for(const k of ['p','n','uv','c'])for(const v of q[k])g[k].push(v);for(const v of q.i)g.i.push(v+o)}
  if(!g.i.length)return null
  const m=new T.Mesh(geometry(g,.72),far);m.name='Dressed far';m.receiveShadow=true;m.castShadow=true;return m
 }
 // Where the door and its steps are, for the yards: {x,z,n:[x,z],reach,w,garage}. Known before the house is drawn.
 const porch=i=>{const p=plans.get(i);if(!p)return null;if(p.porch===undefined){const S=makeSink();S.far=true;const r=buildHouse(p,p.design,S),o=r?.door,g=r?.garage,at=(q,d)=>[q.w.A[0]+q.w.t[0]*q.u+q.w.n[0]*d,q.w.A[1]+q.w.t[1]*q.u+q.w.n[1]*d];p.porch=o||g?{aux:!!p.design.aux,door:o&&{at:at(o,0),n:o.w.n,t:o.w.t,reach:o.reach||1.2,wide:o.wide||1.6},garage:g&&{at:at(g,0),n:g.w.n,t:g.w.t}}:null}return p.porch}
 return {plans,clear,clearSteps,cell,geometry,material,farMesh,porch,used:chosen.used,list}
}
// Doors that the map does not know, as rows [i,x,z,angle] like those of residential-data.js: the yard plan leads a path there.
export function yardDoors(homes,data){
 const known=new Set([...(data?.links||[]),...(data?.doors||[])].map(r=>r[0])),out=[]
 for(const i of homes.plans.keys()){if(known.has(i))continue;const q=homes.porch(i);if(!q||q.aux||!q.door)continue;out.push([i,q.door.at[0],q.door.at[1],Math.atan2(q.door.n[1],q.door.n[0])])}
 return out
}
