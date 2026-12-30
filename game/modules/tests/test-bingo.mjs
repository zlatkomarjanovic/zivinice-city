// TC Bingo: size, ground contact, normals, collision of the open parking level, signs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {parking,garageBays,crowdPlaces} from './parking.js'
import * as B from './bingo-centre.js'
import * as V from './bingo-levels.js'
import * as G from './bingo-deep.js'
import {prepareBingo} from './bingo-cross.js'
import {streetCut} from './highway.js'
const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8')),scene=new T.Scene()
const ground=(x,z)=>{
 const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1]
 return at(j)*(1-b)+at(j+1)*b+streetCut(x,z)
}
const rows=D.blocks.length,mall=parking({T,D,scene,ground,tex:{},mats:{},chunks:[]}),{root,base}=mall.centre
// Owner image 17: inspect actual baked marking positions in the mall frame.
{
 const p=scene.getObjectByName('TC Bingo / mark').geometry.attributes.position
 const marks=Array.from({length:p.count},(_,i)=>B.toLocal(p.getX(i),p.getZ(i)))
 const painted=(x,z)=>marks.some(([u,v])=>Math.abs(u-x)<.002&&Math.abs(v-z)<.002)
 assert(painted(9.4,30)&&painted(5.42,39),'inbound and outbound arrows point to opposite destinations')
 assert(painted(7.65,22.4)&&painted(11.15,22.8),'stop bar is before the crossing')
 assert(painted(7.76,25.4)&&painted(10.34,25.4),'S is on the left, P on the right when entering')
 const data=JSON.parse(readFileSync('../Assets/Street/sidewalks.json','utf8'))
 prepareBingo(data,{})
 const point=n=>{const k=(n<0?-n-1:n)*3;return B.toLocal(data.points[k]/100,data.points[k+1]/100)}
 for(let i=0;i<data.edge.length;i+=2){
  const [a,b]=point(data.edge[i]),[c,d]=point(data.edge[i+1])
  if(Math.max(a,c)<3.5||Math.min(a,c)>11.5)continue
  for(const f of [0,.25,.5,.75,1]){
   const u=a+(c-a)*f,v=b+(d-b)*f
   assert(!(u>3.5&&u<11.5&&v>10&&v<B.forecourtEdge(u)),'orphan kerb at '+u+','+v)
  }
 }
}
const ring=D.blocks.find(r=>r[1]===B.mallId)[0]
// The fuel station beside it stands in the same frame and brings the walls between the levels.
const pen=new Proxy({},{get:(t,k)=>k==='beginPath'?undefined:k==='measureText'?()=>({width:10}):t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)})
globalThis.document??={createElement:()=>({width:0,height:0,getContext:()=>pen})}
const {hifaStation,pumps,shop,posts}=await import('./bingo-hifa.js'),yard=new T.Scene()
const petrol=hifaStation({T,D,scene:yard,pbr:null},ground)
assert(petrol.triangles>4000&&petrol.triangles<60000,'station triangles '+petrol.triangles)
yard.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite),o.name)})
assert(D.blocks.length>rows);assert.equal(D.blocks.findIndex(r=>r[1]===B.mallId)<rows,true)
// Finite geometry, unit normals and faces that agree with them, no triangle of zero size.
let tris=0,calls=0,box=new T.Box3(),bad=0
root.updateMatrixWorld(true)
root.traverse(o=>{
 if(!o.isMesh)return
 calls++;const p=o.geometry.attributes.position.array,n=o.geometry.attributes.normal.array
 for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite),o.name)
 tris+=p.length/9;box.union(o.geometry.boundingBox)
 const a=new T.Vector3,b=new T.Vector3,c=new T.Vector3,q=new T.Vector3
 for(let i=0;i<p.length;i+=9){
  a.fromArray(p,i);b.fromArray(p,i+3).sub(a);c.fromArray(p,i+6).sub(a);b.cross(c);q.fromArray(n,i)
  if(b.length()<1e-8||b.normalize().dot(q)<.93)bad++
 }
})
assert.equal(bad,0,'faces against their normals')
assert(tris<190000,'triangle budget '+tris);assert(calls<=32,'draws '+calls)
assert(Math.abs(box.min.x+97.2)<.5&&Math.abs(box.max.x-81.9)<.5&&box.max.y>20&&box.max.y<21.5,JSON.stringify(box))
// Walls reach under the ground everywhere on the outline.
for(let i=0;i<ring.length;i++){const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];for(let k=0;k<=20;k++)assert(ground(a+(c-a)*k/20,b+(d-b)*k/20)-base>-1.05)}
// Collision as app.js does it: distance to an edge below the radius, or inside.
const near=(p,x,z,r)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));if(Math.hypot(x-a-t*(c-a),z-b-t*(d-b))<r)return true}return hit}
const gone=[...B.strayHouses,885025216],solid=D.blocks.filter(r=>!gone.includes(r[1])).map(r=>r[0]).filter(p=>Math.hypot(p[0][0]+610,p[0][1]+921)<200)
const free=(u,v,r)=>{const [x,z]=B.toWorld(u,v);return !solid.some(p=>near(p,x,z,r))}
const L=B.lanes,upper=mall.cars.filter(([x,z])=>!G.isBelow(x,z)),lower=mall.cars.filter(([x,z])=>G.isBelow(x,z))
// On the open level: in at the south entry, along both aisles and out at the exit, 2.1 m wide.
const route=[[L.entrySouth,9],[L.entrySouth,L.back],[4,L.back],[L.exit,L.back],[L.exit,L.front],[L.exit,7]]
// From I ulica down the forecourt to the last aisle, both ways round, and out to the street again.
const rear=L.rear.at(-1),down=[[8.2,48.6],[8.2,34],[8.2,12],[L.entrySouth,8],[L.entrySouth,L.back],[L.entrySouth,rear],[-58,rear],[L.exit,rear],[L.exit,8],[4,8],[8.2,20],[8.2,48.6]]
const second=[[L.entrySouth,7],[L.entrySouth,L.front],[-54,L.front],[L.exit,L.front],[L.exit,7]]
let metres=0
for(const way of [route,second,down,...L.rear.map(v=>[[L.entrySouth,v],[6.4,v],[-58,v]])])for(let i=1;i<way.length;i++){
 const [a,b]=way[i-1],[c,d]=way[i],n=Math.ceil(Math.hypot(c-a,d-b)/.25);metres+=n*.25
 for(let k=0;k<=n;k++){
  const u=a+(c-a)*k/n,v=b+(d-b)*k/n;assert(free(u,v,1.05),`blocked at ${u.toFixed(1)},${v.toFixed(1)}`)
  const [x,z]=B.toWorld(u,v);assert(mall.paved(x,z),`no floor at ${u},${v}`);if(v<40)assert.equal(mall.level(x,z),.152)
  assert(mall.headroom(x,z)>2.5)
  for(const [X,Z,yaw] of upper){const p=Math.hypot(X-x,Z-z);assert(p>1.9,`parked car in the way at ${u.toFixed(1)},${v.toFixed(1)}`)}
 }
}
// Both former ramps and the stair now stay at street level.
assert.equal(lower.length,0)
const span=G.withGarage({height:()=>0,auto:()=>0})
for(const u of [5.2,-58.95,2.2])for(let v=-1;v>=-22;v-=.25){
 const [x,z]=B.toWorld(u,v)
 assert.equal(span.height(x,z,0),0)
 assert.equal(mall.level(x,z),.152)
 assert(free(u,v,.42))
}
assert(mall.centre.pack.list.every(s=>s.h0>=0))
// Columns, core, pylon and back wall stop a person. The bays are open to the front.
for(const u of B.columnsU)for(const v of B.columnsV)assert(!free(u,v,.3))
for(const [u,v] of [[-3,-5],[-20,-76.8],[5,-51],[-54.35,20],[-54.35,45],[-40,11.8],[-75,51.8],[-61.7,-15],[30,0],[-75,16.4]])assert(!free(u,v,.48),`${u},${v}`)
for(const u of [-59,-52,-36,-19,5])assert(free(u,-.4,.48),'open bay '+u)
assert(free(-3.5,1.2,.48))
// Every parked car has level ground, room to its neighbours and is not inside a solid.
for(const lot of [upper,lower])for(const [i,[x,z]] of lot.entries()){
 const [u,v]=B.toLocal(x,z)
 if(lot===upper)assert(mall.paved(x,z)&&mall.level(x,z)===.152,`car ${i}`);assert(free(u,v,.95),`car ${i} ${u.toFixed(1)},${v.toFixed(1)}`)
 for(const [j,[a,b]] of lot.entries())assert(i===j||Math.hypot(a-x,b-z)>=2.45,`cars ${i} ${j}`)
}
// Standing places: on asphalt, clear of walls, parked cars and one another, and out of the lanes.
for(const [i,[x,z,yaw,role]] of crowdPlaces.entries()){
 const [u,v]=B.toLocal(x,z),at=`place ${i} ${role} ${u.toFixed(1)},${v.toFixed(1)}`
 assert(free(u,v,.4)&&mall.paved(x,z),at);assert(Math.abs(yaw)<=Math.PI+.001)
 for(const [X,Z,a] of upper){const c=Math.cos(a),q=Math.sin(a),dx=x-X,dz=z-Z;assert(Math.abs(dx*c-dz*q)>1.2||Math.abs(dx*q+dz*c)>2.6,at+' in a car')}
 for(const [j,[X,Z]] of crowdPlaces.entries())assert(i===j||Math.hypot(X-x,Z-z)>.75,at+' '+j)
 if(role==='watch')assert(((u-V.DRIFT.u)/(V.DRIFT.a+3))**2+((v-V.DRIFT.v)/(V.DRIFT.b+2.65))**2>1,at)
}
// ---- levels ----
// The table of terrain nodes is the one of the map.
for(const [j,row] of V.nodes.rows.entries())row.forEach((h,i)=>assert.equal(h,D.grid[V.nodes.J+j][V.nodes.I+i]))
const rel=(u,v)=>ground(...B.toWorld(u,v))-V.datum
for(let u=-60;u<=8;u+=4)for(let v=-76;v<=11;v+=3)assert(Math.abs(rel(u,v)-V.FRONT)<.005,`lane and garage level ${u},${v} ${rel(u,v)}`)
// Street above the mall, station above the lane and above the car park, as the film shows them.
assert(rel(-40,56)-rel(-40,5)>1.3&&rel(-40,56)-rel(-40,5)<2);assert(rel(-56,56)-rel(-56,45)>1.4)
assert(rel(-50,40)-rel(-58,40)>1.4&&rel(-50,14)-rel(-50,9)>.7&&rel(-50,14)-rel(-50,9)<1.3)
// The forecourt falls evenly: no step above 6 cm in half a metre from the street to the front.
for(const u of [-10,-4,8.2,20,34,46])for(let v=0;v<44;v+=.5)assert(Math.abs(rel(u,v+.5)-rel(u,v))<.06,`step ${u},${v}`)
// Nothing outside the block moves.
for(const p of [[-120,20],[90,0],[0,60],[-40,62],[0,-95]])assert.equal(V.siteCut(...B.toWorld(...p)),0)
// One frame for every module that places something on the site.
for(const f of ['meet.js','traffic-guests.js','station-yards.js','fuel.js','bingo-hifa.js','bingo-centre.js'])assert(readFileSync(f,'utf8').includes("from './bingo-levels.js'"),f)
// Lamps hang under the slab, signs are sharp enough and fit the sheet.
for(const f of scene.userData.fixtures)assert(f.y-base<12.3)
const {pack}=mall.centre;assert(pack.need<=pack.H)
for(const s of pack.list){assert(s.px[2]/(s.a1-s.a0)>=128);assert(s.px[0]+s.px[2]<=pack.W)}
for(const f of ['bingo-deep.js','bingo-underground.js','bingo-centre.js','bingo-levels.js','bingo-hifa.js','parking.js'])assert(!readFileSync(f,'utf8').includes('\u2014'),f)
console.log('PASS bingo',Math.round(tris),'triangles',calls,'meshes',upper.length,'cars',lower.length,'on level -1',petrol.triangles,'station triangles',scene.userData.fixtures.length,'lamps',Math.round(metres),'m driven',garageBays.reduce((n,r)=>n+r[1],0),'bays')
