import {blendStep as stride,blocksStep,tickPath,turnAlong,pathRate,shoulderContact} from './pedestrian-motion.js'
import {walkGrid} from './pedestrian-grid.js'
import {course,arrival,threatens} from './pedestrian-risk.js'
import {parkVisit} from './park-visit.js'
// Route clipping uses the actual walkable surface, plus verified path and
// campus shapes. The safety test is repeated at runtime after every offset.
import * as T from 'three'
import {squareWalkers,cafeGuests,cafeTalk,monteWalk,SEAT} from './court-walk.js'
import {exchange,nextLine,choose,placesAt,suits} from './people-talk.js'
import {residentLife} from './resident-life.js'
import {streetActs,availableToTalk} from './street-acts.js'
import {createMind} from './folk-mind.js'
import {yardLife} from './folk-yards.js'
import {streetShare,present} from './folk-hours.js'
import {settings} from './hud-settings.js'
import {clock as townClock} from './world-clock.js'
import {heightOf} from './people-pose.js'
import {toWorld as atBingo} from './bingo-centre.js'
import {MEET} from './bingo-levels.js'
import {courtAt} from './sebilj-site.js'
import {crossings,westCrossing} from './alije-roads.js'
import {point as onStreet} from './alije-data.js'
import {m18Ways} from './sidewalks.js'
const {sin,cos,PI,floor,hypot,min,max,abs}=Math
const clamp=T.MathUtils.clamp
const palette=[0x364861,0x8d3c38,0x756b50,0xe5ddc9,0x48554c,0x866262,0x334954,0xab833c,0x342f30,0x81769d,0x777d82,0x557694]
const skin=[0xceb097,0xe0b395,0xb58262,0xd19e78,0xe5c3ab],jeans=[0x283044,0x23384b,0x4b535b,0x4a4542,0x222428]
const hair=[0x593722,0x18191d,0x38271e,0x7b5442,0x845a3e,0x423834]
const wrap=a=>Math.atan2(sin(a),cos(a))
const hash=i=>{const v=sin(i*43.773+861)*19518.453;return v-floor(v)}
// Aligned with the school buildings and the pedestrian promenade.
// Positions here are path proposals. Any encroaching leg is split or dropped.
const publicPaths=[
 [[-437,-725],[-431,-733],[-423,-739],[-410,-740],[-402,-735],[-399,-733]],
 [[-414,-717],[-422,-726],[-425,-732],[-424,-740]],
 [[221,-87],[215,-83],[211,-75],[214,-65],[218,-60]],
 [[132,-36],[147,-42],[165,-50],[178,-52]],
 [[-473,-728],[-465,-714],[-438,-712],[-422,-713],[-403,-733],[-394,-737]],
 [[125,-40],[136,-41],[151,-49]],[[187,-22],[199,-35],[210,-39],[217,-39]],
 [[217,-55],[220,-35],[233,-24]]
]
const promenade=[
 [[72.25,-509.99],[90.56,-462.41],[95.26,-456.05],[101.33,-434.42],[102.25,-422.99],[106.88,-401.21],[111.48,-377.27],[120.26,-352.8],[127.43,-340.56],[133,-326.64],[139.03,-305.39]],
 [[73,-267],[87,-272],[109,-280],[132,-289]],
 [[69,-307],[83,-315],[91,-322],[99,-324],[105,-328],[116,-332]],
 [[28,-302],[44,-299],[63,-302],[86,-309]],
 [[16,-262],[4,-289],[-7,-318],[-18,-349],[-32,-391]]
]
// Where people are on the way to, by the hour: name, x, z, from, to, weight.
const GOALS=[
 ['shop',47,-262,7,21,3],['shop',118,-352,8,21,2],['market',117,90,7,15,3],['bus',-54,178,5,22,3],['cafe',30,-268,8,24,3],['cafe',148,-380,9,24,2],
 ['mosque',146,-290,4,22,1.4],['church',-721,-1225,8,12,1],['school',-430,-742,7,9,4],['school',200,-55,7,9,4],['school',-430,-742,12,14,2],['school',200,-55,12,14,2],
 ['bingo',-590,-905,8,22,3],['park',49,-301,8,23,2],['office',-18,-327,7,16,2],['hall',-128,-708,16,23,1.5],
 // The evening walk through the middle of the town.
 ['walk',87,-272,17,22,3],['walk',44,-299,17,22,3],['walk',-7,-318,17,22,2]
]
const cell=(i,j)=>i*1024+j
const bazaarAt=(u,v)=>[98.75+u*cos(1.212)-v*sin(1.212),-110.35+u*sin(1.212)+v*cos(1.212)]
const DODGE=[.8,-.8,1.35,-1.35,2,-2]
// Ways around an obstacle, as a turn from the straight line.
const SLIDE=[0,.8,-.8,1.5,-1.5]
export function walkers({inSight,scene,D,neighbours,cam,ground,footHeight,walkable,schools,blocked,pole,lane,extraPaths=[],span,nearCar,path,offence,car,liftGetter,road,traffic=[],friendCars=[],roaming=[],crossers=[],sound=null,parkedAt=null}){
 const people=[],grid=new Map(),cast=neighbours?.cast
 const hour=()=>{const h=scene.userData.clockMinutes;return h===undefined?(D.market?.night?.()>.6?21:12):h/60}
 const weather=()=>cast?.when()||'mild'
 // Terraces, benches and garden chairs are used only when it neither snows nor rains.
 const openAir=()=>!/winter|rain/.test(weather())
 const display=figures(scene)
 let active=[],ix=Infinity,iz=Infinity
 // Café tables, chairs and troughs. They are not in the list of solids, but
 // nobody walks or stands in them. Rows of x, z and radius by 4 m squares.
 const fittings=new Map()
 function furnish(){
  const put=(x,z,r)=>{const k=cell(floor(x/4),floor(z/4));if(!fittings.has(k))fittings.set(k,[]);fittings.get(k).push([x,z,r])}
  scene.traverse(o=>{
   const kind=/^field:(?:cafe_(chair|table|planter|menu)|prop_(bench|bin))/.exec(o.name)
   if(kind&&o.userData.placements)for(const [x,,z] of o.userData.placements)put(x,z,kind[1]==='table'?.5:kind[2]==='bench'?.8:.36)
  })
  for(const [,x,,z] of D.arcadeBeds||[])put(x,z,.5)
 }
 function furnished(x,z,room=.12){
  const I=floor(x/4),J=floor(z/4)
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){
   const list=fittings.get(cell(i,j))
   if(list)for(const [a,b,r] of list)if((a-x)**2+(b-z)**2<(r+room)**2)return true
  }
  return false
 }
 function clear(x,z,known){
  if(!known&&walkable&&!walkable(x,z))return false
  if(known!=='monte'&&known!=='square'&&known!=='market'&&fittings.size&&furnished(x,z))return false
  const plan=D.montePlan
  if(plan&&x>4&&x<72&&z> -292&&z< -245){
   const b=plan.band(x,z)
   if(known==='monte'){
    if(!b||b.v<3.64||b.v>b.f.depth(b.u)-.31)return false
    if(plan.posts.some(([a,c,r=.18])=>(a-x)**2+(c-z)**2<(r+.4)**2))return false
   }else if(b&&b.v<b.f.depth(b.u)){
    // Suppress the old overlapping sidewalk proposals in the arcade.
    return false
   }
  }
  if(known!=='zebra'&&lane(x,z)||blocked(x,z)||pole(x,z))return false
  return !span?.blocked(x,z,0)
 }
 // Mixed cells still resolve against the exact point.
 const {open,age}=walkGrid(clear)
 // Nobody looks further than 2.3 m for a neighbour.
 const near=new Map(),taken=[]
 const nearKey=(i,j)=>i*65536+j
 function fileWalker(a){
  const k=nearKey(floor(a.x/2.4),floor(a.z/2.4))
  let list=near.get(k)
  if(!list)near.set(k,list=[])
  if(!list.length)taken.push(list)
  list.push(a)
 }
 const at0=[0,0,0],at1=[0,0,0],tracks=[],seats=[],marked=[]
 let locals=null
 function install(track,known,school){
  if(track.length<3)return
  const r=path(track,0,school?'Campus':'Footway')
  if(r.total<(school?6:10))return
  const an=track.some(([x,z])=>abs(x)<300&&abs(z+310)<470)
  const density=known==='market'?10:school?11:known?(an?15:28):an?32:64
  const num=Math.max(1,Math.round(r.total/density))
  const codes=new Set(track.map(([x,z])=>cell(floor(x/64),floor(z/64))))
  const group=[]
  r.codes=codes;r.kind=known;tracks.push(r)
  for(let n=0;n<num;n++){
   const id=people.length,phase=(n+.21+.58*hash(id))*r.total/num
   const item={id,r,known,school,phase:phase+(id%2?r.total:0),speed:1.04+.52*hash(id+17),
    delay:0,pace:1,lastTick:-1,turn:NaN,lateral:0,social:null,anim:phase}
   group.push(item);people.push(item)
   character(item)
   // About every third walker is in company. The companion comes straight
   // after its leader in every list and walks beside that person.
   if(r.total>22&&known!=='monte'&&hash(id+83)<(school?.5:.34)){
    const mate={...item,id:people.length,escort:item,side:id%4<2?1:-1}
    // Now and then a parent with a child.
    mate.body=mate.change=undefined;mate.part=school?'pupil':hash(id+89)<.3&&!item.child?'child':undefined
    character(mate)
    if(mate.child&&mate.part==='child'){item.kid=mate;item.speed*=.9}
    // Company walks at a common, easy pace.
    item.speed=mate.speed=min(item.speed,.96+.26*hash(id+29))
    item.mate=mate
    group.push(mate);people.push(mate)
   }else if(known==='promenade'&&r.total>46&&!item.child&&!item.elder&&!item.bag&&!item.manner&&hash(id+221)<.32){
    item.jogger=true;item.brolly=false;item.speed=2.42+.28*hash(id+222)
   }
  }
  if(an&&r.total>30&&known!=='market'&&known!=='monte')gather(r,school)
  for(const key of codes){
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(...group)
  }
 }
 // Habits that last: a phone in the hand, shopping, an easy or a brisk walk.
 // An umbrella only comes out in the rain, a trolley only leaves Bingo.
 function character(a){
  const m=hash(a.id+61),b=hash(a.id+71)
  if(cast)cast.bodyOf(a)
  a.manner=a.child?'':m<.13?'phone':m<.29?'bag':m<.52?'calm':''
  if(a.part==='waiter'||a.part==='cook'||a.part==='police')a.manner=''
  if(a.manner==='bag')a.bag=a.female&&hash(a.id+67)<.6?'handbag':'shopping'
  else if(b<(a.school||a.child?.6:.08))a.bag='backpack'
  else a.bag=undefined
  a.brolly=hash(a.id+97)<.62&&!a.child
  if(a.speed){
   if(a.elder&&!a.escort)a.speed*=.8
   else if(a.manner==='phone')a.speed*=.88
   else if(!a.escort&&hash(a.id+101)<.09)a.speed=1.62+.2*hash(a.id+103)
  }
 }
 // Two to four people who stopped to talk, off the line others walk on.
 function gather(r,school){
  for(let s=17;s<r.total-9;s+=46){
   const seed=hash(s*1.31+r.total*3.7)
   if(seed>.42)continue
   let x,z,free=false
   for(const off of [2.5,-2.5,3.6,-3.6,1.9,-1.9]){
    ;[x,z]=r.sample(s,seed<.21?off:-off)
    free=clear(x,z,false)
    for(let k=0;k<16&&free;k++)free=clear(x+(k%2?.7:1.05)*cos(k*PI/8),z+(k%2?.7:1.05)*sin(k*PI/8),false)
    if(free)break
   }
   if(!free||furnished(x,z,1.5)||people.some(a=>a.known==='group'&&hypot(a.at[0]-x,a.at[1]-z)<9))continue
   const n=2+floor(hash(seed*37)*2.7),reach=n===2?.46:.52+.07*n,key=cell(floor(x/64),floor(z/64))
   if(!grid.has(key))grid.set(key,[])
   const circle={key:s+r.total,members:[]}
   for(let k=0;k<n;k++){
    const q=(k+.24*(hash(s+k)-.5))*2*PI/n+seed*9,X=x+reach*cos(q),Z=z+reach*sin(q),face=Math.atan2(x-X,Z-z)
    const a={id:people.length,known:'group',school,circle,at:[X,Z],r:{total:1,sample:()=>[X,Z,face]},phase:0,speed:0,delay:0,pace:0,lastTick:-1,turn:NaN,lateral:0,social:null,anim:0}
    a.part=school?'pupil':undefined;character(a);circle.members.push(a);people.push(a);grid.get(key).push(a)
   }
  }
 }
 // Zebras of the main street. People come along the pavement, wait at the kerb
 // while a car is close and cross. Cars see them through the shared list.
 function zebra(metres,point=onStreet){
  const foot=side=>{
   for(let o=4;o<9.5;o+=.25){
    const p=point(metres,side*o),q=point(metres,side*(o+1))
    if(clear(p.x,p.z,false)&&clear(q.x,q.z,false))return o+.6
   }
  }
  const a=foot(1),b=foot(-1)
  if(!a||!b)return
  const line=[]
  for(const [side,o] of [[1,a],[-1,b]]){
   const p=point(metres,side*o),part=[[p.x,p.z]]
   for(const dir of metres%2<1?[1,-1]:[-1,1]){
    for(let d=1.5;d<24;d+=1.5){
     const q=point(metres+dir*d,side*o),old=part.at(-1)
     if(!clear(q.x,q.z,false)||!clear((q.x+old[0])/2,(q.z+old[1])/2,false))break
     part.push([q.x,q.z])
    }
    if(part.length>3)break
    part.length=1
   }
   if(part.length<3)return
   line.push(side>0?part.reverse():part)
  }
  const r=path([...line[0],...line[1]],0,'Zebra'),from=point(metres,a),to=point(metres,-b)
  let u0=0,u1=0,best=[9,9]
  for(let u=0;u<r.total;u+=.1){
   const [x,z]=r.sample(u,0),p=hypot(x-from.x,z-from.z),q=hypot(x-to.x,z-to.z)
   if(p<best[0]){best[0]=p;u0=u}
   if(q<best[1]){best[1]=q;u1=u}
  }
  for(let u=u0;u<=u1;u+=.3){const [x,z]=r.sample(u,0);if(!clear(x,z,'zebra'))return}
  // The kerbs, where the carriageway begins and ends.
  while(u0<u1&&!lane(...r.sample(u0,0)))u0+=.1
  while(u1>u0&&!lane(...r.sample(u1,0)))u1-=.1
  if(u1-u0<2)return
  const entry=r.sample(max(0,u0-.53),0),exit=r.sample(min(r.total,u1+.53),0)
  if(clear(entry[0],entry[1],true)&&clear(exit[0],exit[1],true))marked.push([entry,exit])
  const mid=point(metres,0)
  r.cross={from:u0,to:u1,x:mid.x,z:mid.z,radius:(u1-u0)*.5+.35,level:span?.grade?.(mid.x,mid.z)||0}
  for(let k=0;k<4;k++){
   const id=people.length,phase=(k+.3+.4*hash(id))*r.total/2,item={id,r,known:'zebra',phase,speed:1.12+.34*hash(id+17),delay:0,pace:1,lastTick:-1,turn:NaN,lateral:0,social:null,anim:phase,length:.35,level:0}
   character(item);people.push(item);r.fixed=true
   for(const key of new Set(r.seg.map(e=>cell(floor(e.x/64),floor(e.z/64))))){if(!grid.has(key))grid.set(key,[]);grid.get(key).push(item)}
  }
 }
 // A car that would arrive while somebody walks in front of it.
 let playerPath=null
 const ownPath={}
 function carComes(r,waited){
  const at=r.cross
  if(atWheel&&playerPath&&Math.abs((liftGetter()||0)-(at.level||0))<1.65){
   if(arrival(playerPath,at.x,at.z,at.radius??4.1)<5.2)return true
   // Round the corner it is not to be seen yet, but an engine like that is heard.
   const u=at.x-playerPath.x,v=at.z-playerPath.z,d=hypot(u,v),{speed}=playerPath
   if(speed>16&&d<speed*3.4&&(u*playerPath.dx+v*playerPath.dz)/(d||1)>.25)return true
  }
  for(const t of roaming)if((t.vx||t.vz)&&threatens(t,at,waited))return true
  for(const t of traffic)if(threatens(t,at,waited))return true
  for(const t of friendCars)if(threatens(t,at,waited))return true
  return false
 }
 function propose(pts,offset,known,campus=false){
  const r=path(pts,0,'')
  if(!r.seg.length||r.total<5)return
  const steps=Math.ceil(r.total/1.4)
  let line=[],camp=campus
  for(let i=0;i<=steps;i++){
   const [x,z]=r.sample(i*r.total/steps,offset)
   const prev=line.at(-1)
   const ok=clear(x,z,known)
   if(!ok||prev&&(hypot(x-prev[0],z-prev[1])>2.8||!clear((x+prev[0])*.5,(z+prev[1])*.5,known))){
    install(line,known,camp);line=[];camp=campus
   }
   if(!ok)continue
   line.push([x,z])
   if(!camp)camp=schools.some(([a,b])=>(a-x)**2+(b-z)**2<68**2)
  }
  install(line,known,camp)
 }
 // Delay path construction until the application has installed all solids.
 function build(){
  try{furnish()}catch(e){console.error('[people] furniture',e)}
  if(D.market){
   const angle=Math.atan2(-23.99,48.44),c=cos(angle),s=sin(angle)
   const at=(u,v)=>[116.905+c*u-s*v,90.55+s*u+c*v]
   for(const v of [-10,0,10])propose([at(-21,v),at(21,v)],0,'market')
   for(const u of [-21,0,21])propose([at(u,-20),at(u,20)],0,'market')
   for(const u of [-16.2,-6.3,6.3,16.2])for(const v of [-15,-5,5,15]){
    const [x,z]=at(u,v)
    if(!clear(x,z,true))continue
    const id=people.length,key=cell(floor(x/64),floor(z/64))
    const seller={id,known:'vendor',r:{total:1,sample:()=>[x,z,-angle+(v<0?PI:0)]},phase:0,
     speed:0,delay:0,pace:0,lastTick:-1,turn:NaN,lateral:0,social:null,anim:0}
    people.push(seller)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(seller)
   }
  }
  // Seats: a share of the park benches placed by the roads workstream
  // (kit field 'prop_bench', rows x,y,z,yaw) are occupied by one or two
  // people. A bench is 1.9 m wide, so sitters take its two halves.
  try{
   const benches=[]
   scene.traverse(o=>{if(o.name==='field:prop_bench'&&o.userData.placements)benches.push(...o.userData.placements)})
   for(const [bx,by,bz,yaw=0] of benches){
    const seatIndex=scene.userData.parkSeating?.findIndex(([x,,z])=>Math.hypot(x-bx,z-bz)<.05)??-1
    const h=seatIndex<0?hash(bx*7.13+bz*3.71):[.12,.46,.36,.16][seatIndex]
    let companion
    if(h>.55)continue
    const sx=cos(yaw),sz=-sin(yaw),fx=sin(yaw),fz=cos(yaw)
    for(const side of h<.2?[-.42,.42]:[h<.4?-.42:.42]){
     const x=bx+sx*side+fx*.06,z=bz+sz*side+fz*.06,id=people.length,key=cell(floor(x/64),floor(z/64))
     const sitter={id,known:'seated',fixedY:by,seatHeight:.46,part:hash(id+5)<.6?'elder':undefined,r:{total:1,sample:()=>[x,z,PI-yaw]},phase:0,speed:0,delay:0,pace:0,lastTick:-1,turn:NaN,lateral:0,social:null,anim:0}
     if(seatIndex>=0)sitter.visit={seatIndex,side}
     else if(h>=.2&&hash(id+23)<.36){sitter.part='elder';sitter.manner='news'}
     if(seatIndex>=0&&h<.2){
      sitter.seatSide=Math.sign(side)
      if(companion){companion.partner=sitter;sitter.partner=companion}
      companion=sitter
     }
     people.push(sitter)
     if(!grid.has(key))grid.set(key,[])
     grid.get(key).push(sitter)
    }
   }
  }catch(e){console.error('[people] seating',e)}
  if(D.florist){
   // Browsing, talking at the counter and walking away, offset from the passage.
   const at=D.florist.at
   for(let i=0;i<2;i++){
    const id=people.length,[x,z]=at(0,3),key=cell(floor(x/64),floor(z/64))
    const a={id,known:'flowers',r:{total:1,sample:()=>{
     const cycle=(time+4)%35,progress=clamp((Math.abs(cycle-17.5)-6)/4.2,0,1)
     // Ease over the threshold and slow to a stop at the counter.
     const t=progress*progress*(3-2*progress)
     const moving=t>0&&t<1,dir=cycle<17.5?-1:1
     // Approach from the tiled apron through the centre of the open door.
     const u=i?.282+.79*(1-clamp(t*5,0,1))**2:1.189,v=i?3.997+4.653*t:2.243
     const [X,Z]=at(u,v)
     const bend=Math.atan2(-7.9*Math.max(0,1-t*5),4.653)
     const heading=moving?-.341-bend+(dir<0?PI:0):t===0?PI-.341+.065:-.341-.83
     const watching=T.MathUtils.smoothstep(Math.abs(cycle-17.5),7.8,8.6)
     return [X,Z,i?heading:-.341+.065+.405*watching]
    }},phase:0,speed:i?1.1:0,delay:0,pace:0,lastTick:-1,turn:NaN,lateral:0,social:null,anim:0}
    people.push(a)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(a)
   }
  }
  {
   function add(profile){
    const id=people.length
    const a={id,delay:0,lastTick:-1,turn:NaN,lateral:0,social:null,anim:id*.633,...profile}
    people.push(a);character(a);a.drinks=a.atCafe&&hash(id+31)<.6
    const cells=new Set((a.r.seg||[{x:a.r.sample()[0],z:a.r.sample()[1]}]).map(e=>cell(floor(e.x/64),floor(e.z/64))))
    for(const code of cells){
     if(!grid.has(code))grid.set(code,[])
     grid.get(code).push(a)
    }
    return a
   }
   enter=q=>{ix=Infinity;return add(q)}
   if(indoors){sitInside(indoors);indoors=null}
   if(D.courtSeats)squareWalkers(D,path,add)
   try{terraces(add)}catch(e){console.error('[people] terraces',e)}
   // Some tables stay free for the residents and for the player.
   if(D.monteSeats){
    const all=D.monteSeats,busy=[]
    for(let i=0;i<all.length;i+=2){
     const pair=all.slice(i,i+2)
     if(pair.length===2&&hash(i*1.9+7)<.34&&hypot(pair[0][0]-pair[1][0],pair[0][2]-pair[1][2])<2.5){
      const table=[(pair[0][0]+pair[1][0])/2,pair[0][1],(pair[0][2]+pair[1][2])/2]
      for(const [x,y,z,angle,h=.44] of pair)seats.push({x,y,z,angle,h,table})
     }else busy.push(...pair)
    }
    cafeGuests(busy,add)
   }
   try{posts(add)}catch(e){console.error('[people] posts',e)}
  }
  if(D.montePlan)propose(monteWalk(D.montePlan),0,'monte')
  for(const q of extraPaths)propose(q,0,false)
  // Across the square between the shops, the fountain and the street.
  for(const q of [[[44,-3],[56,-4.4],[70,-3.6],[82,-2]],[[48.5,-6],[46.5,-22],[46.8,-46]],[[76.5,-5],[78,-22],[78,-46]],[[50,1.5],[64,3],[80,2]]])propose(q.map(p=>courtAt(...p)),0,true)
  // In front of the Bezistan, up to its steps, and along the row of shops on the promenade.
  for(const q of [[[-17,22.3],[-6,21.6],[8,21.7],[19,22.5]],[[-7,25],[-1.5,20.9],[4,20.8],[9,25]]])propose(q.map(p=>bazaarAt(...p)),0,true)
  for(const side of [-7.4,7.4])propose(promenade[0],side,true)
  for(const q of publicPaths)propose(q,0,true,true)
  for(const q of D.boulevardPaths||[])for(const side of [-.7,.7])propose(q,side,'promenade')
  for(const q of promenade)propose(q,0,q===promenade[0]?'promenade':true)
  if(road)try{for(const c of crossings)zebra(min(1038,max(4,c.metres)));zebra(0,westCrossing)}catch(e){console.error('[people] crossings',e)}
  // Do not propose pavement routes on the trunk even when nearby
  // yards or parking aprons pass the generic walkability test.
  try{shoppers()}catch(e){console.error('[people] shoppers',e)}
  const trunk=new Set(m18Ways(D))
  for(const way of D.roads){
   const [kind,width,points,,bridge]=way
   if(bridge||trunk.has(way))continue
   if(kind==='path'){propose(points,0,true);continue}
   if(kind!=='road'||width<4.8||!walkable)continue
   for(const sign of [-1,1])propose(points,sign*(width*.5+.79),false)
  }
 }
 // Guests on the other terraces of the town: chairs that stand at a table.
 function terraces(add){
  const tables=[],chairs=[]
  scene.traverse(o=>{
   const kind=/^field:cafe_(chair|table)/.exec(o.name)
   if(kind&&o.userData.placements)(kind[1]==='chair'?chairs:tables).push(...o.userData.placements)
  })
  let guests=0
  const near=new Map(),taken=(D.monteSeats||[]).concat(D.courtSeats||[])
  for(const t of tables){const k=cell(floor(t[0]/3),floor(t[2]/3));if(!near.has(k))near.set(k,[]);near.get(k).push(t)}
  for(const [x,y,z] of chairs){
   if(guests>=420||taken.some(q=>hypot(q[0]-x,q[2]-z)<.6))continue
   let best=null,least=1.25
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const t of near.get(cell(floor(x/3)+i,floor(z/3)+j))||[]){const d=hypot(t[0]-x,t[2]-z);if(d<least){least=d;best=t}}
   if(!best)continue
   // Tables are taken by company: whole tables are empty, others nearly full.
   const seed=hash(best[0]*3.17+best[2]*7.31)
   const angle=Math.atan2(best[0]-x,z-best[2]),lead=.06
   if(seed>.46||hash(x*5.3+z*2.9)>.72){seats.push({x,y,z,angle,h:.45,table:best});continue}
   best.guests??=0
   add({known:'seated',atCafe:true,terrace:true,fixedY:y,seatHeight:.45,table:best[0]*7+best[2]*3|0,guest:best.guests++%2,paired:true,phase:0,pace:0,speed:0,headAngle:0,
    r:{total:1,sample:()=>[x-sin(angle)*lead,z+cos(angle)*lead,angle]}})
   guests++
  }
 }
 // Guests on chairs in a room (room-live.js): there while it is made and open, in any weather.
 function sitInside(rooms){
  if(!enter){indoors=rooms;return}
  for(const {seats:list,open:room} of rooms)for(const [i,s] of list.entries()){
   const [tx,tz]=s.table,angle=Math.atan2(tx-s.x,s.z-tz),y=s.y
   if(hash(s.x*5.3+s.z*2.9)>.55)continue
   enter({known:'seated',atCafe:true,room,fixedY:y,seatHeight:s.h,table:tx*7+tz*3|0,guest:i%2,paired:true,phase:0,pace:0,speed:0,headAngle:0,
    r:{total:1,sample:()=>[s.x-sin(angle)*.06,s.z+cos(angle)*.06,angle]}})
  }
 }
 // People who stay where they are: waiters, a guard, a patrol, and in the evening
 // the crowd around the cars at Bingo.
 function posts(add){
  const stand=(x,z,to,part,post='duty')=>{
   if(!clear(x,z,true))return
   add({known:'post',post,part,speed:0,pace:0,phase:0,headAngle:0,r:{total:1,sample:()=>[x,z,Math.atan2(to[0]-x,z-to[1])]}})
  }
  const served=new Map()
  for(const a of people)if(a.atCafe){const [x,z]=a.r.sample(),k=cell(floor(x/13),floor(z/13));if(!served.has(k))served.set(k,[]);served.get(k).push([x,z])}
  for(const list of served.values()){
   if(list.length<4)continue
   const [x,z]=list[floor(hash(list[0][0])*list.length)]
   for(let k=0;k<8;k++){const t=k*.785+hash(z)*6,a=x+sin(t)*1.05,b=z-cos(t)*1.05;if(list.every(q=>hypot(q[0]-a,q[1]-b)>.8)&&clear(a,b,true)){stand(a,b,[x,z],'waiter');break}}
  }
  stand(...atBingo(3.4,3.1),atBingo(8,14),'guard')
  // Two older men who watch the street from the steps of the Bezistan, one more on the phone.
  stand(...bazaarAt(4.6,20.6),bazaarAt(2,30),'elder');stand(...bazaarAt(5.7,20.9),bazaarAt(3,30),'elder');stand(...bazaarAt(-4.6,20.7),bazaarAt(-6,30))
  stand(...courtAt(58,-4.2),courtAt(62,8),'police');stand(...courtAt(59.1,-4.5),courtAt(56,6),'police')
  for(let i=0;i<17;i++){
   const u=MEET.u-2.36+i*1.02+.5*hash(i+3),v=MEET.v+3.2+2.9*hash(i*7+1)
   if(hypot(u-MEET.u-9.94,v-MEET.v-9.18)>2)stand(...atBingo(u,v),atBingo(u+2.4*(hash(i+9)-.5),MEET.v),hash(i*3+2)<.45?'pupil':undefined,'meet')
  }
 }
 // Between the doors of Bingo, the trolley shelter and the parked cars.
 function shoppers(){
  const lines=[[[8,4.4],[24,5.6],[40,5.4],[57,6.4]],[[10,5],[14,14],[15,24],[27,27.5],[37,27]],[[12,4.6],[33,6.2],[45,14],[50,16]],[[-10,3.4],[-24,5],[-40,6.6],[-55,7]]]
  for(const line of lines)propose(line.map(q=>atBingo(...q)),0,'bingo')
  for(const a of people)if(a.known==='bingo'&&!a.escort&&!a.child){
   const h=hash(a.id+107)
   if(h<.55){a.cart=true;a.manner='';a.bag=undefined;a.speed=min(a.speed,.82+.2*h)}
   else if(h<.85){a.manner='bag';a.bag='shopping'}
  }
 }
 // The paths of the town as one net. Where the end of one comes close to another,
 // people walk on there when it brings them closer to where they want to go.
 const LINK=3.7
 function joinTracks(){
  const points=new Map(),out=[0,0,0]
  for(const r of tracks)for(let u=0;u<=r.total;u+=1.2){
   const [x,z]=r.sample(u,0,out),k=cell(floor(x/4),floor(z/4))
   if(!points.has(k))points.set(k,[]);points.get(k).push([r,u,x,z])
  }
  for(const r of tracks)r.ends=[0,r.total].map(u=>{
   const [x,z]=r.sample(u,0,out),best=new Map()
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of points.get(cell(floor(x/4)+i,floor(z/4)+j))||[]){
    const d=hypot(q[2]-x,q[3]-z)
    if(q[0]===r||q[0].kind!==r.kind||d>LINK||best.get(q[0])?.[0]<=d)continue
    let free=true
    for(let k=1;k<5&&free;k++)free=clear(x+(q[2]-x)*k/5,z+(q[3]-z)*k/5,true)
    if(free)best.set(q[0],[d,q[1]])
   }
   return {x,z,links:[...best].map(([track,[,at]])=>({r:track,u:at}))}
  })
 }
 function newGoal(a){
  const h=hour(),n=(a.trips=(a.trips||0)+1)
  let sum=0
  const list=GOALS.filter(g=>h>=g[3]&&h<g[4]&&(g[0]!=='school'||a.child||a.school)&&(g[0]!=='mosque'||a.elder||hash(a.id+3)<.3)).map(g=>{
   const far=hypot(g[1]-a.x,g[2]-a.z),w=g[5]*(a.school&&g[0]==='school'?4:1)*(a.elder&&(g[0]==='park'||g[0]==='cafe')?2:1)/(1+(far/260)**2);sum+=w;return [g,w]})
  let q=hash(a.id*2.7+n*13.1)*sum
  a.goal=list.find(([,w])=>(q-=w)<=0)?.[0]||null
 }
 // At the end of a path: further on another one, or back. d is the place on the way
 // there and back, as in tick().
 function walkOn(a,end){
  const from=a.r.ends[end],now=a.r,back=now.ends[1-end]
  if(a.cart)return false
  if(!a.goal||hypot(a.goal[1]-a.x,a.goal[2]-a.z)<45)newGoal(a)
  if(!a.goal)return false
  const want=(x,z)=>hypot(a.goal[1]-x,a.goal[2]-z)
  let best=null,least=want(back.x,back.z)+(a.last===now?0:12)
  for(const link of from.links){
   if(link.r===a.last&&from.links.length>1)continue
   for(const dir of [1,-1]){
    const left=dir>0?link.r.total-link.u:link.u
    if(left<4)continue
    const e=link.r.ends[dir>0?1:0],w=want(e.x,e.z)+hash(a.id+link.u+(a.trips||0))*18
    if(w<least){least=w;best=[link,dir]}
   }
  }
  if(!best)return false
  const [link,dir]=best,r=link.r
  a.last=now
  const d=dir>0?link.u:2*r.total-link.u
  for(const q of a.mate?[a,a.mate]:[a]){
   for(const code of now.codes){const list=grid.get(code),i=list?.indexOf(q);if(i>=0)list.splice(i,1)}
   for(const code of r.codes){if(!grid.has(code))grid.set(code,[]);grid.get(code).push(q)}
   q.home??={r:now,phase:q.phase};q.r=r
  }
  a.phase=d-(time-a.delay)*a.speed;a.phase-=floor(a.phase/(2*r.total))*2*r.total
  a.lateral*=.4
  return true
 }
 // ---- the player talks to people ----
 const HEAR=3.1
 let quietStreet=0,partner=null,caption='',captionUntil=0,hint=null,heard=0
 const loud=(a,line,seconds,player=false)=>{
  if(!player&&time<quietStreet||a.dangerUntil>time&&line.situation!=='cry')return
  quietStreet=time+seconds+(player?1.4:1.05)
  // Read by the sound work: who says what, where. The id is the one in voices.json,
  // fits is false when the recording belongs to somebody of another sex or age.
  scene.userData.peopleTalk={n:++heard,id:line.id,text:line.text,file:line.file,speaker:line.speaker,fits:suits(line,a),actor:a,x:a.x,y:a.y+1.55,z:a.z,at:time,seconds,player}
 }
 const lengthOf=l=>max(2.35,l.seconds||0,(l.text?.length||0)*.083+.86)
 const mayTalk=a=>availableToTalk(a)&&a.known!=='flowers'&&a.y!==undefined
 // Height of the player's feet: nobody is spoken to through a ceiling.
 let feet
 function listener(x,z,yaw,y=feet){
  feet=y
  let best=null,least=9
  const sx=sin(yaw),sz=-cos(yaw)
  for(const a of shown){
   if(!mayTalk(a)||y!==undefined&&Math.abs(a.y-y)>1.9)continue
   const u=a.x-x,v=a.z-z,d=hypot(u,v)
   if(d>HEAR)continue
   const ahead=d<.12?1:(u*sx+v*sz)/d
   if(ahead<.55||a.onRoad||a.wary>time||a.dangerUntil>time)continue
   // Hold focus through small changes in camera yaw.
   const score=d+(1-ahead)*3-(a===partner?.7:a===hint?.16:0)
   if(score>=least)continue
   // Check likely listeners only. Allow a shoulder at each end for
   // someone standing at a counter or seated against a wall.
   let clear=true
   for(let t=.26;t<d-.24;t+=.24){
    const px=x+u*t/d,pz=z+v*t/d
    if(blocked?.(px,pz)||nearCar?.(px,pz)){clear=false;break}
   }
   if(clear){least=score;best=a}
  }
  return best
 }
 function talk(x,z,yaw){
  const a=listener(x,z,yaw)
  if(!a)return false
  hold(a)
  const line=nextLine(a,{x:a.x,z:a.z,hour:hour(),when:weather(),turn:a.talked||0})
  a.talked=(a.talked||0)+1
  if(!line){a.gesture='Shrug';a.gestureAt=time;a.gestureUntil=time+2.4;a.withPlayer=time+3;return true}
  const seconds=lengthOf(line)
  a.sayUntil=time+seconds;a.withPlayer=time+seconds+6
  if(a.talked===1&&a.activity!=='sit'&&hash(a.id+113)<.45){a.gesture=a.id%2?'Wave':'Nod';a.gestureAt=time;a.gestureUntil=time+1.7}
  caption=line.text;captionUntil=time+seconds+1.4;loud(a,line,seconds,true)
  return true
 }
 // For the talk with answers (people-ui.js): keep somebody here, and let them say it.
 function hold(a,seconds=1){
  if(partner&&partner!==a)leave(partner)
  if(a.social){a.social.social=null;a.social=null}
  partner=a;a.withPlayer=max(a.withPlayer||0,time+seconds)
 }
 function say(a,text,line){
  const seconds=line?lengthOf(line):max(2.4,text.length*.082+.83)
  a.sayUntil=time+seconds;a.withPlayer=max(a.withPlayer||0,time+seconds+1)
  if(line)loud(a,line,seconds,true)
  return seconds
 }
 function leave(a){
  a.withPlayer=0;a.sayUntil=0
  a.speaking=a.listening=false
  if(partner===a){partner=null;captionUntil=0}
 }
 // Somebody sounded the horn. Whoever is close turns round, one of them answers.
 let lastHorn=null,hornAnswer=-Infinity
 function honk(x,z){
  let voice=null,least=17
  for(const a of shown){
   const d=hypot(a.x-x,a.z-z)
   // Whoever has to look after himself neither turns round nor answers.
   if(d>24||a.hidden||a.act||a.wary>time||a.dangerUntil>time)continue
   a.startled=time+.5+2.4*hash(a.id+time);a.noise=[x,z]
   if(d<least&&!a.speaking&&hash(a.id*3+time)<.6){least=d;voice=a}
  }
  if(!voice||time<hornAnswer||time<captionUntil||atWheel&&abs(car.speed)>8)return
  const line=choose({who:voice,tags:['horn'],hour:hour(),when:weather(),seed:time})
  if(!line)return
  const seconds=lengthOf(line)
  hornAnswer=time+seconds+3.2;voice.sayUntil=time+seconds;caption=line.text;captionUntil=time+seconds+1;loud(voice,line,seconds,true)
 }
 const SEEN={x:0,z:0,y:0}
 let built=false,frame=0,time=0,enter=null,indoors=null
 const shown=[],onscreen=[]
 scene.userData.gateWalkers=shown
 let previous=null
 // ---- people who jump aside: street-acts.js ----
 let yards=null
 const underfoot=(x,z)=>yards?.at(x,z)?ground(x,z)+(footHeight(x,z)||.03):ground(x,z)+max(footHeight(x,z)||0,lane?.(x,z)?road(x,z)||.125:.15)
 const metal=Array.from({length:12},()=>({x:0,z:0,y:0,yaw:0,vx:0,vz:0,hw:1,hl:2.3,tall:0,speed:0,own:false})),near8=[]
 // The cars near a place, as boxes. The first one is the player's.
 function mine(q=metal[0],x=car.x,z=car.z,yaw=car.yaw){
  const s=sin(yaw),c=cos(yaw)
  q.x=x;q.z=z;q.yaw=yaw;q.vx=car.u*s+car.v*c;q.vz=-car.u*c+car.v*s;q.speed=car.speed;q.hw=car.spec?.width||1.02;q.hl=car.spec?.length||2.38;q.y=ground(x,z)+.125+(liftGetter()||0);q.tall=0;q.own=true
  return q
 }
 let atWheel=false
 function carsAt(x,z){
  near8.length=0
  if(atWheel&&(car.x-x)**2+(car.z-z)**2<81)near8.push(mine())
  for(const b of traffic){
   if(near8.length>=11)break
   if(b.disabled||(b.x-x)**2+(b.z-z)**2>(b.bus?144:64))continue
   const q=metal[near8.length+1]
   q.x=b.x;q.z=b.z;q.yaw=b.yaw;q.vx=b.vx||0;q.vz=b.vz||0;q.hw=b.width||1;q.hl=b.length||2.3;q.y=ground(b.x,b.z)+.125;q.tall=b.bus?2.9:0;q.own=false;near8.push(q)
  }
  return near8
 }
 // What everybody remembers of the player (folk-mind.js).
 const mind=createMind((()=>{try{return globalThis.localStorage}catch{return null}})())
 const keyOf=a=>a.extra?'':a.resident?.key||'p'+a.id
 const memory={like:a=>keyOf(a)?mind.like(keyOf(a)):0,deed(a,what,extra){if(keyOf(a))mind.deed(keyOf(a),what,extra)}}
 const acts=streetActs({cast,mind:memory,rejoin,heightOf:a=>cast?heightOf(a):.938+.109*hash(a.id+13),poseOf:(a,p)=>!!neighbours?.poseOf?.(a,p),floor:underfoot,
  lane,refugeClear:(x,z)=>open(x,z,true)&&!nearCar(x,z),wall:(x,z)=>!!blocked(x,z)||!!span?.blocked(x,z,0),loud:(a,line,s)=>{loud(a,line,s);if(hypot(a.x-ix_[0],a.z-ix_[1])<16){caption=line.text;captionUntil=time+s+.5}},lengthOf:l=>lengthOf(l),
  inSight:a=>!inSight||inSight(a),route:(x,z,u,v)=>{
   const net=locals?.net;if(!net)return null
   const from=net.nearest(x,z,true),to=net.nearest(u,v,true),way=from&&to&&net.route(from,to,900)
   return way?way.map(q=>[q.x,q.z]):null}})
 const hazards=[],hazardPool=Array.from({length:9},()=>({}))
 // Everything on wheels that moves near by, as courses: the player, other players, and
 // the traffic. That one is tame: it keeps its lane and brakes, only somebody right before it jumps.
 let slowing=0,lastSpeed=0,scratch={},worst=0,worstScore=-1
 function hazard(b,tame){
  if(b.disabled||b.gone||b.away)return
  // Keep nearby risks regardless of spawn order. Always reserve the driver's slot.
  const dx=b.x-ix_[0],dz=b.z-ix_[1],d2=dx*dx+dz*dz
  if(d2>(tame?90*90:210*210))return
  const score=tame?d2:d2*.25
  let k=hazards.length
  if(k===hazardPool.length){
   if(score>=worstScore)return
   k=worst
  }
  const p=course(b,scratch)
  if(!p||p.speed<2.4)return
  p.who=b;p.tame=tame;p.y=ground(b.x,b.z)+(b.level||0);p.score=score
  if(tame)p.slow=max(0,-(b.a||0))
  scratch=hazardPool[k];hazards[k]=hazardPool[k]=p
  if(hazards.length===hazardPool.length){
   worstScore=-1
   for(let j=0;j<hazards.length;j++)if(hazards[j].score>worstScore){worstScore=hazards[j].score;worst=j}
  }
 }
 function lookout(){
  hazards.length=0
  if(playerPath&&playerPath.speed>1.7){playerPath.score=-1;hazards.push(playerPath)}
  for(const b of friendCars)hazard(b,false)
  for(const b of roaming)if(b.vx||b.vz)hazard(b,false)
  for(const b of traffic)if(b.v>3)hazard(b,true)
  return hazards
 }
 // Back on the line one walks on: where it is nearest, not where one had to jump off.
 function rejoin(a,act){
  if(a.escort)return a.escort.lastTick>=frame-2&&hypot(a.escort.x-a.x,a.escort.z-a.z)<5
  const {r}=a;if(!(a.speed>0)||!r?.sample||a.visit||/seated|group|vendor|post|flowers|extra|yard/.test(a.known))return false
  const loop=a.known==='square',round=(loop?1:2)*r.total,d=(((a.phase+(time-a.delay)*a.speed)%round)+round)%round,back=!loop&&d>r.total,u0=back?round-d:d,dry=!lane?.(a.x,a.z)
  let best=-1,least=1e9
  for(let u=max(0,u0-14);u<=min(r.total,u0+14);u+=.4){
   const [x,z]=r.sample(u,0,at1),q=hypot(x-a.x,z-a.z)+abs(u-u0)*.02
   if(q<least&&!(dry&&lane?.(x,z))&&open(x,z,a.known)){least=q;best=u}
  }
  if(best<0)return false
  const [X,Z,bearing]=r.sample(best,0,at1)
  act.from.x=X;act.from.z=Z
  if(least>1.7)return false
  const angle=bearing+(back?PI:0),go=back?round-best:best
  a.phase=go-(time-a.delay)*a.speed;a.phase-=floor(a.phase/round)*round
  a.lateral=a.aside=clamp((a.x-X)*cos(angle)+(a.z-Z)*sin(angle),-1.7,1.7);a.asideUntil=0;a.half=undefined;a.lastTick=frame;a.fullAt=undefined
  return true
 }
 const ix_=[0,0]
 // The car touches somebody. Slower than a bicycle it only pushes them aside.
 function contact(a,x,z,yaw,dt){
  if(abs(car.speed)<2.6||car.airLift>1.42||abs(liftGetter()-(span?.grade?.(a.x,a.z)||0))>1.48)return false
  const sx=sin(yaw),sz=-cos(yaw),W=car.spec?.width||1.02,L=car.spec?.length||2.38
  let dx=0,dz=0
  if(previous&&hypot(x-previous.x,z-previous.z)<abs(car.speed)*dt+.42){
   dx=previous.x-x;dz=previous.z-z
  }
  const t=clamp(((a.x-x)*dx+(a.z-z)*dz)/(dx*dx+dz*dz||1),0,1)
  const u=a.x-x-t*dx,v=a.z-z-t*dz,ahead=(u*sx+v*sz)*Math.sign(car.speed)
  if(ahead>L+.2+min(.5,abs(car.speed)*dt)||ahead<-L-.13||abs(v*sx-u*sz)>W+.12)return false
  // A visitor can only prompt an evasive step, never a collision animation.
  acts.aside(a,mine(metal[0],x,z,yaw),true)
  return false
 }
 // The paving under a walker is asked again after a few centimetres, far away after a part of a step.
 function pavedAt(a,px,pz){
  const u=px-a.pavedX,v=pz-a.pavedZ
  if(u*u+v*v<(a.detailed?.0016:.09))return a.paved
  a.pavedX=px;a.pavedZ=pz;return a.paved=footHeight(px,pz)||0
 }
 function heightAt(a,px,pz){
  const {known}=a
  if(known==='zebra'){
   const on=a.onRoad?road(px,pz):Math.max(.15,footHeight(px,pz)||0),step=a.kerb===undefined?on:a.kerb+(on-a.kerb)*.22
   a.kerb=step
   return ground(px,pz)+step
  }
  return a.visit?ground(px,pz)+.16:a.fixedY!==undefined?a.fixedY:ground(px,pz)+Math.max(known==='promenade'?.284:.15,pavedAt(a,px,pz))
 }
 const blocksFoot=(x,z,nx,nz,y)=>blocksStep(near,nearKey,x,z,nx,nz,y)
 const shoulder=shoulderContact(near,nearKey)
 let lastTouch=-1
 function shoulders(dt,s,input,motion){
  if(time-lastTouch>.12)shoulder.reset()
  lastTouch=time
  return shoulder.step(dt,s,input,motion,motion.feet,time)
 }
 const towards=(a,b)=>clamp(wrap(Math.atan2(b.x-a.x,a.z-b.z)-a.turn),-.62,.62)
 // Side by side with the leader, behind where the pavement gets narrow.
 const seatOf=(a,l,k,out)=>{
  const gap=.6+.13*hash(a.id+3)
  if(k===2){out[0]=l.x-sin(l.turn)*1.05;out[1]=l.z+cos(l.turn)*1.05}
  else{const s=(k?-1:1)*a.side*gap;out[0]=l.x+l.nx*s;out[1]=l.z+l.nz*s}
  return out
 }
 const place=[0,0]
 function accompany(a,dt,x,z){
  const l=a.escort,{known}=l
  // The friend jumps aside, falls or has words with somebody: stand by and look, do not vanish.
  if(!l.hidden&&(l.act||a.wary>time)&&a.lastTick===frame-1&&hypot(l.x-a.x,l.z-a.z)<14){
   a.pace*=Math.exp(-dt*9);a.turn+=wrap(Math.atan2(l.x-a.x,a.z-l.z)-a.turn)*(1-Math.exp(-dt*(a.wary>time?0:4)))
   a.vx=a.vz=0;a.idle=0;a.lastTick=frame;a.speaking=a.listening=false;a.activity='';stride(a,dt,0,dt,true);return true
  }
  if(l.hidden||l.act||l.lastTick!==frame||l.nx===undefined)return false
  const running=a.lastTick===frame-1
  // Either member of a pair can talk to the player. Neither should
  // pull the other away or replace the current line with idle chatter.
  if(running&&(a.withPlayer>time||l.withPlayer>time)){
   const face=Math.atan2(x-a.x,a.z-z)
   turnAlong(a,face,dt,true)
   a.pace*=Math.exp(-dt*8)
   a.vx=a.vz=a.idle=0;a.lastTick=frame;a.activity=''
   a.speaking=a.sayUntil>time;a.listening=!a.speaking
   a.benchGaze=clamp(wrap(face-a.turn),-.62,.62)
   stride(a,dt,0,dt,true)
   return true
  }
  if(!running||a.spot===undefined||(frame+a.id)%5===0){
   a.spot=2
   for(let k=0;k<2;k++){
    const [u,v]=seatOf(a,l,k,place)
    if(open(u,v,known)&&!nearCar(u,v)&&(u-x)**2+(v-z)**2>.45){a.spot=k;break}
   }
  }
  const [u,v]=seatOf(a,l,a.spot,place)
  let px=u,pz=v
  if(running){
   // Catch up at walking speed instead of jumping to the new place.
   const k=1-Math.exp(-dt*2.6),reach=(l.speed+.5)*dt
   let mx=(u-a.x)*k+(l.vx||0)*dt*(1-k),mz=(v-a.z)*k+(l.vz||0)*dt*(1-k)
   const m=hypot(mx,mz)
   if(m>reach){mx*=reach/m;mz*=reach/m}
   px=a.x+mx;pz=a.z+mz
   // On the way around a corner or a post: into the steps of the leader.
   if(!open(px,pz,known)||nearCar(px,pz)){
    const w=min(1-Math.exp(-dt*4),reach/max(.001,hypot(l.x-a.x,l.z-a.z)))
    px=a.x+(l.x-a.x)*w;pz=a.z+(l.z-a.z)*w
    if(!open(px,pz,known)||nearCar(px,pz)){a.spot=2;px=a.x;pz=a.z;if(!open(px,pz,known)||(l.x-px)**2+(l.z-pz)**2>9)return false}
   }
  }else if(!open(px,pz,known)||nearCar(px,pz))return false
  const step=running?hypot(px-a.x,pz-a.z):0,rate=step/max(1e-4,dt)
  const moving=rate>.2
  a.pace+=((moving?min(1.2,rate/a.speed):0)-a.pace)*(1-Math.exp(-dt*7.5))
  if(!running)a.pace=l.pace
  const face=moving?Math.atan2(px-a.x,a.z-pz):l.pace<.3?Math.atan2(l.x-px,pz-l.z):l.turn
  turnAlong(a,running?face:l.turn,dt,running)
  a.distanceWalked=(a.distanceWalked||0)+step;a.anim+=step*4.56
  a.idle=0;a.vx=running&&dt?(px-a.x)/dt:0;a.vz=running&&dt?(pz-a.z)/dt:0
  a.x=px;a.z=pz;a.y=heightAt(a,px,pz);a.lastTick=frame
  stride(a,dt,step,dt,running)
  // They talk in turns, with silences. Walking and standing alike.
  const clock=(time+l.id*3.17)%21,first=clock<4.4||clock>10.6&&clock<13,second=clock>5&&clock<9.7||clock>13.6&&clock<16
  a.activity='';a.social=null
  a.speaking=!l.social&&second;a.listening=!l.social&&first
  if(!l.social&&!l.activity){l.speaking=first;l.listening=second}
  a.benchGaze=a.speaking||a.listening?towards(a,l):0
  l.benchGaze=l.social||l.activity?0:l.speaking||l.listening?towards(l,a):0
  return true
 }
 function tick(dt,x,z,yaw,driving,air,playerSpeed){
  if(!built){built=true;cast?.look();build();try{joinTracks()}catch(e){console.error('[people] net of paths',e)}
   try{
    locals=residentLife({people,shown,file:fileWalker,near,tracks,crossings:marked,seats,open,wall:(x,z)=>!!blocked(x,z)||!!span?.blocked(x,z,0),nearCar,lane,heightAt,carComes,crossers,cast,character,hour,openAir,loud,stride})
    locals.build()
   }catch(e){locals=null;console.error('[people] residents',e)}
   try{
    yards=yardLife({parkedAt,D,T,scene,cast,acts,ground,floorAt:(x,z)=>ground(x,z)+(footHeight(x,z)||.03),blocked:(x,z)=>!!blocked(x,z)||!!span?.blocked(x,z,0),lane:(x,z)=>!!lane?.(x,z),hour,weather,inSight:a=>inSight?inSight(a):false,
     season:w=>w==='winter'?'winter':scene.userData.season||townClock.now().season})
   }catch(e){yards=null;console.error('[people] yards',e)}}
  if(sound?.horn&&sound.horn!==lastHorn){lastHorn=sound.horn;try{honk(lastHorn.x,lastHorn.z)}catch(e){console.error('[people] horn',e)}}
  if(frame%30===0)cast?.look()
  frame++;time+=dt;age(time);crossers.length=0
  for(const list of taken)list.length=0
  taken.length=0
  const I=floor(x/64),J=floor(z/64)
  if(I!==ix||J!==iz){
   const set=new Set()
   ix=I;iz=J
   for(let i=I-2;i<=I+2;i++)for(let j=J-2;j<=J+2;j++){
    const list=grid.get(cell(i,j))
    if(list)for(const a of list)set.add(a)
   }
   active=Array.from(set)
   for(const a of active)a.asleep=0
  }
  shown.length=0
  const dark=D.market?.night?Math.min(1,Math.max(0,D.market.night())):0
  display.begin()
  ix_[0]=x;ix_[1]=z;atWheel=driving
  if(dt>0){const v=abs(playerSpeed||0);slowing+=((lastSpeed-v)/dt-slowing)*(1-Math.exp(-dt*9));lastSpeed=v}
  playerPath=driving?course(car,ownPath):null
  if(playerPath){playerPath.slow=max(0,slowing);playerPath.y=ground(x,z)+(liftGetter()||0);playerPath.who=car}
  const share_=k=>streetShare(hour(),weather(),k)*settings.values.people/100,outShare=share_(''),cafeShare=share_('cafe'),benchShare=share_('bench')
  // Most adults remain out at sunset, but school groups
  // and small children head home before the late evening café crowd.
  const h=hour(),pupilShare=T.MathUtils.smoothstep(h,6.2,7.5)*(1-T.MathUtils.smoothstep(h,17.8,20.2))
  const wet=weather()==='rain',shut=!openAir()
  if(partner&&(!availableToTalk(partner)||hypot(partner.x-x,partner.z-z)>4.6||driving||air))leave(partner)
  if(locals)try{locals.tick(dt,frame,time,x,z,yaw,driving,air,playerSpeed,contact)}catch(e){console.error('[people] residents',e);locals=null}
  for(const a of active){
   if(a.hidden||a.asleep>frame)continue
   if(a.act){a.delay+=dt;continue}
   // Umbrellas wait under a roof: guests of a terrace and people on benches have none.
   a.carries=a.cart?'cart':wet&&a.brolly&&a.known!=='seated'&&a.known!=='flowers'&&a.known!=='monte'?'umbrella':undefined
   if(a.gestureUntil<time)a.gesture=a.gestureUntil=undefined
   if(a.withPlayer!==undefined&&a.withPlayer<time)a.withPlayer=undefined
   if(a.escort){
    // A leader nobody sees has no company either.
    if(a.escort.asleep>frame)continue
    if(!accompany(a,dt,x,z))continue
    const near=(a.x-x)**2+(a.z-z)**2
    if(!air&&driving&&near<100&&contact(a,x,z,yaw,dt))continue
    shown.push(a);fileWalker(a);a.chatting=false;a.detailed=near<44**2
    continue
   }
   if(a.lastTick===frame-1)tickPath(a,dt)
   // Far walkers think every third or fifth frame and walk straight on in
   // between, on the same feet: the stride follows the travelled distance.
   if(a.lastTick===frame-1&&a.vx!==undefined&&!a.social&&!a.partner&&!a.atCafe&&a.known!=='flowers'&&a.known!=='zebra'&&a.known!=='group'&&!(a.wary>time)){
    const d2=(a.x-x)**2+(a.z-z)**2,every=d2>85**2?5:d2>48**2||d2>22**2&&a.seenAt!==frame-1?3:1
    if(every>1&&(frame+a.id)%every&&!a.blockedFor&&
       open(a.x+a.vx*dt,a.z+a.vz*dt,a.known)&&!nearCar(a.x+a.vx*dt,a.z+a.vz*dt)){
     const ux=a.vx*dt,uz=a.vz*dt,step=hypot(ux,uz)
     a.x+=ux;a.z+=uz;a.y+=a.vy*dt;a.anim+=step*4.56;a.distanceWalked+=step
     stride(a,dt,step,dt,true)
     a.idle=(a.idle||0)+dt;a.lastTick=frame
     fileWalker(a);shown.push(a)
     continue
    }
   }
   const {id,known,school,speed}=a
   let {r,phase}=a
   if((known==='market'||known==='vendor')&&D.market.night()>.72)continue
   // Nobody sits outside in snow or rain, and no waiter stands at empty tables.
   if(a.room){if(!a.room())continue}else if(shut&&(known==='seated'||known==='post'&&a.part==='waiter'))continue
   // Fewer people out after dark: each person has a fixed presence threshold.
   if(a.post==='meet'){if(dark<.35)continue}
   // By the hour as well: at three in the morning the town sleeps. Guests of a café have hours of their own.
   const lot=hash((a.partner?min(id,a.partner.id):a.circle?floor(a.circle.key):id)+23),out=known==='flowers'||a.post==='meet'||
    lot>=1-((a.child||a.school||a.mate?.child||a.part==='pupil')?outShare*pupilShare:a.atCafe?cafeShare:known==='seated'?benchShare:min(outShare,1-dark*(known==='vendor'||known==='post'?0:.45)))
   if(!out&&!a.present&&a.present!==undefined)continue
   if(known==='flowers'&&dark>.38)continue
   let d=known==='flowers'?0:(phase+(time-a.delay)*speed)%((known==='square'?1:2)*r.total)
   // Arrived at an end of this path since the last look.
   if(r.ends&&!r.fixed&&speed>0){
    const side=d<r.total?0:1
    if(a.half!==undefined&&a.half!==side&&a.halfOf===r&&a.lastTick>frame-12&&!a.social&&a.withPlayer===undefined&&walkOn(a,side?1:0)){r=a.r;phase=a.phase;d=(phase+(time-a.delay)*speed)%(2*r.total)}
    a.half=d<r.total?0:1;a.halfOf=r
   }
   const [X,Z,bearing]=r.sample(d<=r.total?d:r.total*2-d,0,at0)
   const distance=(X-x)**2+(Z-z)**2
   if(a.present!==out){SEEN.x=X;SEEN.z=Z;SEEN.y=a.y;if(!present(a,out,a.present!==undefined&&distance<90**2&&(!inSight||inSight(SEEN))))continue}
   // Well out of range: look again in ten frames. Nobody gets 20 m closer by then.
   if(distance>140**2){if(distance>160**2&&!a.visit)a.asleep=frame+10;continue}
   const angle=bearing+(d>r.total?PI:0)
   const tx=cos(angle),tz=sin(angle)
   a.nx=cos(bearing);a.nz=sin(bearing)
   let pace=1,face=angle,target=.12*sin(.75*time+id),chat=false
   let edgeFade=1
   if(speed>0&&known!=='flowers'&&distance<38**2){
    // Lead a bend by part of one stride. Slow and centre over the path
    // at a reversal so lateral offsets cannot swap sides in one frame.
    const loop=known==='square',u=d<=r.total?d:2*r.total-d
    const margin=loop?1:Math.min(u,r.total-u)
    if(margin<.78){
     const ease=T.MathUtils.smoothstep(margin,0,.78)
     pace=.24+.76*ease
     edgeFade=T.MathUtils.smoothstep(margin,0,.39)
    }
    const ahead=(loop?(d+.66)%r.total:clamp(u+(d>r.total?-.66:.66),0,r.total))
    const [lx,lz]=r.sample(ahead,0,at1)
    if(Math.abs(lx-X)+Math.abs(lz-Z)>.03)face=Math.atan2(lx-X,Z-lz)
   }
   // Approach a familiar face, pause, then continue. Keep the actual walk
   // phase still while chatting so pairs never slide along the pavement.
   if(a.social&&(time>=a.until||a.social.social!==a||a.social.hidden||a.social.lastTick<frame-2))a.social=null
   if(speed&&known!=='flowers'&&distance<65**2){
    // The grid contains walkers already stepped this frame. Pick one
    // conflict ahead before probing any pavement, ignoring walkers behind.
    const ci=floor(X/2.4),cj=floor(Z/2.4)
    let other=null,closest=5.76,along=0,cross=0
    for(let n=0;n<9;n++){
     const list=near.get(nearKey(ci-1+n%3,cj-1+(n/3|0)))
     if(!list)continue
     for(const b of list){
      if(!b.speed&&b.known!=='group'||b.known==='flowers'||b===a.mate||b===a)continue
      const u=b.x-X,v=b.z-Z,d2=u*u+v*v
      if(d2>=closest||abs(a.y-b.y)>1.3)continue
      const f=u*tz-v*tx,s=u*tx+v*tz
      if(f<=0||abs(s-a.lateral)>1.12)continue
      other=b;closest=d2;along=f;cross=s
     }
    }
    if(other&&known!=='zebra'){
     const b=other,alignment=cos(angle-b.turn)
     const walking=b.speed&&b.known!=='zebra'&&!b.escort&&!a.social&&!b.social&&
      !(a.withPlayer>time||b.withPlayer>time||a.restUntil>time||b.restUntil>time)
     if(walking&&!a.jogger&&!b.jogger&&!a.mate&&!b.mate&&time>(a.again||0)&&time>(b.again||0)&&
       along>.24&&closest>1.21&&closest<4.14&&alignment<-.48&&hash(id+b.id+23)<(school?.36:.12)){
      a.until=b.until=time+6.2+1.6*hash(id)
      a.met=b.met=time
      a.again=b.again=time+28
      a.social=b;b.social=a
     }else if(walking&&alignment<-.7&&b.r?.sample){
      // Whichever member is visited second negotiates for BOTH. The
      // first walker applies the same choice on the next tick.
      if(a.passPeer===b.id&&a.passEnd>time&&b.passPeer===id){
       a.passEnd=b.passEnd=time+.29
      }else if(!(a.passEnd>time||b.passEnd>time)&&a.pace>.12&&b.pace>.12){
       // Predict centreline separation at closest approach, before any
       // sidestep. Both prefer their own right for a head-on meeting.
       const ratio=b.speed/(speed+b.speed)
       const gap=cross-alignment*b.lateral+sin(b.turn-angle)*along*ratio
       if(abs(gap)<.85){
        const bx=cos(b.turn),bz=sin(b.turn),side=gap>.09?-1:1
        const spread=clamp((1.15-abs(gap))*.5,.28,.575)
        for(let i=0;i<3;i++){
         const off=i===0?side*spread:i===1?-side*spread:side*.35
         if(!open(X+tx*off,Z+tz*off,known)||
            !open(b.x+bx*(off-b.lateral),b.z+bz*(off-b.lateral),b.known))continue
         a.passOffset=b.passOffset=off
         a.passPeer=b.id;b.passPeer=id
         a.passEnd=b.passEnd=time+.29
         break
        }
       }
      }
     }else if(closest<4.3&&abs(cross)<.74){
      // Match a leader's pace on a narrow pavement.
      const off=(cross>0?-1:1)*(.33+.12*hash(id+57))
      if(open(X+tx*off,Z+tz*off,known))target=off
      else if(alignment>.3&&along<1.55)pace=min(pace,clamp((along-.52)*1.35,0,1))
      if(closest<1.62&&alignment>.5)pace=min(pace,.38)
     }
    }
   }
   if(a.social){
    pace=0;chat=true
    face=Math.atan2(a.social.x-X,Z-a.social.z)
    target=a.lateral
   }
   // A car that crawls or stands beside the way: round it. Fast cars are handled in street-acts.js.
   if(!air&&driving&&distance<13&&speed&&known!=='seated'&&known!=='flowers'){
    target=(X-x)*tx+(Z-z)*tz<0?-.62:.62
    pace=.35
    face=angle
    if(a.social)a.social.social=null
    a.social=null;chat=false
   }
   // Some people stop now and then: look about, check a phone, wait.
   // The cycle, pause length and kind are fixed per person, so nobody
   // pauses in step with a neighbour.
   a.activity=''
   let still=false
   if(!a.jogger&&!(a.clearUntil>time)&&known!=='flowers'&&!a.atCourt&&!chat&&!a.social&&pace>.9&&pace<1.2&&known!=='vendor'&&known!=='seated'&&known!=='group'&&known!=='zebra'&&hash(id+5)<.62){
    const cycle=36+84*hash(id+7),len=5+10*hash(id+9)
    if((time+cycle*hash(id+3))%cycle<len){
     pace=0
     const station=h>=5&&h<22&&(X+54)**2+(Z-178)**2<21**2
     const coffee=!shut&&h>=8&&h<22&&!a.child&&!school&&!a.bag&&!a.cart&&((X-30)**2+(Z+268)**2<18**2||(X-148)**2+(Z+380)**2<18**2)
     a.activity=station?'bus':coffee?'coffee':hash(id+11)<.45?'phone':'look'
    }
   }
   if(known==='square'&&!chat){
    const approach=hypot(X-a.stop[0],Z-a.stop[1])
    if(approach<1.19&&!(a.nextVisit>time)){
     a.restUntil=time+3.7+hash(id)*4.6
     a.nextVisit=time+r.total/speed*.65
    }
    if(a.restUntil>time&&distance>1.6){
     pace=0;target=0
     face=Math.atan2(a.focus[0]-X,Z-a.focus[1])
     a.activity=id%3===0?'phone':'look'
    }else if(approach<2.38&&!(a.nextVisit>time))pace=min(pace,.63)
   }
   if(known==='seated'){
    target=pace=0;face=angle;a.activity='sit'
    if(a.visit){
     const q=parkVisit(a.visit,time)
     a.seatBlend=q.seat;a.rising=q.rising
     a.activity=q.action;pace=q.walk;face+=q.turn
     // Between standing up and sitting down the feet are in front of the seat.
     a.visitOffset=q.offset+SEAT*(1-q.seat)
    }
   }
   if(known==='flowers'){
    const wait=Math.abs((time+4)%35-17.5)
    const q=clamp((wait-6)/4.2,0,1)
    target=0;pace=speed?6*q*(1-q):0;face=angle
    const speaking=wait<=6&&(Math.floor(time/3)+id)%2===0
    a.activity=pace?null:speaking?'flowers':wait<=6?'':'look'
   }
   if(known==='group'){
    // One speaks, the others look at that person. The turn goes around.
    const {members,key}=a.circle,turn=floor((time+key)/4.6),who=(turn*5+floor(7*hash(turn+key)))%(members.length+1),speaker=members[who]
    target=pace=0;face=angle+.05*sin(time*.4+id)
    a.group=speaker
    if(a.manner==='phone'&&(time+id*7)%31<13)a.activity='phone'
   }
   if(known==='zebra'){
    const u=d<=r.total?d:2*r.total-d,out=d<=r.total,left=out?r.cross.from-u:u-r.cross.to,on=u>r.cross.from&&u<r.cross.to
    a.onRoad=on;a.crossing=on||left>=0&&left<2
    target=on||left<2&&left>0?0:target
    if(left>=0&&left<1.15&&(a.shyUntil>time||carComes(r,a.waited||0))){pace=a.pace=0;a.waited=(a.waited||0)+dt
     face=angle+.63*sin(3.5*a.waited+id);a.activity='look'
    }
    else if(on){pace=max(pace,1.12);a.waited=0}
    // Drivers see who is on the road, or has been standing at it for a while.
    if(on||left>0&&left<.95&&a.waited>1.5){a.yaw=angle;crossers.push(a)}
   }
   if(known==='vendor'||known==='post'){
    target=pace=0
    face=distance<(a.post==='meet'?2.2:known==='post'?4:11)**(known==='post'?2:1)?Math.atan2(x-X,Z-z):angle+.119*sin(time*.71+id)
   }
   // With the player: stand, look at the face, listen while it is quiet.
   const talking=a.withPlayer>time||a.mate?.withPlayer>time
   if(talking){
    if(known!=='seated'){
     pace=0;target=a.lateral
     const dx=x-a.x,dz=a.z-z
     face=dx*dx+dz*dz>.025?Math.atan2(dx,dz):a.turn
    }
    if(known!=='seated')a.activity=''
    chat=false;still=true
   }else if(a.startled>time&&known!=='seated'&&!chat){pace=0;face=Math.atan2(a.noise[0]-X,Z-a.noise[1]);target=a.lateral;a.activity='';still=true}
   else if(!air&&!driving&&distance<5.5**2&&distance>1.4&&a.greeted===undefined&&!chat&&known!=='seated'&&pace>.9&&cos(Math.atan2(x-X,Z-z)-angle)>.55){
    // A nod or a raised hand for whoever comes the other way. Once a while.
    a.greeted=time
    if(hash(id+71+floor(time/60))<.12){a.gesture=hash(id+73)<.5?'Wave':'Nod';a.gestureAt=time;a.gestureUntil=time+1.9}
   }else if(a.greeted!==undefined&&time-a.greeted>70)a.greeted=undefined
   // About to walk in front of a car: not a step further. The head follows it (street-acts.js).
   if(a.wary>time&&known!=='seated'&&known!=='flowers'){
    pace=0;target=a.lateral;face=a.turn;still=true;chat=false;a.activity='';if(a.social){a.social.social=null;a.social=null}
   }
   // The cars at Bingo in the evening: phones up, applause, a cheer now and then.
   if((known==='bingo'||known==='group'||known==='post'||!known)&&dark>.5&&distance<60**2&&pace<.2&&!still&&placesAt(X,Z).includes('carmeet')&&!a.gesture){
    const beat=floor(time/9+hash(id)*5),q=hash(id*1.3+beat*5.7)
    if(q<.34){a.gesture=q<.1?'Cheer':q<.17?'CheerB':q<.25?'Clap':'Photo';a.gestureAt=time;a.gestureUntil=time+3.5+3*hash(q)}
   }
   const slept=dt+(a.idle||0)
   // Something stands on the way, mostly a car on the pavement: choose the
   // side early and keep to it until it is passed.
   const roams=known!=='seated'&&known!=='flowers'&&known!=='group'&&known!=='vendor'&&known!=='post'
   if(roams&&distance<48**2&&pace>.3){
    if((frame+id)%6===0&&!(a.dodgeUntil-time>.7)){
     const u=X+sin(angle)*1.3+tx*a.lateral,v=Z-cos(angle)*1.3+tz*a.lateral
     if(nearCar(u,v)||!open(u,v,known))for(const s of DODGE){
      const p=X+sin(angle)*1.3+tx*s,q=Z-cos(angle)*1.3+tz*s
      if(open(p,q,known)&&!nearCar(p,q)){a.dodge=s;a.dodgeUntil=time+1.3;break}
     }
    }
   }
   // Read the player's position in path coordinates and choose a free
   // shoulder before contact. In a narrow lane brake until there is room.
   let passing=false
   if(roams&&speed&&!air&&!driving&&!still&&!chat&&!a.onRoad&&distance<3.4**2){
    const u=x-X,v=z-Z,along=u*tz-v*tx,cross=u*tx+v*tz
    if(along>-.75&&along<2.5&&abs(cross-a.lateral)<1.08){
     const side=a.passFrame===frame-1?a.passSide:cross>a.lateral+.08?-1:1
     const look=clamp(along,0,.85)
     for(let i=0;i<2;i++){
      const s=i?-side:side,off=clamp(cross+s*.84,-1.05,1.05)
      if(abs(off-cross)<.68||i&&abs(a.lateral-cross)>.22)continue
      const q=X+tx*off,p=Z+tz*off
      if(!open(q,p,known)||nearCar(q,p)||!open(q+tz*look,p-tx*look,known)||nearCar(q+tz*look,p-tx*look))continue
      a.passFrame=frame;a.passSide=s;passing=true
      target=off
      break
     }
     if(along>0&&abs(cross-a.lateral)<.69){
      const ease=T.MathUtils.smoothstep(along,.72,1.72)
      pace=min(pace,passing?.42+.58*ease:ease)
     }
    }
   }
   const peerPass=a.passEnd>time&&roams&&!chat&&!still&&!passing&&!(a.dodgeUntil>time)
   if(peerPass){target=a.passOffset;passing=true}
   if(a.dodgeUntil>time&&!talking&&!passing)target=a.dodge
   const brushed=a.bracedAt!==undefined&&time-a.bracedAt<.39&&roams&&speed&&!a.onRoad&&!talking&&!chat
   if(brushed){
    if(a.braceOffset===undefined){
     const dot=a.braceX*tx+a.braceZ*tz
     a.braceOffset=clamp(a.lateral+(dot<0?-1:1)*(.19+.36*a.braced),-1.12,1.12)
    }
    const Xb=X+tx*a.braceOffset,Zb=Z+tz*a.braceOffset
    if(open(Xb,Zb,known)&&!nearCar(Xb,Zb)){passing=true;target=a.braceOffset}
    pace*=1-a.braced*.82*(1-T.MathUtils.smoothstep(time-a.bracedAt,.09,.39))
   }
   // One side at a time: whoever has just stepped aside stays there for a moment.
   if(a.wary>time||talking){target=a.lateral;a.aside=target;a.asideUntil=0;a.dodgeUntil=0}
   else if(passing){a.aside=target;a.asideUntil=time+.28}
   else if(abs(target-(a.aside??target))>.3){if(time<(a.asideUntil||0)&&!(a.dodgeUntil>time))target=a.aside;else{a.aside=target;a.asideUntil=time+1.6}}
   else a.aside=target
   a.lateral+=(target-a.lateral)*(1-Math.exp(-slept*(brushed?8.2:peerPass?3.8:2.6)))
   const lateral=a.lateral*edgeFade
   let px=X+tx*lateral,pz=Z+tz*lateral
   if(a.visit){
    px=X+sin(angle)*a.visitOffset
    pz=Z-cos(angle)*a.visitOffset
   }
   if(known==='monte'){
    // The west gallery posts and the kerb leave one narrow walking lane.
    const b=D.montePlan.band(px,pz)
    if(b?.f===D.montePlan.edges[7])[px,pz]=b.f.at(b.u,clamp(b.v,3.99,4.14))
   }
   const running=a.lastTick===frame-1
   const obstructed=known!=='seated'&&known!=='flowers'&&a.post!=='kiosk'&&(!open(px,pz,known)||nearCar(px,pz))
   if(!obstructed)a.blockedFor=0
   if(obstructed){
    if(!open(X,Z,known)||nearCar(X,Z)){
     let way=false
     for(const s of DODGE)if(open(X+tx*s,Z+tz*s,known)&&!nearCar(X+tx*s,Z+tz*s)){
      px=X+tx*s;pz=Z+tz*s;a.lateral=a.dodge=s;a.dodgeUntil=time+1.3;way=true;break
     }
     if(!way){
      // Keep the person visible on the last safe step. If a van or
      // closed gate stays in the way, turn round on the same path.
      if(!running||!roams||!open(a.x,a.z,known)||nearCar(a.x,a.z))continue
      px=a.x;pz=a.z
      a.blockedFor=(a.blockedFor||0)+slept
      if(a.blockedFor>.68+.52*hash(id)&&known!=='square'&&!a.onRoad){
       // Reflect the distance, not the point in world space. Keep the
       // path clock running backwards by a small step to clear the obstacle.
       const back=2*r.total-d+.14
       a.phase=back-(time-a.delay)*speed
       a.phase-=floor(a.phase/(2*r.total))*2*r.total
       a.half=undefined;a.blockedFor=0;a.dodgeUntil=0
       // Leave the obstruction behind before considering another idle stop.
       a.clearUntil=time+2.4
      }
      if(known!=='square'){pace=a.pace=0;a.activity='look'}
     }
    }else{px=X;pz=Z}
   }
   // Corners and sidesteps move the line under a walker. The body follows at
   // the speed of a person, as long as the ground in between is free.
   let catchUp=false
   if(running&&roams&&speed){
    const u=px-a.x,v=pz-a.z,far=hypot(u,v),reach=min(3.15,max(2.1,speed*(pace>1.3?1.9:1.45)))*dt
    if(far>reach){
     // Do not let a virtual path skip ahead while the person is still
     // negotiating a kerb, a post or a connector between two paths.
     if(far>1.22&&known!=='square'&&!a.onRoad)catchUp=true
     // Straight on, or along whatever stands in between.
     let way=false
     for(const s of SLIDE){
      const c=cos(s),k=sin(s),p=a.x+(u*c-v*k)*reach/far,q=a.z+(v*c+u*k)*reach/far
      if(open(p,q,known)&&!nearCar(p,q)){px=p;pz=q;way=true;break}
     }
     if(!way&&open(a.x,a.z,known)&&!nearCar(a.x,a.z)){px=a.x;pz=a.z}
    }
   }
   // Hold the last safe point even during a sidestep round a parked car.
   if(running&&roams&&a.wary>time&&!a.onRoad){px=a.x;pz=a.z;pace=a.pace=0}
   // A walker cannot take a second step through the player after the
   // player's movement has already been resolved this frame.
   if(running&&roams&&!air&&!driving&&distance<4&&abs(a.y-ground(x,z))<1.3){
    const dx=px-x,dz=pz-z,gap=a.child?.43:a.carries==='cart'?.66:.525
    if(dx*dx+dz*dz<gap*gap&&dx*dx+dz*dz<(a.x-x)**2+(a.z-z)**2){
     px=a.x;pz=a.z;catchUp=true
    }
   }
   pathRate(a,pace,angle,slept,roams&&running)
   a.pathRate=catchUp?0:a.pace
   // Both skinning tiers use the same travelled distance. Camera cuts,
   // culling gaps and route resets cannot generate an artificial stride.
   const travel=(speed||a.visit)&&running?hypot(px-a.x,pz-a.z):0
   const step=travel<.75?travel:0
   // Look into a turn but keep hips aligned to the foot path during
   // sidesteps. No spinning toward the camera midway through a stride.
   if(step>.0001&&pace>.38&&!chat&&known!=='flowers'){
    const travelHeading=Math.atan2(px-a.x,a.z-pz)
    face+=clamp(wrap(travelHeading-face),-.6,.6)*.45
   }
   a.distanceWalked=(a.distanceWalked||0)+step
   a.anim+=step*4.56
   turnAlong(a,face,slept,running)
   a.lastTick=frame
   a.x=px;a.z=pz
   a.y=heightAt(a,px,pz)
   stride(a,dt,step,slept,running)
   if(known==='monte')a.y=ground(px,pz)+D.montePlan.height(px,pz,0)
   if(known==='flowers'){
    const f=D.florist
    a.y=f.inside(px,pz)?f.floor:Math.max(a.y,f.floor-.076)
   }
   // Walking speed for the frames in between, from one full step to the next.
   const since=time-a.fullAt
   if(since>1e-4&&since<.5){a.vx=clamp((px-a.fullX)/since,-2.4,2.4);a.vz=clamp((pz-a.fullZ)/since,-2.4,2.4);a.vy=clamp((a.y-a.fullY)/since,-.6,.6)}
   else a.vx=a.vz=a.vy=0
   a.fullAt=time;a.fullX=px;a.fullZ=pz;a.fullY=a.y;a.idle=0
   a.speaking=a.activity==='flowers'
   a.listening=known==='flowers'&&Math.abs((time+4)%35-17.5)<=6&&!a.speaking
   if(known==='group'){
    a.speaking=a.group===a;a.listening=!!a.group&&!a.speaking&&!a.activity
    a.benchGaze=a.listening?towards(a,a.group):0
   }
   if(a.social){
    const said=a.words?.met===a.met?a.words:null,round=said?said.ends.findIndex(e=>time-a.met<e):0
    const first=id<a.social.id
    a.speaking=first===(round%2===0)
    if(!a.words||a.words.met!==a.met){
     const [p,q]=first?[a,a.social]:[a.social,a]
     a.words=a.social.words?.met===a.met?a.social.words:Object.assign(exchange(p,q,{x:px,z:pz,hour:hour(),when:weather(),seed:id+a.social.id+a.met}),{met:a.met,spoken:-1})
     // They stay together until everything is said, each sentence as long as its recording.
     if(!a.words.ends){let end=0;a.words.ends=a.words.map(l=>end+=lengthOf(l)+1.08);a.words.ends.push(1/0);if(a.words.length)a.until=a.social.until=a.met+end+.6}
    }
    if(a.speaking){
     const line=a.words[round]
     a.line=line?.text||'';if(!line)a.speaking=false
     if(line&&a.words.spoken<round&&distance<14**2){a.words.spoken=round;loud(a,line,lengthOf(line))}
    }
   }
   if(a.partner){
    a.benchGaze=0
   }
   if(a.partner&&a.seatBlend===1&&a.partner.seatBlend===1){
    const cycle=(time+min(id,a.partner.id)*2.67)%18.5
    const left=a.seatSide<0
    const first=cycle<4.7||cycle>11.6&&cycle<13.2
    const second=cycle>5.25&&cycle<10.9||cycle>13.6&&cycle<15.25
    a.speaking=!a.partner.hidden&&(left?first:second)
    a.listening=!a.partner.hidden&&(left?second:first)
    a.benchGaze=(a.speaking||a.listening)?a.seatSide*.66:0
   }
   if(a.atCafe)cafeTalk(a,time)
   if(a.sayUntil>time){a.speaking=true;a.listening=false}
   else if(a.withPlayer>time){a.speaking=false;a.listening=true}
   if(a.withPlayer>time)a.benchGaze=towards(a,{x,z})
   if(a.wary>time||a.dangerUntil>time)a.speaking=a.listening=false
   if(a.gazing&&!(a.wary>time||a.stareUntil>time)){a.gazing=false;a.benchGaze=0}
   if(!a.atCafe&&!air&&driving&&distance<10**2&&contact(a,x,z,yaw,dt))continue
   shown.push(a);fileWalker(a)
   a.chatting=chat;a.detailed=distance<44**2
  }
  // Everybody has a place for this frame: now those who act by themselves.
  try{

   acts.dodge(shown,lookout())
   if(driving&&!air){
    for(const act of acts.all){const a=act.a;if((a.x-x)**2+(a.z-z)**2<100)contact(a,x,z,yaw,dt)}}
   yards?.tick(dt,x,z,air)
   acts.tick(dt,shown)
  }catch(e){console.error('[people] acts',e)}
  for(const act of acts.all){
   const {a}=act;a.lastTick=frame
   if(!shown.includes(a)){shown.push(a);fileWalker(a)}
   a.detailed=(a.x-x)**2+(a.z-z)**2<44**2;a.chatting=false
  }
  onscreen.length=0
  for(const a of shown)if(!inSight||inSight(a)){a.seenAt=frame;onscreen.push(a)}
  // First, because the near people file their bags and phones there as well.
  const far=neighbours?.far
  far?.begin(cam?.position)
  neighbours?.update(onscreen,x,z,time,dt,air,air&&cam?.position?cam.position.y-ground(x,z):undefined)
  for(const a of onscreen){
   const near=neighbours?.has(a)
   // Distant people are animated instances of the same cast. The simple
   // figures remain as a fallback and for the ground shadow of near actors.
   if(a.known==='seated'&&!near&&(!far||(a.x-x)**2+(a.z-z)**2>85**2))continue
   if(far&&!near&&a.detailed!==undefined){
    const eye=cam?.position,seen=eye?(a.x-eye.x)**2+(a.y+1-eye.y)**2+(a.z-eye.z)**2:(a.x-x)**2+(a.z-z)**2
    far.add(a,time,seen);display.draw(a,time,false,false,true)
   }
   else display.draw(a,time,a.chatting,a.detailed,near)
  }
  far?.end()
  neighbours?.tend?.()
  hint=!driving&&!air&&time>captionUntil?listener(x,z,yaw):null
  previous=driving&&!air?{x,z}:null
  display.end()
 }
 function moveHome(a){
  for(const code of a.r.codes||[]){const list=grid.get(code),i=list?.indexOf(a);if(i>=0)list.splice(i,1)}
  a.r=a.home.r;a.phase=a.home.phase;a.home=undefined
  for(const code of a.r.codes){const list=grid.get(code);if(!list.includes(a))list.push(a)}
 }
 function reset(){
  shoulder.reset();lastTouch=-1
  previous=null;lastSpeed=slowing=0;yards?.reset();acts.reset();locals?.reset()
  time=0;ix=iz=Infinity;shown.length=0;display.begin();display.end()
  for(const a of people){a.speaking=false;a.hidden=false;a.pace=a.speed?1:0;a.delay=a.lateral=a.again=a.restUntil=a.nextVisit=0;a.social=null;a.lastTick=-1;a.clearUntil=0;a.pathRate=undefined;a.yawRate=0;a.asleep=0;a.present=undefined;a.distanceWalked=0;a.anim=a.phase;a.gait=a.spot=a.kerb=a.half=a.goal=a.last=a.stepAt=a.withPlayer=a.greeted=a.gesture=a.bumpAt=a.shakenAt=a.saidAt=a.dodged=undefined;a.onRoad=a.crossing=false;a.blockedFor=a.waited=a.sayUntil=a.talked=0
   a.bracedAt=undefined;a.passEnd=0;a.wary=a.dangerUntil=a.shyUntil=a.stareUntil=0;a.waryCar=a.lookAt=null;a.gazing=false
   if(a.home){moveHome(a)}}
  quietStreet=0;hornAnswer=-Infinity;partner=null;captionUntil=0;active=[];ix=Infinity
 }
 function conversation(x,z){
  if(time<captionUntil)return caption
  let closest=7.5**2,speaker=null
  for(const p of shown)if(p.speaking&&(p.social||p.chatLine)){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<closest){closest=d;speaker=p}
  }
  if(hint&&hypot(hint.x-x,hint.z-z)<2.5)return 'E  ·  Popričaj'
  return speaker?.chatLine||speaker?.line||''
 }
 // For the sound work and for the photographs in the tests.
 scene.userData.crowd={people,shown,cast,place:q=>enter?.(q)}
 return {tick,reset,blocksFoot,shoulders,shown,acts,carsAt,conversation,talk,honk,people,hold,say,leave,person:listener,hour,weather,openAir,mind,keyOf,seats,sitInside,get yards(){return yards},get locals(){return locals}}
}
// Shared geometry batches for the entire crowd. Limbs are posed about the hip,
// knee, shoulder and elbow instead of sliding one rigid avatar up and down.
function figures(scene){
 // Sizes in metres. Profile rows give height, half-width, depth, fore/aft
 // offset and a baked occlusion multiplier. Shared buffers for every actor.
 const cap=192,dummy=new T.Object3D(),tone=new T.Color(),meshes=[]
 function profile(rows,n=12,shape){
  const p=[],index=[],colour=[]
  for(let j=0;j<rows.length;j++){
   const [Y,w,d,Z=0,k=1]=rows[j]
   for(let i=0;i<n;i++){
    const a=2*PI*i/n,c=cos(a),s=sin(a)
    const v={x:w*s,y:Y,z:Z-d*c,k}
    if(shape)shape(v,c,s,j)
    p.push(v.x,v.y,v.z);colour.push(v.k,v.k,v.k)
    if(j){
     const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n
     index.push(l,l+n,r,r,l+n,r+n)
    }
   }
  }
  for(let i=1,b=(rows.length-1)*n;i<n-1;i++)index.push(0,i,i+1,b,b+i+1,b+i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
 }
 function batch(geo,amount,m){
  const obj=new T.InstancedMesh(geo,m,cap*amount)
  obj.frustumCulled=false;obj.receiveShadow=true;obj.name='Footway pedestrians'
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.count=0;scene.add(obj);meshes.push(obj)
  return obj
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true}),plain=new T.MeshLambertMaterial()
 const fabric=batch(new T.SphereGeometry(1,9,7),21,plain)
 const clothes=batch(new T.BoxGeometry(1,1,1),30,plain)
 const limbs=batch(profile([
  [-1,.58,.57,0,.51],[-.9,.77,.77,0,.82],[-.72,.79,.83,0,.89],
  [-.19,.93,.96,.026],[-.12,.87,.9,.031,.78],[.24,1,1,.034],
  [.75,1,.98,0,.97],[.93,.9,.91,0,.87],[1,.72,.78,0,.67]
 ],9),16,mat)
 const upperBody=batch(profile([
  [-.231,.151,.102,.001,.56],[-.225,.181,.114,.003,.83],[-.197,.18,.115,.004],
  [-.181,.173,.109,.004,.75],[-.142,.175,.111,.004],[-.09,.166,.11,.002,.97],
  [.024,.179,.123,0],[.138,.203,.131,-.006],[.197,.216,.119,-.006],
  [.232,.188,.106,-.008],[.271,.113,.092,-.018,.82],[.279,.081,.078,-.019,.62]
 ],14,(v,c,s,j)=>{
  if(j>2&&j<9)v.z+=.004*sin(j*4+s*9)
  if(j===5||j===4)v.y+=.009*sin(s*4+j)
  if(c<-.75)v.k*=.91
 }),1,mat)
 // Chin and jaw sit forward of the skull. Recess the eye sockets and
 // flatten the area between them, then taper through the temples.
 const face=batch(profile([
  [-.115,.024,.022,-.061,.65],[-.106,.046,.048,-.037,.77],
  [-.085,.065,.063,-.022,.94],[-.061,.073,.079,-.01],
  [-.03,.081,.088,-.004],[.001,.083,.093,-.001,.86],
  [.025,.083,.097,-.002],[.062,.081,.091,.002],
  [.091,.065,.072,.008],[.108,.041,.047,.01],[.116,.009,.013,.012]
 ],18,(v,c,s,j)=>{
  if(c<0)v.z-=.013*c
  if(c>.42&&j>0&&j<8)v.z-=.009*(1-c)*2
  if(c>.62&&j===5&&abs(s)>.2){v.z+=.004;v.k*=.78}
  if(c>.85&&j===4)v.z-=.006
 }),1,mat)
 const hairCap=batch(profile([
  [.046,.085,.102,.004,.53],[.056,.089,.104,.003,.79],[.084,.088,.098,.008],
  [.105,.071,.081,.009],[.124,.04,.051,.012],[.128,.009,.012,.01,.83]
 ],16,(v,c,s,j)=>{
  const rear=clamp(1.08-c*1.57,0,1)
  v.y-=rear*[.111,.095,.061,.023,0,0][j]
  if(j<3){
   v.y+=.009*sin(7*s+j*.5)
   if(c<0)v.z-=.011*c
  }
  if(j>=2)v.x+=.009*s+.009
  v.k*=.86+.14*cos(s*19+c*5)
 }),1,mat)
 const shoes=batch(profile([
  [-.044,.065,.136,-.048,.7],[-.038,.066,.138,-.048],
  [-.017,.065,.132,-.044],[.003,.062,.121,-.033],[.026,.058,.09,-.01],
  [.054,.054,.067,.006,.83],[.066,.05,.053,.006,.54]
 ],12,(v,c)=>{if(c>.12){v.z-=.012*c;v.x*=1.13}}),4,mat)
 const shadowGeo=new T.RingGeometry(.001,1,14,3).rotateX(-PI/2)
 const fade=[]
 for(let i=0;i<shadowGeo.attributes.position.count;i++){
  const r=hypot(shadowGeo.attributes.position.getX(i),shadowGeo.attributes.position.getZ(i))
  fade.push(1,1,1,clamp((1-r*r)**2,0,1))
 }
 shadowGeo.setAttribute('color',new T.Float32BufferAttribute(fade,4))
 const shadow=batch(shadowGeo,3,new T.MeshBasicMaterial({color:0x211b16,vertexColors:true,
  transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 function begin(){for(const m of meshes)m.count=0}
 function draw(a,t,chat,near,shadowOnly=false){
  if(upperBody.count>=cap)return
  let bone='chest'
  const {id,school,x,y,z,turn,anim}=a
  const jacket=palette[(id*7+3)%palette.length],p=jeans[id%5],sk=skin[(id*3)%5],hairTone=hair[(id*7+1)%hair.length]
  const accent=palette[(id+6)%palette.length],coat=id%5===4,hood=id%3===0,pack=school||id%8===0
  const h=(school?.878:.938)+.109*hash(id+13),ct=cos(turn),st=sin(turn)
  const speaks=chat&&a.speaking,nod=chat?.004*sin(3*t+id):0
  const gait=clamp(a.pace,0,1.3),stride=min(1,gait),s=sin(anim)
  const bob=(.008-.04*s*s)*stride+.002*sin(t*2+id)
  const build=.89+.21*hash(id+41),headW=.93+.11*hash(id+113)
  const faceY=1.611+bob+nod
  const glance=chat?.047*sin(t*2.3+id):.116*sin(.87*t+id)
  const C=cos(glance),S=sin(glance)
  function part(mesh,col,X,Y,Z,w,d,l,pitch=0,lean=0){
   const head=bone==='head'
   if(head){
    const u=X*headW
    X=u*C-(Z+.031)*S;Z=u*S+(Z+.031)*C-.031
    w*=headW
   }
   dummy.position.set(x+h*(X*ct-Z*st),y+h*Y,z+h*(X*st+Z*ct))
   dummy.scale.set(w*h,d*h,l*h)
   dummy.rotation.set(pitch,-turn-(head?glance:0),lean,'YXZ');dummy.updateMatrix()
   const at=mesh.count++
   mesh.setMatrixAt(at,dummy.matrix)
   if(mesh!==shadow)mesh.setColorAt(at,tone.setHex(col))
  }
  part(shadow,0,0,.017,0,.44,1,.53)
  if(shadowOnly)return
  // The first part of each segment is also the reference for its physics body.
  part(upperBody,jacket,0,1.194+bob,.003,build,1,.9+.12*build)
  part(limbs,sk,0,1.494+bob,-.019,.058,.085,.062)
  part(limbs,hood?jacket:accent,0,1.444+bob,-.002,.098,.035,.094)
  bone='pelvis'
  part(fabric,p,0,.926+bob,0,.165*build,.098,.116)
  bone='head'
  part(face,sk,0,faceY,-.031,1,1,1)
  part(hairCap,hairTone,0,faceY,-.031,1,id%5===2?1.1:.99,1)
  if(id%4===2)part(fabric,hairTone,0,faceY-.059,.049,.086,.141,.068)
  bone='chest'
  if(pack){
   part(fabric,accent,0,1.211+bob,.161,.159,.218,.085)
   if(near){
    part(clothes,0x293845,0,1.136+bob,.231,.241,.14,.061)
    part(clothes,0x92938a,0,1.187+bob,.265,.216,.007,.003)
    for(const side of [-1,1])part(clothes,0x262b32,side*.127*build,1.323+bob,-.109,.034,.251,.028,.042,side*.16)
   }
  }
  if(near){
   part(clothes,0x352f2a,0,.967+bob,-.112,.265,.024,.012)
   if(coat)part(limbs,jacket,0,.952+bob,.001,.187*build,.117,.122)
   if(!hood){
    part(clothes,0x343538,0,1.207+bob,-.126,.008,.439,.011)
    for(const side of [-1,1]){
     part(clothes,accent,side*.109*build,1.075+bob,-.096,.085,.011,.016,0,side*.43)
     part(clothes,jacket,side*.052,1.404+bob,-.106,.052,.091,.015,.18,side*.54)
    }
   }else{
    if(!pack)part(fabric,jacket,0,1.366+bob,.09,.135,.125,.078)
    for(const side of [-1,1])part(clothes,0xc2c0b9,side*.043,1.345+bob,-.134,.006,.137,.007)
   }
   bone='head'
   part(fabric,sk,0,faceY-.018,-.129,.014,.026,.016,-.3)
   part(fabric,sk,0,faceY-.034,-.14,.017,.01,.011)
   const mouth=speaks?.004+.003*sin(t*17+id):.0028
   part(fabric,0x82483b,0,faceY-.064,-.124,.024,mouth,.004)
   if(id%11===1&&!school)part(fabric,hairTone,0,faceY-.093,-.094,.048,.031,.027)
   for(const k of [-1,1]){
    part(fabric,sk,k*.08,faceY-.012,-.017,.014,.029,.014)
    part(fabric,0xbfa999,k*.033,faceY+.003,-.118,.014,.005,.005)
    part(fabric,0x342822,k*.033,faceY+.004,-.124,.006,.005,.004)
    part(clothes,hairTone,k*.033,faceY+.017,-.124,.033,.005,.005,0,k*.088)
    if(id%6===1){
     part(clothes,0x343838,k*.034,faceY+.004,-.125,.059,.032,.006)
     part(clothes,0x393d3e,k*.078,faceY+.011,-.076,.006,.005,.109)
    }
   }
   if(id%7===2){
    part(fabric,accent,0,faceY+.078,-.028,.099,.069,.119)
    part(fabric,accent,0,faceY+.052,-.126,.096,.008,.072)
   }else if(id%5===3)part(fabric,hairTone,0,faceY-.062,.089,.043,.119,.043)
  }
  for(const side of [-1,1]){
   // Plant the supporting shoe on the paving. Solve the knee angle back
   // from the ankle target so feet no longer orbit the hip like pendulums.
   const swing=max(0,side*cos(anim)),hike=.093*swing*swing*stride
   const heel=.085*side*build,ankle=.089+hike
   const footZ=-.304*side*s*stride,dy=.923+bob-ankle
   const axis=Math.atan2(-footZ,dy),fold=Math.acos(min(1,hypot(footZ,dy)/.843))
   const hip=axis+fold,knee=axis-fold
   const U=.923+bob-.4215*cos(hip),V=-.4215*sin(hip)
   bone='thigh'+side
   part(limbs,p,heel,.923+bob-.209*cos(hip),-.209*sin(hip),.083*build,.228,.085,hip)
   bone='shin'+side
   part(limbs,p,heel,U-.209*cos(knee),V-.209*sin(knee),.067*build,.228,.07,knee)
   const shoeY=.065+hike,pitch=-.32*swing*swing*stride
   part(shoes,id%4===0?0xdcd9cb:0x303137,heel,shoeY,footZ,1,1,1,pitch)
   if(near){
    part(shadow,0,heel,.019,footZ-.05,.117,1,.222)
    part(shoes,id%3?0xa69d91:0x282325,heel,shoeY-.047,footZ-.004,1,.23,1.04,pitch)
    part(clothes,0xc9bdaa,heel,shoeY+.051,footZ-.055,.071,.009,.047,.37+pitch)
   }
   const upper=-side*.293*s*gait-.088+(speaks?.178*sin(4*t):0)
   const lower=upper+.306+(speaks&&side>0?.96+.34*sin(t*4+id):0)
   const Y=1.386+bob,Z=-.006,A=.202*build
   bone='arm'+side
   part(limbs,jacket,side*A,Y-.143*cos(upper),Z-.143*sin(upper),.06,.169,.068,upper,.106*side)
   bone='forearm'+side
   part(limbs,id%4?jacket:sk,side*(A+.019),Y-.284*cos(upper)-.128*cos(lower),Z-.284*sin(upper)-.128*sin(lower),.047,.144,.053,lower)
   if(near){
    if(id%4)part(limbs,0x33383d,side*(A+.019),Y-.284*cos(upper)-.242*cos(lower),Z-.284*sin(upper)-.242*sin(lower),.042,.016,.047,lower)
    part(fabric,sk,side*(A+.019),Y-.284*cos(upper)-.317*cos(lower),Z-.284*sin(upper)-.317*sin(lower),.032,.074,.039,lower)
    part(fabric,sk,side*(A+.001),Y-.284*cos(upper)-.301*cos(lower),Z-.284*sin(upper)-.301*sin(lower)-.028,.019,.038,.017,lower)
   }
  }
 }
 function end(){
  for(const m of meshes){
   m.visible=m.count>0;if(!m.visible)continue
   for(const attr of [m.instanceMatrix,m.instanceColor])if(attr){
    attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true
   }
  }
 }
 return {begin,draw,end}
}
