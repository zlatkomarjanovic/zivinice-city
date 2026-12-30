// Ulica Alije Izetbegovica, stretch 5 (840 to 1042 m from the northern end: about 840 m to Rudarska).
// Owned by the alije5 workstream (ALIJE.md). Receives the city object plus
// city.street (alije-data.js). Return {places:[[name,x,z,yaw,pitch],...]}.
// Facts: ../Reference/Alije Izetbegovica/survey-5.md, data: alije-5-data.js.
import {hedgeLine} from './nature-hedge.js'
import {ready,building,clear} from './street-building.js'
import * as data from './alije-5-data.js'

export function segment(city){
 const {T,scene,ground,kit,street}=city
 const group=new T.Group();group.name='alije-5';group.userData.street=true
 const pt=(m,o)=>street.point(m,o)
 const has=n=>kit&&kit.has&&kit.has(n)

 // ---- wrong fragments: automatic fence rows, gate pillars and trees beside the street ----
 // (the real fences, gates and trees come from the data below). Narrow strips 5.3 to 8.2 m from the centreline.
 try{
  if(ready&&clear){
   for(const [a,b] of [[5.3,8.2],[-8.2,-5.3]]){
    for(let m=845;m<1044;m+=12){
     const m2=Math.min(1044,m+12),poly=[]
     for(let k=0;k<=3;k++){const q=pt(m+(m2-m)*k/3,a);poly.push([+q.x.toFixed(2),+q.z.toFixed(2)])}
     for(let k=3;k>=0;k--){const q=pt(m+(m2-m)*k/3,b);poly.push([+q.x.toFixed(2),+q.z.toFixed(2)])}
     clear(city,poly,{margin:.3})
    }
   }
  }
 }catch(e){console.error('[alije-5] clear',e)}
 // ---- buildings: only once the generator exists ----
 if(ready){
  const outline=(from,to,near,far)=>[pt(from,near),pt(to,near),pt(to,far),pt(from,far)].map(p=>[+p.x.toFixed(2),+p.z.toFixed(2)])
  for(const spec of data.buildings){
   try{
    const s={...spec}
    if(s.footprint==='apartment'){const a=data.apartment,c=pt((a.from+a.to)/2,0);s.footprint=outline(a.from,a.to,a.near,a.far);s.faces=[c.x,c.z]}
    else if(s.footprint==='hall'){const L=data.leantos,[a,b]=L.hall;s.footprint=outline(a,b,L.hallNear,L.hallFar);s.faces=[pt((a+b)/2,0).x,pt((a+b)/2,0).z]}
    else if(data.leantos[s.footprint]){const [a,b]=data.leantos[s.footprint],L=data.leantos;s.footprint=outline(a,b,L.near,L.far);s.faces=[pt((a+b)/2,0).x,pt((a+b)/2,0).z]}
    else delete s.footprint
    building(city,s)
   }catch(e){console.error('[alije-5] building '+(spec.name||spec.id),e)}
  }
 }

 // ---- helpers placing kit assets ----
 const heightOf=new Map()
 const natural=name=>{
  if(heightOf.has(name))return heightOf.get(name)
  const b=new T.Box3().setFromObject(kit.get(name));const h=Math.max(.01,b.max.y-b.min.y)
  heightOf.set(name,h);return h
 }
 // trees
 try{
  for(const t of data.trees){
   const name='tree_'+t.kind
   if(!has(name)){console.warn('[alije-5] missing kit asset',name);continue}
   const p=pt(t.m,t.off)
   group.add(kit.place(name,p.x,ground(p.x,p.z),p.z,(t.m*7.31)%6.28,t.h/natural(name)))
  }
 }catch(e){console.error('[alije-5] trees',e)}
 // hedges: 1 m long modules laid along the street
 try{
  const leafy=hedgeLine(city,data.hedges.map(h=>{const a=pt(h.from,h.off),b=pt(h.to,h.off);return [a.x,a.z,b.x,b.z,.8,h.h]}),'Alije Izetbegovića · živica 5')
  if(leafy)group.add(leafy)
  else if(has('plant_hedge_1m')){
   for(const h of data.hedges){
    for(let m=h.from;m<h.to;m+=1){
     const a=pt(m,h.off),b=pt(m+1,h.off)
     const o=kit.place('plant_hedge_1m',a.x,ground(a.x,a.z),a.z,Math.atan2(-(b.z-a.z),b.x-a.x),1)
     o.scale.y=h.h/natural('plant_hedge_1m');group.add(o)
    }
   }
  }
 }catch(e){console.error('[alije-5] hedges',e)}
 const tinted=new Map()
 const tint=(o,key,color)=>{o.traverse(m=>{if(!m.isMesh)return;const k=key+m.name+m.id%1;if(!Array.isArray(m.material)){const kk=key+'|'+m.material.uuid;if(!tinted.has(kk)){const c=m.material.clone();c.color.set(color);tinted.set(kk,c)}m.material=tinted.get(kk)}})}
 // fences: 2.5 m modules, local +x runs along the fence
 try{
  for(const f of data.fences){
   if(!has(f.type))continue
   const L=f.to-f.from,n=Math.max(1,Math.round(L/2.5)),len=L/n
   for(let j=0;j<n;j++){
    const a=pt(f.from+j*len,f.off),b=pt(f.from+(j+1)*len,f.off)
    const l=Math.hypot(b.x-a.x,b.z-a.z)
    const o=kit.place(f.type,a.x,Math.min(ground(a.x,a.z),ground(b.x,b.z)),a.z,Math.atan2(-(b.z-a.z),b.x-a.x),1)
    o.scale.set(l/2.5,f.h/natural(f.type),1);if(f.color)tint(o,f.type+f.color,f.color);group.add(o)
   }
  }
 }catch(e){console.error('[alije-5] fences',e)}
 // props
 try{
  for(const p of data.props){
   if(!has(p.asset))continue
   const q=pt(p.m,p.off)
   // A traffic sign is only wished for, sign-plan.js finds its place.
   if(/^prop_sign_/.test(p.asset)){(city.D.signWish??=[]).push({kind:p.asset,x:q.x,z:q.z,yaw:q.yaw+(p.yaw||0)});continue}
   if(/^prop_pole/.test(p.asset))(city.D.poles??=[]).push({x:q.x,z:q.z,cls:'power',h:9,r:.13,name:p.asset})
   group.add(kit.place(p.asset,q.x,ground(q.x,q.z),q.z,q.yaw+(p.yaw||0),1))
  }
 }catch(e){console.error('[alije-5] props',e)}

 scene.add(group)
 return {places:[]}
}
