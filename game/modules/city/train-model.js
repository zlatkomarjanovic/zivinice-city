// The train of station.js: ŽFBH 661-267 and two kinds of open coal waggon, modelled in
// blender/train_661.py and blender/train_waggons.py, and the furniture of the level
// crossings from blender/train_crossing.py. What is known and what is a guess: train.md.
const {hypot,abs,max,min,sin,cos,PI}=Math
// half: half the length over the buffers. axle: middle of a bogie (or the axle) from the centre.
const UNITS={
 loco:['train_661','ŽFBH 661',9.235,5.35],
 long:['train_wagon_a','Otvoreni teretni vagon',7.02,4.5],
 short:['train_wagon_b','Otvoreni teretni vagon, dvoosovinski',5,2.7]
}
export const CONSIST=['loco','long','long','long','short','short','long','long']

// ---- height of the rail head --------------------------------------------------------------
// Above the terrain: .32 m on ballast (rail.js), .17 m above the deck of a bridge (bridges.js),
// .18 m in a road, where the track sinks until it is flush with the crossing.
export const RAIL_HEAD=.32,DECK_HEAD=.17,ROAD_HEAD=.18
export function railHead(lift,dip=0){
 const k=min(1,max(0,lift/.15))
 return RAIL_HEAD+(DECK_HEAD-RAIL_HEAD)*k-(RAIL_HEAD-ROAD_HEAD)*dip*(1-k)
}
// 1 in the road, 0 from 18 m beyond its edge.
export function railDip(gates){
 return (x,z)=>{
  let best=0
  for(const g of gates){
   const a=abs(x-g.x),b=abs(z-g.z)
   if(a>40||b>40)continue
   const t=min(1,max(0,1-(hypot(a,b)-(g.w*.5+2.2)/abs(g.det))/18))
   best=max(best,t*t*(3-2*t))
  }
  return best
 }
}

// ---- models -------------------------------------------------------------------------------
function levelled(city,name,title){
 const {T,kit}=city
 if(!kit?.has(name))return null
 const root=new T.Group()
 root.name=title
 for(let i=0;i<3;i++){
  const part=kit.get(name,i)
  part.visible=i===0
  part.traverse(o=>{
   if(!o.isMesh)return
   o.name=title+' '+i
   // Panes, signs and lamps lie on the body. Only the body throws a shadow.
   const thin=/glass|decal|lamp|lens/.test(o.material?.name||'')
   o.castShadow=!thin&&i<2;o.receiveShadow=true
  })
  root.add(part)
 }
 return root
}
export function trainUnit(city,kind){
 const [name,title,half,axle]=UNITS[kind],root=levelled(city,name,title)
 return root&&{root,half,axle,levels:root.children}
}
// d: metres to the visitor. A step back needs 8 % more, so that nothing flickers on the edge.
export function showLevel(root,d,[a,b]=[34,120]){
 const parts=root.children,now=parts.findIndex(p=>p.visible)
 const want=d<a*(now===0?1.08:1)?0:d<b*(now<=1?1.08:1)?1:2
 if(want!==now)parts.forEach((p,i)=>{p.visible=i===want})
}

// ---- level crossing -----------------------------------------------------------------------
// q is the box builder of station.js in the frame of the gate: x along the road, z across it.
export function crossingKit(city,gate,root,q,yaw,ground){
 // Concrete panels between and beside the rails, 3 cm above the asphalt, with a ramp outside.
 const long=(gate.w+1.7)/abs(gate.det),n=max(2,Math.round(long/1.25)),step=long/n
 const put=(s,o,y,d,h,tone,lean=0)=>q(cos(yaw)*s+sin(yaw)*o,-sin(yaw)*s+cos(yaw)*o,y,step-.02,d,h,tone,'wall',yaw,lean)
 for(let i=0;i<n;i++){
  const s=(i+.5)*step-long/2,tone=[0x8d8a82,0x85827b,0x918d84][(i*7+n)%3]
  put(s,0,.045,1.26,.12,tone)
  for(const k of [-1,1])put(s,k*1.06,.03,.56,.12,tone,k*.05)
 }
 if(!city.kit?.has('train_crossing_post'))return null
 gate.models=[]
 const set=(name,title,x,y,z,r)=>{
  const m=levelled(city,name,title)
  if(!m)return
  m.position.set(x,y,z);m.rotation.y=r;root.add(m);gate.models.push(m)
 }
 const circles=city.D.circles
 const at=(a,t)=>[gate.x+a*gate.ux-t*gate.uz,gate.z+a*gate.uz+t*gate.ux]
 return {
  post(k,a,t,y){
   set('train_crossing_post','Polubranik s Andrijinim križem',a,y,t,-k*PI/2)
  },
  // The relay cabinet stands behind one of the masts, on the side that is free.
  house(){
   for(const [k,e] of [[1,1.9],[-1,1.9],[1,2.8],[-1,2.8]]){
    const a=-k*(gate.offset-.6),t=k*(gate.w*.5+.536+e),[x,z]=at(a,t)
    if(!free(city,x,z,1.05))continue
    set('train_crossing_house','Relejni ormar',a,ground(x,z)-root.position.y,t,-k*PI/2)
    circles?.push([x,z,.72])
    gate.cabinet=[x,z]
    return
   }
  }
 }
}
function free({D},x,z,r){
 const near=(p,w,closed)=>{
  for(let j=closed?0:1,i=closed?p.length-1:0;j<p.length;i=j++){
   const [a,b]=p[i],[c,d]=p[j],l=(c-a)**2+(d-b)**2||1
   const t=min(1,max(0,((x-a)*(c-a)+(z-b)*(d-b))/l))
   if(hypot(x-a-t*(c-a),z-b-t*(d-b))<w+r)return true
  }
  return false
 }
 for(const [kind,w,p] of D.roads)if(near(p,kind==='rail'?1.9:w/2))return false
 for(const [p] of D.blocks)if(abs(p[0][0]-x)<150&&abs(p[0][1]-z)<150&&near(p,.2,true))return false
 return !(D.circles||[]).some(([a,b,q])=>hypot(a-x,b-z)<q+r)
}
