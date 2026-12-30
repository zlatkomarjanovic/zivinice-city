// Ulica Alije Izetbegovica, stretch 4 (630 to 840 m from the northern end: Pase Gogica to about 840 m).
// Owned by the alije4 workstream (ALIJE.md). Receives the city object plus
// city.street (alije-data.js). Return {places:[[name,x,z,yaw,pitch],...]}.
// Facts: ../Reference/Alije Izetbegovica/survey-4.md, data: alije-4-data.js.
import {hedgeLine} from './nature-hedge.js'
import {ready,building,clear} from './street-building.js'
import * as data from './alije-4-data.js'

export function segment(city){
 const {T,scene,ground,kit,street}=city
 const group=new T.Group();group.name='alije-4'
 const pt=(m,o)=>street.point(m,o)
 const has=n=>kit&&kit.has&&kit.has(n)

 // ---- buildings: only once the generator exists ----
 const outline=r=>[pt(r.from,r.near),pt(r.to,r.near),pt(r.to,r.far),pt(r.from,r.far)].map(p=>[+p.x.toFixed(2),+p.z.toFixed(2)])
 if(ready){
  for(const b of data.buildings){
   if(b.id!==undefined&&(data.kept||[]).includes(b.id))continue
   try{
    const {rect,...spec}=b
    const c=pt((rect.from+rect.to)/2,0);spec.faces=[c.x,c.z]
    if(spec.id===undefined){spec.footprint=outline(rect);clear(city,spec.footprint,{margin:.2})}
    building(city,spec)
   }catch(e){console.error('[alije-4] building '+b.name,e)}
  }
 }

 if(ready){
  // green railing strips along the west sidewalk (not in reality) and the unfinished-lawn edge
  for(const [a,b,o0,o1] of data.clearStrips||[]){try{clear(city,[pt(a,o0),pt(b,o0),pt(b,o1),pt(a,o1)].map(p=>[p.x,p.z]),{margin:.1})}catch(e){console.error('[alije-4] strip',e)}}
  for(const id of data.remove||[]){
   try{const hit=(city.D?.blocks||[]).find(e=>e[1]===id);if(hit)clear(city,hit[0],{margin:.3})}catch(e){console.error('[alije-4] remove '+id,e)}
  }
 }
 // hard aprons are drawn by roads from data.aprons (alije-roads.js), no stand-in meshes here
 const heightOf=new Map()
 const natural=name=>{
  if(heightOf.has(name))return heightOf.get(name)
  const b=new T.Box3().setFromObject(kit.get(name));const h=Math.max(.01,b.max.y-b.min.y)
  heightOf.set(name,h);return h
 }
 // ---- trees ----
 try{
  for(const t of data.trees){
   const name='tree_'+t.kind
   if(!has(name))continue
   const p=pt(t.m,t.off)
   group.add(kit.place(name,p.x,ground(p.x,p.z),p.z,(t.m*7.31)%6.28,t.h/natural(name)))
  }
 }catch(e){console.error('[alije-4] trees',e)}
 // ---- hedges: procedural clipped boxes (no plant_ asset in the kit yet), 1 m modules ----
 try{
  const leafy=hedgeLine(city,data.hedges.map(h=>{const a=pt(h.from,h.off),b=pt(h.to,h.off);return [a.x,a.z,b.x,b.z,.8,h.h]}),'Alije Izetbegovića · živica 4')
  if(leafy)group.add(leafy)
  else {
  const hedgeKit=has('plant_hedge_1m')
  const mat=new T.MeshStandardMaterial({color:'#3c6b2e',roughness:.95})
  const geo=new T.BoxGeometry(1,1,.8);geo.translate(.5,0,0)
  for(const h of data.hedges){
   for(let m=h.from;m<h.to;m+=1){
    const a=pt(m,h.off),b=pt(m+1,h.off)
    const yaw=Math.atan2(-(b.z-a.z),b.x-a.x)
    if(hedgeKit){
     const o=kit.place('plant_hedge_1m',a.x,ground(a.x,a.z),a.z,yaw,1)
     o.scale.y=h.h/natural('plant_hedge_1m');group.add(o)
    }else{
     const o=new T.Mesh(geo,mat);o.position.set(a.x,ground(a.x,a.z)-.05+h.h/2,a.z);o.rotation.y=yaw
     o.scale.set(Math.hypot(b.x-a.x,b.z-a.z)+.02,h.h,1);o.castShadow=true;o.receiveShadow=true;group.add(o)
    }
   }
  }
  }
 }catch(e){console.error('[alije-4] hedges',e)}
 // ---- fences: 2.5 m modules, local +x runs along the fence ----
 try{
  for(const f of data.fences){
   if(!has(f.type))continue
   const L=f.to-f.from,n=Math.max(1,Math.round(L/2.5)),len=L/n
   for(let j=0;j<n;j++){
    const a=pt(f.from+j*len,f.off),b=pt(f.from+(j+1)*len,f.off)
    const l=Math.hypot(b.x-a.x,b.z-a.z)
    const o=kit.place(f.type,a.x,Math.min(ground(a.x,a.z),ground(b.x,b.z)),a.z,Math.atan2(-(b.z-a.z),b.x-a.x),1)
    o.scale.set(l/2.5,f.h/natural(f.type),1);group.add(o)
   }
  }
 }catch(e){console.error('[alije-4] fences',e)}
 try{
  for(const p of data.props){
   if(!has(p.asset))continue
   const q=pt(p.m,p.off)
   group.add(kit.place(p.asset,q.x,ground(q.x,q.z),q.z,q.yaw+(p.yaw||0),1))
  }
 }catch(e){console.error('[alije-4] props',e)}

 scene.add(group)
 return {places:[]}
}
