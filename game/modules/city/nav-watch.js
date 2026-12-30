// What lies in the way for a while: wrecks, rubble, a station that is shut. Tells nav.js about it.
//   events   world-events.js: 'station' and 'station-over', 'rubble' {id,x,z,r} and 'rubble-over'
//   cars     (x,z) -> list of cars near that place {x,z,yaw,length,width} (half sizes), as life.crowd.carsAt
const {hypot,round,abs}=Math
const NEAR=140,STILL=2.5,MOST=90,SHUT=9
export function navWatch(nav,{events=null,cars=null}={}){
 const off=[],known=new Map();let turn=0
 const name=(kind,d)=>kind+':'+(d.id??round(d.x)+','+round(d.z))
 if(events?.on){
  const put=(kind,r)=>d=>{if(Number.isFinite(d?.x)&&Number.isFinite(d?.z))nav.obstacle(name(kind,d),{x:d.px??d.x,z:d.pz??d.z,r:d.r||r})}
  for(const [kind,r] of [['station',SHUT],['rubble',2]])off.push(events.on(kind,put(kind,r)),events.on(kind+'-over',d=>{if(d)nav.obstacle(name(kind,d),null)}))
 }
 // Cars that have stood still for a while: a wreck, a patrol across the road, one that parked on the pavement.
 let ids=new WeakMap(),serial=0
 function tick({x,z}){
  if(!cars||++turn%3)return
  const now=performance.now()/1e3,seen=new Set();let list
  try{list=cars(x,z)||[]}catch{return}
  for(const c of list){
   if(!Number.isFinite(c?.x)||!Number.isFinite(c?.z)||c.disabled||hypot(c.x-x,c.z-z)>NEAR)continue
   let id=ids.get(c);if(!id)ids.set(c,id='car'+(++serial))
   seen.add(id);const old=known.get(id),yaw=c.yaw||0
   if(old&&hypot(old.x-c.x,old.z-c.z)<.25&&abs(old.yaw-yaw)<.12){if(!old.in&&now-old.since>STILL&&known.size<=MOST){old.in=true;nav.obstacle(id,{x:c.x,z:c.z,yaw,hl:c.length||2.2,hw:c.width||.95})}continue}
   if(old?.in)nav.obstacle(id,null)
   known.set(id,{x:c.x,z:c.z,yaw,since:now,in:false})
  }
  for(const [id,o] of known)if(!seen.has(id)){if(o.in)nav.obstacle(id,null);known.delete(id)}
 }
 return {tick,stop(){for(const f of off)f?.();off.length=0;known.clear()}}
}
